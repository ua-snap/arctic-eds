<template>
  <div class="header-banner no-print">
    <span>University of Alaska Fairbanks</span>
    <span>Scenarios Network for Alaska + Arctic Planning</span>
  </div>
</template>

<script setup></script>

<style lang="scss" scoped>
// The two institutions, separated by space and a thin rule rather than
// hand-spaced pipes.
.header-banner {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem 1.5rem;
  padding: 0.4rem 1rem;
  background: var(--ink);
  color: var(--bulma-white);

  span + span {
    padding-left: 1.5rem;
    border-left: 1px solid var(--muted);
  }

  @media screen and (max-width: 768px) {
    span + span {
      padding-left: 0;
      border-left: 0;
    }
  }
}
</style>
