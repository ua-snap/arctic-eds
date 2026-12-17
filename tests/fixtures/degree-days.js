// Handmade degree-day series shaped like the API's JSON response for
// /degree_days/{freezing,thawing}_index/{lat}/{lng}:
//   { model: { scenario: { "year": { dd } } } }
// Every model-year gets a flat background value, then planted values make
// each model's design index easy to work out by hand (see the tests): the
// mean of the period's values plus 1.5 times their standard deviation.
// The API's daymet series runs to 2017, but the baseline is 1980–2009, so
// values planted in 2010–2017 must never count.

// In the order the section lists them: alphabetical, ignoring case.
export const MODELS = [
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

const range = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i)

const series = (years, dd) =>
  Object.fromEntries(years.map(year => [String(year), { dd }]))

function build({ background, baseline, planted, plantedBaseline }) {
  const data = {}
  for (const model of MODELS) {
    data[model] = {
      rcp45: series(range(1950, 2099), background),
      rcp85: series(range(1950, 2099), background),
    }
  }
  data.daymet = { modeled_baseline: series(range(1980, 2017), baseline) }

  for (const [model, scenario, year, dd] of planted) {
    data[model][scenario][String(year)] = { dd }
  }
  for (const [year, dd] of plantedBaseline) {
    data.daymet.modeled_baseline[String(year)] = { dd }
  }
  return data
}

// Sets every year of a 30-year period to `design` − 150, then moves four of
// them by +250, +150, +50 and −450, the last year among them. Those four
// sum to zero, so the mean stays at design − 150, and their squares sum to
// 290,000, so the standard deviation is √(290,000 / 29) = 100 exactly. The
// design index is then the mean plus 150: `design`. Dropping the last year
// would change it, so it counts only if the end year is inclusive.
const MOVES = { 1: 50, 15: 150, 22: -450, 29: 250 }
const spread = (start, design) =>
  range(start, start + 29).map((year, i) => [
    year,
    design - 150 + (MOVES[i] ?? 0),
  ])

// Freezing: under RCP 4.5, 2030–2059, the nth model (1–9) has a design index
// of 1000 + 100n: 1,100 … 1,900, and the median is the 5th model's, 1,500.
// Under RCP 8.5 they're 2000 + 100n, so the median is 2,500. Outside
// 2030–2059 every model-year is 1,000. The Daymet 1980–2009 design index is
// 1,200.
const plantSpread = (model, scenario, design) =>
  spread(2030, design).map(([year, dd]) => [model, scenario, year, dd])
const freezingPlants = MODELS.flatMap((model, i) => [
  ...plantSpread(model, 'rcp45', 1100 + 100 * i),
  ...plantSpread(model, 'rcp85', 2100 + 100 * i),
])

const freezing = ({ plantedBaseline }) =>
  build({
    background: 1000,
    baseline: 1000,
    planted: [
      ...freezingPlants,
      // Just outside the default period.
      ['inmcm4', 'rcp45', 2060, 9999],
    ],
    plantedBaseline: plantedBaseline ?? [
      ...spread(1980, 1200),
      // After the baseline period: would raise the baseline if it counted.
      [2012, 9000],
    ],
  })

export const freezingIndex = freezing({})

// CCSM4 (the 3rd model, 1,300) is missing a year of the default period, so
// the median is over the other 8: (1,500 + 1,600) / 2 = 1,550.
export const freezingIndexIncomplete = structuredClone(freezingIndex)
freezingIndexIncomplete.CCSM4.rcp45['2040'] = { dd: null }

// The Daymet design index equals the ensemble median, 1,500, so the two
// reference lines coincide.
export const freezingIndexNearEqual = freezing({
  plantedBaseline: spread(1980, 1500),
})

// Daymet is missing a baseline year, so there's no historical value.
export const freezingIndexNoHistorical = structuredClone(freezingIndex)
delete freezingIndexNoHistorical.daymet.modeled_baseline['1995']

// Thawing: every model-year is 2,000, and the Daymet baseline is zero, as at
// a high-elevation cell that never thaws.
export const thawingIndex = build({
  background: 2000,
  baseline: 0,
  planted: [],
  // After the baseline period: would make the baseline non-zero if it
  // counted.
  plantedBaseline: [[2015, 500]],
})
