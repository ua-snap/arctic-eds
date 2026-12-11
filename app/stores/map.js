// Leaflet setup shared by the dataset pages' static maps
// (components/StatewideMap.vue and components/report/GridCellMap.vue).
// This was the store behind the retired Maps page; the base map stays here
// so code importing getBaseMapAndLayers from '~/stores/map' keeps working.
//
// `L` is the Leaflet global, set once loadLeaflet() resolves. This module
// is also loaded on the server, so Leaflet must not be imported here; call
// these functions only after loadLeaflet().

// Meters per pixel at each zoom. The levels past 64 let a grid-cell map
// show a cell a few hundred meters across at a readable size.
const resolutions = [4096, 2048, 1024, 512, 256, 128, 64, 32, 16]
// The base map's proxy returns errors finer than 32 m per pixel, so the
// last level scales its 32 m tiles up. They're retina tiles, so they stay
// sharp to twice their size and no further.
const baseMaxNativeZoom = resolutions.indexOf(32)

// Leaflet options for a static (no pan or zoom) map of Alaska in Alaska
// Albers (EPSG:3338), on the OpenStreetMap base layer.
export function getBaseMapAndLayers(geoserverUrl) {
  const baseLayer = L.tileLayer.wms(geoserverUrl, {
    transparent: true,
    srs: 'EPSG:3338',
    format: 'image/png',
    version: '1.3.0',
    maxNativeZoom: baseMaxNativeZoom,
    layers: [
      'atlas_mapproxy:alaska_osm_retina',
      'ak_shadow_mask:ak_symmetric_difference',
    ],
  })

  const proj = new L.Proj.CRS(
    'EPSG:3338',
    '+proj=aea +lat_1=55 +lat_2=65 +lat_0=50 +lon_0=-154 +x_0=0 +y_0=0 +ellps=GRS80 +datum=NAD83 +units=m +no_defs',
    {
      resolutions,
      // Origin should be lower-left coordinate in projected space. Use
      // GeoServer to find this: TileSet > Gridset Bounds > compute from
      // maximum extent of SRS.
      origin: [-4648005.934316417, 444809.882955059],
    }
  )

  return {
    dragging: false,
    boxZoom: false,
    scrollWheelZoom: false,
    zoomControl: false,
    doubleClickZoom: false,
    keyboard: false,
    touchZoom: false,

    center: [64.7, -155],
    zoom: 1,
    minZoom: 0,
    maxZoom: resolutions.length - 1,
    crs: proj,
    continuousWorld: true,
    attributionControl: false,
    layers: [baseLayer],
    maxBounds: L.latLngBounds(L.latLng(50.5, 155), L.latLng(64, -131)),
  }
}

// A WMS layer from app/data/map_content.js. `urls` is the runtime config's
// { rasdamanUrl, geoserverUrl }.
export function getDataLayer(layer, urls, options = {}) {
  const url = layer.source == 'rasdaman' ? urls.rasdamanUrl : urls.geoserverUrl
  return L.tileLayer.wms(url, {
    transparent: true,
    format: 'image/png',
    version: '1.3.0',
    layers: layer.wmsLayerName,
    ...(layer.style ? { styles: layer.style } : {}),
    ...layer.rasdamanConfiguration,
    ...options,
  })
}
