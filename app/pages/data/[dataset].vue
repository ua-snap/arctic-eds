<template>
  <div v-if="dataset" class="container is-max-widescreen dataset-page">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <ul>
        <li><NuxtLink to="/">Home</NuxtLink></li>
        <li v-if="hasPlace">
          <NuxtLink :to="reportLink">Report for {{ placeLabel }}</NuxtLink>
        </li>
        <li v-else><NuxtLink to="/data-sources">Data sources</NuxtLink></li>
        <li class="is-active">
          <a aria-current="page">{{ dataset.title }}</a>
        </li>
      </ul>
    </nav>

    <header class="dataset-header">
      <h1 class="title is-1 is-size-2-mobile is-spaced">
        {{ dataset.title }}
      </h1>
      <p class="subtitle is-4">{{ dataset.authors }}</p>
      <p>{{ dataset.summary }}</p>
      <!-- Models, scenarios, baseline, grid and method, under the intro. -->
      <dl class="dataset-facts mt-5">
        <template v-for="[term, detail] in dataset.facts" :key="term">
          <dt class="has-text-weight-semibold">{{ term }}</dt>
          <dd>{{ detail }}</dd>
        </template>
      </dl>
    </header>

    <!-- The dataset across Alaska, and the grid cell at the page's place. -->
    <section class="dataset-block" aria-labelledby="maps-title">
      <h2 id="maps-title" class="title is-3">
        {{ mapsTitle }}
      </h2>
      <div class="dataset-maps" :class="{ 'is-single': !hasLayers }">
        <div class="dataset-map-column">
          <template v-if="gridPoint">
            <ClientOnly>
              <GridCellMap
                :key="`${dataset.slug} ${gridPoint.lat} ${gridPoint.lon}`"
                :label="mapLabel"
                :point="gridPoint"
                :point-label="
                  isExample ? `${gridPlace}, as an example` : gridPlace
                "
                :cells="mapCells"
                :neighbors="!hasOtherCells"
              />
              <template #fallback>
                <div class="map-placeholder is-square"></div>
              </template>
            </ClientOnly>
          </template>
          <p v-if="!dataset.cell.meters" :class="{ 'mt-3': gridPoint }">
            Every value in this dataset describes a whole grid cell, not an
            exact point. The grid is {{ dataset.cell.degrees }}&deg; of latitude
            by {{ dataset.cell.degrees }}&deg; of longitude, so its cells narrow
            toward the pole: at {{ gridPlace }} one is {{ cellText }},
            {{ areaText }}.
            <template v-for="cell in dataset.otherCells" :key="cell.label">
              {{ cell.use }} comes from a finer {{ cell.label }} grid, with
              cells {{ cellWidthText(cell, gridPoint.lat) }} here (dashed
              outline).
            </template>
            <template v-if="isExample">
              The map shows the cells at {{ gridPlace }} as an example.
            </template>
            <template v-else>
              The outlines are the cells nearest {{ placeLabel }}: the values
              for this place come from them.
            </template>
          </p>
          <p v-else :class="{ 'mt-3': gridPoint }">
            Every value in this dataset describes a whole grid cell
            {{ cellText }} across, {{ areaText }}, not an exact point.
            <template v-if="isExample">
              The map shows one as an example: a {{ dataset.cell.label }} square
              centered on {{ gridPlace }}, with the squares around it.
            </template>
            <template v-else-if="point">
              The heavy outline is a {{ dataset.cell.label }} square centered on
              {{ placeLabel }}, with the squares around it. The dataset&rsquo;s
              own cells line up on a fixed grid, so the cell your value comes
              from may be shifted from this outline by up to
              {{ halfCellText }} in each direction.
            </template>
          </p>
        </div>

        <figure v-if="hasLayers" class="dataset-map-column">
          <div class="map-controls">
            <SegmentedControl
              v-if="dataset.layers.length > 1"
              v-model="layerId"
              label="Period"
              :options="
                dataset.layers.map(l => ({ value: l.id, label: l.label }))
              "
            />
          </div>
          <ClientOnly>
            <StatewideMap
              :key="dataset.slug"
              :layer="layer"
              :point="point"
              :label="`Map of Alaska: ${layerOption.caption}${
                point ? `, with ${placeLabel} marked` : ''
              }`"
            />
            <template #fallback>
              <div class="map-placeholder is-wide"></div>
            </template>
          </ClientOnly>
          <figcaption>
            <p class="mt-3">{{ layerOption.caption }}.</p>
            <p v-if="pointValueText" class="mt-2" aria-live="polite">
              {{ pointValueText }}
            </p>
            <ul class="map-legend">
              <li v-for="item in legend" :key="item.color">
                <span
                  class="map-legend-swatch"
                  :style="{ backgroundColor: item.color }"
                  aria-hidden="true"
                ></span>
                <span v-html="item.label"></span>
              </li>
            </ul>
          </figcaption>
        </figure>
      </div>
    </section>

    <section class="dataset-block" aria-labelledby="cautions-title">
      <h2 id="cautions-title" class="title is-3">
        Key limitations and considerations
      </h2>
      <!--
        Drafted, not yet reviewed: set apart, with the warning first, until
        the team has checked each item. Remove the wrapper then.
      -->
      <div class="draft-block">
        <p class="has-text-weight-semibold mb-3">
          This has been auto-generated, we need human review on each of these.
          These are placeholders only.
        </p>
        <ul class="dataset-list">
          <li v-for="caution in dataset.cautions" :key="caution">
            {{ caution }}
          </li>
        </ul>
      </div>
      <p class="mt-4">
        If you&rsquo;re not sure it fits your project, email
        <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a> and
        we&rsquo;ll talk it through. For the limits that apply to all these
        data, see <NuxtLink to="/guidance">Guidance</NuxtLink>.
      </p>
    </section>

    <section class="dataset-block" aria-labelledby="get-title">
      <h2 id="get-title" class="title is-3">Get the data</h2>

      <h3 class="title is-5 mb-2">Download</h3>
      <p v-if="!dataset.downloads.length">{{ dataset.note }}</p>
      <template v-else-if="point">
        <ul class="dataset-list has-text-weight-semibold">
          <li v-for="download in dataset.downloads" :key="download.endpoint">
            <a :href="csvUrl(download.endpoint)"
              >{{ download.label || 'Download CSV' }} for
              {{ placeLabel }}&nbsp;<span aria-hidden="true">&darr;</span></a
            >
          </li>
        </ul>
        <p class="mt-2">{{ dataset.note }}</p>
      </template>
      <p v-else>
        <NuxtLink to="/">Get a report</NuxtLink> for a place to download its
        values as a CSV.
      </p>
      <p v-if="dataset.downloads.length" class="mt-2">
        The same data is available as JSON or CSV from the
        <a href="https://earthmaps.io">SNAP Data API</a>, for your own scripts
        and models.
      </p>

      <template v-if="dataset.sources.length">
        <h3 class="title is-5 mb-2 mt-5">Metadata and source data downloads</h3>
        <ul class="dataset-list">
          <li v-for="source in dataset.sources" :key="source.href">
            <a :href="source.href"
              >{{ source.label }}&nbsp;<span aria-hidden="true"
                >&nearr;</span
              ></a
            >
          </li>
        </ul>
      </template>
    </section>

    <section class="dataset-block" aria-labelledby="cite-title">
      <h2 id="cite-title" class="title is-3">Citations</h2>
      <ul class="dataset-list">
        <li v-for="reference in dataset.references" :key="reference.href">
          {{ reference.full }}
          <a v-if="reference.href" :href="reference.href">{{
            reference.linkText || 'DOI'
          }}</a>
        </li>
      </ul>
    </section>

    <p v-if="hasPlace" class="dataset-back has-text-weight-semibold">
      <NuxtLink :to="reportLink"
        ><span aria-hidden="true">&larr;</span> Back to the report for
        {{ placeLabel }}</NuxtLink
      >
    </p>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import GridCellMap from '~/components/report/GridCellMap'
import StatewideMap from '~/components/StatewideMap'
import SegmentedControl from '~/components/report/SegmentedControl'
import {
  cellAreaText,
  cellAt,
  cellWidthText,
  contactEmail,
  datasetCells,
  findDataset,
} from '~/data/datasets'
import mapContent from '~/data/map_content'
import { getLayerValue } from '~/stores/map'
import { exampleSite } from '~/data/home'
import { formatNumber, palette } from '~/utils/chart'

const route = useRoute()
const store = useReportStore()
const { latLng, placeId, isPlaceDefined, getPlaceById } = storeToRefs(store)

const dataset = computed(() => findDataset(route.params.dataset))
if (!dataset.value) {
  await navigateTo('/data-sources', { replace: true })
}

// The page's place, from the same route params as the report.
const hasPlace = computed(() => !!isPlaceDefined.value)
const point = computed(() =>
  latLng.value
    ? { lat: Number(latLng.value.lat), lon: Number(latLng.value.lng) }
    : undefined
)
const placeLabel = computed(() => {
  const place = getPlaceById.value
  if (place)
    return place.alt_name ? `${place.name} (${place.alt_name})` : place.name
  if (point.value) {
    const { lat, lon } = point.value
    return (
      `${Math.abs(lat)}°${lat < 0 ? 'S' : 'N'}, ` +
      `${Math.abs(lon)}°${lon < 0 ? 'W' : 'E'}`
    )
  }
  return 'this place'
})
const reportLink = computed(() => {
  const hash = `#${dataset.value.section}`
  if (placeId.value) return `/report/community/${placeId.value}${hash}`
  return `/report/${route.params.lat}/${route.params.lng}${hash}`
})

