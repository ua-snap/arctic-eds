<template>
  <ReportSection id="frost-depth" title="Modified Berggren frost depth">
    <p class="frost-depth-note">
      The Modified Berggren method estimates how deep frost reaches over one
      freezing season. It gives frost depth only, for a single layer of uniform
      soil, and it can overstate depths in temperate climates. Read more about
      <NuxtLink to="/guidance#modified-berggren-frost-depth"
        >the method and its assumptions</NuxtLink
      >. Enter soil and site parameters to compute Modified Berggren design
      frost depth projections.
    </p>

    <fieldset class="frost-depth-inputs no-print">
      <legend class="is-sr-only">Soil and site</legend>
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
              :aria-describedby="
                shown[field.key]
                  ? `frost-depth-${field.key}-message`
                  : undefined
              "
              @input="onInput(field, $event)"
              @blur="onBlur(field)"
            />
            <span v-if="field.unit" class="frost-depth-unit">{{
              field.unit
            }}</span>
          </div>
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
      <p class="frost-depth-inputs-used print-only">{{ inputsUsed }}</p>
      <p v-if="nearZero" class="chart-note">
        No percent change: the historical depth is under
        {{ displayDepth(NEAR_ZERO_DEPTH) }}&nbsp;{{ depthWord }}.
      </p>
      <p v-if="exclusionText" class="frost-depth-exclusions" role="status">
        {{ exclusionText }}
      </p>

      <div v-scroll-region class="table-container frost-depth-results">
        <table class="table is-narrow">
          <caption>
            {{
              `${periodText} design frost depth, ${depthUnit}: mean of the ${n} coldest years per projection`
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col"><span class="is-sr-only">Statistic</span></th>
              <th scope="col" class="has-text-right">Frost depth</th>
              <th scope="col" class="has-text-right">Change</th>
              <th scope="col" class="has-text-right">Change (%)</th>
            </tr>
          </thead>
          <template v-for="sc in views" :key="sc.key">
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
                <td class="has-text-right depth-value">
                  {{ maybeDepth(stat.value) }}
                </td>
                <td class="has-text-right">
                  {{ signedDepth(stat.change.absolute) }}
                </td>
                <td class="has-text-right">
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
              <td class="has-text-right depth-value">
                {{ maybeDepth(historical.value) }}
              </td>
              <td colspan="2"></td>
            </tr>
          </tbody>
        </table>
      </div>

      <details class="chart-table frost-depth-calculation">
        <summary class="has-text-weight-semibold">Show the calculation</summary>
        <div class="frost-depth-calculation-text">
          <p>
            The calculation follows UFC 3-130-06 in imperial units. The soil
            terms depend only on the inputs, so they are the same for every
            projection:
          </p>
          <ul class="frost-depth-soil-terms">
            <li>
              Latent heat, L = 144 × γ<sub>d</sub> × w = 144 ×
              {{ calculation.soil.weight }} × {{ calculation.soil.w }} =
              {{ calculation.soil.L }}&nbsp;BTU/ft³
            </li>
            <li>
              Heat capacity, c = γ<sub>d</sub> × (0.17 + 0.75w) =
              {{ calculation.soil.weight }} × (0.17 + 0.75 ×
              {{ calculation.soil.w }}) =
              {{ calculation.soil.c }}&nbsp;BTU/ft³·°F
            </li>
          </ul>
          <p>Then, for each projection:</p>
          <ul>
            <li>
              Surface freezing index, nF = {{ calculation.soil.nFreezing }} ×
              design freezing index
            </li>
            <li>
              v<sub>s</sub> = nF ÷ {{ calculation.soil.days }} days, the
              freezing season length
            </li>
            <li>
              v<sub>o</sub> = {{ calculation.soil.nTemperature }} × |mean annual
              air temperature − 32|
            </li>
            <li>
              α = v<sub>o</sub> ÷ v<sub>s</sub>, and μ = v<sub>s</sub> × c ÷ L
            </li>
            <li>λ = 1 / √(1 + μ(α + 0.5))</li>
            <li>
              Depth = λ × √(48 × {{ calculation.soil.k }} × nF ÷ L), with
              thermal conductivity in BTU/hr·ft·°F
            </li>
          </ul>
        </div>
        <div v-scroll-region class="table-container frost-depth-steps">
          <table class="table is-narrow">
            <caption>
              {{
                stepsCaption
              }}
            </caption>
            <thead>
              <tr>
                <th scope="col"><span class="is-sr-only">Step</span></th>
                <th
                  v-for="col in calculation.columns"
                  :key="col.key"
                  scope="col"
                  class="has-text-right"
                  :data-column="col.key"
                >
                  {{ col.label }}<br />{{ col.detail }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(step, r) in STEPS"
                :key="step.key"
                :data-step="step.key"
              >
                <th scope="row" class="has-text-weight-normal">
                  <template v-if="step.sub"
                    >{{ step.symbol }}<sub>{{ step.sub }}</sub></template
                  ><template v-else>{{ step.label }}</template
                  ><template v-if="step.unit"> ({{ step.unit }})</template>
                </th>
                <td
                  v-for="col in calculation.columns"
                  :key="col.key"
                  class="has-text-right"
                >
                  {{ col.cells[r] }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p
          v-for="note in calculation.notes"
          :key="note"
          class="chart-note frost-depth-calculation-note"
        >
          {{ note }}
        </p>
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
import { formatNumber, formatSigned } from '~/utils/chart'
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
  depthChange,
  defaultFrostDepthInputs,
  displayRange,
  displayValue,
  frostDepthReasonText,
  frostDepthResult,
  medianModels,
  modBergDepth,
  soilTerms,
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
      message: `Enter a value from ${limits}.`,
    }
  })
)

