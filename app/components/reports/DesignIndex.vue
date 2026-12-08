<template>
  <ReportSection id="design-index" title="Design freezing & thawing index">
    <template #lede>{{ lede }}</template>

    <div class="chart-controls no-print">
      <SegmentedControl
        v-model="scenario"
        label="Emissions scenario"
        hide-label
        :options="scenarioOptions"
      />
      <label class="chart-select">
        <span>Start year</span>
        <select v-model.number="startYear">
          <option v-for="year in startYears" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </label>
      <label class="chart-select">
        <span>End year</span>
        <select v-model.number="endYear">
          <option v-for="year in endYears" :key="year" :value="year">
            {{ year }}
          </option>
        </select>
      </label>
      <label class="chart-select">
        <span>Number of most extreme years</span>
        <select v-model.number="n">
          <option v-for="count in counts" :key="count" :value="count">
            {{ count }}
          </option>
        </select>
      </label>
    </div>

    <div v-if="state.error" class="design-index-error" role="status">
      <p>
        The annual degree-day data for this section couldn&rsquo;t be loaded.
      </p>
      <button type="button" class="button is-small" @click="load">
        Try again
      </button>
    </div>
    <p v-else-if="!ready" class="design-index-loading" role="status">
      Loading the annual degree-day series&hellip;
    </p>

    <template v-else>
      <div
        v-for="result in results"
        :key="result.key"
        class="chart-group design-index-chart"
        :data-index="result.key"
      >
        <h3 :id="`design-${result.key}-index`" class="chart-heading">
          {{ result.name }}
        </h3>
        <PoolStrip
          :title="`${result.name}, ${unit.dd}: ${inputsText}, against the 1980–2009 baseline`"
          :rows="result.strips"
          :accent="result.accent"
        />
      </div>
      <p v-if="smallPool" class="chart-note">
        This period has only {{ poolSize }} model-years, fewer than the
        {{ n }} asked for, so each result averages all of them.
      </p>
      <p class="chart-note">
        {{ unit.dd }}. Each dot is one year: in the upper strip, one model-year
        from 9 models under {{ scenarioLabel }}, {{ periodText }}; in the lower
        strip, one year of the Daymet baseline, 1980–2009. The {{ n }} largest
        in each strip are drawn larger with a dark ring, and the tick marks
        their mean, which is the design index. Picking the most extreme years
        from 9 models&rsquo; pooled years tends to give a more extreme value
        than picking from a single 30-year baseline, even without climate
        change, so part of the difference comes from the method.
      </p>

      <details class="chart-table">
        <summary>Show the numbers</summary>
        <div class="table-container">
          <table class="table is-narrow is-fullwidth design-index-results">
            <caption>
              Design indices,
              {{
                unit.dd
              }},
              {{
                inputsText
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">Index</th>
                <th scope="col">Projected</th>
                <th scope="col">Baseline 1980–2009</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="result in results"
                :key="result.key"
                :data-index="result.key"
              >
                <th scope="row">{{ result.name }}</th>
                <td class="projected-value">
                  {{ display(result.projected.value) }}
                </td>
                <td class="baseline-value">
                  {{ display(result.baseline.value) }}
                </td>
                <td class="percent-change">{{ result.changeText }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div
          v-for="result in results"
          :key="result.key"
          class="table-container design-index-years"
          :data-index="result.key"
        >
          <table class="table is-narrow is-fullwidth">
            <caption>
              {{
                result.name
              }}: years used,
              {{
                unit.dd
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Year</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody class="projected-years">
              <tr
                v-for="row in result.projected.used"
                :key="`${row.model}-${row.year}`"
              >
                <th scope="row">{{ row.model }}, {{ scenarioLabel }}</th>
                <td>{{ row.year }}</td>
                <td>{{ display(row.dd) }}</td>
              </tr>
            </tbody>
            <tbody class="baseline-years">
              <tr v-for="row in result.baseline.used" :key="row.year">
                <th scope="row">Daymet baseline</th>
                <td>{{ row.year }}</td>
                <td>{{ display(row.dd) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>

    <template #panel>
      <DataPanel
        topic="design index"
        :downloads="downloads"
        note="Annual values per model, 1950–2099, and Daymet, 1980–2017 · one CSV per index, °F·days"
        :made="[
          ['Models', '9 GCMs, pooled within the chosen scenario'],
          ['Scenarios', 'RCP 4.5, 8.5'],
          ['Baseline', 'Daymet, 1980–2009'],
          [
            'Method',
            'Mean of the N largest annual values in the period; the end year is included',
          ],
        ]"
        :sources="[
          {
            label:
              'Degree Days: Freezing Index, Thawing Index, Heating Degree Days',
            href: 'https://catalog.snap.uaf.edu/geonetwork/srv/eng/catalog.search#/metadata/f9831074-cd3f-4c06-8601-687bd2911b7e',
          },
        ]"
        :references="[mizukami2022, mizukami2022Data]"
      />
    </template>
  </ReportSection>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import ReportSection from '~/components/report/ReportSection'
import DataPanel from '~/components/report/DataPanel'
import SegmentedControl from '~/components/report/SegmentedControl'
import PoolStrip from '~/components/charts/PoolStrip'
import { formatNumber, formatSigned, palette } from '~/utils/chart'
import { mizukami2022, mizukami2022Data } from '~/data/references'
import {
  baselineRows,
  designIndex,
  percentChange,
  projectedRows,
  useDesignIndex,
} from '~/composables/useDesignIndex'

// Tells the report whether the data failed to load, so it can drop this
// section from the contents list.
const emit = defineEmits(['failed'])

const scenarioOptions = [
  { value: 'rcp45', label: 'RCP 4.5' },
  { value: 'rcp85', label: 'RCP 8.5' },
]
const FIRST_YEAR = 2018
const LAST_YEAR = 2099

const unit = useUnitLabels()
const { state, load } = useDesignIndex()

watch(
  () => Boolean(state.error),
  failed => emit('failed', failed)
)

const scenario = ref('rcp45')
const startYear = ref(2030)
const endYear = ref(2059)
const n = ref(3)

const range = (start, end) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i)

const startYears = range(FIRST_YEAR, LAST_YEAR)
const endYears = computed(() => range(startYear.value, LAST_YEAR))
const counts = range(1, 10)

// The end year can't come before the start year.
watch(startYear, start => {
  if (endYear.value < start) {
    endYear.value = start
  }
})

const ready = computed(() => Boolean(state.freezing && state.thawing))

const scenarioLabel = computed(
  () => scenarioOptions.find(option => option.value === scenario.value).label
)
const periodText = computed(() =>
  startYear.value === endYear.value
    ? String(startYear.value)
    : `${startYear.value}–${endYear.value}`
)
const inputsText = computed(
  () =>
    `${scenarioLabel.value}, ${periodText.value}, mean of the ${n.value} most extreme years`
)

// °F·days from the API; °C·days are 5/9 of them.
function convert(value) {
  return unit.value.metric ? (value * 5) / 9 : value
}
function display(value) {
  return value === null ? '—' : formatNumber(Math.round(convert(value)))
}

const indices = [
  { key: 'freezing', name: 'Design freezing index', accent: palette.cool },
  { key: 'thawing', name: 'Design thawing index', accent: palette.warm },
]

// A strip's dots, with the rows the design index was taken from marked.
function strip(key, label, rows, result) {
  const used = new Set(result.used)
  return {
    key,
    label,
    values: rows.map(row => ({ value: convert(row.dd), top: used.has(row) })),
    mean: convert(result.value),
    meanLabel: display(result.value),
  }
}

const results = computed(() => {
  if (!ready.value) return []
  return indices.map(index => {
    const pool = projectedRows(
      state[index.key],
      scenario.value,
      startYear.value,
      endYear.value
    )
    const base = baselineRows(state[index.key])
    const projected = designIndex(pool, n.value)
    const baseline = designIndex(base, n.value)
    const change = percentChange(projected.value, baseline.value)
    return {
      ...index,
      projected,
      baseline,
      poolSize: pool.length,
      change,
      changeText: change === null ? '—' : formatSigned(change) + '%',
      strips: [
        strip('pool', [scenarioLabel.value, periodText.value], pool, projected),
        strip('baseline', ['Baseline', '1980–2009'], base, baseline),
      ],
    }
  })
})

const poolSize = computed(() => results.value[0]?.poolSize ?? 0)
const smallPool = computed(() => poolSize.value < n.value)

// "Under RCP 4.5, 2030–2059, the mean of the 3 most extreme years gives a
// design freezing index of 4,800 °F·days (−4% from 1980–2009) and …"
const lede = computed(() => {
  if (state.error) {
    return 'The design indices for this place couldn’t be calculated.'
  }
  if (!ready.value) {
    return 'Calculating the design freezing and thawing indices…'
  }
  const clauses = results.value.map(result => {
    const change =
      result.change === null
        ? 'no percent change, since the baseline is 0'
        : `${formatSigned(result.change)}% from 1980–2009`
    return `a ${result.name.toLowerCase()} of ${display(
      result.projected.value
    )} ${unit.value.dd} (${change})`
  })
  return (
    `Under ${scenarioLabel.value}, ${periodText.value}, the mean of the ` +
    `${n.value} most extreme ${n.value === 1 ? 'year gives' : 'years gives'} ` +
    `${clauses.join(' and ')}.`
  )
})

const downloads = [
  { endpoint: 'degree_days/freezing_index', label: 'Freezing index CSV' },
  { endpoint: 'degree_days/thawing_index', label: 'Thawing index CSV' },
]
</script>
