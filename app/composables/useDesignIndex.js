import { onScopeDispose, shallowReactive, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { isPlainObject, reportError } from '~/stores/report'

// The degree-day endpoints return { model: { scenario: { "year": { dd } } } }
// in °F·days. The daymet series is the modeled baseline; every other model is
// a downscaled GCM.
const BASELINE_MODEL = 'daymet'
const BASELINE_SCENARIO = 'modeled_baseline'

export const BASELINE_START = 1980
export const BASELINE_END = 2009

function rowsFrom(model, years, start, end) {
  const rows = []
  if (!isPlainObject(years)) {
    return rows
  }
  for (const [year, value] of Object.entries(years)) {
    const y = Number(year)
    if (y >= start && y <= end && typeof value?.dd === 'number') {
      rows.push({ model, year: y, dd: value.dd })
    }
  }
  return rows
}

export function projectedRows(series, scenario, start, end) {
  const rows = []
  for (const [model, scenarios] of Object.entries(series ?? {})) {
    if (model === BASELINE_MODEL) {
      continue
    }
    rows.push(...rowsFrom(model, scenarios?.[scenario], start, end))
  }
  return rows
}

export function baselineRows(series) {
  return rowsFrom(
    BASELINE_MODEL,
    series?.[BASELINE_MODEL]?.[BASELINE_SCENARIO],
    BASELINE_START,
    BASELINE_END
  )
}

function byMostExtreme(a, b) {
  if (a.dd !== b.dd) return b.dd - a.dd
  if (a.year !== b.year) return a.year - b.year
  if (a.model < b.model) return -1
  if (a.model > b.model) return 1
  return 0
}

export function designIndex(rows, n) {
  const used = [...rows].sort(byMostExtreme).slice(0, n)
  if (used.length === 0) {
    return { value: null, used }
  }
  const value = used.reduce((sum, row) => sum + row.dd, 0) / used.length
  return { value, used }
}

export function percentChange(projected, baseline) {
  if (projected === null || baseline === null || baseline === 0) {
    return null
  }
  return ((projected - baseline) / baseline) * 100
}

export function useDesignIndex() {
  const config = useRuntimeConfig()
  const store = useReportStore()
  const { latLng } = storeToRefs(store)

  const state = shallowReactive({
    pending: false,
    error: null,
    freezing: null,
    thawing: null,
  })

  let latestRequest = 0

  async function fetchSeries(index, lat, lng) {
    // No community parameter: the JSON route fails with it.
    const url = `${config.public.apiUrl}/degree_days/${index}/${lat}/${lng}`
    let fetched
    try {
      fetched = await $fetch(url)
    } catch (error) {
      throw reportError('network', `${index} could not be fetched`, error)
    }
    if (!isPlainObject(fetched)) {
      throw reportError('malformed', `${index} is not a JSON object`)
    }
    return fetched
  }

  async function load() {
    const place = latLng.value
    if (!place) {
      return
    }
    const request = ++latestRequest
    const isStale = () => request !== latestRequest
    state.pending = true
    state.error = null
    try {
      const [freezing, thawing] = await Promise.all([
        fetchSeries('freezing_index', place.lat, place.lng),
        fetchSeries('thawing_index', place.lat, place.lng),
      ])
      if (isStale()) return
      state.freezing = freezing
      state.thawing = thawing
    } catch (error) {
      if (isStale()) return
      console.error('Failed to load design index data', error)
      state.error = error
    } finally {
      if (!isStale()) {
        state.pending = false
      }
    }
  }

  // A response that arrives after the section is gone is ignored.
  onScopeDispose(() => {
    latestRequest++
  })

  watch(
    () => latLng.value && `${latLng.value.lat},${latLng.value.lng}`,
    () => load(),
    { immediate: true }
  )

  return { state, load }
}
