<template>
  <div class="container is-max-desktop">
    <h1 class="title is-1 is-size-2-mobile mb-5">Data sources</h1>
    <div class="content prose">
      <p>
        Every Arctic-EDS report draws on the datasets below. Each has a page
        with its facts, maps, cautions, citations and downloads; open one from a
        report to see the grid cell around your site.
      </p>

      <h2>Data API</h2>
      <p>
        The data in every report is also available as JSON or CSV from the
        <a href="https://earthmaps.io">SNAP Data API</a>, for use in your own
        scripts and models.
      </p>

      <h2>Datasets</h2>
      <dl class="source-list">
        <template v-for="dataset in datasets" :key="dataset.slug">
          <dt>
            <NuxtLink
              :to="`/data/${dataset.slug}`"
              class="has-text-weight-semibold"
              >{{ dataset.title }}</NuxtLink
            >
          </dt>
          <dd>{{ dataset.authors }} · {{ dataset.cell.label }} grid</dd>
          <dd v-if="dataset.sources.length">
            Metadata and source data downloads:
            <ul>
              <li v-for="source in dataset.sources" :key="source.href">
                <a :href="source.href">{{ source.label }}</a>
              </li>
            </ul>
          </dd>
        </template>
      </dl>
    </div>
  </div>
</template>

<script setup>
import { datasets } from '~/data/datasets'

useHead({ title: 'Data sources · Arctic-EDS' })
</script>

<style lang="scss" scoped>
// Datasets split by rules, each with its metadata and downloads under it.
.source-list {
  dt {
    padding-top: 1rem;
    border-top: 1px solid var(--rule);

    &:not(:first-child) {
      margin-top: 1rem;
    }
  }
  dd {
    margin-inline-start: 0;
    margin-top: 0.25rem;
  }
}
</style>
