<template>
  <div class="container is-max-desktop">
    <h1 class="title is-1 is-size-2-mobile mb-5">
      Guidance: using and interpreting Arctic-EDS data
    </h1>
    <div class="content prose">
      <h2>What is the Arctic-EDS?</h2>
      <p>
        The purpose of the Arctic Environmental and Engineering Data and Design
        Support System (Arctic-EDS) is to apply downscaled climate model output
        to existing engineering methods. The Arctic-EDS simplifies and
        centralizes the process of finding, selecting, extracting, and
        formatting downscaled climate model output for engineering applications.
      </p>
      <h2>Why use the Arctic-EDS?</h2>
      <p>
        Design standards relying solely on historical observations may assume
        that the climate is stationary, but an Arctic climate warming four times
        faster than the rest of the world (Rantanen et al., 2022) and numerous
        simulations of climate futures indicate that the past is no longer a
        reliable portrait of the conditions under which infrastructure will have
        to perform in the future. Moreover, historical data from climate
        stations is very limited. While actual historical datasets consisting of
        precise measurements for particular times and locations are preferred,
        such records are sparse for Alaska and the Arctic. Earth&rsquo;s climate
        processes are continuous in time and space, but measurements of
        Earth&rsquo;s climate are not.
      </p>
      <h2>Video walkthrough</h2>
      <figure>
        <iframe
          width="560"
          height="315"
          src="https://www.youtube.com/embed/_OCvLhlHQFQ?si=vcXw92WVJmx8H6Fn"
          title="Arctic-EDS walkthrough (YouTube video)"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
      </figure>
      <h2>How can I use the data in the Arctic-EDS?</h2>
      <ul>
        <li>
          Use data summaries to look for trends and change compared to model
          baselines. Minimum and maximum values show extremes&mdash;use these to
          establish the outliers. Use mean values to look for changes in general
          trends.
        </li>
        <li>Summarize data over 30-year eras, or decadally.</li>
        <li>
          Use multiple models and scenarios to gain insight into the range of
          possible futures.
        </li>
        <li>
          Read the referenced academic papers to better understand how the data
          are generated, how they can be applied, and limitations or
          considerations to their use.
        </li>
        <li>
          Take further steps with the data: perform additional downscaling or
          local bias-correction to point-based sensors.
        </li>
      </ul>
      <h2>What are the limitations of the Arctic-EDS?</h2>
      <ul>
        <li>
          <strong>Climate modeling is imperfect</strong>. Even the most
          sophisticated climate models cannot perfectly simulate the totality of
          the Earth&rsquo;s complex climate system.
        </li>
        <li>
          <strong>Different climate models use different assumptions</strong>.
          Each individual simulation represents choices regarding how to
          represent and compute Earth&rsquo;s climate system: these assumptions
          and parameterizations induce uncertainty and bias.
        </li>
        <li>
          <strong>Human behavior is unpredictable</strong>. Emissions scenarios
          called <i>representative concentration pathways</i> (RCPs) or
          <i> shared socioeconomic pathways </i> (SSPs) represent various social
          and economic futures and are used to parameterize climate simulations.
        </li>
        <li>
          <strong
            >Creating seamless gridded baseline datasets requires filling
            gaps</strong
          >. Interpolation and extrapolation based on the best available data
          and statistical algorithms are used to create climate &ldquo;maps
          without gaps&rdquo;&mdash;but this process is imperfect. Modeled
          baseline data are outputs from a statistical model, not local
          observational measurements.
        </li>
        <li>
          <strong
            >Modeled and interpolated data cannot be directly compared to
            observational historical data</strong
          >. Modeled and interpolated gridded data represent broader spatial
          extents (from 1 to 20 square kilometers) and incorporate variations in
          geography and altitude which won&rsquo;t align with point-based
          station data. See below for further guidance regarding bias correction
          to point-based observational data.
        </li>
        <li>
          <strong
            >Data are not available at extremely fine spatial scales</strong
          >. For example, modeled baseline data may represent a 12 km &times; 12
          km grid cell, not a single point. Variations in elevation and other
          geographic factors within the entire 144 km<sup>2</sup> area of the
          grid cell influence the value of that cell. Even with the best
          downscaling methods, climate models cannot capture all microclimate
          variability. For example, a small pond or hillock within a grid cell
          might experience permafrost conditions and dynamics not represented by
          the grid cell itself.
        </li>
        <li>
          <strong
            >Data are not available at extremely fine temporal scales</strong
          >. For example, estimates for extreme precipitation for a time period
          of less than one hour are not available in the Arctic-EDS because such
          short durations cannot be statistically validated.
        </li>
        <li>
          <strong
            >Incorporating downscaled climate model output to engineering
            applications introduces uncertainties</strong
          >
          when compared with engineering processes that rely solely on
          historical observation data.
        </li>
      </ul>

      <h2>How does Arctic-EDS regulate uncertainties?</h2>
      <ul>
        <li>
          The Arctic-EDS presents data from multiple climate models and multiple
          emissions scenarios to provide ensemble ranges and bounds for each
          type of variable.
        </li>
        <li>
          Each dataset includes details on its spatial and temporal scales.
        </li>
        <li>
          Data have been bias-corrected via the comparison of hindcast climate
          model simulations to historical conditions.
        </li>
      </ul>
      <h2>What is bias correction?</h2>
      <p>
        Bias correction is the process of mathematically scaling climate model
        outputs to account for their systematic errors in order to improve their
        performance with respect to a modeled baseline or to actual historical
        observations. Bias correction methods can be mathematically simple, e.g.
        subtraction via the delta method, or more complex, e.g. quantile mapping
        or machine learning models.
      </p>

      <p>
        No climate model or data processing technique entirely eliminates
        uncertainty, but bias correction can reduce mismatches between modeled
        baseline gridded data and measured historical point location data. Bias
        correction is applied to most downscaled climate model output.
      </p>
      <h3>What degree of bias correction is sufficient?</h3>
      <p>
        The ultimate precision of bias correction required depends on the
        application. In some use cases, additional bias correction beyond what
        is already present in the Arctic-EDS may be necessary to seamlessly
        transition from engineering practices based on actual historical data to
        techniques using downscaled climate model output. High precision bias
        correction is less important when the application focuses on trends
        rather than actual values. Precision is most important when the
        application requires thresholds or exceedance values, or in relation to
        extreme events.
      </p>

      <p>
        For example, if an engineering standard is based on mean annual
        temperature, a discrepancy between 6.0°C (measured historical) and 5.1°C
        (baseline modeled) may be less important if the projected modeled data
        have a warming trend of 1.0°C per decade leading to a mean annual
        temperature of 12.1°C by end of the time period relevant to the
        application. However, the same temperature discrepancy might yield an
        alarming divergence in values if the metric of interest is degree days
        above or below a particular threshold, or if the metric were dependent
        on a phase change such as permafrost thaw or dewpoint.
      </p>

      <p>
        In a hypothetical case in which cooling degree days above 25°C were
        calculated for a location in which the actual historical measured
        temperature was 25°C each day of the year, but the modeled baseline
        temperature was 26°C each day of the year, the annual cumulative sum of
        the former would yield a value of 0 degree days while the latter would
        yield a value of 365 degree days&mdash;showing how the interaction of
        thresholds can impact calculation and interpretation of climate model
        output.
      </p>
      <h2>What techniques can aid in using the Arctic-EDS?</h2>
      <p>
        Peer-reviewed frameworks exist for applying downscaled climate model
        output to engineering applications.
      </p>

      <p>Cook et al. (2017) propose a six step framework:</p>
      <ol>
        <li>
          define the existing design standard or application that relies on
          climate information
        </li>
        <li>
          understand the historical requirements for the existing standard and
          retrieve data
        </li>
        <li>
          appropriate climate model output based on requirements for the
          existing application
        </li>
        <li>account for climate model uncertainty and reliability</li>
        <li>
          incorporate climate model output into the required engineering format
        </li>
        <li>
          interpret the results and incorporate changes into design practice
        </li>
      </ol>

      <p>
        The Arctic-EDS can enhance and perhaps even fulfill steps within this
        framework via pre-selection of models and scenarios, bias correction,
        and uncertainty regulation&mdash;but it is not a turnkey solution. Each
        engineering application may require additional steps (additional bias
        correction or spatial/temporal downscaling) to appropriately interpret
        downscaled climate model outputs and apply them to a specific
        engineering design.
      </p>

      <p>
        Further tool updates will continue to refine and assist with techniques
        and guidance for data use. We suggest using multiple models, being
        transparent about assumptions, and assessing tradeoffs in risk,
        resiliency, performance, and costs while designing for low-regret,
        adaptability, and robustness.
      </p>
      <h2 id="modified-berggren-frost-depth">Modified Berggren frost depth</h2>
      <p>
        The frost depth section of the location report estimates how far frost
        reaches into the ground over one freezing season, using the modified
        Berggren (ModBerg) equation. Bianchini and Gonzalez (2012) describe its
        place in design: &ldquo;The calculation of frost depth is a fundamental
        step during the design and evaluation of pavement structures by the U.S.
        Department of Defense (DoD). The DoD uses the modified Berggren
        (ModBerg) equation to compute the frost penetration depth.&rdquo;
      </p>
      <p>
        The calculation follows the worked method in Unified Facilities Criteria
        (UFC) 3-130-06 (U.S. Army Corps of Engineers, 2004), as the
        <a
          href="https://github.com/ua-snap/ardac/blob/main/notebooks/content/frost_depth/Modified%20Berggren%20Frost%20Depth.ipynb"
          >ARDAC frost depth notebook</a
        >
        does. You supply the soil&rsquo;s dry unit weight, water content and
        thermal conductivity, the length of the freezing season, and the
        n-factors that convert air values to ground surface values. The report
        supplies the freezing index and mean annual air temperature for the
        place.
      </p>
      <h3>Assumptions</h3>
      <ul>
        <li>The ground is a single layer of homogeneous, isotropic soil.</li>
        <li>
          Heat flows in one dimension, and the whole soil mass is at its mean
          annual temperature before the freezing season starts.
        </li>
        <li>
          When the season starts, the surface temperature drops at once from the
          mean annual temperature to a fixed temperature below freezing, and it
          stays there for the whole season.
        </li>
        <li>Only frost depth is computed. Thaw depth isn&rsquo;t.</li>
      </ul>
      <h3>The λ coefficient</h3>
      <p>
        The coefficient λ accounts for temperature changes within the soil mass.
        It depends on the fusion parameter μ and the thermal ratio α. It is
        usually read from a chart, such as the one in Aldrich and Paynter
        (1966). Here it is computed from equation 2-33 in Aldrich and Paynter
        (1953) instead:
      </p>
      <p>λ = 1 / √(1 + μ(α + 0.5))</p>
      <p>
        This gives coefficients suited to high latitudes, where the thermal
        ratio is low. In more temperate climates it can overstate frost depth.
      </p>
      <h3>Comparison with PCASE</h3>
      <p>
        The Pavement-Transportation Computer Assisted Structural Engineering
        (PCASE) software solves the ModBerg equation numerically, so its depths
        differ from those of the UFC 3-130-06 method used here. Bianchini and
        Gonzalez (2012) discuss the differences.
      </p>
      <h3>How this tool differs from the ARDAC notebook</h3>
      <ul>
        <li>
          It uses the design freezing index, the mean of the coldest years in
          the period, instead of the mean freezing index. This follows UFC
          design practice and matches the design freezing index shown elsewhere
          in the report. Depth is computed for each model, and the report shows
          the median across models.
        </li>
        <li>
          The temperature n-factor scales how far the mean annual air
          temperature is from freezing: surface temperature = 32 + n &times;
          (air temperature &minus; 32), in °F. The notebook multiplies the °F
          value itself, which gives a different answer in °C and has no physical
          meaning.
        </li>
        <li>
          The temperature n-factor defaults to 1.0, which uses the mean annual
          air temperature as it is. The notebook uses 0.85. The freezing index
          n-factor keeps the notebook&rsquo;s default of 0.75.
        </li>
        <li>
          One freezing season length applies to the baseline and to every
          projection. Warming shortens the freezing season, so projected depths
          are approximate.
        </li>
        <li>
          Intermediate values aren&rsquo;t rounded. The notebook rounds at each
          step, so results can differ slightly from it.
        </li>
        <li>
          Mean annual air temperature comes from each model&rsquo;s own
          degree-day series: 32 °F + (thawing index &minus; freezing index)
          &divide; days in the year, averaged over the period. The separate
          temperature dataset the notebook uses comes from a different set of
          models, so its temperatures can&rsquo;t be paired with each
          model&rsquo;s freezing index.
        </li>
      </ul>
      <h3>References</h3>
      <div class="frost-depth-references">
        <p>
          Berggren, W. P. (1943). Prediction of temperature-distribution in
          frozen soils. <i>Transactions, American Geophysical Union</i>, 24(3),
          71.
          <a href="https://doi.org/10.1029/TR024i003p00071"
            >https://doi.org/10.1029/TR024i003p00071</a
          >
        </p>
        <p>
          Aldrich, H. P., &amp; Paynter, H. M. (1953).
          <i>Analytical studies of freezing and thawing of soils</i> (First
          Interim Technical Report 42). Arctic Construction and Frost Effects
          Laboratory, Corps of Engineers, U.S. Army.
        </p>
        <p>
          Aldrich, H. P., &amp; Paynter, H. M. (1966).
          <i>Depth of frost penetration in non-uniform soil</i> (Special Report
          104). U.S. Army Materiel Command, Cold Regions Research and
          Engineering Laboratory.
        </p>
        <p>
          Departments of the Army and the Air Force. (1988).
          <i
            >Arctic and subarctic construction: Calculation methods for
            determination of depths of freeze and thaw in soils</i
          >
          (TM 5-852-6 / AFR 88-19, Volume 6).
        </p>
        <p>
          U.S. Army Corps of Engineers. (2004).
          <i
            >Calculation methods for determination of depth of freeze and thaw
            in soil: Arctic and subarctic construction</i
          >
          (UFC 3-130-06).
          <a
            href="https://www.wbdg.org/FFC/DOD/UFC/INACTIVE/ufc_3_130_06_2004.pdf"
            >https://www.wbdg.org/FFC/DOD/UFC/INACTIVE/ufc_3_130_06_2004.pdf</a
          >
        </p>
        <p>
          Bianchini, A., &amp; Gonzalez, C. R. (2012).
          <i
            >Pavement-Transportation Computer Assisted Structural Engineering
            (PCASE) implementation of the modified Berggren (ModBerg) equation
            for computing the frost penetration depth within pavement
            structures</i
          >
          (ERDC/GSL TR-12-15). U.S. Army Engineer Research and Development
          Center, Geotechnical and Structures Laboratory.
          <a href="https://doi.org/10.21236/ADA559915"
            >https://doi.org/10.21236/ADA559915</a
          >
        </p>
        <p>
          Aldrich, H. P. (n.d.).
          <i>Frost penetration below highway and airfield pavements</i>, p. 26.
        </p>
      </div>
      <h2>References</h2>
      <p>
        Rantanen, M., Karpechko, A. Y., Lipponen, A., Nordling, K., Hyvärinen,
        O., Ruosteenoja, K., ... &amp; Laaksonen, A. (2022). The Arctic has
        warmed nearly four times faster than the globe since 1979.
        <i>Communications Earth &amp; Environment</i>, 3(1), 168.
        <a href="https://doi.org/10.1038/s43247-022-00498-3"
          >https://doi.org/10.1038/s43247-022-00498-3</a
        >
      </p>
      <p>
        Cook, L. M., Anderson, C. J., &amp; Samaras, C. (2017). Framework for
        incorporating downscaled climate output into existing engineering
        methods: Application to precipitation frequency curves.
        <i>Journal of Infrastructure Systems</i>, 23(4), 04017027.
        <a href="https://doi.org/10.1184/R1/5257867.v2"
          >https://doi.org/10.1184/R1/5257867.v2</a
        >
      </p>
    </div>
  </div>
</template>

<script setup>
useHead({ title: 'Guidance · Arctic-EDS' })
</script>
