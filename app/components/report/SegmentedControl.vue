<template>
  <!--
    A compact row of joined options, e.g. units or an era. Reka UI's
    RadioGroup provides the behavior: one tab stop, arrow keys move the
    selection, and the group is announced by its label.
  -->
  <div class="segmented-field">
    <span
      :id="labelId"
      class="segmented-label has-text-weight-semibold"
      :class="{ 'is-sr-only': hideLabel }"
      >{{ label }}</span
    >
    <RadioGroupRoot
      v-model="model"
      :aria-labelledby="labelId"
      orientation="horizontal"
      class="segmented"
    >
      <RadioGroupItem
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        class="segmented-option"
      >
        {{ option.label }}
      </RadioGroupItem>
    </RadioGroupRoot>
  </div>
</template>

<script setup>
import { useId } from 'vue'
import { RadioGroupItem, RadioGroupRoot } from 'reka-ui'

defineProps({
  // Names the group, e.g. "Era".
  label: String,
  // Hides the label visually; screen readers still announce it.
  hideLabel: Boolean,
  // The choices: [{ value, label }].
  options: Array,
})

const model = defineModel()
const labelId = useId()
</script>

<style lang="scss">
// Unscoped, so the classes reach Reka UI's elements. The control is used on
// the report and the dataset pages, so its styles live with it.

.segmented-field {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.segmented {
  display: inline-flex;
  flex-wrap: wrap;
  max-width: 100%;
  // The 1px gaps show the border color between options, so the dividers
  // stay right when the options wrap onto a second row on a phone.
  gap: 1px;
  border: 1px solid var(--rule-strong);
  border-radius: 6px;
  overflow: hidden;
  background: var(--rule-strong);
}
.segmented-option {
  flex: 1 1 auto;
  padding: 0.35rem 0.8rem;
  border: 0;
  background: var(--bulma-white);
  font: inherit;
  color: var(--ink);
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    background: var(--shade);
  }
  &[data-state='checked'] {
    background: var(--ink);
    color: var(--bulma-white);
  }
}
</style>
