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
        :x="0"
        :y="yLabelTop + i * TEXT_LINE"
        dominant-baseline="hanging"
        :fill="palette.ink"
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
          :fill="palette.ink"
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
          :stroke="s.highlighted ? palette.paper : undefined"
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
        :stroke="palette.paper"
        stroke-width="3"
        paint-order="stroke"
      >
        {{ directLabel.text }}
      </text>

      <text
        v-for="tick in labeledTicks"
        :key="`x-${tick}`"
        :x="xScale(tick)"
        :y="plotBottom + TEXT_SIZE + 2"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ tickText(tick) }}
      </text>
      <text
        :x="(m.left + plotRight) / 2"
        :y="plotBottom + TEXT_SIZE + 2 + TEXT_LINE"
        text-anchor="middle"
        :fill="palette.ink"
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
  // Shared x domain [min, max], so charts shown side by side line up;
  // otherwise the curves' own extent.
  domain: Array,
  accent: { type: String, default: palette.cool },
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)
const narrow = computed(() => width.value < 480)

const plotHeight = 200
const yTicks = [0, 25, 50, 75, 100]
const legendSample = 18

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

// Legend items, left to right from the chart's left edge, starting a new
// row when one would run past the right edge.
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
  let left = 0
  let row = 0
  return items.map(item => {
    const w = legendSample + 5 + textWidth(item.text)
    if (left > 0 && left + w > width.value) {
      left = 0
      row++
    }
    const placed = { ...item, x: left, y: TEXT_LINE / 2 + row * TEXT_LINE, row }
    left += w + 20
    return placed
  })
})
const legendRows = computed(
  () => Math.max(0, ...legend.value.map(item => item.row)) + 1
)

// The y axis label, wrapped to the chart's width.
const yLabelLines = computed(() => {
  const lines = []
  let current = ''
  for (const word of 'Share of years in the period at or above this value'.split(
    ' '
  )) {
    const next = current ? `${current} ${word}` : word
    if (current && textWidth(next) > width.value) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  return [...lines, current]
})
const yLabelTop = computed(() => legendRows.value * TEXT_LINE + 8)

const m = computed(() => ({
  // Room for half of the top tick label above the plot.
  top: yLabelTop.value + yLabelLines.value.length * TEXT_LINE + TEXT_SIZE / 2,
  left: maxTextWidth(yTicks.map(tick => `${tick}%`)) + 8,
}))
const plotRight = computed(() => width.value - 1)
const plotBottom = computed(() => m.value.top + plotHeight)
// Tick labels, then the axis label.
const height = computed(() => plotBottom.value + TEXT_SIZE + 2 + TEXT_LINE + 8)

const x = computed(() => {
  const values =
    props.domain ?? props.series.flatMap(s => s.values.map(v => v.value))
  return niceTicks(
    Math.min(...values),
    Math.max(...values),
    narrow.value ? 3 : 5
  )
})
const tickText = tick => formatNumber(tick, tickDigits(x.value.ticks))
// The end tick labels are centered on their ticks, so the scale is inset by
// half a label at each end; on the left that also keeps the first one clear
// of the y tick labels.
const tickWidth = computed(() => maxTextWidth(x.value.ticks.map(tickText)))
const xScale = computed(() => {
  const pad = Math.max(6, tickWidth.value / 2)
  return scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([m.value.left + pad, plotRight.value - pad])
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
  const fits = px + 8 + textWidth(text, 600) <= plotRight.value
  return fits
    ? { text, x: px + 8, y: py, anchor: 'start' }
    : { text, x: px, y: py - TEXT_LINE / 2 - 4, anchor: 'end' }
})
</script>
