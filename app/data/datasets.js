// The datasets behind the report, one per report section. Each has a page
// of its own at /data/<slug> (pages/data/[dataset].vue), which carries the
// detail the report's sidebar leaves out: facts, cautions, maps, sources
// and citations. The report's sidebar (components/report/DataPanel.vue)
// shows only the title, the CSV download and the grid size.
//
// A grid (`cell`, and any in `otherCells`) is either square, in meters, on
// Alaska Albers ({ label, meters }), or latitude–longitude, in degrees
// ({ label, degrees }). Latitude–longitude cells narrow toward the pole, so
// their size in kilometers depends on where they are.

import {
  affleck2026,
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
    slug: 'azcot',
    section: 'cold-weather',
    title: 'Cold-season design climate (AZCOT)',
    authors: 'Affleck, Michaels, Hoch et al. (2026)',
    summary:
      'Cold-season (October–March) design temperatures, snow loads, wind chill and frostbite danger, and snow checks for vehicle access and temporary works, from 30 years (1991–2020) of hourly ERA5 reanalysis, processed with the AZCOT method.',
    cell: { label: '0.25° ERA5', degrees: 0.25, mapLabel: 'ERA5 cell' },
    otherCells: [
      {
        label: '0.1° ERA5-Land',
        degrees: 0.1,
        mapLabel: 'Snow depth cell',
        use: 'Snow depth',
      },
    ],
    downloads: [],
    note: 'Not yet available to download. Values are in US customary units whatever the report’s units setting.',
    facts: [
      ['Data', 'ERA5 hourly reanalysis'],
      ['Period', '1991–2020, October–March'],
      ['Grid', '0.25° (ERA5); snow depth from the finer 0.1° ERA5-Land grid'],
      ['Method', 'AZCOT method, ERDC/CRREL TR-26-5 and SR-25-2'],
    ],
    cautions: [
      'Every value describes an ERA5 grid cell about 28 km north to south, not your exact site. Valleys and ridges inside the cell can differ a lot, especially under winter temperature inversions.',
      'ERA5 is a reanalysis: a weather model fitted to observations. It averages the valleys, ridges, lakes and towns inside each cell together, so check it against local observations before designing for a specific site.',
      'Wind chill was computed from ground-surface temperature rather than air temperature, so it runs colder than standard wind chill.',
      'Storm totals depend on how storms are told apart: here, a dry spell longer than 12 hours ends a storm.',
      'Wind is the hourly mean 10 m above the ground; gusts are not included. Building codes use 3-second gusts, which are considerably higher.',
      'The snow checks compare field ratings for vehicles and temporary works, not building-code loads.',
    ],
    sources: [
      {
        label: 'AZCOT data processing (GitHub)',
        href: 'https://github.com/ua-snap/AZCOT',
      },
    ],
    references: [affleck2026],
    layers: [],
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

// Every grid a dataset's values come from, its main one first.
export function datasetCells(dataset) {
  return [dataset.cell, ...(dataset.otherCells ?? [])]
}

// A cell's size at latitude `lat`, in km: { ns, ew, area }.
export function cellSize(cell, lat) {
  if (cell.meters) {
    const km = cell.meters / 1000
    return { ns: km, ew: km, area: km * km }
  }
  const ns = cell.degrees * 111.2
  const ew = ns * Math.cos((lat * Math.PI) / 180)
  return { ns, ew, area: ns * ew }
}

// The cell to outline at `point`, as { lat, lon, degrees | meters }. A
// latitude–longitude grid's cells are fixed, so it's the one whose centre
// is nearest (centres on multiples of the spacing). SNAP's Albers grids
// aren't described here, so theirs is a square centred on the point.
export function cellAt(cell, point) {
  if (cell.meters) return { ...point, meters: cell.meters }
  const snap = value =>
    Number((Math.round(value / cell.degrees) * cell.degrees).toFixed(4))
  return { lat: snap(point.lat), lon: snap(point.lon), degrees: cell.degrees }
}

// Kilometers in words: whole numbers, or one decimal under 10.
function kmText(km) {
  return String(Number(km.toFixed(km < 10 ? 1 : 0)))
}

// A cell's width and area in words, for sentences, where units are spelled
// out: "2 kilometers", "about 4 square kilometers". Areas under 10 km², and
// those of latitude–longitude cells, keep two significant figures. A latitude–longitude cell isn't square, so its
// width is both sides at latitude `lat`: "about 28 by 12 kilometers".
export function cellWidthText(cell, lat) {
  if (!cell.meters) {
    const size = cellSize(cell, lat)
    return `about ${kmText(size.ns)} by ${kmText(size.ew)} kilometers`
  }
  const km = cell.meters / 1000
  if (km >= 1) return `${km} kilometer${km == 1 ? '' : 's'}`
  return `${cell.meters} meters`
}
export function cellAreaText(cell, lat) {
  const km2 = cellSize(cell, lat).area
  // A latitude–longitude cell's area is only approximate: two figures.
  const area =
    km2 < 10 || !cell.meters ? Number(km2.toPrecision(2)) : Math.round(km2)
  return `about ${area} square kilometer${area == 1 ? '' : 's'}`
}
