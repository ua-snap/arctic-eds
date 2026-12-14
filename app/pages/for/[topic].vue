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
      <!--
        Each question, then the datasets that answer it. The column labels
        are for sighted readers on wide screens; screen readers get
        "Answered by" in each answer instead.
      -->
      <div class="question-labels" aria-hidden="true">
        <span>Question</span><span>Answered by</span>
      </div>
      <dl class="question-list">
        <div v-for="question in topic.questions" :key="question.text">
          <dt class="has-text-weight-semibold">{{ question.text }}</dt>
          <dd>
            <span class="question-answered">Answered by: </span>
            <template v-for="(key, index) in question.datasets" :key="key"
              ><NuxtLink :to="`/data/${datasets[key].dataset}`">{{
                datasets[key].name
              }}</NuxtLink
              ><template v-if="index < question.datasets.length - 1"
                >,
              </template></template
            >
          </dd>
        </div>
      </dl>
    </section>

    <section class="mb-6" aria-labelledby="datasets-title">
      <h2 id="datasets-title" class="title is-4">Datasets</h2>
      <dl class="topic-list">
        <div v-for="key in topic.datasets" :key="key">
          <dt class="is-size-5 has-text-weight-semibold">
            <NuxtLink :to="`/data/${datasets[key].dataset}`">{{
              datasets[key].name
            }}</NuxtLink>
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
// Questions in semibold down the left, the datasets that answer each one
// beside it, so the questions scan as one column and the answers as
// another, under one row of column labels. Whitespace between entries, no
// rules or bars. Phones stack them, the answer indented under its question,
// and show "Answered by" inline instead of the labels.
.question-labels,
.question-list > div {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  column-gap: 2.5rem;
  align-items: baseline;
  max-width: 60rem;
}
.question-labels {
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--rule-strong);
}
.question-list > div + div {
  margin-top: 1.25rem;
}
// Read out, not shown, where the column label is visible.
@media screen and (min-width: 769px) {
  .question-answered {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

@media screen and (max-width: 768px) {
  .question-labels {
    display: none;
  }
  .question-list {
    > div {
      grid-template-columns: minmax(0, 1fr);
    }
    dd {
      margin-top: 0.25rem;
      padding-left: 1.25rem;
    }
  }
}

// Datasets: a single column of entries split by rules.
.topic-list {
  > div {
    padding: 1rem 0;
    border-top: 1px solid var(--rule);
  }
}
</style>
