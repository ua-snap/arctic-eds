<template>
  <!--
    Depth against return period (log scale) for each model, with its 95%
    confidence interval shaded, and the 100-year event marked. Each curve's
    value is labeled on the marker line, where it matches the section's
    sentence; the curves' names go at their right ends.
  -->
  <div ref="box">
    <svg
      ref="svgEl"
      :width="width"
      :height="fullHeight"
      :viewBox="`0 0 ${width} ${fullHeight}`"
      role="img"
      :aria-label="title"
      class="chart"
    >
      <g v-for="(tick, i) in y.ticks" :key="tick">
        <line
          :x1="m.left"
          :x2="right"
          :y1="yScale(tick)"
          :y2="yScale(tick)"
          :stroke="palette.grid"
        />
        <text
          :x="m.left - 8"
          :y="yScale(tick)"
          text-anchor="end"
          dominant-baseline="middle"
          :fill="palette.ink"
        >
          {{ tickLabels[i] }}
        </text>
      </g>

      <line
        :x1="xScale(marker)"
        :x2="xScale(marker)"
        :y1="m.top"
        :y2="fullHeight - m.bottom"
        :stroke="palette.muted"
        stroke-dasharray="3 3"
      />
      <text :x="xScale(marker) + 6" :y="m.top + 18" :fill="palette.ink">
        {{ marker }}-yr
        <template v-if="!narrow">
          ({{ formatNumber(100 / marker) }}% AEP)
        </template>
      </text>

      <path
        v-for="s in series"
        :key="`band-${s.label}`"
        :d="bandPath(points(s.lower), points(s.upper))"
        :fill="s.band"
        fill-opacity="0.7"
      />
      <g v-for="s in series" :key="s.label">
        <path
          :d="linePath(points(s.values))"
          fill="none"
          :stroke="s.color"
          stroke-width="2"
        />
        <circle
          v-for="(point, i) in points(s.values)"
          :key="periods[i]"
          :cx="point[0]"
          :cy="point[1]"
          :r="i === markerIndex ? 5 : 3.5"
          :fill="s.color"
          :stroke="palette.paper"
          stroke-width="1.5"
        />
      </g>

      <!-- Each curve's value at the marker, just right of the line, in the
           curve's color on a paper box so it reads over the curves and
           shading. The colors all reach 4.5:1 on paper. -->
      <g v-for="label in markerLabels" :key="`marker-${label.key}`">
        <rect
          :x="xScale(marker) + 4"
          :y="label.y - (TEXT_LINE - 4) / 2"
          :width="label.width + 10"
          :height="TEXT_LINE - 4"
          :fill="palette.paper"
        />
        <text
          :x="xScale(marker) + 9"
          :y="label.y"
          dominant-baseline="middle"
          :fill="label.color"
          font-weight="600"
        >
          {{ label.text }}
        </text>
      </g>

      <!-- Wide: each label at its line's end. Narrow: a key above the plot,
           highest line first. -->
      <template v-if="narrow">
        <g v-for="(label, i) in stackedLabels" :key="label.text">
          <line
            :x1="0"
            :x2="20"
            :y1="keyY(i)"
            :y2="keyY(i)"
            :stroke="label.color"
            stroke-width="2"
          />
          <text
            :x="28"
            :y="keyY(i)"
            dominant-baseline="middle"
            :fill="palette.ink"
            font-weight="600"
          >
            {{ label.text }}
          </text>
        </g>
      </template>
      <template v-else>
        <text
          v-for="label in endLabels"
          :key="label.text"
          :x="right + 10"
          :y="label.y"
          dominant-baseline="middle"
          :fill="palette.ink"
          font-weight="600"
        >
          {{ label.text }}
        </text>
      </template>

      <text
        v-for="period in periodLabels"
        :key="`x-${period}`"
        :x="xScale(period)"
        :y="fullHeight - m.bottom + 24"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ period }}
      </text>
      <text
        :x="(m.left + right) / 2"
        :y="fullHeight - 6"
        text-anchor="middle"
        :fill="palette.ink"
      >
        Return period, years (log scale)
      </text>
    </svg>
    <ChartDownload :svg="svgEl" :title="title" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ChartDownload from '~/components/charts/ChartDownload'
import { scaleLinear, scaleLog } from 'd3-scale'
import {
  bandPath,
  formatNumber,
  linePath,
  maxTextWidth,
  niceTicks,
  palette,
  spreadLabels,
  TEXT_LINE,
  textWidth,
  tickDigits,
} from '~/utils/chart'

