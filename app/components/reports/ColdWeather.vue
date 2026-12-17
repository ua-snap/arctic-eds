<template>
  <ReportSection id="cold-weather" title="Cold-Season Design Climate">
    <template #lede>{{ lede }}</template>

    <!-- TODO: Remove this when the API endpoint is generated. -->
    <p v-if="isMock" class="azcot-notice">
      <strong>Preview.</strong> These are sample values for Fairbanks, AK from a
      mock AZCOT API response, shown on every report until the API is available.
    </p>

    <div class="chart-controls">
      <SegmentedControl
        v-model="view"
        label="Show"
        hide-label
        :options="viewOptions"
      />
    </div>

    <!-- Climate-limit verdicts -->
    <template v-if="view == 'limits'">
      <h3 class="chart-heading">Snow and wind checks, October&ndash;March</h3>
      <ul class="verdict-legend">
        <li v-for="(text, key) in verdictDefinitions" :key="key">
          <span class="verdict" :class="verdictClass(key)">{{
            verdictLabel(key)
          }}</span>
          {{ text }}
        </li>
      </ul>
      <div class="table-container">
        <table class="table is-narrow is-fullwidth verdict-table">
          <caption class="is-sr-only">
            Snow and wind checks by month
          </caption>
          <thead>
            <tr>
              <th scope="col">Check</th>
              <th scope="col">Limit</th>
              <th v-for="month in seasonMonths" :key="month.key" scope="col">
                {{ month.label }}
              </th>
              <th scope="col">Season</th>
            </tr>
          </thead>
          <tbody v-for="group in verdictGroups" :key="group.category">
            <tr class="verdict-group">
              <th :colspan="seasonMonths.length + 3" scope="rowgroup">
                {{ group.category }}
              </th>
            </tr>
            <tr v-for="item in group.items" :key="item.id">
              <th scope="row">{{ item.name }}</th>
              <td class="verdict-limit">
                {{ limitText(item) }}
                <span v-if="item.measure" class="verdict-measure">{{
                  item.measure
                }}</span>
              </td>
              <td v-for="month in seasonMonths" :key="month.key">
                <span
                  class="verdict"
                  :class="verdictClass(item.verdicts.monthly[month.key])"
                  >{{ verdictLabel(item.verdicts.monthly[month.key]) }}</span
                >
              </td>
              <td>
                <span
                  class="verdict is-strong"
                  :class="verdictClass(item.verdicts.seasonal)"
                  >{{ verdictLabel(item.verdicts.seasonal) }}</span
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="chart-note">{{ limitsNote }}</p>
    </template>

    <!-- Design temperatures -->
    <template v-else-if="view == 'cold'">
      <dl class="stat-tiles">
        <div class="stat-tile">
          <dt>1% design temperature, {{ coldestMonthName }}</dt>
          <dd>{{ temp(designCold.monthly[coldestMonth]) }}</dd>
        </div>
        <div class="stat-tile">
          <dt>Mean temperature, {{ coldestMonthName }}</dt>
          <dd>{{ temp(series('t2_mean').monthly[coldestMonth]) }}</dd>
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
          <dt>Freeze&ndash;thaw days, October&ndash;March</dt>
          <dd>{{ formatNumber(freezeThaw.seasonal, 0) }}</dd>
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
          <dt>Deepest snow, 1991&ndash;2020</dt>
          <dd>
            {{ formatNumber(series('sd_max').seasonal, 0) }}&nbsp;in
            <span class="stat-detail">{{
              monthName(maxMonth(series('sd_max').monthly))
            }}</span>
          </dd>
        </div>
        <div class="stat-tile">
          <dt>Largest 24-hour snowfall, as a load</dt>
          <dd>{{ load(series('sf24_max').seasonal) }}</dd>
        </div>
      </dl>
      <SeasonTable
        caption="Share of hours with snowpack load at or above each value, %"
        row-heading="At or above"
        :rows="thresholdRows('sl_ge_', ' lb/ft²', 'above')"
      />
      <SeasonTable
        caption="Share of hours with snow depth above each value, %"
        row-heading="Above"
        :rows="thresholdRows('sd_gt_', ' in', 'above')"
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
  designColdNote,
  frostbiteClasses as frostbiteLevels,
  frostbiteNote,
  freezeThawNote,
  frostbiteTitle,
  limitChecks,
  limitsNote,
  snowLoadNote,
  verdictDefinitions,
  windChillNote,
} from '~/data/azcot'

const config = useRuntimeConfig()
const store = useReportStore()
const { azcot } = storeToRefs(store)

