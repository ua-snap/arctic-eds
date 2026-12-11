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
    </header>

    <!-- The dataset across Alaska, and the grid cell at the page's place. -->
    <section class="dataset-block" aria-labelledby="maps-title">
      <h2 id="maps-title" class="title is-3">
        {{ hasPlace ? `Grid cell at ${placeLabel}` : 'Grid cells' }}
      </h2>
      <div class="dataset-maps" :class="{ 'is-single': !hasLayers }">
        <div class="dataset-map-column">
          <template v-if="point">
            <ClientOnly>
              <GridCellMap
                :key="dataset.slug"
                :label="`Map of the ${cellText} grid cell around ${placeLabel}, with the cells next to it`"
                :point="point"
                :point-label="placeLabel"
                :cells="[
                  {
                    ...point,
                    meters: dataset.cell.meters,
                    label: `${dataset.cell.label} grid cell`,
                    color: palette.ink,
                  },
                ]"
                neighbors
              />
              <template #fallback>
                <div class="map-placeholder is-square"></div>
              </template>
            </ClientOnly>
          </template>
          <p :class="{ 'mt-3': point }">
            Every value in this dataset describes a whole grid cell
            {{ cellText }} across, {{ areaText }}, not an exact point.
            <template v-if="point">
              The heavy outline is a cell that size centered on
              {{ placeLabel }}, with its neighbors around it. The
              dataset&rsquo;s own cell edges may be offset by up to half a cell.
            </template>
            <template v-else>
              <NuxtLink to="/">Get a report</NuxtLink> for a place to see its
              cell on a map.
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

    <section class="dataset-block" aria-labelledby="facts-title">
      <h2 id="facts-title" class="title is-3">Facts</h2>
      <dl class="dataset-facts">
        <template v-for="[term, detail] in dataset.facts" :key="term">
          <dt class="has-text-weight-semibold">{{ term }}</dt>
          <dd>{{ detail }}</dd>
        </template>
      </dl>
    </section>

    <section class="dataset-block" aria-labelledby="cautions-title">
      <h2 id="cautions-title" class="title is-3">Before you use it</h2>
      <ul class="dataset-list">
        <li v-for="caution in dataset.cautions" :key="caution">
          {{ caution }}
        </li>
      </ul>
      <p class="mt-4">
        Not sure it fits your project? We&rsquo;re glad to talk it through:
        email <a :href="`mailto:${contactEmail}`">{{ contactEmail }}</a
        >. For the limits that apply to all these data, see
        <NuxtLink to="/guidance">Guidance</NuxtLink>.
      </p>
    </section>

    <section class="dataset-block" aria-labelledby="get-title">
      <h2 id="get-title" class="title is-3">Get and use the data</h2>

      <h3 class="title is-5 mb-2">Download</h3>
      <template v-if="point">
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
      <p class="mt-2">
        The same data is available as JSON or CSV from the
        <a href="https://earthmaps.io">SNAP Data API</a>, for your own scripts
        and models.
      </p>

      <template v-if="dataset.calculations.length">
        <h3 class="title is-5 mb-2 mt-5">Use it in a calculation</h3>
        <ul class="dataset-list">
          <li v-for="calc in dataset.calculations" :key="calc.href">
            <a :href="calc.href" target="_blank" rel="noopener"
              >{{ calc.label }}&nbsp;<span aria-hidden="true">&nearr;</span
              ><span class="is-sr-only"> (opens in a new tab)</span></a
            >
          </li>
        </ul>
        <p class="mt-2">
          ARDAC notebooks that run on these data in your browser.
        </p>
      </template>

      <h3 class="title is-5 mb-2 mt-5">Catalog records</h3>
      <ul class="dataset-list">
        <li v-for="source in dataset.sources" :key="source.href">
          <a :href="source.href"
            >{{ source.label }}&nbsp;<span aria-hidden="true">&nearr;</span></a
          >
        </li>
      </ul>
    </section>

    <section class="dataset-block" aria-labelledby="cite-title">
      <h2 id="cite-title" class="title is-3">Citations</h2>
      <ul class="dataset-list">
        <li v-for="reference in dataset.references" :key="reference.href">
          {{ reference.full }}
          <a :href="reference.href">{{ reference.linkText || 'DOI' }}</a>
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
  cellWidthText,
  contactEmail,
  findDataset,
} from '~/data/datasets'
import mapContent from '~/data/map_content'
import { palette } from '~/utils/chart'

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

const cellText = computed(() => cellWidthText(dataset.value.cell))
const areaText = computed(() => cellAreaText(dataset.value.cell))

// The statewide map's layer, chosen from the dataset's own.
const hasLayers = computed(() => dataset.value.layers.length > 0)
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

// A community's name and point come from the places list.
onMounted(async () => {
  if (!placeId.value) return
  try {
    await store.fetchPlaces()
  } catch (error) {
    console.error('Failed to fetch places', error)
  }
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
.map-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin-top: 0.5rem;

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
.dataset-list li + li {
  margin-top: 0.5rem;
}
.dataset-back {
  padding-top: 2.5rem;
  border-top: 1px solid var(--rule);
}
</style>
