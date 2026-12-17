// Calculation tests for the design freezing and thawing index. Run with
// `npm run test:unit` (Node's built-in test runner).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BASELINE_END,
  BASELINE_START,
  NEAR_ZERO_HISTORICAL,
  PERIOD_PRESETS,
  STANDARD_DEVIATIONS,
  change,
  designIndexCsv,
  designIndexOf,
  designIndexResult,
  ensembleStats,
  historicalDesignIndex,
  median,
  modelDesignIndices,
  modelNames,
  stableDomain,
} from '../../app/utils/designIndex.js'

const range = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i)

const yearly = (years, dd) =>
  Object.fromEntries(years.map(year => [String(year), { dd }]))

function near(actual, expected) {
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    `expected ${expected}, got ${actual}`
  )
}

// The design index of a 30-year period where k years are `delta` above the
// rest, less the rest's value: the mean rises by k·delta/30 and the sample
// standard deviation is delta·√(k(30 − k)/(30·29)).
const lift = (delta, k = 3) =>
  delta * (k / 30 + 1.5 * Math.sqrt((k * (30 - k)) / (30 * 29)))

// API order, which is not alphabetical: CCSM4 comes before CanESM2.
const MODELS = [
  'ACCESS1-3',
  'CCSM4',
  'CSIRO-Mk3-6-0',
  'CanESM2',
  'GFDL-ESM2M',
  'MIROC5',
  'MPI-ESM-MR',
  'MRI-CGCM3',
  'inmcm4',
]
const SORTED = [
  'ACCESS1-3',
  'CanESM2',
  'CCSM4',
  'CSIRO-Mk3-6-0',
  'GFDL-ESM2M',
  'inmcm4',
  'MIROC5',
  'MPI-ESM-MR',
  'MRI-CGCM3',
]

// Every model-year is `background`; Daymet is `baseline`. `plant` sets
// [model, scenario, year, dd] values; `plantDaymet` sets [year, dd].
function build({
  background = 1000,
  baseline = 3000,
  plant = [],
  plantDaymet = [],
} = {}) {
  const data = {}
  for (const model of MODELS) {
    data[model] = {
      rcp45: yearly(range(1950, 2099), background),
      rcp85: yearly(range(1950, 2099), background),
    }
  }
  data.daymet = { modeled_baseline: yearly(range(1980, 2017), baseline) }
  for (const [model, scenario, year, dd] of plant) {
    data[model][scenario][String(year)] = { dd }
  }
  for (const [year, dd] of plantDaymet) {
    data.daymet.modeled_baseline[String(year)] = { dd }
  }
  return data
}

// Raises three of each model's years in 2030–2059 by 100…900 in sorted
// order, so each model's design index is background + lift(100…900).
function stepped() {
  const plant = []
  SORTED.forEach((model, i) => {
    const dd = 1000 + 100 * (i + 1)
    for (const year of [2031, 2040, 2052]) {
      plant.push([model, 'rcp45', year, dd])
    }
  })
  return build({ plant })
}

const inputs = { scenario: 'rcp45', start: 2030, end: 2059 }

const values = dds => dds.map((dd, i) => ({ year: 2030 + i, dd }))

test('the design index is the mean plus 1.5 sample standard deviations', () => {
  assert.equal(STANDARD_DEVIATIONS, 1.5)
  // Mean 30; squared deviations sum to 1000, over n − 1 = 4.
  const result = designIndexOf(values([10, 50, 30, 40, 20]))
  assert.equal(result.mean, 30)
  near(result.sd, Math.sqrt(250))
  near(result.value, 30 + 1.5 * Math.sqrt(250))
  near(result.value, 53.71708245126285)
})

test('the year order does not matter, and a constant series has no spread', () => {
  near(
    designIndexOf(values([20, 40, 10, 50, 30])).value,
    designIndexOf(values([10, 20, 30, 40, 50])).value
  )
  assert.deepEqual(designIndexOf(values(Array(30).fill(1000))), {
    value: 1000,
    mean: 1000,
    sd: 0,
  })
})

test('a standard deviation needs at least two years', () => {
  for (const dds of [[], [10]]) {
    assert.deepEqual(designIndexOf(values(dds)), {
      value: null,
      reason: 'too-few-years',
    })
  }
  near(designIndexOf(values([10, 30])).value, 20 + 1.5 * Math.sqrt(200))
})

