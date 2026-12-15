<template>
  <div ref="box">
    <!--
      Depth below the ground surface, increasing down the page, with one
      column per scenario: a bar from the shallowest to the deepest model, a
      dot per model (spread sideways where they would overlap) and a solid
      mark at the ensemble median. The scenario and its median are written
      above each column and the range's ends beside the bar. A dashed line at
      the historical baseline runs across both columns.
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
      <g v-for="col in laidOut" :key="`head-${col.label}`" :fill="palette.ink">
        <text
          v-for="(line, i) in col.head"
          :key="i"
          :x="col.x"
          :y="(i + 1) * TEXT_LINE - 6"
          text-anchor="middle"
          :font-weight="line.bold ? 600 : 400"
        >
          {{ line.text }}
        </text>
      </g>

      <g v-for="tick in y.ticks" :key="tick">
        <line
          :x1="plotLeft"
          :x2="plotRight"
          :y1="yScale(tick)"
          :y2="yScale(tick)"
          :stroke="tick === 0 ? palette.ink : palette.grid"
          :stroke-width="tick === 0 ? 2 : 1"
        />
        <text
          class="tick-label"
          :x="plotLeft - 8"
          :y="yScale(tick) + 6"
          text-anchor="end"
          :fill="palette.ink"
        >
          {{ tickText(tick) }}
        </text>
      </g>

      <g v-if="historicalY !== null" class="reference-historical">
        <line
          :x1="plotLeft"
          :x2="plotRight"
          :y1="historicalY"
          :y2="historicalY"
          :stroke="palette.muted"
          stroke-width="1.5"
          stroke-dasharray="4 3"
        />
        <template v-if="historicalInPlot">
          <rect
            :x="historicalInPlot.start - 3"
            :y="historicalY - TEXT_SIZE - 2"
            :width="historicalInPlot.width + 6"
            :height="TEXT_LINE - 6"
            :fill="palette.paper"
          />
          <text
            :x="historicalInPlot.x"
            :y="historicalY - 7"
            text-anchor="middle"
            :fill="palette.ink"
          >
            {{ historical.label }}
          </text>
        </template>
      </g>

      <g
        v-for="col in laidOut"
        :key="col.label"
        class="scenario-row"
        :data-scenario="col.label"
      >
        <rect
          v-if="col.range"
          class="model-range"
          :x="col.x - 1.5"
          :y="yScale(col.range.min)"
          width="3"
          :height="Math.max(0, yScale(col.range.max) - yScale(col.range.min))"
          :fill="accent"
        />
        <line
          v-if="col.median.value != null"
          class="reference-median"
          :x1="col.x - col.left - 4"
          :x2="col.x + col.right + 4"
          :y1="yScale(col.median.value)"
          :y2="yScale(col.median.value)"
          :stroke="palette.ink"
          stroke-width="2.5"
        />
        <circle
          v-for="(dot, i) in col.dots"
          :key="i"
          class="model-point"
          :cx="col.x + dot.dx"
          :cy="dot.y"
          r="4.5"
          :fill="accent"
          :stroke="palette.paper"
          stroke-width="1.5"
        />
        <g v-if="col.range" class="range-labels" :fill="palette.ink">
          <text
            v-for="label in col.ends"
            :key="label.text + label.y"
            :x="label.x"
            :text-anchor="col.anchor"
            :y="label.y"
            :stroke="palette.paper"
            stroke-width="4"
            paint-order="stroke"
          >
            {{ label.text }}
          </text>
        </g>
      </g>

      <text
        :x="(plotLeft + plotRight) / 2"
        :y="axisLabelY"
        text-anchor="middle"
        :fill="palette.ink"
      >
        {{ axisLabel }}
      </text>

      <g class="range-key" :transform="`translate(0, ${keyTop})`">
        <g
          v-for="item in key.items"
          :key="item.text"
          :transform="`translate(${item.x}, ${item.y})`"
        >
          <circle
            v-if="item.kind === 'dot'"
            cx="5"
            cy="-7"
            r="4.5"
            :fill="accent"
            :stroke="palette.paper"
            stroke-width="1.5"
          />
          <rect
            v-else-if="item.kind === 'bar'"
            x="3.5"
            y="-17"
            width="3"
            height="20"
            :fill="accent"
          />
          <line
            v-else-if="item.kind === 'median'"
            x1="0"
            x2="14"
            y1="-7"
            y2="-7"
            :stroke="palette.ink"
            stroke-width="2.5"
          />
          <line
            v-else
            x1="0"
            x2="18"
            y1="-7"
            y2="-7"
            :stroke="palette.muted"
            stroke-width="1.5"
            stroke-dasharray="4 3"
          />
          <text :x="item.sample + 6" :fill="palette.ink">{{ item.text }}</text>
        </g>
      </g>
    </svg>

    <ChartDownload :svg="svgEl" :title="title" />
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
  // Written under the plot, e.g. "Design frost depth (ft)".
  axisLabel: String,
  // Unit appended to the depth tick labels, e.g. "ft".
  unit: String,
  // One per scenario, as for EnsembleRangePlot: { label, note, values
  // (display units), median: { value, text }, rangeLabels: { min, max } or
  // null }.
  rows: Array,
  // { value, label } for the historical baseline; a null value leaves it out.
  historical: Object,
  // The deepest value the axis has to reach, so it holds still across
  // inputs. The axis always starts at the ground surface.
  maxDepth: Number,
  accent: String,
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const measure = (text, weight) => (mounted.value ? textWidth(text, weight) : 0)

