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
