// Handmade degree-day series shaped like the API's JSON response for
// /degree_days/{freezing,thawing}_index/{lat}/{lng}:
//   { model: { scenario: { "year": { dd } } } }
// Every model-year gets a flat background value, then planted values make
// each model's design index easy to work out by hand (see the tests).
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

function build({
  models = MODELS,
  background,
  baseline,
  planted,
  plantedBaseline,
}) {
  const data = {}
  for (const model of models) {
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

// Freezing: under RCP 4.5, 2030–2059, the nth model (1–9) has three years
// at 1000 + 100n, so its design index is that value: 1,100 … 1,900, and the
// median is the 5th model's, 1,500. One of the three is 2059, which counts
// only if the end year is inclusive. Under RCP 8.5 they're 2000 + 100n, so
// the median is 2,500. The Daymet 1980–2009 design index is 1,200.
const freezingPlants = MODELS.flatMap((model, i) => [
  [model, 'rcp45', 2031, 1100 + 100 * i],
  [model, 'rcp45', 2045, 1100 + 100 * i],
  [model, 'rcp45', 2059, 1100 + 100 * i],
  [model, 'rcp85', 2040, 2100 + 100 * i],
  [model, 'rcp85', 2041, 2100 + 100 * i],
  [model, 'rcp85', 2042, 2100 + 100 * i],
])

const freezing = ({ models, plantedBaseline }) =>
  build({
    models,
    background: 1000,
    baseline: 1000,
    planted: [
      ...freezingPlants,
      // Just outside the default period.
      ['inmcm4', 'rcp45', 2060, 9999],
    ],
    plantedBaseline: plantedBaseline ?? [
      [2000, 1300],
      [1999, 1200],
      [1990, 1100],
      // After the baseline period: would top the baseline if it counted.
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
  plantedBaseline: [
    [2000, 1500],
    [1999, 1500],
    [1990, 1500],
  ],
})

// Daymet is missing a baseline year, so there's no historical value.
export const freezingIndexNoHistorical = structuredClone(freezingIndex)
delete freezingIndexNoHistorical.daymet.modeled_baseline['1995']

// A tenth, made-up model with a long name, to check labels aren't cut off.
export const LONG_MODEL = 'An-Unusually-Long-Model-Name-ESM2'
export const freezingIndexLongName = freezing({
  models: [...MODELS, LONG_MODEL],
})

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
