// WMS layers and their legends for the dataset pages' statewide and
// grid-cell maps, referenced by id from app/data/datasets.js. Legend labels
// are HTML.
export default {
  layers: {
    precipitation: [
      {
        id: 'historical_era_precip',
        title: 'Historical Annual Precipitation (1980-2009)',
        source: 'rasdaman',
        wmsLayerName: 'annual_precip_totals_mm',
        style: 'precip_mm_historical_era',
        legend: 'precipitation',
      },
      {
        id: 'midcentury_era_precip',
        title:
          'Projected Mid-Century Annual Precipitation (2040-2069, NCAR CCSM4, RCP 8.5)',
        source: 'rasdaman',
        wmsLayerName: 'annual_precip_totals_mm',
        style: 'precip_mm_midcentury_era',
        legend: 'precipitation',
      },
      {
        id: 'historical_mean_annual_snowfall',
        title: 'Historical Annual Snowfall (1910-1919)',
        source: 'rasdaman',
        wmsLayerName: 'mean_annual_snowfall_mm',
        rasdamanConfiguration: {
          dim_model: 0,
          dim_scenario: 0,
          dim_decade: 0,
        },
        style: 'snowfall_mm',
        legend: 'snowfall',
      },
      {
        id: 'future_mean_annual_snowfall',
        title: 'Projected Annual Snowfall (2090-2099, NCAR CCSM4, RCP 8.5)',
        source: 'rasdaman',
        wmsLayerName: 'mean_annual_snowfall_mm',
        rasdamanConfiguration: {
          dim_model: 5,
          dim_scenario: 3,
          dim_decade: 18,
        },
        style: 'snowfall_mm',
        legend: 'snowfall',
      },
    ],
    temperature: [
      {
        id: 'historical_era_annual_mean_temp',
        title: 'Historical',
        source: 'rasdaman',
        wmsLayerName: 'annual_mean_temp',
        style: 'temp_historical_era',
        legend: 'temperature',
      },
      {
        id: 'midcentury_era_annual_mean_temp',
        title: 'Projected',
        source: 'rasdaman',
        wmsLayerName: 'annual_mean_temp',
        style: 'temp_midcentury_era',
        legend: 'temperature',
      },
    ],
    temperature_indices: [
      {
        id: 'heating_degree_days_index_historical',
        title: 'Historical',
        source: 'rasdaman',
        wmsLayerName: 'heating_degree_days_Fdays',
        style: 'arctic_eds_heating_degree_days_historical',
        legend: 'heating_degree_days',
      },
      {
        id: 'ncarccsm4_heating_degree_days_midcentury',
        title: 'Projected',
        source: 'rasdaman',
        wmsLayerName: 'heating_degree_days_Fdays',
        style: 'arctic_eds_heating_degree_days_future',
        legend: 'heating_degree_days',
      },
      {
        id: 'freezing_index_historical',
        title: 'Historical',
        source: 'rasdaman',
        wmsLayerName: 'air_freezing_index_Fdays',
        style: 'arctic_eds_freezing_index_historical',
        legend: 'freezing_index',
      },
      {
        id: 'ncarccsm4_freezing_index_midcentury',
        title: 'Projected',
        source: 'rasdaman',
        wmsLayerName: 'air_freezing_index_Fdays',
        style: 'arctic_eds_freezing_index_future',
        legend: 'freezing_index',
      },
      {
        id: 'thawing_index_historical',
        title: 'Historical',
        source: 'rasdaman',
        wmsLayerName: 'air_thawing_index_Fdays',
        style: 'arctic_eds_thawing_index_historical',
        legend: 'thawing_index',
      },
      {
        id: 'ncarccsm4_thawing_index_midcentury',
        title: 'Projected',
        source: 'rasdaman',
        wmsLayerName: 'air_thawing_index_Fdays',
        style: 'arctic_eds_thawing_index_future',
        legend: 'thawing_index',
      },
    ],
    permafrost: [
      {
        id: 'gipl_magt_1m_2021_2050',
        title:
          'Mean annual ground temperature at 1 m depth, 2021-2050 (5-Model Average, RCP 8.5), GIPL model',
        source: 'rasdaman',
        wmsLayerName: 'crrel_gipl_outputs_nc_wms',
        style: 'arctic_eds_gipl_magt1m_nearcentury',
        legend: 'magt',
      },
      {
        id: 'gipl_magt_1m_2071_2100',
        title:
          'Mean annual ground temperature at 1 m depth, 2071&ndash;2100 (5&ndash;Model Average, RCP 8.5), GIPL model',
        source: 'rasdaman',
        wmsLayerName: 'crrel_gipl_outputs_nc_wms',
        style: 'arctic_eds_gipl_magt1m_latecentury',
        legend: 'magt',
      },
    ],
  },
  legends: {
    precipitation: [
      {
        color: '#8c510a',
        label: '&ge;0in, &lt;10in',
      },
      {
        color: '#d8b365',
        label: '&ge;10in, &lt;20in',
      },
      {
        color: '#f6e8c3',
        label: '&ge;20in, &lt;50in',
      },
      {
        color: '#c7eae5',
        label: '&ge;50in, &lt;100in',
      },
      {
        color: '#5ab4ac',
        label: '&ge;100in, &lt;200in',
      },
      {
        color: '#01665e',
        label: '&ge;200in',
      },
    ],
    snowfall: [
      {
        color: '#edf8fb',
        label: '&ge;0in, &lt;2.5in',
      },
      {
        color: '#bfd3e6',
        label: '&ge;2.5in, &lt;5in',
      },
      {
        color: '#9ebcda',
        label: '&ge;5in, &lt;10in',
      },
      {
        color: '#8c96c6',
        label: '&ge;10in, &lt;20in',
      },
      {
        color: '#8856a7',
        label: '&ge;20in, &lt;50in',
      },
      {
        color: '#810f7c',
        label: '&ge;50in',
      },
    ],
    temperature: [
      {
        color: '#2166ac',
        label: '&lt;10&deg;F',
      },
      {
        color: '#4393c3',
        label: '&ge;10&deg;F, &lt;15&deg;F',
      },
      {
        color: '#92c5de',
        label: '&ge;15&deg;F, &lt;20&deg;F',
      },
      {
        color: '#d1e5f0',
        label: '&ge;20&deg;F, &lt;25&deg;F',
      },
      {
        color: '#fddbc7',
        label: '&ge;25&deg;F, &lt;30&deg;F',
      },
      {
        color: '#f4a582',
        label: '&ge;30&deg;F, &lt;35&deg;F',
      },
      {
        color: '#d6604d',
        label: '&ge;35&deg;F, &lt;40&deg;F',
      },
      {
        color: '#b2182b',
        label: '&ge;40&deg;F',
      },
    ],
    freezing_index: [
      {
        color: '#eff3ff',
        label: '&ge;0&deg;F&sdot;days, &lt;1000&deg;F&sdot;days',
      },
      {
        color: '#c6dbef',
        label: '&ge;1000&deg;F&sdot;days, &lt;2000&deg;F&sdot;days',
      },
      {
        color: '#9ecae1',
        label: '&ge;2000&deg;F&sdot;days, &lt;3000&deg;F&sdot;days',
      },
      {
        color: '#6baed6',
        label: '&ge;3000&deg;F&sdot;days, &lt;4000&deg;F&sdot;days',
      },
      {
        color: '#4292c6',
        label: '&ge;4000&deg;F&sdot;days, &lt;5000&deg;F&sdot;days',
      },
      {
        color: '#2171b5',
        label: '&ge;5000&deg;F&sdot;days, &lt;6000&deg;F&sdot;days',
      },
      {
        color: '#084594',
        label: '&ge;6000&deg;F&sdot;days',
      },
    ],
    thawing_index: [
      {
        color: '#feedde',
        label: '&ge;0&deg;F&sdot;days, &lt;1000&deg;F&sdot;days',
      },
      {
        color: '#fdbe85',
        label: '&ge;1000&deg;F&sdot;days, &lt;2000&deg;F&sdot;days',
      },
      {
        color: '#fd8d3c',
        label: '&ge;2000&deg;F&sdot;days, &lt;3000&deg;F&sdot;days',
      },
      {
        color: '#e6550d',
        label: '&ge;3000&deg;F&sdot;days, &lt;4000&deg;F&sdot;days',
      },
      {
        color: '#a63603',
        label: '&ge;4000&deg;F&sdot;days',
      },
    ],
    heating_degree_days: [
      {
        color: '#eff3ff',
        label: '&ge;0&deg;F&sdot;days, &lt;2500&deg;F&sdot;days',
      },
      {
        color: '#c6dbef',
        label: '&ge;2500&deg;F&sdot;days, &lt;5000&deg;F&sdot;days',
      },
      {
        color: '#9ecae1',
        label: '&ge;5000&deg;F&sdot;days, &lt;7500&deg;F&sdot;days',
      },
      {
        color: '#6baed6',
        label: '&ge;7500&deg;F&sdot;days, &lt;10000&deg;F&sdot;days',
      },
      {
        color: '#4292c6',
        label: '&ge;10000&deg;F&sdot;days, &lt;12500&deg;F&sdot;days',
      },
      {
        color: '#2171b5',
        label: '&ge;12500&deg;F&sdot;days, &lt;15000&deg;F&sdot;days',
      },
      {
        color: '#084594',
        label: '&ge;15000&deg;F&sdot;days',
      },
    ],
    magt: [
      {
        color: '#5e3c99',
        label: '&lt;25&deg;F',
      },
      {
        color: '#b2abd2',
        label: '&ge;25&deg;F, &lt;30&deg;F',
      },
      {
        color: '#f7f7f7',
        label: '&ge;30&deg;F, &lt;35&deg;F',
      },
      {
        color: '#fdb863',
        label: '&ge;35&deg;F, &lt;40&deg;F',
      },
      {
        color: '#e66101',
        label: '&ge;40&deg;F',
      },
    ],
  },
}
