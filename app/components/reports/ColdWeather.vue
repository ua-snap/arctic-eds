<template>
  <ReportSection id="cold-weather" title="Cold Weather Operations">
    <template #lede>{{ lede }}</template>

    <div class="chart-controls">
      <SegmentedControl
        v-model="view"
        label="Show"
        hide-label
        :options="viewOptions"
      />
    </div>

    <!-- Snow depth and vehicle access -->
    <template v-if="view == 'depth'">
      <dl class="stat-tiles">
        <div class="stat-tile">
          <dt>Deepest snow, 1991&ndash;2020</dt>
          <dd>
            {{ depth(series('sd_max').seasonal) }}
            <span class="stat-detail">{{
              monthName(maxMonth(series('sd_max').monthly))
            }}</span>
          </dd>
        </div>
      </dl>
      <h3 class="chart-heading">Vehicle access in snow, October&ndash;March</h3>
      <VerdictTable
        caption="Vehicle checks for snow depth by month"
        :items="checks('Site access in snow')"
      />
      <p class="chart-note">{{ vehicleChecksNote }}</p>
      <SeasonTable
        caption="Share of hours with snow depth above each value, %"
        row-heading="Above"
        :rows="thresholdRows('sd_gt_', ' in', 'above')"
      />
      <p class="chart-note">{{ snowDepthNote }}</p>
    </template>

    <!-- Design temperatures -->
    <template v-else-if="view == 'cold'">
      <dl class="stat-tiles is-four">
        <div class="stat-tile">
          <dt>1% design temperature, {{ coldestMonthName }}</dt>
          <dd>{{ temp(designCold.monthly[coldestMonth]) }}</dd>
        </div>
        <div class="stat-tile">
          <dt>AR 70-38 design type</dt>
          <dd>{{ code('ar70_38_design_type') }}</dd>
        </div>
        <div class="stat-tile">
          <dt>Record low, 1991&ndash;2020</dt>
          <dd>
            {{ temp(series('t2_min').seasonal) }}
            <span class="stat-detail">{{
              monthName(seasonValue(data, 't2_min_month'))
            }}</span>
          </dd>
        </div>
        <div class="stat-tile">
          <dt>ATP 3-90.96 cold zone</dt>
          <dd>
            {{ code('atp_zone_typical') }}
            <span class="stat-detail"
              >typical &middot; {{ code('atp_zone_design') }} design &middot;
              {{ code('atp_zone_record') }} record</span
            >
          </dd>
        </div>
      </dl>

      <SeasonTable
        caption="1% design temperature: the coldest 1% of hours are below this, °F"
        :rows="[
          {
            label: '1% design temperature',
            monthly: designCold.monthly,
          },
        ]"
        :digits="0"
      />
      <SeasonTable
        caption="Share of hours at or below each air temperature, %"
        row-heading="At or below"
        :rows="thresholdRows('t2_le_', '°F', 'below')"
      />
      <p class="chart-note">{{ designColdNote }}</p>
      <p class="chart-note">{{ coldClassesNote }}</p>
      <SeasonTable
        caption="Freeze–thaw days (above and below 32°F on the same day), days per year"
        :rows="[{ label: 'Freeze–thaw days', ...freezeThaw, digits: 0 }]"
      />
      <p class="chart-note">{{ freezeThawNote }}</p>
    </template>

    <!-- Wind chill and frostbite -->
    <template v-else-if="view == 'frostbite'">
      <h3 class="chart-heading">{{ frostbiteTitle }}, share of hours</h3>
      <div class="chart-legend">
        <span v-for="cls in frostbiteClasses" :key="cls.key"
          ><span
            class="swatch is-square"
            :style="{ background: cls.color }"
          />{{ cls.label }}
          <span class="has-text-grey">({{ cls.minutes }})</span></span
        >
      </div>
      <div
        class="frostbite-rows"
        role="img"
        :aria-label="`${frostbiteTitle}: share of hours in each danger level by month; see the table below for values`"
      >
        <div
          v-for="row in frostbiteRows"
          :key="row.label"
          class="frostbite-row"
        >
          <span class="frostbite-month">{{ row.label }}</span>
          <span class="frostbite-bar">
            <span
              v-for="cls in frostbiteClasses"
              :key="cls.key"
              class="frostbite-segment"
              :style="{
                width: `${row.shares[cls.key]}%`,
                background: cls.color,
              }"
            />
          </span>
        </div>
      </div>
      <p class="chart-note">{{ frostbiteNote }}</p>
      <SeasonTable
        caption="Share of hours in each frostbite danger level, %"
        row-heading="Danger level"
        :rows="
          frostbiteClasses.map(cls => ({
            label: cls.label,
            ...series(`frostbite_${cls.key}_share`),
          }))
        "
      />
      <SeasonTable
        caption="Share of hours with wind chill at or below each temperature, %"
        row-heading="At or below"
        :rows="thresholdRows('wct_le_', '°F', 'below')"
      />
      <p class="chart-note">{{ windChillNote }}</p>
    </template>

    <!-- Snow loads -->
    <template v-else-if="view == 'snow'">
      <dl class="stat-tiles">
        <div class="stat-tile">
          <dt>Heaviest snowpack, 1991&ndash;2020</dt>
          <dd>
            {{ load(series('sl_max').seasonal) }}
            <span class="stat-detail">{{
              monthName(maxMonth(series('sl_max').monthly))
            }}</span>
          </dd>
        </div>
        <div class="stat-tile">
          <dt>Largest 24-hour snowfall, as a load</dt>
          <dd>{{ load(series('sf24_max').seasonal) }}</dd>
        </div>
      </dl>
      <h3 class="chart-heading">
        Snow load checks for temporary structures, October&ndash;March
      </h3>
      <VerdictTable
        caption="Snow load checks for temporary structures by month"
        :items="checks('Temporary structures')"
      />
      <p class="chart-note">{{ limitsNote }}</p>
      <SeasonTable
        caption="Share of hours with snowpack load at or above each value, %"
        row-heading="At or above"
        :rows="thresholdRows('sl_ge_', ' lb/ft²', 'above')"
      />
      <p class="chart-note">{{ snowLoadNote }}</p>
    </template>

    <template #panel>
      <DataPanel dataset="azcot" />
    </template>
  </ReportSection>
