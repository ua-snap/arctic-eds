<template>
  <section
    class="container is-max-desktop"
    aria-labelledby="project-types-title"
  >
    <h2 id="project-types-title" class="title is-3 is-size-4-mobile mb-5">
      Start from your kind of project
    </h2>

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
// Two columns of plain entries, separated by rules rather than cards.
.project-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 3rem;

  li {
    padding: 1rem 0;
    border-top: 1px solid var(--rule);
  }
  p {
    margin-top: 0.25rem;
  }

  @media screen and (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
