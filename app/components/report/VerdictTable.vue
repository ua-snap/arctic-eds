<template>
  <!--
    Climate-limit checks: each row a rated limit, with the API's verdict for
    every month and the season, under a legend of what the verdicts mean.
  -->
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
        {{
          caption
        }}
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
      <tbody>
        <tr v-for="item in items" :key="item.id">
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
</template>

<script setup>
import { formatNumber } from '~/utils/chart'
import { seasonMonths } from '~/utils/azcot'
import { verdictDefinitions } from '~/data/azcot'

defineProps({
  // For screen readers, e.g. "Vehicle checks by month".
  caption: String,
  // [{ id, name, limit: { value, units } | null, measure, verdicts:
  // { monthly: { oct, ..., mar }, seasonal } }]
  items: Array,
})

const verdictNames = { OK: 'OK', CAUTION: 'Caution', NO: 'No', 'N/A': 'N/A' }
const verdictLabel = verdict => verdictNames[verdict] ?? '—'
const verdictClass = verdict =>
  ({
    OK: 'is-ok',
    CAUTION: 'is-caution',
    NO: 'is-no',
  }[verdict] ?? 'is-na')

function limitText(item) {
  if (!item.limit) return 'No limit'
  return `${formatNumber(item.limit.value, 0)} ${item.limit.units}`
}
</script>

<style lang="scss" scoped>
$muted: #6b6866;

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
</style>
