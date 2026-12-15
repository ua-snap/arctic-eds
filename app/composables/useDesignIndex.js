import { onScopeDispose, shallowReactive, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { isPlainObject, reportError } from '~/stores/report'

// Loads the annual freezing and thawing index series for the report's place.
// The calculations live in ~/utils/designIndex.

// The last few places' series, kept for the visit. Coming Back to a report
// renders the section at once, at its full height, so the browser's restored
// scroll position still lands on the section that was being read.
const cache = new Map()
const CACHE_SIZE = 4

export function useDesignIndex() {
  const config = useRuntimeConfig()
  const store = useReportStore()
  const { latLng } = storeToRefs(store)

  const state = shallowReactive({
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
    state.error = null
    const key = `${place.lat},${place.lng}`
    const cached = cache.get(key)
    if (cached) {
      state.freezing = cached.freezing
      state.thawing = cached.thawing
      return
    }
    try {
      const [freezing, thawing] = await Promise.all([
        fetchSeries('freezing_index', place.lat, place.lng),
        fetchSeries('thawing_index', place.lat, place.lng),
      ])
      if (isStale()) return
      cache.set(key, { freezing, thawing })
      if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value)
      state.freezing = freezing
      state.thawing = thawing
    } catch (error) {
      if (isStale()) return
      console.error('Failed to load design index data', error)
      state.error = error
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
