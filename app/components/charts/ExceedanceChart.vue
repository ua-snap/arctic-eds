<template>
  <!--
    One empirical exceedance curve per series: for each annual value, the
    share of years in the period at or above it, drawn as a step line. Model
    curves are thin and grey, the Daymet historical curve is dark and dashed,
    and the highlighted model is drawn on top in the accent color with a
    direct label. Each series' most extreme years are marked with dots.
  -->
  <div ref="box">
    <svg
      ref="svgEl"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      role="img"
      :aria-label="ariaLabel"
      class="chart"
    >
      <g v-for="item in legend" :key="item.text">
        <line
          :x1="item.x"
          :x2="item.x + legendSample"
          :y1="item.y"
          :y2="item.y"
          :stroke="item.stroke"
          :stroke-width="item.strokeWidth"
          :stroke-dasharray="item.dash"
          :stroke-opacity="item.opacity"
        />
        <text
          :x="item.x + legendSample + 5"
          :y="item.y"
          dominant-baseline="middle"
          :fill="palette.ink"
        >
          {{ item.text }}
        </text>
      </g>

      <text
        v-for="(line, i) in yLabelLines"
        :key="line"
        :x="4"
        :y="yLabelTop + i * 14"
        dominant-baseline="hanging"
        :fill="palette.muted"
      >
        {{ line }}
      </text>

      <g v-for="tick in yTicks" :key="tick">
        <line
          :x1="m.left"
          :x2="plotRight"
          :y1="yScale(tick)"
          :y2="yScale(tick)"
          :stroke="palette.grid"
        />
        <text
          :x="m.left - 8"
          :y="yScale(tick)"
          text-anchor="end"
          dominant-baseline="middle"
          :fill="palette.muted"
        >
          {{ tick }}%
        </text>
      </g>

      <g v-for="s in curves" :key="s.key">
        <path
          :data-series="s.key"
          :class="{ 'is-highlighted': s.highlighted }"
          :d="s.path"
          fill="none"
          :stroke="s.style.stroke"
          :stroke-width="s.style.width"
          :stroke-opacity="s.style.opacity"
          :stroke-dasharray="s.style.dash"
        />
        <circle
          v-for="(p, i) in s.marks"
          :key="i"
          class="top-mark"
          :cx="p.x"
          :cy="p.y"
          :r="s.style.markRadius"
          :fill="s.style.markFill"
          :fill-opacity="s.style.markOpacity"
          :stroke="s.highlighted ? '#fff' : undefined"
          :stroke-width="s.highlighted ? 1.5 : undefined"
        />
      </g>

      <text
        v-if="directLabel"
        :x="directLabel.x"
        :y="directLabel.y"
        :text-anchor="directLabel.anchor"
        dominant-baseline="middle"
        :fill="palette.ink"
        font-weight="600"
        stroke="#fff"
        stroke-width="3"
        paint-order="stroke"
      >
        {{ directLabel.text }}
      </text>

      <text
        v-for="tick in x.ticks"
        :key="`x-${tick}`"
        :x="xScale(tick)"
        :y="plotBottom + 16"
        text-anchor="middle"
        :fill="palette.muted"
      >
        {{ formatNumber(tick, tickDigits(x.ticks)) }}
      </text>
      <text
        :x="(m.left + plotRight) / 2"
        :y="height - 4"
        text-anchor="middle"
        :fill="palette.muted"
      >
        {{ axisLabel }}
      </text>
    </svg>
    <ChartDownload :svg="svgEl" :title="title" :subtitle="subtitle" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import ChartDownload from '~/components/charts/ChartDownload'
import { scaleLinear } from 'd3-scale'
import { curveStepBefore, line } from 'd3-shape'
import { formatNumber, niceTicks, palette, tickDigits } from '~/utils/chart'

