<template>
  <ReportSection id="ng-idf" title="Rain & snowmelt extremes (NG-IDF)">
    <template #lede>{{ lede }}</template>

    <div class="chart-controls">
      <SegmentedControl
        v-model="variable"
        label="Water source"
        hide-label
        :options="variableOptions"
      />
      <SegmentedControl
        v-model="source"
        label="Projection"
        hide-label
        :options="sourceOptions"
      />
      <label class="chart-select">
        <span>Duration</span>
        <select v-model="duration">
          <option v-for="d in durations" :key="d" :value="d">
            {{ durationName(d) }}
          </option>
        </select>
      </label>
    </div>
    <ReturnPeriodChart
      :title="chartTitle"
      :periods="periods"
      :series="series"
      :unit="unit.depth"
      :domain="domain"
    />
    <p class="chart-note">
      {{ variableNote }} {{ bandNote }}
      These curves are provisional.
    </p>

    <details class="chart-table">
      <summary>Show the numbers</summary>
      <p class="is-size-7 mb-3">
        {{ variableLabel }} depth in {{ unit.depth }} by duration and return
        period, with the {{ bandName }} below each value.
      </p>
      <div v-for="s in tableSeries" :key="s.key" class="table-container">
        <table class="table is-narrow is-fullwidth">
          <caption>
            {{
              s.caption
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">Duration</th>
              <th v-for="period in periods" :key="period" scope="col">
                {{ period }}-yr<br /><span class="range"
                  >{{ formatNumber(100 / period, period > 100 ? 1 : 0) }}%</span
                >
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in durationsFor(s.key)" :key="d">
              <th scope="row">{{ durationShort(d) }}</th>
              <td v-for="period in periods" :key="period">
                <template v-if="point(s.key, d, period)">
                  {{ fmt(point(s.key, d, period).depth) }}
                  <span
                    v-if="point(s.key, d, period).lower != null"
                    class="range"
                    >{{ fmt(point(s.key, d, period).lower) }} to
                    {{ fmt(point(s.key, d, period).upper) }}</span
                  >
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>

    <template #panel>
      <DataPanel
        topic="rain and snowmelt extremes"
        :downloads="[{ href: csvHref, label: 'Download CSV' }]"
        note="Depth by variable, duration, dataset and return period, with confidence intervals and ensemble ranges · CSV"
        :made="[
          ['Model', 'DHSVM 3.2, run with the NG-IDF app (H. Yan, PNNL)'],
          [
            'Forcing',
            'WRF 4 km (ERA5 historical; PGW medium and high warming); WRF driven by CESM2-LE members 2, 4, 7, 9',
          ],
          ['Fit', 'Gumbel by L-moments to water-year annual maxima'],
          ['Uncertainty', '90% confidence interval; ensemble member range'],
          ['Coverage', '1–72 hours; 2- to 500-year return periods'],
          ['Status', 'Provisional'],
        ]"
        :sources="[
          {
            label: 'NG-IDF web application (PNNL)',
            href: 'https://github.com/hydro-yan/NG_IDF_AWS',
          },
          {
            label: 'SNAP NG-IDF curation',
            href: 'https://github.com/ua-snap/ng-idf_curation',
          },
        ]"
        :references="[yan2018]"
      />
    </template>
  </ReportSection>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import ReportSection from '~/components/report/ReportSection'
import DataPanel from '~/components/report/DataPanel'
import SegmentedControl from '~/components/report/SegmentedControl'
import ReturnPeriodChart from '~/components/charts/ReturnPeriodChart'
import { formatNumber, formatPercentChange, palette } from '~/utils/chart'
import { yan2018 } from '~/data/references'

const config = useRuntimeConfig()
const { idf, placeId } = storeToRefs(useReportStore())
const unit = useUnitLabels()

const historicalBand = '#e6e3df'

const variableOptions = [
  { value: 'ng', label: 'Rain + snowmelt' },
  { value: 'precipitation', label: 'Precipitation' },
]

// Each projection: the curves drawn, historical first. `range` says what
// the shading is: the fit's confidence interval or the ensemble's range.
const projections = {
  wrf: {
    label: 'WRF',
    option: 'WRF',
    range: 'ci',
    curves: [
      {
        key: 'wrf_historical',
        label: 'Historical',
        color: palette.historical,
        band: historicalBand,
      },
      {
        key: 'wrf_medium',
        label: 'Medium',
        color: palette.cool,
        band: palette.coolBand,
      },
      {
        key: 'wrf_high',
        label: 'High',
        color: palette.warm,
        band: palette.warmBand,
      },
    ],
  },
  cesm: {
    label: 'CESM2-LE',
    option: 'CESM2-LE',
    range: 'members',
    curves: [
      {
        key: 'cesm_historical_ensemble_mean',
        label: 'Historical',
        color: palette.historical,
        band: historicalBand,
      },
      {
        key: 'cesm_future_ensemble_mean',
        label: 'Future',
        color: palette.warm,
        band: palette.warmBand,
      },
    ],
  },
  cesm_near: {
    label: 'CESM2-LE, near term',
    option: 'CESM2-LE near term',
    range: 'members',
    curves: [
      {
        key: 'cesm_historical_ensemble_mean_near_term',
        label: 'Historical',
        color: palette.historical,
        band: historicalBand,
      },
      {
        key: 'cesm_future_ensemble_mean_near_term',
        label: 'Future',
        color: palette.warm,
        band: palette.warmBand,
      },
    ],
  },
}

const variable = ref('ng')
const source = ref('wrf')
const duration = ref(24)

const periods = computed(() => idf.value.return_periods)
const data = computed(() => idf.value.data?.[variable.value] ?? {})
const projection = computed(() => projections[source.value])

