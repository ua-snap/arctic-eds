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
// general engineering. `measure` is what the limit is compared with. The
// API's wind check (verdict_WNa, 87 kn) is left out on purpose.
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
]

export const limitsNote =
  'Each check compares the snow load a temporary structure is rated for with 30 years of hourly data (1991–2020) for this grid cell. These are field ratings, not building-code loads; use them to judge how demanding the site is for temporary works.'

export const vehicleChecksNote =
  'Each check compares the snow depth a vehicle can drive through with 30 years of hourly snow depth (1991–2020) for the snow-depth grid cell. These are field ratings for open, level ground; drifts, ruts and roads that are plowed or packed change the picture, so use them to judge how hard site access will be in snow.'

export const snowDepthNote =
  'Snow depth comes from the finer ERA5-Land grid, about 11 km north to south, and describes undisturbed snow on open ground, not drifts.'

export const designColdNote =
  'The 1% design temperature is the temperature that the coldest 1% of a month’s hours fall below, about 7 hours in a typical January. It is a monthly value, so it is usually colder than the annual heating design temperatures published by ASHRAE (99.6% and 99% of the year’s hours); use those for sizing heating systems where a nearby station is listed, and this value for equipment and materials that must work through the coldest month.'

export const coldClassesNote =
  'The AR 70-38 design type comes from the coldest month’s 1% design temperature: C1 if it is −25°F or warmer, C2 down to −50°F, C3 down to −60°F and C4 down to −70°F. The ATP 3-90.96 cold zones place the coldest month’s mean temperature (typical), its 1% design temperature (design) and the 30-year record low (record) on a scale from 1, the mildest, to 5C.'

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
