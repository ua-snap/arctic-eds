<template>
  <div
    v-if="!state.pending && !state.error && hasAnyData"
    class="report-layout"
  >
    <ReportHeader class="report-head" />
    <ReportToc class="report-nav" :entries="entries" />
    <div id="results" class="report-body">
      <!--
        Each section has an error boundary: one that throws while rendering
        (e.g. an expected key is missing from the API results) is replaced
        with a notice and dropped from the contents list.
      -->
      <NuxtErrorBoundary
        v-if="isSummaryPresent"
        @error="onSectionError('summary', $event)"
      >
        <ReportSummary />
        <template #error><SectionError :title="label('summary')" /></template>
      </NuxtErrorBoundary>
      <ReportLens />
      <NuxtErrorBoundary
        v-if="isTemperaturePresent"
        @error="onSectionError('temperature', $event)"
      >
        <TemperatureReport />
        <template #error>
          <SectionError :title="label('temperature')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isDegreeDaysPresent"
        @error="onSectionError('temperature-indices', $event)"
      >
        <DegreeDaysReport />
        <template #error>
          <SectionError :title="label('temperature-indices')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isDesignIndexPresent"
        @error="onSectionError('design-index', $event)"
      >
        <DesignIndexReport @failed="onDesignIndexFailed" />
        <template #error>
          <SectionError :title="label('design-index')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isPrecipitationFrequencyPresent"
        @error="onSectionError('precipitation-frequency', $event)"
      >
        <PrecipitationFrequency />
        <template #error>
          <SectionError :title="label('precipitation-frequency')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isPermafrostPresent"
        @error="onSectionError('permafrost', $event)"
      >
        <PermafrostReport />
        <template #error>
          <SectionError :title="label('permafrost')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isPrecipitationPresent"
        @error="onSectionError('annual-precipitation', $event)"
      >
        <PrecipitationReport />
        <template #error>
          <SectionError :title="label('annual-precipitation')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isSnowfallPresent"
        @error="onSectionError('snowfall', $event)"
      >
        <SnowfallReport />
        <template #error>
          <SectionError :title="label('snowfall')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isHydrologyPresent"
        @error="onSectionError('hydrology', $event)"
      >
        <HydrologyReport />
        <template #error>
          <SectionError :title="label('hydrology')" />
        </template>
      </NuxtErrorBoundary>
      <NuxtErrorBoundary
        v-if="isDesignIndexPresent"
        @error="onSectionError('frost-depth', $event)"
      >
        <FrostDepthReport @failed="onFrostDepthFailed" />
        <template #error>
          <SectionError :title="label('frost-depth')" />
        </template>
      </NuxtErrorBoundary>

      <aside class="report-about" aria-labelledby="about-these-data">
        <h2 id="about-these-data" class="title is-5 mb-3">About these data</h2>
        <p>
          Every value is for the grid cell containing this point, and grid cells
          range from 481&nbsp;m to 12&nbsp;km across, so they summarize an area
          that can vary in elevation, slope, aspect and nearness to water.
          Modeled baselines won&rsquo;t match a nearby weather station exactly.
          All projections are
          <Term target="bias_correction">bias corrected</Term>; each
          section&rsquo;s dataset details give its method and cautions. Read
          more on
          <NuxtLink to="/guidance">interpreting and using these data</NuxtLink>.
        </p>
      </aside>
    </div>
  </div>
  <section v-else class="section">
    <div class="container">
      <LoadingStatus :state="state" @retry="fetchReport" />
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive } from 'vue'
import { storeToRefs } from 'pinia'
import ReportHeader from '~/components/report/ReportHeader'
import ReportToc from '~/components/report/ReportToc'
import ReportSummary from '~/components/report/ReportSummary'
import ReportLens from '~/components/ReportLens'
import TemperatureReport from '~/components/reports/Temperature'
import DegreeDaysReport from '~/components/reports/DegreeDays'
import DesignIndexReport from '~/components/reports/DesignIndex'
import PrecipitationFrequency from '~/components/reports/PrecipitationFrequency'
import PermafrostReport from '~/components/reports/Permafrost'
import PrecipitationReport from '~/components/reports/Precipitation'
import SnowfallReport from '~/components/reports/Snowfall'
import HydrologyReport from '~/components/reports/Hydrology'
import FrostDepthReport from '~/components/reports/FrostDepth'
import SectionError from '~/components/SectionError'
import { reportError } from '~/stores/report'

const config = useRuntimeConfig()

const store = useReportStore()
const {
  latLng,
  isPlaceDefined,
  placeIsLatLng,
  isHydrologyPresent,
  isPrecipitationPresent,
  isPrecipitationFrequencyPresent,
  isSnowfallPresent,
  isTemperaturePresent,
  isHeatingDegreeDaysPresent,
  isFreezingIndexPresent,
  isThawingIndexPresent,
  isPermafrostPresent,
  hasAnyData,
} = storeToRefs(store)

