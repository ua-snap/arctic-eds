<template>
  <!--
    The terms people meet in a report, each with a short definition. Moved
    as-is from the home page, where they read as too technical.
  -->
  <dl class="terms">
    <div v-for="concept in concepts" :key="concept.term">
      <dt class="has-text-weight-semibold">{{ concept.term }}</dt>
      <dd>{{ concept.definition }}</dd>
    </div>
  </dl>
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
    term: 'Emissions scenario',
    definition:
      'An assumed path for future greenhouse gas emissions. Reports use RCP 4.5 (lower), 6.0 and 8.5 (higher).',
  },
  {
    term: 'Downscaling',
    definition:
      'Turning coarse global model output into higher-resolution data, for more detail on local conditions.',
  },
  {
    term: 'Bias correction',
    definition:
      'Adjusting model output for its systematic errors, so it better matches observations.',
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

<style lang="scss" scoped>
// Definitions shown in full, two to a row on wider screens.
.terms {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem 3rem;

  dd {
    margin-top: 0.15rem;
  }

  @media screen and (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