test('the lift helper matches the calculation', () => {
  const dds = Array(30).fill(1000)
  dds[3] = dds[11] = dds[20] = 1700
  near(designIndexOf(values(dds)).value, 1000 + lift(700))
})

test('models are listed in case-insensitive alphabetical order, without Daymet', () => {
  assert.deepEqual(modelNames(build()), SORTED)
  const reversed = Object.fromEntries(Object.entries(build()).reverse())
  assert.deepEqual(modelNames(reversed), SORTED)
})

test("each model's design index uses only that model's years", () => {
  const series = build({
    plant: [
      ['CCSM4', 'rcp45', 2040, 9000],
      ['CCSM4', 'rcp45', 2041, 6000],
      ['CCSM4', 'rcp45', 2042, 3000],
    ],
  })
  const results = modelDesignIndices(series, inputs)
  const ccsm4 = results.find(r => r.model === 'CCSM4')
  // 27 years of 1000 and 9000, 6000, 3000: mean 1500, and squared
  // deviations summing to 85,500,000.
  assert.equal(ccsm4.mean, 1500)
  near(ccsm4.value, 1500 + 1.5 * Math.sqrt(85_500_000 / 29))
  for (const other of results.filter(r => r.model !== 'CCSM4')) {
    assert.equal(other.value, 1000)
  }
})

test('freezing and thawing are computed from their own series', () => {
  const freezing = build({ plant: [['MIROC5', 'rcp45', 2040, 5000]] })
  const thawing = build({ plant: [['MIROC5', 'rcp45', 2050, 4000]] })
  const f = designIndexResult(freezing, inputs).models.find(
    r => r.model === 'MIROC5'
  )
  const t = designIndexResult(thawing, inputs).models.find(
    r => r.model === 'MIROC5'
  )
  near(f.mean, 1000 + 4000 / 30)
  near(t.mean, 1000 + 3000 / 30)
})

test('the projected value is the ensemble median of the model design indices', () => {
  const result = designIndexResult(stepped(), inputs)
  result.models.forEach((r, i) => near(r.value, 1000 + lift(100 * (i + 1))))
  assert.equal(result.projected, result.models[4].value)
  near(result.projected, 1000 + lift(500))
  near(result.ensemble.mean, 1000 + lift(500))
  assert.equal(result.ensemble.min, result.models[0].value)
  assert.equal(result.ensemble.max, result.models[8].value)
  assert.equal(result.ensemble.count, 9)
  assert.equal(result.ensemble.of, 9)
})

test('every model counts once, so one extreme model barely moves the median', () => {
  // One model with three huge years. Per model, it is one value among nine.
  const series = build({
    plant: [
      ['inmcm4', 'rcp45', 2040, 9000],
      ['inmcm4', 'rcp45', 2041, 9000],
      ['inmcm4', 'rcp45', 2042, 9000],
    ],
  })
  const result = designIndexResult(series, inputs)
  assert.equal(result.projected, 1000)
  near(result.ensemble.max, 1000 + lift(8000))
})

test('median of an even count averages the two middle values', () => {
  assert.equal(median([4, 1, 3, 2]), 2.5)
  assert.equal(median([5, 1, 3]), 3)
  assert.equal(median([]), null)
})

test('ensemble mean, minimum and maximum', () => {
  const stats = ensembleStats([
    { model: 'a', value: 10 },
    { model: 'b', value: 40 },
    { model: 'c', value: null, reason: 'incomplete' },
    { model: 'd', value: 25 },
  ])
  assert.deepEqual(stats, {
    median: 25,
    mean: 25,
    min: 10,
    max: 40,
    count: 3,
    of: 4,
  })
})

test('the historical value uses Daymet 1980–2009 only', () => {
  const series = build({
    plantDaymet: [
      [2000, 6000],
      [1999, 5000],
      [1990, 4000],
      [2012, 9000],
    ],
  })
  const historical = historicalDesignIndex(series)
  assert.equal(BASELINE_START, 1980)
  assert.equal(BASELINE_END, 2009)
  // 27 years of 3000 and 6000, 5000, 4000, without 2012's 9000: mean 3200,
  // and squared deviations summing to 12,800,000.
  assert.equal(historical.mean, 3200)
  near(historical.value, 3200 + 1.5 * Math.sqrt(12_800_000 / 29))
})

