// Design freezing and thawing index calculations. Plain functions with no
// framework imports, so they can be tested directly with Node.
//
// The degree-day endpoints return
//   { model: { scenario: { "year": { dd } } }, daymet: { modeled_baseline: … } }
// in °F·days, one value per calendar year. Every value here stays in °F·days
// at full precision; converting and rounding happen only for display.
//
// A model's design index is the mean of its annual values in the period plus
// 1.5 times their standard deviation, as UFC 3-130-01 (2026, paragraph 2-5.3)
// directs for pavement and foundation design. The projected design index is
// the median of the model design indices, so every model counts once however
// its years are spread.

export const BASELINE_MODEL = 'daymet'
export const BASELINE_SCENARIO = 'modeled_baseline'

export const BASELINE_START = 1980
export const BASELINE_END = 2009

// Below this historical design index (°F·days), a percent change is too
// sensitive to small absolute changes to be meaningful, so only the absolute
// change is given.
export const NEAR_ZERO_HISTORICAL = 50

export const PERIOD_PRESETS = [
  [2030, 2059],
  [2040, 2069],
  [2050, 2079],
  [2060, 2089],
  [2070, 2099],
]

export const SCENARIOS = ['rcp45', 'rcp85']

// How many standard deviations above the mean the design index sits.
export const STANDARD_DEVIATIONS = 1.5

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

// The models in the response, alphabetically and ignoring case, so rows keep
// the same order in both charts and for every input.
export function modelNames(series) {
  return Object.keys(series ?? {})
    .filter(name => name !== BASELINE_MODEL)
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
}

// The values for start…end (inclusive). Complete only when every year has a
// finite number.
export function periodValues(years, start, end) {
  const values = []
  let complete = isPlainObject(years)
  for (let year = start; year <= end; year++) {
    const dd = complete ? years[String(year)]?.dd : undefined
    if (typeof dd === 'number' && Number.isFinite(dd)) {
      values.push({ year, dd })
    } else {
      complete = false
    }
  }
  return { values, complete }
}

// The mean plus STANDARD_DEVIATIONS sample standard deviations (n − 1 in
// the denominator) of the values. A standard deviation needs two values.
export function designIndexOf(values) {
  if (values.length < 2) return { value: null, reason: 'too-few-years' }
  const count = values.length
  const mean = values.reduce((sum, v) => sum + v.dd, 0) / count
  const squares = values.reduce((sum, v) => sum + (v.dd - mean) ** 2, 0)
  const sd = Math.sqrt(squares / (count - 1))
  return { value: mean + STANDARD_DEVIATIONS * sd, mean, sd }
}

function designIndexFor(years, start, end) {
  const { values, complete } = periodValues(years, start, end)
  if (!complete) return { value: null, reason: 'incomplete' }
  return designIndexOf(values)
}

export function median(values) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function ensembleStats(models) {
  const values = models.filter(m => m.value !== null).map(m => m.value)
  if (values.length === 0) {
    return {
      median: null,
      mean: null,
      min: null,
      max: null,
      count: 0,
      of: models.length,
    }
  }
  return {
    median: median(values),
    mean: values.reduce((a, b) => a + b, 0) / values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    count: values.length,
    of: models.length,
  }
}

export function modelDesignIndices(series, { scenario, start, end }) {
  return modelNames(series).map(model => ({
    model,
    ...designIndexFor(series[model]?.[scenario], start, end),
  }))
}

export function historicalDesignIndex(series) {
  return designIndexFor(
    series?.[BASELINE_MODEL]?.[BASELINE_SCENARIO],
    BASELINE_START,
    BASELINE_END
  )
}

export function change(value, historical) {
  if (value === null || historical === null) {
    return { absolute: null, percent: null }
  }
  const absolute = value - historical
  const percent =
    historical >= NEAR_ZERO_HISTORICAL ? (absolute / historical) * 100 : null
  return { absolute, percent }
}

// How far a model's own 1980–2009 design index sits from Daymet's. The model
// data are bias-adjusted to Daymet, but their year-to-year spread needn't
// match, so part of any change from Daymet is this offset.
function ownOffset(series, model, scenario, historical) {
  const own = designIndexFor(
    series[model]?.[scenario],
    BASELINE_START,
    BASELINE_END
  ).value
  return { own, ...change(own, historical) }
}

