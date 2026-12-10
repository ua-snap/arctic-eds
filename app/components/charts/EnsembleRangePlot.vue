<template>
  <div ref="box">
    <!--
      One index on one row: a bar from the lowest to the highest model, a dot
      per model (unlabeled; spread vertically where they would overlap), a
      solid line at the ensemble median and a dashed line at the historical
      baseline, each labeled directly.
    -->
    <svg
      ref="svgEl"
      class="chart"
      role="img"
      :aria-label="ariaLabel"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
    >
      <line
        v-for="tick in x.ticks"
        :key="tick"
        :x1="xScale(tick)"
        :x2="xScale(tick)"
        :y1="plotTop"
        :y2="axisY - 4"
        :stroke="palette.grid"
      />

      <rect
        v-if="range"
        class="model-range"
        :x="xScale(range.min)"
        :y="rowY - 4"
        :width="Math.max(0, xScale(range.max) - xScale(range.min))"
        height="8"
        rx="4"
        :fill="accent"
        fill-opacity="0.22"
      />

      <g v-if="refs.historical" class="reference-historical">
        <line
          :x1="refs.historical.x"
          :x2="refs.historical.x"
          :y1="plotTop - 2"
          :y2="rowBottom"
          :stroke="palette.muted"
          stroke-width="1.5"
          stroke-dasharray="4 3"
        />
        <text
          :x="refs.historical.x"
          :y="refs.historical.y"
          :text-anchor="refs.historical.anchor"
          :fill="palette.ink"
        >
          {{ historical.label }}
        </text>
      </g>

      <circle
        v-for="(dot, i) in dots"
        :key="i"
        class="model-point"
        :cx="dot.x"
        :cy="rowY + dot.dy"
        r="4.5"
        :fill="accent"
        :stroke="palette.paper"
        stroke-width="1.5"
      />

      <g v-if="refs.median" class="reference-median">
        <line
          :x1="refs.median.x"
          :x2="refs.median.x"
          :y1="plotTop - 2"
          :y2="rowBottom"
          :stroke="palette.ink"
          stroke-width="2"
        />
        <text
          :x="refs.median.x"
          :y="refs.median.y"
          :text-anchor="refs.median.anchor"
          :fill="palette.ink"
          font-weight="600"
        >
          {{ median.label }}
        </text>
      </g>

      <g v-if="range" class="range-labels" :fill="palette.ink">
        <text
          v-for="label in rangeText"
          :key="label.text"
          :x="label.x"
          :y="rowBottom + TEXT_SIZE - 2"
          :text-anchor="label.anchor"
        >
          {{ label.text }}
        </text>
      </g>

      <text
        v-for="tick in labeledTicks"
        :key="`label-${tick}`"
        class="tick-label"
        :x="xScale(tick)"
        :y="axisY + TEXT_SIZE - 2"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ tickText(tick) }}
      </text>
      <text
        :x="(plotLeft + plotRight) / 2"
        :y="axisY + TEXT_SIZE - 2 + TEXT_LINE"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ axisLabel }}
      </text>

      <g class="range-key" :transform="`translate(${plotLeft}, ${keyTop})`">
        <circle
          cx="5"
          cy="-7"
          r="4.5"
          :fill="accent"
          :stroke="palette.paper"
          stroke-width="1.5"
        />
        <text x="14" :fill="palette.ink">One dot per climate model</text>
        <rect
          :x="key.x"
          :y="key.y - 11"
          width="18"
          height="8"
          rx="4"
          :fill="accent"
          fill-opacity="0.22"
        />
        <text :x="key.x + 24" :y="key.y" :fill="palette.ink">
          Lowest to highest model
        </text>
      </g>
    </svg>

    <ChartDownload
      :svg="svgEl"
      :title="title"
      :subtitle="subtitle"
      :csv="csv"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import ChartDownload from '~/components/charts/ChartDownload'
import { scaleLinear } from 'd3-scale'
import {
  formatNumber,
  maxTextWidth,
  niceTicks,
  palette,
  TEXT_LINE,
  TEXT_SIZE,
  textWidth,
  tickDigits,
} from '~/utils/chart'

