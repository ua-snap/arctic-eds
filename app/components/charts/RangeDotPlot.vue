<template>
  <!--
    One row per period: a bar from the lowest to the highest value, a dot at
    the mean, and the mean written out. A dashed line marks the first row's
    mean (the baseline) through every row.

    Wide: the label sits left of the bar and the value right of it. Narrow:
    the label and value share a line above a full-width bar, so the bars
    aren't squeezed between two columns of text.
  -->
  <div ref="box">
    <svg
      ref="svgEl"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      role="img"
      :aria-label="title"
      class="chart"
    >
      <line
        v-for="tick in x.ticks"
        :key="tick"
        :x1="xScale(tick)"
        :x2="xScale(tick)"
        :y1="top"
        :y2="axisY - 4"
        :stroke="palette.grid"
      />
      <line
        :x1="xScale(rows[0].mean)"
        :x2="xScale(rows[0].mean)"
        :y1="top"
        :y2="axisY - 4"
        :stroke="palette.muted"
        stroke-dasharray="3 3"
      />

      <g v-for="(row, i) in rows" :key="row.label">
        <text
          v-if="narrow"
          :x="0"
          :y="rowTop(i) + TEXT_LINE - 5"
          :fill="palette.ink"
        >
          {{ row.label }}:
          <tspan font-weight="600">{{ row.valueLabel }}</tspan>
        </text>
        <text
          v-else
          :x="labelWidth - 12"
          :y="barY(i)"
          text-anchor="end"
          dominant-baseline="middle"
          :fill="palette.ink"
        >
          {{ row.label }}
        </text>
        <line
          :x1="xScale(row.min)"
          :x2="xScale(row.max)"
          :y1="barY(i)"
          :y2="barY(i)"
          :stroke="colors(i).bar"
          stroke-width="6"
          stroke-linecap="round"
        />
        <circle
          :cx="xScale(row.mean)"
          :cy="barY(i)"
          r="5"
          :fill="colors(i).dot"
          :stroke="palette.paper"
          stroke-width="1.5"
        />
        <text
          v-if="!narrow"
          :x="xScale(row.max) + 10"
          :y="barY(i)"
          dominant-baseline="middle"
          :fill="palette.ink"
        >
          {{ row.valueLabel }}
        </text>
      </g>

      <text
        v-for="tick in tickLabels"
        :key="`label-${tick}`"
        :x="xScale(tick)"
        :y="axisY + 22"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ formatNumber(tick, tickDigits(x.ticks)) }}
      </text>
    </svg>
    <ChartDownload :svg="svgEl" :title="title" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ChartDownload from '~/components/charts/ChartDownload'
import { scaleLinear } from 'd3-scale'
import {
  formatNumber,
  maxTextWidth,
  niceTicks,
  palette,
  TEXT_LINE,
  textWidth,
  tickDigits,
} from '~/utils/chart'

const props = defineProps({
  // Accessible name for the chart.
  title: String,
  // [{ label, min, mean, max, valueLabel }]; the first row is the baseline.
  rows: Array,
  // Optional shared x domain [min, max], e.g. to line up several plots.
  domain: Array,
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

const top = 4
const narrow = computed(() => width.value < 480)

// Narrow rows hold a line of text above the bar.
const rowHeight = computed(() => (narrow.value ? TEXT_LINE + 22 : 38))
// Wide: room for the labels on the left and the longest value on the right.
// Narrow: just enough for the dots at the ends.
const labelWidth = computed(() =>
  narrow.value ? 8 : 12 + maxTextWidth(props.rows.map(r => r.label))
)
const rightMargin = computed(() =>
  narrow.value ? 8 : 14 + maxTextWidth(props.rows.map(r => r.valueLabel))
)
const axisY = computed(() => top + props.rows.length * rowHeight.value + 4)
const height = computed(() => axisY.value + 30)

const x = computed(() => {
  const [lo, hi] = props.domain ?? [
    Math.min(0, ...props.rows.map(r => r.min)),
    Math.max(...props.rows.map(r => r.max)),
  ]
  return niceTicks(lo, hi, narrow.value ? 3 : 4)
})
const xScale = computed(() =>
  scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([labelWidth.value, width.value - rightMargin.value])
)

// Tick labels, left to right, leaving out any that would touch the one
// before it or run off the right edge.
const tickLabels = computed(() => {
  const kept = []
  let lastEdge = -Infinity
  for (const tick of x.value.ticks) {
    const half = textWidth(formatNumber(tick, tickDigits(x.value.ticks))) / 2
    const at = xScale.value(tick)
    if (at - half >= lastEdge + 8 && at + half <= width.value) {
      kept.push(tick)
      lastEdge = at + half
    }
  }
  return kept
})

function rowTop(i) {
  return top + rowHeight.value * i
}

// The bar's centre line: mid-row when wide, under the text line when narrow.
function barY(i) {
  return narrow.value
    ? rowTop(i) + TEXT_LINE + 10
    : rowTop(i) + rowHeight.value / 2
}

function colors(i) {
  return palette.eras[Math.min(i, palette.eras.length - 1)]
}
</script>
