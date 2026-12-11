// The datasets behind the report, one per report section. Each has a page
// of its own at /data/<slug> (pages/data/[dataset].vue), which carries the
// detail the report's sidebar leaves out: facts, cautions, maps, sources
// and citations. The report's sidebar (components/report/DataPanel.vue)
// shows only the title, the CSV download and the grid size.

import {
  bieniek2022,
  littell2018,
  marchenko2008,
  mcafee2013,
  mizukami2022,
  mizukami2022Data,
  walsh2018,
} from '~/data/references'

const catalog =
  'https://catalog.snap.uaf.edu/geonetwork/srv/eng/catalog.search#/metadata/'

export const contactEmail = 'uaf-snap-data-tools@alaska.edu'

const ardac = path => `https://ua-snap.github.io/ardac/lab?path=${path}`

const calculations = {
  frostDepth: {
    label: 'Frost depth (Modified Berggren)',
    href: ardac('frost_depth%2FModified+Berggren+Frost+Depth.ipynb'),
  },
  designFreezingIndex: {
    label: 'Design freezing index',
    // Linked with "lab/", as before; the other notebooks use "lab".
    href: 'https://ua-snap.github.io/ardac/lab/?path=design_freezing_index%2Fdesign_freezing_index_module.ipynb',
  },
  designThawingIndex: {
    label: 'Design thawing index',
    href: ardac('design_thawing_index%2Fdesign_thawing_index_module.ipynb'),
  },
  designDischarge: {
    label: 'Design discharge',
    href: ardac('design_discharge%2Fdesign_discharge.ipynb'),
  },
}

const fiveModels =
  '5 GCMs: NCAR CCSM4, GFDL CM3, GISS E2-R, MRI CGCM3, IPSL CM5A-LR'
const nineModels =
  '9 GCMs chosen to bracket cooler/hotter and drier/wetter futures'