const props = defineProps({
  // Accessible name for the chart and title of its downloads.
  title: String,
  // Context written under the title in downloads.
  subtitle: String,
  // X axis label, e.g. "Annual freezing index (°F·days)".
  axisLabel: String,
  // [{ key, label, kind: 'model' | 'historical', values: [{ year, value, top }] }]
  // `top` marks the series' most extreme years.
  series: Array,
  // Key of the model to emphasize, or '' for none.
  highlight: { type: String, default: '' },
  accent: { type: String, default: palette.cool },
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)
const narrow = computed(() => width.value < 480)

const plotHeight = 200
const yTicks = [0, 25, 50, 75, 100]
const legendSample = 18
// Rough width of a 12px character, for laying out the legend.
const charWidth = 6.6

const highlighted = computed(() =>
  props.series.find(s => s.kind === 'model' && s.key === props.highlight)
)

const historical = computed(() =>
  props.series.find(s => s.kind === 'historical')
)

const ariaLabel = computed(() => {
  const models = props.series.filter(s => s.kind === 'model').length
  const record = historical.value
    ? ` and the ${historical.value.label} historical record`
    : ''
  const text = `${props.title}. Curves for ${models} models${record}.`
  return highlighted.value
    ? `${text} Highlighted: ${highlighted.value.label}.`
    : text
})

// Legend items, right-aligned in one row; under 480 px the highlighted
// model moves to a second row.
const legend = computed(() => {
  const items = []
  if (historical.value) {
    items.push({
      text: historical.value.label,
      stroke: palette.ink,
      strokeWidth: 2,
      dash: '5 3',
    })
  }
  items.push({
    text: 'Climate models',
    stroke: palette.historical,
    strokeWidth: 1.25,
    opacity: 0.45,
  })
  if (highlighted.value) {
    items.push({
      text: highlighted.value.label,
      stroke: props.accent,
      strokeWidth: 2.5,
    })
  }
  const rows = narrow.value ? [items.slice(0, 2), items.slice(2)] : [items]
  return rows.flatMap((row, r) => {
    let right = width.value - 12
    return row
      .reverse()
      .map(item => {
        const w = legendSample + 5 + item.text.length * charWidth
        const placed = { ...item, x: right - w, y: 8 + r * 18 }
        right -= w + 16
        return placed
      })
      .reverse()
  })
})
const legendRows = computed(() => (narrow.value && highlighted.value ? 2 : 1))

const yLabelLines = computed(() =>
  narrow.value
    ? ['Share of years in the period', 'at or above this value']
    : ['Share of years in the period at or above this value']
)
const yLabelTop = computed(() => legendRows.value * 18 + 6)

const m = computed(() => ({
  top: yLabelTop.value + yLabelLines.value.length * 14 + 12,
  left: 44,
}))
const plotRight = computed(() => width.value - 12)
const plotBottom = computed(() => m.value.top + plotHeight)
const height = computed(() => plotBottom.value + 40)

const x = computed(() => {
  const values = props.series.flatMap(s => s.values.map(v => v.value))
  return niceTicks(
    Math.min(...values),
    Math.max(...values),
    narrow.value ? 3 : 5
  )
})
const xScale = computed(() =>
  scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([m.value.left + 6, plotRight.value - 6])
)
const yScale = computed(() =>
  scaleLinear().domain([0, 100]).range([plotBottom.value, m.value.top])
)

// Each value's share of years at or above it, sorted by value ascending.
// Tied values all take the largest share.
function exceedance(values) {
  const sorted = [...values].sort((a, b) => b.value - a.value)
  const n = sorted.length
  return sorted
    .map((v, i) => {
      let j = i
      while (j + 1 < n && sorted[j + 1].value === v.value) j++
      return { ...v, share: ((j + 1) / n) * 100 }
    })
    .reverse()
}

// The share at or above x only drops just past each value, so the curve
// steps vertically at the left point and runs level into the right one.
const stepLine = computed(() =>
  line()
    .x(p => xScale.value(p.value))
    .y(p => yScale.value(p.share))
    .curve(curveStepBefore)
    .digits(1)
)

function style(s, isHighlighted) {
  if (isHighlighted) {
    return {
      stroke: props.accent,
      width: 2.5,
      markRadius: 3.5,
      markFill: props.accent,
    }
  }
  if (s.kind === 'historical') {
    return {
      stroke: palette.ink,
      width: 2,
      dash: '5 3',
      markRadius: 3,
      markFill: palette.ink,
    }
  }
  return {
    stroke: palette.historical,
    width: 1.25,
    opacity: 0.45,
    markRadius: 2.5,
    markFill: palette.historical,
    markOpacity: 0.7,
  }
}

// Models first, then the historical record, then the highlighted model on
// top.
const curves = computed(() => {
  const order = s =>
    s === highlighted.value ? 2 : s.kind === 'historical' ? 1 : 0
  return [...props.series]
    .sort((a, b) => order(a) - order(b))
    .map(s => {
      const points = exceedance(s.values)
      const isHighlighted = s === highlighted.value
      return {
        key: s.key,
        highlighted: isHighlighted,
        points,
        path: stepLine.value(points) ?? '',
        style: style(s, isHighlighted),
        marks: points
          .filter(p => p.top)
          .map(p => ({ x: xScale.value(p.value), y: yScale.value(p.share) })),
      }
    })
})

// The highlighted model's name beside its most extreme point (the highest
// value); kept inside the plot near the right edge by moving above it.
const directLabel = computed(() => {
  const curve = curves.value.find(c => c.highlighted)
  if (!curve?.points.length) return null
  const end = curve.points[curve.points.length - 1]
  const px = xScale.value(end.value)
  const py = yScale.value(end.share)
  const text = highlighted.value.label
  const fits = px + 8 + text.length * charWidth <= plotRight.value
  return fits
    ? { text, x: px + 8, y: py, anchor: 'start' }
    : { text, x: px, y: py - 14, anchor: 'end' }
})
</script>