const props = defineProps({
  // Accessible name for the chart, and the title of its downloads.
  title: String,
  // Context written under the title in downloads.
  subtitle: String,
  // Drawn under the tick labels, e.g. "Design freezing index (°F·days)".
  axisLabel: String,
  // Design index of each included model, in display units.
  values: Array,
  // { min, max } display strings for the ends of the range.
  rangeLabels: Object,
  // { value, label } for the historical baseline and the ensemble median;
  // a null value leaves that reference out.
  historical: Object,
  median: Object,
  // Shared x domain [min, max], so the plot holds still across inputs.
  domain: Array,
  // The index's color.
  accent: String,
  // Returns the chart's numbers as CSV text.
  csv: Function,
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

// Text widths are measured, so wait for the browser before laying out labels.
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

// The page's line height (30px) rather than TEXT_LINE: Firefox's text boxes
// are about that tall, and the two reference labels' boxes must not touch.
const bandRowHeight = TEXT_LINE + 4
const plotLeft = 12
const plotRight = computed(() => width.value - 12)

const range = computed(() =>
  props.values.length
    ? { min: Math.min(...props.values), max: Math.max(...props.values) }
    : null
)

const x = computed(() => {
  let [lo, hi] = props.domain ?? []
  if (!props.domain) {
    const all = [
      ...props.values,
      props.historical.value,
      props.median.value,
    ].filter(v => v != null)
    lo = all.length ? Math.min(...all) : 0
    hi = all.length ? Math.max(...all) : 1
  }
  return niceTicks(lo, hi, width.value < 480 ? 3 : 5)
})
const tickText = tick => formatNumber(tick, tickDigits(x.value.ticks))
// The end tick labels are centered on their ticks, so the scale leaves half
// a label's width at each side.
const tickWidth = computed(() =>
  mounted.value ? maxTextWidth(x.value.ticks.map(tickText)) : 0
)
const xScale = computed(() => {
  const pad = Math.max(8, tickWidth.value / 2)
  return scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([plotLeft + pad, plotRight.value - pad])
})
// Every other tick label when they'd crowd each other.
const labeledTicks = computed(() => {
  const ticks = x.value.ticks
  if (ticks.length < 3) return ticks
  const spacing = Math.abs(xScale.value(ticks[1]) - xScale.value(ticks[0]))
  return spacing < tickWidth.value + 16
    ? ticks.filter((_, i) => i % 2 === 0)
    : ticks
})

// Labels sit in a band above the row, centered on their line and kept inside
// the plot near either edge. The median's label drops to a second row only
// when it would overlap the historical one.
function place(px, text, weight) {
  const w = mounted.value ? textWidth(text, weight) : 0
  const anchor =
    px > plotRight.value - w / 2
      ? 'end'
      : px < plotLeft + w / 2
      ? 'start'
      : 'middle'
  const start = anchor === 'start' ? px : anchor === 'end' ? px - w : px - w / 2
  return { x: px, anchor, start, end: start + w }
}
const refs = computed(() => {
  const at = (reference, weight) =>
    reference.value == null
      ? null
      : {
          ...place(xScale.value(reference.value), reference.label, weight),
          y: bandRowHeight - 6,
        }
  const historical = at(props.historical, 400)
  const median = at(props.median, 600)
  if (
    historical &&
    median &&
    median.start < historical.end + 8 &&
    historical.start < median.end + 8
  ) {
    median.y += bandRowHeight
  }
  return { historical, median }
})
const bandHeight = computed(() =>
  refs.value.median?.y > bandRowHeight ? 2 * bandRowHeight : bandRowHeight
)

// Dots that would overlap move to alternating lanes above and below the bar.
const LANES = [0, -8, 8, -16, 16]
const dots = computed(() => {
  const placed = []
  for (const value of [...props.values].sort((a, b) => a - b)) {
    const px = xScale.value(value)
    const lane =
      LANES.find(
        dy => !placed.some(d => d.dy === dy && Math.abs(d.x - px) < 9)
      ) ?? 0
    placed.push({ x: px, dy: lane })
  }
  return placed
})

const plotTop = computed(() => bandHeight.value + 4)
const rowY = computed(() => plotTop.value + 22)
const rowBottom = computed(() => rowY.value + 22)
// The range's end labels sit between the row and the axis.
const axisY = computed(() => rowBottom.value + TEXT_LINE + 4)
// Tick labels, the axis label, then the key.
const keyTop = computed(() => axisY.value + TEXT_SIZE - 2 + 2 * TEXT_LINE + 8)
const height = computed(() => keyTop.value + key.value.y + 8)

// The range's ends are labeled under the bar, or once as "low–high" when
// the two labels wouldn't fit apart.
const rangeText = computed(() => {
  if (!range.value) return []
  const { min, max } = props.rangeLabels
  const lo = place(xScale.value(range.value.min), min, 400)
  const hi = place(xScale.value(range.value.max), max, 400)
  if (min === max) return [{ text: min, x: lo.x, anchor: lo.anchor }]
  if (hi.start < lo.end + 8) {
    const both = `${min}–${max}`
    const mid = place(
      (xScale.value(range.value.min) + xScale.value(range.value.max)) / 2,
      both,
      400
    )
    return [{ text: both, x: mid.x, anchor: mid.anchor }]
  }
  return [
    { text: min, x: lo.x, anchor: lo.anchor },
    { text: max, x: hi.x, anchor: hi.anchor },
  ]
})

// The key's second item wraps to its own line when the row is too narrow.
const key = computed(() => {
  const x = 14 + textWidth('One dot per climate model') + 20
  const fits = x + 24 + textWidth('Lowest to highest model') <= width.value - 24
  return fits ? { x, y: 0 } : { x: 0, y: TEXT_LINE }
})

const ariaLabel = computed(() => {
  const parts = [props.title, props.median.label, props.historical.label]
  if (range.value) {
    parts.push(
      `${props.values.length} models range from ${props.rangeLabels.min} to ${props.rangeLabels.max}`
    )
  }
  return parts.join('. ') + '.'
})
</script>
