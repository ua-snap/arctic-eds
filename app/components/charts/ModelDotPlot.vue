<template>
  <!--
    One row per climate model on a shared value axis: a dot at the model's
    design index, joined by a faint line to the historical baseline. A dashed
    vertical line marks the historical baseline and a solid one the ensemble
    median, each labeled above the rows. Models without data show a note
    instead of a dot. Rows can be inspected by hover, tap or arrow keys; the
    details appear in an HTML tooltip outside the SVG, so exports leave it out.
  -->
  <div ref="box" class="model-dot-plot">
    <svg
      ref="svgEl"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      role="img"
      :aria-label="ariaLabel"
      class="chart"
      tabindex="0"
      @keydown="onKeydown"
      @focus="onFocus"
      @blur="active = null"
      @pointerleave="onPointerLeave"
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

      <g v-if="refs.historical" class="reference-historical">
        <line
          :x1="refs.historical.x"
          :x2="refs.historical.x"
          :y1="plotTop - 4"
          :y2="axisY - 4"
          :stroke="palette.muted"
          stroke-width="1.5"
          stroke-dasharray="4 3"
        />
        <text
          :x="refs.historical.x"
          :y="refs.historical.y"
          :text-anchor="refs.historical.anchor"
          :fill="palette.muted"
        >
          {{ historical.label }}
        </text>
      </g>
      <g v-if="refs.median" class="reference-median">
        <line
          :x1="refs.median.x"
          :x2="refs.median.x"
          :y1="plotTop - 4"
          :y2="axisY - 4"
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

      <g
        v-for="(row, i) in rows"
        :key="row.model"
        :data-model="row.model"
        @pointerenter="active = i"
        @pointerdown="active = i"
      >
        <rect
          :x="0"
          :y="rowY(i) - rowHeight / 2"
          :width="width"
          :height="rowHeight"
          fill="transparent"
        />
        <text
          :x="labelWidth - 12"
          :y="rowY(i)"
          text-anchor="end"
          dominant-baseline="middle"
          :fill="palette.ink"
        >
          {{ row.model }}
        </text>
        <template v-if="row.value != null">
          <line
            v-if="historical.value != null"
            :x1="xScale(historical.value)"
            :x2="xScale(row.value)"
            :y1="rowY(i)"
            :y2="rowY(i)"
            :stroke="accent"
            stroke-width="2"
            stroke-opacity="0.35"
          />
          <circle
            class="model-point"
            :cx="xScale(row.value)"
            :cy="rowY(i)"
            r="5"
            :fill="accent"
            stroke="#fff"
            stroke-width="1.5"
          />
        </template>
        <text
          v-else
          :x="plotLeft"
          :y="rowY(i)"
          dominant-baseline="middle"
          :fill="palette.muted"
        >
          {{ row.note }}
        </text>
      </g>

      <template v-if="activeRow">
        <circle
          v-if="activeRow.value != null"
          :cx="xScale(activeRow.value)"
          :cy="rowY(active)"
          r="8"
          fill="none"
          :stroke="palette.ink"
          stroke-width="1.5"
        />
        <rect
          v-else
          :x="labelWidth - 16 - textWidth(activeRow.model)"
          :y="rowY(active) - 9"
          :width="textWidth(activeRow.model) + 8"
          height="18"
          rx="3"
          fill="none"
          :stroke="palette.ink"
          stroke-width="1.5"
        />
      </template>

      <text
        v-for="tick in x.ticks"
        :key="`label-${tick}`"
        class="tick-label"
        :x="xScale(tick)"
        :y="axisY + 10"
        text-anchor="middle"
        :fill="palette.muted"
      >
        {{ formatNumber(tick, tickDigits(x.ticks)) }}
      </text>
      <text
        :x="(plotLeft + plotRight) / 2"
        :y="axisY + 30"
        text-anchor="middle"
        :fill="palette.muted"
      >
        {{ axisLabel }}
      </text>
    </svg>

    <div
      v-if="activeRow"
      ref="tipEl"
      class="dot-tooltip"
      :style="{ left: `${tip.left}px`, top: `${tip.top}px` }"
    >
      <strong>{{ activeRow.model }}</strong>
      <div
        v-for="[label, value] in activeRow.tooltip?.lines ?? []"
        :key="label"
        class="dot-tooltip-line"
      >
        <span>{{ label }}</span>
        <span>{{ value }}</span>
      </div>
      <template v-if="activeRow.tooltip?.years?.length">
        <div class="dot-tooltip-heading">Extreme years</div>
        <div class="dot-tooltip-years">
          <span v-for="[year, value] in activeRow.tooltip.years" :key="year">
            {{ year }} {{ value }}
          </span>
        </div>
      </template>
    </div>
    <div class="is-sr-only" aria-live="polite">{{ announcement }}</div>

    <ChartDownload
      :svg="svgEl"
      :title="title"
      :subtitle="subtitle"
      :csv="csv"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import ChartDownload from '~/components/charts/ChartDownload'
import { scaleLinear } from 'd3-scale'
import { formatNumber, niceTicks, palette, tickDigits } from '~/utils/chart'

const props = defineProps({
  // Accessible name for the chart, and the title of its downloads.
  title: String,
  // Context written under the title in downloads.
  subtitle: String,
  // Drawn under the tick labels, e.g. "Design freezing index (°F·days)".
  axisLabel: String,
  // [{ model, value, note, tooltip: { lines: [[label, value]], years: [[year, value]] } }]
  // in drawing order; `value` is null for models without data.
  rows: Array,
  // { value, label } for the historical baseline and the ensemble median;
  // a null value leaves that reference out.
  historical: Object,
  median: Object,
  // Shared x domain [min, max], so plots line up across inputs.
  domain: Array,
  // The index's color.
  accent: String,
  // Returns the chart's numbers as CSV text.
  csv: Function,
})

