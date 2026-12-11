---
title: Design Freezing & Thawing Index — Per-Model Ensemble Refactor - Plan
type: refactor
date: 2026-12-09
topic: design-index-per-model-ensemble
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-plan-bootstrap
execution: code
---

# Design Freezing & Thawing Index — Per-Model Ensemble Refactor - Plan

## Goal Capsule

- **Objective:** An engineer, infrastructure planner or climate scientist opening the design index section of an Arctic-EDS report can read off a defensible projected design freezing index and design thawing index. They can see how those values compare with the historical baseline, how much the climate models disagree, and how the numbers were calculated, and can export figures that stand on their own in a technical report.
- **Means:** Replace pooled top-N selection with a per-model design index summarized by the ensemble median (KTD1). Rebuild the section around compact numeric summaries and one model-specific dot plot per index (KTD8, KTD9). Move annual distributions and the method into collapsed sections (KTD11, KTD12).
- **Product authority:** The user's PRD in this session ("Refactor the design freezing and thawing index module", sections 1–15) is the product source. The decisions they confirmed in this session's scoping synthesis are recorded as Key Decisions below. This plan supersedes R5, R10 and R20 and KTD5 of `docs/plans/2026-12-08-1025-feat-design-index-redesign-plan.md`. That plan's other requirements stand: placement, controls, the error boundary, the retry, the inclusive end year, the 1980–2009 baseline and metric conversion.
- **Target:** The redesign worktree, branch `feat/design-index-redesign`, at 19d64c9 or later. The `main`-based version on `feat/design-freeze-thaw-index` is out of scope.
- **Execution profile:** One pull request with seven units. U1 comes first. U2 and U4 can run in parallel after U1, and U3 starts after U2. U5 depends on U1–U4, and U6 is written alongside U5. U7 is the last evidence-gathering step. The branch stays local until the user asks to push.
- **Stop conditions:**
  - Stop and ask if the degree-day JSON no longer has the per-model, per-scenario yearly shape.
  - Stop and ask if the per-model method gives results at any reference location that contradict the comparison in Sources (for example, a sign flip with no data explanation).
  - Stop and ask if an export can't carry the required context (R24) without changing `ChartDownload` behavior for other sections.
- **Who finishes:** The implementer (`ce-work` or a developer) builds, tests and runs the visual QA. The user decides when to open a PR.
- **Open blockers:** None.

---

## Product Contract

Product Contract preservation: new contract (bootstrap from the PRD). Superseded from the 1025 plan:

- R5 (pooled projected value) is replaced by R4–R8 here.
- R10 (the skew disclosure) is no longer needed; the method no longer has a skew, and R10 here is a new requirement.
- R20 (the pool-strip chart) is replaced by R13–R18 here.

### Summary

The design index section changes how it computes the projected value: from pooled top-N over every model-year to each model's own top-N mean, summarized by the ensemble median. The layout puts the decision values first: compact numeric summaries, one dot per model against historical and ensemble reference lines, then collapsed annual distributions and the calculation method. Calculation lives in pure, unit-tested functions. Exported figures carry their full context.

### Problem Frame

The current section pools about 270 model-years (9 models × 30 years) and averages the N largest. The baseline averages the N largest of 30 Daymet years. These two statistics sample different parts of their distributions, so the reported change mixes climate change with a selection artifact.

