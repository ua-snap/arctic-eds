<template>
  <ReportSection id="annual-precipitation" title="Precipitation">
    <template #lede>{{ lede }}</template>

    <h3 class="title is-5 mb-2 chart-heading">Total annual precipitation</h3>
    <RangeDotPlot
      :title="`Total annual precipitation, ${unit.depth}: baseline 1901–2015 and three future periods`"
      :rows="rows"
    />
    <p class="chart-note">
      {{ unit.depth == 'in' ? 'Inches' : 'Millimeters' }}. Dot: mean across 5
      models and 3 scenarios (RCP 4.5, 6.0, 8.5). Bar: range across models,
      scenarios and years. Dashed line: baseline mean.
    </p>

    <details class="chart-table">
      <summary class="has-text-weight-semibold">Show the numbers</summary>
      <div v-scroll-region class="table-container">
        <table class="table is-narrow is-fullwidth">
          <caption>
            Total annual precipitation,
            {{
              unit.depth
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Min</th>
              <th scope="col">Mean</th>
              <th scope="col">Max</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.label">
              <th scope="row">{{ row.label }}</th>
              <td>{{ fmt(row.min) }}</td>
              <td>{{ fmt(row.mean) }}</td>
              <td>{{ fmt(row.max) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>

    <template #panel>
      <DataPanel dataset="precipitation" />
    </template>
  </ReportSection>
</template>

<script setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import ReportSection from '~/components/report/ReportSection'
import DataPanel from '~/components/report/DataPanel'
import RangeDotPlot from '~/components/charts/RangeDotPlot'
import { formatNumber, formatPercentChange } from '~/utils/chart'

const { results } = storeToRefs(useReportStore())
const unit = useUnitLabels()

const periods = [
  ['historical', 'Baseline 1901–2015'],
  ['2010-2039', '2010–2039'],
  ['2040-2069', '2040–2069'],
  ['2070-2099', '2070–2099'],
]

const summary = computed(() => results.value.precipitation.summary)

function fmt(value) {
  return formatNumber(value, unit.value.metric ? 0 : 1)
}

const rows = computed(() => {
  const base = summary.value.historical.prmean
  return periods.map(([key, label], i) => {
    const { prmin, prmean, prmax } = summary.value[key]
    return {
      label,
      min: prmin,
      mean: prmean,
      max: prmax,
      valueLabel:
        fmt(prmean) + (i ? ` (${formatPercentChange(base, prmean)})` : ''),
    }
  })
})

const lede = computed(() => {
  const base = summary.value.historical.prmean
  const mid = summary.value['2040-2069'].prmean
  const change = Math.round(((mid - base) / base) * 100)
  const verb = change > 0 ? 'rises' : change < 0 ? 'falls' : 'holds steady'
  const amount = change ? ` ${Math.abs(change)}%` : ''
  return (
    `Annual precipitation ${verb}${amount} by mid-century, from ` +
    `${fmt(base)} to ${fmt(mid)} ${unit.value.depthWords} ` +
    '(mean of 5 models and 3 scenarios).'
  )
})
</script>
