<template>
  <!--
    A small static map of the grid cells a dataset's values come from,
    outlined around the point the page is for. From the AZCOT section
    (azcot_data branch), extended for cells measured in meters and for
    showing the neighboring cells, so the grid's spacing reads at a glance.
  -->
  <figure class="grid-cell-map">
    <div
      ref="mapEl"
      class="grid-cell-map-canvas"
      role="img"
      :aria-label="label"
    ></div>
    <figcaption>
      <ul class="grid-cell-legend">
        <li v-for="cell in cells" :key="cell.label">
          <span
            class="grid-cell-swatch"
            :class="{ 'is-dashed': cell.dashed }"
            :style="{ borderColor: cell.color }"
            aria-hidden="true"
          ></span>
          {{ cell.label }}
        </li>
        <li>
          <span class="grid-cell-point" aria-hidden="true"></span>
          {{ pointLabel }}
        </li>
      </ul>
    </figcaption>
  </figure>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { alaskaAlbers, getNationalMapOptions } from '~/stores/map'
import { palette } from '~/utils/chart'

const props = defineProps({
  // Accessible description of the map.
  label: String,
  // The page's point: { lat, lon }.
  point: Object,
  pointLabel: { type: String, default: 'Your point' },
  // [{ lat, lon, degrees | meters, label, color, dashed }]: cell centres
  // and sizes. `degrees` is for a latitude–longitude grid such as ERA5,
  // `meters` for a grid in Alaska Albers such as SNAP's downscaled data.
  cells: Array,
  // Also outline, faintly, the cells around each cell: a 3 × 3 block.
  neighbors: Boolean,
})

const mapEl = ref(null)
let map
let outlines
let resizeObserver
let albers

// The corners of the cell, or of the neighbor `dx` cells east and `dy`
// cells north of it. Drawn as a polygon so it follows the map projection.
function corners(cell, dx = 0, dy = 0) {
  if (cell.meters) {
    // A square in Alaska Albers, the data's own grid, so its sides are
    // true lengths. On the Web Mercator base map it's turned slightly, as
    // the data's grid is.
    const projection = albers.projection
    const point = projection.project(L.latLng(cell.lat, cell.lon))
    const centre = L.point(
      point.x + dx * cell.meters,
      point.y + dy * cell.meters
    )
    const half = cell.meters / 2
    return [
      [-half, -half],
      [half, -half],
      [half, half],
      [-half, half],
    ].map(([dx, dy]) =>
      projection.unproject(L.point(centre.x + dx, centre.y + dy))
    )
  }
  const half = cell.degrees / 2
  const lat = cell.lat + dy * cell.degrees
  const lon = cell.lon + dx * cell.degrees
  return [
    [lat - half, lon - half],
    [lat - half, lon + half],
    [lat + half, lon + half],
    [lat + half, lon - half],
  ]
}

function fit() {
  if (!map || !outlines) return
  map.invalidateSize()
  // Not laid out yet, or hidden: there's nothing to fit to.
  const size = map.getSize()
  if (!size.x || !size.y) return
  map.fitBounds(outlines.getBounds(), {
    padding: [16, 16],
    animate: false,
  })
}

onMounted(async () => {
  await loadLeaflet()
  // Skip it if the page was left while Leaflet was loading.
  if (!mapEl.value) return

  albers = alaskaAlbers()
  // Fractional zooms, so the cells fill the map at any size.
  map = L.map(mapEl.value, { ...getNationalMapOptions(), zoomSnap: 0 })

  // Neighbors first, so the cells' own outlines are drawn over them. The
  // map is fitted to everything drawn.
  const around = props.neighbors
    ? [-1, 0, 1].flatMap(dx =>
        [-1, 0, 1].map(dy => [dx, dy]).filter(([x, y]) => x || y)
      )
    : []
  const neighborOutlines = props.cells.flatMap(cell =>
    around.map(([dx, dy]) =>
      L.polygon(corners(cell, dx, dy), {
        color: palette.muted,
        weight: 1,
        fill: false,
        interactive: false,
      })
    )
  )
  const cellOutlines = props.cells.map(cell =>
    L.polygon(corners(cell), {
      color: cell.color,
      weight: 3,
      dashArray: cell.dashed ? '6 5' : null,
      fill: false,
      interactive: false,
    })
  )
  outlines = L.featureGroup([...neighborOutlines, ...cellOutlines]).addTo(map)
  L.circleMarker([props.point.lat, props.point.lon], {
    radius: 6,
    color: palette.paper,
    weight: 2,
    fillColor: palette.ink,
    fillOpacity: 1,
    interactive: false,
  }).addTo(map)

  fit()
  resizeObserver = new ResizeObserver(() => fit())
  resizeObserver.observe(mapEl.value)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  map?.remove()
  map = undefined
})
</script>

<style lang="scss" scoped>
.grid-cell-map {
  margin: 0;
}
.grid-cell-map-canvas {
  aspect-ratio: 1;
  border: 1px solid var(--rule);
  background: var(--shade);
}
// One entry per line, so each swatch's label is read beside it.
.grid-cell-legend {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.5rem;

  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
}
.grid-cell-swatch {
  width: 1.25rem;
  height: 1rem;
  border: 3px solid;

  &.is-dashed {
    border-style: dashed;
  }
}
.grid-cell-point {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  background: var(--ink);
}
</style>
