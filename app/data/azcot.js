// Wording for the report's cold-weather section. The AZCOT API supplies the
// numbers, ids and units; the text people read lives here so it can be
// written for this audience (and, later, for others) without API changes.

// The 30-year period every value summarizes.
export const climatologyPeriod = '1991–2020, October–March'

// What each verdict means, in the order of the legend.
export const verdictDefinitions = {
  OK: 'The 30-year record never reaches the limit in that month.',
  CAUTION:
    'The limit is reached, but in no more than 1% of the month’s hours (no more than 10% of years for single-storm snowfall loads).',
  NO: 'The limit is reached in more than 1% of the month’s hours (more than 10% of years for single-storm snowfall loads).',
  'N/A':
    'Not meaningful at this grid cell, for example snow load on a glacier.',
}

// The design checks, in table order. The API returns only a verdict for each
// (as verdict_<id>); the limits come from ERDC/CRREL TR-26-5 and ATP 3-90.96,
// and the names and categories are reworded from Army field guidance for
// general engineering. `measure` is what the limit is compared with.
export const limitChecks = [
  {
    id: 'T3a',
    category: 'Site access in snow',
    name: 'Two-wheel-drive vehicle',
    limit: { value: 8, units: 'in' },
    measure: 'snow depth',
  },
  {
    id: 'T3b',
    category: 'Site access in snow',
    name: 'Four-wheel-drive vehicle',
    limit: { value: 15, units: 'in' },
    measure: 'snow depth',
  },
  {
    id: 'T3c',
    category: 'Site access in snow',
    name: 'Four-wheel-drive vehicle with chains',
    limit: { value: 20, units: 'in' },
    measure: 'snow depth',
  },
  {
    id: 'T3d',
    category: 'Site access in snow',
    name: 'Tracked vehicle',
    limit: { value: 40, units: 'in' },
    measure: 'snow depth',
  },
  {
    id: 'T3e',
    category: 'Site access in snow',
    name: 'Snow machine or other over-snow vehicle',
    limit: null,
  },
  {
    id: 'SLa',
    category: 'Temporary structures',
    name: 'Tents and light portable structures',
    limit: { value: 10, units: 'lb/ft²' },
    measure: '24-hour snowfall',
  },
  {
    id: 'SLb',
    category: 'Temporary structures',
    name: 'Temporary rigid structures',
    limit: { value: 20, units: 'lb/ft²' },
    measure: 'storm total',
  },
  {
    id: 'SLc',
    category: 'Temporary structures',
    name: 'Occupied temporary structures',
    limit: { value: 25, units: 'lb/ft²' },
    measure: 'snowpack load',
  },
  {
    id: 'SLd',
    category: 'Temporary structures',
    name: 'Relocatable (demountable) buildings',
    limit: { value: 48, units: 'lb/ft²' },
    measure: 'snowpack load',
  },
  {
    id: 'WNa',
    category: 'Temporary structures',
    name: 'Occupied temporary structures',
    limit: { value: 87, units: 'kn' },
    measure: 'hourly-mean 10 m wind',
  },
]

export const limitsNote =
  'Each check compares a rated limit with 30 years of hourly data (1991–2020) for this grid cell: the snow depth a vehicle can drive through, and the snow and wind loads that temporary structures are rated for. These are field ratings, not building-code loads; use them to judge how demanding the site is for access and temporary works.'

export const designColdNote =
  'The 1% design temperature is the temperature that the coldest 1% of a month’s hours fall below, about 7 hours in a typical January. It is a monthly value, so it is usually colder than the annual heating design temperatures published by ASHRAE (99.6% and 99% of the year’s hours); use those for sizing heating systems where a nearby station is listed, and this value for equipment and materials that must work through the coldest month.'

export const freezeThawNote =
  'A freeze–thaw day has hours both below and above 32°F. Freeze–thaw cycling drives frost damage in pavements, concrete and masonry, and is most frequent in the shoulder months.'

export const frostbiteTitle = 'Frostbite danger'

// The frostbite danger levels (TR-26-5 Tables 4 and 5), most dangerous
// first. The key matches the API's frostbite_<key>_share; `minutes` is the
// time for exposed, dry skin to freeze.
export const frostbiteClasses = [
  { key: 'red', label: 'Great danger', minutes: '5 minutes or less' },
  { key: 'amber', label: 'Increased danger', minutes: '5 to 45 minutes' },
  { key: 'green', label: 'Slight danger', minutes: '45 minutes to 2 hours' },
  {
    key: 'none',
    label: 'No frostbite danger',
    minutes: 'more than 2 hours, or warmer than about 23°F',
  },
]

export const frostbiteNote =
  'How quickly exposed, dry skin on the face would freeze, worked out for every hour from air temperature and wind speed, then grouped by danger level. Use it to plan outdoor work: crew rotations, warm-up breaks and protective clothing.'

export const windChillNote =
  'Wind chill here was computed from ground-surface temperature rather than air temperature, so it runs colder than standard wind chill: about 3.5°F colder over land in January.'

export const snowLoadNote =
  'The snowpack load is the weight of snow on flat, open ground, the quantity building codes call the ground snow load. Codes design for a rarer value than a 30-year record (ASCE 7 uses a 50-year return period, or risk-targeted values in ASCE 7-22), and local building officials set the design value. Use these numbers to gauge the scale of snow loading, not as a design load.'

// Shown beside the grid-cell map at the top of the section, so nobody reads
// these values as a forecast for the exact site. `cell` and `snowCell` are
// the sizes from cellSize(), already formatted: { ns, ew, area }.
export function gridNote(cell, snowCell) {
  return [
    `Every value here describes the whole grid cell outlined on the map, about ${cell.ns} × ${cell.ew} km (${cell.area} km²), not the exact point. The data come from ERA5, a global dataset that averages the valleys, ridges, lakes and towns inside each cell together.`,
    `Local conditions can differ a lot: winter temperature inversions can leave a valley floor much colder than the cell, and wind varies with terrain and shelter. Use these values to plan and compare places, and check them against local observations before designing for a specific site.`,
    `Snow depth comes from a finer ERA5-Land cell, about ${snowCell.ns} × ${snowCell.ew} km (dashed outline).`,
  ]
}

export const caveats = [
  'Every value describes an ERA5 grid cell about 28 km north to south, not your exact site. Valleys and ridges inside the cell can differ a lot, especially under winter temperature inversions.',
  'Wind chill was computed from ground-surface temperature rather than air temperature, so it runs colder than standard wind chill.',
  'Storm totals depend on how storms are told apart: here, a dry spell longer than 12 hours ends a storm.',
  'Wind is the hourly mean 10 m above the ground; gusts are not included. Building codes use 3-second gusts, which are considerably higher.',
]
