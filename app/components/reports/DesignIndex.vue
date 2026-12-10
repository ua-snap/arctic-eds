<template>
  <ReportSection id="design-index" title="Design freezing & thawing index">
    <div class="chart-controls no-print">
      <label class="chart-select">
        <span>Period</span>
        <select v-model="periodKey" class="design-index-period">
          <option
            v-for="option in periodOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>
      <template v-if="periodKey === 'custom'">
        <label class="chart-select">
          <span>Start year</span>
          <select v-model.number="customStart" class="design-index-start">
            <option v-for="year in startYears" :key="year" :value="year">
              {{ year }}
            </option>
          </select>
        </label>
        <label class="chart-select">
          <span>End year</span>
          <select v-model.number="customEnd" class="design-index-end">
            <option v-for="year in endYears" :key="year" :value="year">
              {{ year }}
            </option>
          </select>
        </label>
      </template>
      <label class="chart-select">
        <span>Extreme years averaged</span>
        <select v-model.number="n" class="design-index-n">
          <option v-for="count in counts" :key="count" :value="count">
            {{ count }}
          </option>
        </select>
      </label>
    </div>
    <p v-if="periodLength !== 30" class="chart-note design-index-period-note">
      This period has {{ periodLength }}
      {{ periodLength === 1 ? 'year' : 'years' }}. Averaging the {{ n }} most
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
          <h3
            :id="`design-${view.key}-index`"
            class="title is-5 mb-2 chart-heading"
          >
            {{ view.name }}
          </h3>
          <p class="design-index-comparison design-index-baseline">
            Historical baseline
            <span class="baseline-value has-text-weight-semibold">{{
              view.historical.value === null
                ? '—'
                : display(view.historical.value)
            }}</span>
            {{ unit.dd }} (Daymet {{ baselineText }})
          </p>
          <div
            v-for="sc in view.scenarios"
            :key="sc.key"
            class="design-index-scenario"
            :data-scenario="sc.key"
          >
            <p class="design-index-value">
              <span class="scenario-name has-text-weight-semibold">{{
                sc.label
              }}</span>
              <template v-if="sc.result.projected !== null">
                <span class="design-index-value-label">median</span>
                <span
                  class="projected-value is-size-3 has-text-weight-semibold"
                  >{{ display(sc.result.projected) }}</span
                >
                {{ unit.dd }}
              </template>
              <span v-else class="projected-value is-unavailable">
                Not available: {{ reasonText(sc.result.projectedReason) }}
              </span>
            </p>
            <p class="design-index-comparison">
              Change
              <span class="change-value has-text-weight-semibold">{{
                sc.changeText
              }}</span>
              <template v-if="sc.rangeLabels">
                <span class="design-index-sep" aria-hidden="true">·</span>
                Range across {{ sc.result.ensemble.count }} models
                <span class="range-value has-text-weight-semibold"
                  >{{ sc.rangeLabels.min }}–{{ sc.rangeLabels.max }}</span
                >
              </template>
            </p>
          </div>
          <p v-if="view.nearZero" class="chart-note design-index-near-zero">
            No percent change: the historical value is under
            {{ display(NEAR_ZERO_HISTORICAL) }} {{ unit.dd }}.
          </p>
          <EnsembleRangePlot
            :title="`${view.name}, ${unit.dd}: ${inputsText}`"
            :subtitle="view.subtitle"
            :axis-label="`${view.name} (${unit.dd})`"
            :rows="view.rows"
            :historical="view.historicalRef"
            :domain="view.domain"
            :accent="view.accent"
            :csv="view.csv"
          />
        </div>
      </div>

      <p v-if="exclusionText" class="design-index-exclusions" role="status">
        {{ exclusionText }}
      </p>
      <p class="chart-note design-index-caveat">
        The spread of the dots shows how far the models disagree; it is not a
        confidence interval. Each change is the projection minus Daymet&rsquo;s
        {{ baselineText }} value. {{ offsetSummary }} The model data are
        bias-adjusted to Daymet, but their most extreme years needn&rsquo;t
        match Daymet&rsquo;s, and each scenario&rsquo;s model runs have their
        own historical years.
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
          <table class="table is-narrow is-fullwidth">
            <caption>
              {{
                view.name
              }},
              {{
                unit.dd
              }}:
              {{
                inputsText
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">Climate model</th>
                <th scope="col">Design index</th>
                <th scope="col">Change</th>
                <th scope="col">Change (%)</th>
                <th scope="col">Own {{ baselineText }} offset from Daymet</th>
              </tr>
            </thead>
            <template v-for="sc in view.scenarios" :key="sc.key">
              <tbody class="scenario-heading">
                <tr>
                  <th scope="colgroup" colspan="5">{{ sc.label }}</th>
                </tr>
              </tbody>
              <tbody class="model-rows" :data-scenario="sc.key">
                <tr
                  v-for="model in sc.result.models"
                  :key="model.model"
                  :data-model="model.model"
                >
                  <th scope="row">{{ model.model }}</th>
                  <template v-if="model.value !== null">
                    <td>{{ display(model.value) }}</td>
                    <td>{{ signed(model.change.absolute) }}</td>
                    <td>{{ percent(model.change.percent) }}</td>
                    <td>{{ offsetCell(model.offset) }}</td>
                  </template>
                  <td v-else colspan="4">{{ reasonText(model.reason) }}</td>
                </tr>
              </tbody>
              <tbody class="ensemble-rows" :data-scenario="sc.key">
                <tr class="ensemble-median">
                  <th scope="row">
                    Ensemble median ({{ sc.result.ensemble.count }} of
                    {{ sc.result.ensemble.of }} models)
                  </th>
                  <td class="projected-value">
                    {{ maybe(sc.result.ensemble.median) }}
                  </td>
                  <td>{{ signed(sc.result.change.absolute) }}</td>
                  <td class="percent-change">
                    {{ percent(sc.result.change.percent) }}
                  </td>
                  <td>{{ offsetCell(sc.result.offset) }}</td>
                </tr>
                <tr>
                  <th scope="row">Ensemble mean</th>
                  <td>{{ maybe(sc.result.ensemble.mean) }}</td>
                  <td colspan="3"></td>
                </tr>
                <tr>
                  <th scope="row">Ensemble minimum</th>
                  <td>{{ maybe(sc.result.ensemble.min) }}</td>
                  <td colspan="3"></td>
                </tr>
                <tr>
                  <th scope="row">Ensemble maximum</th>
                  <td>{{ maybe(sc.result.ensemble.max) }}</td>
                  <td colspan="3"></td>
                </tr>
              </tbody>
            </template>
            <tbody>
              <tr class="historical-row">
                <th scope="row">
                  Historical baseline (Daymet {{ baselineText }})
                </th>
                <td class="baseline-value">
                  {{ maybe(view.historical.value) }}
                </td>
                <td colspan="3"></td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <details class="chart-table design-index-distributions">
        <summary class="has-text-weight-semibold">
          Annual index distributions
        </summary>
        <div class="chart-controls design-index-highlight no-print">
          <label class="chart-select">
            <span>Highlight model</span>
            <select v-model="highlight">
              <option value="">None</option>
              <option v-for="model in modelList" :key="model" :value="model">
                {{ model }}
              </option>
            </select>
          </label>
        </div>
        <div
          v-for="view in views"
          :key="view.key"
          class="chart-group"
          :data-index="view.key"
        >
          <h3 class="title is-5 mb-2 chart-heading">
            Annual {{ view.annualName }}
          </h3>
          <div class="design-index-figures">
            <div
              v-for="sc in view.scenarios"
              :key="sc.key"
              class="design-index-distribution"
              :data-scenario="sc.key"
            >
              <h4 class="title is-5 mb-2">{{ sc.label }}</h4>
              <ExceedanceChart
                :title="`Annual ${view.annualName}, ${unit.dd}: ${sc.label}, ${periodText}, and Daymet ${baselineText}`"
                :subtitle="view.subtitle"
                :axis-label="`Annual ${view.annualName} (${unit.dd})`"
                :series="sc.distribution"
                :domain="view.distributionDomain"
                :highlight="highlight"
                :accent="view.accent"
              />
            </div>
          </div>
        </div>
        <div
          v-for="view in views"
          :key="view.key"
          v-scroll-region
          class="table-container design-index-years"
          :data-index="view.key"
        >
          <table class="table is-narrow is-fullwidth">
            <caption>
              {{
                view.name
              }}: the
              {{
                n
              }}
              most extreme years,
              {{
                unit.dd
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Years and values</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="sc in view.scenarios" :key="sc.key">
                <tr
                  v-for="model in sc.result.models"
                  :key="model.model"
                  :data-model="model.model"
                  :data-scenario="sc.key"
                >
                  <th scope="row">{{ model.model }}, {{ sc.label }}</th>
                  <td>
                    {{
                      model.value === null
                        ? reasonText(model.reason)
                        : yearsText(model.used)
                    }}
                  </td>
                </tr>
              </template>
              <tr class="historical-row">
                <th scope="row">Daymet, {{ baselineText }}</th>
                <td>
                  {{
                    view.historical.value === null
                      ? reasonText(view.historical.reason)
                      : yearsText(view.historical.used)
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <details class="chart-table design-index-method">
        <summary class="has-text-weight-semibold">
          Calculation methodology
        </summary>
        <div class="design-index-method-text">
          <p>
            The freezing index is the sum of daily degrees below freezing over a
            calendar year (January&ndash;December); the thawing index is the sum
            of daily degrees above freezing. Each is one value per year, in
            degree days, so a year&rsquo;s freezing index takes in the end of
            one winter and the start of the next.
          </p>
          <p>
            A design index summarizes the most severe years in a period: the
            mean of the {{ n }} largest annual values. Engineering practice
            often uses the 3 coldest winters, or warmest summers, in the latest
            30 years of record.
          </p>
          <p>
            For each of the 9 climate models, the {{ n }} largest annual values
            in each scenario and the chosen period are averaged to give that
            model&rsquo;s design index. The value shown for the period is the
            median of those model design indices. Picking the extreme years
            within each model, rather than from all models&rsquo; years
            together, means every model counts once and the projected value is
            picked the same way as the historical one: {{ n }} years from one
            record. A model is used only when it has a value for every year of
            the period.
          </p>
          <p>
            The historical baseline is the mean of the {{ n }} largest annual
            values from Daymet, an observation-based gridded dataset, for
            {{ baselineText }}. The model data are bias-adjusted to Daymet.
          </p>
          <p>
            The number of extreme years and the length of the period work
            together: averaging {{ n }} of 30 years describes rarer conditions
            than averaging {{ n }} of 10. Comparing periods of different
            lengths, or different numbers of extreme years, compares different
            things.
          </p>
          <p>
            The spread of the model design indices shows how much the models
            disagree. It is not a confidence interval and does not cover every
            source of uncertainty. The ensemble median summarizes the models; it
            is not a prescribed design value, and it is not a conservative
            bound. Nine models under two emissions scenarios sample only part of
            the range of possible future climates.
          </p>
        </div>
      </details>
    </template>

    <template #panel>
      <DataPanel
        topic="design index"
        :downloads="downloads"
        note="Annual values per model, 1950–2099, and Daymet, 1980–2017 · one CSV per index, °F·days"
        :made="[
          [
            'Models',
            '9 GCMs, one design index per model, summarized by the ensemble median',
          ],
          ['Scenarios', 'RCP 4.5, 8.5'],
          ['Baseline', `Daymet, ${baselineText}`],
          [
            'Method',
            'Mean of each model’s N largest annual values in the period; the end year is included',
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
import EnsembleRangePlot from '~/components/charts/EnsembleRangePlot'
import ExceedanceChart from '~/components/charts/ExceedanceChart'
import { formatNumber, formatSigned, palette } from '~/utils/chart'
import { mizukami2022, mizukami2022Data } from '~/data/references'
import { useDesignIndex } from '~/composables/useDesignIndex'
import {
  BASELINE_END,
  BASELINE_START,
  NEAR_ZERO_HISTORICAL,
  PERIOD_PRESETS,
  designIndexCsv,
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
  { key: 'rcp45', label: 'RCP 4.5' },
  { key: 'rcp85', label: 'RCP 8.5' },
]
const FIRST_YEAR = 2018
const LAST_YEAR = 2099
const MAX_N = 10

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
const highlight = ref('')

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

const startYears = range(FIRST_YEAR, LAST_YEAR)
const endYears = computed(() => range(customStart.value, LAST_YEAR))
watch(customStart, start => {
  if (customEnd.value < start) customEnd.value = start
})

const periodLength = computed(() => period.value.end - period.value.start + 1)
const counts = computed(() => range(1, Math.min(MAX_N, periodLength.value)))
// A shorter period can't average more years than it has.
watch(periodLength, length => {
  if (n.value > length) n.value = length
})

const ready = computed(() => Boolean(state.freezing && state.thawing))

const periodText = computed(() =>
  period.value.start === period.value.end
    ? String(period.value.start)
    : `${period.value.start}–${period.value.end}`
)
const inputsText = computed(
  () =>
    `RCP 4.5 and 8.5, ${periodText.value}, mean of the ${n.value} most extreme years per model`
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
function offsetCell(offset) {
  return offset.absolute === null ? '—' : changeText(offset)
}
function yearsText(used) {
  return used.map(v => `${v.year}: ${display(v.dd)}`).join(', ')
}

const indices = [
  {
    key: 'freezing',
    name: 'Design freezing index',
    annualName: 'freezing index',
    accent: palette.cool,
  },
  {
    key: 'thawing',
    name: 'Design thawing index',
    annualName: 'thawing index',
    accent: palette.warm,
  },
]

const modelList = computed(() =>
  ready.value ? modelNames(state.freezing) : []
)

// Every year of each complete series, with its extreme years marked.
function distribution(series, scenario, result) {
  const yearsOf = (years, start, end, used) => {
    const top = new Set(used.map(v => v.year))
    return range(start, end).map(year => ({
      year,
      value: convert(years[String(year)].dd),
      top: top.has(year),
    }))
  }
  const curves = result.models
    .filter(model => model.value !== null)
    .map(model => ({
      key: model.model,
      label: model.model,
      kind: 'model',
      values: yearsOf(
        series[model.model][scenario],
        period.value.start,
        period.value.end,
        model.used
      ),
    }))
  if (result.historical.value !== null) {
    curves.push({
      key: 'daymet',
      label: `Daymet ${baselineText}`,
      kind: 'historical',
      values: yearsOf(
        series.daymet.modeled_baseline,
        BASELINE_START,
        BASELINE_END,
        result.historical.used
      ),
    })
  }
  return curves
}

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
        values: result.models
          .filter(model => model.value !== null)
          .map(model => convert(model.value)),
        rangeLabels:
          e.min === null ? null : { min: display(e.min), max: display(e.max) },
        distribution: distribution(series, sc.key, result),
      }
    })
    // Daymet is the same whichever scenario.
    const historical = byScenario[0].result.historical
    const historicalLabel =
      historical.value === null
        ? 'Historical baseline not available'
        : `Historical baseline ${display(historical.value)}`
    const domain = domains.value[index.key]
    const scenarioText = sc =>
      sc.result.projected === null
        ? `${sc.label} ensemble median not available`
        : `${sc.label} ensemble median ${display(sc.result.projected)} ` +
          `(${sc.result.ensemble.count} of ${sc.result.ensemble.of} models` +
          (sc.rangeLabels
            ? `, range ${sc.rangeLabels.min}–${sc.rangeLabels.max})`
            : ')')
    const distributionValues = byScenario.flatMap(sc =>
      sc.distribution.flatMap(curve => curve.values.map(v => v.value))
    )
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
      distributionDomain: distributionValues.length
        ? [Math.min(...distributionValues), Math.max(...distributionValues)]
        : null,
      subtitle:
        `${inputsText.value} · ${historicalLabel} (Daymet ${baselineText}) · ` +
        byScenario.map(scenarioText).join(' · ') +
        ` · ${unit.value.dd}`,
      csv: () =>
        designIndexCsv(
          byScenario.map(sc => ({ scenario: sc.label, result: sc.result })),
          {
            index: index.name,
            period: periodText.value,
            n: n.value,
            unit: unit.value.dd,
            convert,
          }
        ),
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
// model run of both scenarios.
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
        `their ${view.name.toLowerCase()} by ${rangeText(pcts)}`
    )
  if (clauses.length === 0) {
    return (
      `Each model’s own ${baselineText} value also differs from Daymet’s, ` +
      'so part of each change comes from the model’s starting point rather ' +
      'than projected climate change.'
    )
  }
  return (
    `Across both scenarios’ model runs, the models’ own ${baselineText} ` +
    `values differ from Daymet’s: ${clauses.join(', and ')}. That much of ` +
    'each change comes from the model’s starting point rather than ' +
    'projected climate change.'
  )
})

const downloads = [
  { endpoint: 'degree_days/freezing_index', label: 'Freezing index CSV' },
  { endpoint: 'degree_days/thawing_index', label: 'Thawing index CSV' },
]
</script>
