import { storeToRefs } from 'pinia'

// Builds the API's CSV download URL for an endpoint at the report's place,
// e.g. csvUrl('tas2km/point'). An endpoint served by community ID instead
// of by point, e.g. NG-IDF's 'idf', passes { byCommunity: true }.
export function useCsvUrl() {
  const config = useRuntimeConfig()
  const { placeId, latLng } = storeToRefs(useReportStore())

  return function csvUrl(endpoint, { byCommunity = false } = {}) {
    if (byCommunity) {
      return `${config.public.apiUrl}/${endpoint}/${placeId.value}?format=csv`
    }
    const community = placeId.value ? '&community=' + placeId.value : ''
    return (
      `${config.public.apiUrl}/${endpoint}/` +
      `${latLng.value.lat}/${latLng.value.lng}?format=csv${community}`
    )
  }
}
