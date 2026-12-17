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

    <!--
      Plain entries separated by space rather than cards: the six topics in
      three columns of two rows on wide screens, two columns on tablets, one
      on phones. Bulma's grid fits as many 16.5rem columns as there's room
      for. (Its fixed-grid counts columns from the grid's own width, so in
      this column it would drop to two at 1024px and one at 768px.)
    -->
    <ul class="grid is-col-min-11 is-column-gap-6 is-row-gap-0">
      <li v-for="topic in topics" :key="topic.slug" class="py-4">
        <NuxtLink
          :to="`/for/${topic.slug}`"
          class="is-size-5 has-text-weight-semibold"
          >{{ topic.name }}</NuxtLink
        >
        <p class="mt-1">{{ topic.questions[0].text }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { topics } from '~/data/topics'
</script>
