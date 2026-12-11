// v-scroll-region: a wrapper that scrolls sideways (a wide table on a phone)
// needs to be reachable by keyboard so it can be scrolled with the arrow
// keys (WCAG 2.1.1; axe "scrollable-region-focusable"). While its contents
// overflow, the wrapper gets tabindex="0", role="region" and a label taken
// from the table's caption; when they fit, those come off again so tables
// that don't scroll add no tab stops.

function update(el) {
  const scrolls = el.scrollWidth > el.clientWidth + 1
  if (scrolls) {
    const caption = el.querySelector('caption')?.textContent.trim()
    el.setAttribute('tabindex', '0')
    el.setAttribute('role', 'region')
    el.setAttribute('aria-label', caption || 'Table')
  } else {
    el.removeAttribute('tabindex')
    el.removeAttribute('role')
    el.removeAttribute('aria-label')
  }
}

export default defineNuxtPlugin(nuxtApp => {
  nuxtApp.vueApp.directive('scroll-region', {
    mounted(el) {
      el._scrollRegionObserver = new ResizeObserver(() => update(el))
      el._scrollRegionObserver.observe(el)
      const table = el.querySelector('table')
      if (table) el._scrollRegionObserver.observe(table)
      update(el)
    },
    updated(el) {
      update(el)
    },
    unmounted(el) {
      el._scrollRegionObserver?.disconnect()
    },
    // Nothing to add on the server; the check needs real layout.
    getSSRProps() {
      return {}
    },
  })
})