</template>

<script setup>
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import ReportSection from '~/components/report/ReportSection'
import SegmentedControl from '~/components/report/SegmentedControl'
import SeasonTable from '~/components/report/SeasonTable'
import DataPanel from '~/components/report/DataPanel'
import VerdictTable from '~/components/report/VerdictTable'
import { formatNumber } from '~/utils/chart'
import { cellSize, findDataset } from '~/data/datasets'
import {
  seasonMonths,
  seasonSeries,
  seasonValue,
  thresholdSeries,
} from '~/utils/azcot'
import {
  climatologyPeriod,
  coldClassesNote,
  designColdNote,
  frostbiteClasses as frostbiteLevels,
  frostbiteNote,
  freezeThawNote,
  frostbiteTitle,
  limitChecks,
  limitsNote,
  snowDepthNote,
  snowLoadNote,
  vehicleChecksNote,
  windChillNote,
} from '~/data/azcot'

const store = useReportStore()
const { azcot } = storeToRefs(store)

// metadata: { community, lat, lon, citation }; data: { <variable>:
// { description, units, values: { season, oct, ..., mar } } }.
const meta = computed(() => azcot.value.metadata)
const data = computed(() => azcot.value.data)
const series = key => seasonSeries(data.value, key)

// Design values first.
const viewOptions = [
  { value: 'cold', label: 'Design temperatures' },
  { value: 'snow', label: 'Snow loads' },
  { value: 'depth', label: 'Snow depth' },
  { value: 'frostbite', label: 'Wind chill & frostbite' },
]
const view = ref('cold')

const monthName = key => seasonMonths.find(m => m.key == key)?.name ?? key ?? ''

// Tile values. The API sends null where a variable doesn't apply to the
// grid cell, e.g. snow depth over the sea or snow load on a glacier.
const noData = 'No data'
const tileValue = suffix => value =>
  Number.isFinite(value) ? `${formatNumber(value, 0)}${suffix}` : noData
const temp = tileValue('°F')
const load = tileValue(' lb/ft²')
const depth = tileValue('\u00a0in')
// A class code such as C2 (AR 70-38) or 5A (ATP 3-90.96).
const code = key => seasonValue(data.value, key) ?? noData

// The key of the month with the largest value, e.g. "mar", or null when
// no month has any (a peak of 0 has no month).
const maxMonth = monthly =>
  Object.keys(monthly)
    .filter(key => Number.isFinite(monthly[key]) && monthly[key] > 0)
    .reduce((a, b) => (a && monthly[a] >= monthly[b] ? a : b), null)
const coldestMonth = computed(() => seasonValue(data.value, 'coldest_month'))
const coldestMonthName = computed(() => monthName(coldestMonth.value))
const designCold = computed(() => series('t2_design_1pct'))