At Fairbanks under RCP 4.5, 2030–2059, N = 3, pooling reports the design freezing index rising 2% while all 9 models project a decrease (per-model range 4,676–5,788 against Daymet's 5,806). The per-model ensemble median is −9%. The first thing on screen is a long generated sentence, and the main chart shows intermediate model-years rather than the quantity a designer decides on. Engineers using these values for foundations, pavements and drainage need a value calculated the way the standard defines it, applied to each model. They also need to see model disagreement at a glance.

### Key Decisions

- **Compute the design index per model, then take the ensemble median.** Governs R4, R5, R6, R7. (User-directed in this session's PRD. It supersedes the earlier session-settled choice to pool within a scenario, which was chosen over per-model computation with a range. No project requirement or engineering standard mandates pooling. The standard definition is "the average air freezing index of the three coldest winters in the latest 30 years of record" (TM 5-852-1 / UFC 3-130-01), which is applied to one record, and the per-model method applies it to each model's record.)
- **The historical baseline stays Daymet, 1980–2009, with the data-source offset stated next to the results.** Governs R8, R10. (Session-settled, user-approved: confirmed in this session's scoping synthesis. Chosen over comparing each model with its own 1980–2009 years, because the API's model historical years differ between RCP 4.5 and RCP 8.5, which makes a model-relative baseline harder to defend.)
- **Period presets plus a custom period, and N limited to 1–10 and to the period length.** Governs R1, R2, R3. (Session-settled, user-approved: confirmed in the scoping synthesis.)
- **A model counts only when every year of the period has a valid value, and the summary names excluded models.** Governs R7. (Session-settled, user-approved: confirmed in the scoping synthesis.)
- **The diagnostics show each model's ranked annual values as empirical exceedance curves, without probability framing. The pool strip is removed.** Governs R19, R20. (Session-settled, user-approved: confirmed in the scoping synthesis.)
- **This section has no finding sentence; its summaries replace it.** Governs R11. (Session-settled, user-approved: confirmed in the scoping synthesis.)
- **Defaults approved by the user on 2026-12-09.** Governs R9, R5, R7, R10, R18, R21, R25. (Session-settled, user-approved, chosen over the alternatives each item listed:)
  - Percent change is left out below a historical design index of 50 °F·days (KTD5). Rejected: only at exactly 0, or a relative rule.
  - The median is shown with any number of included models, and membership is flagged (KTD6). Rejected: requiring 5 of 9.
  - The ensemble offset is stated with numbers (R10). Rejected: a sentence without numbers.
  - Each model's own offset is shown in the table, the CSV and the tooltip (R10). Rejected: the ensemble offset only.
- **Calculation tests run with Node's built-in test runner.** Governs R28. (Session-settled, user-approved: confirmed in the scoping synthesis.)

### Requirements

#### Controls

- R1. The controls are the future period and the number of extreme years (N). Both emissions scenarios (RCP 4.5, RCP 8.5) are always shown, so there is no scenario control (revised 2026-12-10 at the user's direction, so the reader isn't asked to pick a scenario). One set of controls drives both indices. A change updates every summary, chart, table and export. The scenarios are named on the page as "moderate warming" (RCP 4.5) and "future extremes" (RCP 8.5); the RCP names stay in the data panel and the methodology.
- R2. The period presets are 2030–2059, 2040–2069, 2050–2079 and 2070–2099. "Custom" shows start-year and end-year selects covering 2018–2099, with the end year included. When the period isn't 30 years long, a short note says that averaging N extreme years covers a different share of a period of that length.
- R3. N is offered from 1 to the smaller of 10 and the period length, and defaults to 3. If a shorter period makes the current N invalid, N is clamped to the period length, and the control shows the new value.

#### Calculation

- R4. For each model, the model design index is the mean of the N largest annual values within the selected scenario and period. It is computed separately for freezing and thawing.
- R5. The projected design index is the median of the model design indices of the included models; with an even count it is the mean of the two middle values. The ensemble mean, minimum, maximum and count of included models are also kept for the table and the CSV.
- R6. Every model counts equally. A model contributes exactly one value to the ensemble statistics, however its values are distributed.
- R7. A model is included only when every year of the period has a finite numeric value. Excluded models still appear in charts and tables, marked "no data for this period". For these data, all 9 models should almost always be complete, so a shortfall is flagged, not just counted. A visible note next to the summaries says "8 of 9 models" and names each excluded model and why. The browser console also logs a warning naming them, so a data problem is noticed. With no included models, the projected value is "not available", never zero.
- R8. The historical design index is the mean of the N largest Daymet values in 1980–2009 and needs all 30 years to be valid. Otherwise it is "not available" and no change is shown.
- R9. The absolute change is the projected value minus the historical value. The percent change is the absolute change divided by the historical value. The percent change is left out, and only the absolute change shown, when the historical value is below the near-zero threshold (KTD5). Values are rounded only for display.
- R10. Near the results, the section states the offset between the models' own 1980–2009 design index (ensemble median, selected scenario, same N) and Daymet's. It also states that this offset is part of every change shown. The model data are bias-adjusted to Daymet, so the caveat explains why an offset can remain: the adjustment matches the overall distribution, but the most extreme years of each model's 1980–2009 run need not match Daymet's. It also says the offset changes with the scenario, because each scenario's runs have their own 1980–2005 years. Each model's own offset from Daymet (its 1980–2009 top-N mean, selected scenario, same N, minus Daymet's) is shown too (R18, R21, R25), and the caveat gives their range and says each model's change includes its own offset. (Revised 2026-12-10: with both scenarios shown, the caveat gives the range of the models' own offsets across both scenarios' runs, per index.) (Revised 2026-12-11 at the user's direction: the caption under the plots is dropped; the offset explanation and its live ranges move to "Calculation methodology".) (Revised again 2026-12-11: the offset paragraph is out of the methodology too; where it goes is still to be decided. Its ranges are still computed.)

#### Summaries

- R11. The section has no finding sentence. Each index has a compact numeric summary directly above its chart. It shows the projected ensemble-median design index in the largest type, with units. It also shows the historical design index, and the absolute and percent change.
- R12. Summary numbers use tabular figures. Changes have a sign and a real minus, with no red or green coding. Missing values show as a dash with a short reason, never as zero.

#### Model design index plots

Revised 2026-12-09 at the user's direction: model names mean little to an engineer, so the main view shows the ensemble, not a row per model. Per-model values stay in "Show the numbers", the CSV and the distributions section.

Revised again 2026-12-10: both scenarios are shown at once, one row each.

- R13. Each index has a range plot with one row per scenario (RCP 4.5, then RCP 8.5). The x axis is the design index, labeled with units. Models are not named on the plot.
- R14. In each row a light bar runs from the lowest to the highest model design index, with both ends labeled. Each included model is an unlabeled dot on the bar, moved above or below it where dots would overlap. A short solid mark is the ensemble median, and the row is labeled with its scenario and median. One dashed vertical line through both rows marks the historical design index, labeled with its name and value. A key under the axis explains the dots, the bar and the median mark. The key reads "One dot per projection", "Range of projections" and "Ensemble median" (revised 2026-12-10).
- R15. The summary above each plot is one sentence, like the other report sections: "The historical baseline (1980–2009) design freezing index is X. In a moderate warming scenario the median projection is Y (±p%), and in a future extremes scenario the median projection is Z (±q%)." The percent is left out below the near-zero threshold, with a note saying why. There is no heading above the sentence: the sentence and the axis label name the index. The absolute change is in the table and the range in the plot (revised 2026-12-10).
- R16. Within one index and one N, the x axis stays the same across every preset period. It widens only when a custom period's values fall outside it. Freezing and thawing each have their own axis.
- R17. The historical line, the ensemble-median line and the model dots can be told apart without color: dashed vs. solid, a line vs. a point, and direct labels. Freezing uses the cool blue and thawing the warm color from the existing palette. The historical label never overlaps a row label, even when the values are close.
- R18. The plot's accessible name gives the historical value and, for each scenario, the median and the models' range. There is no per-model tooltip; the per-model values are in the table (R21).

#### Secondary information

- R19. A collapsed "Annual index distributions" section shows each index as exceedance curves. Each model's period values are plotted as value against the share of the period's years at or above that value, along with the Daymet 1980–2009 curve. Each model's top N years are marked. No return-period or probability wording is used. (Removed 2026-12-11 at the user's direction, to simplify the section: no distributions section, no ExceedanceChart, no extreme-years table. Per-model values stay in "Show the numbers".)
- R20. In the distributions section the user can highlight one model. It also has a table of each model's extreme years and their values, and the Daymet extreme years. (Removed 2026-12-11 at the user's direction, to simplify the section: no distributions section, no ExceedanceChart, no extreme-years table. Per-model values stay in "Show the numbers".)
- R21. "Show the numbers" has a table for each index. It lists each model's design index, its change from historical and its own 1980–2009 offset from Daymet, then the ensemble median, mean, minimum and maximum, the included-model count, and the historical value. (Revised 2026-12-10: grouped by scenario, with the historical row once at the end.) (Revised 2026-12-11 at the user's direction: the table has no per-model rows and no offset column. Per scenario it lists the ensemble median, mean, minimum and maximum, each with its design index, change and change (%) from the historical baseline, then the historical baseline once.)
- R22. A collapsed "Calculation methodology" section explains, in plain language:
  - what freezing and thawing indices are and how they are calculated;
  - how the extreme years are selected, including that each annual value is a calendar-year (January–December) sum, so a freezing value takes parts of two winters;
  - the model design index;
  - the ensemble median;
  - the historical baseline;
  - why the selection is done per model;
  - how N and the period length change interpretation;
  - the data sources;
  - the limitations.

  It says that model spread is variability between models, not a confidence interval. It also says the ensemble median is a summary, not a prescribed design value and not a conservative bound.
