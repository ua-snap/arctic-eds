// Helpers for the AZCOT cold-season data, which covers October to March.

// The season's months in order, with their API keys. February has 28 days
// because the climatology leaves out February 29.
export const seasonMonths = [
  { key: 'oct', label: 'Oct', name: 'October', days: 31 },
  { key: 'nov', label: 'Nov', name: 'November', days: 30 },
  { key: 'dec', label: 'Dec', name: 'December', days: 31 },
  { key: 'jan', label: 'Jan', name: 'January', days: 31 },
  { key: 'feb', label: 'Feb', name: 'February', days: 28 },
  { key: 'mar', label: 'Mar', name: 'March', days: 31 },
]

// The grids the AZCOT data come on: ERA5 for most variables and the finer
// ERA5-Land for snow depth.
export const grids = {
  era5: { name: 'ERA5', degrees: 0.25 },
  snowDepth: { name: 'ERA5-Land', degrees: 0.1 },
}

// The centre of the grid cell nearest a point, as { lat, lon, degrees }.
// The API doesn't return the cell it read, so this assumes it reads the
// nearest cell, with centres on multiples of the grid spacing.
export function nearestCell(lat, lon, degrees) {
  const snap = value =>
    Number((Math.round(value / degrees) * degrees).toFixed(4))
  return { lat: snap(lat), lon: snap(lon), degrees }
}

// The approximate size of a latitude–longitude grid cell centred at `lat`:
// north–south and east–west in km, and its area in km².
export function cellSize(lat, degrees) {
  const kmPerDegree = 111.2
  const ns = degrees * kmPerDegree
  const ew = ns * Math.cos((lat * Math.PI) / 180)
  return { ns, ew, area: ns * ew }
}

// One variable from the API's `data` block as a SeasonTable row:
// { monthly: { oct, ..., mar }, seasonal, units }.
export function seasonSeries(data, key) {
  const values = data?.[key]?.values ?? {}
  return {
    monthly: Object.fromEntries(
      seasonMonths.map(month => [month.key, values[month.key]])
    ),
    seasonal: values.season,
    units: data?.[key]?.units,
  }
}

// A single-value variable, e.g. coldest_month.
export function seasonValue(data, key) {
  return data?.[key]?.values?.season
}

// Every variable named `${prefix}<threshold>`, e.g. t2_le_-20, as
// [{ threshold, monthly, seasonal, units }] in the API's order.
export function thresholdSeries(data, prefix) {
  return Object.keys(data ?? {})
    .filter(key => key.startsWith(prefix))
    .map(key => ({
      threshold: Number(key.slice(prefix.length)),
      ...seasonSeries(data, key),
    }))
    .filter(row => Number.isFinite(row.threshold))
}
