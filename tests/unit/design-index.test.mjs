// Calculation tests for the design freezing and thawing index. Run with
// `npm run test:unit` (Node's built-in test runner).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BASELINE_END,
  BASELINE_START,
  NEAR_ZERO_HISTORICAL,
  PERIOD_PRESETS,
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

// Gives the models' top 3 years in 2030–2059 values that make each model's
// design index background + offset, with offsets 100…900 in sorted order.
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

const inputs = { scenario: 'rcp45', start: 2030, end: 2059, n: 3 }

test('picks the N largest values and averages them', () => {
  const values = [
    { year: 2030, dd: 10 },
    { year: 2031, dd: 50 },
    { year: 2032, dd: 30 },
    { year: 2033, dd: 40 },
    { year: 2034, dd: 20 },
  ]
  const result = designIndexOf(values, 3)
  assert.equal(result.value, 40)
  assert.deepEqual(
    result.used.map(v => v.year),
    [2031, 2033, 2032]
  )
})

test('ties keep the same mean and list the earlier year first', () => {
  const values = [
    { year: 2035, dd: 70 },
    { year: 2031, dd: 70 },
    { year: 2033, dd: 70 },
    { year: 2032, dd: 70 },
    { year: 2030, dd: 10 },
  ]
  const result = designIndexOf(values, 3)
  assert.equal(result.value, 70)
  assert.deepEqual(
    result.used.map(v => v.year),
    [2031, 2032, 2033]
  )
})

test('N must be a whole number from 1 to the number of years', () => {
  const values = [{ year: 2030, dd: 10 }]
  for (const n of [0, -1, 1.5, 2, NaN, '3']) {
    assert.deepEqual(designIndexOf(values, n), {
      value: null,
      used: [],
      reason: 'invalid-n',
    })
  }
  assert.equal(designIndexOf(values, 1).value, 10)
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
  assert.equal(ccsm4.value, 6000)
  assert.deepEqual(
    ccsm4.used.map(v => v.year),
    [2040, 2041, 2042]
  )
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
  assert.equal(f.used[0].year, 2040)
  assert.equal(t.used[0].year, 2050)
})

test('the projected value is the ensemble median of the model design indices', () => {
  const result = designIndexResult(stepped(), inputs)
  assert.deepEqual(
    result.models.map(r => r.value),
    [1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900]
  )
  assert.equal(result.projected, 1500)
  assert.deepEqual(result.ensemble, {
    median: 1500,
    mean: 1500,
    min: 1100,
    max: 1900,
    count: 9,
    of: 9,
  })
})

test('every model counts once, so one extreme model barely moves the median', () => {
  // One model with three huge years. Pooling all model-years would put all
  // three in the top 3; per model it is one value among nine.
  const series = build({
    plant: [
      ['inmcm4', 'rcp45', 2040, 9000],
      ['inmcm4', 'rcp45', 2041, 9000],
      ['inmcm4', 'rcp45', 2042, 9000],
    ],
  })
  const result = designIndexResult(series, inputs)
  assert.equal(result.projected, 1000)
  assert.equal(result.ensemble.max, 9000)
  // The pooled method would have given 9000.
  const pooled = MODELS.flatMap(model =>
    range(2030, 2059).map(year => series[model].rcp45[year].dd)
  )
    .sort((a, b) => b - a)
    .slice(0, 3)
  assert.equal(pooled.reduce((a, b) => a + b) / 3, 9000)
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
  const historical = historicalDesignIndex(series, 3)
  assert.equal(BASELINE_START, 1980)
  assert.equal(BASELINE_END, 2009)
  assert.equal(historical.value, 5000)
  assert.deepEqual(
    historical.used.map(v => v.year),
    [2000, 1999, 1990]
  )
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
  // Remaining: 1100, 1200, 1400, 1500, 1900.
  assert.equal(result.projected, 1400)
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

test('a period shorter than N gives invalid-n for every model', () => {
  const result = designIndexResult(stepped(), {
    ...inputs,
    start: 2040,
    end: 2040,
  })
  assert.ok(result.models.every(r => r.reason === 'invalid-n'))
  assert.equal(result.projected, null)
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
  const plant = []
  SORTED.forEach((model, i) => {
    for (const year of [1985, 1990, 1995]) {
      plant.push([model, 'rcp45', year, 3000 + 10 * i])
    }
  })
  const series = build({ plant })
  const result = designIndexResult(series, inputs)
  assert.deepEqual(
    result.models.map(r => r.offset.absolute),
    [0, 10, 20, 30, 40, 50, 60, 70, 80]
  )
  assert.equal(result.models[2].offset.own, 3020)
  assert.equal(result.offset.absolute, 40)
  assert.ok(Math.abs(result.offset.percent - (40 / 3000) * 100) < 1e-9)
})

test('the stable axis domain covers every preset and scenario, and widens for a custom period', () => {
  const series = build({
    plant: [
      ['CCSM4', 'rcp85', 2075, 8000],
      ['CCSM4', 'rcp85', 2076, 8000],
      ['CCSM4', 'rcp85', 2077, 8000],
      ['MIROC5', 'rcp45', 2020, 200],
    ],
    baseline: 2500,
  })
  const domain = stableDomain(series, 3)
  assert.deepEqual(domain, [1000, 8000])
  // 2018–2027 isn't a preset; with N = 10 every year counts, including the
  // low one, so the domain widens to take in MIROC5's lower mean.
  const widened = stableDomain(series, 10, { start: 2018, end: 2027 })
  assert.ok(widened[0] < 1000)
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
      n: 3,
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
})

test('the CSV rounds a negative half change as the page does', () => {
  // N = 2: Daymet's top two baseline years average 1,012.5 against model
  // design indices of 1,000, a change of -12.5, which the page shows as −13.
  const series = build({
    baseline: 1000,
    plantDaymet: [
      [1990, 1013],
      [1991, 1012],
    ],
  })
  const result = designIndexResult(series, { ...inputs, n: 2 })
  assert.equal(result.change.absolute, -12.5)
  const csv = designIndexCsv([{ scenario: 'RCP 4.5', result }], {
    index: 'Design freezing index',
    period: '2030–2059',
    n: 2,
    unit: '°F·days',
    convert: v => v,
  })
  const median = csv
    .split('\n')
    .find(line => line.startsWith('RCP 4.5,Ensemble median,'))
  assert.equal(median.split(',')[3], '-13')
})
