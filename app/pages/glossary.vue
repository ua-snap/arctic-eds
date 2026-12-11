<template>
  <div class="container is-max-desktop">
    <h1 class="title is-1 is-size-2-mobile mb-5">Glossary</h1>

    <h2 id="terms-used-in-reports" class="title is-3 is-size-4-mobile mb-5">
      Terms used in reports
    </h2>
    <ReportTerms class="mb-6" />

    <h2 id="more-terms" class="title is-3 is-size-4-mobile mb-5">More terms</h2>
    <div class="content prose">
      <dl class="glossary">
        <dt id="bias_correction" class="has-text-weight-semibold">
          Bias correction
        </dt>
        <dd>
          Bias correction is the process of mathematically scaling climate model
          outputs to account for their systematic errors, in order to improve
          their fitting to observations. Bias correction methods can be
          mathematically simple, e.g. subtraction, or more complex, e.g. fitting
          statistical curves. No climate model or data processing technique can
          entirely eliminate uncertainty, but bias correction can help reduce
          mismatches between modeled gridded data and measured historical data
          for point locations. Bias correction is applied to most modeled
          climate data.
        </dd>
        <dt id="downscaling" class="has-text-weight-semibold">Downscaling</dt>
        <dd>
          Downscaling is a collection of methods which can transform
          lower-resolution (coarser, more pixelated) datasets into
          higher-resolution products. This is useful for providing increased
          detail on local conditions. Downscaling techniques can be divided into
          two broad categories: dynamical and statistical.

          <dl>
            <dt id="dynamical-downscaling" class="has-text-weight-semibold">
              Dynamical downscaling
            </dt>
            <dd>
              Dynamical downscaling involves setting up boundary conditions for
              a region using a relatively coarse Global Climate Model (GCM),
              then creating a higher resolution regional model based on physical
              principles. This method is computationally intensive.
            </dd>
            <dt id="statistical-downscaling" class="has-text-weight-semibold">
              Statistical downscaling
            </dt>
            <dd>
              Statistical downscaling involves defining a mathematical
              relationship between historic observed climate data and the output
              of GCMs or other climate models for the same time period, then
              using this relationship to create future projections.
            </dd>
          </dl>
        </dd>

        <dt id="emissions-scenario" class="has-text-weight-semibold">
          Emissions scenario
        </dt>
        <dd>
          Emission scenarios reflect plausible future human greenhouse gas and
          other aerosol emissions. In the past, the Intergovernmental Panel on
          Climate Change (IPCC) referenced emission scenarios when describing
          possible pathways for climate change. Later, Representative
          Concentration Pathways (RCPs) were designed to help climate modelers
          connect emissions trajectories with Radiative Forcing values. The
          RCP4.5 scenario represented a future with fewer increases to
          emissions, and the RCP8.5 scenario represented a future with greater
          global emissions. RCP6.0 was a middle-of-the-road scenario. Today, the
          scenarios used by the IPCC are known as Shared Socio-economic
          Pathways, or SSPs. SSPs include information about demographics and
          policy, which underlie each scenario.
        </dd>
        <dt id="exceedance-probability" class="has-text-weight-semibold">
          Exceedance probability
        </dt>
        <dd>
          Exceedance probability is the statistically determined probability
          that a certain value will be exceeded in a specified future time
          period. In hydrology, the exceedance probability is the inverse of the
          annual recurrence interval, return interval, or return period.
        </dd>
        <dt id="gcm" class="has-text-weight-semibold">
          Global climate model (GCM)
        </dt>
        <dd>
          A global climate model (GCM) is a mathematical representation of the
          interactions and energy balance among Earth’s atmosphere, land
          surface, ocean, and sea ice. Climate models divide the globe into a
          three-dimensional grid of cells that interact with one another as a
          coupled system. Outputs from GCMs provide long-term climate
          projections.
        </dd>
        <dt id="gridded_dataset" class="has-text-weight-semibold">
          Gridded dataset
        </dt>
        <dd>
          A gridded dataset is a continuous grid-based representation of a
          variable (e.g. temperature) in two dimensions (e.g. latitude and
          longitude). In contrast, point datasets or line (vector) datasets
          offer values for only a subset of possible locations (e.g. cities,
          rivers, or roads). Gridded datasets may be low-resolution (large grid
          cells) or high-resolution, but do not have data gaps or
          discontinuities. If gridded datasets are created from point or vector
          datasets, mathematical interpolation and modeling is required.
        </dd>

        <dt id="reanalysis" class="has-text-weight-semibold">Reanalysis</dt>
        <dd>
          Climate reanalyses combine past weather observations with models to
          generate time series of climate variables. ERA5 is the latest climate
          reanalysis produced by the European Centre for Medium-Range Weather
          Forecasts (ECMWF). It provides hourly data on multiple parameters,
          with estimates of uncertainty.
        </dd>
      </dl>
    </div>
  </div>
</template>

<script setup>
import ReportTerms from '~/components/ReportTerms'

useHead({ title: 'Glossary · Arctic-EDS' })
</script>

<style lang="scss" scoped>
// One entry after another, split by rules, with no indent. Sub-terms
// (dynamical and statistical downscaling) keep a small indent under their
// parent term.
.glossary {
  > dt {
    margin-top: 1.5rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--rule);

    &:first-child {
      margin-top: 0;
      padding-top: 0;
      border-top: 0;
    }
  }
  > dd {
    margin-inline-start: 0;
  }
  dl {
    margin-top: 1rem;
    padding-left: 1.25rem;
    border-left: 1px solid var(--rule);

    dt:not(:first-child) {
      margin-top: 1rem;
    }
    dd {
      margin-inline-start: 0;
    }
  }
}
</style>
