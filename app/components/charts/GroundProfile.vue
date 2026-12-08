<template>
  <!--
    Mean annual ground temperature by depth, one line per era, with the
    below-freezing side shaded.
  -->
  <div ref="box">
    <ul class="chart-legend">
      <li v-for="s in series" :key="s.label">
        <span class="swatch" :style="{ background: s.color }"></span>
        {{ s.label }}
      </li>
      <li v-if="!frozenFits">
        <span
          class="swatch is-area"
          :style="{ background: palette.frozen }"
        ></span>
        Below freezing
      </li>
    </ul>
    <svg
      ref="svgEl"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      role="img"
      :aria-label="title"
      class="chart"
    >
      <rect
        :x="m.left"
        :y="m.top"
        :width="Math.max(0, xScale(freezing) - m.left)"
        :height="plotBottom - m.top"
        :fill="palette.frozen"
      />
      <text
        v-if="frozenFits"
        :x="m.left + 8"
        :y="plotBottom - 10"
        :fill="palette.cool"
        font-weight="600"
      >
        Frozen
      </text>

      <g v-for="tick in x.ticks" :key="tick">
        <line
          :x1="xScale(tick)"
          :x2="xScale(tick)"
          :y1="m.top"
          :y2="plotBottom"
          :stroke="palette.grid"
        />
        <text
          :x="xScale(tick)"
          :y="m.top - 20"
          text-anchor="middle"
          :fill="palette.ink"
        >
          {{ formatNumber(tick, tickDigits(x.ticks)) }}{{ unit }}
        </text>
      </g>
      <g v-for="d in depths" :key="d.key">
        <line
          v-if="d.label"
          :x1="m.left"
          :x2="right"
          :y1="yScale(d.depth)"
          :y2="yScale(d.depth)"
          :stroke="palette.grid"
        />
        <text
          v-if="d.label"
          :x="m.left - 10"
          :y="yScale(d.depth)"
          text-anchor="end"
          dominant-baseline="middle"
          :fill="palette.ink"
        >
          {{ d.label }}
        </text>
      </g>
      <rect
        :x="m.left"
        :y="m.top"
        :width="right - m.left"
        :height="plotBottom - m.top"
        fill="none"
        :stroke="palette.axis"
      />

      <line
        :x1="xScale(freezing)"
        :x2="xScale(freezing)"
        :y1="m.top"
        :y2="plotBottom"
        :stroke="palette.ink"
        stroke-dasharray="3 3"
      />

      <g v-for="s in series" :key="s.label">
        <path
          :d="linePath(points(s.values))"
          fill="none"
          :stroke="s.color"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <circle
          v-for="(point, i) in points(s.values)"
          :key="depths[i].key"
          :cx="point[0]"
          :cy="point[1]"
          r="3.5"
          :fill="s.color"
          stroke="#fff"
          stroke-width="1.5"
        />
      </g>
    </svg>
    <ChartDownload :svg="svgEl" :title="title" :legend="exportLegend" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ChartDownload from '~/components/charts/ChartDownload'
import { scaleLinear } from 'd3-scale'
import {
  formatNumber,
  linePath,
  maxTextWidth,
  niceTicks,
  palette,
  textWidth,
  tickDigits,
} from '~/utils/chart'

const props = defineProps({
  title: String,
  // [{ key, depth (m), label }]; rows without a label get no gridline.
  depths: Array,
  // [{ label, color, values }], one value per depth.
  series: Array,
  // The freezing point in the current units.
  freezing: Number,
  // e.g. "°F"
  unit: String,
  height: { type: Number, default: 380 },
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

// Temperature ticks sit above the plot; depth labels set the left margin.
const m = computed(() => ({
  top: 52,
  right: 16,
  bottom: 8,
  left: 12 + maxTextWidth(props.depths.map(d => d.label)),
}))
const right = computed(() => width.value - m.value.right)
const plotBottom = computed(() => props.height - m.value.bottom)

const x = computed(() => {
  const values = props.series.flatMap(s => s.values).filter(Number.isFinite)
  const lo = Math.min(...values, props.freezing)
  const hi = Math.max(...values, props.freezing)
  // Leave a little room so the points don't sit on the frame.
  const pad = (hi - lo) * 0.08
  return niceTicks(lo - pad, hi + pad, width.value < 480 ? 3 : 4)
})
const maxDepth = computed(() => Math.max(...props.depths.map(d => d.depth)))

const xScale = computed(() =>
  scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([m.value.left, right.value])
)
const yScale = computed(() =>
  scaleLinear()
    .domain([0, maxDepth.value])
    .range([m.value.top, plotBottom.value])
)

// Label the frozen band in place only when the word fits inside it;
// otherwise it moves to the legend rather than running over the lines.
const frozenFits = computed(
  () =>
    xScale.value(props.freezing) - m.value.left >= textWidth('Frozen', 600) + 16
)

const exportLegend = computed(() => [
  ...props.series.map(s => ({ label: s.label, color: s.color })),
  ...(frozenFits.value
    ? []
    : [
        {
          label: 'Below freezing',
          color: palette.frozen,
          outline: palette.axis,
        },
      ]),
])

function points(values) {
  return values.map((v, i) => [
    Number.isFinite(v) ? xScale.value(v) : null,
    yScale.value(props.depths[i].depth),
  ])
}
</script>