test('absolute and percent change', () => {
  assert.deepEqual(change(1100, 1000), { absolute: 100, percent: 10 })
  assert.deepEqual(change(900, 1000), { absolute: -100, percent: -10 })
})

test('percent change is left out below the near-zero historical threshold', () => {
  assert.equal(NEAR_ZERO_HISTORICAL, 50)
  assert.deepEqual(change(200, 0), { absolute: 200, percent: null })
  assert.deepEqual(change(200, 49), { absolute: 151, percent: null })
  assert.deepEqual(change(100, 50), { absolute: 50, percent: 100 })
  assert.deepEqual(change(null, 50), { absolute: null, percent: null })
  assert.deepEqual(change(100, null), { absolute: null, percent: null })
})

test('a model with a missing or non-numeric year is excluded and named', () => {
  const series = stepped()
  delete series.MIROC5.rcp45['2045']
  series.CCSM4.rcp45['2033'] = { dd: null }
  series.inmcm4.rcp45['2044'] = { dd: 'n/a' }
  series['MPI-ESM-MR'].rcp45['2050'] = { dd: NaN }
  const result = designIndexResult(series, inputs)
  const excluded = result.models.filter(r => r.value === null)
  assert.deepEqual(
    excluded.map(r => [r.model, r.reason]),
    [
      ['CCSM4', 'incomplete'],
      ['inmcm4', 'incomplete'],
      ['MIROC5', 'incomplete'],
      ['MPI-ESM-MR', 'incomplete'],
    ]
  )
  assert.equal(result.ensemble.count, 5)
  assert.equal(result.ensemble.of, 9)
  // Remaining lifts: 100, 200, 400, 500, 900.
  near(result.projected, 1000 + lift(400))
})

test('a missing model scenario counts as incomplete', () => {
  const series = stepped()
  delete series.MIROC5.rcp45
  const result = designIndexResult(series, inputs)
  assert.equal(
    result.models.find(r => r.model === 'MIROC5').reason,
    'incomplete'
  )
})

test('no complete models gives no projected value, never zero', () => {
  const series = build()
  for (const model of MODELS) delete series[model].rcp45['2040']
  const result = designIndexResult(series, inputs)
  assert.equal(result.projected, null)
  assert.equal(result.projectedReason, 'no-models')
  assert.deepEqual(result.change, { absolute: null, percent: null })
})

test('a missing Daymet year makes the historical value unavailable', () => {
  const series = build()
  delete series.daymet.modeled_baseline['1995']
  const result = designIndexResult(series, inputs)
  assert.equal(result.historical.value, null)
  assert.equal(result.historical.reason, 'incomplete')
  assert.deepEqual(result.change, { absolute: null, percent: null })
})

test('a one-year period gives too-few-years for every model', () => {
  const result = designIndexResult(stepped(), {
    ...inputs,
    start: 2040,
    end: 2040,
  })
  assert.ok(result.models.every(r => r.reason === 'too-few-years'))
  assert.equal(result.projected, null)
  assert.notEqual(result.historical.value, null)
})

test('results do not depend on key order, and switching scenario back is identical', () => {
  const series = stepped()
  const reordered = Object.fromEntries(Object.entries(series).reverse())
  assert.deepEqual(
    designIndexResult(reordered, inputs),
    designIndexResult(series, inputs)
  )
  const before = designIndexResult(series, inputs)
  designIndexResult(series, { ...inputs, scenario: 'rcp85' })
  assert.deepEqual(designIndexResult(series, inputs), before)
})

test('the period presets are the five 30-year periods', () => {
  assert.deepEqual(PERIOD_PRESETS, [
    [2030, 2059],
    [2040, 2069],
    [2050, 2079],
    [2060, 2089],
    [2070, 2099],
  ])
})

test("each model's own offset from Daymet, with the ensemble offset as their median", () => {
  // Every model matches Daymet's constant 3000 except one 1980–2009 year,
  // raised by 30 per model in sorted order.
  const plant = SORTED.map((model, i) => [model, 'rcp45', 1985, 3000 + 30 * i])
  const series = build({ background: 3000, plant })
  const result = designIndexResult(series, inputs)
  result.models.forEach((r, i) => near(r.offset.absolute, lift(30 * i, 1)))
  near(result.models[2].offset.own, 3000 + lift(60, 1))
  near(result.offset.absolute, lift(120, 1))
  near(result.offset.percent, (lift(120, 1) / 3000) * 100)
})

