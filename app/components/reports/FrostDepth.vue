<template>
  <ReportSection id="frost-depth" title="Modified Berggren frost depth">
    <p class="frost-depth-note">
      The modified Berggren method estimates how deep frost reaches over one
      freezing season. It gives frost depth only, for a single layer of uniform
      soil. It can overstate depths in temperate climates, and its results
      differ from those of PCASE. Read more about
      <NuxtLink to="/guidance#modified-berggren-frost-depth"
        >the method and its assumptions</NuxtLink
      >.
    </p>

    <fieldset class="frost-depth-inputs no-print">
      <legend class="has-text-weight-semibold">Soil and site</legend>
      <div class="frost-depth-fields">
        <div
          v-for="field in fields"
          :key="field.key"
          class="frost-depth-field"
          :data-input="field.key"
        >
          <label :for="`frost-depth-${field.key}`">{{ field.label }}</label>
          <div class="frost-depth-control">
            <input
              :id="`frost-depth-${field.key}`"
              type="number"
              inputmode="decimal"
              :value="text[field.key]"
              :min="field.range.min"
              :max="field.range.max"
              :step="field.step"
              :aria-invalid="shown[field.key] ? 'true' : undefined"
              :aria-describedby="`frost-depth-${field.key}-help${
                shown[field.key] ? ` frost-depth-${field.key}-message` : ''
              }`"
              @input="onInput(field, $event)"
              @blur="onBlur(field)"
            />
            <span v-if="field.unit" class="frost-depth-unit">{{
              field.unit
            }}</span>
          </div>
          <p :id="`frost-depth-${field.key}-help`" class="frost-depth-help">
            {{ field.help }}
          </p>
          <p
            v-if="shown[field.key]"
            :id="`frost-depth-${field.key}-message`"
            class="help is-danger frost-depth-message"
          >
            {{ field.message }}
          </p>
        </div>
      </div>
    </fieldset>

    <div class="chart-controls no-print">
      <label class="chart-select">
        <span>Period</span>
        <select v-model="periodKey" class="frost-depth-period">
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
          <select v-model.number="customStart" class="frost-depth-start">
            <option v-for="year in startYears" :key="year" :value="year">
              {{ year }}
            </option>
          </select>
        </label>
        <label class="chart-select">
          <span>End year</span>
          <select v-model.number="customEnd" class="frost-depth-end">
            <option v-for="year in endYears" :key="year" :value="year">
              {{ year }}
            </option>
          </select>
        </label>
      </template>
      <label class="chart-select">
        <span>Years averaged</span>
        <select v-model.number="n" class="frost-depth-n">
          <option v-for="count in counts" :key="count" :value="count">
            {{ count }}
          </option>
        </select>
      </label>
    </div>
    <p v-if="periodKey === 'custom'" class="chart-note">
      Custom periods are at least {{ MIN_YEARS }} years long. A best practice
      for using climate projections is to summarize across longer durations of
      time to be resilient to model variability and natural climate uncertainty.
    </p>

    <div v-if="state.error" class="frost-depth-error" role="status">
      <p>
        The annual degree-day data for this section couldn&rsquo;t be loaded.
      </p>
      <button type="button" class="button" @click="load">Try again</button>
    </div>
    <p v-else-if="!ready" class="frost-depth-loading" role="status">
      Loading the annual degree-day series&hellip;
    </p>

    <template v-else>
      <p class="frost-depth-summary">
        The historical baseline ({{ baselineText }}) design frost depth is
        <span class="baseline-value">{{
          depthText(historical.value, historical.reason)
        }}</span
        >.
        <template v-for="(sc, i) in views" :key="sc.key">
          {{ i === 0 ? 'In' : ', and in' }}
          <span class="frost-depth-scenario" :data-scenario="sc.key">
            a {{ sc.label.toLowerCase() }} scenario the median projection is
            <span
              class="projected-value"
              :class="{ 'is-unavailable': sc.result.projected === null }"
              >{{
                depthText(sc.result.projected, sc.result.projectedReason)
              }}</span
            ><span
              v-if="sc.result.change.absolute !== null"
              class="change-value"
            >
              ({{ changeText(sc.result.change) }})</span
            ></span
          ></template
        >.
      </p>
      <p class="frost-depth-inputs-used">{{ inputsUsed }}</p>
      <p v-if="nearZero" class="chart-note">
        No percent change: the historical depth is under
        {{ displayDepth(NEAR_ZERO_DEPTH) }}&nbsp;{{ depthUnit }}.
      </p>
      <DepthRangePlot
        :title="`Design frost depth, ${depthUnit}: ${chartContext}`"
        :axis-label="`Depth below the surface (${depthUnit})`"
        :unit="depthUnit"
        :rows="rows"
        :historical="historicalRef"
        :max-depth="maxDepth"
        :accent="palette.cool"
      />

      <p v-if="exclusionText" class="frost-depth-exclusions" role="status">
        {{ exclusionText }}
      </p>

      <details class="chart-table">
        <summary class="has-text-weight-semibold">Show the numbers</summary>
        <div v-scroll-region class="table-container frost-depth-results">
          <table class="table is-narrow">
            <caption>
              {{
                `${periodText} design frost depth per projection, from the mean of the ${n} coldest years`
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col">Projection</th>
                <th scope="col" class="has-text-right">
                  Design freezing index ({{ unit.dd }})
                </th>
                <th scope="col" class="has-text-right">
                  Mean annual air temperature ({{ unit.temp }})
                </th>
                <th scope="col" class="has-text-right">
                  Frost depth ({{ depthUnit }})
                </th>
              </tr>
            </thead>
            <template v-for="sc in views" :key="sc.key">
              <tbody class="scenario-heading">
                <tr>
                  <th scope="colgroup" colspan="4">
                    {{ sc.label }}, median across
                    {{ sc.result.ensemble.count }} projections:
                    {{
                      depthText(sc.result.projected, sc.result.projectedReason)
                    }}
                  </th>
                </tr>
              </tbody>
              <tbody class="model-rows" :data-scenario="sc.key">
                <tr
                  v-for="model in sc.result.models"
                  :key="model.model"
                  :data-model="model.model"
                >
                  <th scope="row" class="has-text-weight-normal">
                    {{ model.model }}
                  </th>
                  <td class="has-text-right">
                    {{ freezingIndexText(model.freezingIndex) }}
                  </td>
                  <td class="has-text-right">{{ maatText(model.maat) }}</td>
                  <td class="has-text-right depth-value">
                    {{ cellText(model) }}
                  </td>
                </tr>
              </tbody>
            </template>
            <tbody>
              <tr class="historical-row">
                <th scope="row" class="has-text-weight-normal">
                  Historical baseline<br />({{ baselineText }})
                </th>
                <td class="has-text-right">
                  {{ freezingIndexText(historical.freezingIndex) }}
                </td>
                <td class="has-text-right">{{ maatText(historical.maat) }}</td>
                <td class="has-text-right depth-value">
                  {{ cellText(historical) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>

    <template #panel>
      <DataPanel dataset="degree-days" :downloads="downloads" />
    </template>
  </ReportSection>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import ReportSection from '~/components/report/ReportSection'
import DataPanel from '~/components/report/DataPanel'
import DepthRangePlot from '~/components/charts/DepthRangePlot'
import { formatNumber, formatSigned, palette } from '~/utils/chart'
import { useDesignIndex } from '~/composables/useDesignIndex'
import {
  BASELINE_END,
  BASELINE_START,
  PERIOD_PRESETS,
} from '~/utils/designIndex'
import {
  FROST_DEPTH_INPUTS,
  NEAR_ZERO_DEPTH,
  checkInput,
  defaultFrostDepthInputs,
  displayRange,
  displayValue,
  frostDepthDomain,
  frostDepthReasonText,
  frostDepthResult,
  toCelsius,
  toCelsiusDays,
  toMeters,
} from '~/utils/frostDepth'

// Tells the report whether the data failed to load, so it can drop this
// section from the contents list.
const emit = defineEmits(['failed'])

const scenarios = [
  { key: 'rcp45', label: 'Moderate warming', rcp: 'RCP 4.5' },
  { key: 'rcp85', label: 'Future extremes', rcp: 'RCP 8.5' },
]
const FIRST_YEAR = 2018
const LAST_YEAR = 2099
const MIN_YEARS = 10
const MIN_N = 2
const MAX_N = 5

const baselineText = `${BASELINE_START}–${BASELINE_END}`

const unit = useUnitLabels()
const { units } = storeToRefs(useReportStore())
const { state, load } = useDesignIndex()

watch(
  () => Boolean(state.error),
  failed => emit('failed', failed)
)

// Inputs

const UNITS = {
  unitWeight: { imperial: 'lb/ft³', metric: 'kg/m³' },
  percent: { imperial: '%', metric: '%' },
  conductivity: { imperial: 'BTU/hr·ft·°F', metric: 'W/m·K' },
  days: { imperial: 'days', metric: 'days' },
  factor: { imperial: '', metric: '' },
}
const HELP = {
  dryUnitWeight: 'Weight of the dry soil per unit volume.',
  waterContent: 'Weight of water as a percent of the dry soil weight.',
  conductivity: 'The mean of the frozen and thawed values.',
  seasonLength: 'Days in the freezing season at the site.',
  nFreezing: 'Surface over air freezing index. Depends on the surface cover.',
  nTemperature:
    'Scales how far the mean annual air temperature is from freezing.',
}

const unitFor = input => UNITS[input.kind][units.value]

// The stored values are imperial and change only when the user edits a
// field, so switching units and back shows exactly what was entered.
const stored = reactive(defaultFrostDepthInputs())
// What each field shows, its problem if any, and whether that problem is
// shown yet: only once the field loses focus, so typing "100" doesn't flag
// "1" and "10" as too small on the way.
const text = reactive({})
const problem = reactive({})
const shown = reactive({})
// The results come from the last set of inputs that were all usable.
const inputs = ref({ ...stored })

function resetFields() {
  for (const input of FROST_DEPTH_INPUTS) {
    text[input.key] = String(
      displayValue(input, stored[input.key], units.value)
    )
    problem[input.key] = null
    shown[input.key] = false
  }
  inputs.value = { ...stored }
}
resetFields()
watch(units, resetFields)

function onInput(input, event) {
  const raw = event.target.value
  text[input.key] = raw
  const check = checkInput(input, raw, units.value)
  problem[input.key] = check.reason ?? null
  if (check.value !== null) {
    stored[input.key] = check.value
    shown[input.key] = false
  }
  if (FROST_DEPTH_INPUTS.every(i => problem[i.key] === null)) {
    inputs.value = { ...stored }
  }
}

function onBlur(input) {
  shown[input.key] = problem[input.key] !== null
}

const fields = computed(() =>
  FROST_DEPTH_INPUTS.map(input => {
    const range = displayRange(input, units.value)
    const unitText = unitFor(input)
    const limits = `${range.min} to ${range.max}${
      unitText ? ` ${unitText}` : ''
    }`
    return {
      ...input,
      range,
      unit: unitText,
      step: input.precision ? 10 ** -input.precision : 1,
      help: HELP[input.key],
      message: `Enter a value from ${limits}.`,
    }
  })
)

const inputsUsed = computed(() => {
  const value = key => {
    const input = FROST_DEPTH_INPUTS.find(i => i.key === key)
    return formatNumber(
      displayValue(input, inputs.value[key], units.value),
      input.precision
    )
  }
  const u = kind => UNITS[kind][units.value]
  return (
    `Computed for ${value('dryUnitWeight')} ${u(
      'unitWeight'
    )} dry unit weight, ` +
    `${value('waterContent')}% water content, ` +
    `${value('conductivity')} ${u('conductivity')} thermal conductivity, ` +
    `${value('seasonLength')}-day freezing season, ` +
    `n-factors ${value('nFreezing')} (freezing index) and ` +
    `${value('nTemperature')} (temperature).`
  )
})

// Period and years averaged, as in the design index section but separate
// from it.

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
watch(customStart, start => {
  if (customEnd.value < start + MIN_YEARS - 1) {
    customEnd.value = start + MIN_YEARS - 1
  }
})

const counts = range(MIN_N, MAX_N)

const periodText = computed(() => `${period.value.start}–${period.value.end}`)
const chartContext = computed(
  () =>
    `moderate warming and future extremes, ${periodText.value}, mean of the ${n.value} coldest years per projection. ${inputsUsed.value}`
)

// Display: depths to 0.1 ft or 0.01 m, freezing indices as whole degree
// days, temperatures to 0.1°.

const depthUnit = computed(() => (unit.value.metric ? 'm' : 'ft'))
const depthDigits = computed(() => (unit.value.metric ? 2 : 1))
const convertDepth = feet => (unit.value.metric ? toMeters(feet) : feet)
const displayDepth = feet => formatNumber(convertDepth(feet), depthDigits.value)

function depthText(value, reason) {
  if (value !== null) return `${displayDepth(value)} ${depthUnit.value}`
  return `not available (${frostDepthReasonText(reason)})`
}
function changeText(change) {
  const absolute = `${formatSigned(
    convertDepth(change.absolute),
    depthDigits.value
  )} ${depthUnit.value}`
  return change.percent === null
    ? absolute
    : `${absolute}, ${formatSigned(change.percent)}%`
}
function cellText(result) {
  if (result.value !== null) return displayDepth(result.value)
  return result.reason === 'no-seasonal-frost' ? 'No seasonal frost' : '—'
}
function freezingIndexText(value) {
  if (value === null || value === undefined) return '—'
  return formatNumber(
    Math.round(unit.value.metric ? toCelsiusDays(value) : value)
  )
}
function maatText(value) {
  if (value === null || value === undefined) return '—'
  return formatNumber(unit.value.metric ? toCelsius(value) : value, 1)
}

// Results

const ready = computed(() => Boolean(state.freezing && state.thawing))
const series = computed(() => ({
  freezing: state.freezing,
  thawing: state.thawing,
}))

const views = computed(() => {
  if (!ready.value) return []
  return scenarios.map(sc => ({
    ...sc,
    result: frostDepthResult(
      series.value,
      {
        scenario: sc.key,
        start: period.value.start,
        end: period.value.end,
        n: n.value,
      },
      inputs.value
    ),
  }))
})

// The baseline is the same whichever scenario.
const historical = computed(() => views.value[0].result.historical)

const nearZero = computed(() =>
  views.value.some(
    sc =>
      historical.value.value !== null &&
      sc.result.projected !== null &&
      sc.result.change.percent === null
  )
)

const rows = computed(() =>
  views.value.map(sc => {
    const e = sc.result.ensemble
    return {
      label: sc.label,
      note: sc.rcp,
      values: sc.result.models
        .filter(model => model.value !== null)
        .map(model => convertDepth(model.value)),
      rangeLabels:
        e.min === null
          ? null
          : { min: displayDepth(e.min), max: displayDepth(e.max) },
      median: {
        value:
          sc.result.projected === null
            ? null
            : convertDepth(sc.result.projected),
        text:
          sc.result.projected === null ? '' : displayDepth(sc.result.projected),
      },
    }
  })
)

const historicalRef = computed(() => ({
  value:
    historical.value.value === null
      ? null
      : convertDepth(historical.value.value),
  label:
    historical.value.value === null
      ? 'Historical baseline not available'
      : `Historical baseline ${displayDepth(historical.value.value)}`,
}))

// The axis runs from the ground surface down past the deepest depth under
// any preset and either scenario for the current inputs, so it holds still
// when the period or N changes and rescales when a soil value does.
const maxDepth = computed(() => {
  if (!ready.value) return null
  const custom = period.value.custom
    ? { start: period.value.start, end: period.value.end }
    : undefined
  const feet = frostDepthDomain(series.value, n.value, inputs.value, custom)
  return feet && convertDepth(feet[1])
})

// A median from fewer models is never shown without saying which were left
// out and why.
const exclusionText = computed(() => {
  const incomplete = new Map()
  const noFrost = []
  for (const sc of views.value) {
    for (const model of sc.result.models) {
      if (model.value !== null) continue
      if (model.reason === 'no-seasonal-frost') {
        noFrost.push(`${model.model} (${sc.label})`)
      } else if (model.reason === 'incomplete') {
        incomplete.set(model.model, [
          ...(incomplete.get(model.model) ?? []),
          sc.label,
        ])
      }
    }
  }
  const sentences = []
  if (incomplete.size) {
    const total = views.value[0].result.models.length
    const parts = [...incomplete].map(
      ([model, labels]) => `${model} (${labels.join('; ')})`
    )
    sentences.push(
      `${total - incomplete.size} of ${total} models used: ` +
        `${parts.join(', ')} ${
          parts.length === 1 ? 'has' : 'have'
        } no data for part of ${
          periodText.value
        }. This is unexpected for these data.`
    )
  }
  if (noFrost.length) {
    sentences.push(
      `Left out of the median because ${
        noFrost.length === 1 ? 'it has' : 'they have'
      } no seasonal frost: ${noFrost.join(', ')}.`
    )
  }
  return sentences.join(' ')
})

const downloads = [
  { endpoint: 'degree_days/freezing_index', label: 'Freezing index CSV' },
  { endpoint: 'degree_days/thawing_index', label: 'Thawing index CSV' },
]
</script>