const inputsUsed = computed(() => {
  const value = key => {
    const input = FROST_DEPTH_INPUTS.find(i => i.key === key)
    // As the field shows it: no trailing zeros, so "15" and not "15.0".
    const shown = displayValue(input, inputs.value[key], units.value)
    const decimals = (String(shown).split('.')[1] || '').length
    return formatNumber(shown, decimals)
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
const stepsCaption = computed(() => `Step by step, ${periodText.value}`)

// Display: depths to 0.1 ft or 0.01 m, freezing indices as whole degree
// days, temperatures to 0.1°.

const depthUnit = computed(() => (unit.value.metric ? 'm' : 'ft'))
// Sentences spell the unit out; the table keeps the symbol.
const depthWord = computed(() => (unit.value.metric ? 'meters' : 'feet'))
const depthDigits = computed(() => (unit.value.metric ? 2 : 1))
const convertDepth = feet => (unit.value.metric ? toMeters(feet) : feet)
const displayDepth = feet => formatNumber(convertDepth(feet), depthDigits.value)

function depthText(value, reason) {
  if (value !== null) return `${displayDepth(value)} ${depthWord.value}`
  return `not available (${frostDepthReasonText(reason)})`
}
function changeText(change) {
  const absolute = `${formatSigned(
    convertDepth(change.absolute),
    depthDigits.value
  )} ${depthWord.value}`
  return change.percent === null
    ? absolute
    : `${absolute}, ${formatSigned(change.percent)}%`
}
function maybeDepth(value) {
  return value === null ? '—' : displayDepth(value)
}
function signedDepth(value) {
  return value === null
    ? '—'
    : formatSigned(convertDepth(value), depthDigits.value)
}
function percent(value) {
  return value === null ? '—' : `${formatSigned(value)}%`
}

// Results

const ready = computed(() => Boolean(state.freezing && state.thawing))
const series = computed(() => ({
  freezing: state.freezing,
  thawing: state.thawing,
}))

const views = computed(() => {
  if (!ready.value) return []
  return scenarios.map(sc => {
    const result = frostDepthResult(
      series.value,
      {
        scenario: sc.key,
        start: period.value.start,
        end: period.value.end,
        n: n.value,
      },
      inputs.value
    )
    const e = result.ensemble
    const baseline = result.historical.value
    return {
      ...sc,
      result,
      // The ensemble across projections, each with its change from the
      // baseline, as the design index table shows it.
      stats: [
        ['median', 'Median', e.median],
        ['min', 'Minimum', e.min],
        ['max', 'Maximum', e.max],
      ].map(([key, label, value]) => ({
        key,
        label,
        value,
        change: key === 'median' ? result.change : depthChange(value, baseline),
      })),
    }
  })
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

// The calculation, step by step, for the baseline and each scenario's
// median projection. Always in imperial units: the UFC 3-130-06 constants
// (144 and 48) assume them.

// Up to `digits` decimals, without trailing zeros: 0.15, not 0.150.
const plain = (value, digits) =>
  value.toLocaleString('en-US', { maximumFractionDigits: digits })

// The table's rows, in the order of the steps above it.
const STEPS = [
  { key: 'fi', label: 'Design freezing index', unit: '°F·days' },
  { key: 'nfi', label: 'Surface freezing index, nF', unit: '°F·days' },
  { key: 'maat', label: 'Mean annual air temperature', unit: '°F' },
  { key: 'vs', symbol: 'v', sub: 's', unit: '°F' },
  { key: 'vo', symbol: 'v', sub: 'o', unit: '°F' },
  { key: 'alpha', label: 'α' },
  { key: 'mu', label: 'μ' },
  { key: 'lambda', label: 'λ' },
  { key: 'depth', label: 'Depth', unit: 'ft' },
]

function calculationCells(freezingIndex, maat) {
  const d = modBergDepth(freezingIndex, maat, inputs.value)
  const cell = (value, digits) =>
    value === undefined ? '—' : formatNumber(value, digits)
  return [
    cell(freezingIndex, 0),
    cell(d.nFI, 0),
    cell(maat, 1),
    cell(d.vs, 2),
    cell(d.vo, 2),
    cell(d.alpha, 3),
    cell(d.mu, 3),
    cell(d.lambda, 3),
    d.value === null ? '—' : formatNumber(d.value, 2),
  ]
}

const calculation = computed(() => {
  const i = inputs.value
  const { L, c } = soilTerms(i)
  const soil = {
    weight: plain(i.dryUnitWeight, 2),
    w: plain(i.waterContent / 100, 4),
    L: formatNumber(L, 0),
    c: formatNumber(c, 2),
    days: plain(i.seasonLength, 0),
    k: plain(i.conductivity, 2),
    nFreezing: plain(i.nFreezing, 2),
    nTemperature: plain(i.nTemperature, 2),
  }
  const columns = []
  const notes = []
  const base = historical.value
  if (base.freezingIndex !== null && base.maat !== null) {
    columns.push({
      key: 'historical',
      label: 'Historical baseline',
      detail: `(${baselineText})`,
      cells: calculationCells(base.freezingIndex, base.maat),
    })
  }
  for (const sc of views.value) {
    const middle = medianModels(sc.result.models)
    for (const m of middle) {
      columns.push({
        key: `${sc.key}-${m.model}`,
        label: sc.label,
        detail:
          middle.length === 1 ? `median, ${m.model}` : `middle two, ${m.model}`,
        cells: calculationCells(m.freezingIndex, m.maat),
      })
    }
    if (middle.length === 2) {
      notes.push(
        `${sc.label}: with an even number of projections, the median, ` +
          `${formatNumber(sc.result.projected, 2)} ft, is the mean of the ` +
          `middle two depths.`
      )
    }
  }
  return { soil, columns, notes }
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
