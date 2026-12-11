<template>
  <div>
    <section class="section">
      <div class="container is-max-widescreen">
        <h1 class="title is-1 is-size-2-mobile is-spaced">
          Use scientific data to support engineering and landscape management in
          Alaska
        </h1>
        <p class="subtitle is-4">
          Enter a site to see how air temperature, freezing and thawing indexes,
          precipitation and permafrost are projected to change from the
          historical baseline.
        </p>
        <PlaceSearch class="hero-search" />
        <p class="mt-4">
          Try
          <template v-for="(place, index) in tryPlaces" :key="place.id">
            <NuxtLink :to="`/report/community/${place.id}#results`">{{
              place.name
            }}</NuxtLink
            ><span v-if="index < tryPlaces.length - 1" aria-hidden="true">
              ·
            </span>
          </template>
        </p>
      </div>
    </section>

    <section class="section home-band">
      <SampleReport />
    </section>

    <section class="section home-band">
      <ProjectTypes />
    </section>

    <section class="section home-band">
      <AboutArcticEds />
    </section>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import PlaceSearch from '~/components/PlaceSearch'
import SampleReport from '~/components/home/SampleReport'
import ProjectTypes from '~/components/home/ProjectTypes'
import AboutArcticEds from '~/components/home/AboutArcticEds'
import { tryPlaces } from '~/data/home'

// The page supplies its own Bulma sections (see layouts/default.vue).
definePageMeta({ bands: true })

const route = useRoute()
const router = useRouter()

onMounted(() => {
  // Switch back to clean URL after S3 redirect. Adapted from here:
  // https://via.studio/journal/hosting-a-reactjs-app-with-routing-on-aws-s3
  const path = (/#!(\/.*)$/.exec(route.fullPath) || [])[1]
  if (path) {
    router.push({ path: path })
  }
})
</script>

<style lang="scss" scoped>
// One centered column for the whole page: Bulma's is-max-widescreen
// container (1152px), wider than the 960px of the text pages so the sample
// report and project list have room, narrower than full width so the page
// doesn't spread to the screen edges. Text inside stays left-aligned to one
// edge; copy is held to 65ch by the global rule. Sections are split by a
// rule inside the column, not by alternating background bands. PlaceSearch
// sets its own width.
.hero-search {
  margin-top: 1.5rem;
}
.home-band {
  padding-top: 0;

  > :deep(.container) {
    padding-top: 3rem;
    border-top: 1px solid var(--rule);
  }
}
</style>
