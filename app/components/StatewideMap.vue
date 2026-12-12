<template>
  <!--
    A static map of all of Alaska for a dataset page, with one of the
    dataset's WMS layers and, if the page has one, its point.
  -->
  <div ref="mapEl" class="statewide-map" role="img" :aria-label="label"></div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { getBaseMapAndLayers, getDataLayer } from '~/stores/map'
import { palette } from '~/utils/chart'

const props = defineProps({
  // A layer from app/data/map_content.js, or nothing for the base map only.
  layer: Object,
  // { lat, lon }, marked with a dot.
  point: Object,
  // Accessible description of what the map shows.
  label: String,
})

const config = useRuntimeConfig()
const mapEl = ref(null)
let map
// The WMS layers this map shows, kept for their URL and parameters: the
// map is drawn as one image per layer rather than tiles (see wmsImage).
let baseWms
let images = []
let resizeObserver

// Places spread around the edge of Alaska, to frame the map.
const alaskaEdges = [
  [51.9, -176.6],
  [53.9, -166.5],
  [63.4, -171.7],
  [65.6, -168.1],
  [68.3, -166.8],
  [71.3, -156.8],
  [69.6, -141],
  [59.5, -139.5],
  [54.7, -130.6],
]

// Fits Alaska to the map. The box is found in projected meters: in Alaska
// Albers a box of latitudes and longitudes would cut off the corners.
function fit() {
  if (!map) return
  map.invalidateSize()
  const size = map.getSize()
  if (!size.x || !size.y) return
  const crs = map.options.crs
  const points = alaskaEdges.map(([lat, lon]) =>
    crs.projection.project(L.latLng(lat, lon))
  )
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ]
  const metersPerPixel =
    Math.max((maxX - minX) / size.x, (maxY - minY) / size.y) * 1.05
  const centre = crs.projection.unproject(
    L.point((minX + maxX) / 2, (minY + maxY) / 2)
  )
  map.setView(centre, crs.zoom(1 / metersPerPixel), { animate: false })
  draw()
}

// One WMS GetMap image covering the whole map. The map is fitted at a
// fractional zoom, where 256 px tiles are scaled and show seams; and it
// never pans or zooms, so one image per layer is all it needs. It's placed
// by the map's pixel corners: in Alaska Albers a box of latitudes and
// longitudes (what L.imageOverlay takes) isn't a rectangle on the map.
function wmsImage(wms) {
  const size = map.getSize()
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const crs = map.options.crs
  const topLeft = crs.project(map.containerPointToLatLng([0, 0]))
  const bottomRight = crs.project(map.containerPointToLatLng(size))
  const params = {
    ...wms.wmsParams,
    crs: 'EPSG:3338',
    width: Math.round(size.x * ratio),
    height: Math.round(size.y * ratio),
    bbox: [topLeft.x, bottomRight.y, bottomRight.x, topLeft.y].join(','),
  }
  // In the tile pane, under the point marker; later images draw on top.
  const image = L.DomUtil.create(
    'img',
    'leaflet-image-layer',
    map.getPane('tilePane')
  )
  image.alt = ''
  image.style.width = `${size.x}px`
  image.style.height = `${size.y}px`
  image.src = wms._url + L.Util.getParamString(params, wms._url)
  L.DomUtil.setPosition(image, map.containerPointToLayerPoint([0, 0]))
  return image
}

function draw() {
  images.forEach(image => image.remove())
  const layers = [baseWms]
  if (props.layer) layers.push(getDataLayer(props.layer, config.public))
  images = layers.map(wmsImage)
}

onMounted(async () => {
  await loadLeaflet()
  // Skip it if the page was left while Leaflet was loading.
  if (!mapEl.value) return

  const options = getBaseMapAndLayers(config.public.geoserverUrl)
  delete options.maxBounds
  ;[baseWms] = options.layers
  map = L.map(mapEl.value, { ...options, layers: [], zoomSnap: 0 })

  if (props.point) {
    L.circleMarker([props.point.lat, props.point.lon], {
      radius: 6,
      color: palette.paper,
      weight: 2,
      fillColor: palette.ink,
      fillOpacity: 1,
      interactive: false,
    }).addTo(map)
  }

  fit()
  resizeObserver = new ResizeObserver(() => fit())
  resizeObserver.observe(mapEl.value)
})

watch(
  () => props.layer,
  () => map && draw()
)

onUnmounted(() => {
  resizeObserver?.disconnect()
  map?.remove()
  map = undefined
})
</script>

<style lang="scss" scoped>
.statewide-map {
  aspect-ratio: 4 / 3;
  border: 1px solid var(--rule);
  background: var(--shade);
}
</style>
