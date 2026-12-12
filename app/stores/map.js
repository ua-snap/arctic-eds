// Leaflet setup shared by the dataset pages' static maps
// (components/StatewideMap.vue and components/report/GridCellMap.vue).
// This was the store behind the retired Maps page; the base map stays here
// so code importing getBaseMapAndLayers from '~/stores/map' keeps working.
//
// `L` is the Leaflet global, set once loadLeaflet() resolves. This module
// is also loaded on the server, so Leaflet must not be imported here; call
// these functions only after loadLeaflet(). getLayerValue() is the
// exception: it needs no map.

import proj4 from 'proj4'

const albersDefinition =
  '+proj=aea +lat_1=55 +lat_2=65 +lat_0=50 +lon_0=-154 +x_0=0 +y_0=0 +ellps=GRS80 +datum=NAD83 +units=m +no_defs'

// Meters per pixel at each zoom. The levels past 64 let a grid-cell map
// show a cell a few hundred meters across at a readable size.
const resolutions = [4096, 2048, 1024, 512, 256, 128, 64, 32, 16]
// The base map's proxy returns errors finer than 32 m per pixel, so the
// last level scales its 32 m tiles up. They're retina tiles, so they stay
// sharp to twice their size and no further.
const baseMaxNativeZoom = resolutions.indexOf(32)

// Alaska Albers (EPSG:3338), the projection SNAP's gridded data are in.
export function alaskaAlbers() {
  return new L.Proj.CRS('EPSG:3338', albersDefinition, {
    resolutions,
    // Origin should be lower-left coordinate in projected space. Use
    // GeoServer to find this: TileSet > Gridset Bounds > compute from
    // maximum extent of SRS.
    origin: [-4648005.934316417, 444809.882955059],
  })
}

// No panning or zooming: the dataset pages' maps are static.
const staticMap = {
  dragging: false,
  boxZoom: false,
  scrollWheelZoom: false,
  zoomControl: false,
  doubleClickZoom: false,
  keyboard: false,
  touchZoom: false,
  attributionControl: false,
}

// Leaflet options for a static map of Alaska in Alaska Albers, on the
// OpenStreetMap base layer.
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

  return {
    ...staticMap,
    center: [64.7, -155],
    zoom: 1,
    minZoom: 0,
    maxZoom: resolutions.length - 1,
    crs: alaskaAlbers(),
    continuousWorld: true,
    layers: [baseLayer],
    maxBounds: L.latLngBounds(L.latLng(50.5, 155), L.latLng(64, -131)),
  }
}

// Leaflet options for a static local map in Web Mercator on the USGS
// National Map's topographic base map, which has the roads, rivers and
// place names to find a point by. Tiles are cached to zoom 16, about 2.4
// meters per pixel.
export function getNationalMapOptions() {
  const baseLayer = L.tileLayer(
    'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}',
    { maxNativeZoom: 16 }
  )
  return {
    ...staticMap,
    center: [64.7, -150],
    zoom: 4,
    minZoom: 2,
    maxZoom: 17,
    layers: [baseLayer],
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

// The value a map layer is colored by at one point ({ lat, lon }), in the
// layer's `units`, or null where it has no data. Runs the layer's
// `pointQuery` (see app/data/map_content.js) through Rasdaman's WCS
// ProcessCoverages request.
export async function getLayerValue(layer, point, rasdamanUrl) {
  const [x, y] = proj4('WGS84', albersDefinition, [point.lon, point.lat])
  const expression = layer.pointQuery.replace('{xy}', `X(${x}), Y(${y})`)
  const query = `for $c in (${layer.wmsLayerName}) return ${expression}`
  // Spaces as %20: Rasdaman doesn't read "+" as a space.
  const url =
    `${rasdamanUrl}?service=WCS&version=2.0.1&request=ProcessCoverages` +
    `&query=${encodeURIComponent(query)}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Rasdaman returned ${response.status}`)
  const value = parseFloat(await response.text())
  if (!Number.isFinite(value) || value <= -9999) return null
  return value
}
