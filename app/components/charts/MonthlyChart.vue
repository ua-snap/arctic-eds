<template>
  <!--
    Twelve months of one or more series, labeled at their December end, or
    in a key above the plot on a phone.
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
      <g v-if="keyed">
        <g v-for="(s, i) in series" :key="s.label">
          <line
            :x1="0"
            :x2="20"
            :y1="keyY(i)"
            :y2="keyY(i)"
            :stroke="s.color"
            :stroke-width="s.strong ? 2 : 1.5"
            :stroke-dasharray="s.dashed ? '5 3' : null"
          />
          <text
            :x="28"
            :y="keyY(i)"
            dominant-baseline="middle"
            :fill="palette.ink"
            :font-weight="s.strong ? 600 : 400"
          >
            {{ s.label }}
          </text>
        </g>
      </g>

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

      <g v-if="reference">
        <line
          :x1="m.left"
          :x2="right"
          :y1="yScale(reference.value)"
          :y2="yScale(reference.value)"
          :stroke="palette.muted"
          stroke-dasharray="3 3"
        />
        <text
          :x="m.left + 4"
          :y="yScale(reference.value) - 6"
          :fill="palette.ink"
        >
          {{ reference.label }}
        </text>
      </g>

      <path
        v-if="band"
        :d="bandPath(points(band.lower), points(band.upper))"
        :fill="band.color"
        :fill-opacity="band.opacity ?? 1"
      />

      <path
        v-for="s in series"
        :key="s.label"
        :d="linePath(points(s.values))"
        fill="none"
        :stroke="s.color"
        :stroke-width="s.strong ? 2 : 1.5"
        :stroke-dasharray="s.dashed ? '5 3' : null"
        stroke-linejoin="round"
      />

      <text
        v-for="label in keyed ? [] : endLabels"
        :key="label.text"
        :x="right + 8"
        :y="label.y"
        dominant-baseline="middle"
        :fill="palette.ink"
        :font-weight="label.strong ? 600 : 400"
      >
        {{ label.text }}
      </text>

      <text
        v-for="(month, i) in months"
        :key="month"
        :x="xScale(i)"
        :y="fullHeight - 8"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ narrow ? month[0] : month }}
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
  // Accessible name, e.g. "Monthly mean air temperature…".
  title: String,
  // [{ label, values: [12 numbers], color, dashed, strong }]
  series: Array,
  // Optional shading: { lower: [12], upper: [12], color, opacity }
  band: Object,
  // Optional dashed line: { value, label }
  reference: Object,
  // Shown after the top tick, e.g. "°F".
  unit: { type: String, default: '' },
  // Optional fixed y domain [min, max], so the axis holds still while
  // controls swap the data.
  domain: Array,
  height: { type: Number, default: 300 },
})

const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

// The unit goes after the top tick only.
const tickLabels = computed(() =>
  y.value.ticks.map(
    (tick, i) =>
      formatNumber(tick, tickDigits(y.value.ticks)) +
      (i === y.value.ticks.length - 1 ? props.unit : '')
  )
)

// On a phone, labels at the line ends would take a third of the width, so
// they become a key above the plot.
const keyed = computed(() => width.value < 480)
const keyY = i => 4 + i * TEXT_LINE + TEXT_LINE / 2
// The key adds to the chart's height rather than taking from the plot.
const fullHeight = computed(
  () => props.height + (keyed.value ? props.series.length * TEXT_LINE + 12 : 0)
)

// Margins fit the labels: tick labels on the left, series labels on the
// right (or the key on top), a line of month names below.
const m = computed(() => ({
  top: keyed.value ? 12 + props.series.length * TEXT_LINE + 12 : 12,
  right: keyed.value
    ? 12
    : 12 +
      Math.max(
        ...props.series.map(s => textWidth(s.label, s.strong ? 600 : 400))
      ),
  bottom: 34,
  left: 10 + maxTextWidth(tickLabels.value),
}))
const right = computed(() => width.value - m.value.right)
// Single-letter months when three letters wouldn't fit.
const narrow = computed(
  () => (right.value - m.value.left) / 11 < textWidth('May') + 10
)

const y = computed(() => {
  if (props.domain) return niceTicks(...props.domain, 6)
  const values = props.series.flatMap(s => s.values)
  if (props.band) values.push(...props.band.lower, ...props.band.upper)
  if (props.reference) values.push(props.reference.value)
  const finite = values.filter(Number.isFinite)
  return niceTicks(Math.min(...finite), Math.max(...finite), 6)
})

const xScale = computed(() =>
  scaleLinear().domain([0, 11]).range([m.value.left, right.value])
)
const yScale = computed(() =>
  scaleLinear()
    .domain([y.value.min, y.value.max])
    .range([fullHeight.value - m.value.bottom, m.value.top])
)

function points(values) {
  return values.map((v, i) => [
    xScale.value(i),
    Number.isFinite(v) ? yScale.value(v) : null,
  ])
}

const endLabels = computed(() =>
  spreadLabels(
    props.series.map(s => ({
      text: s.label,
      strong: s.strong,
      y: yScale.value(s.values[11]),
    })),
    TEXT_LINE,
    m.value.top,
    fullHeight.value - m.value.bottom
  )
)
</script>
