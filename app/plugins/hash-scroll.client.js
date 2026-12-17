// A page opened at a #hash (a shared link, or a new tab) should show that
// heading at the top. The browser jumps to it before the web fonts arrive;
// the fonts load with display=swap, so the text then rewraps and the page
// above the heading gets shorter. Chrome keeps the heading in place when
// that happens, but Firefox keeps the scroll position, leaving the reader a
// few hundred pixels past the heading. Once the fonts are in, scroll to it
// again, unless the reader has started scrolling by then.

export default defineNuxtPlugin(nuxtApp => {
  const hash = window.location.hash
  if (hash.length < 2) return

  let moved = false
  const events = ['wheel', 'touchstart', 'keydown', 'mousedown']
  const onMove = () => {
    moved = true
  }
  for (const type of events) {
    window.addEventListener(type, onMove, { passive: true, once: true })
  }

  nuxtApp.hook('app:mounted', async () => {
    await document.fonts.ready
    for (const type of events) window.removeEventListener(type, onMove)
    // Also skip it if the reader has followed a link elsewhere since.
    if (moved || window.location.hash !== hash) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  })
})
