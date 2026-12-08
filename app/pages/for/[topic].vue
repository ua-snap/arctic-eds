<template>
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <ul>
        <li><NuxtLink to="/">Home</NuxtLink></li>
        <li class="is-active">
          <a aria-current="page">{{ topic.name }}</a>
        </li>
      </ul>
    </nav>

    <header class="mb-6">
      <h1 class="title is-1 is-size-2-mobile is-spaced">
        {{ topic.name }}
      </h1>
      <p class="subtitle is-4">{{ topic.intro }}</p>
    </header>

    <!-- The way into the report, through this topic. -->
    <section id="site-search" class="mb-6" aria-labelledby="site-search-title">
      <h2 id="site-search-title" class="title is-4">
        Get a report for your site
      </h2>
      <PlaceSearch :lens="topic.slug" />
      <p class="mt-3">
        Try
        <template v-for="(place, index) in tryPlaces" :key="place.id">
          <NuxtLink
            :to="{
              path: `/report/community/${place.id}`,
              query: { for: topic.slug },
              hash: '#results',
            }"
            >{{ place.name }}</NuxtLink
          ><span v-if="index < tryPlaces.length - 1" aria-hidden="true">
            ·
          </span>
        </template>
      </p>
    </section>

    <section class="mb-6" aria-labelledby="questions-title">
      <h2 id="questions-title" class="title is-4">
        Questions a report can answer
      </h2>
      <ul class="topic-list">
        <li v-for="question in topic.questions" :key="question.text">
          <p class="is-size-5">{{ question.text }}</p>
          <p>
            Answered by:
            {{ question.datasets.map(key => datasets[key].name).join(', ') }}
          </p>
        </li>
      </ul>
    </section>

    <section class="mb-6" aria-labelledby="datasets-title">
      <h2 id="datasets-title" class="title is-4">Datasets</h2>
      <dl class="topic-list">
        <div v-for="key in topic.datasets" :key="key">
          <dt class="is-size-5 has-text-weight-semibold">
            {{ datasets[key].name }}
          </dt>
          <dd>{{ datasets[key].what }}</dd>
          <dd class="mt-1">
            {{ datasets[key].detail }}
          </dd>
        </div>
      </dl>
      <p class="mt-4">
        Every report also includes the other datasets.
        <NuxtLink to="/data-sources">See all data sources</NuxtLink>.
      </p>
    </section>

    <section aria-labelledby="other-topics-title">
      <h2 id="other-topics-title" class="title is-4">Other kinds of work</h2>
      <ul class="is-flex is-flex-wrap-wrap">
        <li
          v-for="other in otherTopics"
          :key="other.slug"
          class="mr-5 mb-2 has-text-weight-semibold"
        >
          <NuxtLink :to="`/for/${other.slug}`">{{ other.name }}</NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import PlaceSearch from '~/components/PlaceSearch'
import { tryPlaces } from '~/data/home'
import { datasets, findTopic, topics } from '~/data/topics'

const route = useRoute()

const topic = computed(() => findTopic(route.params.topic))
if (!topic.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found' })
}

const otherTopics = computed(() =>
  topics.filter(other => other.slug !== topic.value.slug)
)

useHead(() => ({
  title: `${topic.value.name} · Arctic-EDS`,
}))
</script>

<style lang="scss" scoped>
// Questions and datasets as a single column of entries split by rules,
// kept to a readable width.
.topic-list {
  max-width: 50em;

  > li,
  > div {
    padding: 1rem 0;
    border-top: 1px solid var(--rule);
  }
}
</style>
