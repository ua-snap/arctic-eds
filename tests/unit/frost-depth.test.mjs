// Calculation tests for the Modified Berggren frost depth. Run with
// `npm run test:unit` (Node's built-in test runner).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PERIOD_PRESETS, median } from '../../app/utils/designIndex.js'
import {
  FROST_DEPTH_INPUTS,
  berggrenLambda,
  checkInput,
  defaultFrostDepthInputs,
  depthChange,
  displayRange,
  displayValue,
  erf,
  erfcx,
  frostDepthReasonText,
  frostDepthResult,
  fromDisplayUnits,
  medianModels,
  modBergDepth,
  periodMaat,
  soilTerms,
  toDisplayUnits,
  toMeters,
} from '../../app/utils/frostDepth.js'

const close = (actual, expected, tolerance = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  )

const range = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i)

const yearly = (years, dd) =>
  Object.fromEntries(years.map(year => [String(year), { dd }]))

const isLeap = year => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0

const yearMaat = (fi, ti, year) => 32 + (ti - fi) / (isLeap(year) ? 366 : 365)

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

// One degree-day series: every model-year is `background`, Daymet is
// `baseline`. `plant` sets [model, scenario, year, dd]; `plantDaymet` sets
// [year, dd].
function buildSeries(background, baseline, plant, plantDaymet) {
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

// Freezing index 4000 and thawing index 1445 (°F·days) in every model-year,
// a MAAT of about 25 °F. Daymet has 3000 and 2000.
function build({
  freezing = 4000,
  thawing = 1445,
  baselineFreezing = 3000,
  baselineThawing = 2000,
  plantFreezing = [],
  plantThawing = [],
  plantDaymetFreezing = [],
  plantDaymetThawing = [],
} = {}) {
  return {
    freezing: buildSeries(
      freezing,
      baselineFreezing,
      plantFreezing,
      plantDaymetFreezing
    ),
    thawing: buildSeries(
      thawing,
      baselineThawing,
      plantThawing,
      plantDaymetThawing
    ),
  }
}

// Raises three of each model's freezing years in 2030–2059 by 100…900 in
// sorted order, so the models' design freezing indices rise in that order.
function stepped() {
  const plantFreezing = []
  SORTED.forEach((model, i) => {
    for (const year of [2031, 2040, 2052]) {
      plantFreezing.push([model, 'rcp45', year, 4000 + 100 * (i + 1)])
    }
  })
  return build({ plantFreezing })
}

const period = { scenario: 'rcp45', start: 2030, end: 2059 }
const defaults = defaultFrostDepthInputs()
// The UFC worked example uses a temperature n-factor of 0.85.
const worked = { ...defaults, nTemperature: 0.85 }
const input = key => FROST_DEPTH_INPUTS.find(i => i.key === key)

test('the inputs table has the defaults, ranges and field precision', () => {
  assert.deepEqual(
    FROST_DEPTH_INPUTS.map(i => [
      i.key,
      i.kind,
      i.default,
      i.min,
      i.max,
      i.precision,
    ]),
    [
      ['dryUnitWeight', 'unitWeight', 100, 45, 135, 0],
      ['waterContent', 'percent', 15, 1, 100, 1],
      ['conductivity', 'conductivity', 0.78, 0.1, 2, 2],
      ['seasonLength', 'days', 200, 1, 365, 0],
      ['nFreezing', 'factor', 0.75, 0.1, 1.5, 2],
      ['nTemperature', 'factor', 1, 0.1, 1.5, 2],
    ]
  )
  assert.ok(FROST_DEPTH_INPUTS.every(i => i.label))
  assert.deepEqual(defaults, {
    dryUnitWeight: 100,
    waterContent: 15,
    conductivity: 0.78,
    seasonLength: 200,
    nFreezing: 0.75,
    nTemperature: 1,
  })
})

test('worked depth: design freezing index 4000, MAAT 25 °F', () => {
  const d = modBergDepth(4000, 25, worked)
  close(d.nFI, 3000)
  close(d.L, 2160)
  close(d.c, 28.25)
  close(d.vs, 15)
  close(d.vo, 5.95)
  close(d.alpha, 0.397, 0.001)
  close(d.mu, 0.196, 0.001)
  close(d.lambda, 0.886, 0.001)
  assert.equal(d.value.toFixed(2), '6.39')
  assert.equal(toMeters(d.value).toFixed(2), '1.95')
})

// erf and erfcx values from Python's math.erf and math.erfc.
test('erf and erfcx match reference values', () => {
  close(erf(0.5), 0.5204998778130465, 1e-15)
  close(erf(1), 0.8427007929497148, 1e-15)
  close(erf(2.9), 0.9999589021219005, 1e-13)
  close(erf(3.5), 0.9999992569016276, 1e-15)
  close(erf(-1), -0.8427007929497148, 1e-15)
  const relative = (x, expected) => close(erfcx(x) / expected, 1, 1e-8)
  relative(0, 1)
  relative(1, 0.42758357615580705)
  relative(2.99, 0.17954646671027155)
  relative(3, 0.17900115118138993)
  relative(10, 0.05614099274382259)
  relative(26, 0.021683584850562907)
})

// λ from the same equation solved in Python with math.erf, to 12 decimals.
const LAMBDA_REFERENCE = [
  [0, 0.05, 0.991822598691],
  [0, 0.5, 0.929571841292],
  [0.003, 0.196, 0.96889480246],
  [0.15, 0.5, 0.874588431766],
  [0.397, 0.196, 0.885619621697],
  [0.506, 0.126, 0.896599759551],
  [1, 0.05, 0.894842602529],
  [1, 100, 0.06724132674],
  [1.5, 0.05, 0.851180808723],
  [3, 0.05, 0.737023369547],
  [10, 2, 0.080263955992],
]

test('λ matches the exact solution solved independently', () => {
  for (const [alpha, mu, lambda] of LAMBDA_REFERENCE) {
    close(berggrenLambda(alpha, mu), lambda, 1e-9)
  }
})

test('λ solves the equation it comes from', () => {
  for (const [alpha, mu] of [
    [0.397, 0.196],
    [2, 0.01],
    [0.05, 5],
  ]) {
    const xi = berggrenLambda(alpha, mu) * Math.sqrt(mu / 2)
    const left = Math.exp(-xi * xi) / erf(xi) - alpha / erfcx(xi)
    close(left, (Math.sqrt(Math.PI) * xi) / mu, 1e-9 * left)
  }
})

test('λ reproduces the chart readings in TM 5-852-6', () => {
  // Equation 3-8: v_o 6.2 and v_s 16.6 °F, μ 0.20, λ 0.89 from figure 3-1.
  assert.equal(berggrenLambda(6.2 / 16.6, 0.2).toFixed(2), '0.89')
  // Equation 3-18 (a multilayer example): α 1.35, μ 0.83, λ 0.508.
  close(berggrenLambda(1.35, 0.83), 0.508, 0.01)
})

test('λ reproduces the worked example in Andersland and Ladanyi', () => {
  // Example 3.2-1 (2nd ed., 2004): α 0.506 and μ 0.126 give λ 0.90, read
  // from the book's chart. Values as quoted in a summary of the book, not
  // checked against the book itself.
  assert.equal(berggrenLambda(0.506, 0.126).toFixed(2), '0.90')
})

test('λ is 1 with no sensible heat, and falls as α or μ grows', () => {
  close(berggrenLambda(0, 1e-9), 1, 1e-4)
  const values = [0, 0.5, 1, 2, 5].map(alpha => berggrenLambda(alpha, 0.2))
  values.slice(1).forEach((v, i) => assert.ok(v < values[i]))
  const byMu = [0.01, 0.1, 1, 10].map(mu => berggrenLambda(0.5, mu))
  byMu.slice(1).forEach((v, i) => assert.ok(v < byMu[i]))
})

test('λ stays between 0 and 1 at the edges of the input ranges', () => {
  for (const [alpha, mu] of [
    [0, 1e-8],
    [1000, 1e-8],
    [0, 1e5],
    [1000, 1e5],
  ]) {
    const lambda = berggrenLambda(alpha, mu)
    assert.ok(Number.isFinite(lambda) && lambda > 0 && lambda <= 1)
  }
})

test('the soil terms are the ones the depth uses', () => {
  const { L, c } = soilTerms(worked)
  close(L, 2160)
  close(c, 28.25)
  const d = modBergDepth(4000, 25, worked)
  assert.equal(d.L, L)
  assert.equal(d.c, c)
})

test('the median comes from the middle model, or the middle two', () => {
  const m = (model, value) => ({ model, value })
  const odd = [m('a', 3), m('b', 1), m('c', null), m('d', 2)]
  assert.deepEqual(
    medianModels(odd).map(x => x.model),
    ['d']
  )
  const even = [m('a', 4), m('b', 1), m('c', 3), m('d', 2)]
  assert.deepEqual(
    medianModels(even).map(x => x.model),
    ['d', 'c']
  )
  assert.deepEqual(medianModels([m('a', null)]), [])
})

test('inputs entered in metric give the same depth, apart from rounding', () => {
  const weight = fromDisplayUnits('unitWeight', 1602, 'metric')
  const conductivity = fromDisplayUnits('conductivity', 1.35, 'metric')
  const d = modBergDepth(4000, 25, {
    ...worked,
    dryUnitWeight: weight,
    conductivity,
  })
  assert.equal(toMeters(d.value).toFixed(2), '1.95')
})

test('the temperature n-factor scales the departure from 32 °F', () => {
  const below = modBergDepth(4000, 25, worked)
  const above = modBergDepth(4000, 39, worked)
  close(below.vo, 5.95)
  close(above.vo, 5.95)
  close(above.value, below.value)
})

test('MAAT from degree days divides by 366 in a leap year and 365 otherwise', () => {
  const fi = { 1980: { dd: 4900 }, 1981: { dd: 4900 } }
  const ti = { 1980: { dd: 3381 }, 1981: { dd: 3381 } }
  close(periodMaat(fi, ti, 1980, 1980).value, 32 + -1519 / 366)
  close(periodMaat(fi, ti, 1981, 1981).value, 32 + -1519 / 365)
})

test('the period MAAT is the mean of the yearly MAATs over exactly start…end', () => {
  const fi = yearly(range(2028, 2033), 4000)
  const ti = yearly(range(2028, 2033), 1445)
  fi['2030'] = { dd: 5000 }
  ti['2031'] = { dd: 2000 }
  // Outside the period, so they must not count.
  fi['2029'] = { dd: 9000 }
  ti['2033'] = { dd: 9000 }
  const expected =
    (yearMaat(5000, 1445, 2030) +
      yearMaat(4000, 2000, 2031) +
      yearMaat(4000, 1445, 2032)) /
    3
  close(periodMaat(fi, ti, 2030, 2032).value, expected)
})

test("each model's depth uses that model's own design freezing index and MAAT", () => {
  const base = frostDepthResult(build(), period, defaults)
  const series = build({
    plantFreezing: [
      ['CCSM4', 'rcp45', 2040, 9000],
      ['CCSM4', 'rcp45', 2041, 6000],
      ['CCSM4', 'rcp45', 2042, 6000],
    ],
    plantThawing: [['MIROC5', 'rcp45', 2045, 8000]],
  })
  const result = frostDepthResult(series, period, defaults)
  const ccsm4 = result.models.find(m => m.model === 'CCSM4')
  const miroc5 = result.models.find(m => m.model === 'MIROC5')
  // 27 years of 4000 and 9000, 6000, 6000: mean 4300, and squared
  // deviations summing to 30,300,000.
  close(ccsm4.freezingMean, 4300)
  close(ccsm4.freezingSd, Math.sqrt(30_300_000 / 29))
  close(ccsm4.freezingIndex, 4300 + 1.5 * Math.sqrt(30_300_000 / 29))
  close(
    ccsm4.value,
    modBergDepth(ccsm4.freezingIndex, ccsm4.maat, defaults).value
  )
  close(miroc5.freezingIndex, 4000)
  assert.ok(miroc5.maat > base.models.find(m => m.model === 'MIROC5').maat)
  close(
    miroc5.value,
    modBergDepth(miroc5.freezingIndex, miroc5.maat, defaults).value
  )
  assert.notEqual(ccsm4.value, base.models.find(m => m.model === 'CCSM4').value)
  assert.notEqual(
    miroc5.value,
    base.models.find(m => m.model === 'MIROC5').value
  )
  for (const other of result.models) {
    if (other.model === 'CCSM4' || other.model === 'MIROC5') continue
    assert.deepEqual(
      other,
      base.models.find(m => m.model === other.model)
    )
  }
})

test('models are listed in case-insensitive alphabetical order', () => {
  const result = frostDepthResult(build(), period, defaults)
  assert.deepEqual(
    result.models.map(m => m.model),
    SORTED
  )
})

test('the projected depth is the median of the model depths', () => {
  const result = frostDepthResult(stepped(), period, defaults)
  const depths = result.models.map(m => m.value)
  assert.equal(new Set(depths).size, 9)
  const sorted = [...depths].sort((a, b) => a - b)
  assert.equal(result.projected, sorted[4])
  assert.equal(result.ensemble.median, sorted[4])
  assert.equal(result.ensemble.min, sorted[0])
  assert.equal(result.ensemble.max, sorted[8])
  assert.equal(result.ensemble.count, 9)
  assert.equal(result.projectedReason, null)
})

test('an even count of model depths averages the two middle values', () => {
  const series = stepped()
  delete series.freezing.MIROC5.rcp45['2045']
  const result = frostDepthResult(series, period, defaults)
  const depths = result.models.filter(m => m.value !== null).map(m => m.value)
  assert.equal(depths.length, 8)
  const sorted = [...depths].sort((a, b) => a - b)
  close(result.projected, (sorted[3] + sorted[4]) / 2)
})

test('the baseline uses Daymet 1980–2009 only', () => {
  const plain = frostDepthResult(build(), period, defaults)
  const planted = frostDepthResult(
    build({
      plantDaymetFreezing: range(2010, 2017).map(year => [year, 9000]),
      plantDaymetThawing: range(2010, 2017).map(year => [year, 100]),
    }),
    period,
    defaults
  )
  assert.deepEqual(planted.historical, plain.historical)
  close(plain.historical.freezingIndex, 3000)
  const maats = range(1980, 2009).map(year => yearMaat(3000, 2000, year))
  close(plain.historical.maat, maats.reduce((a, b) => a + b) / maats.length)
  close(
    plain.historical.value,
    modBergDepth(3000, plain.historical.maat, defaults).value
  )
})

test('a model with a design freezing index of 0 has no seasonal frost and is left out of the median', () => {
  const series = stepped()
  for (const year of range(2030, 2059)) {
    series.freezing.MIROC5.rcp45[String(year)] = { dd: 0 }
  }
  const result = frostDepthResult(series, period, defaults)
  const miroc5 = result.models.find(m => m.model === 'MIROC5')
  assert.equal(miroc5.value, null)
  assert.equal(miroc5.reason, 'no-seasonal-frost')
  assert.equal(miroc5.freezingIndex, 0)
  assert.equal(frostDepthReasonText(miroc5.reason), 'no seasonal frost')
  assert.equal(result.ensemble.count, 8)
  assert.equal(result.ensemble.of, 9)
  const others = result.models.filter(m => m.value !== null).map(m => m.value)
  assert.equal(result.projected, median(others))
  assert.equal(modBergDepth(0, 30, defaults).value, null)
})

test('when every model has no seasonal frost there is no projected depth, never zero', () => {
  const result = frostDepthResult(
    build({ freezing: 0, thawing: 3000 }),
    period,
    defaults
  )
  assert.ok(result.models.every(m => m.reason === 'no-seasonal-frost'))
  assert.equal(result.projected, null)
  assert.equal(result.projectedReason, 'no-seasonal-frost')
  assert.deepEqual(result.change, { absolute: null, percent: null })
})

test('a baseline with no seasonal frost gives no baseline depth and no change', () => {
  const result = frostDepthResult(
    build({ baselineFreezing: 0 }),
    period,
    defaults
  )
  assert.equal(result.historical.value, null)
  assert.equal(result.historical.reason, 'no-seasonal-frost')
  assert.deepEqual(result.change, { absolute: null, percent: null })
})

test('a model missing a thawing or a freezing year in the period is excluded as incomplete', () => {
  const series = stepped()
  delete series.thawing.MIROC5.rcp45['2045']
  delete series.freezing.CCSM4.rcp45['2033']
  const result = frostDepthResult(series, period, defaults)
  assert.deepEqual(
    result.models.filter(m => m.value === null).map(m => [m.model, m.reason]),
    [
      ['CCSM4', 'incomplete'],
      ['MIROC5', 'incomplete'],
    ]
  )
  assert.equal(result.ensemble.count, 7)
  assert.equal(frostDepthReasonText('incomplete'), 'no data for this period')
})

test('a model in only one of the two series is listed and excluded as incomplete', () => {
  const series = build()
  delete series.thawing.MIROC5
  delete series.freezing.CCSM4
  const result = frostDepthResult(series, period, defaults)
  assert.deepEqual(
    result.models.map(m => m.model),
    SORTED
  )
  assert.deepEqual(
    result.models.filter(m => m.value === null).map(m => [m.model, m.reason]),
    [
      ['CCSM4', 'incomplete'],
      ['MIROC5', 'incomplete'],
    ]
  )
})

test('the change from baseline is absolute in feet, without a percent below a 1 ft baseline', () => {
  assert.deepEqual(depthChange(3, 2), { absolute: 1, percent: 50 })
  assert.deepEqual(depthChange(1.5, 1), { absolute: 0.5, percent: 50 })
  assert.equal(depthChange(1.5, 0.99).percent, null)
  close(depthChange(1.5, 0.99).absolute, 0.51)
  assert.deepEqual(depthChange(null, 2), { absolute: null, percent: null })
  assert.deepEqual(depthChange(2, null), { absolute: null, percent: null })

  const deep = frostDepthResult(build(), period, defaults)
  assert.ok(deep.historical.value >= 1)
  close(deep.change.absolute, deep.projected - deep.historical.value)
  close(
    deep.change.percent,
    ((deep.projected - deep.historical.value) / deep.historical.value) * 100
  )

  const shallow = frostDepthResult(
    build({ baselineFreezing: 50, baselineThawing: 4000 }),
    period,
    defaults
  )
  assert.ok(shallow.historical.value > 0 && shallow.historical.value < 1)
  close(shallow.change.absolute, shallow.projected - shallow.historical.value)
  assert.equal(shallow.change.percent, null)
})

test('a unit switch converts the shown value without changing the stored one', () => {
  const weight = input('dryUnitWeight')
  const stored = 120
  assert.equal(displayValue(weight, stored, 'metric'), 1922)
  assert.equal(displayValue(weight, stored, 'imperial'), 120)
  // Re-entering the rounded metric value would not give back exactly 120,
  // which is why the stored value only changes when the field is edited.
  assert.notEqual(fromDisplayUnits('unitWeight', 1922, 'metric'), 120)
  close(toDisplayUnits('unitWeight', 1, 'metric'), 16.0185)
  close(toDisplayUnits('conductivity', 1, 'metric'), 1.730735)
  close(fromDisplayUnits('conductivity', 1.730735, 'metric'), 1)
  assert.equal(toDisplayUnits('percent', 15, 'metric'), 15)
  assert.equal(toDisplayUnits('unitWeight', 120, 'imperial'), 120)
})

test('depths convert from feet to meters', () => {
  close(toMeters(10), 3.048)
})

test('range check in display units against the range rounded outward', () => {
  const weight = input('dryUnitWeight')
  assert.deepEqual(displayRange(weight, 'metric'), { min: 720, max: 2163 })
  assert.deepEqual(displayRange(weight, 'imperial'), { min: 45, max: 135 })
  assert.deepEqual(displayRange(input('conductivity'), 'metric'), {
    min: 0.17,
    max: 3.47,
  })
  close(
    checkInput(weight, 2163, 'metric').value,
    fromDisplayUnits('unitWeight', 2163, 'metric')
  )
  assert.deepEqual(checkInput(weight, 2200, 'metric'), {
    value: null,
    reason: 'out-of-range',
  })
  assert.deepEqual(checkInput(weight, '', 'metric'), {
    value: null,
    reason: 'empty',
  })
  const water = input('waterContent')
  assert.deepEqual(checkInput(water, 80, 'imperial'), { value: 80 })
  assert.deepEqual(checkInput(water, 120, 'imperial'), {
    value: null,
    reason: 'out-of-range',
  })
  assert.deepEqual(checkInput(water, '', 'imperial'), {
    value: null,
    reason: 'empty',
  })
  assert.deepEqual(checkInput(water, 15, 'metric'), { value: 15 })
  assert.deepEqual(checkInput(input('nFreezing'), 0.1, 'imperial'), {
    value: 0.1,
  })
})

test('a value with more decimals than the field shows is used as shown', () => {
  // The printed inputs and the field show the field's precision, so the
  // depth must come from the same value.
  assert.deepEqual(checkInput(input('conductivity'), '0.744', 'imperial'), {
    value: 0.74,
  })
  assert.deepEqual(checkInput(input('dryUnitWeight'), '100.4', 'imperial'), {
    value: 100,
  })
  close(
    checkInput(input('dryUnitWeight'), '1922.4', 'metric').value,
    1922 / 16.0185
  )
})

test('results do not depend on key order, and switching scenario back is identical', () => {
  const series = stepped()
  const reordered = {
    freezing: Object.fromEntries(Object.entries(series.freezing).reverse()),
    thawing: Object.fromEntries(Object.entries(series.thawing).reverse()),
  }
  assert.deepEqual(
    frostDepthResult(reordered, period, defaults),
    frostDepthResult(series, period, defaults)
  )
  const before = frostDepthResult(series, period, defaults)
  frostDepthResult(series, { ...period, scenario: 'rcp85' }, defaults)
  assert.deepEqual(frostDepthResult(series, period, defaults), before)
})
