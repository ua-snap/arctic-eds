<template>
  <section
    class="container is-max-desktop"
    aria-labelledby="sample-report-title"
  >
    <h2 id="sample-report-title" class="title is-3 is-size-4-mobile mb-5">
      Sample report: Fairbanks
    </h2>

    <!--
      A picture of a report summary, not live data: it fades out so it
      doesn't read as a working tool. The image is a screenshot of the
      Fairbanks report's summary (report/ReportSummary.vue) at 956px wide,
      its width on the page, so its text shows at body size; 2x for sharpness.
    -->
    <figure class="image sample-figure">
      <img
        :src="sampleReportImage"
        width="1912"
        height="1692"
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
// Show the top of the summary and fade the rest out. On phones the whole
// summary would be too small to read, so show its left side (parameters and
// shifts) at a readable size instead.
.sample-figure {
  max-height: 440px;
  overflow: hidden;
  // A thin frame marks it as a picture of a report, not part of this page.
  border: 1px solid var(--rule);
  mask-image: linear-gradient(to bottom, black 35%, transparent);

  @media screen and (max-width: 768px) {
    img {
      height: 280px;
      object-fit: cover;
      object-position: left top;
    }
  }
}
</style>
