---
title: Design Freezing & Thawing Index on the Redesigned Report - Plan
type: feat
date: 2026-12-08
topic: design-index-redesign
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Design Freezing & Thawing Index on the Redesigned Report - Plan

## Goal Capsule

- **Objective:** An engineer viewing a redesigned Arctic-EDS report can get a projected design freezing index and design thawing index for that location, compared with a historical baseline and traceable to the model-years behind it, without leaving the report or computing it from raw climate model data.
- **Means:** Port the design-index module from GitHub issue #514 onto the report redesign (branch `tentative_redesign`) as a report section of its own, following the redesign's section pattern.
- **Product authority:** This plan covers #514 on the redesign only. The `main`-based version (`docs/plans/2026-12-08-0819-feat-design-freeze-thaw-index-module-plan.md` on branch `feat/design-freeze-thaw-index`) is the source of the carried-forward decisions and is not active scope here. #515 (Modified Berggren frost depth) and #516 (Design Discharge links) are separate work.
- **Execution profile:** One pull request, five units: U1 and U2 → U3 → U4, with U5 written alongside U3 and U4. The branch stays local until the user asks to push.
- **Stop conditions:** Stop and ask if the degree-day JSON endpoints no longer return the per-model, per-scenario yearly shape in KTD1, or if the pool strip cannot stay legible with about 270 points at narrow widths (KTD5).
- **Who finishes:** The implementer (`ce-work` or a developer) builds and tests. The user decides whether and when to open a PR.
- **Open blockers:** None.

---

## Product Contract

Product Contract preservation: unchanged, apart from removing the two Deferred to Planning questions. KTD2 resolves the reuse question, and KTD6 resolves where the method note sits.

### Summary

A new "Design freezing & thawing index" section follows the degree-days section of the redesigned report. One set of inputs (scenario, start year, end year, N) drives both indices. The section's finding sentence states the two design values and their change from the 1980–2009 baseline. Its chart shows every model-year in the pool with the N largest highlighted against the baseline years. "Show the numbers" holds the result table and the years used. The design-index notebook links in the degree-days data panel are removed.

### Problem Frame

A design freezing or thawing index is the mean of the N most extreme annual index values in a period. Engineers and other technical professionals use it in cold-region design, for example to size foundations and road embankments, and have few other ways to get projected values.

The redesigned report still sends them to two ardac Jupyter notebooks, listed as "calculators" in the degree-days data panel. The notebooks are separate from the report, slow to start, and unfamiliar to many users. They have also drifted from the API: they assume three CSV comment lines, and the API now returns four. They pool every model and both scenarios into one ranking, so the default "3 coldest years" can come entirely from one model under RCP 8.5 without the user knowing.

The `main`-based version of this feature settled the method and edge behavior. The redesign changed the report around it: one section per dataset built from a finding sentence, a chart, a "Show the numbers" table and a data panel; a sticky contents list; and a 1980–2009 baseline everywhere.

### Key Decisions

