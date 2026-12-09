<template>
  <div class="container is-max-desktop">
    <h1 class="title is-1 is-size-2-mobile mb-5">About this tool</h1>
    <div class="content prose">
      <p>
        In the late 20th century, the need for accessible environmental
        information tailored to engineers and decision-makers led to the
        publication of the Environmental Atlas of Alaska. The publication
        compiled maps of the best data available at the time. The Atlas provided
        a well-organized overview of the physical characteristics of the state
        alongside its waters, sunlight, and general climate. This was paired
        with engineering requirements and guidelines, as well as a thorough
        bibliography.
      </p>
    </div>
    <div class="columns my-5">
      <div class="column">
        <img
          src="~/assets/images/atlas-cover.jpg"
          alt="Cover of the Environmental Atlas of Alaska, April 1978"
        />
        <p class="mt-2">The Environmental Atlas of Alaska, 1978.</p>
      </div>
      <div class="column">
        <img
          src="~/assets/images/heating_degree_days.png"
          alt="Two hand-drawn maps of Alaska from the 1978 atlas: heating degree days, and degree days below 0°F, with contour lines across the state"
        />
        <p class="mt-2">Its heating degree day maps.</p>
      </div>
    </div>
    <div class="content prose">
      <h2>The Atlas ages</h2>
      <p>
        Over time the Atlas&rsquo; shortcomings became clear. Data gaps
        frustrated engineers and planners not working along the state&rsquo;s
        road systems or rivers, and presented particular challenges to engineers
        in the far north and west. Complex topography, particularly in Southeast
        Alaska, also made coarse-scale maps imprecise. The data also assumed a
        steady climatic state while modern data tells a more detailed story, one
        of significant change.
      </p>
      <h2>A path forward</h2>
      <p>
        Alaska&rsquo;s infrastructure must be robust to support the economic,
        defense, and social needs of a state experiencing a changing climate.
        Arctic Environmental and Engineering Data and Design Support System
        (Arctic-EDS) was created to replace the aging Environmental Atlas of
        Alaska while addressing the old atlas&rsquo; shortcomings by providing
        finer scale data, filling data gaps, and incorporating climate
        projections. The Arctic-EDS provides easily obtainable, well-vetted, and
        reliable engineering and environmental data in a central website
        designed to meet the needs of engineering professionals.
      </p>
      <p>
        Improved historical data allows this site to provide a more detailed
        picture of Alaska&rsquo;s climate history. Modern climate science also
        allows the Arctic-EDS to make informed projections about the future of
        the state&rsquo;s climate over the lifespan of Alaska&rsquo;s
        infrastructure. Finally, the integration of functional modules, a data
        API, and Python notebooks allow for easy integration of Arctic-EDS data
        into modern engineering workflows relying on computer programs.
      </p>
      <p>
        The tool, built by the team at the University of Alaska Fairbanks
        Scenarios Network for Alaska + Arctic Planning, is under active
        development. The Arctic-EDS team comprises experts from the University
        of Alaska Fairbanks&rsquo; International Arctic Research Center and
        Department of Civil, Geological, and Environmental Engineering;
        alongside experts from the University of Alaska Anchorage; the Cold
        Regions Research and Engineering Laboratory; Neptune, Inc.; and Lawrence
        Berkeley National Laboratory.
      </p>
      <h2>Funding</h2>
      <p>
        Funding comes from the Environmental Security Technology Certification
        Program, an environmental technology demonstration and validation
        program of the United States Department of Defense. The team is grateful
        for ongoing support and feedback from the United States Army Corps of
        Engineers.
      </p>
      <h2>License</h2>
      <p>
        Unless otherwise specified by source providers, all data available
        through this tool is available under the
        <a href="https://creativecommons.org/licenses/by/4.0/"
          >Creative Commons Attribution 4.0 International license (CC BY 4.0)</a
        >.
      </p>

      <h2>Rasdaman raster database</h2>
      <p>
        This tool uses the
        <a href="http://www.rasdaman.org/">rasdaman</a> array database
        management system. This technology enables our team to store, analyze
        and visualize the 5+ TB of climate data that are presented through this
        interface. We wish to thank the rasdaman project and team for their
        inspiration and support, and for providing this important innovation in
        data technology.
      </p>
      <p>
        Baumann, P. (2018). <i>rasdaman: raster data manager</i> (9.5.0).
        Zenodo.
        <a href="https://doi.org/10.5281/zenodo.1163021"
          >https://doi.org/10.5281/zenodo.1163021</a
        >
      </p>
    </div>
  </div>
</template>

<script setup>
useHead({ title: 'About · Arctic-EDS' })
</script>
