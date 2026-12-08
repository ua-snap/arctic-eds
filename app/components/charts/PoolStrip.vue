<template>
  <!--
    One strip per row on a shared value axis: every value is a dot, and dots
    that would overlap stack upward. The largest values used for the result
    are drawn bigger, in the accent color with a dark ring, so they stand
    out without relying on color. A vertical tick marks each row's mean,
    with its value written above it.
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
        :y1="0"
        :y2="axisY - 4"
        :stroke="palette.grid"
      />

      <g
        v-for="row in layout.rows"
        :key="row.key"
        :data-strip="row.key"
        :transform="`translate(0, ${row.offset})`"
      >
        <text
          v-for="(line, i) in row.label"
          :key="line"
          :x="labelWidth - 12"
          :y="row.base - 4 - (row.label.length - 1 - i) * 14"
          text-anchor="end"
          :fill="i === 0 ? palette.ink : palette.muted"
        >
          {{ line }}
        </text>
        <line
          :x1="plotLeft"
          :x2="plotRight"
          :y1="row.base"
          :y2="row.base"
          :stroke="palette.axis"
        />
        <circle
          v-for="(dot, i) in row.rest"
          :key="`r${i}`"
          :cx="dot.x"
          :cy="dot.y"
          :r="layout.radius"
          :fill="palette.historical"
          fill-opacity="0.45"
        />
        <circle
          v-for="(dot, i) in row.marked"
          :key="`t${i}`"
          class="is-top"
          :cx="dot.x"
          :cy="dot.y"
          :r="layout.radius + 1.5"
          :fill="accent"
          :stroke="palette.ink"
          stroke-width="1.25"
        />
        <line
          :x1="row.meanX"
          :x2="row.meanX"
          :y1="meanLabelHeight - 2"
          :y2="row.base + 4"
          :stroke="palette.ink"
          stroke-width="2"
        />
        <text
          :x="row.meanX"
          :y="meanLabelHeight - 6"
          :text-anchor="row.meanAnchor"
          :fill="palette.ink"
          font-weight="600"
        >
          {{ row.meanLabel }}
        </text>
      </g>

      <text
        v-for="tick in x.ticks"
        :key="`label-${tick}`"
        :x="xScale(tick)"
        :y="axisY + 10"
        text-anchor="middle"
        :fill="palette.muted"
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
import { formatNumber, niceTicks, palette, tickDigits } from '~/utils/chart'

const props = defineProps({
  // Accessible name for the chart.
  title: String,
  // [{ key, label: [line, ...], values: [{ value, top }], mean, meanLabel }]
  // `top` marks the values the mean was taken from.
  rows: Array,
  // Fill for the marked values.
  accent: { type: String, default: palette.cool },
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

const labelWidth = computed(() => (width.value < 480 ? 88 : 120))
const plotLeft = computed(() => labelWidth.value)
const plotRight = computed(() => width.value - 12)
// Room above each strip for the mean's value.
const meanLabelHeight = 18
// Stacks taller than this shrink the dots instead of growing the row.
const maxLevels = 14
const gap = 0.75

const x = computed(() => {
  const values = props.rows.flatMap(row => row.values.map(v => v.value))
  return niceTicks(
    Math.min(...values),
    Math.max(...values),
    width.value < 480 ? 3 : 5
  )
})
const xScale = computed(() =>
  scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([plotLeft.value + 6, plotRight.value - 6])
)

// Places dots left to right; each goes on the lowest level where it clears
// the previous dot on that level. Returns the level of each value.
function stack(xs, radius) {
  const lastX = []
  return xs.map(px => {
    let level = lastX.findIndex(prev => px - prev >= 2 * radius + gap)
    if (level === -1) {
      level = lastX.length
      lastX.push(px)
    } else {
      lastX[level] = px
    }
    return level
  })
}

const layout = computed(() => {
  const scale = xScale.value
  const sorted = props.rows.map(row =>
    [...row.values]
      .map(v => ({ ...v, px: scale(v.value) }))
      .sort((a, b) => a.px - b.px)
  )

  // The largest radius whose tallest stack fits.
  let radius = 3.5
  let levels
  for (; radius > 1; radius -= 0.5) {
    levels = sorted.map(dots =>
      stack(
        dots.map(d => d.px),
        radius
      )
    )
    if (Math.max(...levels.flat()) < maxLevels) break
  }

  const step = 2 * radius + gap
  let offset = 0
  const rows = props.rows.map((row, i) => {
    const height = Math.max(...levels[i], 1) + 1
    const base = meanLabelHeight + height * step + 4
    const dots = sorted[i].map((d, j) => ({
      x: d.px,
      y: base - radius - 2 - levels[i][j] * step,
      top: d.top,
    }))
    const meanX = scale(row.mean)
    // Keep the mean's label inside the plot near either edge.
    const meanAnchor =
      meanX > plotRight.value - 40
        ? 'end'
        : meanX < plotLeft.value + 40
        ? 'start'
        : 'middle'
    const placed = {
      key: row.key,
      label: row.label,
      offset,
      base,
      rest: dots.filter(d => !d.top),
      marked: dots.filter(d => d.top),
      meanX,
      meanAnchor,
      meanLabel: row.meanLabel,
    }
    offset += base + 14
    return placed
  })
  return { radius, rows, height: offset }
})

const axisY = computed(() => layout.value.height)
const height = computed(() => axisY.value + 18)
</script>