// The checks in one category, each with its verdicts from the API.
const checks = category =>
  limitChecks
    .filter(check => check.category == category)
    .map(check => ({ ...check, verdicts: series(`verdict_${check.id}`) }))

const freezeThaw = computed(() => series('t2_freeze_thaw_days'))

// Rows for an exceedance table, from the variables named `${prefix}<value>`,
// sorted by threshold: 'below' runs warmest first, 'above' smallest first,
// so the shares shrink down the table either way.
function thresholdRows(prefix, suffix, direction) {
  const sign = direction == 'below' ? -1 : 1
  return thresholdSeries(data.value, prefix)
    .sort((a, b) => sign * (a.threshold - b.threshold))
    .map(row => ({
      label: `${formatNumber(row.threshold, 0)}${suffix}`,
      monthly: row.monthly,
      seasonal: row.seasonal,
    }))
}

// The check colors (No, Caution, OK), which are colorblind safe.
const frostbiteColors = {
  red: '#d55e00',
  amber: '#f0e442',
  green: '#0072b2',
  none: '#e3dfd8',
}
const frostbiteClasses = frostbiteLevels.map(level => ({
  ...level,
  color: frostbiteColors[level.key],
}))
const frostbiteRows = computed(() => {
  const shares = Object.fromEntries(
    frostbiteClasses.map(cls => [cls.key, series(`frostbite_${cls.key}_share`)])
  )
  const row = (label, get) => ({
    label,
    shares: Object.fromEntries(
      frostbiteClasses.map(cls => [cls.key, get(shares[cls.key])])
    ),
  })
  return [
    ...seasonMonths.map(month =>
      row(month.label, values => values.monthly[month.key])
    ),
    row('Season', values => values.seasonal),
  ]
})

// The ERA5 cell's size at this point, for the lede: whole km, or one
// decimal under 10 km.
const gridSize = computed(() => {
  const size = cellSize(findDataset('azcot').cell, meta.value.lat)
  const km = value => formatNumber(value, value < 10 ? 1 : 0)
  return { ns: km(size.ns), ew: km(size.ew) }
})

// The two headline design values, with the grid cell's size up front:
// these data are coarse.
const lede = computed(() => {
  const size = gridSize.value
  const design = temp(designCold.value.monthly[coldestMonth.value])
  const snowpack = series('sl_max').seasonal
  const start =
    `At this ~${size.ns} × ${size.ew} km grid cell, the 1% design ` +
    `temperature for ${coldestMonthName.value} is ${design}`
  if (!Number.isFinite(snowpack)) return `${start}.`
  return (
    `${start} and the heaviest snowpack on flat ground in 30 years ` +
    `weighed ${load(snowpack)}.`
  )
})
</script>

<style lang="scss" scoped>
$line: #e3dfd8;
$muted: #6b6866;

.stat-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}
// Slightly smaller tabs, so all four fit on one row in the report's
// narrower content column (about 665px wide); on a phone they still wrap.
.chart-controls :deep(.segmented-option) {
  padding: 0.35rem 0.7rem;
  font-size: 0.9em;
}

// Four tiles in one row, two on a phone. Each tile spans two of the grid's
// rows (label, value) as a subgrid, so a row of tiles shares one label
// height and the values line up even when some labels wrap.
.stat-tiles.is-four {
  grid-template-columns: repeat(4, minmax(0, 1fr));

  @media (max-width: 600px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .stat-tile {
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
    row-gap: 0.2rem;
  }
}
.stat-tile {
  padding: 0.75rem 1rem;
  border: 1px solid $line;
  border-radius: 8px;

  dt {
    font-size: 0.75rem;
    color: $muted;
  }
  dd {
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.3;
  }
}
.stat-detail {
  display: block;
  font-size: 0.78rem;
  font-weight: 400;
  color: $muted;
}

.chart-legend .swatch.is-square {
  height: 0.7rem;
  width: 0.7rem;
}

.frostbite-rows {
  display: grid;
  gap: 0.4rem;
}
.frostbite-row {
  display: grid;
  grid-template-columns: 3.5rem minmax(0, 1fr);
  align-items: center;
  gap: 0.75rem;
  font-size: 0.85rem;
}
.frostbite-month {
  color: $muted;
}
.frostbite-bar {
  display: flex;
  gap: 2px;
  height: 1.1rem;
}
.frostbite-segment {
  border-radius: 2px;

  &[style*='width: 0%'] {
    display: none;
  }
}
</style>