// Everything the section shows for one index and one set of inputs.
export function designIndexResult(series, { scenario, start, end }) {
  const historical = historicalDesignIndex(series)
  const models = modelDesignIndices(series, { scenario, start, end }).map(
    result => ({
      ...result,
      change: change(result.value, historical.value),
      offset: ownOffset(series, result.model, scenario, historical.value),
    })
  )
  const ensemble = ensembleStats(models)
  const owns = models.map(m => m.offset.own).filter(v => v !== null)
  const ownMedian = median(owns)
  return {
    models,
    ensemble,
    projected: ensemble.median,
    projectedReason: ensemble.count === 0 ? 'no-models' : null,
    historical,
    change: change(ensemble.median, historical.value),
    offset: { own: ownMedian, ...change(ownMedian, historical.value) },
  }
}

// An x-axis range for one index that stays put across scenarios and
// preset periods: it covers every model design index for both scenarios and
// all presets, plus the historical value. A custom period ({ start, end },
// both scenarios) widens it only when its values fall outside.
export function stableDomain(series, custom) {
  const values = []
  const collect = input => {
    for (const m of modelDesignIndices(series, input)) {
      if (m.value !== null) values.push(m.value)
    }
  }
  for (const scenario of SCENARIOS) {
    for (const [start, end] of PERIOD_PRESETS) collect({ scenario, start, end })
    if (custom) collect({ scenario, start: custom.start, end: custom.end })
  }
  const historical = historicalDesignIndex(series).value
  if (historical !== null) values.push(historical)
  if (values.length === 0) return null
  return [Math.min(...values), Math.max(...values)]
}

const REASONS = {
  incomplete: 'no data for this period',
  'too-few-years': 'fewer than two years in the period',
  'no-models': 'no model has data for the whole period',
}

export function reasonText(reason) {
  return REASONS[reason] ?? 'not available'
}

function csvField(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// One CSV per index: metadata lines starting with "#", then for each scenario
// a row per model and the ensemble statistics, and last the historical value.
// `results` is [{ scenario: 'RCP 4.5', result }]; `convert` turns °F·days
// into the display unit.
export function designIndexCsv(results, { index, period, unit, convert }) {
  // Rounded as the page rounds them (half away from zero), so the file
  // matches what's on screen.
  const round = v => (v === null ? '' : Number(convert(v).toFixed(0)))
  const pct = v => (v === null ? '' : Number(v.toFixed(0)))
  // A standard deviation converts by the same factor as a difference.
  const roundOf = v => (v === undefined ? '' : round(v))
  const included = ({ scenario, result }) => {
    const excluded = result.models.filter(m => m.value === null)
    return (
      `# Models included, ${scenario}: ${result.ensemble.count} of ${result.ensemble.of}` +
      (excluded.length
        ? ` (excluded: ${excluded
            .map(m => `${m.model}, ${reasonText(m.reason)}`)
            .join('; ')})`
        : '')
    )
  }
  const lines = [
    `# ${index}`,
    `# Scenarios: ${results.map(r => r.scenario).join(', ')}`,
    `# Period: ${period}`,
    `# Design index: mean plus ${STANDARD_DEVIATIONS} standard deviations of the annual values per model; projected value is the ensemble median of the model design indices`,
    `# Historical baseline: Daymet, ${BASELINE_START}–${BASELINE_END}`,
    `# Units: ${unit}`,
    ...results.map(included),
  ]
  const header = [
    'scenario',
    'model',
    'design_index',
    'change_from_historical',
    'percent_change',
    'own_1980_2009_offset_from_daymet',
    'mean',
    'standard_deviation',
    'note',
  ]
  const rows = results.flatMap(({ scenario, result }) => {
    const e = result.ensemble
    const statRow = (label, value) => [
      scenario,
      label,
      round(value),
      '',
      '',
      '',
      '',
      '',
      '',
    ]
    return [
      ...result.models.map(m => [
        scenario,
        m.model,
        round(m.value),
        round(m.change.absolute),
        pct(m.change.percent),
        round(m.offset.absolute),
        roundOf(m.mean),
        roundOf(m.sd),
        m.value === null ? reasonText(m.reason) : '',
      ]),
      [
        scenario,
        'Ensemble median',
        round(e.median),
        round(result.change.absolute),
        pct(result.change.percent),
        round(result.offset.absolute),
        '',
        '',
        result.projectedReason ? reasonText(result.projectedReason) : '',
      ],
      statRow('Ensemble mean', e.mean),
      statRow('Ensemble minimum', e.min),
      statRow('Ensemble maximum', e.max),
    ]
  })
  // Daymet is the same for every scenario.
  const historical = results[0].result.historical
  rows.push([
    '',
    'Historical (Daymet)',
    round(historical.value),
    '',
    '',
    '',
    roundOf(historical.mean),
    roundOf(historical.sd),
    historical.value === null ? reasonText(historical.reason) : '',
  ])
  return (
    [
      ...lines,
      header.join(','),
      ...rows.map(r => r.map(csvField).join(',')),
    ].join('\n') + '\n'
  )
}