- R23. The caveats that matter for reading the result are visible near the summaries, not only inside the collapsed method: the spread is not a confidence interval, the data-source offset (R10), and model exclusions (R7). (Revised 2026-12-11: the caveat note under the plots is dropped; the spread and offset caveats live in "Calculation methodology".)

#### Exports

- R24. Each dot plot keeps its SVG and JPEG downloads, placed under the chart with the existing control. The exported file includes:
  - the title and units;
  - the scenario and the period;
  - the 1980–2009 historical baseline;
  - N and the model names;
  - the historical and ensemble-median values.

  The reference lines and labels are included. The tooltip is not part of the file.

  Revised 2026-12-10: the file has no subtitle for now. Its title carries the scenarios, period and N, and the plot itself carries the historical and median values.
- R25. Each index can also be downloaded as a CSV. It holds each model's design index, its own 1980–2009 offset from Daymet and the years it used, the ensemble statistics, the historical value and the calculation metadata: scenario, period, N, baseline period, units and the included and excluded models. (Revised 2026-12-10: one CSV per index holds both scenarios, with a scenario column; Daymet appears once.) (Revised again 2026-12-10: the plot no longer offers this CSV; CSVs will be reached from elsewhere on the page. The CSV builder, `designIndexCsv`, is kept for that.)

#### Quality

- R26. Loading, error and retry behavior stays as it is: the section-level error, the "Try again" button, and the contents link hidden while the section has failed.
- R27. The layout reads well at desktop and laptop widths. The two plots sit side by side when there's room and stack otherwise. Controls wrap. Nothing scrolls horizontally down to a 360 px viewport. Keyboard focus is visible, and there are no entrance animations or animated numbers.
- R28. The calculation is a set of pure functions, separate from fetching and presentation, with automated tests for the cases in U1.
- R29. Copy, styling and structure follow the LLM-UI-smells guidance (KTD14), and every visible string passes the audit in U5.

### Acceptance Examples

- AE1. Fairbanks, RCP 4.5, 2030–2059, N = 3: the freezing summary shows about 5,286 °F·days projected against 5,806 historical (about −520, −9%). The thawing summary shows about 4,755 against 4,055 (about +700, +17%). Both plots have nine model rows.
- AE2. With one model missing a year in the period (fixture), that model's row reads "no data for this period". The summary says "8 of 9 models", and the median is taken over the 8.
- AE3. Custom period 2040–2044 with N = 10: the N options stop at 5, N clamps to 5, and the period-length note appears.
- AE4. Switching from RCP 4.5 to RCP 8.5 under a preset leaves the x axis of each plot unchanged.
- AE5. With a historical design index of 0 (fixture), the percent change is left out, the absolute change is shown, and a dash marks the percent.
- AE6. Keyboard: tab to a plot, then the arrow keys move between models. The tooltip lists the focused model's 3 years and values, and Escape hides it.
- AE7. An exported SVG opened on its own shows the title, scenario, period, N, baseline period, both reference values and every model name. (Revised 2026-12-10: no subtitle, so the title gives the scenarios, period and N, and the plot gives the reference values; model names are not on the plot, per R13.)

### Success Criteria

- On the shared Fairbanks screenshot, someone who knows the domain can state both projected design indices, the direction and size of each change, and whether the models agree, without opening any collapsed section.
- The calculation tests pass and cover every case in U1. The browser tests for the section pass in Chrome and Firefox.
- The U7 comparison report quantifies the change from the pooled method at four or more locations and explains it.

### Scope Boundaries

- No change to the API, the degree-day data, the other report sections or the report's overall layout. One exception: the finding sentence in the shared section layout becomes optional.
- No new UI framework, charting library or runtime dependency. Node's test runner is built in.
- No model-relative ("delta") baseline. It was considered and declined, as described under Key Decisions.
- No return periods, probability framing or confidence intervals anywhere in the section. The exceedance curves in R19 are allowed; their axis is a share of years, not a probability.
- Not built in this change: the degree-day request timeout left over from the 1025 review. A hung request still leaves the section loading until the user reloads. This refactor doesn't touch fetching, so the gap stays as it is and stays recorded in the 1025 plan's review. The other leftover, the pool-strip stack cap, goes away with the pool strip.

