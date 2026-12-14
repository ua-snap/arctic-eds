<template>
  <div ref="box">
    <!--
      One row per scenario: a bar from the lowest to the highest model, a dot
      per model (unlabeled; spread vertically where they would overlap) and a
      solid mark at the ensemble median, with the scenario and median written
      above the bar and the range's ends beside it (under it when there's no
      room beside). A dashed line at the
      historical baseline runs through every row.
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

      <g v-if="historicalRef" class="reference-historical">
        <line
          :x1="historicalRef.x"
          :x2="historicalRef.x"
          :y1="plotTop - 2"
          :y2="plotBottom"
          :stroke="palette.muted"
          stroke-width="1.5"
          stroke-dasharray="4 3"
        />
        <text
          :x="historicalRef.x"
          :y="TEXT_LINE - 6"
          :text-anchor="historicalRef.anchor"
          :fill="palette.ink"
        >
          {{ historical.label }}
        </text>
      </g>

      <g
        v-for="row in laidOut"
        :key="row.label"
        class="scenario-row"
        :data-scenario="row.label"
      >
        <!-- Paper behind the labels, so the historical line doesn't run
          through them. -->
        <rect
          :x="plotLeft"
          :y="row.top + 2"
          :width="row.labelWidth + 4"
          :height="row.labelLines * TEXT_LINE - 2"
          :fill="palette.paper"
        />
        <text
          class="row-label"
          :x="plotLeft"
          :y="row.top + TEXT_LINE - 6"
          :fill="palette.ink"
          :stroke="palette.paper"
          stroke-width="4"
          paint-order="stroke"
        >
          <tspan font-weight="600">{{ row.label }}</tspan>
          <tspan v-if="row.note">{{ ` (${row.note})` }}</tspan>
          <template v-if="row.median.value != null">
            <tspan v-if="row.labelLines > 1" :x="plotLeft" :dy="TEXT_LINE">
              median {{ row.median.text }}
            </tspan>
            <tspan v-else>{{ ` · median ${row.median.text}` }}</tspan>
          </template>
        </text>

        <rect
          v-if="row.range"
          class="model-range"
          :x="xScale(row.range.min)"
          :y="row.barY - 1.5"
          :width="Math.max(0, xScale(row.range.max) - xScale(row.range.min))"
          height="3"
          :fill="accent"
        />

        <line
          v-if="row.median.value != null"
          class="reference-median"
          :x1="xScale(row.median.value)"
          :x2="xScale(row.median.value)"
          :y1="row.barY - row.up + 2"
          :y2="row.barY + row.down - 2"
          :stroke="palette.ink"
          stroke-width="2.5"
        />

        <circle
          v-for="(dot, i) in row.dots"
          :key="i"
          class="model-point"
          :cx="dot.x"
          :cy="row.barY + dot.dy"
          r="4.5"
          :fill="accent"
          :stroke="palette.paper"
          stroke-width="1.5"
        />

        <g v-if="row.range" class="range-labels" :fill="palette.ink">
          <rect
            v-for="label in row.ends"
            :key="`bg-${label.text}`"
            :x="label.start - 2"
            :y="label.y - TEXT_SIZE + 4"
            :width="label.end - label.start + 4"
            :height="TEXT_LINE - 4"
            :fill="palette.paper"
          />
          <text
            v-for="label in row.ends"
            :key="label.text"
            :x="label.x"
            :y="label.y"
            :text-anchor="label.anchor"
            :stroke="palette.paper"
            stroke-width="4"
            paint-order="stroke"
          >
            {{ label.text }}
          </text>
        </g>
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
            x="0"
            y="-8.5"
            width="18"
            height="3"
            :fill="accent"
          />
          <line
            v-else
            x1="5"
            x2="5"
            y1="-17"
            y2="3"
            :stroke="palette.ink"
            stroke-width="2.5"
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
  // Drawn under the tick labels, e.g. "Design freezing index (°F·days)".
  axisLabel: String,
  // One per scenario: { label: 'Moderate warming', note: 'RCP 4.5' (set
  // after the label in regular weight, optional), values (each included model's
  // design index, display units), median: { value, text } with text the
  // value as written,
  // rangeLabels: { min, max } display strings, or null }.
  rows: Array,
  // { value, label } for the historical baseline; a null value leaves it out.
  historical: Object,
  // Shared x domain [min, max], so the plot holds still across inputs.
  domain: Array,
  // The index's color.
  accent: String,
})

const box = ref(null)
const svgEl = ref(null)
const width = useElementWidth(box)

// Text widths are measured, so wait for the browser before laying out labels.
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const measure = (text, weight) => (mounted.value ? textWidth(text, weight) : 0)

const plotLeft = 0
const plotRight = computed(() => width.value)

