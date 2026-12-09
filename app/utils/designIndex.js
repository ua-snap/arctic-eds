// Design freezing and thawing index calculations. Plain functions with no
// framework imports, so they can be tested directly with Node.
//
// The degree-day endpoints return
//   { model: { scenario: { "year": { dd } } }, daymet: { modeled_baseline: … } }
// in °F·days, one value per calendar year. Every value here stays in °F·days
// at full precision; converting and rounding happen only for display.
//
// A model's design index is the mean of its N largest annual values in the
// period. The projected design index is the median of the model design
// indices, so every model counts once however its years are spread.

const BASELINE_MODEL = 'daymet'
const BASELINE_SCENARIO = 'modeled_baseline'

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
  [2070, 2099],
]

const SCENARIOS = ['rcp45', 'rcp85']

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
function periodValues(years, start, end) {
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

function byMostExtreme(a, b) {
  return a.dd !== b.dd ? b.dd - a.dd : a.year - b.year
}

// The mean of the n largest values. Tied values give the same mean whichever
// is picked; the earlier year is listed first.
export function designIndexOf(values, n) {
  if (!Number.isInteger(n) || n < 1 || n > values.length) {
    return { value: null, used: [], reason: 'invalid-n' }
  }
  const used = [...values].sort(byMostExtreme).slice(0, n)
  const value = used.reduce((sum, v) => sum + v.dd, 0) / n
  return { value, used }
}

function designIndexFor(years, start, end, n) {
  const { values, complete } = periodValues(years, start, end)
  if (!Number.isInteger(n) || n < 1 || n > end - start + 1) {
    return { value: null, used: [], reason: 'invalid-n' }
  }
  if (!complete) {
    return { value: null, used: [], reason: 'incomplete' }
  }
  return designIndexOf(values, n)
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

export function modelDesignIndices(series, { scenario, start, end, n }) {
  return modelNames(series).map(model => ({
    model,
    ...designIndexFor(series[model]?.[scenario], start, end, n),
  }))
}

export function historicalDesignIndex(series, n) {
  return designIndexFor(
    series?.[BASELINE_MODEL]?.[BASELINE_SCENARIO],
    BASELINE_START,
    BASELINE_END,
    n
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
// data are bias-adjusted to Daymet, but their most extreme years needn't
// match, so part of any change from Daymet is this offset.
function ownOffset(series, model, scenario, n, historical) {
  const own = designIndexFor(
    series[model]?.[scenario],
    BASELINE_START,
    BASELINE_END,
    n
  ).value
  return { own, ...change(own, historical) }
}

// Everything the section shows for one index and one set of inputs.
export function designIndexResult(series, { scenario, start, end, n }) {
  const historical = historicalDesignIndex(series, n)
  const models = modelDesignIndices(series, { scenario, start, end, n }).map(
    result => ({
      ...result,
      change: change(result.value, historical.value),
      offset: ownOffset(series, result.model, scenario, n, historical.value),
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

// An x-axis range for one index and N that stays put across scenarios and
// preset periods: it covers every model design index for both scenarios and
// all presets, plus the historical value. A custom period widens it only when
// its values fall outside.
export function stableDomain(series, n, custom) {
  const values = []
  const periods = [...PERIOD_PRESETS]
  for (const scenario of SCENARIOS) {
    for (const [start, end] of periods) {
      for (const m of modelDesignIndices(series, { scenario, start, end, n })) {
        if (m.value !== null) values.push(m.value)
      }
    }
  }
  if (custom) {
    for (const m of modelDesignIndices(series, { ...custom, n })) {
      if (m.value !== null) values.push(m.value)
    }
  }
  const historical = historicalDesignIndex(series, n).value
  if (historical !== null) values.push(historical)
  if (values.length === 0) return null
  return [Math.min(...values), Math.max(...values)]
}

const REASONS = {
  incomplete: 'no data for this period',
  'invalid-n': 'fewer years in the period than the number of extreme years',
  'no-models': 'no model has data for the whole period',
}

export function reasonText(reason) {
  return REASONS[reason] ?? 'not available'
}

function csvField(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

// One CSV per index: metadata lines starting with "#", then a row per model,
// the ensemble statistics and the historical value. `convert` turns °F·days
// into the display unit.
export function designIndexCsv(
  result,
  { index, scenario, period, n, unit, convert }
) {
  const round = v => (v === null ? '' : Math.round(convert(v)))
  const pct = v => (v === null ? '' : Math.round(v))
  const excluded = result.models.filter(m => m.value === null)
  const lines = [
    `# ${index}`,
    `# Scenario: ${scenario}`,
    `# Period: ${period}`,
    `# Mean of the ${n} most extreme years per model; projected value is the ensemble median of the model design indices`,
    `# Historical baseline: Daymet, ${BASELINE_START}–${BASELINE_END}`,
    `# Units: ${unit}`,
    `# Models included: ${result.ensemble.count} of ${result.ensemble.of}` +
      (excluded.length
        ? ` (excluded: ${excluded
            .map(m => `${m.model}, ${reasonText(m.reason)}`)
            .join('; ')})`
        : ''),
  ]
  const header = [
    'model',
    'design_index',
    'change_from_historical',
    'percent_change',
    'own_1980_2009_offset_from_daymet',
    'extreme_years',
    'note',
  ]
  const rows = result.models.map(m => [
    m.model,
    round(m.value),
    round(m.change.absolute),
    pct(m.change.percent),
    round(m.offset.absolute),
    m.used.map(v => `${v.year}: ${Math.round(convert(v.dd))}`).join('; '),
    m.value === null ? reasonText(m.reason) : '',
  ])
  const e = result.ensemble
  const statRow = (label, value) => [label, round(value), '', '', '', '', '']
  rows.push(
    [
      'Ensemble median',
      round(e.median),
      round(result.change.absolute),
      pct(result.change.percent),
      round(result.offset.absolute),
      '',
      result.projectedReason ? reasonText(result.projectedReason) : '',
    ],
    statRow('Ensemble mean', e.mean),
    statRow('Ensemble minimum', e.min),
    statRow('Ensemble maximum', e.max),
    [
      'Historical (Daymet)',
      round(result.historical.value),
      '',
      '',
      '',
      result.historical.used
        .map(v => `${v.year}: ${Math.round(convert(v.dd))}`)
        .join('; '),
      result.historical.value === null
        ? reasonText(result.historical.reason)
        : '',
    ]
  )
  return (
    [
      ...lines,
      header.join(','),
      ...rows.map(r => r.map(csvField).join(',')),
    ].join('\n') + '\n'
  )
}