const box = ref(null)
const svgEl = ref(null)
const tipEl = ref(null)
const width = useElementWidth(box)
const active = ref(null)

// Text widths from the page's font once mounted; a per-character estimate
// while rendering on the server.
const ctx = shallowRef(null)
onMounted(() => {
  ctx.value = document.createElement('canvas').getContext('2d')
})
function textWidth(text, weight = 400) {
  if (!ctx.value) return text.length * 7
  ctx.value.font = `${weight} 12px 'IBM Plex Sans', sans-serif`
  return ctx.value.measureText(text).width
}

const rowHeight = 24
const bandRowHeight = 18
const labelWidth = computed(() =>
  Math.max(104, ...props.rows.map(r => textWidth(r.model) + 12))
)
const plotLeft = computed(() => labelWidth.value)
const plotRight = computed(() => width.value - 12)

const x = computed(() => {
  let [lo, hi] = props.domain ?? []
  if (!props.domain) {
    const values = [
      ...props.rows.map(r => r.value),
      props.historical.value,
      props.median.value,
    ].filter(v => v != null)
    lo = values.length ? Math.min(...values) : 0
    hi = values.length ? Math.max(...values) : 1
  }
  return niceTicks(lo, hi, width.value < 480 ? 3 : 4)
})
const xScale = computed(() =>
  scaleLinear()
    .domain([x.value.min, x.value.max])
    .range([plotLeft.value + 8, plotRight.value - 8])
)

// Reference labels sit in a band above the rows, centered on their line and
// kept inside the plot near either edge. The median's label drops to a second
// row only when it would overlap the historical one.
const refs = computed(() => {
  function place(reference, weight) {
    if (reference.value == null) return null
    const px = xScale.value(reference.value)
    const w = textWidth(reference.label, weight)
    const anchor =
      px > plotRight.value - 40
        ? 'end'
        : px < plotLeft.value + 40
        ? 'start'
        : 'middle'
    const start =
      anchor === 'start' ? px : anchor === 'end' ? px - w : px - w / 2
    return { x: px, anchor, start, end: start + w, y: bandRowHeight - 4 }
  }
  const historical = place(props.historical, 400)
  const median = place(props.median, 600)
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
const plotTop = computed(() => bandHeight.value + 6)
const axisY = computed(() => plotTop.value + props.rows.length * rowHeight + 4)
const height = computed(() => axisY.value + 38)

function rowY(i) {
  return plotTop.value + rowHeight * i + rowHeight / 2
}

const ariaLabel = computed(() => {
  const parts = [
    props.title,
    props.median.value != null
      ? props.median.label
      : 'Ensemble median not available',
    props.historical.value != null
      ? props.historical.label
      : 'Historical baseline not available',
  ]
  const values = props.rows.map(r => r.value).filter(v => v != null)
  if (values.length) {
    parts.push(
      `Models range from ${formatNumber(Math.min(...values))} to ${formatNumber(
        Math.max(...values)
      )}`
    )
  }
  return parts.join('. ') + '.'
})

const activeRow = computed(() =>
  active.value == null ? null : props.rows[active.value]
)

const announcement = computed(() => {
  const row = activeRow.value
  if (!row) return ''
  const lines = (row.tooltip?.lines ?? []).map(([l, v]) => `${l}: ${v}`)
  return [row.model, ...lines].join('. ')
})

// A tap ends with pointerleave; keep the tapped row until the next tap or blur.
function onPointerLeave(event) {
  if (event.pointerType !== 'touch') active.value = null
}

function onFocus() {
  if (active.value == null && props.rows.length) active.value = 0
}

function onKeydown(event) {
  const last = props.rows.length - 1
  const current = active.value
  const next = {
    ArrowDown: current == null ? 0 : Math.min(last, current + 1),
    ArrowUp: current == null ? 0 : Math.max(0, current - 1),
    Home: 0,
    End: last,
    Escape: null,
  }
  if (!(event.key in next)) return
  event.preventDefault()
  active.value = next[event.key]
}

// The tooltip sits above the active point, below it near the top, and
// inside the wrapper horizontally; its size is read after it renders.
const tipSize = ref({ width: 0, height: 0 })
watch(
  [active, width],
  () => {
    if (tipEl.value) {
      tipSize.value = {
        width: tipEl.value.offsetWidth,
        height: tipEl.value.offsetHeight,
      }
    }
  },
  { flush: 'post' }
)
const tip = computed(() => {
  const row = activeRow.value
  if (!row) return { left: 0, top: 0 }
  const px = row.value != null ? xScale.value(row.value) : plotLeft.value
  const py = rowY(active.value)
  const { width: w, height: h } = tipSize.value
  const left = Math.max(0, Math.min(width.value - w, px - w / 2))
  const above = py - 12 - h
  return { left, top: above < 0 ? py + 12 : above }
})
</script>

<style lang="scss" scoped>
.model-dot-plot {
  position: relative;
}
.chart:focus:not(:focus-visible) {
  outline: none;
}
.chart:focus-visible {
  outline: 3px solid #1a4f8b;
  outline-offset: 2px;
}
.dot-tooltip {
  position: absolute;
  z-index: 1;
  max-width: 18rem;
  padding: 0.35rem 0.5rem;
  border: 1px solid #e3dfd8;
  border-radius: 4px;
  background: #fff;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  pointer-events: none;
}
.dot-tooltip-line {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}
.dot-tooltip-heading {
  margin-top: 0.25rem;
  font-weight: 600;
}
.dot-tooltip-years {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.75rem;
}
</style>