export const datasets = [
  {
    slug: 'air-temperature',
    section: 'temperature',
    title: 'Downscaled monthly air temperature',
    authors: 'Walsh, Bhatt, Littell et al. (2018)',
    summary:
      'Monthly minimum, mean and maximum air temperature for Alaska, from 1901 to 2100, downscaled from global climate models to a 2 km grid.',
    cell: { label: '2 km', meters: 2000 },
    downloads: [{ endpoint: 'tas2km/point' }],
    note: 'Monthly min / mean / max for 1901–2015 and 2006–2100, every model and scenario · CSV, ~363 kB, metric units',
    facts: [
      ['Models', fiveModels],
      ['Scenarios', 'RCP 4.5, 6.0, 8.5 (CMIP5)'],
      ['Baseline', 'CRU TS 4.0, 1901–2015'],
      ['Grid', '2 km'],
      [
        'Method',
        'Statistical downscaling, delta method to a PRISM 1961–1990 climatology',
      ],
    ],
    cautions: [
      'Each value covers a 2 km grid cell. Valley floors under winter inversions can be much colder than the cell, and ridgetops warmer.',
      'The report shows the average of 5 models. Download the CSV to see each model; the spread between them is part of the answer.',
      'The baseline is modeled, so it won’t match a nearby weather station exactly. Compare projections with the modeled baseline, not with station records.',
      'The delta method shifts a fixed historical pattern by each model’s change. It doesn’t add local weather detail the models don’t have.',
    ],
    calculations: [calculations.frostDepth],
    sources: [
      {
        label: 'Historical Monthly and Derived Temperature Products',
        href: catalog + '3b2b24ff-4916-4d92-95b7-c6b2fcefd381',
      },
      {
        label: 'Projected Monthly and Derived Temperature Products',
        href: catalog + 'ba834996-ad15-4785-9b43-ef2af86a5ad9',
      },
    ],
    references: [walsh2018],
    layers: [
      {
        id: 'historical_era_annual_mean_temp',
        label: '1980–2009',
        caption: 'Mean annual temperature, modeled baseline, 1980–2009',
      },
      {
        id: 'midcentury_era_annual_mean_temp',
        label: '2040–2069',
        caption:
          'Mean annual temperature, projected for 2040–2069, NCAR CCSM4, RCP 8.5',
      },
    ],
  },
  {
    slug: 'degree-days',
    section: 'temperature-indices',
    title: 'Freezing index, thawing index and heating degree days',
    authors: 'Mizukami, Newman, Littell et al. (2022)',
    summary:
      'Annual degree-day totals for every year from 1980 to 2099, per model, from daily temperature downscaled to a 12 km grid.',
    cell: { label: '12 km', meters: 12000 },
    downloads: [
      { endpoint: 'degree_days/freezing_index', label: 'Freezing index CSV' },
      { endpoint: 'degree_days/thawing_index', label: 'Thawing index CSV' },
      {
        endpoint: 'degree_days/heating',
        label: 'Heating degree days CSV',
      },
    ],
    note: 'Annual values per model, 1980–2099 · one CSV per index, ~73 kB each, °F·days',
    facts: [
      ['Models', nineModels],
      ['Scenarios', 'RCP 4.5, 8.5 (CMIP5)'],
      ['Baseline', 'Daymet, 1980–2009'],
      ['Grid', '12 km'],
      ['Method', 'Bias-corrected spatial disaggregation (BCSD)'],
    ],
    cautions: [
      'One 12 km cell covers about 144 km², so the ridges, valleys and lakes inside it are averaged together.',
      'Each year in the CSV is one model’s simulated year, not a forecast for that calendar year. Compare 30-year periods, not single years.',
      'The 9 models were picked to span cooler, hotter, drier and wetter futures. Design to the spread, not only the average.',
    ],
    calculations: [
      calculations.designFreezingIndex,
      calculations.designThawingIndex,
      calculations.frostDepth,
    ],
    sources: [
      {
        label:
          'Degree Days: Freezing Index, Thawing Index, Heating Degree Days',
        href: catalog + 'f9831074-cd3f-4c06-8601-687bd2911b7e',
      },
    ],
    references: [mizukami2022, mizukami2022Data],
    layers: [],
  },
  {
    slug: 'precipitation-frequency',
    section: 'precipitation-frequency',
    title: 'Annual maximum precipitation projections',
    authors: 'Bieniek, Walsh, Fresco et al. (2022)',
    summary:
      'Rainfall depth for durations from 60 minutes to 60 days at 2- to 1,000-year return periods, projected to 2099 and adjusted to NOAA Atlas 14.',
    cell: { label: '481 m', meters: 481 },
    downloads: [{ endpoint: 'precipitation/frequency/point' }],
    note: 'Depth by duration × return period, per model and era, with 95% confidence intervals · CSV',
    facts: [
      ['Models', 'GFDL CM3, NCAR CCSM4'],
      ['Scenario', 'RCP 8.5 (CMIP5)'],
      ['Baseline', 'NOAA Atlas 14, Vol. 7 (Alaska)'],
      ['Grid', '481 m'],
      ['Method', 'WRF dynamical downscaling, then delta method to Atlas 14'],
      ['Coverage', '60 min–60 days; 2- to 1,000-year return periods'],
    ],
    cautions: [
      'Only 2 models and one scenario, RCP 8.5. Read the range between them as the least the future could vary, not the whole uncertainty.',
      'Use the 95% confidence intervals. They widen a lot at the 500- and 1,000-year return periods.',
      'Changes come from the climate models; the baseline depths are NOAA Atlas 14’s, so they match Atlas 14 at this point.',
      'Durations under 60 minutes aren’t available: they can’t be statistically validated.',
    ],
    calculations: [calculations.designDischarge],
    sources: [
      {
        label: 'Annual maximum precipitation projections for Alaska',
        href: catalog + '304b6d89-961e-417d-b6ba-4139c7fe5ff6',
      },
      {
        label: 'Methods report (PDF)',
        href: 'https://uaf-snap.org/wp-content/uploads/2021/05/dot-precip_FINAL-REPORT_20210526.pdf',
      },
    ],
    references: [bieniek2022],
    layers: [],
  },
  {
    slug: 'permafrost',
    section: 'permafrost',
    title: 'GIPL permafrost model output',
    authors: 'Marchenko, Romanovsky and Tipenko (2008)',
    summary:
      'Simulated ground temperature at depths to 5 m, the top and base of permafrost, and talik thickness, for every year from 2021 to 2100 on a 1 km grid.',
    cell: { label: '1 km', meters: 1000 },
    downloads: [{ endpoint: 'permafrost/point' }],
    note: 'Annual ground temperature at 7 depths, permafrost top and base, talik thickness, per model and scenario · CSV, ~48 kB, metric units',
    facts: [
      ['Model', 'GIPL 2.0 permafrost model (UAF Geophysical Institute)'],
      ['Driven by', 'GFDL CM3, NCAR CCSM4, 5-model average'],
      ['Scenarios', 'RCP 4.5, 8.5 (CMIP5)'],
      ['Years', '2021–2100'],
      ['Grid', '1 km'],
    ],
    cautions: [
      'The model gives each 1 km cell one set of soil, vegetation and snow properties. Ground ice, organic layers, drainage and disturbance at your site can change the answer a lot.',
      'Use it to judge the trend and the risk, not in place of a geotechnical investigation.',
      'It is driven by 2 models and a 5-model average, so it shows less spread than the real uncertainty.',
    ],
    calculations: [],
    sources: [
      {
        label: 'GIPL Permafrost Model Output',
        href: catalog + 'c24a957b-8a56-40bf-bc09-43a567182d36',
      },
    ],
    references: [marchenko2008],
    layers: [
      {
        id: 'gipl_magt_1m_2021_2050',
        label: '2021–2050',
        caption:
          'Mean annual ground temperature at 1 m, 2021–2050, 5-model average, RCP 8.5',
      },
      {
        id: 'gipl_magt_1m_2071_2100',
        label: '2071–2100',
        caption:
          'Mean annual ground temperature at 1 m, 2071–2100, 5-model average, RCP 8.5',
      },
    ],
  },
  {
    slug: 'precipitation',
    section: 'annual-precipitation',
    title: 'Downscaled monthly precipitation',
    authors: 'Walsh, Bhatt, Littell et al. (2018)',
    summary:
      'Monthly and annual precipitation for Alaska, from 1901 to 2100, downscaled from global climate models to a 2 km grid.',
    cell: { label: '2 km', meters: 2000 },
    downloads: [{ endpoint: 'precipitation' }],
    note: 'Annual totals for 1901–2015 and 2010–2099, every model and scenario · CSV, ~42 kB, metric units',
    facts: [
      ['Models', fiveModels],
      ['Scenarios', 'RCP 4.5, 6.0, 8.5 (CMIP5)'],
      ['Baseline', 'CRU TS 4.0, 1901–2015'],
      ['Grid', '2 km'],
      [
        'Method',
        'Statistical downscaling, delta method to a PRISM 1961–1990 climatology',
      ],
    ],
    cautions: [
      'Precipitation changes over short distances, most of all in the mountains. A 2 km cell can differ from a gauge a few kilometers away.',
      'Annual totals swing a lot from year to year. Compare the means of 30-year periods.',
      'The models disagree more on precipitation than on temperature. Check the minimum and maximum across models, not only the mean.',
    ],
    calculations: [],
    sources: [
      {
        label: 'Historical Monthly and Derived Precipitation Products',
        href: catalog + '9eeef879-42ee-4bbe-a54e-435716ad0c90',
      },
      {
        label: 'Projected Monthly and Derived Precipitation Products',
        href: catalog + 'f44595c8-5384-4c02-9ab4-f7a9c43e92eb',
      },
    ],
    references: [walsh2018],
    layers: [
      {
        id: 'historical_era_precip',
        label: '1980–2009',
        caption: 'Total annual precipitation, modeled baseline, 1980–2009',
      },
      {
        id: 'midcentury_era_precip',
        label: '2040–2069',
        caption:
          'Total annual precipitation, projected for 2040–2069, NCAR CCSM4, RCP 8.5',
      },
    ],
  },
  {
    slug: 'snowfall',
    section: 'snowfall',
    title: 'Snowfall water equivalent',
    authors:
      'McAfee, Walsh and Rupp (2013); Littell, McAfee and Hayward (2018)',
    summary:
      'Decadal averages of monthly snowfall, as water equivalent, from 1910 to 2099 on a 771 m grid.',
    cell: { label: '771 m', meters: 771 },
    downloads: [{ endpoint: 'snow/snowfallequivalent' }],
    note: 'Decadal means of annual snowfall water equivalent, 1910–2099, every model and scenario · CSV, ~5 kB, metric units',
    facts: [
      ['Models', fiveModels],
      ['Scenarios', 'RCP 4.5, 6.0, 8.5 (CMIP5)'],
      ['Baseline', 'CRU TS 3.1, 1910–2009'],
      ['Grid', '771 m'],
      [
        'Method',
        'Snow-day fraction × precipitation, delta method to a PRISM 1971–2000 climatology',
      ],
    ],
    cautions: [
      'Snowfall water equivalent is the depth of the snow once melted, not the depth of snow on the ground. Fresh snow is often ten times deeper.',
      'It splits precipitation into rain and snow by temperature. It isn’t a snowpack model, so it doesn’t include melt, drifting or settling.',
      'Values are decadal means, which smooth out the big snow years that drive design loads.',
    ],
    calculations: [],
    sources: [
      {
        label: 'Historical Decadal Averages of Monthly Snowfall Equivalent',
        href: catalog + '557db5d5-dbeb-470a-a9c4-b80d78aa8668',
      },
      {
        label: 'Projected Decadal Averages of Monthly Snowfall Equivalent',
        href: catalog + '7c0c1a65-794e-4770-aa72-4628d357808e',
      },
    ],
    references: [mcafee2013, littell2018],
    layers: [
      {
        id: 'historical_mean_annual_snowfall',
        label: '1910–1919',
        caption: 'Total annual snowfall, modeled baseline, 1910–1919',
      },
      {
        id: 'future_mean_annual_snowfall',
        label: '2090–2099',
        caption:
          'Total annual snowfall, projected for 2090–2099, NCAR CCSM4, RCP 8.5',
      },
    ],
  },
  {
    slug: 'hydrology',
    section: 'hydrology',
    title: 'VIC hydrologic model output',
    authors: 'Mizukami, Newman, Littell et al. (2022)',
    summary:
      'Decadal averages of monthly runoff, snowmelt, snowpack, evapotranspiration and soil moisture, from 1950 to 2099 on a 12 km grid.',
    cell: { label: '12 km', meters: 12000 },
    downloads: [{ endpoint: 'hydrology/point' }],
    note: 'Decadal averages of monthly runoff, evapotranspiration, snowmelt, snow and ice water equivalent, soil moisture in 3 layers, precipitation and temperature, 1950–2099, per model and scenario · CSV, ~235 kB, metric units',
    facts: [
      ['Model', 'Variable Infiltration Capacity (VIC) hydrologic model'],
      ['Driven by', nineModels],
      ['Scenarios', 'RCP 4.5, 8.5 (CMIP5)'],
      ['Baseline', 'Daymet, 1950–2009 (modeled)'],
      ['Grid', '12 km'],
      ['Method', 'Bias-corrected spatial disaggregation (BCSD)'],
    ],
    cautions: [
      'Runoff is the water leaving this 12 km cell, not the flow in a stream. It isn’t routed down the river network, so it doesn’t include water from upstream.',
      'Decadal averages of monthly values smooth out single floods. Don’t use them for peak-flow design.',
      'One cell covers about 144 km², so its soils, slopes and vegetation are averaged together.',
    ],
    calculations: [],
    sources: [
      {
        label:
          'Alaska VIC Hydrologic Model Output (1950–2099): Decadal Averages of Monthly Summaries',
        href: catalog + '2610188c-aa38-4f47-8987-b36ec72cdd0d',
      },
    ],
    references: [mizukami2022Data, mizukami2022],
    layers: [],
  },
]

export function findDataset(slug) {
  return datasets.find(dataset => dataset.slug === slug)
}

// A cell's width and area in words, for sentences, where units are spelled
// out: "2 kilometers", "about 4 square kilometers". Areas under 10 km² keep
// two significant figures.
export function cellWidthText(cell) {
  const km = cell.meters / 1000
  if (km >= 1) return `${km} kilometer${km == 1 ? '' : 's'}`
  return `${cell.meters} meters`
}
export function cellAreaText(cell) {
  const km2 = (cell.meters / 1000) ** 2
  const area = km2 < 10 ? Number(km2.toPrecision(2)) : Math.round(km2)
  return `about ${area} square kilometer${area == 1 ? '' : 's'}`
}