const csvUrl = useCsvUrl()

// A latitude–longitude cell's size depends on its latitude: the map's.
const cellText = computed(() =>
  cellWidthText(dataset.value.cell, gridPoint.value?.lat)
)
const areaText = computed(() =>
  cellAreaText(dataset.value.cell, gridPoint.value?.lat)
)
// How far the outline can be from the dataset's own cell: half a cell.
const halfCellText = computed(() =>
  cellWidthText({ meters: Math.round(dataset.value.cell.meters / 2) })
)

// The statewide map's layer, chosen from the dataset's own.
const hasLayers = computed(() => dataset.value.layers.length > 0)

// Names both maps the section can hold: the grid cell, shown when the page
// has a place (otherwise only its size, in words), and the statewide map,
// shown when the dataset has layers.
// The grid-cell map's point: the page's own, or, on a page with no place,
// Fairbanks as an example, so the grid's size is still shown on a map.
// Not while a community's point is still loading.
const isExample = computed(() => !hasPlace.value)
const gridPoint = computed(() =>
  isExample.value ? exampleSite.point : point.value
)
const gridPlace = computed(() =>
  isExample.value ? exampleSite.name : placeLabel.value
)

// The grid-cell map's outlines: the main grid's cell, solid, and any
// other grid's, dashed. A single grid also shows the cells around it, so
// its spacing reads at a glance; with two, the outlines would crowd.
const otherCellColors = ['#0072b2', '#d55e00']
const hasOtherCells = computed(() => !!dataset.value.otherCells?.length)
const mapCells = computed(() =>
  datasetCells(dataset.value).map((cell, i) => ({
    ...cellAt(cell, gridPoint.value),
    label: cell.mapLabel ?? `${cell.label} grid cell`,
    color: i ? otherCellColors[(i - 1) % otherCellColors.length] : palette.ink,
    dashed: i > 0,
  }))
)
const mapLabel = computed(() =>
  hasOtherCells.value
    ? `Map of the grid cells around ${gridPlace.value}`
    : `Map of a ${cellText.value} grid cell around ${gridPlace.value}, with the cells next to it`
)

