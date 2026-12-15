<template>
  <ReportSection id="ng-idf" title="Rain & snowmelt extremes (NG-IDF)">
    <template #lede>{{ lede }}</template>

    <p v-if="design" class="mb-4">{{ design }}</p>
    <div class="chart-controls">
      <SegmentedControl
        v-model="variable"
        label="Water"
        :options="variableOptions"
      />
      <SegmentedControl
        v-model="source"
        label="Model"
        :options="sourceOptions"
      />
      <label class="chart-select">
        <span class="has-text-weight-semibold">Duration</span>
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
      :digits="unit.metric ? 0 : 1"
      :domain="domain"
    />
    <p class="chart-note">{{ variableNote }} {{ bandNote }}</p>
    <p class="chart-note">
      The dashed line marks the 100-year event, with a 1% chance in any year (1%
      annual exceedance probability), a common design benchmark; the values
      beside it match the sentence above. These curves are provisional.
    </p>

    <details class="chart-table">
      <summary class="has-text-weight-semibold">Show the numbers</summary>
      <p class="mb-3">
        {{ variableLabel }} depth in {{ unit.depthWords }} by duration and
        return period, with the {{ bandName }} below each value.
      </p>
      <div
        v-for="s in tableSeries"
        :key="s.key"
        v-scroll-region
        class="table-container"
      >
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
      <DataPanel dataset="ng-idf" />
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

const { idf } = storeToRefs(useReportStore())
const unit = useUnitLabels()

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
        band: palette.historicalBand,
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
        band: palette.historicalBand,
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
        band: palette.historicalBand,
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

// One curve's depth and shaded range at a return period, converted. For
// the variable shown, unless another is asked for.
function point(key, d, period, of = variable.value) {
  const p =
    idf.value.data?.[of]?.[`${d}h`]?.[key]?.return_periods?.[String(period)]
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

// The y-axis spans both variables and every projection at this duration,
// so it holds still while switching between rain plus snowmelt and
// precipitation or between projections, and the curves can be compared by
// eye. It rescales only with the duration. Curves this place lacks are
// skipped.
const domain = computed(() => {
  const values = []
  for (const { value: of } of variableOptions) {
    for (const p of Object.values(projections)) {
      for (const c of p.curves) {
        for (const period of periods.value) {
          const v = point(c.key, duration.value, period, of)
          if (v) values.push(v.depth, v.upper)
        }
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
    ? 'Rain plus snowmelt is the water reaching the soil, with snow counted when it melts, so it can be larger than precipitation where snowmelt drives the biggest events.'
    : 'Precipitation counts rain and snow when they fall, as conventional IDF curves do. It comes from the same simulations.'
)
const bandName = computed(() =>
  projection.value.range == 'ci'
    ? '90% confidence interval'
    : 'range of the four CESM2-LE runs'
)
const bandNote = computed(() => {
  const curves = projection.value.curves
  const hist = years(curves[0].key)
  const fut = years(curves[curves.length - 1].key)
  if (projection.value.range == 'ci') {
    return `Historical is ${hist}. Medium and high rerun the same weather with two amounts of added warming (pseudo-global warming), for ${fut}. Shading is each curve’s 90% confidence interval.`
  }
  return `Lines are the mean of four runs of the CESM2-LE climate model for ${hist} and ${fut}. Shading is the range between the runs.`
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
  const depth = d => `${formatNumber(d, digits)} ${unit.value.depthWords}`
  const what =
    variable.value == 'ng'
      ? 'rain plus snowmelt reaching the soil'
      : 'precipitation'
  const fut = years(curves[curves.length - 1].key)
  const low = Math.min(...futures)
  const high = Math.max(...futures)
  // A range only when its ends read differently once rounded, so two
  // scenarios that agree don't read "4.5 to 4.5 inches (−5% to −5%)". The
  // unit is given once, after the range: "5.3 to 5.9 inches".
  const lowText = `${depth(low)} (${formatPercentChange(past, low)})`
  const highText = `${depth(high)} (${formatPercentChange(past, high)})`
  const future =
    lowText == highText
      ? lowText
      : `${formatNumber(low, digits)} to ${depth(high)} (${formatPercentChange(
          past,
          low
        )} to ${formatPercentChange(past, high)})`
  return (
    `The ${durationName(duration.value)}, 100-year total of ${what} is ` +
    `${depth(past)} historically (${years(curves[0].key)}) and ${future} ` +
    `for ${fut}.`
  )
})

// Whether a design from conventional precipitation IDF curves would be
// underdesigned (rain plus snowmelt is larger) or overdesigned
// (precipitation is larger), as in Yan et al. (2018). Compared at the
// 100-year return period and the duration shown, on the historical curve
// of the projection shown, so it matches the chart. Not tied to the
// variable toggle, since it compares the two.
// Differences under 10% of the precipitation depth read as neutral: small
// next to the curves' own uncertainty, and too small to call a design
// under- or overdesigned. This cutoff is ours, not the paper's.
const neutralShare = 0.1
const design = computed(() => {
  const key = projection.value.curves[0].key
  const ng = point(key, duration.value, 100, 'ng')?.depth
  const precip = point(key, duration.value, 100, 'precipitation')?.depth
  if (ng == null || precip == null || precip <= 0) return ''

  // Rounded as in the headline sentence above it: whole millimeters, or
  // tenths of an inch.
  const depth = d => formatNumber(d, unit.value.metric ? 0 : 1)
  const share = (ng - precip) / precip
  const when = `Historically (${years(key)}), the ${durationName(
    duration.value
  )}, 100-year total of rain plus snowmelt here is`
  if (Math.abs(share) < neutralShare) {
    return (
      `${when} within ${neutralShare * 100}% of precipitation alone ` +
      `(${depth(ng)} and ${depth(precip)} ${unit.value.depthWords}), so ` +
      'precipitation IDF curves give about the same design value.'
    )
  }
  const difference =
    `${depth(Math.abs(ng - precip))} ${unit.value.depthWords} ` +
    `(${formatNumber(Math.abs(share) * 100)}%)`
  return share > 0
    ? `${when} ${difference} more than precipitation alone, so a design ` +
        'based on precipitation IDF curves would be underdesigned.'
    : `${when} ${difference} less than precipitation alone, so a design ` +
        'based on precipitation IDF curves would be overdesigned.'
})
</script>