#### Deferred to Follow-Up Work

- If the user later wants the `main`-based version updated to the same method, that's separate work.

### Dependencies / Assumptions

- The live API keeps returning `{ model: { rcp45|rcp85: { year: { dd } } }, daymet: { modeled_baseline: … } }`, in °F·days, for 9 models over 1950–2099 and Daymet over 1980–2017. Checked against the live Fairbanks responses on 2026-12-09.
- Confirmed by the user, 2026-12-09:
  - Each annual freezing and thawing index value is a calendar-year sum.
  - The model data are bias-adjusted to Daymet.
  - The models' historical years (1950–2005) differ between the `rcp45` and `rcp85` keys; this is normal for these data. The R10 offset uses the selected scenario's values.
  - For these data, all 9 models should almost always be complete for any period.

### Sources / Research

- **Live API, Fairbanks (64.8378, −147.7164), 2026-12-09, N = 3.** Daymet 1980–2009 design freezing index 5,806; design thawing index 4,055.

  | Scenario, period | Freezing: pooled | Freezing: per-model median [model range] | Thawing: pooled | Thawing: per-model median [model range] |
  |---|---|---|---|---|
  | RCP 4.5, 2030–2059 | 5,914 (+2%) | 5,286 (−9%) [4,676–5,788] | 5,157 (+27%) | 4,755 (+17%) [4,452–5,115] |
  | RCP 8.5, 2070–2099 | 4,732 (−18%) | 3,799 (−35%) | 6,860 (+69%) | 5,990 (+48%) |

  The models' own 1980–2009 design freezing index has an ensemble median of 6,078, about 5% above Daymet. Their design thawing index is 4,095, about 1% above Daymet.
- **Standard.** TM 5-852-1 / UFC 3-130-01, as summarized at buildingcriteria1.tpub.com and in the NSIDC glossary: the design freezing index is the average of the three coldest winters in the latest 30 years of record. Design thawing index (pavement practice): the average of the three warmest summers in 30 years.
- **Design guidance.** The user-named LLM-UI-smells gist (birep, bb865b2799d3f86d55fde62d7911afbb), read on 2026-12-09. Its checklist is applied in KTD14 and U5.
- **Code read.**
  - The section: `app/components/reports/DesignIndex.vue`, `app/composables/useDesignIndex.js` and `app/components/charts/PoolStrip.vue`.
  - Patterns to mirror: `app/components/charts/RangeDotPlot.vue`, `ChartDownload.vue`, `app/utils/chartExport.js`, `app/utils/chart.js`, `app/components/report/ReportSection.vue`, `DataPanel.vue`, and the report styles in `app/components/Report.vue`.
  - Tests: `tests/test-suite.spec.js` and `tests/fixtures/degree-days.js`.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **A pure calculation module, `app/utils/designIndex.js`.**
  - It imports nothing from Vue, Nuxt, Pinia or `~`, so Node can import it directly.
  - It exposes:
    - extraction of one model's or Daymet's annual series for a period, with completeness checking;
    - top-N selection;
    - the per-model design index;
    - ensemble statistics;
    - the historical design index;
    - the change;
    - the model-own historical offset (R10);
    - the stable axis domain (KTD10);
    - CSV row assembly.
  - Each function returns a result object that carries the value or `null` with a reason (`'incomplete'`, `'no-models'`, `'invalid-n'`). Nothing throws on bad data.
  - `useDesignIndex.js` keeps only fetching, stale-response protection and state. The pooled functions (`projectedRows`, `designIndex` over a pool) are deleted. Governs R4–R10, R28.
- KTD2. **Validity.**
  - A year value is valid when it is a finite number (`Number.isFinite`), which rejects `null`, `NaN`, strings and missing keys.
  - A period is complete when every year from start to end is valid.
  - N is valid when it is an integer from 1 to the period length (and at most 10 in the UI). An invalid N returns `'invalid-n'` from the pure functions. The UI never sends one (R3). Governs R3, R7, R8.
- KTD3. **Ties.**
  - Rank by value, largest first. Ties go to the earlier year, then the model name.
  - Tied values give the same mean whichever is chosen. The tie-break only fixes which years are listed. Governs R4.
- KTD4. **Units and rounding.**
  - Every calculation is in °F·days at full precision.
  - Metric display multiplies by 5/9 at render time, including axis domains and CSV values when the units are metric. The CSV header names its unit.
  - Display rounds to whole degree days and whole percent. Governs R9, R12.
- KTD5. **The near-zero threshold for percent change: 50 °F·days of historical design index (about 28 °C·days).**
  - Below it, the percent change is `null`.
  - The threshold is one named constant.
  - Rationale: below that, a small absolute change shows as a very large percentage and misleads. Above it, percentages are reasonable.
  - Approved by the user on 2026-12-09. Governs R9.
- KTD6. **The ensemble median needs at least one included model.** Membership is always shown (R7). No majority rule is imposed, because the data are complete in practice and a rule would hide a value without a clear benefit. Approved by the user on 2026-12-09. Governs R5, R7.
- KTD7. **Model order is fixed and case-insensitive alphabetical.**
  - ACCESS1-3, CanESM2, CCSM4, CSIRO-Mk3-6-0, GFDL-ESM2M, inmcm4, MIROC5, MPI-ESM-MR, MRI-CGCM3.
  - Derived from the response keys, without the Daymet key, so no model list is hard-coded.
  - Sorting by value was rejected because it reorders rows when the scenario changes. Governs R15.
