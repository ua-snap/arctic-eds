// Handmade degree-day series shaped like the API's JSON response for
// /degree_days/{freezing,thawing}_index/{lat}/{lng}:
//   { model: { scenario: { "year": { dd } } } }
// Every model-year gets a flat background value, then a few planted values
// make the expected design indices easy to work out by hand (see the tests).
// The API's daymet series runs to 2017, but the baseline is 1980–2009, so
// values planted in 2010–2017 must never count.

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

export const freezingIndex = build({
  background: 1000,
  baseline: 3000,
  planted: [
    ['CanESM2', 'rcp45', 2041, 5000],
    ['MIROC5', 'rcp45', 2045, 4800],
    ['CanESM2', 'rcp45', 2050, 4600],
    // Last year of the default period, so it counts only if the end year is
    // inclusive.
    ['CCSM4', 'rcp45', 2059, 4500],
    // Just outside the default period.
    ['inmcm4', 'rcp45', 2060, 9999],
    // Other scenario.
    ['CCSM4', 'rcp85', 2040, 8000],
  ],
  plantedBaseline: [
    [2000, 6000],
    [1999, 5000],
    [1990, 4000],
    // After the baseline period: would top the baseline if it counted.
    [2012, 9000],
  ],
})

export const thawingIndex = build({
  background: 2000,
  // A baseline of zero, as at a high-elevation cell that never thaws.
  baseline: 0,
  planted: [
    ['MIROC5', 'rcp45', 2035, 3000],
    ['MIROC5', 'rcp45', 2036, 3000],
    ['MIROC5', 'rcp45', 2037, 3000],
  ],
  // After the baseline period: would make the baseline non-zero if it
  // counted.
  plantedBaseline: [[2015, 500]],
})