const isDegreeDaysPresent = computed(
  () =>
    isHeatingDegreeDaysPresent.value ||
    isFreezingIndexPresent.value ||
    isThawingIndexPresent.value
)

const isDesignIndexPresent = computed(
  () => isFreezingIndexPresent.value && isThawingIndexPresent.value
)

// The summary leads with air temperature, the degree days and precipitation.
const isSummaryPresent = computed(
  () =>
    isTemperaturePresent.value ||
    isDegreeDaysPresent.value ||
    isPrecipitationPresent.value
)

// The report's sections in page order.
const sections = computed(() => [
  {
    id: 'summary',
    label: 'Summary',
    present: isSummaryPresent.value,
  },
  {
    id: 'temperature',
    label: 'Air temperature',
    present: isTemperaturePresent.value,
  },
  {
    id: 'temperature-indices',
    label: 'Freezing & thawing index, heating degree days',
    present: isDegreeDaysPresent.value,
  },
  {
    id: 'design-index',
    label: 'Design freezing & thawing index',
    present: isDesignIndexPresent.value,
  },
  {
    id: 'precipitation-frequency',
    label: 'Annual exceedance probability (precipitation frequency)',
    present: isPrecipitationFrequencyPresent.value,
  },
  {
    id: 'permafrost',
    label: 'Permafrost & ground temperature',
    present: isPermafrostPresent.value,
  },
  {
    id: 'annual-precipitation',
    label: 'Precipitation',
    present: isPrecipitationPresent.value,
  },
  {
    id: 'snowfall',
    label: 'Snowfall',
    present: isSnowfallPresent.value,
  },
  {
    id: 'hydrology',
    label: 'Hydrology',
    present: isHydrologyPresent.value,
  },
  {
    id: 'frost-depth',
    label: 'Modified Berggren frost depth',
    present: isDesignIndexPresent.value,
  },
])
// Sections that threw while rendering; see onSectionError.
const failedSections = reactive(new Set())

function onSectionError(id, error) {
  console.error(`Report section "${id}" failed to render`, error)
  failedSections.add(id)
}

// The design index and frost depth sections load their own data, and
// report when that fails or recovers on a retry.
function onLoadFailed(id, failed) {
  if (failed) {
    failedSections.add(id)
  } else {
    failedSections.delete(id)
  }
}
const onDesignIndexFailed = failed => onLoadFailed('design-index', failed)
const onFrostDepthFailed = failed => onLoadFailed('frost-depth', failed)

const label = id => sections.value.find(s => s.id == id)?.label

const entries = computed(() =>
  sections.value.filter(s => s.present && !failedSections.has(s.id))
)

// Starts pending so the report sections don't render against empty results
// before fetchReport() runs.
const state = reactive({ pending: true, error: null })

// Was the Nuxt 2 fetch() hook, always re-run from onMounted so the
// report data is fetched client-side.
async function fetchReport() {
  state.pending = true
  state.error = null
  failedSections.clear()
  try {
    // Needed here to ensure hydration works properly for
    // direct links to specific places (mapping place names
    // to lat/lngs). Reports for a lat/lng don't need the places
    // list, so a failure there only matters for community reports.
    try {
      await store.fetchPlaces()
    } catch (error) {
      if (!placeIsLatLng.value) {
        throw error
      }
      console.error('Failed to fetch places', error)
    }

    if (isPlaceDefined.value && !latLng.value) {
      throw reportError('unknown-place', 'No community matches this report')
    }

    if (isPlaceDefined.value) {
      let url =
        config.public.apiUrl +
        '/eds/all/' +
        latLng.value.lat +
        '/' +
        latLng.value.lng

      await store.apiFetch(url)
    }

    if (!hasAnyData.value) {
      throw reportError('no-data', 'No data is available for this place')
    }
  } catch (error) {
    console.error('Failed to load report', error)
    state.error = error
  } finally {
    state.pending = false
  }
}

// The report renders only once its data has loaded, after the router has
// already tried to scroll to the address's fragment and found nothing. So
// go to it here: the section a link points to, or the one being read
// before going to a dataset page and coming Back (ReportToc keeps it in
// the address).
async function scrollToSection() {
  const id = decodeURIComponent(window.location.hash.slice(1))
  // Only a section in the contents: other fragments, such as the home
  // page's "#results", open at the top so the place's name shows.
  if (!entries.value.some(entry => entry.id === id)) return
  // Once the sections have rendered. Not on an animation frame: a page
  // opened in a background tab gets none until it's shown.
  await nextTick()
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}

onMounted(async () => {
  await fetchReport()
  if (!state.error) scrollToSection()
})
</script>