- KTD8. **A new `app/components/charts/ModelDotPlot.vue`, modelled on `RangeDotPlot.vue`.**
  - It mirrors that component's structure: `useElementWidth`, `niceTicks`, the `palette` grid and axis colors, label width by breakpoint, `svg.chart` with `role="img"` and `aria-label`, and `ChartDownload` below.
  - Extending `RangeDotPlot` was rejected: its range bars, era colors and first-row-baseline meaning would need overrides throughout.
  - Props:
    - rows `[{ model, value | null, reason }]`;
    - the historical and median values;
    - a fixed domain;
    - the accent color;
    - the axis label;
    - the export title and subtitle;
    - per-model tooltip details.
  - Drawing:
    - The reference labels sit in a band above the plot, each centered on its line.
    - If the two labels would overlap horizontally, the median label moves to a second row in that band.
    - Labels near an edge are anchored inward, as in `PoolStrip`.
    - Points are 5 px circles in the accent color with a white ring.
    - Connectors are 2 px lines in the accent color at about 35% opacity.
    - The historical line is the muted color, dashed. The median line is ink, solid, 2 px.
  - Governs R13–R17, R24.
- KTD9. **The tooltip is an HTML element inside the chart's wrapper, outside the SVG.** Exports never include it.
  - The plot is one tab stop with a roving active model. The arrow keys (Up and Down) move between models, and Home and End go to the first and last.
  - Pointer hover and touch tap set the active model. Escape and blur clear it.
  - The active point gets a visible focus ring drawn in the SVG.
  - The active model and its row values are announced through a polite live region.
  - Positioning: above the point, flipped below near the top, clamped to the wrapper.
  - A tab stop for every point was rejected: 18 stops for two charts. Governs R18, R27.
- KTD10. **A stable axis domain.**
  - For each index and the current N, the domain is the minimum and maximum over:
    - the model design indices for both scenarios and all four preset periods;
    - the historical value.
  - That's 72 cheap calculations, passed through `niceTicks`. A custom period widens the domain only when its values fall outside.
  - Changing N or the units may change the domain, and that's expected. Governs R16.
