<template>
  <section
    class="container is-max-widescreen"
    aria-labelledby="project-types-title"
  >
    <h2 id="project-types-title" class="title is-3 is-size-4-mobile mb-4">
      Example project types and questions
    </h2>
    <p class="mb-5">
      Read about how the data found in this tool can inform a variety of
      infrastructure and activity planning in Alaska and the Arctic.
    </p>

    <ul class="project-list">
      <li v-for="topic in topics" :key="topic.slug">
        <NuxtLink
          :to="`/for/${topic.slug}`"
          class="is-size-5 has-text-weight-semibold"
          >{{ topic.name }}</NuxtLink
        >
        <p>{{ topic.questions[0].text }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { topics } from '~/data/topics'
</script>

<style lang="scss" scoped>
// Plain entries separated by rules rather than cards: the six topics as
// three columns of two rows on wide screens, two columns on tablets, one on
// phones.
.project-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 3rem;

  li {
    padding: 1rem 0;
    border-top: 1px solid var(--rule);
  }
  p {
    margin-top: 0.25rem;
  }

  @media screen and (max-width: 1023px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media screen and (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