<style lang="scss">
// The report page. Kept here rather than in the global stylesheet so it only
// loads with the report.
// The site's neutrals (main.scss), as Sass names for this file.
$line: var(--rule);
$ink: var(--ink);
$primary: var(--bulma-primary);
$control-border: var(--rule-strong);

.report-layout {
  display: grid;
  grid-template-columns: 16rem minmax(0, 1fr);
  grid-template-areas:
    '. head'
    'nav body';
  column-gap: 2.5rem;
  max-width: 90rem;
  margin: 0 auto;
  padding: 1.5rem 2rem 4rem;
}
.report-head {
  grid-area: head;
}
.report-nav {
  grid-area: nav;
  position: sticky;
  top: 1.5rem;
  align-self: start;
  padding-top: 2.5rem;
}
.report-body {
  grid-area: body;
  min-width: 0;
}

// Header

.report-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem 1.5rem;
  padding: 0.5rem 0 1.5rem;
  border-bottom: 1px solid $line;
}
.report-locator {
  flex: none;
  width: 5rem;
  height: auto;

  // The state outline, in the rule color, behind the site's dot.
  path {
    fill: $line;
  }
}
.report-title {
  flex: 1 1 18rem;
  min-width: 0;
}
.report-tools {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
  align-self: flex-start;
  margin-top: 1.5rem;
}
.copy-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: $primary;
  text-decoration: underline;
  text-underline-offset: 0.15em;
  cursor: pointer;
}

// Contents list

.report-nav .toc-list {
  margin-bottom: 2rem;

  // The current section is marked with a bar and semibold text (set in
  // ReportToc), not a fill.
  a {
    display: block;
    width: 100%;
    padding: 0.35rem 0.75rem;
    border-left: 3px solid $line;
    color: $ink;
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }
  a.is-active {
    border-left-color: $ink;
  }
}

// Sections

.report-section {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 23rem;
  gap: 2.5rem;
  padding: 2.5rem 0;
  scroll-margin-top: 1rem;

  & + & {
    border-top: 1px solid $line;
  }
}
.lede {
  margin-bottom: 1.25rem;
}
// The chart sits on the page; the section's rules and spacing frame it.
.chart-card {
  padding: 0;
}
.chart-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
  margin-bottom: 1rem;
}
.chart-select {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;

  select {
    padding: 0.3rem 0.5rem;
    border: 1px solid $control-border;
    border-radius: 6px;
    background: var(--bulma-white);
    font: inherit;
    color: $ink;
  }
}
.chart-heading {
  margin-top: 0.25rem;
}
.chart-group + .chart-group {
  margin-top: 1rem;
}
// Chart text inherits the page's body size; each chart sizes its margins
// from its labels (textWidth in utils/chart.js).
svg.chart {
  display: block;
  overflow: visible;
}
.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.25rem;
  margin-bottom: 0.75rem;

  .swatch {
    display: inline-block;
    width: 1rem;
    height: 3px;
    margin-right: 0.35rem;
    border-radius: 2px;
    vertical-align: middle;

    // An area rather than a line: the frozen band.
    &.is-area {
      height: 0.75rem;
      border: 1px solid var(--rule-strong);
    }
  }
}
.chart-note {
  margin-top: 0.75rem;
}
.chart-table {
  margin-top: 0.75rem;
  padding-top: 0.6rem;
  border-top: 1px solid $line;

  summary {
    color: $primary;
    cursor: pointer;
  }
  .table-container {
    margin-top: 1rem;
  }
  caption {
    text-align: left;
  }
  .range {
    display: block;
    margin-top: 0.2rem;
  }
}

// Design index section: a summary above each index's chart, side by side
// when there's room.

.design-index-figures {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(22rem, 100%), 1fr));
  gap: 1.5rem 2rem;
}
// A note about the period sits apart from the summaries under it.
.chart-note + .design-index-figures {
  margin-top: 0.75rem;
}
.design-index-summary,
.frost-depth-summary {
  margin-bottom: 0.75rem;
  font-variant-numeric: tabular-nums;
}
.design-index-exclusions,
.frost-depth-exclusions {
  margin-top: 1rem;
  padding-left: 0.75rem;
  border-left: 3px solid $ink;
}
// Each scenario's group, and the baseline after them, starts under a
// darker rule with space above, so the group heading reads apart from the
// statistics under it.
.design-index-results,
.frost-depth-results,
.frost-depth-steps {
  caption {
    text-align: left;
  }
  .scenario-heading + .ensemble-rows tr:first-child > * {
    border-top: 0;
  }
  .scenario-heading th,
  .historical-row > * {
    padding-top: 1.25rem;
    border-top: 2px solid var(--rule-strong);
  }
  thead + .scenario-heading th {
    border-top: 0;
  }
  // The outer cells sit flush with the caption and the text above.
  .table th:first-child,
  .table td:first-child {
    padding-left: 0;
  }
  .table th:last-child,
  .table td:last-child {
    padding-right: 0;
  }
  // On phones the columns sit closer, so the table fits from about 360px.
  @media screen and (max-width: 768px) {
    .table th,
    .table td {
      padding-left: 0.25em;
      padding-right: 0.25em;
    }
  }
}
// Frost depth section: the soil and site fields, two or three to a row when
// there's room.

