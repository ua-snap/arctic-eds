// Handmade degree-day series for the frost depth section, shaped like the
// API's JSON response (see degree-days.js). Every year of a series has the
// same value, so any period gives the same design freezing index: with no
// spread from year to year, it's that value. Each year's thawing index is the freezing index
// less a whole number of degrees per day of that year, which makes the mean
// annual air temperature (32 °F + (thawing − freezing) ÷ days) a round
// number: 25 °F for the models and 23 °F for the Daymet baseline.
//
// Under RCP 4.5 the nth model (0–8) has a freezing index of 3,600 + 100n,
// so the median model's is 4,000 °F·days. With the default inputs that is
// 6.29 ft (1.92 m) of frost. Under RCP 8.5 it's 2,600 + 100n, median 3,000.
// The Daymet baseline is 4,500.

import { MODELS } from './degree-days.js'

const FIRST = 1950
const LAST = 2099

const daysIn = year =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365

const series = (first, last, dd) => {
  const years = {}
  for (let year = first; year <= last; year++) {
    years[String(year)] = { dd: dd(year) }
  }
  return years
}

function build({ rcp45, rcp85, baseline }, index) {
  const data = {}
  // Freezing index first; the thawing index sits below it by `departure`
  // degrees per day.
  const value = (fi, departure) =>
    index === 'freezing' ? () => fi : year => fi + departure * daysIn(year)
  MODELS.forEach((model, n) => {
    data[model] = {
      rcp45: series(FIRST, LAST, value(rcp45 + 100 * n, -7)),
      rcp85: series(FIRST, LAST, value(rcp85 + 100 * n, -7)),
    }
  })
  data.daymet = {
    modeled_baseline: series(1980, 2017, value(baseline, -9)),
  }
  return data
}

const values = { rcp45: 3600, rcp85: 2600, baseline: 4500 }

export const frostFreezing = build(values, 'freezing')
export const frostThawing = build(values, 'thawing')

// CCSM4 is missing a thawing year in the default period, so its mean
// temperature, and so its depth, can't be worked out under RCP 4.5.
export const frostThawingIncomplete = structuredClone(frostThawing)
delete frostThawingIncomplete.CCSM4.rcp45['2040']

// inmcm4 never freezes under RCP 4.5, so it has no seasonal frost there.
export const frostFreezingNoFrost = structuredClone(frostFreezing)
frostFreezingNoFrost.inmcm4.rcp45 = series(FIRST, LAST, () => 0)
export const frostThawingNoFrost = structuredClone(frostThawing)
frostThawingNoFrost.inmcm4.rcp45 = series(FIRST, LAST, () => 3000)