const props = defineProps({
  title: String,
  // Return periods in years, ascending.
  periods: Array,
  // [{ label, values, lower, upper, color, band }], one value per period.
  series: Array,
  // Depth unit, e.g. "in".
  unit: String,
  // Return period to mark with a dashed line and label each curve's value
  // at.
  marker: { type: Number, default: 100 },
  // Decimal places for the values at the marker, to match the section's
  // sentence: e.g. 0 for millimeters, 1 for inches.
  digits: { type: Number, default: 1 },
  // Optional fixed y domain [min, max], so the axis holds still while
  // controls swap the data.
  domain: Array,
  height: { type: Number, default: 340 },
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

// The unit goes after the top tick only.
const tickLabels = computed(() =>
  y.value.ticks.map(
    (tick, i) =>
      formatNumber(tick, tickDigits(y.value.ticks)) +
      (i === y.value.ticks.length - 1 ? ` ${props.unit}` : '')
  )
)

// Margins fit the labels: ticks on the left, the model labels on the right,
// and two lines below (period numbers, then the axis title).
const narrow = computed(() => width.value < 480)

// On a phone the model labels go in a key above the plot; the key adds to
// the chart's height rather than taking from the plot.
const keyY = i => 4 + i * TEXT_LINE + TEXT_LINE / 2
const keyHeight = computed(() =>
  narrow.value ? props.series.length * TEXT_LINE + 12 : 0
)
const fullHeight = computed(() => props.height + keyHeight.value)

const m = computed(() => ({
  top: 12 + keyHeight.value,
  right: narrow.value ? 16 : 14 + maxTextWidth(endTexts.value, 600),
  bottom: 60,
  left: 10 + maxTextWidth(tickLabels.value),
}))
const right = computed(() => width.value - m.value.right)

// Period labels, left to right, leaving out any that would touch the one
// before it or run off the right edge on a narrow chart.
const periodLabels = computed(() => {
  const kept = []
  let lastEdge = -Infinity
  for (const period of props.periods) {
    const half = textWidth(period) / 2
    const x = xScale.value(period)
    if (x - half >= lastEdge + 8 && x + half <= width.value) {
      kept.push(period)
      lastEdge = x + half
    }
  }
  return kept
})

const y = computed(() => {
  if (props.domain) return niceTicks(...props.domain, 6)
  const values = props.series.flatMap(s => [...s.upper, ...s.values])
  return niceTicks(0, Math.max(...values), 6)
})

const xScale = computed(() =>
  scaleLog()
    .domain([props.periods[0], props.periods[props.periods.length - 1]])
    .range([m.value.left, right.value])
)
const yScale = computed(() =>
  scaleLinear()
    .domain([y.value.min, y.value.max])
    .range([fullHeight.value - m.value.bottom, m.value.top])
)

function points(values) {
  return values.map((v, i) => [xScale.value(props.periods[i]), yScale.value(v)])
}

// The curves' names, at their right ends (or in the key on a phone).
// Their values are labeled at the marker instead, not at the far end,
// so they match the 100-year figures the section's sentence quotes.
const endTexts = computed(() => props.series.map(s => s.label))

const stackedLabels = computed(() =>
  props.series
    .map((s, i) => ({
      text: endTexts.value[i],
      color: s.color,
      last: s.values[s.values.length - 1],
    }))
    .sort((a, b) => b.last - a.last)
)

// Each curve's value at the marker, spread apart where curves are close,
// and kept below the marker's own label at the top.
const markerIndex = computed(() => props.periods.indexOf(props.marker))
const markerLabels = computed(() => {
  if (markerIndex.value < 0) return []
  const labels = props.series
    .map((s, key) => ({
      key,
      color: s.color,
      value: s.values[markerIndex.value],
    }))
    .filter(l => Number.isFinite(l.value))
    .map(l => {
      const text = `${formatNumber(l.value, props.digits)} ${props.unit}`
      return {
        key: l.key,
        color: l.color,
        text,
        width: textWidth(text, 600),
        y: yScale.value(l.value),
      }
    })
  return spreadLabels(
    labels,
    TEXT_LINE,
    m.value.top + 18 + TEXT_LINE,
    fullHeight.value - m.value.bottom
  )
})

const endLabels = computed(() =>
  spreadLabels(
    props.series.map((s, i) => ({
      text: endTexts.value[i],
      y: yScale.value(s.values[s.values.length - 1]),
    })),
    TEXT_LINE,
    m.value.top,
    fullHeight.value - m.value.bottom
  )
)
</script>
