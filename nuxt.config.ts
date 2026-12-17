import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Some properties reused in the OpenGraph tags.
const metas = {
  title: 'Arctic Engineering Data Support System (Arctic-EDS)',
  description:
    'Access projected climate model and environmental data for Alaska.',
  preview: '/preview.jpg',
  url: 'https://arcticeds.org',
}

// Content shown when JavaScript is disabled. This was the <noscript> block
// in the Nuxt 2 app.html template; Nuxt 4 has no HTML template, so it is
// injected at the top of <body> through the head config instead.
const noscriptHtml = readFileSync(
  fileURLToPath(new URL('./app/assets/noscript.html', import.meta.url)),
  'utf8'
)

export default defineNuxtConfig({
  compatibilityDate: '2026-09-12',

  // Nuxt 2 used `target: 'static'`. In Nuxt 4 the equivalent is
  // `nuxt generate`, which prerenders every route it can find.
  ssr: true,

  app: {
    // Was `<div class="hide-if-noscript">{{ APP }}</div>` in app.html.
    rootAttrs: { class: 'hide-if-noscript' },

    // Global page headers
    head: {
      title: 'Arctic-EDS',
      htmlAttrs: {
        lang: 'en',
      },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { key: 'description', name: 'description', content: '' },
        { name: 'format-detection', content: 'telephone=no' },
        { itemprop: 'name', content: metas.title },
        { itemprop: 'description', content: metas.description },
        { itemprop: 'image', content: metas.preview },
        { property: 'og:title', content: metas.title },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: metas.url },
        { property: 'og:image', content: metas.preview },
        { property: 'og:description', content: metas.description },
        { property: 'og:site_name', content: metas.title },
      ],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
      // No icon font: the site's two icons are inline SVGs from Material
      // Design Icons (PlaceSearch.vue, LoadingStatus.vue). The full icon
      // font was about 360 KB to download.
      script: [
        {
          async: true,
          defer: true,
          'data-website-id': '1f4a98e7-d5cb-4295-82fc-5a4d41328038',
          src: 'https://umami.snap.uaf.edu/script.js',
          'data-domains': 'arcticeds.org',
          'data-do-not-track': 'true',
        },
      ],
      noscript: [{ innerHTML: noscriptHtml, tagPosition: 'bodyOpen' }],
    },
  },

  // Global CSS
  //
  // IBM Plex Sans, drawn for IBM's engineering documentation, sets
  // everything, the wordmark and tables included, in three weights: 400 for
  // text, 600 for semibold and 700 for bold. Plex Sans stops at 700, so
  // Bulma's titles and content headings, which ask for 800, get 700. Bulma's
  // buttons ask for 500 and get 400, the nearest lighter weight. There's no
  // italic face: the browser slants the regular one for the few <i> terms.
  //
  // The fonts are served from the site itself (@fontsource/ibm-plex-sans,
  // bundled by Vite), not from Google Fonts. Each weight's stylesheet lists
  // every script with a unicode-range, so the browser downloads only the
  // Latin files the pages use.
  css: [
    '@fontsource/ibm-plex-sans/400.css',
    '@fontsource/ibm-plex-sans/600.css',
    '@fontsource/ibm-plex-sans/700.css',
    '~/assets/scss/main.scss',
  ],

  // Build-time configuration. Same environment variable names as before.
  // Read as `this.$config.public.*` in components or
  // `useRuntimeConfig().public.*` in stores and mixins.
  runtimeConfig: {
    public: {
      geoserverUrl:
        process.env.GEOSERVER_URL || 'https://gs.earthmaps.io/geoserver/wms',
      apiUrl: process.env.SNAP_API_URL || 'https://earthmaps.io',
      rasdamanUrl:
        process.env.RASDAMAN_URL || 'https://maps.earthmaps.io/rasdaman/ows',
      mockApi: !!process.env.MOCK_API,
    },
  },

  modules: ['@pinia/nuxt'],

  // Nuxt DevTools 3.4.2, the newest stable release and the version Nuxt
  // 4.5.2 requires, registers a Vite hook that Vite 8 ignores, so every
  // `nuxt dev` printed a warning about "nuxt:devtools:config-retriever".
  // The fix only exists in the DevTools 4.0 alphas. DevTools is an optional
  // in-browser developer panel (the Nuxt 2 site had none), so it is off.
  // Set this to true to use it, and accept the warning.
  devtools: { enabled: false },

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          // Bulma 1.0.4 still uses Sass features that Dart Sass deprecates,
          // such as the global unquote() and if() functions, so every build
          // printed their deprecation warnings. They cannot be fixed from
          // this project. quietDeps hides warnings raised inside dependencies
          // only; deprecated code in our own styles still warns. It does not
          // change the compiled CSS.
          quietDeps: true,
        },
      },
    },
  },

  vue: {
    compilerOptions: {
      // Vue 2 (and therefore Nuxt 2) kept whitespace-only text nodes
      // between elements; Vue 3 drops them by default. That changes the
      // rendered gap between inline-block elements such as the navbar
      // items, so keep the Vue 2 behaviour.
      whitespace: 'preserve',
    },
  },

  hooks: {
    // Router customizations, previously `router.extendRoutes` in Nuxt 2:
    // two extra paths render the report page, two more give a dataset page
    // the report's place, and unknown paths go home.
    'pages:extend'(pages) {
      const report = pages.find(page => page.path === '/report')
      if (!report) {
        throw new Error('pages/report.vue not found; cannot add report routes')
      }
      const dataset = pages.find(page => page.path === '/data/:dataset()')
      if (!dataset) {
        throw new Error(
          'pages/data/[dataset].vue not found; cannot add dataset routes'
        )
      }
      pages.push(
        {
          name: 'report-community',
          path: '/report/community/:communityId',
          file: report.file,
        },
        {
          name: 'report-latlng',
          path: '/report/:lat/:lng',
          file: report.file,
        },
        // The same params as the report, so the report store finds the
        // place the same way.
        {
          name: 'data-community',
          path: '/data/:dataset/community/:communityId',
          file: dataset.file,
        },
        {
          name: 'data-latlng',
          path: '/data/:dataset/:lat/:lng',
          file: dataset.file,
        },
        // The Maps page was retired; its maps are on the dataset pages.
        { name: 'maps', path: '/maps', redirect: '/data-sources' },
        { name: 'default', path: '/:pathMatch(.*)*', redirect: '/' }
      )
    },
  },
})
