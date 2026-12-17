import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import {
  MODELS,
  freezingIndex,
  freezingIndexIncomplete,
  freezingIndexNearEqual,
  freezingIndexNoHistorical,
  thawingIndex,
} from './fixtures/degree-days.js'
import {
  frostFreezing,
  frostFreezingNoFrost,
  frostThawing,
  frostThawingIncomplete,
  frostThawingNoFrost,
} from './fixtures/frost-depth.js'

const url = 'http://localhost:3000'

// Navigate, then wait until Nuxt has finished hydrating before interacting.
// page.goto resolves on the load event, but the dev server's unbundled
// modules can hydrate after that. Interacting earlier loses events: a click
// on the community search box before hydration means the autocomplete never
// registers focus, so its dropdown never opens. This is the same check as
// @nuxt/test-utils' `waitUntil: 'hydration'`.
const gotoHydrated = async (page, target) => {
  await page.goto(target)
  await page.waitForFunction(
    () => window.useNuxtApp?.().isHydrating === false,
    null,
    { timeout: 60000 }
  )
}

const sectionFunctions = {
  elevation: 'checkForElevation',
  totalPrecipitation: 'checkForTotalPrecipitation',
  precipitationFrequency: 'checkForPrecipitationFrequency',
  snowfall: 'checkForSnowfall',
  hydrology: 'checkForHydrology',
  temperature: 'checkForTemperature',
  temperatureIndices: 'checkForTemperatureIndices',
  permafrost: 'checkForPermafrost',
}

// Each report section has a chart and, in its "Show the numbers" table,
// at least `cells` values.
const checkSection = async (page, id, cells) => {
  await expect(page.locator(`#${id} svg.chart`).first()).toBeVisible()
  const count = await page.locator(`#${id} table td`).count()
  expect(count).toBeGreaterThanOrEqual(cells)
}

const checkForElevation = async page => {
  await expect(page.locator('.report-meta')).toContainText(/elevation \d/i)
}

const checkForTotalPrecipitation = async page => {
  await checkSection(page, 'annual-precipitation', 12)
}

const checkForPrecipitationFrequency = async page => {
  await checkSection(page, 'precipitation-frequency', 270)
}

const checkForSnowfall = async page => {
  await checkSection(page, 'snowfall', 6)
}

const checkForHydrology = async page => {
  await checkSection(page, 'hydrology', 24)
}

const checkForTemperature = async page => {
  await checkSection(page, 'temperature', 36)
}

const checkForTemperatureIndices = async page => {
  await checkSection(page, 'temperature-indices', 36)
}

const checkForPermafrost = async page => {
  await checkSection(page, 'permafrost', 30)
}

test('Check header links', async ({ page }) => {
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })

  // Each page has exactly one h1.
  const pages = [
    ['About', 'About this tool'],
    ['Guidance', 'Guidance: using and interpreting Arctic-EDS data'],
    ['Data sources', 'Data sources'],
  ]
  for (const [link, heading] of pages) {
    await page.click(`.navbar-menu a:has-text("${link}")`)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toContainText(heading)
  }

  // The logo leads back home.
  await page.click('.navbar-brand a')
  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toContainText(
    'Use scientific data to support engineering and landscape management'
  )
})

test('Dataset page shows the grid cell and statewide maps', async ({
  page,
}) => {
  await gotoHydrated(page, url + '/data/air-temperature/64.8378/-147.7164')
  await page.setViewportSize({ width: 1728, height: 1078 })

  await expect(page.locator('h1')).toHaveCount(1)
  await expect(page.locator('h1')).toContainText(
    'Downscaled monthly air temperature'
  )
  await expect(page.locator('.breadcrumb')).toContainText('Report for')

  // The grid-cell map's base tiles, and the statewide map's two images:
  // the base map and the data layer.
  await expect(
    page.locator('.grid-cell-map .leaflet-tile-loaded').first()
  ).toBeVisible({ timeout: 30000 })
  // The cell, its 8 neighbors and the point.
  await expect(page.locator('.grid-cell-map path')).toHaveCount(10)
  await expect(page.locator('.statewide-map img')).toHaveCount(2)
  // The statewide map's value at the point, in words.
  await expect(page.locator('figcaption:has(.map-legend)')).toContainText(
    /At 64\.8378°N, 147\.7164°W: −?\d+\.\d°F/,
    { timeout: 30000 }
  )
  await page.click('.segmented-option:has-text("2040–2069")')
  await expect(page.locator('.statewide-map img').nth(1)).toHaveAttribute(
    'src',
    /temp_midcentury_era/
  )

  await expect(page.locator('a:has-text("Download CSV")')).toHaveAttribute(
    'href',
    /tas2km\/point\/64\.8378\/-147\.7164\?format=csv/
  )
  await expect(page.locator('#cite-title')).toBeVisible()
})

test('Dataset page without a place', async ({ page }) => {
  await gotoHydrated(page, url + '/data/hydrology')

  await expect(page.locator('h1')).toContainText('VIC hydrologic model output')
  await expect(page.locator('.breadcrumb')).toContainText('Data sources')
  // Fairbanks as an example cell, so the grid's size is still on a map.
  await expect(page.locator('.grid-cell-map')).toContainText(
    'Fairbanks, as an example'
  )
  await expect(page.locator('.grid-cell-map path')).toHaveCount(10)
  await expect(page.locator('a[href*="format=csv"]')).toHaveCount(0)
})

test('Data sources lists every dataset page', async ({ page }) => {
  await gotoHydrated(page, url + '/data-sources')
  await expect(page.locator('.source-list dt a[href^="/data/"]')).toHaveCount(7)
})

test('Lens pages link each dataset to its page', async ({ page }) => {
  await gotoHydrated(page, url + '/for/roads')
  const answer = page.locator('.question-list dd').last()
  await expect(answer.locator('a')).toHaveCount(2)
  await expect(answer.locator('a').first()).toHaveAttribute(
    'href',
    '/data/degree-days'
  )
  await page.click('.topic-list dt a:has-text("Permafrost")')
  await expect(page).toHaveURL(/\/data\/permafrost$/)
  await expect(page.locator('h1')).toContainText('GIPL permafrost')
})

test('The retired Maps page redirects to Data sources', async ({ page }) => {
  await gotoHydrated(page, url + '/maps')
  await expect(page).toHaveURL(/\/data-sources$/)
})

