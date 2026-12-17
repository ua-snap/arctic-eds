<template>
  <ReportSection id="design-index" title="Design freezing & thawing index">
    <div class="chart-controls no-print">
      <label class="chart-select">
        <span>Period</span>
        <span class="select">
          <select v-model="periodKey" class="design-index-period">
            <option
              v-for="option in periodOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </span>
      </label>
      <template v-if="periodKey === 'custom'">
        <label class="chart-select">
          <span>Start year</span>
          <span class="select">
            <select v-model.number="customStart" class="design-index-start">
              <option v-for="year in startYears" :key="year" :value="year">
                {{ year }}
              </option>
            </select>
          </span>
        </label>
        <label class="chart-select">
          <span>End year</span>
          <span class="select">
            <select v-model.number="customEnd" class="design-index-end">
              <option v-for="year in endYears" :key="year" :value="year">
                {{ year }}
              </option>
            </select>
          </span>
        </label>
      </template>
      <label class="chart-select">
        <span>Years averaged</span>
        <span class="select">
          <select v-model.number="n" class="design-index-n">
            <option v-for="count in counts" :key="count" :value="count">
              {{ count }}
            </option>
          </select>
        </span>
      </label>
    </div>
    <p v-if="periodKey === 'custom'" class="mt-3 design-index-min-note">
      Custom periods are at least {{ MIN_YEARS }} years long. A best practice
      for using climate projections is to summarize across longer durations of
      time to be resilient to model variability and natural climate uncertainty.
    </p>
    <p v-if="periodLength !== 30" class="mt-3 design-index-period-note">
      This period has {{ periodLength }} years. Averaging the {{ n }} most
      extreme of them covers a different share of the period than {{ n }} of 30
      years does, so the result isn&rsquo;t directly comparable with a 30-year
      period.
    </p>

    <div v-if="state.error" class="design-index-error" role="status">
      <p>
        The annual degree-day data for this section couldn&rsquo;t be loaded.
      </p>
      <button type="button" class="button" @click="load">Try again</button>
    </div>
    <p v-else-if="!ready" class="design-index-loading" role="status">
      Loading the annual degree-day series&hellip;
    </p>

    <template v-else>
      <div class="design-index-figures">
        <div
          v-for="view in views"
          :key="view.key"
          class="design-index-figure"
          :data-index="view.key"
        >
          <p class="design-index-summary">
            The historical baseline ({{ baselineText }})
            {{ view.name.toLowerCase() }} is
            <template v-if="view.historical.value !== null">
              <span class="baseline-value">{{
                display(view.historical.value)
              }}</span
              >&nbsp;{{ unit.dd }}.
            </template>
            <template v-else>
              <span class="baseline-value">not available</span>.
            </template>
            <template v-for="(sc, i) in view.scenarios" :key="sc.key">
              {{ i === 0 ? 'In' : ', and in' }}
              <span class="design-index-scenario" :data-scenario="sc.key">
                a {{ sc.label.toLowerCase() }} scenario the median projection is
                <template v-if="sc.result.projected !== null">
                  <span class="projected-value">{{
                    display(sc.result.projected)
                  }}</span
                  >&nbsp;{{ unit.dd
                  }}<span
                    v-if="sc.result.change.percent !== null"
                    class="percent-value"
                  >
                    ({{ percent(sc.result.change.percent) }})</span
                  ></template
                ><span v-else class="projected-value is-unavailable"
                  >not available ({{
                    reasonText(sc.result.projectedReason)
                  }})</span
                ></span
              ></template
            >.
          </p>
          <p v-if="view.nearZero" class="mt-3 design-index-near-zero">
            No percent change: the historical value is under
            {{ display(NEAR_ZERO_HISTORICAL) }} {{ unit.dd }}.
          </p>
          <EnsembleRangePlot
            :title="`${view.name}, ${unit.dd}: ${inputsText}`"
            :axis-label="`${view.name} (${unit.dd})`"
            :rows="view.rows"
            :historical="view.historicalRef"
            :domain="view.domain"
            :accent="view.accent"
          />
        </div>
      </div>

      <p v-if="exclusionText" class="design-index-exclusions" role="status">
        {{ exclusionText }}
      </p>

      <details class="chart-table">
        <summary class="has-text-weight-semibold">Show the numbers</summary>
        <div
          v-for="view in views"
          :key="view.key"
          v-scroll-region
          class="table-container design-index-results"
          :data-index="view.key"
        >
          <table class="table is-narrow">
            <caption>
              {{
                `${periodText} ${view.name.toLowerCase()}, ${
                  unit.dd
                }: mean of the ${n} most extreme years per projection`
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col"><span class="is-sr-only">Statistic</span></th>
                <th scope="col" class="has-text-right">Design index</th>
                <th scope="col" class="has-text-right">Change</th>
                <th scope="col" class="has-text-right">Change (%)</th>
              </tr>
            </thead>
            <template v-for="sc in view.scenarios" :key="sc.key">
              <tbody class="scenario-heading">
                <tr>
                  <th scope="colgroup" colspan="4">
                    {{ sc.label }}, across {{ sc.result.ensemble.count }}
                    projections
                  </th>
                </tr>
              </tbody>
              <tbody class="ensemble-rows" :data-scenario="sc.key">
                <tr
                  v-for="stat in sc.stats"
                  :key="stat.key"
                  :class="`ensemble-${stat.key}`"
                >
                  <th scope="row" class="has-text-weight-normal">
                    {{ stat.label }}
                  </th>
                  <td
                    class="has-text-right"
                    :class="{ 'projected-value': stat.key === 'median' }"
                  >
                    {{ maybe(stat.value) }}
                  </td>
                  <td class="has-text-right">
                    {{ signed(stat.change.absolute) }}
                  </td>
                  <td
                    class="has-text-right"
                    :class="{ 'percent-change': stat.key === 'median' }"
                  >
                    {{ percent(stat.change.percent) }}
                  </td>
                </tr>
              </tbody>
            </template>
            <tbody>
              <tr class="historical-row">
                <th scope="row" class="has-text-weight-normal">
                  Historical baseline<br />({{ baselineText }})
                </th>
                <td class="baseline-value has-text-right">
                  {{ maybe(view.historical.value) }}
                </td>
                <td colspan="2"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <details class="chart-table design-index-method">
        <summary class="has-text-weight-semibold">
          Calculation methodology
        </summary>
        <div class="design-index-method-text mt-3">
          <p>
            The freezing index is the sum of daily degrees below freezing over a
            calendar year; the thawing index is the sum of daily degrees above
            freezing. A year&rsquo;s freezing index takes in the end of one
            winter and the start of the next. Splitting winters this way may
            reduce freezing severity compared to counting individual winters
            that span calendar years, but the historical baseline and the
            projections are summed the same way, so the absolute and percent
            change values are a reasonable basis for adjusting design values
            toward future conditions.
          </p>
          <p>
            A design index summarizes the most severe years in a period: the
            mean of the {{ n }} largest annual values. Engineering practice
            often uses the 3 coldest winters, or warmest summers, in the latest
            30 years of record.
          </p>
          <p>
            For each of the projections, the {{ n }} largest annual values in
            each scenario and future period are averaged to compute that
            projection&rsquo;s design index. The value shown for the period is
            the median of those projection design indices. Picking the extreme
            years within each projection, rather than from all
            projections&rsquo; years together, means every projection is
            weighted equally.
          </p>
          <p>
            The {{ baselineText }} historical baseline design index is the mean
            of the {{ n }} largest annual values from an observation-based
            gridded dataset. The projections are bias-adjusted to this baseline.
          </p>
          <p>
            The spread of the design indices is not a confidence interval and
            does not cover every source of uncertainty. The ensemble median
            summarizes the projections and is not a design value prescription.
            Nine climate projections under two emissions scenarios, moderate
            warming and future extremes, sample only part of the range of
            possible future climates.
          </p>
        </div>
      </details>
    </template>

    <template #panel>
      <DataPanel dataset="degree-days" :downloads="downloads" />
    </template>
  </ReportSection>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import ReportSection from '~/components/report/ReportSection'
import DataPanel from '~/components/report/DataPanel'
import EnsembleRangePlot from '~/components/charts/EnsembleRangePlot'
import { formatNumber, formatSigned, palette } from '~/utils/chart'
import { useDesignIndex } from '~/composables/useDesignIndex'
import {
  BASELINE_END,
  BASELINE_START,
  NEAR_ZERO_HISTORICAL,
  PERIOD_PRESETS,
  change,
  designIndexResult,
  modelNames,
  reasonText,
  stableDomain,
} from '~/utils/designIndex'

// Tells the report whether the data failed to load, so it can drop this
// section from the contents list.
const emit = defineEmits(['failed'])

// Both scenarios are shown side by side, in this order.
const scenarios = [
  { key: 'rcp45', label: 'Moderate warming', rcp: 'RCP 4.5' },
  { key: 'rcp85', label: 'Future extremes', rcp: 'RCP 8.5' },
]
const FIRST_YEAR = 2018
const LAST_YEAR = 2099
// A custom period is at least MIN_YEARS long, and MIN_N to MAX_N of its
// most extreme years are averaged.
const MIN_YEARS = 10
const MIN_N = 2
const MAX_N = 5

const baselineText = `${BASELINE_START}–${BASELINE_END}`

const unit = useUnitLabels()
const { state, load } = useDesignIndex()

watch(
  () => Boolean(state.error),
  failed => emit('failed', failed)
)

const range = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i)

const periodKey = ref('2030-2059')
const customStart = ref(2030)
const customEnd = ref(2059)
const n = ref(3)

const periodOptions = [
  ...PERIOD_PRESETS.map(([start, end]) => ({
    value: `${start}-${end}`,
    label: `${start}–${end}`,
  })),
  { value: 'custom', label: 'Custom' },
]

const period = computed(() => {
  if (periodKey.value === 'custom') {
    return { start: customStart.value, end: customEnd.value, custom: true }
  }
  const [start, end] = periodKey.value.split('-').map(Number)
  return { start, end, custom: false }
})

// Switching to a custom period starts from the preset that was showing.
watch(periodKey, (key, previous) => {
  if (key === 'custom' && previous !== 'custom') {
    const [start, end] = previous.split('-').map(Number)
    customStart.value = start
    customEnd.value = end
  }
})

const startYears = range(FIRST_YEAR, LAST_YEAR - MIN_YEARS + 1)
const endYears = computed(() =>
  range(customStart.value + MIN_YEARS - 1, LAST_YEAR)
)
// A later start year pushes the end year out to keep the minimum length.
watch(customStart, start => {
  if (customEnd.value < start + MIN_YEARS - 1) {
    customEnd.value = start + MIN_YEARS - 1
  }
})

const periodLength = computed(() => period.value.end - period.value.start + 1)
const counts = range(MIN_N, MAX_N)

const ready = computed(() => Boolean(state.freezing && state.thawing))

const periodText = computed(() =>
  period.value.start === period.value.end
    ? String(period.value.start)
    : `${period.value.start}–${period.value.end}`
)
const inputsText = computed(
  () =>
    `moderate warming and future extremes, ${periodText.value}, mean of the ${n.value} most extreme years per projection`
)

// °F·days from the API; °C·days are 5/9 of them. Differences convert the same
// way, and percentages don't change.
function convert(value) {
  return unit.value.metric ? (value * 5) / 9 : value
}
function display(value) {
  return formatNumber(Math.round(convert(value)))
}
function maybe(value) {
  return value === null ? '—' : display(value)
}
function signed(value) {
  return value === null ? '—' : formatSigned(convert(value))
}
function percent(value) {
  return value === null ? '—' : formatSigned(value) + '%'
}
function changeText(change) {
  if (change.absolute === null) return '—'
  const pct = change.percent === null ? '' : ` (${percent(change.percent)})`
  return signed(change.absolute) + pct
}

const indices = [
  {
    key: 'freezing',
    name: 'Design freezing index',
    accent: palette.cool,
  },
  {
    key: 'thawing',
    name: 'Design thawing index',
    accent: palette.warm,
  },
]

const modelList = computed(() =>
  ready.value ? modelNames(state.freezing) : []
)

// Each plot's axis covers every preset under both scenarios, so it holds
// still when the preset changes.
const domains = computed(() => {
  if (!ready.value) return {}
  const custom = period.value.custom
    ? { start: period.value.start, end: period.value.end }
    : undefined
  return Object.fromEntries(
    indices.map(index => [
      index.key,
      stableDomain(state[index.key], n.value, custom),
    ])
  )
})

const views = computed(() => {
  if (!ready.value) return []
  return indices.map(index => {
    const series = state[index.key]
    const byScenario = scenarios.map(sc => {
      const result = designIndexResult(series, {
        scenario: sc.key,
        start: period.value.start,
        end: period.value.end,
        n: n.value,
      })
      const e = result.ensemble
      return {
        ...sc,
        result,
        changeText: changeText(result.change),
        stats: [
          ['median', 'Median', e.median],
          ['mean', 'Mean', e.mean],
          ['min', 'Minimum', e.min],
          ['max', 'Maximum', e.max],
        ].map(([key, label, value]) => ({
          key,
          label,
          value,
          change:
            key === 'median'
              ? result.change
              : change(value, result.historical.value),
        })),
        values: result.models
          .filter(model => model.value !== null)
          .map(model => convert(model.value)),
        rangeLabels:
          e.min === null ? null : { min: display(e.min), max: display(e.max) },
      }
    })
    // Daymet is the same whichever scenario.
    const historical = byScenario[0].result.historical
    const historicalLabel =
      historical.value === null
        ? 'Historical baseline not available'
        : `Historical baseline ${display(historical.value)}`
    const domain = domains.value[index.key]
    return {
      ...index,
      historical,
      scenarios: byScenario,
      nearZero: byScenario.some(
        sc =>
          historical.value !== null &&
          sc.result.projected !== null &&
          sc.result.change.percent === null
      ),
      rows: byScenario.map(sc => ({
        label: sc.label,
        note: sc.rcp,
        values: sc.values,
        rangeLabels: sc.rangeLabels,
        median: {
          value:
            sc.result.projected === null ? null : convert(sc.result.projected),
          text:
            sc.result.projected === null ? '' : display(sc.result.projected),
        },
      })),
      historicalRef: {
        value: historical.value === null ? null : convert(historical.value),
        label: historicalLabel,
      },
      domain: domain && domain.map(convert),
    }
  })
})

// For these data every model should cover the whole period, so a shortfall
// is shown and logged rather than just counted.
const excluded = computed(() => {
  const names = new Map()
  for (const view of views.value) {
    for (const sc of view.scenarios) {
      for (const model of sc.result.models) {
        if (model.value === null && model.reason === 'incomplete') {
          names.set(model.model, [
            ...(names.get(model.model) ?? []),
            `${view.name.toLowerCase()}, ${sc.label}`,
          ])
        }
      }
    }
  }
  return names
})
const exclusionText = computed(() => {
  if (excluded.value.size === 0) return ''
  const total = modelList.value.length
  const parts = [...excluded.value].map(
    ([model, names]) => `${model} (${names.join('; ')})`
  )
  return (
    `${total - excluded.value.size} of ${total} models used: ` +
    `${parts.join(', ')} ${
      parts.length === 1 ? 'has' : 'have'
    } no data for part of ${
      periodText.value
    }. This is unexpected for these data.`
  )
})
watch(exclusionText, text => {
  if (text) console.warn(`Design index: ${text}`)
})

function rangeText(values) {
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  return lo === hi ? percent(lo) : `${percent(lo)} to ${percent(hi)}`
}

// How far the models' own 1980–2009 values sit from Daymet's, across every
// model run of both scenarios. Not shown for now: its place on the page is
// still to be decided.
const offsetSummary = computed(() => {
  const clauses = views.value
    .map(view => ({
      view,
      pcts: view.scenarios
        .flatMap(sc => sc.result.models.map(model => model.offset.percent))
        .filter(value => value !== null),
    }))
    .filter(({ pcts }) => pcts.length)
    .map(
      ({ view, pcts }) =>
        `${rangeText(pcts)} for the ${view.name.toLowerCase()}`
    )
  if (clauses.length === 0) return ''
  return (
    `Here, across both scenarios, the models’ own values differ from ` +
    `Daymet’s by ${clauses.join(' and ')}.`
  )
})

const downloads = [
  { endpoint: 'degree_days/freezing_index', label: 'Freezing index CSV' },
  { endpoint: 'degree_days/thawing_index', label: 'Thawing index CSV' },
]
</script>