- **Pool models within a single chosen scenario.** Governs R5. (session-settled: user-directed — chosen over pooling all models and both scenarios as the notebook does, and over computing per model and showing a min/mean/max range: a per-scenario value is meaningful for design while keeping one number per index.)
- **One combined module with shared inputs.** Governs R2. (session-settled: user-directed — chosen over a separate module for each index, and over a collapsed-by-default calculator: one set of inputs keeps both indices comparable for the same period and scenario.)
- **Its own report section, right after the degree-days section.** Governs R1. (session-settled: user-directed — chosen over a block inside the degree-days section and over a compact calculator in the degree-days data panel: it matches the redesign's one-section-per-topic pattern and leaves room for inputs, chart and method.)
- **Show a historical baseline next to each projected value.** Governs R6, R8. (session-settled: user-directed — chosen over projected years only, and over offering the baseline as a scenario choice: engineers need a reference point to judge the projected change.)
- **The baseline is Daymet 1980–2009.** Governs R6, R18. (session-settled: user-directed — chosen over keeping the `main` version's 1980–2017: it matches the baseline the rest of the redesigned report shows.)
- **The chart is a pool strip.** Governs R20. (session-settled: user-directed — chosen over projected-vs-baseline dots, values over time with the period shaded, and no chart: it shows where each value comes from and makes the pool-size skew visible.)
- **The model-years used are available but collapsed, in "Show the numbers".** Governs R9. (session-settled: user-directed — chosen over always listing them and over showing the number only: keeps the result readable while letting users trace where it came from.)
- **Accept the pool-size skew and disclose it.** Picking the top N from roughly 270 pooled model-years gives a more extreme value than picking from 30 baseline years, even with no climate change. Governs R10. (session-settled: user-directed — chosen over comparing against the same models' own historical years: keeps the method simple and the baseline grounded in the observation-based dataset.)
- **Plan-time defaults for edge behavior.** Governs R15, R16, R17, R18, R19. (session-settled: user-approved — proposed in the `main` version's plan scoping synthesis with the alternatives shown, for example RCP 8.5 as the default and the notebook's silent start-year shift; the user confirmed.)
- **Headline values live in the finding sentence and chart labels.** Governs R8, R19, R21. Follows how the other redesigned sections present their numbers.

### Requirements

**Placement and inputs**

- R1. The module is a report section titled "Design freezing & thawing index", placed directly after the "Freezing & thawing index, heating degree days" section. It has its own entry in the report's contents list and follows the redesign's section pattern: finding sentence, chart card, "Show the numbers", and data panel.
- R2. One set of inputs drives both indices: emissions scenario (RCP 4.5 or RCP 8.5), start year, end year, and N, the number of most extreme years to average.
- R3. Year bounds are 2018–2099, the default period is 2030–2059, and N ranges from 1 to 10 with a default of 3.
- R4. The end year is inclusive. A period of 2030–2059 covers 30 years.
- R15. The default scenario is RCP 4.5.
- R16. The user cannot choose an end year earlier than the start year. Moving the start year past the end year moves the end year with it.

**Calculation**

- R5. The projected design freezing index is the mean of the N largest annual freezing index values among all model-years for the 9 models under the chosen scenario within the period. The projected design thawing index is computed the same way from the annual thawing index.
- R6. The baseline design freezing and thawing indices are the mean of the N largest annual values from the Daymet modeled baseline, 1980–2009. They use the same N as the projected values and ignore the scenario and year inputs.
- R7. Results update as the inputs change, without a separate Compute step.
- R17. When the period holds fewer model-years than N, the module averages all available model-years and shows a short note saying so.

**Presentation**

- R21. The section's finding sentence states, for the current inputs, the scenario, the period, N, both projected design values, and each one's percent change from the baseline.
- R20. The chart shows, for each index, every model-year in the pool as a point along the value axis with the N largest highlighted and their mean marked. Below it, the 30 baseline years form a second strip with their top N and mean marked the same way.
- R8. "Show the numbers" holds a table with each index's projected value, baseline value and percent change, formatted the way the redesign formats change elsewhere.
- R9. "Show the numbers" also lists the model-years behind each result: model, year and value for each projected year, and year and value for each baseline year.
- R10. A short method note explains the calculation. It also states that pooling 9 models makes the projected value tend to be more extreme than the single-series baseline, independent of climate change.
- R11. Values follow the report's imperial/metric unit toggle, in °F·days or °C·days. Percent change does not depend on units.
- R18. When a baseline value is 0, the percent change shows "—" instead of a number. Every mention of the baseline names its years, 1980–2009.
- R19. The printed report shows the section with its finding sentence, which states the chosen inputs, and its chart. The input controls do not print.

**Resilience and cleanup**

- R12. If the data behind the module cannot be loaded or computed, only this section shows an error, and its contents entry is hidden. The rest of the report keeps rendering.
- R13. The "Design freezing index" and "Design thawing index" calculator links are removed from the degree-days section's data panel.
- R14. The Modified Berggren frost depth calculator links stay: one in the degree-days data panel and one in the temperature section.

#### Layout

```mermaid
flowchart TB
  DD[Section: Freezing & thawing index, heating degree days, minus the two design-index calculator links] --> DI[Section: Design freezing & thawing index]
  DI --> LEDE[Finding sentence: inputs, both design values, % change vs 1980-2009]
  DI --> CARD[Chart card]
  CARD --> IN[Inputs: scenario, start year, end year, N]
  CARD --> CH[Pool strip per index: pool with top N highlighted; baseline strip below]
  CARD --> NOTE[Method and skew note; small-pool note when it applies]
  DI --> NUM[Show the numbers: result table, then years used]
  DI --> PANEL[Data panel: how it was made, sources]
  DI --> NEXT[Section: Precipitation frequency and the rest of the report]
```

### Acceptance Examples

- AE1. **Covers R5, R4.** **Given** scenario RCP 4.5, period 2030–2059, and N = 3, **when** the section computes, **then** the projected design freezing index is the mean of the 3 largest freezing index values among the 270 model-years (9 models × 30 years) under RCP 4.5. No RCP 8.5 or baseline rows are included.
- AE2. **Covers R6.** **Given** the user changes the scenario or the period, **when** the results update, **then** the baseline values stay the same.
- AE3. **Covers R6.** **Given** the user changes N, **when** the results update, **then** the baseline values are recomputed over 1980–2009 with the new N.
- AE4. **Covers R9, R20.** **Given** N = 3 and the top years come from two models, **when** the user opens "Show the numbers", **then** they see three projected entries, each naming its model, year and value. The three values average to the displayed design index, and they are the three points highlighted in the chart.
- AE5. **Covers R11.** **Given** the report is switched to metric, **then** the finding sentence, chart, result table and years used all display in °C·days. The percent change is unchanged.
- AE6. **Covers R12.** **Given** the section's data request fails, **then** the section shows an error notice and its contents entry is hidden. The degree-days section and the rest of the report still render.
- AE7. **Covers R16.** **Given** the period is 2030–2059, **when** the user sets the start year to 2070, **then** the end year becomes 2070 and earlier end years are not offered.

### Success Criteria

- For a few reference locations, the section's values match a reference computation of the same rule run directly against the API: per-scenario pooling, inclusive end year, and a 1980–2009 baseline.
- An engineer can find the design indices for a location, see how they compare with the baseline, and see which model-years produced them without leaving the report.

### Scope Boundaries

- Modified Berggren frost depth (#515), the Design Discharge link (#516), and the ardac notebooks themselves are out of scope.
- The report's summary block is unchanged: the design index is not added to it.
- The degree-days section is unchanged apart from the two removed links.
- No per-model breakdown beyond the years used, no saving of inputs in the URL, and no like-for-like historical comparison from the models' own historical runs.
- Porting or reconciling the `main`-based version is out of scope. The two versions show different baseline values and percent changes for the same place, because their baselines differ: 1980–2009 here, 1980–2017 there.

### Dependencies / Assumptions

- The report payload carries only summaries for freezing and thawing index. The section needs the full annual series for the location, which the API serves per model and scenario. The Daymet modeled baseline in that series covers 1980–2017, so 1980–2009 is a subset, as checked against the live API on 2026-12-08.
- The audience is engineers and other technical professionals, comfortable with degree-day units and emissions-scenario terms.

### Sources / Research

- GitHub issue #514. The `main`-based plan and implementation: `docs/plans/2026-12-08-0819-feat-design-freeze-thaw-index-module-plan.md`, `app/composables/useDesignIndex.js` and `tests/fixtures/degree-days.js` on branch `feat/design-freeze-thaw-index`.
- Redesign patterns: `app/components/report/ReportSection.vue`, `app/components/report/DataPanel.vue`, `app/components/report/ReportToc.vue`, and `app/components/charts/RangeDotPlot.vue`.
- The design-index and Berggren calculator links: `app/components/reports/DegreeDays.vue` (data panel `calculations`). The other Berggren link: `app/components/reports/Temperature.vue`.
- The 1980–2009 baseline wording: `app/components/reports/DegreeDays.vue`, `app/components/report/ReportSummary.vue`, `app/data/topics.js`.
- API data: `https://earthmaps.io/degree_days/freezing_index/{lat}/{lon}` and `/thawing_index/`, JSON by default.
- Directional sketches of the placement and chart options, machine-local and best effort: `/tmp/compound-engineering-501/ce-brainstorm-visual/design-index-redesign/screens/`. A missing sketch is not a blocker, and this plan's requirements govern any disagreement.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **The section fetches the JSON degree-day endpoints itself, without the community parameter.** It requests `{apiUrl}/degree_days/freezing_index/{lat}/{lng}` and `/thawing_index/` with `$fetch`, using `latLng` from the report store. The shape is `{model: {scenario: {"year": {dd}}}}`, with the baseline under `daymet.modeled_baseline`. Adding `?community=` returns HTTP 503 on the JSON route, so `useCsvUrl` is not reused for the fetch. `store.apiFetch` is hard-wired to `/eds/all`, and the `MOCK_API` mode only mocks that payload, so in mock mode this section still calls the live API. Governs R5, R6.
- KTD2. **Port the `main` version's calculation and loading composable, changing only the baseline end year and the failure signal.** `app/composables/useDesignIndex.js` from branch `feat/design-freeze-thaw-index` carries over:
  - the pure functions (pooling rows for a scenario and inclusive range, the daymet rows, top-N selection with a tie-break by year then model name, percent change returning null for a zero baseline);
  - the stale-response guard and the `onScopeDispose` invalidation from commit b780e8e.

  Two things change. The baseline end becomes 2009, so rows from 2010–2017 are dropped. The store's `designIndexFailed` flag is replaced by KTD3. `isPlainObject` is exported from `app/stores/report.js`, as on `main`. Governs R5, R6, R7, R9, R17, R18.
- KTD3. **The section handles its own fetch failures and tells `Report.vue` to hide its contents entry.**
  - A network or malformed-data failure shows an inline message with a "Try again" button inside the chart card, and the section emits its failed state.
  - `Report.vue` adds the section id to its existing `failedSections` set on failure and removes it on recovery, so the contents entry follows (R12).
  - Render errors still reach the section's own `NuxtErrorBoundary` and `SectionError`, like every other section.

  Chosen over routing fetch failures into the boundary: `SectionError` says the data is "missing or unexpected" and has no retry. Governs R12, AE6.
- KTD4. **Keep raw °F·days and convert only for display.** The fetched series stays outside `store.results`, so `convertResults()` never touches it. The section converts with `units` (×5/9 for metric) and labels with `useUnitLabels().dd`. Percent change is computed from raw values. Governs R11, AE5.
- KTD5. **A new `PoolStrip` chart with stacked dots on a shared value axis.**
  - Each index gets one SVG chart with two rows: "RCP x.x, start–end" (the pool) and "Baseline 1980–2009" (30 years).
  - Each model-year is a dot. Dots that collide in x stack vertically within the row, so the layout is deterministic.
  - The top-N dots differ from the rest by more than color: they are larger, filled with the accent color and outlined with a dark ring. The rest are small and muted. This keeps the highlight readable in greyscale print and for color-blind readers, and the chart note describes them that way.
  - A vertical tick marks each row's mean, labelled with the rounded value.
  - Both rows share one x domain, so the skew is visible.
  - It follows `RangeDotPlot`'s conventions: `useElementWidth`, `niceTicks`, `palette`, `role="img"` with a descriptive `aria-label`, and `ChartDownload`.
  - Row height grows with the tallest stack up to a cap. Past the cap, the dot radius shrinks.

  Governs R20.
- KTD6. **The note under the chart explains the marks and the skew. The data panel carries the provenance.** The section's chart note says what dots, highlighted dots and mean ticks mean, and carries the pool-size skew sentence (R10). The DataPanel's `made` lists models, scenarios, Daymet 1980–2009 baseline and method. Its downloads reuse the two degree-day CSVs. Governs R10.
- KTD7. **Controls follow the redesign's chart-controls pattern, wrapped in `no-print`.** The scenario uses `SegmentedControl` (as in `Hydrology.vue`). Start year, end year and N use `.chart-select` `<select>` elements with visible labels. The end-year options start at the selected start year, and a watcher moves the end year up when the start year passes it. Governs R2, R3, R15, R16, R19.
- KTD8. **Distinct anchor ids.** The section id is `design-index` and the chart headings are `design-freezing-index` and `design-thawing-index`. `freezing-index` and `thawing-index` already belong to `DegreeDays.vue` and are linked from `ReportSummary.vue` and `app/data/topics.js`. Governs R1.
- KTD9. **Browser tests with a planted fixture, and degree-day routes stubbed for offline report tests.** The tests port the `main` version's fixture and tests, retuned for the 1980–2009 baseline. The fixture keeps daymet years 2010–2017 with values that would change the result if they leaked in. The resilience tests that mock `/eds/all` also route `**/degree_days/**` to the fixture, so they stay offline. No unit-test runner is added. Governs the Success Criteria.

### High-Level Technical Design

The data flow, as directional guidance:

```mermaid
flowchart TB
  L[latLng from report store] --> F[useDesignIndex: fetch freezing and thawing JSON, ignore stale responses]
  F -->|ok| D[raw series]
  F -->|error| E[inline error + Try again; emit failed]
  E --> T[Report.vue failedSections hides contents entry]
  IN[inputs: scenario, start, end, N] --> P[pool rows for scenario and period, top N, mean]
  D --> P
  D --> B[daymet 1980-2009 rows, top N, mean]
  IN --> B
  P --> V[display: units, % change or dash]
  B --> V
  V --> LEDE[finding sentence]
  V --> CH[PoolStrip per index]
  V --> NUM[Show the numbers: results + years used]
```

### Assumptions

- The live endpoints answer in about a second (≈52 kB per index), so loading alongside the report needs no lazy loading.
- `Report.vue` clears `failedSections` when the report is refetched for a new place, so a failure at one place does not hide the entry at the next.

### Deferred Implementation Notes

- The exact wording of the finding sentence, chart note and small-pool note.
- Event name and payload for the failed state (KTD3).
- Stack cap and radius values for `PoolStrip`, tuned against the live Fairbanks data at 360 px and desktop widths.

---

## Implementation Units

### U1. Port the design index composable

**Goal:** Load both degree-day series for the current place and expose pure functions that compute the projected and 1980–2009 baseline design indices.

**Requirements:** R5, R6, R7, R17, R18; KTD1, KTD2, KTD4.

**Dependencies:** None.

**Files:**
- Create `app/composables/useDesignIndex.js` (ported from `feat/design-freeze-thaw-index`)
- Modify `app/stores/report.js` (export `isPlainObject`)
- Test: `tests/test-suite.spec.js` (via U5)

**Approach:**
1. Copy the `main` version's composable. Set the baseline range to 1980–2009 and filter daymet rows to it.
2. Drop the store-flag writes. Expose `state` (`pending`, `error`, `freezing`, `thawing`) and `load` for retry, and keep the stale-response guard and scope-dispose invalidation.
3. Leave values in raw °F·days (KTD4).

**Patterns to follow:** The `main` version of the same file, and `reportError` in `app/stores/report.js`.

**Test scenarios:** (exercised through the UI in U5)
- Covers AE1. RCP 4.5, 2030–2059, N = 3 averages exactly the three largest planted RCP 4.5 values in range, ignoring RCP 8.5 and daymet.
- A value planted only in 2059 is eligible (inclusive end, R4).
- Large daymet values planted in 2010–2017 do not affect the baseline (R6).
- Equal values at the Nth position resolve by earlier year, then model name.
- A late response from a previous place is ignored after navigation.

**Verification:** Fixture-driven results equal the hand-calculated values recorded in the fixture.

### U2. PoolStrip chart

**Goal:** A reusable SVG chart that draws a pooled strip and a baseline strip of dots on a shared axis, with the top N highlighted and each mean marked.

**Requirements:** R20; KTD5.

**Dependencies:** None.

**Files:**
- Create `app/components/charts/PoolStrip.vue`
- Test: `tests/test-suite.spec.js` (via U5)

**Approach:**
1. Props: an accessible `title`, `rows` (each with a label, a list of values, the indices or flags of the top-N values, the mean and its value label), and an `accent` color.
2. Compute a shared x domain with `niceTicks`, place dots by x, and stack colliding dots within the row (KTD5). Draw the gridlines, ticks and labels like `RangeDotPlot`.
3. Draw the mean as a vertical tick with its formatted value. Add `ChartDownload` below the SVG.

**Patterns to follow:** `app/components/charts/RangeDotPlot.vue` for sizing, axes, palette and accessibility. `app/utils/chart.js` for `palette`, `niceTicks`, `tickDigits` and `formatNumber`.

**Test scenarios:**
- With fixture data, each design-index chart renders an `svg.chart` with one dot per model-year in the pool plus 30 baseline dots.
- Exactly N dots per row carry the highlighted state, and they match the years listed in "Show the numbers".

**Verification:** The chart is legible at a 360 px viewport and on desktop with the live Fairbanks data (≈270 pool dots).

### U3. Design index section component

**Goal:** The section itself: finding sentence, controls, two pool-strip charts, chart note, "Show the numbers", data panel, loading and error states.

**Requirements:** R1–R4, R6–R11, R15–R21; KTD3, KTD4, KTD6, KTD7, KTD8.

**Dependencies:** U1, U2.

**Files:**
- Create `app/components/reports/DesignIndex.vue`
- Test: `tests/test-suite.spec.js` (via U5)

**Approach:**
1. `ReportSection id="design-index" title="Design freezing & thawing index"`. The lede is a computed sentence with the scenario, period, N, both projected values and each percent change, or "—" for a zero baseline (R21, R18). It shows a short loading phrase while pending.
2. Put the controls in a `div.chart-controls.no-print` (KTD7). Defaults per R3 and R15.
3. For each index, a `chart-group` with an `h3.chart-heading` (KTD8) and a `PoolStrip`. Then the chart note (KTD6), plus the small-pool note when the pool is smaller than N (R17).
4. `details.chart-table` "Show the numbers": a results table (index, projected, baseline 1980–2009, change), then a years-used table per index listing only the N projected and N baseline years used: model, year and value for projected rows, and year and value for baseline rows (R8, R9, AE4).
5. A `DataPanel` with topic, downloads, `made` and sources (KTD6). It has no `calculations`.
6. While pending, show a status line in the card. On error, show the message and a "Try again" button that calls `load`, and emit the failed state (KTD3).

**Patterns to follow:** `app/components/reports/DegreeDays.vue` (section structure, chart-table, DataPanel), `app/components/reports/Hydrology.vue` (scenario SegmentedControl), `app/components/reports/PrecipitationFrequency.vue` (`.chart-select`, a lede that follows the controls), `app/components/LoadingStatus.vue` (error and retry copy).

**Test scenarios:**
- The default render shows RCP 4.5, 2030–2059, N = 3, and the lede and results table match the fixture expectations.
- Covers AE2. Switching to RCP 8.5 changes the projected values and the lede, not the baseline.
- Covers AE3. Changing N to 4 changes both projected and baseline values.
- Covers AE4. "Show the numbers" lists N projected entries whose mean equals the displayed index.
- Covers AE5. The metric toggle shows values ×5/9 in °C·days in the lede, chart labels and tables. The percent change is unchanged.
- Covers AE7. Setting the start year to 2070 moves the end year to 2070, and the end list offers nothing earlier.
- A start = end year with N = 10 shows the small-pool note and averages all 9 model-years.
- A zero thawing baseline shows "—" for its change.
- The controls carry `no-print`, and the lede names the inputs.

**Verification:** The section renders with the fixture and reacts to each input as described.

### U4. Wire into the report and remove the calculator links

**Goal:** Place the section after degree days with its own boundary and contents entry, and remove the two design-index calculator links.

**Requirements:** R1, R12, R13, R14; KTD3, KTD8.

**Dependencies:** U3.

**Files:**
- Modify `app/components/Report.vue`
- Modify `app/components/reports/DegreeDays.vue`
- Test: `tests/test-suite.spec.js` (via U5)

**Approach:**
1. In `Report.vue`, add a `NuxtErrorBoundary` block between degree days and precipitation frequency. It is shown when both freezing and thawing index are present, uses `SectionError` as its fallback, and has an `onSectionError('design-index', …)` handler.
2. Add a `sections` entry `{ id: 'design-index', label: 'Design freezing & thawing index', present }` after `temperature-indices`.
3. Handle the section's failed-state event by adding the id to `failedSections`, and remove it on recovery (KTD3).
4. In `DegreeDays.vue`, remove the "Design freezing index" and "Design thawing index" entries from the DataPanel `calculations`, keeping "Frost depth (Modified Berggren)". Leave `Temperature.vue` alone (R14).

**Patterns to follow:** The existing section blocks and `failedSections` in `app/components/Report.vue`.

**Test scenarios:**
- The contents list has a "Design freezing & thawing index" link to `#design-index`, right after the degree-days entry.
- Covers AE6. With degree-day routes returning 500, the section shows its error and Try again. The contents link is gone, and degree days and the rest of the report render.
- After a 500, Try again with a working route restores the results and the contents link.
- The degree-days data panel has no `design_freezing_index` or `design_thawing_index` links and still links to Modified Berggren. The temperature section still links to Modified Berggren.

**Verification:** The report shows the new section in order, and failures stay contained.

### U5. Fixture and browser tests

**Goal:** Deterministic Playwright coverage of U1–U4 that does not depend on the live degree-day API, and offline resilience tests.

**Requirements:** Success Criteria; AE1–AE7; KTD9.

**Dependencies:** U1 (written alongside U3 and U4).

**Files:**
- Create `tests/fixtures/degree-days.js` (ported from `feat/design-freeze-thaw-index`, retuned)
- Modify `tests/test-suite.spec.js`

**Approach:**
1. Port the fixture. Plant daymet values for 2010–2017 that would change the baseline if included, and recompute every expected value for the 1980–2009 baseline in the fixture comments.
2. Port the 'Design freezing and thawing index' describe block, retargeting selectors to the redesign markup: `section#design-index`, `.report-toc`, labelled selects and the segmented control.
3. Route `**/degree_days/**` to the fixture in the existing resilience tests that mock `/eds/all`.

**Execution note:** Write the hand-calculated expectations into the fixture before asserting them in the UI.

**Patterns to follow:** `fulfillReport`, `gotoHydrated` and the resilience tests in `tests/test-suite.spec.js`, and the `main` version's design-index tests.

**Test scenarios:** Those listed in U1–U4.

**Verification:** The new block passes in Chrome and Firefox, and the existing resilience tests still pass.

---

## Verification Contract

| Check | Command or action | Applies to |
|---|---|---|
| Install dependencies (worktree has none) | `npm install` | Once |
| Free port 3000 for Playwright | Stop the `main` checkout's dev server, or confirm nothing listens on 3000. `playwright.config.js` reuses any server on 3000 and the specs hardcode that URL, so otherwise the tests run against the other branch | Before any Playwright run |
| Design index tests | `npx playwright test -g "Design"` | U1–U5 |
| Resilience tests | `npx playwright test -g "Malformed JSON|Server error can be retried|Missing report section|Missing nested key|no-data message|Unknown community|Community list failure"` | U4, U5 |
| Production build | `npm run build` | All |
| Live sanity check | `npm run dev` on a free port (3000 is used by the `main` checkout's dev server). Open `/report/64.8378/-147.7164`, then check plausible values, the unit toggle, a 360 px width and print preview | U2–U4 |
| Reference comparison | For two or three places, compare the section's values with the same rule run directly against the API JSON | U1 |

The full live-API suite (`npm test`) is slow and depends on the external API. Run it before merge if time allows.

---

## Definition of Done

- R1–R21 hold in the running app, and AE1–AE7 are covered by passing tests.
- The two design-index calculator links are gone, and both Modified Berggren links remain.
- `npm run build` succeeds, and the new Playwright block and the resilience tests pass in Chrome and Firefox.
- No leftover experimental code, debug logging or unused fixtures in the diff.
