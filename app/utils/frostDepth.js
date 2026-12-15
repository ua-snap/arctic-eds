// Modified Berggren frost depth calculations, following UFC 3-130-06. Plain
// functions with no framework imports, so they can be tested directly with
// Node.
//
// Everything is calculated in imperial units: degree days in °F·days (as the
// degree-day endpoints return them, see designIndex.js), temperatures in °F,
// dry unit weight in lb/ft³, water content in percent, conductivity in
// BTU/hr·ft·°F and depths in feet. Inputs are stored in these units too; the
// metric/imperial toggle only changes how they are shown and entered.
// Nothing is rounded along the way; converting and rounding happen only for
// display.
//
// Each model's depth comes from its own design freezing index and its own
// mean annual air temperature (MAAT) for the period. The projected depth is
// the median of the model depths, so every model counts once.

import {
  BASELINE_END,
  BASELINE_MODEL,
  BASELINE_SCENARIO,
  BASELINE_START,
  PERIOD_PRESETS,
  SCENARIOS,
  ensembleStats,
  historicalDesignIndex,
  modelDesignIndices,
  modelNames,
  periodValues,
  reasonText,
} from './designIndex.js'

// Below this baseline depth (ft), a percent change is too sensitive to small
// absolute changes to be meaningful, so only the absolute change is given.
export const NEAR_ZERO_DEPTH = 1

// The six soil and site values, with the notebook's defaults and ranges in
// imperial units. `precision` is the number of decimals a field shows and
// accepts, in either unit system.
export const FROST_DEPTH_INPUTS = [
  {
    key: 'dryUnitWeight',
    label: 'Soil dry unit weight',
    kind: 'unitWeight',
    default: 100,
    min: 20,
    max: 135,
    precision: 0,
  },
  {
    key: 'waterContent',
    label: 'Gravimetric water content',
    kind: 'percent',
    default: 15,
    min: 1,
    max: 50,
    precision: 1,
  },
  {
    key: 'conductivity',
    label: 'Average thermal conductivity, frozen and thawed',
    kind: 'conductivity',
    default: 0.78,
    min: 0.1,
    max: 2,
    precision: 2,
  },
  {
    key: 'seasonLength',
    label: 'Freezing season length',
    kind: 'days',
    default: 200,
    min: 1,
    max: 365,
    precision: 0,
  },
  {
    key: 'nFreezing',
    label: 'n-factor, air to surface freezing index (n_FI)',
    kind: 'factor',
    default: 0.75,
    min: 0.1,
    max: 1.5,
    precision: 2,
  },
  {
    key: 'nTemperature',
    label: 'n-factor, air to surface temperature (n_T)',
    kind: 'factor',
    default: 0.85,
    min: 0.1,
    max: 1.5,
    precision: 2,
  },
]

export function defaultFrostDepthInputs() {
  return Object.fromEntries(FROST_DEPTH_INPUTS.map(i => [i.key, i.default]))
}

// Metric units per imperial unit. Kinds not listed are the same in both.
const METRIC_PER_IMPERIAL = {
  unitWeight: 16.0185, // kg/m³ per lb/ft³
  conductivity: 1.730735, // W/m·K per BTU/hr·ft·°F
}

export function toDisplayUnits(kind, value, units) {
  return units === 'metric' ? value * (METRIC_PER_IMPERIAL[kind] ?? 1) : value
}

export function fromDisplayUnits(kind, value, units) {
  return units === 'metric' ? value / (METRIC_PER_IMPERIAL[kind] ?? 1) : value
}

export const toMeters = feet => feet * 0.3048
export const toCelsiusDays = fahrenheitDays => (fahrenheitDays * 5) / 9
export const toCelsius = fahrenheit => ((fahrenheit - 32) * 5) / 9

// Rounds to `precision` decimals in the given direction. The scaled value is
// first cleaned of floating-point noise, so 0.1 × 100 doesn't floor to 9.
function roundAt(value, precision, round = Math.round) {
  const scale = 10 ** precision
  return round(Number((value * scale).toFixed(6))) / scale
}

// What a field shows for a stored (imperial) value.
export function displayValue(input, stored, units) {
  return roundAt(toDisplayUnits(input.kind, stored, units), input.precision)
}

// The field's range in display units, rounded outward to its precision so
// the limits shown are always accepted.
export function displayRange(input, units) {
  return {
    min: roundAt(
      toDisplayUnits(input.kind, input.min, units),
      input.precision,
      Math.floor
    ),
    max: roundAt(
      toDisplayUnits(input.kind, input.max, units),
      input.precision,
      Math.ceil
    ),
  }
}

// Checks a value entered in display units. Gives the value to store
// (imperial), or null with the reason it can't be used. Extra decimals are
// rounded off, so the depth comes from the value the field and the printed
// inputs show.
export function checkInput(input, raw, units) {
  const entered = raw === null || raw === undefined ? NaN : Number(raw)
  if (String(raw ?? '').trim() === '' || !Number.isFinite(entered)) {
    return { value: null, reason: 'empty' }
  }
  const value = roundAt(entered, input.precision)
  const { min, max } = displayRange(input, units)
  if (value < min || value > max) {
    return { value: null, reason: 'out-of-range' }
  }
  return { value: fromDisplayUnits(input.kind, value, units) }
}