.frost-depth-note {
  max-width: 65ch;
  margin-bottom: 1rem;
}
.frost-depth-inputs {
  margin-bottom: 1rem;
}
.frost-depth-fields {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr));
  gap: 1rem 1.5rem;
}
.frost-depth-control {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.25rem;

  input {
    width: 7rem;
    padding: 0.3rem 0.5rem;
    border: 1px solid $control-border;
    border-radius: 6px;
    background: var(--bulma-white);
    font: inherit;
    color: $ink;

    &[aria-invalid='true'] {
      border-color: var(--bulma-danger);
    }
  }
}
.frost-depth-message {
  margin-top: 0.25rem;
}
.frost-depth-inputs-used {
  margin-bottom: 0.75rem;
}

.design-index-method-text {
  margin-top: 0.75rem;

  p + p {
    margin-top: 0.6rem;
  }
}
// The equations sit on the text's left edge, one to a line, without
// bullets, set as displayed math: fractions and radicals at full size, as
// in a textbook, rather than shrunk to fit a line of text.
.frost-depth-calculation-text {
  margin-top: 0.75rem;
  font-variant-numeric: tabular-nums;
}
// The math fonts macOS and Windows ship, named because Chrome doesn't map
// the generic `math` family to them, and without a math font it can't
// stretch radicals or place subscripts.
.frost-depth-calculation math {
  font-family: 'STIX Two Math', 'Cambria Math', math;
  math-style: normal;
}
.frost-depth-equations {
  margin: 0.75rem 0 1rem;

  // Each equation is split at its equals signs, so a long one wraps on a
  // phone instead of running off the screen.
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.25rem 0;
  }
  li + li {
    margin-top: 0.75rem;
  }
  // A quad between two equations on one line, as in print.
  .frost-depth-quad {
    margin-left: 1em;
  }
}
.frost-depth-steps {
  font-variant-numeric: tabular-nums;

  // Each column heading keeps to two lines: the scenario, then the model.
  thead th {
    white-space: nowrap;
  }
}

// Data panel

// Separated from the chart by one rule rather than a card.
.data-panel {
  align-self: start;
  padding: 0.25rem 0 0.25rem 1.5rem;
  border-left: 1px solid $line;

  hr {
    height: 1px;
    margin: 1.5rem 0;
    background: $line;
  }
}
.panel-heading {
  margin-top: 1.25rem;

  &:first-child,
  hr + & {
    margin-top: 0;
  }
}
// Plain links: seven solid buttons down the page would outweigh the charts.
.download-links {
  li + li {
    margin-top: 0.35rem;
  }
}
.panel-note {
  margin-top: 0.5rem;
}
.panel-details {
  margin-top: 0.75rem;
}

.report-about {
  max-width: 65ch;
  padding: 2.5rem 0 0;
  border-top: 1px solid $line;
}

// Narrower screens: the data panel goes under its chart below 1408px (three
// columns of body-size text need that much), then the contents list moves
// above the report as a row of links below 1024px.
@media screen and (max-width: 1407px) {
  .report-section {
    grid-template-columns: minmax(0, 1fr);
  }
  // Under the chart, the panel's rule moves to its top.
  .data-panel {
    padding: 1.5rem 0 0;
    border-left: 0;
    border-top: 1px solid $line;
  }
}
@media screen and (max-width: 1023px) {
  .report-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: 'head' 'nav' 'body';
    padding: 1rem 1rem 3rem;
  }
  .report-nav {
    position: static;
    padding-top: 1.5rem;

    .toc-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.25rem;
      margin-bottom: 1rem;

      li + li {
        margin-top: 0;
      }
      // In a row, the current section is underlined instead of barred.
      a {
        width: auto;
        padding: 0.25rem 0;
        border-left: 0;
      }
      a.is-active {
        text-decoration: underline;
        text-decoration-thickness: 2px;
        text-underline-offset: 0.3em;
      }
    }
  }
}
@media screen and (max-width: 768px) {
  .report-tools {
    align-items: flex-start;
    margin-top: 0;
  }
}

@media print {
  .report-layout {
    display: block;
    padding: 0;
  }
  .report-section {
    grid-template-columns: minmax(0, 1fr) 14rem;
    break-inside: avoid;
  }
  .chart-table {
    display: none;
  }
}
</style>
