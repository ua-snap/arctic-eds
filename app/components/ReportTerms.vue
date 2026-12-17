<template>
  <!--
    The terms people meet in a report, each with a short definition. Moved
    from the home page, where they read as too technical. Emissions
    scenario, downscaling and bias correction are left to the glossary's
    longer entries (and their anchors), so no term is defined twice.

    Shown in full, two to a row on wider screens. Bulma's fixed-grid
    counts columns from its own width: two, or one below 769px.
  -->
  <div class="fixed-grid has-1-cols-mobile">
    <dl class="grid is-column-gap-6 is-row-gap-2.5">
      <div v-for="concept in concepts" :key="concept.term">
        <dt class="has-text-weight-semibold">{{ concept.term }}</dt>
        <dd class="mt-1">{{ concept.definition }}</dd>
      </div>
    </dl>
  </div>
</template>

<script setup>
const concepts = [
  {
    term: 'Modeled baseline',
    definition:
      'The models’ simulation of the historical period. Projections are compared with it, rather than with weather-station records, which won’t match a grid cell exactly.',
  },
  {
    term: 'Projected shift',
    definition:
      'The future value minus the modeled baseline: how far a parameter is expected to move.',
  },
  {
    term: 'Range across models',
    definition:
      'The spread from the lowest to the highest projection. A wide range means the models disagree, which is worth designing around.',
  },
  {
    term: 'Grid cell',
    definition:
      'Values are averaged over an area, from about 0.5 to 12 km across depending on the dataset, so they describe the surrounding area rather than an exact point.',
  },
  {
    term: 'Return period',
    definition:
      'The average time between events of a given size. A 100-year storm has a 1% chance of happening in any year.',
  },
]
</script>
