import { test, expect } from '@playwright/test'
import { freezingIndex, thawingIndex } from './fixtures/degree-days.js'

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
  const result = (page, index) =>
    section(page).locator(`.design-index-results tr[data-index="${index}"]`)
  const projected = (page, index) =>
    result(page, index).locator('.projected-value')
  const baseline = (page, index) =>
    result(page, index).locator('.baseline-value')
  const change = (page, index) => result(page, index).locator('.percent-change')
  const yearsUsed = (page, index) =>
    section(page).locator(`.design-index-years[data-index="${index}"]`)
  const showNumbers = page =>
    section(page).locator('summary', { hasText: 'Show the numbers' }).click()
  const strip = (page, index, row) =>
    section(page).locator(
      `.design-index-chart[data-index="${index}"] [data-strip="${row}"]`
    )
  const tocLink = page => page.locator('.report-toc a[href="#design-index"]')

  const openSection = async page => {
    await fulfillReport(page, reportFixture)
    await gotoHydrated(page, resilienceReportUrl)
    await expect(projected(page, 'freezing')).toHaveText('4,800')
  }

  test('Defaults compute both indices against the baseline', async ({
    page,
  }) => {
    await openSection(page)

    await expect(section(page).locator('h2')).toHaveText(
      'Design freezing & thawing index'
    )
    await expect(tocLink(page)).toBeVisible()
    // The new section follows the degree-days section.
    await expect(
      page.locator('.report-toc li:has(a[href="#temperature-indices"]) + li a')
    ).toHaveAttribute('href', '#design-index')

    // Inputs default to RCP 4.5, 2030-2059, N = 3.
    await expect(
      section(page).getByRole('radio', { name: 'RCP 4.5' })
    ).toBeChecked()
    await expect(section(page).getByLabel('Start year')).toHaveValue('2030')
    await expect(section(page).getByLabel('End year')).toHaveValue('2059')
    await expect(
      section(page).getByLabel('Number of most extreme years')
    ).toHaveValue('3')

    // Freezing, RCP 4.5: 5000, 4800, 4600 -> 4800. Baseline 1980-2009:
    // 6000, 5000, 4000 -> 5000 (the 9000 planted in 2012 is outside it).
    // Change: -4%.
    await expect(baseline(page, 'freezing')).toHaveText('5,000')
    await expect(change(page, 'freezing')).toHaveText('−4%')

    // Thawing, RCP 4.5: 3000 x 3 -> 3000. The 1980-2009 baseline is all
    // zero (the 500 planted in 2015 is outside it), so the change is a dash.
    await expect(projected(page, 'thawing')).toHaveText('3,000')
    await expect(baseline(page, 'thawing')).toHaveText('0')
    await expect(change(page, 'thawing')).toHaveText('—')

    // The finding sentence names the inputs and both results.
    const lede = section(page).locator('.lede')
    await expect(lede).toContainText('RCP 4.5')
    await expect(lede).toContainText('2030–2059')
    await expect(lede).toContainText('4,800')
    await expect(lede).toContainText('−4%')
    await expect(lede).toContainText('3,000')
    await expect(section(page)).toContainText('1980–2009')

    // The controls don't print.
    await expect(section(page).locator('.chart-controls')).toHaveClass(
      /no-print/
    )
  })

  test('The chart shows the pool and the baseline, top N marked', async ({
    page,
  }) => {
    await openSection(page)

    // 9 models x 30 years under RCP 4.5, and 30 baseline years.
    await expect(strip(page, 'freezing', 'pool').locator('circle')).toHaveCount(
      270
    )
    await expect(
      strip(page, 'freezing', 'baseline').locator('circle')
    ).toHaveCount(30)
    await expect(
      strip(page, 'freezing', 'pool').locator('circle.is-top')
    ).toHaveCount(3)
    await expect(
      strip(page, 'freezing', 'baseline').locator('circle.is-top')
    ).toHaveCount(3)
    await expect(strip(page, 'freezing', 'pool')).toContainText('4,800')
  })

  test('Scenario changes projections but not the baseline', async ({
    page,
  }) => {
    await openSection(page)
    await section(page).getByRole('radio', { name: 'RCP 8.5' }).click()

    // Freezing, RCP 8.5: 8000, 1000, 1000 -> 3333.
    await expect(projected(page, 'freezing')).toHaveText('3,333')
    await expect(baseline(page, 'freezing')).toHaveText('5,000')
    await expect(section(page).locator('.lede')).toContainText('RCP 8.5')
  })

  test('N changes projections and the baseline', async ({ page }) => {
    await openSection(page)
    await section(page)
      .getByLabel('Number of most extreme years')
      .selectOption('4')

    // Freezing, RCP 4.5: adds CCSM4 2059 (4500), so the end year is
    // inclusive -> 4725. Baseline: adds a background 3000 -> 4500.
    await expect(projected(page, 'freezing')).toHaveText('4,725')
    await expect(baseline(page, 'freezing')).toHaveText('4,500')
    await expect(
      strip(page, 'freezing', 'pool').locator('circle.is-top')
    ).toHaveCount(4)
  })

  test('Years used lists the model-years behind each result', async ({
    page,
  }) => {
    await openSection(page)
    await section(page).getByRole('radio', { name: 'RCP 8.5' }).click()
    await showNumbers(page)

    // Ties at 1000 break by year, then model name.
    const rows = yearsUsed(page, 'freezing').locator('tbody.projected-years tr')
    await expect(rows).toHaveCount(3)
    await expect(rows.nth(0)).toContainText('CCSM4')
    await expect(rows.nth(0)).toContainText('2040')
    await expect(rows.nth(0)).toContainText('8,000')
    await expect(rows.nth(1)).toContainText('ACCESS1-3')
    await expect(rows.nth(1)).toContainText('2030')
    await expect(rows.nth(2)).toContainText('CCSM4')
    await expect(rows.nth(2)).toContainText('2030')

    const baselineRows = yearsUsed(page, 'freezing').locator(
      'tbody.baseline-years tr'
    )
    await expect(baselineRows).toHaveCount(3)
    await expect(baselineRows.nth(0)).toContainText('2000')
    await expect(baselineRows.nth(0)).toContainText('6,000')
  })

  test('Metric units convert values but not the percent change', async ({
    page,
  }) => {
    await openSection(page)
    await page.getByRole('radio', { name: 'Metric' }).click()

    // 4800 x 5/9 = 2667, 5000 x 5/9 = 2778.
    await expect(projected(page, 'freezing')).toHaveText('2,667')
    await expect(baseline(page, 'freezing')).toHaveText('2,778')
    await expect(change(page, 'freezing')).toHaveText('−4%')
    await expect(section(page).locator('.lede')).toContainText('2,667 °C·days')
  })

  test('End year follows a later start year', async ({ page }) => {
    await openSection(page)
    await section(page).getByLabel('Start year').selectOption('2070')

    await expect(section(page).getByLabel('End year')).toHaveValue('2070')
    await expect(
      section(page).getByLabel('End year').locator('option[value="2069"]')
    ).toHaveCount(0)
    await expect(projected(page, 'freezing')).toHaveText('1,000')
  })

  test('A pool smaller than N averages what is there', async ({ page }) => {
    await openSection(page)
    await section(page).getByLabel('End year').selectOption('2030')
    await section(page)
      .getByLabel('Number of most extreme years')
      .selectOption('10')

    // One year x 9 models = 9 model-years, all 1000.
    await expect(projected(page, 'freezing')).toHaveText('1,000')
    await expect(section(page)).toContainText('only 9 model-years')
  })

  test('Calculator links for design indices are gone', async ({ page }) => {
    await openSection(page)

    await expect(page.locator('a[href*="design_freezing_index"]')).toHaveCount(
      0
    )
    await expect(page.locator('a[href*="design_thawing_index"]')).toHaveCount(0)
    await expect(
      page.locator('section#temperature-indices a[href*="Berggren"]')
    ).toHaveCount(1)
    await expect(
      page.locator('section#temperature a[href*="Berggren"]')
    ).toHaveCount(1)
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
    await expect(projected(page, 'freezing')).toHaveText('4,800')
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
    await expect(projected(page, 'freezing')).toHaveText('4,800')
    await expect(tocLink(page)).toBeVisible()
  })
})