const mapsTitle = computed(() => {
  const local = hasPlace.value ? 'Grid cell' : 'Grid size'
  if (hasLayers.value) return `${local} and statewide map`
  return hasPlace.value ? `Grid cell at ${placeLabel.value}` : local
})
const layerId = ref(dataset.value?.layers[0]?.id)
watch(dataset, value => (layerId.value = value?.layers[0]?.id))
const layerOption = computed(() =>
  dataset.value.layers.find(l => l.id == layerId.value)
)
const allLayers = Object.values(mapContent.layers).flat()
const layer = computed(() => allLayers.find(l => l.id == layerId.value))
const legend = computed(() =>
  layer.value ? mapContent.legends[layer.value.legend] : []
)

// The statewide map's value at the page's point, in words, so it isn't
// only a color. Looked up again when the layer or the point changes; a
// reply for a layer no longer shown is dropped.
const config = useRuntimeConfig()
const pointValue = ref()
let lookup = 0
async function lookUpPointValue() {
  // Counted before anything else, so a reply still on its way is dropped
  // even when there's nothing new to look up (no point any more).
  const id = ++lookup
  pointValue.value = undefined
  if (!layer.value?.pointQuery || !point.value) return
  const shown = layer.value
  try {
    const value = await getLayerValue(
      shown,
      point.value,
      config.public.rasdamanUrl
    )
    if (id == lookup) pointValue.value = { layer: shown, value }
  } catch (error) {
    console.error('Failed to look up the map value', error)
  }
}
onMounted(() => {
  watch([layer, point], lookUpPointValue, { immediate: true })
})