test('Select Anchorage and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  await page.waitForSelector('.has-icons-left > .input')
  await page.click('.has-icons-left > .input')
  await page.fill('.has-icons-left > .input', 'Anchorage')
  await page.waitForSelector(
    '.dropdown-item > .search-item:has-text("Anchorage")'
  )
  await page.click('.dropdown-item > .search-item:has-text("Anchorage")')
  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })
  await expect(page.locator('h1')).toHaveText('Anchorage (Dgheyaytnu)', {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
    'permafrost',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Select Elmendorf Air Force Base and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  await page.waitForSelector('.has-icons-left > .input')
  await page.click('.has-icons-left > .input')
  await page.fill('.has-icons-left > .input', 'Elmendorf Air Force Base')
  await page.waitForSelector(
    '.dropdown-item > .search-item:has-text("Elmendorf Air Force Base")'
  )
  await page.click(
    '.dropdown-item > .search-item:has-text("Elmendorf Air Force Base")'
  )
  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })
  await expect(page.locator('h1')).toHaveText('Elmendorf Air Force Base', {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
    'permafrost',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Select Fairbanks and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  await page.waitForSelector('.has-icons-left > .input')
  await page.click('.has-icons-left > .input')
  await page.fill('.has-icons-left > .input', 'Fairbanks')
  await page.waitForSelector(
    '.dropdown-item > .search-item:has-text("Fairbanks")'
  )
  await page.click('.dropdown-item > .search-item:has-text("Fairbanks")')
  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })
  await expect(page.locator('h1')).toHaveText('Fairbanks', {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
    'permafrost',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Select Juneau and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  await page.waitForSelector('.has-icons-left > .input')
  await page.click('.has-icons-left > .input')
  await page.fill('.has-icons-left > .input', 'Juneau')
  await page.waitForSelector('.dropdown-item > .search-item:has-text("Juneau")')
  await page.click('.dropdown-item > .search-item:has-text("Juneau")')
  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })
  await expect(page.locator('h1')).toHaveText("Juneau (Dzánti K'ihéeni)", {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Select Nike Alaska Mike and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  await page.waitForSelector('.has-icons-left > .input')
  await page.click('.has-icons-left > .input')
  await page.fill('.has-icons-left > .input', 'Nike Alaska Mike')
  await page.waitForSelector(
    '.dropdown-item > .search-item:has-text("Nike Alaska Mike")'
  )
  await page.click('.dropdown-item > .search-item:has-text("Nike Alaska Mike")')
  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })
  await expect(page.locator('h1')).toHaveText('Nike Alaska Mike', {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Select Utqiaġvik (Barrow) and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  await page.waitForSelector('.has-icons-left > .input')
  await page.click('.has-icons-left > .input')
  await page.fill('.has-icons-left > .input', 'Utqiaġvik')
  await page.waitForSelector(
    '.dropdown-item > .search-item:has-text("Utqiaġvik")'
  )
  await page.click('.dropdown-item > .search-item:has-text("Utqiaġvik")')
  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })
  await expect(page.locator('h1')).toHaveText('Utqiaġvik (Barrow)', {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Enter 58.1234, -156.1234 and load report', async ({ page }) => {
  test.setTimeout(600000)
  await gotoHydrated(page, url)
  await page.setViewportSize({ width: 1728, height: 1078 })
  // The same search box takes places and coordinates.
  await page.waitForSelector('.place-search .input')
  await page.click('.place-search .input')
  await page.fill('.place-search .input', '58.1234, -156.1234')
  await page.keyboard.press('Enter')

  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })

  await expect(page.locator('h1')).toHaveText('58.1234°N, 156.1234°W', {
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
    'permafrost',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

test('Test permalink for Bethel', async ({ page }) => {
  test.setTimeout(600000)
  const permalinkUrl = url + '/report/community/AK36'
  await gotoHydrated(page, permalinkUrl)
  await page.setViewportSize({ width: 1728, height: 1078 })

  await expect(page.locator('#results')).toBeVisible({
    timeout: 600000,
  })

  const sections = [
    'elevation',
    'totalPrecipitation',
    'precipitationFrequency',
    'snowfall',
    'hydrology',
    'temperature',
    'temperatureIndices',
    'permafrost',
  ]
  for (const section of sections) {
    if (sectionFunctions[section]) {
      const sectionFunction = sectionFunctions[section]
      console.log(`Checking section: ${section}`)
      await eval(sectionFunction)(page)
    }
  }
})

// Resilience against unexpected API returns (issues #351, #361). These fake
// the /eds/all response with page.route, using the mock fixture as a known
// good payload, so they don't depend on the live Data API.
const reportFixture = require('../app/assets/mock.json')
const resilienceReportUrl = url + '/report/64.8378/-147.7164'
const systemProblemText =
  'something’s wrong on our end and the app isn’t working right now'

// The design index section fetches the annual degree-day series itself.
// Answering those requests from a fixture keeps these tests off the live API.
const fulfillDegreeDays = page =>
  page.route('**/degree_days/**', route =>
    route.fulfill({
      status: 200,
      json: route.request().url().includes('freezing_index')
        ? freezingIndex
        : thawingIndex,
    })
  )

const fulfillReport = async (page, body, options = {}) => {
  await fulfillDegreeDays(page)
  await page.route('**/eds/all/**', route =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      ...options,
    })
  )
}

test('Report sidebar links to the dataset page', async ({ page }) => {
  await fulfillReport(page, reportFixture)
  await gotoHydrated(page, resilienceReportUrl)

  const panel = page.locator('#temperature .data-panel')
  await expect(panel).toContainText('About the dataset')
  await expect(panel).toContainText('Spatial resolution')
  await expect(panel.locator('a:has-text("Download CSV")')).toBeVisible()
  await panel.locator('a:has-text("See details")').click()
  await expect(page).toHaveURL(/\/data\/air-temperature\/64\.8378\/-147\.7164$/)
  await expect(page.locator('h1')).toContainText(
    'Downscaled monthly air temperature'
  )
})