test('the stable axis domain covers every preset and scenario, and widens for a custom period', () => {
  const series = build({
    plant: [
      ['CCSM4', 'rcp85', 2075, 8000],
      ['CCSM4', 'rcp85', 2076, 8000],
      ['CCSM4', 'rcp85', 2077, 8000],
      ...range(2018, 2027).map(year => ['MIROC5', 'rcp45', year, 200]),
    ],
    baseline: 2500,
  })
  const domain = stableDomain(series)
  assert.equal(domain[0], 1000)
  near(domain[1], 1000 + lift(7000))
  // 2018–2027 isn't a preset, so MIROC5's low years there only count for
  // that custom period, which widens the domain down to them.
  assert.deepEqual(stableDomain(series, { start: 2018, end: 2027 }), [
    200,
    domain[1],
  ])
})

test('the CSV has metadata lines and, per scenario, one row per model, excluded models included', () => {
  const series = stepped()
  delete series.MIROC5.rcp45['2045']
  const csv = designIndexCsv(
    [
      { scenario: 'RCP 4.5', result: designIndexResult(series, inputs) },
      {
        scenario: 'RCP 8.5',
        result: designIndexResult(series, { ...inputs, scenario: 'rcp85' }),
      },
    ],
    {
      index: 'Design freezing index',
      period: '2030–2059',
      unit: '°F·days',
      convert: v => v,
    }
  )
  const lines = csv.trim().split('\n')
  const comments = lines.filter(line => line.startsWith('#'))
  const header = lines.find(line => line.startsWith('scenario,model,'))
  const rows = lines.slice(lines.indexOf(header) + 1)
  assert.ok(comments.some(line => line.includes('Design freezing index')))
  assert.ok(comments.some(line => line.includes('RCP 4.5, RCP 8.5')))
  assert.ok(comments.some(line => line.includes('1980–2009')))
  assert.ok(comments.some(line => line.includes('°F·days')))
  assert.ok(
    comments.some(line => line.includes('mean plus 1.5 standard deviations'))
  )
  assert.ok(header.includes(',mean,standard_deviation,'))
  assert.ok(
    comments.some(
      line => line.includes('RCP 4.5: 8 of 9') && line.includes('MIROC5')
    )
  )
  assert.ok(comments.some(line => line.includes('RCP 8.5: 9 of 9')))
  for (const scenario of ['RCP 4.5', 'RCP 8.5']) {
    const modelRows = rows.filter(row =>
      SORTED.some(m => row.startsWith(`${scenario},${m},`))
    )
    assert.equal(modelRows.length, 9)
    assert.ok(rows.some(row => row.startsWith(`${scenario},Ensemble median,`)))
  }
  assert.ok(
    rows.find(row => row.startsWith('RCP 4.5,MIROC5,')).includes('no data')
  )
  assert.ok(
    !rows.find(row => row.startsWith('RCP 8.5,MIROC5,')).includes('no data')
  )
  // Daymet once, after both scenarios.
  assert.equal(
    rows.filter(row => row.startsWith(',Historical (Daymet),')).length,
    1
  )
  assert.ok(rows.at(-1).startsWith(',Historical (Daymet),'))
  // Daymet is a constant 3000: mean 3000, no spread.
  assert.equal(rows.at(-1), ',Historical (Daymet),3000,,,,3000,0,')
})

test('the CSV rounds a negative half change as the page does', () => {
  // A constant Daymet design index of 1,012.5 against model design indices
  // of 1,000 is a change of -12.5, which the page shows as −13.
  const series = build({ baseline: 1012.5 })
  const result = designIndexResult(series, inputs)
  assert.equal(result.change.absolute, -12.5)
  const csv = designIndexCsv([{ scenario: 'RCP 4.5', result }], {
    index: 'Design freezing index',
    period: '2030–2059',
    unit: '°F·days',
    convert: v => v,
  })
  const median = csv
    .split('\n')
    .find(line => line.startsWith('RCP 4.5,Ensemble median,'))
  assert.equal(median.split(',')[3], '-13')
})
