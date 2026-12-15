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
      <text
        :x="markerTitle.flip ? xScale(marker) - 6 : xScale(marker) + 6"
        :y="m.top + 18"
        :text-anchor="markerTitle.flip ? 'end' : 'start'"
        :fill="palette.ink"
      >
        {{ markerTitle.text }}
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

      <!-- Each curve's value at the marker, just right of the line (left of
           it when the labels would run off the chart), in the curve's color
           on a paper box so it reads over the curves and shading. The colors
           all reach 4.5:1 on paper. -->
      <g v-for="label in markerLabels" :key="`marker-${label.key}`">
        <rect
          :x="
            markerLabelsFlip
              ? xScale(marker) - 14 - label.width
              : xScale(marker) + 4
          "
          :y="label.y - (TEXT_LINE - 4) / 2"
          :width="label.width + 10"
          :height="TEXT_LINE - 4"
          :fill="palette.paper"
        />
        <text
          :x="markerLabelsFlip ? xScale(marker) - 9 : xScale(marker) + 9"
          :y="label.y"
          :text-anchor="markerLabelsFlip ? 'end' : 'start'"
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
        v-for="(line, i) in axisTitle.lines"
        :key="line"
        :x="axisTitle.x"
        :y="fullHeight - 6 - (axisTitle.lines.length - 1 - i) * TEXT_LINE"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ line }}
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

// Wide: room for the curves' names. Narrow: room for half the last period
// number, which is centered on the axis end.
const marginRight = computed(() =>
  narrow.value
    ? Math.max(16, textWidth(props.periods[props.periods.length - 1]) / 2 + 2)
    : 14 + maxTextWidth(endTexts.value, 600)
)

const m = computed(() => ({
  top: 12 + keyHeight.value,
  right: marginRight.value,
  bottom: 60 + (axisTitle.value.lines.length - 1) * TEXT_LINE,
  left: 10 + maxTextWidth(tickLabels.value),
}))
const right = computed(() => width.value - m.value.right)

// The axis title, centered under the plot but kept inside the chart; on one
// line where it fits the chart's width, otherwise on two.
const AXIS_TITLE = ['Return period, years', '(log scale)']
const axisTitle = computed(() => {
  const full = AXIS_TITLE.join(' ')
  const lines = textWidth(full) + 8 <= width.value ? [full] : AXIS_TITLE
  const half = maxTextWidth(lines) / 2
  // The plot's left edge from its tick labels; it doesn't depend on the
  // bottom margin, which depends on this.
  const plotLeft = 10 + maxTextWidth(tickLabels.value)
  const plotRight = width.value - marginRight.value
  const x = Math.min(
    Math.max((plotLeft + plotRight) / 2, half + 2),
    width.value - half - 2
  )
  return { lines, x }
})

// The marker's own label, right of the line, or left of it when it would
// run off the chart. Wide charts add its annual exceedance probability.
const markerTitle = computed(() => {
  const text = narrow.value
    ? `${props.marker}-yr`
    : `${props.marker}-yr (${formatNumber(100 / props.marker)}% AEP)`
  const flip = xScale.value(props.marker) + 6 + textWidth(text) > width.value
  return { text, flip }
})

// Period labels. The first, the last and the marker are always kept, so the
// axis shows its range and the dashed line its number; the others are added
// left to right where they clear every kept label by 8px.
const periodLabels = computed(() => {
  const edges = period => {
    const half = textWidth(period) / 2
    const x = xScale.value(period)
    return [x - half, x + half]
  }
  const { periods, marker } = props
  const kept = [periods[0], periods[periods.length - 1]]
  if (periods.includes(marker) && !kept.includes(marker)) kept.push(marker)
  const clear = period => {
    const [left, right] = edges(period)
    return kept.every(k => {
      const [kLeft, kRight] = edges(k)
      return left >= kRight + 8 || right + 8 <= kLeft
    })
  }
  for (const period of periods) {
    if (!kept.includes(period) && clear(period)) kept.push(period)
  }
  return periods.filter(p => kept.includes(p))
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

// All the values go left of the line together when the widest would run
// off the chart on the right.
const markerLabelsFlip = computed(
  () =>
    xScale.value(props.marker) +
      14 +
      Math.max(0, ...markerLabels.value.map(l => l.width)) >
    width.value
)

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
