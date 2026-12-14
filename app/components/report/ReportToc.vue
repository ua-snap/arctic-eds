<template>
  <nav class="report-toc no-print" aria-label="On this page">
    <p class="title is-5 mb-3">On this page</p>
    <ul class="toc-list">
      <li v-for="entry in entries" :key="entry.id">
        <a
          :href="`#${entry.id}`"
          :class="{
            'is-active has-text-weight-semibold': entry.id === activeId,
          }"
          :aria-current="entry.id === activeId ? 'location' : null"
          >{{ entry.label }}</a
        >
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  // [{ id, label }]: the report's sections, in page order.
  entries: Array,
})

// The section being read: the last one whose top has scrolled past the
// upper part of the window.
const activeId = ref(props.entries[0]?.id)
let frame
function updateActive() {
  frame = undefined
  let current = props.entries[0]?.id
  for (const entry of props.entries) {
    const el = document.getElementById(entry.id)
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.3) {
      current = entry.id
    }
  }
  if (current !== activeId.value) {
    activeId.value = current
    rememberSection(current)
  }
}
function onScroll() {
  frame ??= requestAnimationFrame(updateActive)
}

// Keep the section being read in the address as its fragment, so Back from
// a dataset page (or a reload, or a copied link) returns to it; Report.vue
// scrolls there once the report has loaded. This replaces the history
// entry rather than adding one, so scrolling doesn't fill up Back. Vue
// Router keeps the entry's path in history.state.current and uses it when
// the next page is pushed, so that's updated too.
function rememberSection(id) {
  const url = new URL(window.location.href)
  url.hash = id
  const path = url.pathname + url.search + url.hash
  window.history.replaceState(
    { ...window.history.state, current: path },
    '',
    url
  )
}
onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  updateActive()
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (frame) cancelAnimationFrame(frame)
})
</script>