// Imperial, as the legends are, with metric after it. Rounded first, so
// a value just below zero reads 0.0, not −0.0; + 0 turns −0 into 0.
function formatValue(value, units) {
  const show = (v, digits) =>
    formatNumber(Number(v.toFixed(digits)) + 0, digits)
  if (units == 'degC') {
    return `${show((value * 9) / 5 + 32, 1)}°F (${show(value, 1)}°C)`
  }
  return `${show(value / 25.4, 1)} inches (${show(value, 0)} millimeters)`
}
const pointValueText = computed(() => {
  if (!pointValue.value) return ''
  const { layer: shown, value } = pointValue.value
  if (value === null) return `This map has no value at ${placeLabel.value}.`
  return `At ${placeLabel.value}: ${formatValue(value, shown.units)}.`
})

// A community's name and point come from the places list.
// Watched, not only fetched on mount: going from one dataset page to
// another reuses this page, so a community can arrive without a remount.
// fetchPlaces() fetches only once.
async function loadPlaces() {
  if (!placeId.value) return
  try {
    await store.fetchPlaces()
  } catch (error) {
    console.error('Failed to fetch places', error)
  }
}
onMounted(() => {
  watch(placeId, loadPlaces, { immediate: true })
})

useHead({
  title: computed(() =>
    dataset.value ? `${dataset.value.title} · Arctic-EDS` : 'Arctic-EDS'
  ),
})
</script>

<style lang="scss" scoped>
.dataset-header {
  margin-bottom: 2.5rem;
}
// Sections divided by hairline rules, all on one left edge.
.dataset-block {
  padding: 2.5rem 0;
  border-top: 1px solid var(--rule);
}
.dataset-maps {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 2.5rem;
  align-items: start;

  &.is-single {
    grid-template-columns: minmax(0, 26rem);
  }
  @media screen and (max-width: 1023px) {
    grid-template-columns: minmax(0, 1fr);
  }
}
.dataset-map-column {
  margin: 0;
  min-width: 0;
}
.map-controls:not(:empty) {
  margin-bottom: 1rem;
}
.map-placeholder {
  border: 1px solid var(--rule);
  background: var(--shade);

  &.is-square {
    aspect-ratio: 1;
  }
  &.is-wide {
    aspect-ratio: 4 / 3;
  }
}
// One entry per line, so each swatch's label is read beside it.
.map-legend {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-top: 0.5rem;
  font-variant-numeric: tabular-nums;

  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
}
// The outline keeps pale colors visible on the white page.
.map-legend-swatch {
  width: 1.25rem;
  height: 1rem;
  border: 1px solid var(--rule-strong);
}
.dataset-facts {
  display: grid;
  grid-template-columns: 9rem minmax(0, 1fr);
  gap: 0.5rem 1rem;
}
// Text still waiting for review: indented on a shaded panel with a heavy
// rule down its left edge. Neutral colors, since orange and red mean
// warmer data on this site.
.draft-block {
  padding: 1.25rem 1.5rem;
  margin-left: 1rem;
  background: var(--shade);
  border-left: 4px solid var(--rule-strong);
}
.dataset-list li + li {
  margin-top: 0.5rem;
}
.dataset-back {
  padding-top: 2.5rem;
  border-top: 1px solid var(--rule);
}
</style>