const y = computed(() => {
  let deepest = props.maxDepth
  if (deepest == null) {
    const all = [
      ...props.rows.flatMap(row => [...row.values, row.median.value]),
      props.historical.value,
    ].filter(v => v != null)
    deepest = all.length ? Math.max(...all) : 1
  }
  return niceTicks(0, Math.max(deepest, 0), width.value < 480 ? 4 : 6)
})
const tickText = tick =>
  `${formatNumber(tick, tickDigits(y.value.ticks))} ${props.unit}`

// Each column's heading: the scenario in bold, then its note and median,
// wrapped at word breaks to the column's width.
function wrap(text, maxWidth, weight) {
  const lines = []
  for (const word of text.split(' ')) {
    const last = lines.at(-1)
    if (last && measure(`${last} ${word}`, weight) <= maxWidth) {
      lines[lines.length - 1] = `${last} ${word}`
    } else {
      lines.push(word)
    }
  }
  return lines
}
const share = computed(
  () => (plotRight.value - plotLeft.value) / props.rows.length
)
const heads = computed(() =>
  props.rows.map(row => {
    const max = share.value - 12
    const sub = [row.note]
    if (row.median.value != null) sub.push(`median ${row.median.text}`)
    const subText = sub.filter(Boolean).join(', ')
    const subLines = measure(subText) <= max ? [subText] : sub.filter(Boolean)
    return [
      ...wrap(row.label, max, 600).map(text => ({ text, bold: true })),
      ...subLines.flatMap(text => wrap(text, max)).map(text => ({ text })),
    ]
  })
)
const plotTop = computed(
  () => Math.max(2, ...heads.value.map(h => h.length)) * TEXT_LINE + 16
)
const plotHeight = computed(() => (width.value < 480 ? 260 : 320))
const plotBottom = computed(() => plotTop.value + plotHeight.value)
const plotLeft = computed(() =>
  mounted.value ? maxTextWidth(y.value.ticks.map(tickText)) + 12 : 48
)
const plotRight = computed(() => width.value)

const yScale = computed(() =>
  scaleLinear()
    .domain([0, y.value.max])
    .range([plotTop.value, plotBottom.value])
)

// Dots that would overlap stack into lanes left and right of the bar,
// nearest lane first. A dot is 9px across with a 1.5px ring.
const DOT = 10.5
const LANE = 9
function spread(values) {
  const placed = []
  for (const value of [...values].sort((a, b) => a - b)) {
    const py = yScale.value(value)
    for (let i = 0; ; i++) {
      const dx = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * LANE
      if (!placed.some(d => Math.hypot(d.dx - dx, d.y - py) < DOT)) {
        placed.push({ dx, y: py })
        break
      }
    }
  }
  return placed
}