test('Back from a dataset page returns to the report section', async ({
  page,
}) => {
  await fulfillReport(page, reportFixture)
  await gotoHydrated(page, resilienceReportUrl)

  // Scrolling to a section puts it in the address.
  const section = page.locator('#snowfall')
  await section.evaluate(el => el.scrollIntoView({ block: 'start' }))
  await expect(page).toHaveURL(/#snowfall$/)

  await section.locator('.data-panel a:has-text("See details")').click()
  await expect(page).toHaveURL(/\/data\/snowfall\//)

  await page.goBack()
  await expect(page).toHaveURL(/\/report\/64\.8378\/-147\.7164#snowfall$/)
  await expect(section.locator('h2').first()).toBeInViewport()
})

test('A report link to a section opens at that section', async ({ page }) => {
  await fulfillReport(page, reportFixture)
  await gotoHydrated(page, resilienceReportUrl + '#hydrology')
  await expect(page.locator('#hydrology h2').first()).toBeInViewport()
})

test('Malformed JSON shows an error instead of breaking the app', async ({
  page,
}) => {
  await fulfillReport(page, '<html>Bad gateway</html>')
  await gotoHydrated(page, resilienceReportUrl)

  await expect(page.locator('text=couldn’t be loaded')).toBeVisible()
  await expect(page.locator(`text=${systemProblemText}`)).toBeVisible()
  await expect(
    page.locator('a[href="mailto:uaf-snap-data-tools@alaska.edu"]').first()
  ).toBeVisible()
  await expect(page.locator('#results')).toHaveCount(0)
  await expect(page.locator('footer')).toBeVisible()
})

test('Server error can be retried', async ({ page }) => {
  await fulfillReport(page, 'Internal Server Error', {
    status: 500,
    contentType: 'text/plain',
  })
  await gotoHydrated(page, resilienceReportUrl)

  await expect(page.locator(`text=${systemProblemText}`)).toBeVisible()

  await page.unroute('**/eds/all/**')
  await fulfillReport(page, reportFixture)
  await page.click('button:has-text("Try again")')

  await expect(page.locator('#results')).toBeVisible()
})

test('Missing report section is skipped', async ({ page }) => {
  const { temperature, ...withoutTemperature } = reportFixture
  await fulfillReport(page, withoutTemperature)
  await gotoHydrated(page, resilienceReportUrl)

  await expect(page.locator('#results')).toBeVisible()
  await expect(page.locator('section#temperature')).toHaveCount(0)
  await expect(page.locator('.report-toc a[href="#temperature"]')).toHaveCount(
    0
  )
  await checkForTotalPrecipitation(page)
})

test('Missing nested key only breaks its own section', async ({ page }) => {
  const results = {
    ...reportFixture,
    temperature: { preview: reportFixture.temperature.preview },
  }
  await fulfillReport(page, results)
  await gotoHydrated(page, resilienceReportUrl)

  await expect(page.locator('#results')).toBeVisible()
  await expect(
    page
      .locator('.section-error', { hasText: 'Air temperature' })
      .locator('text=couldn’t be displayed')
  ).toBeVisible()
  await expect(page.locator('.report-toc a[href="#temperature"]')).toHaveCount(
    0
  )
  // The summary keeps its other rows.
  await expect(page.locator('#summary')).toContainText('Freezing index')
  await checkForTotalPrecipitation(page)
})

test('Place with no data shows a no-data message', async ({ page }) => {
  // What the API returns for a point in the ocean.
  const empty = Object.fromEntries(
    Object.keys(reportFixture).map(key => [key, {}])
  )
  empty.elevation = { max: null, mean: null, min: null }
  await fulfillReport(page, empty)
  await gotoHydrated(page, url + '/report/51.5000/-146.0000')

  await expect(page.locator('text=No data available for')).toBeVisible()
  await expect(page.locator(`text=${systemProblemText}`)).toBeVisible()
  await expect(page.locator('.report-toc')).toHaveCount(0)
  await expect(page.locator('button:has-text("Try again")')).toHaveCount(0)
})

test('Unknown community shows a not-found message', async ({ page }) => {
  await gotoHydrated(page, url + '/report/community/NOPE')

  await expect(page.locator('text=couldn’t find this place')).toBeVisible()
})

test('Community list failure hides the autocomplete', async ({ page }) => {
  await page.route('**/places/communities**', route => route.abort())
  await gotoHydrated(page, url)

  await expect(
    page.locator('text=the community list cannot be loaded')
  ).toBeVisible()
  // The lat/lng search is the remaining way in, so the box has to stay, and
  // it stops offering communities.
  const input = page.locator('.place-search .input')
  await expect(input).toBeVisible()
  await expect(input).toHaveAttribute('placeholder', 'Latitude, longitude')
})

test.describe('Design freezing and thawing index', () => {
  const section = page => page.locator('section#design-index')
  const figure = (page, index) =>
    section(page).locator(`.design-index-figure[data-index="${index}"]`)
  // One summary per scenario under each index.
  const scenario = (page, index, key = 'rcp45') =>
    figure(page, index).locator(
      `.design-index-scenario[data-scenario="${key}"]`
    )
  const projected = (page, index, key) =>
    scenario(page, index, key).locator('.projected-value')
  const baseline = (page, index) =>
    figure(page, index).locator('.baseline-value')
  // The change is in the numbers table's ensemble-median row: the absolute
  // change, then the percent.
  const ensembleCells = (page, index, key = 'rcp45') =>
    section(page).locator(
      `.design-index-results[data-index="${index}"] tbody.ensemble-rows[data-scenario="${key}"] .ensemble-median td`
    )
  const change = (page, index, key) => ensembleCells(page, index, key).nth(1)
  const percentChange = (page, index, key) =>
    ensembleCells(page, index, key).nth(2)
  const plot = (page, index) => figure(page, index).locator('svg.chart')
  const plotRow = (page, index, label) =>
    plot(page, index).locator(`.scenario-row[data-scenario="${label}"]`)
  const dots = (page, index) => plot(page, index).locator('.model-point')
  const tickLabels = async (page, index) =>
    plot(page, index).locator('text.tick-label').allTextContents()
  const results = (page, index) =>
    section(page).locator(`.design-index-results[data-index="${index}"]`)
  const showNumbers = page =>
    section(page).locator('summary', { hasText: 'Show the numbers' }).click()
  const tocLink = page => page.locator('.report-toc a[href="#design-index"]')

  // Answers the degree-day requests with the given freezing series (and the
  // standard thawing one); routes added later take precedence.
  const openSection = async (page, freezing = freezingIndex) => {
    await fulfillReport(page, reportFixture)
    await page.route('**/degree_days/**', route =>
      route.fulfill({
        status: 200,
        json: route.request().url().includes('freezing_index')
          ? freezing
          : thawingIndex,
      })
    )
    await gotoHydrated(page, resilienceReportUrl)
    await expect(figure(page, 'freezing')).toBeVisible()
  }

  test('Summaries show the ensemble median against the baseline', async ({
    page,
  }) => {
    await openSection(page)

    await expect(section(page).locator('h2')).toHaveText(
      'Design freezing & thawing index'
    )
    await expect(tocLink(page)).toBeVisible()
    // The section follows the degree-days section.
    await expect(
      page.locator('.report-toc li:has(a[href="#temperature-indices"]) + li a')
    ).toHaveAttribute('href', '#design-index')

    // Both scenarios are shown, so there's no scenario to choose. The period
    // defaults to 2030-2059.
    await expect(section(page).getByRole('radio')).toHaveCount(0)
    await expect(section(page).getByLabel('Period')).toHaveValue('2030-2059')
    await expect(
      section(page).getByLabel('Period').locator('option')
    ).toHaveText([
      '2030–2059',
      '2040–2069',
      '2050–2079',
      '2060–2089',
      '2070–2099',
      'Custom',
    ])
    // The design index is the mean plus 1.5 standard deviations, so there's
    // no number of years to choose.
    await expect(section(page).getByLabel('Years averaged')).toHaveCount(0)
    // A 30-year period needs no note about its length.
    await expect(
      section(page).locator('.design-index-period-note')
    ).toHaveCount(0)

    // Freezing: model design indices 1,100 ... 1,900, median 1,500. Daymet
    // 1980-2009: 1,200 (the 9,000 in 2012 is outside the baseline). Change
    // +300, +25%.
    await expect(projected(page, 'freezing')).toHaveText('1,500')
    await expect(baseline(page, 'freezing')).toHaveText('1,200')
    await expect(change(page, 'freezing')).toHaveText('+300')
    await expect(percentChange(page, 'freezing')).toHaveText('+25%')
    // One sentence, like the other sections' text.
    const summary = await figure(page, 'freezing')
      .locator('.design-index-summary')
      .innerText()
    expect(summary.replace(/\s+/g, ' ').trim()).toBe(
      'The historical baseline (1980–2009) design freezing index is 1,200 °F·days. ' +
        'In a moderate warming scenario the median projection is 1,500 °F·days (+25%), ' +
        'and in a future extremes scenario the median projection is 2,500 °F·days (+108%).'
    )
    // RCP 8.5: model design indices 2,100 ... 2,900, median 2,500.
    await expect(projected(page, 'freezing', 'rcp85')).toHaveText('2,500')
    await expect(change(page, 'freezing', 'rcp85')).toHaveText('+1,300')
    await expect(percentChange(page, 'freezing', 'rcp85')).toHaveText('+108%')
    // The range is left to the plot.
    await expect(figure(page, 'freezing')).not.toContainText('Range across')
    await expect(baseline(page, 'freezing')).toHaveCount(1)

    // Thawing: every model 2,000 against a zero baseline, so there's an
    // absolute change but no percent.
    await expect(projected(page, 'thawing')).toHaveText('2,000')
    await expect(baseline(page, 'thawing')).toHaveText('0')
    await expect(change(page, 'thawing')).toHaveText('+2,000')
    await expect(percentChange(page, 'thawing')).toHaveText('—')
    // No percent in the sentence, and a note says why.
    await expect(figure(page, 'thawing').locator('.percent-value')).toHaveCount(
      0
    )
    await expect(
      figure(page, 'thawing').locator('.design-index-near-zero')
    ).toBeVisible()

    // Every model counts, so nothing is flagged.
    await expect(section(page).locator('.design-index-exclusions')).toHaveCount(
      0
    )
    await expect(section(page).locator('.chart-controls').first()).toHaveClass(
      /no-print/
    )
  })

  test('Each plot has a row per scenario with a dot per model', async ({
    page,
  }) => {
    await openSection(page)

    for (const index of ['freezing', 'thawing']) {
      await expect(dots(page, index)).toHaveCount(18)
      for (const label of ['Moderate warming', 'Future extremes']) {
        await expect(
          plotRow(page, index, label).locator('.model-point')
        ).toHaveCount(9)
        await expect(
          plotRow(page, index, label).locator('.reference-median')
        ).toHaveCount(1)
      }
      // The models aren't named on the plot.
      for (const model of MODELS) {
        await expect(plot(page, index)).not.toContainText(model)
      }
    }
    const rcp45 = plotRow(page, 'freezing', 'Moderate warming')
    const rcp85 = plotRow(page, 'freezing', 'Future extremes')
    await expect(rcp45.locator('.row-label')).toHaveText(
      /Moderate warming\s+\(RCP 4\.5\)\s+median 1,500/
    )
    await expect(rcp85.locator('.row-label')).toHaveText(
      /Future extremes\s+\(RCP 8\.5\)\s+median 2,500/
    )
    // Each end of the range is labeled at its end, beside the bar or under
    // it.
    const ends = async row =>
      (await row.locator('.range-labels text').allTextContents())
        .map(text => text.trim())
        .join(' ')
    expect(await ends(rcp45)).toBe('1,100 1,900')
    expect(await ends(rcp85)).toBe('2,100 2,900')
    // One historical line through both rows.
    await expect(
      plot(page, 'freezing').locator('.reference-historical')
    ).toHaveCount(1)
    await expect(
      plot(page, 'freezing').locator('.reference-historical')
    ).toContainText('1,200')
    await expect(plot(page, 'freezing')).toHaveAttribute(
      'aria-label',
      /Historical baseline 1,200\. Moderate warming: ensemble median 1,500; 9 models range from 1,100 to 1,900\. Future extremes: ensemble median 2,500; 9 models range from 2,100 to 2,900\./
    )

    // The axis stays put when the preset period changes.
    const before = await tickLabels(page, 'freezing')
    await section(page).getByLabel('Period').selectOption('2070-2099')
    await expect(projected(page, 'freezing')).toHaveText('1,000')
    await expect(plot(page, 'freezing').locator('text.tick-label')).toHaveText(
      before
    )
  })

  test('A model missing data is named and left out of the median', async ({
    page,
  }) => {
    const warnings = []
    page.on('console', message => {
      if (message.type() === 'warning') warnings.push(message.text())
    })
    await openSection(page, freezingIndexIncomplete)

    // CCSM4 is missing a year under RCP 4.5 only.
    await expect(
      plotRow(page, 'freezing', 'Moderate warming').locator('.model-point')
    ).toHaveCount(8)
    await expect(
      plotRow(page, 'freezing', 'Future extremes').locator('.model-point')
    ).toHaveCount(9)

    // The other 8: (1,500 + 1,600) / 2.
    await expect(projected(page, 'freezing')).toHaveText('1,550')
    const note = section(page).locator('.design-index-exclusions')
    await expect(note).toContainText('8 of 9 models')
    await expect(note).toContainText(
      'CCSM4 (design freezing index, Moderate warming)'
    )
    expect(warnings.some(text => text.includes('CCSM4'))).toBe(true)

    await showNumbers(page)
    await expect(
      results(page, 'freezing').locator(
        'tbody.ensemble-rows[data-scenario="rcp45"] .ensemble-median'
      )
    ).toContainText('1,550')
    await expect(
      results(page, 'freezing').locator('tbody.scenario-heading th').first()
    ).toHaveText('Moderate warming, across 8 projections')
  })

  test('The historical label stays clear of the row labels when the values coincide', async ({
    page,
  }) => {
    // Historical 1,500, the same as the RCP 4.5 median.
    await openSection(page, freezingIndexNearEqual)

    const historical = plot(page, 'freezing').locator(
      '.reference-historical text'
    )
    await expect(historical).toBeVisible()
    const a = await historical.boundingBox()
    for (const label of ['Moderate warming', 'Future extremes']) {
      const b = await plotRow(page, 'freezing', label)
        .locator('.row-label')
        .boundingBox()
      const overlap =
        a.x < b.x + b.width &&
        b.x < a.x + a.width &&
        a.y < b.y + b.height &&
        b.y < a.y + a.height
      expect(overlap).toBe(false)
    }
  })

  test('Without a historical value nothing is drawn for it', async ({
    page,
  }) => {
    await openSection(page, freezingIndexNoHistorical)

    await expect(baseline(page, 'freezing')).toHaveText('not available')
    await expect(change(page, 'freezing')).toHaveText('—')
    await expect(change(page, 'freezing', 'rcp85')).toHaveText('—')
    await expect(
      plot(page, 'freezing').locator('.reference-historical')
    ).toHaveCount(0)
    await expect(
      plot(page, 'freezing').locator('.reference-median')
    ).toHaveCount(2)
    await expect(plot(page, 'freezing')).toHaveAttribute(
      'aria-label',
      /Historical baseline not available/
    )
  })

  test('A custom period is at least 10 years', async ({ page }) => {
    await openSection(page)
    await expect(section(page).locator('.design-index-min-note')).toHaveCount(0)

    await section(page).getByLabel('Period').selectOption('custom')
    await section(page).getByLabel('Start year').selectOption('2040')
    const end = section(page).getByLabel('End year')
    await expect(end.locator('option').first()).toHaveText('2049')
    await expect(end.locator('option[value="2048"]')).toHaveCount(0)
    await end.selectOption('2049')
    await expect(section(page).locator('.design-index-min-note')).toContainText(
      'Custom periods are at least 10 years long. A best practice for using climate projections'
    )
    await expect(
      section(page).locator('.design-index-period-note')
    ).toContainText('This period has 10 years')
    await expect(
      section(page).getByLabel('Start year').locator('option').last()
    ).toHaveText('2090')
  })

  test('End year follows a later start year', async ({ page }) => {
    await openSection(page)
    await section(page).getByLabel('Period').selectOption('custom')
    // Custom starts from the preset that was showing, with the same result.
    await expect(section(page).getByLabel('Start year')).toHaveValue('2030')
    await expect(section(page).getByLabel('End year')).toHaveValue('2059')
    await expect(projected(page, 'freezing')).toHaveText('1,500')
    await section(page).getByLabel('Start year').selectOption('2070')

    // At least 10 years: 2070-2079.
    await expect(section(page).getByLabel('End year')).toHaveValue('2079')
    await expect(
      section(page).getByLabel('End year').locator('option[value="2078"]')
    ).toHaveCount(0)
  })

  test('Metric units convert values but not the percent change', async ({
    page,
  }) => {
    await openSection(page)
    await page.getByRole('radio', { name: 'Metric' }).click()

    // 1,500 x 5/9 = 833, 1,200 x 5/9 = 667, 300 x 5/9 = 167.
    await expect(projected(page, 'freezing')).toHaveText('833')
    await expect(baseline(page, 'freezing')).toHaveText('667')
    await expect(change(page, 'freezing')).toHaveText('+167')
    await expect(percentChange(page, 'freezing')).toHaveText('+25%')
    await expect(figure(page, 'freezing')).toContainText('°C·days')
  })

  test('Downloads carry the context and the numbers', async ({ page }) => {
    await openSection(page)
    const downloads = figure(page, 'freezing').locator('.chart-download')
    const read = async name => {
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        downloads.getByRole('button', { name }).click(),
      ])
      return fs.readFileSync(await download.path(), 'utf8')
    }

    const svg = await read('SVG')
    // The title wraps onto several lines; read it as one.
    const text = svg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    expect(text).toContain(
      'Design freezing index, °F·days: moderate warming and future extremes, 2030–2059'
    )
    expect(svg).toContain('Historical baseline 1,200')
    expect(svg).toContain('One dot per projection')
    expect(svg).toContain('Range of projections')
    // No subtitle under the title, and no CSV here: the data panel offers
    // the data.
    expect(svg).not.toContain('ensemble median 1,500 (9 of 9 models')
    await expect(downloads.getByRole('button', { name: 'CSV' })).toHaveCount(0)
  })

  test('The detail sections start closed', async ({ page }) => {
    await openSection(page)
    const method = section(page).locator('details.design-index-method')
    await expect(method).not.toHaveAttribute('open')
    await expect(
      section(page).locator('details.design-index-distributions')
    ).toHaveCount(0)

    await showNumbers(page)
    const table = results(page, 'freezing')
    await expect(table.locator('caption')).toHaveText(
      '2030–2059 design freezing index, °F·days: mean plus 1.5 standard deviations of each projection’s annual values'
    )
    // Only the ensemble statistics and the baseline: no row per model.
    await expect(table.locator('[data-model]')).toHaveCount(0)
    await expect(table.locator('thead th')).toHaveText([
      'Statistic',
      'Design index',
      'Change',
      'Change (%)',
    ])
    await expect(
      table.locator('tbody.ensemble-rows[data-scenario="rcp45"] th')
    ).toHaveText(['Median', 'Mean', 'Minimum', 'Maximum'])
    await expect(table.locator('tbody.scenario-heading th').first()).toHaveText(
      'Moderate warming, across 9 projections'
    )
    await expect(table.locator('.historical-row th')).toHaveText(
      /Historical baseline\s*\(1980–2009\)/
    )
    // Every statistic's change is from the baseline, 1,200.
    await expect(
      table.locator(
        'tbody.ensemble-rows[data-scenario="rcp45"] .ensemble-min td'
      )
    ).toHaveText(['1,100', '−100', '−8%'])
    await expect(
      table.locator(
        'tbody.ensemble-rows[data-scenario="rcp45"] .ensemble-max td'
      )
    ).toHaveText(['1,900', '+700', '+58%'])
    await expect(
      table.locator(
        'tbody.ensemble-rows[data-scenario="rcp45"] .ensemble-median'
      )
    ).toContainText('1,500')
    await expect(
      table.locator(
        'tbody.ensemble-rows[data-scenario="rcp85"] .ensemble-median'
      )
    ).toContainText('2,500')

    await method.locator('summary').click()
    await expect(method).toContainText('calendar year')
    await expect(method).toContainText('every projection is weighted equally')
    await expect(method).toContainText(
      'the mean of the annual values plus 1.5 standard deviations'
    )
    await expect(method).toContainText('UFC 3-130-01 (2026) prescribes')
    await expect(
      method.getByRole('link', { name: 'UFC 3-130-01' })
    ).toHaveAttribute('href', '/guidance#frost-depth-references')
  })

  test('A narrow screen stacks the plots without side-scrolling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await openSection(page)

    const freezingBox = await plot(page, 'freezing').boundingBox()
    const thawingBox = await plot(page, 'thawing').boundingBox()
    expect(thawingBox.y).toBeGreaterThan(freezingBox.y + freezingBox.height)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('Calculator links for design indices are gone', async ({ page }) => {
    await openSection(page)

    await expect(page.locator('a[href*="design_freezing_index"]')).toHaveCount(
      0
    )
    await expect(page.locator('a[href*="design_thawing_index"]')).toHaveCount(0)
  })

  test('A late failure from a previous place is ignored', async ({ page }) => {
    const designIndexErrors = []
    page.on('console', message => {
      if (message.text().includes('Failed to load design index data')) {
        designIndexErrors.push(message.text())
      }
    })
    await fulfillReport(page, reportFixture)
    // The first place's degree-day requests hang until released, then fail.
    let releaseFirstPlace
    const firstPlaceReleased = new Promise(
      resolve => (releaseFirstPlace = resolve)
    )
    await page.route('**/degree_days/**', async route => {
      if (route.request().url().includes('/64.8378/')) {
        await firstPlaceReleased
        await route.fulfill({ status: 500, body: 'Internal Server Error' })
      } else {
        await route.fallback()
      }
    })
    await gotoHydrated(page, resilienceReportUrl)
    await expect(section(page)).toBeVisible()

    // Move to another place inside the app, so the first request is still
    // in flight.
    await page.evaluate(async () => {
      const router = window.useNuxtApp().$router
      await router.push('/')
      await router.push('/report/61.2181/-149.9003')
    })
    await expect(projected(page, 'freezing')).toHaveText('1,500')
    await expect(tocLink(page)).toBeVisible()

    const staleResponses = ['freezing_index', 'thawing_index'].map(index =>
      page.waitForResponse(
        response =>
          response.url().includes(index) && response.url().includes('/64.8378/')
      )
    )
    releaseFirstPlace()
    await Promise.all(staleResponses)
    // Let the rejected fetches settle before checking nothing reacted.
    await page.evaluate(() => new Promise(requestAnimationFrame))
    expect(designIndexErrors).toEqual([])
    await expect(tocLink(page)).toBeVisible()
    await expect(section(page)).not.toContainText('couldn’t be loaded')
  })

  test('Degree-day failure only affects this section', async ({ page }) => {
    await fulfillReport(page, reportFixture)
    await page.route('**/degree_days/**', route =>
      route.fulfill({ status: 500, body: 'Internal Server Error' })
    )
    await gotoHydrated(page, resilienceReportUrl)

    await expect(section(page)).toContainText('couldn’t be loaded')
    const retry = section(page).getByRole('button', { name: 'Try again' })
    await expect(retry).toBeVisible()
    await expect(tocLink(page)).toHaveCount(0)
    await expect(page.locator('section#temperature-indices')).toBeVisible()
    await expect(page.locator('h3#freezing-index')).toBeVisible()

    await page.unroute('**/degree_days/**')
    await fulfillDegreeDays(page)
    await retry.click()
    await expect(projected(page, 'freezing')).toHaveText('1,500')
    await expect(tocLink(page)).toBeVisible()
  })
})

test.describe('Guidance: Modified Berggren frost depth', () => {
  test('The anchor shows the method write-up and its references', async ({
    page,
  }) => {
    await gotoHydrated(page, url + '/guidance#modified-berggren-frost-depth')

    const heading = page.locator('h3#modified-berggren-frost-depth')
    await expect(heading).toBeVisible()
    await expect(heading).toHaveText('Modified Berggren frost depth')
    await expect(heading).toBeInViewport()

    const references = page.locator('.frost-depth-references > p')
    await expect(references).toHaveCount(7)
    await expect(
      references.locator('a', { hasText: 'ufc_3_130_06_2004.pdf' })
    ).toHaveAttribute(
      'href',
      'https://www.wbdg.org/FFC/DOD/UFC/INACTIVE/ufc_3_130_06_2004.pdf'
    )
    await expect(
      references.filter({ hasText: 'UFC 3-130-03, version September 30, 2026' })
    ).toHaveCount(1)
    await expect(
      references.filter({ hasText: 'UFC 3-130-01, version July 31, 2026' })
    ).toHaveCount(1)
    await expect(page.locator('.content.prose')).toContainText(
      'The design freezing index is the mean annual freezing index plus 1.5 times its standard deviation'
    )
  })
})

test.describe('Modified Berggren frost depth', () => {
  const section = page => page.locator('section#frost-depth')
  const field = (page, key) => section(page).locator(`#frost-depth-${key}`)
  const fieldUnit = (page, key) =>
    section(page).locator(`[data-input="${key}"] .frost-depth-unit`)
  const message = (page, key) =>
    section(page).locator(`#frost-depth-${key}-message`)
  const summary = page => section(page).locator('.frost-depth-summary')
  const baseline = page => summary(page).locator('.baseline-value')
  const scenario = (page, key) =>
    summary(page).locator(`.frost-depth-scenario[data-scenario="${key}"]`)
  const projected = (page, key) =>
    scenario(page, key).locator('.projected-value')
  const change = (page, key) => scenario(page, key).locator('.change-value')
  const inputsUsed = page => section(page).locator('.frost-depth-inputs-used')
  const exclusions = page => section(page).locator('.frost-depth-exclusions')
  const statRows = (page, key) =>
    section(page).locator(`tbody.ensemble-rows[data-scenario="${key}"] tr`)
  const statCells = (page, key, stat) =>
    section(page).locator(
      `tbody.ensemble-rows[data-scenario="${key}"] tr.ensemble-${stat} td`
    )
  const scenarioHeading = (page, index) =>
    section(page).locator('tbody.scenario-heading th').nth(index)
  const calculation = page => section(page).locator('.frost-depth-calculation')
  const stepCells = (page, step) =>
    calculation(page).locator(`tr[data-step="${step}"] td`)
  const tocLink = page => page.locator('.report-toc a[href="#frost-depth"]')
  const designIndexToc = page =>
    page.locator('.report-toc a[href="#design-index"]')

  // Answers the degree-day requests with the given series; routes added
  // later take precedence over fulfillReport's.
  const openSection = async (
    page,
    { freezing = frostFreezing, thawing = frostThawing } = {}
  ) => {
    await fulfillReport(page, reportFixture)
    await page.route('**/degree_days/**', route =>
      route.fulfill({
        status: 200,
        json: route.request().url().includes('freezing_index')
          ? freezing
          : thawing,
      })
    )
    await gotoHydrated(page, resilienceReportUrl)
    await expect(projected(page, 'rcp45')).toBeVisible()
  }

  test('The section comes last and starts from the defaults', async ({
    page,
  }) => {
    await openSection(page)

    await expect(section(page).locator('h2')).toHaveText(
      'Modified Berggren frost depth'
    )
    await expect(
      page.locator('.report-toc li:has(a[href="#hydrology"]) + li a')
    ).toHaveAttribute('href', '#frost-depth')
    await expect(page.locator('.report-toc li:last-child a')).toHaveAttribute(
      'href',
      '#frost-depth'
    )
    await expect(
      page.locator('section#frost-depth + aside.report-about')
    ).toHaveCount(1)
    await expect(
      section(page).locator(
        '.frost-depth-note a[href="/guidance#modified-berggren-frost-depth"]'
      )
    ).toBeVisible()

    await expect(section(page).locator('.frost-depth-period')).toHaveValue(
      '2030-2059'
    )
    // No number of coldest years to choose: the design freezing index is the
    // mean plus 1.5 standard deviations.
    await expect(section(page).locator('.frost-depth-n')).toHaveCount(0)
    const defaults = {
      dryUnitWeight: ['100', 'lb/ft³'],
      waterContent: ['15', '%'],
      conductivity: ['0.78', 'BTU/hr·ft·°F'],
      seasonLength: ['200', 'days'],
      nFreezing: ['0.75', null],
      nTemperature: ['1', null],
    }
    for (const [key, [value, unit]] of Object.entries(defaults)) {
      await expect(field(page, key)).toHaveValue(value)
      if (unit) await expect(fieldUnit(page, key)).toHaveText(unit)
    }
    // The method takes the mean of the frozen and unfrozen conductivities.
    await expect(
      section(page).getByLabel('Average thermal conductivity')
    ).toHaveValue('0.78')
  })

  test('The summary gives the baseline, the medians and the change', async ({
    page,
  }) => {
    await openSection(page)

    // Daymet: freezing index 4,500 and 23 °F give 6.49 ft. The median model
    // has 4,000 and 25 °F under RCP 4.5, which is 6.29 ft, and 3,000 and
    // 25 °F under RCP 8.5, 5.42 ft.
    await expect(baseline(page)).toHaveText('6.5 feet')
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')
    await expect(change(page, 'rcp45')).toHaveText('(−0.2 feet, −3%)')
    await expect(projected(page, 'rcp85')).toHaveText('5.4 feet')
    await expect(change(page, 'rcp85')).toHaveText('(−1.1 feet, −17%)')
  })

  test('Results follow the inputs, and the inputs used are printed', async ({
    page,
  }) => {
    await openSection(page)
    // On screen the fields show the inputs, so the line is for print only.
    await expect(inputsUsed(page)).toBeHidden()
    await expect(inputsUsed(page)).toContainText('15% water content')

    await field(page, 'waterContent').fill('20')
    // 5.52 ft for the median model, 5.72 ft for Daymet.
    await expect(projected(page, 'rcp45')).toHaveText('5.5 feet')
    await expect(baseline(page)).toHaveText('5.7 feet')
    await expect(inputsUsed(page)).toContainText('20% water content')

    await page.emulateMedia({ media: 'print' })
    await expect(inputsUsed(page)).toBeVisible()
    await expect(section(page).locator('.frost-depth-inputs')).toBeHidden()
  })

  test('A missing or out-of-range value holds the results', async ({
    page,
  }) => {
    await openSection(page)
    const water = field(page, 'waterContent')

    await water.fill('')
    await water.blur()
    await expect(message(page, 'waterContent')).toHaveText(
      'Enter a value from 1 to 100%.'
    )
    await expect(water).toHaveAttribute('aria-invalid', 'true')
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')

    await water.fill('120')
    await water.blur()
    await expect(message(page, 'waterContent')).toBeVisible()
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')
    await expect(inputsUsed(page)).toContainText('15% water content')

    await water.fill('20')
    await expect(message(page, 'waterContent')).toHaveCount(0)
    await expect(water).not.toHaveAttribute('aria-invalid', 'true')
    await expect(projected(page, 'rcp45')).toHaveText('5.5 feet')
  })

  test('Typing a value shows no message on the way', async ({ page }) => {
    await openSection(page)
    const weight = field(page, 'dryUnitWeight')

    await weight.fill('')
    await weight.pressSequentially('1')
    await expect(message(page, 'dryUnitWeight')).toHaveCount(0)
    await weight.pressSequentially('20')
    await expect(weight).toHaveValue('120')
    await expect(message(page, 'dryUnitWeight')).toHaveCount(0)
    // 120 lb/ft³ gives 5.74 ft for the median model.
    await expect(projected(page, 'rcp45')).toHaveText('5.7 feet')
  })

  test('Switching units converts the entered values and the depths', async ({
    page,
  }) => {
    await openSection(page)
    await field(page, 'dryUnitWeight').fill('120')
    await expect(projected(page, 'rcp45')).toHaveText('5.7 feet')

    await page.getByRole('radio', { name: 'Metric' }).click()
    // 120 x 16.0185 = 1,922 kg/m³; 5.74 ft = 1.75 m, 5.93 ft = 1.81 m.
    await expect(field(page, 'dryUnitWeight')).toHaveValue('1922')
    await expect(fieldUnit(page, 'dryUnitWeight')).toHaveText('kg/m³')
    await expect(field(page, 'conductivity')).toHaveValue('1.35')
    await expect(fieldUnit(page, 'conductivity')).toHaveText('W/m·K')
    await expect(projected(page, 'rcp45')).toHaveText('1.75 meters')
    await expect(baseline(page)).toHaveText('1.81 meters')

    await page.getByRole('radio', { name: 'Imperial' }).click()
    await expect(field(page, 'dryUnitWeight')).toHaveValue('120')
    await expect(field(page, 'conductivity')).toHaveValue('0.78')
    await expect(projected(page, 'rcp45')).toHaveText('5.7 feet')
  })

  test('The table gives the ensemble median and range', async ({ page }) => {
    await openSection(page)

    // The table is the section's only display: shown, not behind a toggle.
    await expect(section(page).locator('.frost-depth-results')).toBeVisible()
    await expect(section(page).locator('svg.chart')).toHaveCount(0)
    for (const key of ['rcp45', 'rcp85']) {
      await expect(statRows(page, key).locator('th')).toHaveText([
        'Median',
        'Minimum',
        'Maximum',
      ])
    }
    // Against a 6.49 ft baseline: median 6.29 ft (−0.21, −3%), shallowest
    // 5.96 ft (−0.54, −8%), deepest 6.60 ft.
    await expect(statCells(page, 'rcp45', 'median')).toHaveText([
      '6.3',
      '−0.2',
      '−3%',
    ])
    await expect(statCells(page, 'rcp45', 'min')).toHaveText([
      '6.0',
      '−0.5',
      '−8%',
    ])
    await expect(statCells(page, 'rcp45', 'max').first()).toHaveText('6.6')
    await expect(statCells(page, 'rcp85', 'median')).toHaveText([
      '5.4',
      '−1.1',
      '−17%',
    ])
    await expect(section(page).locator('.historical-row td')).toHaveText([
      '6.5',
      '',
    ])

    await page.getByRole('radio', { name: 'Metric' }).click()
    // 6.29 ft = 1.92 m; −0.21 ft = −0.06 m.
    await expect(statCells(page, 'rcp45', 'median')).toHaveText([
      '1.92',
      '−0.06',
      '−3%',
    ])
  })

  test('The calculation shows each step for the baseline and the medians', async ({
    page,
  }) => {
    await openSection(page)
    await expect(calculation(page).locator('table')).toBeHidden()
    await calculation(page).locator('summary').click()

    await expect(
      calculation(page).locator('.frost-depth-soil-terms li')
    ).toHaveText([
      /=\s*2,160\s*BTU\/ft³\s*$/,
      /=\s*28\.25\s*BTU\/\(ft³·°F\)\s*$/,
    ])
    await expect(calculation(page).locator('thead th[data-column]')).toHaveText(
      [
        /Historical baseline\s*\(1980–2009\)/,
        /Moderate warming\s*median$/,
        /Future extremes\s*median$/,
      ]
    )
    await expect(
      calculation(page)
        .locator('.frost-depth-equations:not(.frost-depth-soil-terms) li')
        .first()
    ).toHaveText(/^\s*F\s*=\s*F\s*―\s*\+\s*1\.5\s*s\s*$/)
    // Daymet: 4,500 °F·days and 23 °F. The RCP 4.5 median model: 4,000 and
    // 25 °F. The RCP 8.5 median model: 3,000 and 25 °F. Every year of a
    // series is the same, so there's no spread.
    const expected = {
      fimean: ['4,500', '4,000', '3,000'],
      fisd: ['0', '0', '0'],
      fi: ['4,500', '4,000', '3,000'],
      nfi: ['3,375', '3,000', '2,250'],
      maat: ['23.0', '25.0', '25.0'],
      vs: ['16.88', '15.00', '11.25'],
      vo: ['9.00', '7.00', '7.00'],
      alpha: ['0.533', '0.467', '0.622'],
      mu: ['0.221', '0.196', '0.147'],
      lambda: ['0.849', '0.872', '0.867'],
      depth: ['6.49', '6.29', '5.42'],
    }
    for (const [step, cells] of Object.entries(expected)) {
      await expect(stepCells(page, step)).toHaveText(cells)
    }
    await expect(
      calculation(page).locator('.frost-depth-calculation-note')
    ).toHaveCount(0)

    // Imperial whatever the units, as UFC 3-130-06 is.
    await page.getByRole('radio', { name: 'Metric' }).click()
    await expect(stepCells(page, 'depth')).toHaveText(expected.depth)
  })

  test('With an even count, the calculation shows the middle two', async ({
    page,
  }) => {
    await openSection(page, { thawing: frostThawingIncomplete })
    await calculation(page).locator('summary').click()

    // CCSM4 is out under RCP 4.5, so 8 models remain: the middle two have
    // 4,000 and 4,100 °F·days, 6.29 and 6.37 ft.
    await expect(calculation(page).locator('thead th[data-column]')).toHaveText(
      [
        /Historical baseline/,
        /Moderate warming\s*middle two, shallower$/,
        /Moderate warming\s*middle two, deeper$/,
        /Future extremes\s*median$/,
      ]
    )
    await expect(stepCells(page, 'depth')).toHaveText([
      '6.49',
      '6.29',
      '6.37',
      '5.42',
    ])
    await expect(
      calculation(page).locator('.frost-depth-calculation-note')
    ).toHaveText(
      'Moderate warming: with an even number of projections, the median, 6.33 feet, is the mean of the middle two depths.'
    )
  })

  test('A model missing a year is named and left out', async ({ page }) => {
    await openSection(page, { thawing: frostThawingIncomplete })

    await expect(exclusions(page)).toContainText(
      '8 of 9 models used: CCSM4 (Moderate warming) has no data for part of 2030–2059.'
    )
    await expect(scenarioHeading(page, 0)).toContainText('across 8 projections')
    await expect(scenarioHeading(page, 1)).toContainText('across 9 projections')
    // The median of the other 8 is 6.33 ft.
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')
  })

  test('A model with no seasonal frost is left out of the median', async ({
    page,
  }) => {
    await openSection(page, {
      freezing: frostFreezingNoFrost,
      thawing: frostThawingNoFrost,
    })

    await expect(scenarioHeading(page, 0)).toContainText('across 8 projections')
    // inmcm4 (4,100) is out, so the middle two of the other 8 are 3,900 and
    // 4,000 °F·days: 6.21 and 6.29 ft, a median of 6.25 ft.
    await expect(statCells(page, 'rcp45', 'median').first()).toHaveText('6.2')
    await expect(exclusions(page)).toContainText(
      'no seasonal frost: inmcm4 (Moderate warming).'
    )
  })

  test('Its period is separate from the design index section’s', async ({
    page,
  }) => {
    await openSection(page)
    const own = section(page).locator('.frost-depth-period')
    const designIndex = page.locator(
      'section#design-index .design-index-period'
    )

    await own.selectOption('2040-2069')
    await expect(designIndex).toHaveValue('2030-2059')
    await designIndex.selectOption('2070-2099')
    await expect(own).toHaveValue('2040-2069')
  })

  test('A period under 30 years says its depths are less certain', async ({
    page,
  }) => {
    await openSection(page)
    const note = section(page).locator('.frost-depth-period-note')
    await expect(note).toHaveCount(0)

    await section(page).getByLabel('Period').selectOption('custom')
    await section(page).getByLabel('Start year').selectOption('2040')
    await section(page).getByLabel('End year').selectOption('2055')
    await expect(note).toContainText('This period has 16 years')
  })

  test('Both sections share one load of the degree-day series', async ({
    page,
  }) => {
    const requests = []
    page.on('request', request => {
      const match = request.url().match(/degree_days\/(\w+)\/([\d.-]+)\//)
      if (match) requests.push(`${match[1]} ${match[2]}`)
    })
    await openSection(page)
    await expect(page.locator('section#design-index svg.chart')).toHaveCount(2)
    expect(requests.sort()).toEqual([
      'freezing_index 64.8378',
      'thawing_index 64.8378',
    ])

    // A second place makes one new pair; coming back to the first makes
    // none.
    await page.evaluate(async () => {
      const router = window.useNuxtApp().$router
      await router.push('/report/61.2181/-149.9003')
    })
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')
    await page.evaluate(async () => {
      const router = window.useNuxtApp().$router
      await router.push('/report/64.8378/-147.7164')
    })
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')
    expect(requests.sort()).toEqual([
      'freezing_index 61.2181',
      'freezing_index 64.8378',
      'thawing_index 61.2181',
      'thawing_index 64.8378',
    ])
  })

  test('Degree-day failure drops the section until a retry loads it', async ({
    page,
  }) => {
    await fulfillReport(page, reportFixture)
    await page.route('**/degree_days/**', route =>
      route.fulfill({ status: 500, body: 'Internal Server Error' })
    )
    await gotoHydrated(page, resilienceReportUrl)

    await expect(section(page)).toContainText('couldn’t be loaded')
    await expect(page.locator('section#design-index')).toContainText(
      'couldn’t be loaded'
    )
    await expect(tocLink(page)).toHaveCount(0)
    await expect(designIndexToc(page)).toHaveCount(0)
    await expect(page.locator('section#hydrology')).toBeVisible()

    await page.unroute('**/degree_days/**')
    await page.route('**/degree_days/**', route =>
      route.fulfill({
        status: 200,
        json: route.request().url().includes('freezing_index')
          ? frostFreezing
          : frostThawing,
      })
    )
    await section(page).getByRole('button', { name: 'Try again' }).click()
    await expect(projected(page, 'rcp45')).toHaveText('6.3 feet')
    await expect(tocLink(page)).toBeVisible()
    await expect(designIndexToc(page)).toHaveCount(0)

    await page
      .locator('section#design-index')
      .getByRole('button', { name: 'Try again' })
      .click()
    await expect(designIndexToc(page)).toBeVisible()
  })
})
