<template>
  <!-- Shown when the report was opened from a topic page (?for=<slug>). -->
  <aside v-if="topic" class="report-lens" aria-label="Start here">
    <p>
      For <strong>{{ topic.name.toLowerCase() }}</strong
      >, start with
      <template v-for="(key, index) in topic.datasets" :key="key">
        <a :href="`#${datasets[key].section}`">{{ datasets[key].name }}</a
        >{{ separator(index) }}
      </template>
    </p>
    <p class="mt-1">
      <NuxtLink :to="`/for/${topic.slug}`"
        >More {{ topic.name.toLowerCase() }} questions</NuxtLink
      >
    </p>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { datasets, findTopic } from '~/data/topics'

const route = useRoute()
const topic = computed(() => findTopic(route.query.for))

// Commas between the links, "and" before the last, a period after it.
function separator(index) {
  const count = topic.value.datasets.length
  if (index === count - 1) return '.'
  if (index === count - 2) return ' and '
  return ', '
}
</script>

<style lang="scss" scoped>
// A note in the margin of the report, marked with a rule, not a tinted box.
.report-lens {
  margin: 1.5rem 0 0.5rem;
  padding-left: 1rem;
  border-left: 3px solid var(--ink);
}
</style>