function years(key) {
  return idf.value.datasets?.[key]?.water_years_fitted?.replace('-', '–')
}

// A projection is offered only if this place has its curves.
const sourceOptions = computed(() =>
  Object.entries(projections)
    .filter(([, p]) =>
      p.curves.every(c =>
        Object.values(data.value).some(byDataset => byDataset[c.key])
      )
    )
    .map(([value, p]) => ({ value, label: p.option }))
)

// Durations with every curve of the projection, shortest first.
function durationsFor(key) {
  return idf.value.durations_hours.filter(d => data.value[`${d}h`]?.[key])
}
const durations = computed(() =>
  idf.value.durations_hours.filter(d =>
    projection.value.curves.every(c => data.value[`${d}h`]?.[c.key])
  )
)

// Keep the controls on something this place has.
watch(
  sourceOptions,
  options => {
    if (options.length && !options.some(o => o.value == source.value)) {
      source.value = options[0].value
    }
  },
  { immediate: true }
)
watch(
  durations,
  ds => {
    if (ds.length && !ds.includes(duration.value)) {
      duration.value = ds.includes(24) ? 24 : ds[0]
    }
  },
  { immediate: true }
)

function durationName(d) {
  return `${d}-hour`
}
function durationShort(d) {
  return `${d} hr`
}

// Depth from mm to the report's units.
function convert(mm) {
  if (mm == null) return null
  return unit.value.metric ? mm : mm / 25.4
}

// One curve's depth and shaded range at a return period, converted.
function point(key, d, period) {
  const p = data.value[`${d}h`]?.[key]?.return_periods?.[String(period)]
  if (!p) return null
  const lower = p.ci_lower ?? p.member_min
  const upper = p.ci_upper ?? p.member_max
  return {
    depth: convert(p.depth),
    lower: convert(lower),
    upper: convert(upper),
  }
}

const series = computed(() =>
  projection.value.curves.map(c => {
    const at = periods.value.map(p => point(c.key, duration.value, p))
    return {
      label: c.label,
      color: c.color,
      band: c.band,
      values: at.map(v => v?.depth),
      lower: at.map(v => v?.lower),
      upper: at.map(v => v?.upper),
    }
  })
)

// The y-axis spans every projection at this duration and variable, so it
// holds still while the projection changes.
const domain = computed(() => {
  const values = []
  for (const option of sourceOptions.value) {
    for (const c of projections[option.value].curves) {
      for (const period of periods.value) {
        const v = point(c.key, duration.value, period)
        if (v) values.push(v.depth, v.upper)
      }
    }
  }
  const finite = values.filter(Number.isFinite)
  return finite.length ? [0, Math.max(...finite)] : undefined
})

const variableLabel = computed(() =>
  variable.value == 'ng' ? 'Rain plus snowmelt' : 'Precipitation'
)
const variableNote = computed(() =>
  variable.value == 'ng'
    ? 'Rain plus snowmelt is the water reaching the ground (NG-IDF), modeled with snow accumulation and melt, so it can exceed precipitation where snowmelt drives extremes.'
    : 'Precipitation is the conventional IDF curve, from the same simulations.'
)
const bandName = computed(() =>
  projection.value.range == 'ci'
    ? '90% confidence interval'
    : 'range of the four ensemble members'
)
const bandNote = computed(() => {
  const curves = projection.value.curves
  const hist = years(curves[0].key)
  const fut = years(curves[curves.length - 1].key)
  if (projection.value.range == 'ci') {
    return `Historical is ${hist}; medium and high are pseudo-global-warming scenarios for ${fut}. Shading is each curve's 90% confidence interval.`
  }
  return `Lines are the mean of four CESM2-LE members for ${hist} and ${fut}; shading is the range of the members.`
})

const chartTitle = computed(
  () =>
    `${durationName(
      duration.value
    )} ${variableLabel.value.toLowerCase()} depth by return period, ${
      projection.value.label
    }, with the ${bandName.value}`
)

const tableSeries = computed(() =>
  projection.value.curves.map(c => ({
    key: c.key,
    caption: `${
      projection.value.label.split(',')[0]
    }, ${c.label.toLowerCase()} (${years(c.key)})`,
  }))
)

function fmt(v) {
  return v == null ? '' : formatNumber(v, unit.value.metric ? 1 : 2)
}

const csvHref = computed(
  () => `${config.public.apiUrl}/idf/${placeId.value}?format=csv`
)

// "The 24-hour, 100-year total of rain plus snowmelt is 1.8 in historically
// (1991–2021) and 2.1 to 2.4 in for 2035–2065 (+17% to +33%)."
const lede = computed(() => {
  const curves = projection.value.curves
  const at = c => point(c.key, duration.value, 100)?.depth
  const past = at(curves[0])
  const futures = curves
    .slice(1)
    .map(at)
    .filter(v => v != null)
  if (past == null || !futures.length) return ''
  const digits = unit.value.metric ? 0 : 1
  const depth = d => `${formatNumber(d, digits)} ${unit.value.depth}`
  const what =
    variable.value == 'ng'
      ? 'rain plus snowmelt reaching the ground'
      : 'precipitation'
  const fut = years(curves[curves.length - 1].key)
  const low = Math.min(...futures)
  const high = Math.max(...futures)
  const future =
    futures.length > 1
      ? `${depth(low)} to ${depth(high)} (${formatPercentChange(
          past,
          low
        )} to ${formatPercentChange(past, high)})`
      : `${depth(low)} (${formatPercentChange(past, low)})`
  return (
    `The ${durationName(duration.value)}, 100-year total of ${what} is ` +
    `${depth(past)} historically (${years(curves[0].key)}) and ${future} ` +
    `for ${fut}.`
  )
})
</script>