// metadata: { community, lat, lon, citation }; data: { <variable>:
// { description, units, values: { season, oct, ..., mar } } }.
const meta = computed(() => azcot.value.metadata)
const data = computed(() => azcot.value.data)
const series = key => seasonSeries(data.value, key)

// The mock is always Fairbanks, whatever place the report is for.
const isMock = computed(() => config.public.azcotMockApi)

// Design values first; the snow and wind checks follow.
const viewOptions = [
  { value: 'cold', label: 'Design temperatures' },
  { value: 'snow', label: 'Snow loads' },
  { value: 'limits', label: 'Snow & wind checks' },
  { value: 'frostbite', label: 'Wind chill & frostbite' },
]
const view = ref('cold')

const monthName = key => seasonMonths.find(m => m.key == key)?.name ?? key
const temp = value => `${formatNumber(value, 0)}°F`
const load = value => `${formatNumber(value, 0)} lb/ft²`

// The key of the month with the largest value, e.g. "mar".
const maxMonth = monthly =>
  Object.keys(monthly).reduce((a, b) => (monthly[b] > monthly[a] ? b : a))
const coldestMonth = computed(() => seasonValue(data.value, 'coldest_month'))
const coldestMonthName = computed(() => monthName(coldestMonth.value))
const designCold = computed(() => series('t2_design_1pct'))

const verdictNames = { OK: 'OK', CAUTION: 'Caution', NO: 'No', 'N/A': 'N/A' }
const verdictLabel = verdict => verdictNames[verdict] ?? '—'
const verdictClass = verdict =>
  ({
    OK: 'is-ok',
    CAUTION: 'is-caution',
    NO: 'is-no',
  }[verdict] ?? 'is-na')

// The checks grouped by category, each with its verdicts from the API.
const verdictGroups = computed(() => {
  const groups = []
  for (const check of limitChecks) {
    let group = groups.find(g => g.category == check.category)
    if (!group) {
      group = { category: check.category, items: [] }
      groups.push(group)
    }
    group.items.push({ ...check, verdicts: series(`verdict_${check.id}`) })
  }
  return groups
})

function limitText(item) {
  if (!item.limit) return 'No limit'
  return `${formatNumber(item.limit.value, 0)} ${item.limit.units}`
}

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
  const snowpack = load(series('sl_max').seasonal)
  return (
    `At this ~${size.ns} × ${size.ew} km grid cell, the 1% design ` +
    `temperature for ${coldestMonthName.value} is ${design} and the ` +
    `heaviest snowpack on flat ground in 30 years weighed ${snowpack}.`
  )
})
</script>

<style lang="scss" scoped>
$line: #e3dfd8;
$muted: #6b6866;

.azcot-notice {
  margin-bottom: 1rem;
  padding: 0.6rem 0.9rem;
  border-left: 4px solid #f0a830;
  background: #fdf6e7;
  font-size: 0.9rem;
}

.verdict-legend {
  display: grid;
  gap: 0.35rem;
  margin-bottom: 1rem;
  font-size: 0.8rem;
  color: $muted;
}
.verdict {
  display: inline-block;
  min-width: 2.6rem;
  padding: 0.1rem 0.3rem;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 500;
  text-align: center;
  color: #312e30;

  // Okabe–Ito colorblind-safe colors. Text is whichever of white or ink
  // contrasts more: white on blue 5.2:1, ink on yellow 10.2:1, white on
  // vermillion 3.9:1.
  &.is-ok {
    background: #0072b2;
    color: #fff;
  }
  &.is-caution {
    background: #f0e442;
  }
  &.is-no {
    background: #d55e00;
    color: #fff;
  }
  &.is-na {
    background: #efedea;
  }
  &.is-strong {
    font-weight: 700;
  }
}
.verdict-legend .verdict {
  margin-right: 0.4rem;
}
.verdict-table {
  font-size: 0.85rem;

  th[scope='row'] {
    min-width: 11rem;
    line-height: 1.25;
  }
  td {
    padding-left: 0.2rem;
    padding-right: 0.2rem;
  }

  td {
    vertical-align: middle;
  }
  .verdict-group th {
    padding-top: 0.9rem;
    font-size: 0.72rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: $muted;
  }
}
.verdict-limit {
  white-space: nowrap;
}
.verdict-measure {
  display: block;
  margin-top: 0.2rem;
  font-family: 'IBM Plex Sans', sans-serif;
  font-size: 0.72rem;
  color: $muted;
}

.stat-tiles {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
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