- KTD11. **A new `app/components/charts/ExceedanceChart.vue` for the diagnostics.** (Removed 2026-12-11 at the user's direction, to simplify the section: no distributions section, no ExceedanceChart, no extreme-years table. Per-model values stay in "Show the numbers".)
  - The x axis is the annual index (units). The y axis is the share of the period's years at or above x, from 0 to 100%. Each curve is drawn as steps through its sorted values.
  - Models are thin muted lines. Daymet 1980–2009 is a darker dashed line. The highlighted model uses the accent color, thicker. Top-N years are marked as filled dots on their curves.
  - The y axis is labeled "Share of years in the period at or above this value". It is not called a probability or return period (R19).
  - The normalized axis lets a 30-year period and a custom one be compared without bias from the sample size. Governs R19, R20.
- KTD12. **Section structure in `DesignIndex.vue`, in order:**
  1. Controls.
  2. A two-column grid (`repeat(auto-fit, minmax(min(22rem, 100%), 1fr))`, which stacks below about 760 px of content width; the `min()` keeps a single column from overflowing the card at 360 px, per R27). Each column holds one index's summary and its dot plot.
  3. A caveat note (R23).
  4. "Show the numbers" (`details.chart-table`, the existing pattern).
  5. "Annual index distributions" (`details`, collapsed).
  6. "Calculation methodology" (`details`, collapsed).

  The rest of the structure:
  - The data panel stays: the API CSV downloads, an updated "How it was made" list and the sources.
  - Dividers are the existing `chart-table` top rule. No new cards inside the existing `chart-card`. Governs R11, R19–R23, R27.
- KTD13. **`ReportSection.vue` renders the finding paragraph only when a `lede` slot is given.** Other sections all give one, so nothing else changes. Governs R11.
- KTD14. **Styling and copy.**
  - New rules go in the report stylesheet in `Report.vue`, next to the `.chart-*` rules, reusing `$ink`, `$muted`, `$line` and the type scale. Summary values use `font-variant-numeric: tabular-nums` in IBM Plex Sans, not monospace.
  - The projected value is about 1.6 rem at weight 600. Everything else uses existing sizes.
  - Not used: uppercase or tracked labels, the `eyebrow` class, badges, pills, gradients, shadows, emoji, icons or color-coded change.
  - Copy uses literal labels: "Design freezing index", "Historical baseline", "Ensemble median", "Climate model", "Annual index distributions", "Calculation methodology". Governs R12, R29.
- KTD15. **Export extensions are backward compatible.**
  - `chartExport.compose` gains an optional subtitle, drawn as wrapped muted lines under the title.
  - `ChartDownload` gains an optional `subtitle` and an optional `csv` (a function returning `{ filename, text }`). When `csv` is set, it renders a "CSV" button, and the label reads "Download:" instead of "Download chart:".
  - Other charts pass neither, so they don't change.
  - A `downloadCsv` helper sits beside `downloadSvg`. Governs R24, R25.
- KTD16. **Unit tests use `node:test` and `node:assert`.**
  - The tests live in `tests/unit/design-index.test.mjs`, run by a new `test:unit` script.
  - `playwright.config.js` gets `testIgnore: 'unit/**'` (relative to its test directory, the repo root, so effectively `**/tests/unit/**`), so Playwright doesn't pick up `*.test.mjs`.
  - Vitest was rejected: it would add a dependency for one module. Governs R28.

### High-Level Technical Design

Data flow: pure calculation in the middle, presentation on either side.

```mermaid
flowchart LR
  API[degree_days JSON x2] --> C[useDesignIndex: fetch, stale guard, state]
  C --> S[(series: freezing, thawing)]
  IN[controls: scenario, period, N] --> V
  S --> V[DesignIndex.vue computed view-model]
  V -->|calls| P[utils/designIndex.js pure functions]
  P --> R[per index: model results, ensemble stats, historical, change, offset, domain]
  R --> SUM[summaries]
  R --> DP[ModelDotPlot x2 + tooltip + export]
  R --> TBL[Show the numbers]
  R --> EX[ExceedanceChart x2 + extreme-years table]
  R --> CSV[CSV rows]
```

Calculation for one index, as a directional sketch:

```text
for model in sortedModels(series):                 # KTD7
  values = series[model][scenario][start..end]
  if any year missing or not finite -> {model, value:null, reason:'incomplete'}
  else used = topN(values, N)  # value desc, year asc   KTD3
       -> {model, value: mean(used.dd), used}
included = models with value != null
projected = included ? median(included.value) : null   # even -> mean of middle two
stats = {median, mean, min, max, count: included.length, of: models.length}
historical = complete(daymet 1980..2009) ? mean(topN(daymet, N)) : null
change = projected & historical ? projected - historical : null
percent = change != null & historical >= NEAR_ZERO ? change / historical * 100 : null   # KTD5
offset = median(per-model topN mean over the model's own 1980..2009, same scenario) vs historical
```

### Assumptions

- Default scenario RCP 4.5, preset 2030–2059 and N = 3 stay as they are now. They follow the standard's three-in-30 convention.
- The custom-period range starts at 2018, after Daymet ends, as it does now.
- Print: the summaries, plots and caveat print. The three `details` sections follow the existing `chart-table` print rule and are hidden.

### Deferred Implementation Notes

- The exact wording of the caveat, the period-length note, the method text and the tooltip. These are drafted against R22, R23 and KTD14, then audited in U5.
- The exact breakpoints, label widths and the overlap threshold for reference labels, tuned with live data at 360, 768, 1024 and 1440 px.
- Whether the exceedance chart's top-N marks stay legible with nine overlapping curves. First try smaller or hollow marks. Marking top N only on the highlighted model and Daymet would relax R19, so it needs the user's approval first.

---

## Implementation Units

### U1. Pure design index calculation and unit tests

**Goal:** Every number the section shows comes from tested pure functions.

**Requirements:** R4–R10, R28. KTD1–KTD7, KTD10, KTD16.

**Dependencies:** None.

**Files:**
- Create `app/utils/designIndex.js`
- Modify `app/composables/useDesignIndex.js`: remove the pooled helpers; keep the fetch, the guard and the state.
- Modify `app/stores/report.js` only if `isPlainObject` stops being imported elsewhere; otherwise leave it.
- Create `tests/unit/design-index.test.mjs`
- Modify `package.json`: add the `test:unit` script.
- Modify `playwright.config.js`: add `testIgnore` for `tests/unit`.

**Approach:**
1. Copy the API-shape constants (Daymet keys, baseline years) into the module, and add the near-zero constant.
2. Build the functions listed in KTD1, each returning value-or-null plus a reason.
3. Derive the model list from the response keys, without the Daymet key, and sort it case-insensitively (KTD7). Never depend on the input object's key order.
4. In the composable, keep `BASELINE_START` and `BASELINE_END` re-exported from the utility, so other code has one source.

**Patterns to follow:** The existing `rowsFrom` and `byMostExtreme` in `useDesignIndex.js`, and `app/utils/chart.js` (plain-function utilities).

**Test scenarios:**
- Picks the N largest values from a hand-built 30-year series with known values, and their mean is the design index.
- Freezing and thawing are computed independently: the same years give different selections when the series differ.
- Each model's design index uses only that model's years. A large value planted in model A never appears in model B's result.
- Equal weighting: a model with values far beyond all the others changes the median by at most one rank position, unlike the pooled mean (characterization against a pooled reference computed in the test).
- Median with 9 values is the 5th. With 8 (one excluded), it is the mean of the 4th and 5th.
- The ensemble mean, minimum and maximum match hand calculations.
- The historical value uses 1980–2009 only. Values planted in 2010–2017 are ignored.
- Absolute and percent change are correct for a positive and a negative case.
- A historical value of 0, and one of 49 °F·days, give a null percent with the absolute change kept. One of 50 gives a percent.
- A missing year, `null`, `NaN` or a string in a model's period excludes that model with reason `'incomplete'`, and the count drops.
- A missing Daymet year in 1980–2009 makes the historical value null, and the change is null.
- Duplicate values: three tied top values give the same mean whichever is chosen. The listed years follow the tie-break (earlier year first).
- A period shorter than N (start = end, N = 3) returns `'invalid-n'`. N = 0, a negative N and a fractional N return `'invalid-n'`.
- No models complete → the projected value is null with reason `'no-models'`, never 0.
- Consistency: the same inputs in a different object-key order give identical results. Switching scenario and back returns identical results. Each preset's result equals the same period computed as a custom range.
- The stable domain covers every preset × scenario model value and the historical value, and a custom period outside it widens it.
- Each model's own offset is its 1980–2009 top-N mean for the selected scenario minus Daymet's. The per-model offsets are returned, and the ensemble offset (R10) equals their median.
- CSV rows include the metadata lines and one row per model, including excluded models with their reason.

**Verification:** `test:unit` passes. The module imports nothing from Vue, Nuxt or `~`.

### U2. Export extensions: subtitle and CSV

**Goal:** A downloaded chart carries its scenario, period, N, baseline and reference values, and each index's results can be downloaded as a CSV.

**Requirements:** R24, R25. KTD15.

**Dependencies:** None (U1 for the CSV contents is used in U5).

**Files:**
- Modify `app/utils/chartExport.js`: add an optional `subtitle` to `compose`, and add a `downloadCsv` helper.
- Modify `app/components/charts/ChartDownload.vue`: add optional `subtitle` and `csv` props.
- Test: `tests/test-suite.spec.js` (download assertions in U6).

**Approach:** Wrap the subtitle with the existing `wrap`, at 12 px in the muted color, between the title and the legend, and push the chart down to match. With no subtitle, the layout is byte-identical to today's.

**Patterns to follow:** The existing title, legend and source handling in `compose`, and the `save()` helper.

**Test scenarios:** Covered in U6.
- A design-index SVG download contains the subtitle text.
- An SVG download from another section (for example temperature) has no subtitle block, as before.
- The CSV download starts with the metadata lines and has one row per model.

**Verification:** Existing chart downloads in other sections are unchanged (spot-check one SVG).

### U3. ModelDotPlot chart

**Goal:** Each index shows one point per model, with labeled historical and ensemble-median lines, readable without interaction and inspectable through the tooltip.

**Requirements:** R13–R18, R24, R27. KTD8, KTD9, KTD10.

**Dependencies:** U1 for the data shapes, U2 for the export props.

**Files:**
- Create `app/components/charts/ModelDotPlot.vue`
- Test: `tests/test-suite.spec.js` (in U6).

**Approach:**
1. The layout follows `RangeDotPlot`:
   - a label column sized for the longest model name at 12 px (measured, with a minimum of 104 px), with no truncation;
   - a reference-label band above the plot;
   - rows of about 24 px;
   - the axis, then the axis label below.
2. Excluded rows show the text "no data for this period" in the muted color instead of a point. They stay in the roving-focus order, and their tooltip shows only the model name and that reason.
3. Null references:
   - A null historical value (R8) leaves out the dashed line, its label and every connector.
   - A null median (R7) leaves out the solid line and its label.
   - The `aria-label` says which reference is unavailable.
   - Nothing is drawn at 0.
4. Reference-label overlap (KTD8): estimate the label widths from character count or a canvas measure, and move the median label to the second row when the two overlap.
5. Tooltip and roving focus as in KTD9. The SVG's `aria-label` summarizes the chart: the index, the units, the median, the historical value and the range.

**Patterns to follow:** `RangeDotPlot.vue` (structure, ticks, `ChartDownload`), the edge anchoring of mean labels in `PoolStrip.vue`, and `palette` in `app/utils/chart.js`.

**Test scenarios:** Covered in U6 (component behavior is tested through the section).

**Verification:** Readable with the live Fairbanks data at 360 and 1440 px. The two reference labels don't overlap when the values are within 1% of each other (fixture).

### U4. ExceedanceChart for annual index distributions

**Goal:** Users can inspect the annual values behind each model's design index without the chart dominating the section.

**Requirements:** R19, R20. KTD11.

**Dependencies:** U1.

**Files:**
- Create `app/components/charts/ExceedanceChart.vue`
- Test: `tests/test-suite.spec.js` (in U6).

**Approach:**
- Use step paths from `d3-shape` (already a dependency) via a `curveStepAfter` line.
- A `highlight` prop takes a model name.
- The y axis runs from 0 to 100% with ticks at 0, 25, 50, 75 and 100.
- The x axis domain is shared with nothing, because annual values span wider than design indices.
- It uses `ChartDownload` with a subtitle.
- It has `role="img"` and an `aria-label` that summarizes it, like the dot plot.
- The highlighted model's curve gets a short direct label at its end.
- Models excluded under R7 are not drawn. The extreme-years table lists them as "no data for this period".

**Patterns to follow:** `ReturnPeriodChart.vue` (line paths, `linePath`, margins) and `MonthlyChart.vue`.

**Test scenarios:** Covered in U6.

**Verification:** Nine curves plus Daymet stay legible at 1024 px. The highlighted model is clear without relying on color alone (thicker line).

### U5. Rework the design index section

**Goal:** The section has the structure, controls, summaries, caveats, tables and copy set out in R1–R3 and R11–R29.

**Requirements:** R1–R3, R7, R10–R12, R19–R27, R29. KTD10, KTD12–KTD14.

**Dependencies:** U1–U4.

**Files:**
- Modify `app/components/reports/DesignIndex.vue`
- Modify `app/components/report/ReportSection.vue`: make the finding paragraph optional.
- Modify `app/components/Report.vue`: add styles only (summaries, grid, method text, period note).
- Delete `app/components/charts/PoolStrip.vue`
- Test: `tests/test-suite.spec.js` (in U6).

**Approach:**
1. **Controls.**
   - Scenario uses `SegmentedControl`.
   - "Period" is a select with the four presets and "Custom". "Custom" shows the start and end selects.
   - "Extreme years averaged" is a select whose options follow R3. A watcher clamps N.
   - "Period" and "Extreme years averaged" are working labels, audited later.
2. **View-model.** One computed per index calls the U1 functions, and the result feeds the summary, the plot rows, the tooltip details, the tables, the CSV and the export subtitle. Units are converted at this boundary (KTD4).
3. **Summary per index.**
   - The heading: "Design freezing index".
   - The value: the median, with units.
   - The line below: "Historical baseline 5,806 · Change −520 (−9%)".
   - When fewer than all 9 models are included, a visible note (R7) names each excluded model and why, and a console warning names them too.
   - Missing values show a dash and a reason.
   - It is plain text, so it's accessible.
4. **Caveat note.** One `chart-note` paragraph covering R23: the spread between models is not a confidence interval, and the R10 offset with its numbers.
5. **"Show the numbers".** The R21 tables, one per index.
6. **Distributions.** "Annual index distributions" holds:
   - a "Highlight model" select (all models plus "None");
   - the two `ExceedanceChart`s;
   - the extreme-years tables (R20).
7. **Method.** "Calculation methodology" has the plain prose of R22, with no repetition of the caveat note.
8. **Data panel.** The "How it was made" list changes to:
   - Models: "9 GCMs; one design index per model, summarized by the ensemble median".
   - Baseline: "Daymet, 1980–2009".
   - Method: a short version of R4.
9. **Copy audit.** Go through every visible string against KTD14 and the gist checklist:
   - remove any text that repeats a heading, label or value next to it;
   - remove leaked implementation detail;
   - remove decorative structure.

**Patterns to follow:**
- The existing `DesignIndex.vue` (error state, retry, the `failed` emit, the `chart-select` and `chart-note` classes).
- `DegreeDays.vue` and `Snowfall.vue` for the section and table conventions.

**Test scenarios:** Covered in U6.

**Verification:**
- The rendered section matches the order in KTD12.
- No element is left that the U7 audit would remove.
- `PoolStrip` has no remaining references.

### U6. Fixture and browser tests

**Goal:** The section's behavior is pinned by browser tests on deterministic fixture data.

**Requirements:** R1–R3, R7, R9, R11, R14–R16, R18–R21, R24–R27. Covers AE2–AE7.

**Dependencies:** U5 (written alongside).

**Files:**
- Modify `tests/fixtures/degree-days.js`: per-model planted values, an incomplete-model variant, a zero-historical variant and a near-equal variant (historical ≈ median).
- Modify `tests/test-suite.spec.js`: rewrite the "Design freezing and thawing index" block.

**Approach:**
- Replace the pooled-value expectations with hand-calculable per-model plants, for example each model's top 3 planted so that the model design indices are 100, 200 … 900 above background, which makes the median the 5th model's.
- Keep the existing resilience tests: the late-failure stale test, retry and the hidden contents link.
- Test fixtures may use synthetic data and a long fake model name. Production code may not.

**Test scenarios:**
- The summaries show the median, the historical value, the absolute and the percent change from the planted values, in °F·days, and in °C·days after switching units (values × 5/9, percent unchanged).
- Each plot has 9 model rows in the fixed alphabetical order, the same in both plots and after switching scenario.
- Covers AE4. The axis tick labels are identical before and after switching scenario under a preset.
- Covers AE3. Custom 2040–2044: the N options stop at 5, N clamps, and the period-length note is visible.
- Covers AE2. Incomplete-model fixture:
  - "no data for this period" is in that row;
  - the note next to the summaries says "8 of 9 models" and names the excluded model;
  - a console warning names it;
  - the median is over 8.
- Complete fixture: no exclusion note and no warning.
- Covers AE5. Zero-historical fixture: the percent is a dash and the absolute change is shown.
- Near-equal fixture: both reference labels are visible and their bounding boxes don't intersect.
- Zero-historical or incomplete-Daymet fixture: the plot draws no historical line, label or connectors, and nothing at 0.
- Covers AE6. Focusing the plot, then ArrowDown, shows a tooltip with the second model's name, value, change and 3 years with values. Escape hides it.
- Hovering a point shows the same tooltip.
- Covers AE7. The SVG download contains the subtitle, both reference values and every model name. The CSV download has the metadata lines and 9 model rows.
- "Annual index distributions" and "Calculation methodology" are collapsed by default. Opening the distributions shows two charts, and picking a model in "Highlight model" marks its curve.
- "Show the numbers" lists every model, the ensemble median, mean, minimum and maximum, and the historical value.
- The error, retry and late-failure tests keep their resilience assertions. Only their readiness checks change: the projected-value locator and the expected number move to the new summary and fixture values.
- At a 360 px viewport, the document doesn't scroll horizontally and the plots stack.

**Verification:** The block passes in Chrome and Firefox.

### U7. Method comparison and visual QA

**Goal:** Evidence that the new method behaves sensibly on real data, a quantified comparison with the pooled method, and a rendered interface that passes the visual audit.

**Requirements:** Success Criteria. R27, R29.

**Dependencies:** U5, U6.

**Files:** None committed. Scratch script and screenshots go in the session scratchpad.

**Approach:**
1. Run a scratch script against the live API that imports `app/utils/designIndex.js` and re-implements the pooled rule.
2. Pick locations that cover the PRD §13 cases: Fairbanks, Utqiagvik (low thaw), Ketchikan or Juneau (low freezing), Bethel or Nome, and Anchorage. From them, choose cases where historical ≈ projected, where freezing drops sharply, where thaw rises sharply, and where models disagree strongly and weakly.
3. Report pooled vs. median, the change in percentage points and the R10 offset for both scenarios and two presets.
4. Take Playwright screenshots at 360, 768, 1024 and 1440 px for those cases and for the fixtures (long model name, missing data).
5. Run the gist checklist and the "remove it if nothing is lost" test on every element, and fix what fails before declaring done.

**Test expectation:** none. This unit produces evidence, not behavior.

**Verification:** The comparison table and screenshots are ready for the hand-off. Any audit fixes are committed under U5's scope.

---

## Verification Contract

- `npm run test:unit` passes. This is Node's test runner over `tests/unit/`.
- `npx playwright test -g "Design freezing"` passes in Chrome and Firefox against the dev server, which uses fixtures.
- The full Playwright suite runs once. The five live-API "Select <place> and load report" failures that already fail on the base commit 5733396 are reported, not fixed.
- `npm run build` succeeds.
- `npx prettier --check` passes on the changed files.
- U7's comparison and screenshots are produced and inspected. Tests passing alone does not complete this plan (PRD §13).

## Definition of Done

- Every unit's verification is met, and every R-ID is implemented or explicitly deferred in Open Questions.
- No pooled-method code or `PoolStrip` remains. No dead experimental code or console logging is left.
- The hand-off includes:
  - a summary of the changes;
  - an explanation of the method change;
  - the pooled-vs-per-model comparison from U7;
  - the screenshots;
  - the test results;
  - the remaining scientific and technical concerns.
- The branch stays local unless the user asks to push.

## Open Questions

None. The user approved all four defaults on 2026-12-09; they are recorded under Key Decisions.
