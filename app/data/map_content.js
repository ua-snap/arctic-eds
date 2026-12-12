// WMS layers and their legends for the dataset pages' statewide and
// grid-cell maps, referenced by id from app/data/datasets.js. Legend labels
// are HTML.
//
// A layer's `pointQuery` is the WCPS expression its Rasdaman style colors
// the map by (the style's WcpsQueryFragment in the WMS capabilities, or the
// layer's dimensions when the style has none), with {xy} where the point's
// X and Y go. getLayerValue() in app/stores/map.js runs it for one point, so
// the page can give the map's value there in words; `units` is what it
// returns. If a style's query changes on the server, change it here too.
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
        pointQuery:
          '(condense + over $t year(79:108) using $c[year($t), model(0), scenario(0), {xy}]) / 30',
        units: 'mm',
      },
      {
        id: 'midcentury_era_precip',
        title:
          'Projected Mid-Century Annual Precipitation (2040-2069, NCAR CCSM4, RCP 8.5)',
        source: 'rasdaman',
        wmsLayerName: 'annual_precip_totals_mm',
        style: 'precip_mm_midcentury_era',
        legend: 'precipitation',
        pointQuery:
          '(condense + over $t year(139:168) using $c[year($t), model(6), scenario(3), {xy}]) / 30',
        units: 'mm',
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
        pointQuery: '$c[model(0), scenario(0), decade(0), {xy}]',
        units: 'mm',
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
        pointQuery: '$c[model(5), scenario(3), decade(18), {xy}]',
        units: 'mm',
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
        pointQuery:
          '(condense + over $t year(79:108) using $c[year($t), model(0), scenario(0), {xy}]) / 30',
        units: 'degC',
      },
      {
        id: 'midcentury_era_annual_mean_temp',
        title: 'Projected',
        source: 'rasdaman',
        wmsLayerName: 'annual_mean_temp',
        style: 'temp_midcentury_era',
        legend: 'temperature',
        pointQuery:
          '(condense + over $t year(139:168) using $c[year($t), model(6), scenario(3), {xy}]) / 30',
        units: 'degC',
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
        pointQuery:
          '(condense + over $t time(0:29) using $c[time($t), model(0), scenario(1), {xy}]).magt1m_degC / 30',
        units: 'degC',
      },
      {
        id: 'gipl_magt_1m_2071_2100',
        title:
          'Mean annual ground temperature at 1 m depth, 2071&ndash;2100 (5&ndash;Model Average, RCP 8.5), GIPL model',
        source: 'rasdaman',
        wmsLayerName: 'crrel_gipl_outputs_nc_wms',
        style: 'arctic_eds_gipl_magt1m_latecentury',
        legend: 'magt',
        pointQuery:
          '(condense + over $t time(50:79) using $c[time($t), model(0), scenario(1), {xy}]).magt1m_degC / 30',
        units: 'degC',
      },
    ],
  },
  legends: {
    precipitation: [
      {
        color: '#8c510a',
        label: '0&ndash;10 in',
      },
      {
        color: '#d8b365',
        label: '10&ndash;20 in',
      },
      {
        color: '#f6e8c3',
        label: '20&ndash;50 in',
      },
      {
        color: '#c7eae5',
        label: '50&ndash;100 in',
      },
      {
        color: '#5ab4ac',
        label: '100&ndash;200 in',
      },
      {
        color: '#01665e',
        label: '&ge;200 in',
      },
    ],
    snowfall: [
      {
        color: '#edf8fb',
        label: '0&ndash;2.5 in',
      },
      {
        color: '#bfd3e6',
        label: '2.5&ndash;5 in',
      },
      {
        color: '#9ebcda',
        label: '5&ndash;10 in',
      },
      {
        color: '#8c96c6',
        label: '10&ndash;20 in',
      },
      {
        color: '#8856a7',
        label: '20&ndash;50 in',
      },
      {
        color: '#810f7c',
        label: '&ge;50 in',
      },
    ],
    temperature: [
      {
        color: '#2166ac',
        label: '&lt;10&deg;F',
      },
      {
        color: '#4393c3',
        label: '10&ndash;15&deg;F',
      },
      {
        color: '#92c5de',
        label: '15&ndash;20&deg;F',
      },
      {
        color: '#d1e5f0',
        label: '20&ndash;25&deg;F',
      },
      {
        color: '#fddbc7',
        label: '25&ndash;30&deg;F',
      },
      {
        color: '#f4a582',
        label: '30&ndash;35&deg;F',
      },
      {
        color: '#d6604d',
        label: '35&ndash;40&deg;F',
      },
      {
        color: '#b2182b',
        label: '&ge;40&deg;F',
      },
    ],
    freezing_index: [
      {
        color: '#eff3ff',
        label: '0&ndash;1,000&deg;F&sdot;days',
      },
      {
        color: '#c6dbef',
        label: '1,000&ndash;2,000&deg;F&sdot;days',
      },
      {
        color: '#9ecae1',
        label: '2,000&ndash;3,000&deg;F&sdot;days',
      },
      {
        color: '#6baed6',
        label: '3,000&ndash;4,000&deg;F&sdot;days',
      },
      {
        color: '#4292c6',
        label: '4,000&ndash;5,000&deg;F&sdot;days',
      },
      {
        color: '#2171b5',
        label: '5,000&ndash;6,000&deg;F&sdot;days',
      },
      {
        color: '#084594',
        label: '&ge;6,000&deg;F&sdot;days',
      },
    ],
    thawing_index: [
      {
        color: '#feedde',
        label: '0&ndash;1,000&deg;F&sdot;days',
      },
      {
        color: '#fdbe85',
        label: '1,000&ndash;2,000&deg;F&sdot;days',
      },
      {
        color: '#fd8d3c',
        label: '2,000&ndash;3,000&deg;F&sdot;days',
      },
      {
        color: '#e6550d',
        label: '3,000&ndash;4,000&deg;F&sdot;days',
      },
      {
        color: '#a63603',
        label: '&ge;4,000&deg;F&sdot;days',
      },
    ],
    heating_degree_days: [
      {
        color: '#eff3ff',
        label: '0&ndash;2,500&deg;F&sdot;days',
      },
      {
        color: '#c6dbef',
        label: '2,500&ndash;5,000&deg;F&sdot;days',
      },
      {
        color: '#9ecae1',
        label: '5,000&ndash;7,500&deg;F&sdot;days',
      },
      {
        color: '#6baed6',
        label: '7,500&ndash;10,000&deg;F&sdot;days',
      },
      {
        color: '#4292c6',
        label: '10,000&ndash;12,500&deg;F&sdot;days',
      },
      {
        color: '#2171b5',
        label: '12,500&ndash;15,000&deg;F&sdot;days',
      },
      {
        color: '#084594',
        label: '&ge;15,000&deg;F&sdot;days',
      },
    ],
    magt: [
      {
        color: '#5e3c99',
        label: '&lt;25&deg;F',
      },
      {
        color: '#b2abd2',
        label: '25&ndash;30&deg;F',
      },
      {
        color: '#f7f7f7',
        label: '30&ndash;35&deg;F',
      },
      {
        color: '#fdb863',
        label: '35&ndash;40&deg;F',
      },
      {
        color: '#e66101',
        label: '&ge;40&deg;F',
      },
    ],
  },
}