// Each column sits at the middle of its share of the plot. The range's
// ends are labeled right of the dots at their depths, pushed apart when the
// bar is too short for both. When any column's labels won't fit there, every
// column has them above and below its dots instead.
const columns = computed(() =>
  props.rows.map((row, i) => {
    const x = plotLeft.value + share.value * (i + 0.5)
    const dots = spread(row.values)
    const range = row.values.length
      ? { min: Math.min(...row.values), max: Math.max(...row.values) }
      : null
    return {
      ...row,
      x,
      dots,
      left: Math.max(14, ...dots.map(d => 6 - d.dx)),
      right: Math.max(14, ...dots.map(d => 6 + d.dx)),
      range,
      head: heads.value[i],
      labels:
        range && row.rangeLabels
          ? [...new Set([row.rangeLabels.min, row.rangeLabels.max])]
          : [],
    }
  })
)
const labelsBeside = computed(() =>
  columns.value.every(
    col => col.x + col.right + 10 + maxTextWidth(col.labels) <= plotRight.value
  )
)
const laidOut = computed(() =>
  columns.value.map(col => {
    if (!col.labels.length) return { ...col, ends: [] }
    const shallow = yScale.value(col.range.min)
    const deep = yScale.value(col.range.max)
    if (!labelsBeside.value) {
      const [min, max = min] = col.labels
      const ends = [{ text: min, x: col.x, y: shallow - 10 }]
      if (max !== min) {
        ends.push({ text: max, x: col.x, y: deep + TEXT_SIZE + 2 })
      }
      return { ...col, ends, anchor: 'middle' }
    }
    const x = col.x + col.right + 10
    const [min, max] = col.labels
    const ends =
      max === undefined
        ? [{ text: min, x, y: shallow + 6 }]
        : [
            { text: min, x, y: Math.min(shallow + 6, deep - 12) },
            { text: max, x, y: Math.max(deep + 6, shallow + 24) },
          ]
    return { ...col, ends, anchor: 'start' }
  })
)

const historicalY = computed(() =>
  props.historical.value == null ? null : yScale.value(props.historical.value)
)
// The baseline's label sits on its line between the columns when it fits
// there, and in the key otherwise.
const historicalInPlot = computed(() => {
  if (historicalY.value === null || laidOut.value.length < 2) return null
  const [a, b] = laidOut.value
  const gapStart =
    a.x + a.right + 8 + (labelsBeside.value ? maxTextWidth(a.labels) + 10 : 0)
  const gapEnd = b.x - b.left
  const w = measure(props.historical.label)
  if (!mounted.value || w + 16 > gapEnd - gapStart) return null
  const x = (gapStart + gapEnd) / 2
  return { x, start: x - w / 2, width: w }
})

// A label under the deepest dot can reach below the plot.
const axisLabelY = computed(
  () => plotBottom.value + TEXT_LINE + 4 + (labelsBeside.value ? 0 : TEXT_LINE)
)
const keyTop = computed(() => axisLabelY.value + TEXT_LINE + 8)
const key = computed(() => {
  const items = [
    { kind: 'dot', text: 'One dot per projection', sample: 10 },
    { kind: 'bar', text: 'Range of projections', sample: 10 },
    { kind: 'median', text: 'Ensemble median', sample: 14 },
  ]
  if (historicalY.value !== null && !historicalInPlot.value) {
    items.push({ kind: 'historical', text: props.historical.label, sample: 18 })
  }
  let left = 0
  let row = 0
  const placed = items.map(item => {
    const w = item.sample + 6 + measure(item.text)
    if (left > 0 && left + w > width.value) {
      left = 0
      row++
    }
    const at = { ...item, x: left, y: row * TEXT_LINE }
    left += w + 20
    return at
  })
  return { items: placed, rows: row + 1 }
})
const height = computed(
  () => keyTop.value + (key.value.rows - 1) * TEXT_LINE + 8
)

const ariaLabel = computed(() => {
  const parts = [props.title, props.historical.label]
  for (const row of props.rows) {
    const range = row.rangeLabels
      ? `; ${row.values.length} models range from ${row.rangeLabels.min} to ${row.rangeLabels.max}`
      : ''
    const median =
      row.median.value == null
        ? 'ensemble median not available'
        : `ensemble median ${row.median.text}`
    parts.push(`${row.label}: ${median}${range}`)
  }
  return parts.join('. ') + '.'
})
</script>