// One depth (ft) from a design freezing index (°F·days), a MAAT (°F) and
// the inputs. A surface freezing index of zero or less means no seasonal
// frost. The intermediate values are returned too.
export function modBergDepth(freezingIndex, maat, inputs) {
  const nFI = inputs.nFreezing * freezingIndex
  if (nFI <= 0) return { value: null, nFI, reason: 'no-seasonal-frost' }
  const w = inputs.waterContent / 100
  const L = 144 * inputs.dryUnitWeight * w
  const c = inputs.dryUnitWeight * (0.17 + 0.75 * w)
  const vs = nFI / inputs.seasonLength
  // The n-factor scales the departure from freezing, not the temperature.
  const vo = inputs.nTemperature * Math.abs(maat - 32)
  const alpha = vo / vs
  const mu = (vs * c) / L
  const lambda = 1 / Math.sqrt(1 + mu * (alpha + 0.5))
  const value = lambda * Math.sqrt((48 * inputs.conductivity * nFI) / L)
  return { value, nFI, L, c, vs, vo, alpha, mu, lambda }
}

function daysIn(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365
}

// The mean over start…end of each year's MAAT. Both indices are yearly sums
// of daily departures from 32 °F, so their difference over the days in the
// year is that year's mean departure. Needs every year of both series.
export function periodMaat(freezingYears, thawingYears, start, end) {
  const fi = periodValues(freezingYears, start, end)
  const ti = periodValues(thawingYears, start, end)
  if (!fi.complete || !ti.complete) return { value: null, reason: 'incomplete' }
  const total = fi.values.reduce(
    (sum, { year, dd }, i) => sum + 32 + (ti.values[i].dd - dd) / daysIn(year),
    0
  )
  return { value: total / fi.values.length }
}

function depthFrom(freezingIndex, maat, inputs) {
  if (freezingIndex.value === null) {
    return { value: null, reason: freezingIndex.reason }
  }
  if (maat.value === null) return { value: null, reason: maat.reason }
  const { value, reason } = modBergDepth(
    freezingIndex.value,
    maat.value,
    inputs
  )
  return value === null ? { value, reason } : { value }
}

// Every model in either series, so one missing from the other is listed and
// excluded as incomplete.
function modelDepths(
  { freezing, thawing },
  { scenario, start, end, n },
  inputs
) {
  const indices = new Map(
    modelDesignIndices(freezing, { scenario, start, end, n }).map(r => [
      r.model,
      r,
    ])
  )
  return modelNames({ ...freezing, ...thawing }).map(model => {
    const fi = indices.get(model) ?? { value: null, reason: 'incomplete' }
    const maat = periodMaat(
      freezing?.[model]?.[scenario],
      thawing?.[model]?.[scenario],
      start,
      end
    )
    return {
      model,
      freezingIndex: fi.value,
      maat: maat.value,
      ...depthFrom(fi, maat, inputs),
    }
  })
}

function historicalDepth({ freezing, thawing }, n, inputs) {
  const fi = historicalDesignIndex(freezing, n)
  const maat = periodMaat(
    freezing?.[BASELINE_MODEL]?.[BASELINE_SCENARIO],
    thawing?.[BASELINE_MODEL]?.[BASELINE_SCENARIO],
    BASELINE_START,
    BASELINE_END
  )
  return {
    freezingIndex: fi.value,
    maat: maat.value,
    ...depthFrom(fi, maat, inputs),
  }
}

export function depthChange(value, historical) {
  if (value === null || historical === null) {
    return { absolute: null, percent: null }
  }
  const absolute = value - historical
  const percent =
    historical >= NEAR_ZERO_DEPTH ? (absolute / historical) * 100 : null
  return { absolute, percent }
}

// Everything the section shows for one scenario, period, N and set of
// inputs. `series` is { freezing, thawing }.
export function frostDepthResult(series, { scenario, start, end, n }, inputs) {
  const models = modelDepths(series, { scenario, start, end, n }, inputs)
  const historical = historicalDepth(series, n, inputs)
  const ensemble = ensembleStats(models)
  let projectedReason = null
  if (ensemble.count === 0) {
    projectedReason = models.some(m => m.reason === 'no-seasonal-frost')
      ? 'no-seasonal-frost'
      : 'no-models'
  }
  return {
    models,
    ensemble,
    projected: ensemble.median,
    projectedReason,
    historical,
    change: depthChange(ensemble.median, historical.value),
  }
}

// An axis range that stays put across scenarios and preset periods for the
// current N and inputs: it covers every model depth for both scenarios and
// all presets, plus the baseline depth. A custom period ({ start, end }, both
// scenarios) widens it only when its depths fall outside. Changing an input
// rescales it.
export function frostDepthDomain(series, n, inputs, custom) {
  const values = []
  const collect = period => {
    for (const m of modelDepths(series, { ...period, n }, inputs)) {
      if (m.value !== null) values.push(m.value)
    }
  }
  for (const scenario of SCENARIOS) {
    for (const [start, end] of PERIOD_PRESETS) collect({ scenario, start, end })
    if (custom) collect({ scenario, start: custom.start, end: custom.end })
  }
  const historical = historicalDepth(series, n, inputs).value
  if (historical !== null) values.push(historical)
  if (values.length === 0) return null
  return [Math.min(...values), Math.max(...values)]
}

const REASONS = {
  'no-seasonal-frost': 'no seasonal frost',
}

export function frostDepthReasonText(reason) {
  return REASONS[reason] ?? reasonText(reason)
}
