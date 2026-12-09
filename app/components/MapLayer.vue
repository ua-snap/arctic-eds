<template>
  <!--
    One layer choice beside a map. The shown layer is marked with a bar and
    semibold text, like the report's contents list; aria-pressed tells
    screen readers which one is on.
  -->
  <button
    type="button"
    class="map-layer"
    :class="{ 'is-active': active }"
    :aria-pressed="active ? 'true' : 'false'"
    @click="toggleLayer"
  >
    <span class="is-block" :class="{ 'has-text-weight-semibold': active }">
      <slot name="title">{{ layer.title }}</slot>
    </span>
    <span class="is-block">
      <slot name="subtext"></slot>
    </span>
  </button>
</template>

<script setup>
import { computed, nextTick, onMounted } from 'vue'
import { storeToRefs } from 'pinia'

const props = defineProps({
  layer: Object,
  mapName: String,
})

const store = useMapStore()
const { getSelectedLayers: activeLayers } = storeToRefs(store)

const active = computed(() => {
  // Get all layers + then the active layer for this map.
  // Need to get all layers so that reactivity works.
  if (activeLayers.value) {
    return activeLayers.value[props.mapName] === props.layer.id
  }
  // Otherwise, make it active if it's defaulted to be active.
  return props.layer.default
})

function toggleLayer() {
  store.toggleLayer({
    layer: props.layer,
    mapId: props.mapName,
  })
}

onMounted(() => {
  if (props.layer.default) {
    // We need to wait for Vue to render the full DOM which
    // includes the Leaflet elements before we can trigger this.
    nextTick(toggleLayer)
  }
})
</script>

<style lang="scss" scoped>
.map-layer {
  display: block;
  width: 100%;
  margin-bottom: 0.5rem;
  padding: 0.35rem 0.75rem;
  border: 0;
  border-left: 3px solid var(--rule);
  background: none;
  font: inherit;
  color: var(--ink);
  text-align: left;
  cursor: pointer;

  &:hover {
    background: var(--shade);
  }
  &.is-active {
    border-left-color: var(--ink);
  }
}
</style>
