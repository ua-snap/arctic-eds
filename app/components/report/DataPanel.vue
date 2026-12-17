<template>
  <!--
    The panel beside each report section: the dataset, its download and its
    grid size. Everything else about the dataset (facts, cautions, maps,
    sources, citations) is on its own page, linked first.
  -->
  <aside class="data-panel" :aria-label="`About the ${info.title} data`">
    <h3 class="title is-5 mb-3 panel-heading">About the dataset</h3>
    <p>{{ info.title }}.</p>
    <p class="panel-details has-text-weight-semibold no-print">
      <NuxtLink :to="detailsLink"
        >See details, maps and how to use it&nbsp;<span aria-hidden="true"
          >&rarr;</span
        ></NuxtLink
      >
    </p>

    <hr />
    <h3 class="title is-5 mb-3 panel-heading">Get the data</h3>
    <ul
      v-if="panelDownloads.length"
      class="download-links has-text-weight-semibold no-print"
    >
      <li v-for="download in panelDownloads" :key="download.endpoint">
        <a :href="csvUrl(download.endpoint)"
          >{{ download.label || 'Download CSV' }}&nbsp;<span aria-hidden="true"
            >&darr;</span
          ></a
        >
      </li>
    </ul>
    <p :class="{ 'panel-note': panelDownloads.length }">{{ info.note }}</p>

    <hr />
    <h3 class="title is-5 mb-3 panel-heading">Spatial resolution</h3>
    <p>
      {{ info.cell.label }} grid. Each value covers a whole grid cell
      {{ cellWidthText(info.cell, lat) }}
      {{ info.cell.meters ? 'across' : 'here' }},
      {{ cellAreaText(info.cell, lat) }}, not just this point.
    </p>
    <p v-for="cell in info.otherCells" :key="cell.label" class="mt-2">
      {{ cell.use }}: {{ cell.label }} grid, cells
      {{ cellWidthText(cell, lat) }}.
    </p>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { cellAreaText, cellWidthText, findDataset } from '~/data/datasets'
import { exampleSite } from '~/data/home'

const props = defineProps({
  // The dataset's slug in app/data/datasets.js.
  dataset: String,
  // [{ endpoint, label }]: replaces the dataset's own downloads, e.g. to
  // leave out an index this place has no data for.
  downloads: Array,
})

const info = computed(() => findDataset(props.dataset))

const panelDownloads = computed(() => props.downloads || info.value.downloads)

const route = useRoute()
const { placeId, latLng } = storeToRefs(useReportStore())

// The report's latitude, for the size of a latitude–longitude cell.
const lat = computed(() =>
  latLng.value ? Number(latLng.value.lat) : exampleSite.point.lat
)

// The dataset's page, at this report's place.
const detailsLink = computed(() =>
  placeId.value
    ? `/data/${props.dataset}/community/${placeId.value}`
    : `/data/${props.dataset}/${route.params.lat}/${route.params.lng}`
)

const csvUrl = useCsvUrl()
</script>