const x = computed(() => {
  let [lo, hi] = props.domain ?? []
  if (!props.domain) {
    const all = [
      ...props.rows.flatMap(row => [...row.values, row.median.value]),
      props.historical.value,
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

// A label centered on px, kept inside the plot near either edge.
function place(px, text, weight = 400) {
  const w = measure(text, weight)
  const anchor =
    px > plotRight.value - w / 2
      ? 'end'
      : px < plotLeft + w / 2
      ? 'start'
      : 'middle'
  const start = anchor === 'start' ? px : anchor === 'end' ? px - w : px - w / 2
  return { x: px, anchor, start, end: start + w }
}

// The historical label sits in a band above the rows, at its line.
const historicalRef = computed(() =>
  props.historical.value == null
    ? null
    : place(xScale.value(props.historical.value), props.historical.label)
)
const plotTop = computed(() => (historicalRef.value ? TEXT_LINE + 8 : 4))

// Dots that would overlap stack into lanes above and below the bar, nearest
// lane first, with as many lanes as the values need. A dot is 9px across
// with a 1.5px ring.
const DOT = 10.5
const LANE = 9
function spread(values) {
  const placed = []
  for (const value of [...values].sort((a, b) => a - b)) {
    const px = xScale.value(value)
    for (let i = 0; ; i++) {
      // 0, -9, 9, -18, 18, …
      const dy = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * LANE
      if (!placed.some(d => Math.hypot(d.x - px, d.dy - dy) < DOT)) {
        placed.push({ x: px, dy })
        break
      }
    }
  }
  return placed
}

// Each end of the range is labeled at that end: beside the bar, the low end
// to its left and the high end to its right, or, when either won't fit
// there, both under the bar at their ends. Returns the labels and whether
// they sit under the bar.
const GAP = 10
function ends(range, labels, barY, down) {
  if (!range) return { items: [], below: false }
  const { min, max } = labels
  const lo = xScale.value(range.min)
  const hi = xScale.value(range.max)
  const label = (text, start, y) => {
    const w = measure(text)
    return { text, x: start, anchor: 'start', start, end: start + w, y }
  }
  const fits = item => item.start >= plotLeft && item.end <= plotRight.value

  const beside = barY + 7
  const besides =
    min === max
      ? [
          [label(min, hi + GAP, beside)],
          [label(min, lo - GAP - measure(min), beside)],
        ]
      : [
          [
            label(min, lo - GAP - measure(min), beside),
            label(max, hi + GAP, beside),
          ],
        ]
  const found = besides.find(option => option.every(fits))
  if (found) return { items: found, below: false }

  const y = barY + down + TEXT_SIZE - 2
  if (min === max) {
    return {
      items: [{ text: min, ...place((lo + hi) / 2, min), y }],
      below: true,
    }
  }
  // Centered on their ends, kept inside the plot, and pushed apart when the
  // bar is too short for both.
  const wl = measure(min)
  const wh = measure(max)
  let a = Math.max(plotLeft, lo - wl / 2)
  let b = Math.min(plotRight.value - wh, hi - wh / 2)
  if (a + wl + GAP > b) {
    const mid = Math.min(
      Math.max((lo + hi) / 2, plotLeft + wl + GAP / 2),
      plotRight.value - wh - GAP / 2
    )
    a = mid - GAP / 2 - wl
    b = mid + GAP / 2
  }
  return { items: [label(min, a, y), label(max, b, y)], below: true }
}

// Each row: its label line, then the bar with room for the dots' lanes, and
// a line under it when the range's labels had to go there.
const laidOut = computed(() => {
  let top = plotTop.value
  return props.rows.map(row => {
    const dots = spread(row.values)
    const up = Math.max(22, ...dots.map(d => 6 - d.dy))
    const down = Math.max(22, ...dots.map(d => 6 + d.dy))
    // The label, its note and the median on one line, or the median on a
    // second line when they don't fit across the plot.
    const name =
      measure(row.label, 600) + (row.note ? measure(` (${row.note})`) : 0)
    const median =
      row.median.value == null ? 0 : measure(` · median ${row.median.text}`)
    const labelLines = name + median > plotRight.value - plotLeft ? 2 : 1
    const barY = top + labelLines * TEXT_LINE + up
    const range = row.values.length
      ? { min: Math.min(...row.values), max: Math.max(...row.values) }
      : null
    const labels = ends(range, row.rangeLabels, barY, down)
    const laid = {
      ...row,
      top,
      barY,
      up,
      down,
      range,
      dots,
      ends: labels.items,
      below: labels.below,
      labelLines,
      labelWidth:
        labelLines > 1
          ? Math.max(name, measure(`median ${row.median.text}`))
          : name + median,
    }
    top = barY + down + (labels.below ? TEXT_LINE : 0) + 8
    return laid
  })
})
const plotBottom = computed(() => {
  const last = laidOut.value.at(-1)
  return last
    ? last.barY + last.down + (last.below ? TEXT_LINE : 0)
    : plotTop.value
})
const axisY = computed(() => plotBottom.value + 4)
// Tick labels, the axis label, then the key.
const keyTop = computed(() => axisY.value + TEXT_SIZE - 2 + 2 * TEXT_LINE + 8)

// The key's items run left to right and wrap when the row is too narrow.
const key = computed(() => {
  const items = [
    { kind: 'dot', text: 'One dot per projection', sample: 10 },
    { kind: 'bar', text: 'Range of projections', sample: 18 },
    { kind: 'median', text: 'Ensemble median', sample: 10 },
  ]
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
