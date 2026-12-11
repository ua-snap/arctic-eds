<template>
  <!--
    The panel beside each report section: the dataset, its download and its
    grid size. Everything else about the dataset (facts, cautions, maps,
    calculations, sources, citations) is on its own page, linked first.
  -->
  <aside class="data-panel" :aria-label="`About the ${info.title} data`">
    <h3 class="title is-5 mb-3 panel-heading">About the dataset</h3>
    <p>{{ info.title }}, {{ info.authors }}.</p>
    <p class="panel-details has-text-weight-semibold no-print">
      <NuxtLink :to="detailsLink"
        >See details, maps and how to use it&nbsp;<span aria-hidden="true"
          >&rarr;</span
        ></NuxtLink
      >
    </p>

    <hr />
    <h3 class="title is-5 mb-3 panel-heading">Get the data</h3>
    <ul class="download-links has-text-weight-semibold no-print">
      <li
        v-for="download in downloads || info.downloads"
        :key="download.endpoint"
      >
        <a :href="csvUrl(download.endpoint)"
          >{{ download.label || 'Download CSV' }}&nbsp;<span aria-hidden="true"
            >&darr;</span
          ></a
        >
      </li>
    </ul>
    <p class="panel-note">{{ info.note }}</p>

    <hr />
    <h3 class="title is-5 mb-3 panel-heading">Spatial resolution</h3>
    <p>
      {{ info.cell.label }} grid. Each value covers a whole grid cell
      {{ cellWidthText(info.cell) }} across, {{ cellAreaText(info.cell) }}, not
      just this point.
    </p>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { cellAreaText, cellWidthText, findDataset } from '~/data/datasets'

const props = defineProps({
  // The dataset's slug in app/data/datasets.js.
  dataset: String,
  // [{ endpoint, label }]: replaces the dataset's own downloads, e.g. to
  // leave out an index this place has no data for.
  downloads: Array,
})

const info = computed(() => findDataset(props.dataset))

const route = useRoute()
const { placeId } = storeToRefs(useReportStore())

// The dataset's page, at this report's place.
const detailsLink = computed(() =>
  placeId.value
    ? `/data/${props.dataset}/community/${placeId.value}`
    : `/data/${props.dataset}/${route.params.lat}/${route.params.lng}`
)

const csvUrl = useCsvUrl()
</script>
