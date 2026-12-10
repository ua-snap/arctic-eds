<template>
  <section
    class="container is-max-widescreen"
    aria-labelledby="sample-report-title"
  >
    <h2 id="sample-report-title" class="title is-3 is-size-4-mobile mb-5">
      Sample report: Fairbanks
    </h2>

    <!--
      A picture of a report summary, not live data: it fades out so it
      doesn't read as a working tool. The image is a screenshot of the
      Fairbanks report's summary (report/ReportSummary.vue) taken 1300px
      wide at 2x, where each row fits on one line, then shown smaller so
      most of the summary is in view (a zoomed-out preview, by request).
    -->
    <figure class="image sample-figure">
      <img
        :src="sampleReportImage"
        width="2600"
        height="1450"
        loading="lazy"
        alt="Sample report summary for Fairbanks, mid-century versus the 1980 to 2009 baseline: air temperature up 7.5°F (models range from up 4.7°F to up 10.0°F), freezing index down 26% (down 39% to down 13%), thawing index up 21% (up 8% to up 37%), heating degree days down 14% (down 22% to down 7%) and annual precipitation up 30% (up 18% to up 61%)."
      />
    </figure>

    <p class="is-size-5 has-text-weight-semibold">
      <NuxtLink :to="exampleSite.path">Open the full Fairbanks report</NuxtLink>
    </p>
  </section>
</template>

<script setup>
import sampleReportImage from '~/assets/images/sample-report.png'
import { exampleSite } from '~/data/home'
</script>

<style lang="scss" scoped>
// A zoomed-out preview, the column's full width: the frame shows the top
// 75% of the screenshot and
// fades out from 60%, so most of the summary reads before it fades. The
// aspect ratio is the image's 2600 × 1450 with 75% of its height. On a
// phone it's too small to read and just shows the shape of a report; the
// link under it opens the real one.
.sample-figure {
  aspect-ratio: 2600 / 1088;
  overflow: hidden;
  // A thin frame marks it as a picture of a report, not part of this page.
  border: 1px solid var(--rule);
  mask-image: linear-gradient(to bottom, black 80%, transparent);
}
</style>
