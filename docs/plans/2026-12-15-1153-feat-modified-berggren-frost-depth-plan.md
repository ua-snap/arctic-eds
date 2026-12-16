---
title: Modified Berggren Frost Depth Report Section - Plan
type: feat
date: 2026-12-15
topic: modified-berggren-frost-depth
artifact_contract: ce-unified-plan/v1
product_contract_source: ce-brainstorm
execution: code
---

# Modified Berggren Frost Depth Report Section - Plan

## Goal Capsule

- **Objective:** An engineer reading an Arctic-EDS location report can get a seasonal frost penetration depth for that place, both historical and projected under both emissions scenarios, from their own soil and site values, without leaving the report or running a notebook.
- **Means:** A new report section at the bottom of the report computes Modified Berggren (ModBerg) depths from the degree-day series the design index section already loads, including the mean annual air temperature derived from them (KTD1).
- **Product authority:** This Product Contract decides product behavior. The method follows UFC 3-130-06 (2004), as the ARDAC notebook does. The notebook supplies the background text, input defaults and ranges. Where this work departs from it, Key Decisions says so. On implementation mechanism, the Planning Contract's KTDs apply within the constraints of the cited R-IDs.
- **Open blockers:** None.
- **Execution profile:** One pull request on `feat/modified-berggren-frost-depth`, with four units built in the order U1, U2, U4, U3.
- **Stop conditions:** Stop and ask if the degree-day API stops returning both freezing and thawing series for every model, or if the derived temperature disagrees with CRU-TS by more than about 1 °F at a test location. Either would mean KTD1 no longer holds.
- **Who finishes:** `ce-work` implements and verifies. The user reviews and merges the PR.

---

## Product Contract

Product Contract preservation: no scope change. Planning rewrote Dependencies / Assumptions in place and removed the brainstorm's Outstanding Questions section once each of its items was settled (KTD1, KTD5, KTD6, KTD4). The Sources list gained the evidence for them. R1–R17 and AE1–AE5 are unchanged.

### Summary

Add a "Modified Berggren frost depth" section as the last section of the location report. The user enters soil and site values. The section gives a 1980–2009 baseline depth and a median projected depth for each scenario, with a per-model range chart and a numbers table, the same layout as the design freezing & thawing index section. The method's background, assumptions and references go on the Guidance page.

### Problem Frame

The report already shows a location's design freezing index, but frost depth is what an engineer needs to size a foundation or pavement section. Today that means opening the separate ARDAC notebook, which fetches its own climate data and computes from the plain mean freezing index rather than the design freezing index. It also averages inputs across models into one number, with no baseline and no spread between models. So the depth an engineer gets there doesn't match the design index shown in the report, and the notebook lives outside the place they're already working.

### Key Decisions

- **New section at the bottom of the report, separate from the design index section.** Frost depth is a derived design value, so it sits after the climate sections it builds on. (session-settled: user-directed — chosen over adding it inside the design index section or making a standalone calculator page: the user wanted its own report section, placed at the bottom.) Governs R1.
- **Design freezing index, not the mean freezing index.** Follows UFC design practice and matches the number the report already shows. (session-settled: user-directed — chosen over the notebook's mean freezing index and over showing both: design depth is the engineering need.) Governs R6.
- **The design index is the mean plus 1.5 standard deviations (changed 2026-12-16, user-directed).** Both the design index section and this section first used the mean of the N coldest years (N = 2–5, default 3). UFC 3-130-01 (2026, paragraph 2-5.3) calls that the traditional method and directs the mean freezing index plus 1.5 times the standard deviation for pavement and foundation designs, so both sections now use it, for the thawing index too, and the Years averaged controls are gone. Sample standard deviation (n − 1) of the period's calendar-year values, per projection, then the ensemble median as before. At Fairbanks and Utqiagvik the baselines move under 0.5% and the projections 0–6% lower than with the mean of the 3 coldest. (user-directed — chosen over keeping the mean of the N coldest years and over offering both methods: align tightly with the UFCs.) Governs R2, R6.
- **Same result layout as the design index section.** A baseline depth, median projected depths and a spread across models, computed per model and not from averaged inputs. (session-settled: user-directed — chosen over one number per scenario, as in the notebook, and over showing worked intermediate steps.) Governs R9, R11, R12, R13.
- **Numeric input fields with the notebook's defaults.** (session-settled: user-directed — chosen over soil-type presets, which would need a sourced table of typical values, and over notebook-style sliders.) Governs R3, R4, R5.
- **Inputs and outputs both follow the metric/imperial toggle.** The calculation itself runs in imperial. (session-settled: user-directed — chosen over imperial-only inputs and over an imperial-only section: consistency with the rest of the report.) Governs R14.
- **Background on the Guidance page, with a short note in the section.** (session-settled: user-directed — chosen over a collapsible block in the section and over showing everything in the section.) Governs R16, R17.
- **The temperature n-factor scales the departure from 32 °F.** The notebook computes n × MAAT on the °F scale, which gives different answers in different units and isn't physically meaningful. (session-settled: user-directed — chosen over porting the notebook as-is and over dropping the temperature n-factor: n-factors scale departures from freezing, as they do for freezing indices.) Governs R7.
- **The section has its own Period control.** It's far down the page from the design index section, so each section stands alone. (session-settled: user-directed — chosen over sharing the design index section's settings and over fixing N at 3. Its Years averaged control was removed on 2026-12-16 with the change to mean plus 1.5 standard deviations.) Governs R2.
- **λ is solved numerically from the exact solution (changed 2026-12-16, user-directed).** First built with the closed form from Aldrich (1953) eq. 2-33, as in the notebook. That form is within about 2% at Fairbanks but overstates depth by 5–25% as α grows. The exact solution for equal frozen and unfrozen properties (λ = ξ√(2/μ), ξ the root of e^(−ξ²)/erf ξ − α·e^(−ξ²)/erfc ξ = √π·ξ/μ) reproduces the TM 5-852-6 figure 3-1 chart readings (0.89 and 0.508), so it replaces the closed form. Bisection on λ in (0, 1], with erf and erfcx written in frostDepth.js. Governs R8.
- **One freezing season length is used for the baseline and for every projection.** This keeps the inputs simple. Warming shortens the season, so projected v_s is approximate, and the Guidance page states this limitation. Governs R3, R17.
- **No rounding of intermediate values.** The notebook rounds L, c, α, μ and λ at each step. This section keeps full precision and rounds only for display, so results can differ slightly from the notebook even before the other deviations. Governs R8.

### Requirements

**Placement and controls**

- R1. The report gets a "Modified Berggren frost depth" section as its last section, after Hydrology and before the "About these data" block, with a matching entry in the report's contents list.
- R2. The section has its own Period control (the same 30-year presets plus custom, with the same minimum length), with the same default as the design index section and independent of it.

**Inputs**

- R3. The user enters six values in numeric fields, each starting at the notebook's default and limited to its range:

  | Input | Default | Range |
  |---|---|---|
  | Soil dry unit weight | 100 lb/ft³ | 45–135 lb/ft³ (was 20; changed 2026-12-16 to match the water content limit: mineral soil at 45 lb/ft³ is saturated at about 100 %) |
  | Gravimetric water content | 15 % | 1–100 % (was 50 %; raised 2026-12-16 to cover loose, wet silts and organic silts) |
  | Average thermal conductivity, frozen and thawed | 0.78 BTU/hr·ft·°F | 0.1–2.0 BTU/hr·ft·°F |
  | Freezing season length | 200 days | 1–365 days |
  | n-factor, air to surface freezing index (n_FI) | 0.75 | 0.10–1.50 |
  | n-factor, air to surface temperature (n_T) | 1.0 (was the notebook's 0.85; changed 2026-12-16 at the user's direction, since 0.85 has no cited source and 1.0 uses the air temperature as it is) | 0.10–1.50 |

- R4. Each field has a short help note. An empty or out-of-range value shows a message at that field, and the results hold rather than computing from it.
- R5. Results update as soon as an input or control changes. There is no compute button.

**Calculation**

- R6. For each model and scenario, the surface freezing index is n_FI × the model's design freezing index for the chosen period, using the design index section's definition: the mean plus 1.5 standard deviations of the period's annual values.
- R7. For each model, MAAT is the model's mean annual air temperature over the whole chosen period, and v_o = n_T × |MAAT − 32 °F|.
- R8. Each depth follows the UFC 3-130-06 ModBerg steps with soil values in imperial units: L = 144·γd·w, c = γd·(0.17 + 0.75·w), v_s = nFI / d, α = v_o / v_s, μ = v_s·c / L, λ = ξ·√(2/μ) with ξ solved numerically (see the λ decision), and depth X = λ·√(48·k·nFI / L) in feet.
- R9. Each scenario's projected depth is the median of the model depths. The historical baseline depth uses the 1980–2009 baseline freezing index and baseline MAAT with the same inputs.
- R10. When a surface freezing index is zero, the section says there is no seasonal frost for that model or baseline instead of giving a depth.

**Results display**

- R11. A summary sentence gives the baseline depth, each scenario's median projected depth and its change from baseline. It follows the design index section's wording and its near-zero rule for percent change.
- R12. A per-model range chart shows each scenario's model depths, with the baseline depth as a reference.
- R13. A "Show the numbers" table lists, for each model and scenario, the depth together with the design freezing index and MAAT it was computed from.
- R14. Every input and output follows the report's metric/imperial toggle: depth in ft or m, dry unit weight in lb/ft³ or kg/m³, conductivity in BTU/hr·ft·°F or W/m·K, freezing index in °F·days or °C·days, MAAT in °F or °C. Switching units converts the values already entered rather than resetting them.
- R15. Loading, load failure (with a retry) and dropping the section from the contents list when its data fails all behave as they do in the design index section, and so do models with missing years.

**Background**

- R16. The section opens with a short note. It names the method, says it gives frost depth only for a single homogeneous soil layer, (the temperate-climate warning was dropped on 2026-12-16 with the switch to the exact λ), and links to the Guidance page.
- R17. The Guidance page gets a Modified Berggren section adapted from the notebook, covering the background, the assumptions, the λ equation and its limits, the PCASE caveat, how this tool departs from the notebook (design freezing index, n_T on the departure from 32 °F, a fixed season length, no intermediate rounding), and the notebook's seven references.

### Acceptance Examples

- AE1. Worked depth. **Covers R6, R7, R8.** **Given** the default inputs with n_T 0.85, the UFC worked example's value (100 lb/ft³, 15 %, 0.78, 200 days, n_FI 0.75, n_T 0.85), a model design freezing index of 4000 °F·days and a MAAT of 25 °F, **then** nFI = 3000, L = 2160, c = 28.25, v_s = 15, v_o = 5.95, α ≈ 0.397, μ ≈ 0.196, λ ≈ 0.886, and depth ≈ 6.39 ft (1.95 m). (With the earlier closed-form λ these were 0.922 and 6.65 ft.)
- AE2. Units don't change the result. **Covers R7, R14.** **Given** the AE1 case entered in metric (1602 kg/m³, 1.35 W/m·K, design freezing index 2222 °C·days, MAAT −3.9 °C), **then** the depth is 2.03 m, the same as AE1 apart from rounding of the converted inputs.
- AE3. No freezing. **Covers R10.** **Given** a model whose design freezing index is 0 for the period, **then** that model's row reads "no seasonal frost", and the median is taken over the remaining models.
- AE4. Invalid input. **Covers R4.** **When** the water content field is cleared or set to 60 %, **then** that field shows a message and the previously shown results are held, not recomputed.
- AE5. Unit switch keeps entries. **Covers R14.** **Given** the user entered 120 lb/ft³, **when** they switch to metric, **then** the field shows about 1922 kg/m³, and switching back shows 120 lb/ft³.

### Scope Boundaries

- Thaw depth, multi-layer or layered soils, and PCASE's numerical ModBerg solution.
- Soil-type presets or a typical-values table.
- A separate freezing season length for each period or scenario.
- A CSV download of the frost depths.
- Showing the intermediate values (L, c, v_s, α, μ, λ) in the section.
- Sharing controls or settings with the design index section.
- Keeping the user's inputs between visits, or putting them in the URL. They reset to the defaults each time a report loads (KTD7).
- A new dataset entry or `/data/` page. The section reuses the degree-day dataset (KTD9).
- Considered and not built: showing each model's own 1980–2009 depth offset from the Daymet baseline, which the design index section computes but doesn't display either. Revisit if the design index section starts showing its offset.

### Dependencies / Assumptions

- Each model's annual freezing and thawing indices, and the Daymet 1980–2009 baseline for both, come from the degree-day series the design index section already loads (`/degree_days/{freezing,thawing}_index/{lat}/{lng}`, 9 models, 1950–2099, Daymet 1980–2017).
- MAAT comes from those same series (KTD1). The SNAP `/temperature` endpoint isn't used: it serves 5 different models (only MRI-CGCM3 overlaps) and no Daymet baseline.

### Sources / Research

- ARDAC notebook: https://github.com/ua-snap/ardac/blob/main/notebooks/content/frost_depth/Modified%20Berggren%20Frost%20Depth.ipynb (method, defaults, background text, references).
- UFC 3-130-06 (2004): https://www.wbdg.org/FFC/DOD/UFC/INACTIVE/ufc_3_130_06_2004.pdf
- Live API check (2026-12-15, 64.84, −147.72):
  - `/degree_days/freezing_index` and `/degree_days/thawing_index` return the same 9 models (ACCESS1-3, CCSM4, CSIRO-Mk3-6-0, CanESM2, GFDL-ESM2M, MIROC5, MPI-ESM-MR, MRI-CGCM3, inmcm4) with rcp45/rcp85 for 1950–2099, plus `daymet.modeled_baseline` for 1980–2017, as integer °F·days.
  - `/temperature/{lat}/{lon}/{start}/{end}` returns GFDL-CM3, GISS-E2-R, IPSL-CM5A-LR, MRI-CGCM3 and NCAR-CCSM4 (rcp45/60/85, °C), with CRU-TS historical only through 2009.
  - The Daymet-derived 1980–2009 MAAT is 28.74 °F, against 28.54 °F from CRU-TS. Year-by-year values track each other: for example 1981 is 32.1 against 31.5, and 1982 is 26.1 against 25.9.
- The design index section to mirror: `app/components/reports/DesignIndex.vue`, `app/composables/useDesignIndex.js`, `app/utils/designIndex.js`.
- Report section order, contents list and failure handling: `app/components/Report.vue` (`sections`, `onDesignIndexFailed`, `NuxtErrorBoundary` per section). Section shell and data panel: `app/components/report/ReportSection.vue`, `app/components/report/DataPanel.vue`, `app/data/datasets.js` (the `degree-days` entry).
- Chart: `app/components/charts/EnsembleRangePlot.vue`, whose tick digits adapt to the domain, so decimal depths need no chart change. Number formatting: `formatNumber` and `formatSigned` in `app/utils/chart.js`. Unit labels: `app/composables/useUnitLabels.js`.
- Guidance page: `app/pages/guidance.vue` (h2 sections, ending with "References").
- Existing tests to extend: `tests/unit/design-index.test.mjs` (`node:test`, `npm run test:unit`), `tests/test-suite.spec.js` (`test.describe('Design freezing and thawing index')`, mocked `**/degree_days/**` routes), and `tests/fixtures/degree-days.js`.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **MAAT is derived from the degree-day series: MAAT_y = 32 °F + (TI_y − FI_y) / days in year y.** When both indices are daily sums against 32 °F, their difference is the sum of (T − 32) over the year. This gives each of the 9 models, and the Daymet baseline, a temperature consistent with its own freezing index, with no new request. Leap years use 366 days. The period MAAT is the mean of the yearly values, computed for each model and scenario from that scenario's own series (R13 shows MAAT per model and scenario). The live check above shows Daymet-derived and CRU-TS baselines within 0.2 °F. The integer rounding of the API's degree days contributes under 0.01 °F. The rejected alternative was the `/temperature` endpoint: it has a different set of models, so it can't pair a temperature with each model's own freezing index (R7, R9), and it has no Daymet baseline. Governs R7, R9.
- KTD2. **Both sections share one load of the degree-day series.** `useDesignIndex` caches the in-flight request per place, not only the finished result, so the design index and frost depth sections trigger one freezing and one thawing request between them. A failed load is evicted from the cache so "Try again" refetches. Each component instance keeps its own stale-response guard and its own `onScopeDispose`. The rejected alternative was letting each section fetch on its own, which would double the two largest degree-day requests on every report load. Governs R15.
- KTD3. **The calculation lives in a framework-free module, `app/utils/frostDepth.js`, next to `designIndex.js`.** It takes the two series, the period and imperial inputs, and returns per-model and baseline results, ensemble stats and the change from baseline. It reuses `modelNames`, `modelDesignIndices`, `historicalDesignIndex`, `median`, `ensembleStats`, `PERIOD_PRESETS` and the baseline years from `designIndex.js`. It also uses `designIndex.js`'s private `periodValues` helper, which gets exported for this. A model is excluded with reason `incomplete` when either series lacks a year in the period. Keeping it pure follows the design index pattern, so `node --test` covers it directly. Governs R6–R10, R13.
- KTD4. **Inputs are stored in imperial units, and the metric/imperial toggle only changes how they are shown and entered.**
  - **Conversion constants:** 1 lb/ft³ = 16.0185 kg/m³, 1 BTU/hr·ft·°F = 1.730735 W/m·K, 1 ft = 0.3048 m, and °F·days × 5/9 = °C·days.
  - **Field precision:** whole numbers for unit weight and days, one decimal for water content, two decimals for conductivity and the n-factors.
  - **Toggle and rounding:** a field re-renders from the stored value when the units change. The stored value is replaced only when the user edits the field, which is what gives AE5 its exact round trip.
  - **Range checks:** a value is checked against the R3 range converted to the current units and rounded outward to the field's precision, so the limits shown are always accepted.
  - The conversion and range helpers live in `frostDepth.js` so they are unit-tested. Governs R3, R4, R14.
- KTD5. **"No seasonal frost" means a surface freezing index ≤ 0.** That is the case where v_s = 0 and α can't be computed. Any positive index gives a finite, small depth. Models with no seasonal frost are left out of the median (AE3). When the baseline has no seasonal frost, the summary says so instead of giving a baseline depth, and there is no change from baseline to report. Governs R10, R11.
- KTD6. **Depth display: 0.1 ft or 0.01 m, with absolute change in the same unit.** The percent change is left out when the baseline depth is under 1 ft (0.3048 m) or isn't available, which is the depth equivalent of the design index section's `NEAR_ZERO_HISTORICAL` rule. Governs R11, R13.
- KTD7. **Inputs are local to the section.** They are component state: not in the store, not persisted, and not in the URL. The results come from the last snapshot in which every field was valid, so an invalid field holds the results (AE4) without any special-casing elsewhere. Governs R4, R5.
- KTD8. **The chart axis stays still across periods and scenarios but follows the inputs.** Like `stableDomain`, the domain covers every model depth for both scenarios and every preset period, plus the baseline, and widens for a custom period, all at the current inputs. Changing a soil value is expected to rescale the axis. Governs R12.
- KTD9. **Section identity and wiring.** The section id is `frost-depth`, its contents label is "Modified Berggren frost depth", and it's present whenever the design index section is (both series in `/eds/all`). It reports its own data failure through a `failed` event handled the way `onDesignIndexFailed` is. The data panel reuses `<DataPanel dataset="degree-days">` with the freezing and thawing index downloads. Governs R1, R15.
- KTD10. **The Guidance content is a new h2, "Modified Berggren frost depth", with the anchor `modified-berggren-frost-depth`, placed just before "References".** The method's seven references go in that section under its own heading, separate from the page's general references. The report section's note links to `/guidance#modified-berggren-frost-depth`. Governs R16, R17.

### High-Level Technical Design

Data flow for one set of inputs. Every step is a plain function of its inputs, so the section's computed state is a single derivation from (series, period, valid inputs).

```mermaid
flowchart TB
  A["/degree_days/freezing_index<br/>/degree_days/thawing_index<br/>(one shared load, KTD2)"] --> B["Per model and scenario:<br/>design FI for period (R6)<br/>MAAT = mean of 32 + (TI − FI) / days (KTD1, R7)"]
  A --> C["Daymet 1980–2009:<br/>design FI and MAAT"]
  I["Valid input snapshot<br/>(imperial, KTD4, KTD7)"] --> D
  B --> D["ModBerg per model (R8)<br/>nFI ≤ 0 means no seasonal frost (KTD5)"]
  C --> E["ModBerg baseline (R9)"]
  I --> E
  D --> F["Median per scenario, ensemble stats,<br/>change from baseline (R9, KTD6)"]
  E --> F
  F --> G["Summary sentence, range chart, numbers table<br/>(converted for display, R11–R14)"]
```

Directional sketch of the per-model step, not an implementation spec:

```text
for each model:
  fi    = designFreezingIndex(model, scenario, period)       # mean + 1.5 sd; null if incomplete
  maat  = mean over years in period of 32 + (ti[y] - fi[y]) / daysIn(y)
  nFI   = n_FI * fi
  if nFI <= 0: result = no-seasonal-frost
  else:
    L = 144 * γd * w;   c = γd * (0.17 + 0.75 * w)
    vs = nFI / d;       vo = n_T * |maat - 32|
    α = vo / vs;        μ = vs * c / L
    λ = berggrenLambda(α, μ)   // exact solution, solved numerically
    depthFt = λ * sqrt(48 * k * nFI / L)
```

### Assumptions

- The degree-day API keeps returning both freezing and thawing series with the same model names. A model present in one and missing from the other is treated as `incomplete` and listed in the exclusion note (R15).
- The section renders on the client after `/eds/all`, as the design index section does, so static generation (`npm run generate`) needs no change.

---

## Implementation Units

### U1. Frost depth calculation module

**Goal:** A pure, tested module that turns the degree-day series, a period and imperial inputs into everything the section shows.

**Requirements:** R3, R4, R6, R7, R8, R9, R10, R11, R13, R14; KTD1, KTD3, KTD4, KTD5, KTD6, KTD8. Covers AE1, AE2, AE3, AE5.

**Dependencies:** None.

**Files:**
- Create `app/utils/frostDepth.js`.
- Modify `app/utils/designIndex.js` to export `periodValues`.
- Create `tests/unit/frost-depth.test.mjs`.

**Approach:**
1. Put the input definitions in one table: key, label, unit kind, default, imperial range and field precision. Base the table on R3, and have the component and the tests read from it.
2. Add conversion helpers for each unit kind, to and from display units, and a range check in display units (KTD4).
3. Write a `modBergDepth`-style function for a single depth: given surface FI, MAAT and inputs, it returns feet or a no-seasonal-frost marker (R8, KTD5).
4. Write a period MAAT helper per KTD1, which returns null with reason `incomplete` when either series lacks a year.
5. Write a result builder, the counterpart to `designIndexResult`. It returns `{ models, ensemble, projected, projectedReason, historical, change }` with each model's design FI, MAAT and depth. Its change rule is KTD6.
6. Add a stable-domain helper per KTD8.

**Patterns to follow:** `app/utils/designIndex.js` (header comment on units and precision, `designIndexResult`, `stableDomain`, `reasonText`). `tests/unit/design-index.test.mjs` for the style of hand-built series.

**Test scenarios:**
- Covers AE1. Defaults, design FI 4000 and MAAT 25 °F give nFI 3000, L 2160, c 28.25, v_s 15, v_o 5.95 and a depth of 6.65 ft to two decimals.
- Covers AE2. AE1's inputs entered in metric display units (1602 kg/m³, 1.35 W/m·K), converted back to imperial and run, give 2.03 m to two decimals.
- n_T applies to the departure: MAAT 25 °F with n_T 0.85 gives v_o 5.95. MAAT 39 °F gives the same v_o, because the absolute departure is the same.
- MAAT from degree days: a year with TI 3381 and FI 4900 gives 32 + (−1519 / 366) for 1980 (a leap year) and divides by 365 in a common year.
- The period MAAT is the mean of the yearly MAATs over exactly start…end, and years outside the period don't count.
- Each model's depth uses that model's own design FI and MAAT. Planting an extreme in one model changes only that model's depth.
- The projected depth is the median of the model depths, and an even count averages the two middle values.
- The baseline uses Daymet 1980–2009 only. Values planted in 2010–2017 don't change it.
- Covers AE3. A model whose design FI is 0 is marked no seasonal frost and is left out of the median, while the remaining models still give a median.
- When every model has no seasonal frost, there is no projected depth (with a reason), never zero.
- A model missing one thawing-index year in the period is excluded with reason `incomplete`, and so is one missing a freezing-index year.
- The change from baseline is absolute in feet. The percent is left out when the baseline is under 1 ft or unavailable.
- Covers AE5. 120 lb/ft³ shows as 1922 kg/m³, and the stored 120 is unchanged by the round trip.
- Range check: 2163 kg/m³ (the displayed maximum, 135 lb/ft³ = 2162.4975 kg/m³ rounded outward) is accepted, 2200 kg/m³ is rejected, and so are an empty value and 60 %.
- Results don't depend on object key order, and switching scenario back and forth gives identical results.
- The stable domain covers both scenarios and all presets for the current inputs, widens for a custom period, and changes when an input changes.

**Verification:** `npm run test:unit` passes, including the existing design index tests (which `periodValues` being exported must not change).

### U2. Share the degree-day load between sections

**Goal:** Two sections using `useDesignIndex` for the same place make one freezing and one thawing request between them, and retry still works.

**Requirements:** R15; KTD2.

**Dependencies:** None.

**Files:**
- Modify `app/composables/useDesignIndex.js`.
- Modify `tests/test-suite.spec.js`.

**Approach:**
1. Cache the promise for a place as well as the settled series, keyed as today (`lat,lng`) and bounded by the existing `CACHE_SIZE`.
2. When a load rejects, remove its entry so the next `load()` refetches.
3. Keep `latestRequest` and `onScopeDispose` per composable instance, so one section going away doesn't cancel the other's update.
4. Update the file's header comment, since the module now loads data for both sections.

**Patterns to follow:** The existing cache and `isStale` guard in `app/composables/useDesignIndex.js`.

**Test scenarios:**
- With both sections on the report, the mocked `**/degree_days/**` route sees exactly one freezing-index and one thawing-index request for the place.
- When the degree-day route fails, both sections show their error state. After the route is switched to succeed, "Try again" in either section loads the data, and each section's contents entry comes back once its data loads.
- Moving to a second place makes one new pair of requests, and going back to the first place makes none, because the cache hits.

**Verification:** The existing design index Playwright tests pass unchanged, and the new request-count test passes.

### U4. Guidance page method write-up

**Goal:** The Guidance page explains the Modified Berggren method, its limits and this tool's deviations from the notebook, at a stable anchor.

**Requirements:** R17; KTD10.

**Dependencies:** None.

**Files:**
- Modify `app/pages/guidance.vue`.
- Modify `tests/test-suite.spec.js`.

**Approach:**
1. Add an h2 "Modified Berggren frost depth" with `id="modified-berggren-frost-depth"` before "References".
2. Adapt the notebook's background, including the Bianchini and Gonzalez (2012) quote, and its assumptions list: single homogeneous layer, one-dimensional heat flow, step-change surface temperature, and thaw depth not computed.
3. Add the λ equation and how it is solved (originally Aldrich 1953 eq. 2-33 with a temperate-climate note; since 2026-12-16 the exact solution, solved numerically), and the PCASE caveat.
4. Add a short "How this tool differs from the ARDAC notebook" list covering the four deviations in R17 and where MAAT comes from (KTD1).
5. Add an h3 "References" with the seven notebook references, keeping the page's existing citation style (italic titles, DOI links).
6. Write the prose in the site's plain voice, without a conventional-commit or notebook tone.

**Patterns to follow:** The existing sections and references in `app/pages/guidance.vue`.

**Test scenarios:**
- `/guidance#modified-berggren-frost-depth` scrolls to a visible h2 reading "Modified Berggren frost depth".
- The section lists the seven references, and the UFC 3-130-06 link points to the wbdg.org PDF.

**Verification:** The page renders with the new section, the anchor works, and the axe and overflow checks the site already uses raise no new issues.

### U3. Frost depth report section and report wiring

**Goal:** The section appears last in the report with its inputs, controls, summary, chart and numbers table, follows the unit toggle, and handles loading and failure the way the design index section does.

**Requirements:** R1, R2, R3, R4, R5, R11, R12, R13, R14, R15, R16; KTD4, KTD5, KTD6, KTD7, KTD8, KTD9. Covers AE4, AE5.

**Dependencies:** U1, U2. U4 for the link target. The link's href is tested here and the anchor in U4.

**Files:**
- Create `app/components/reports/FrostDepth.vue`. Pull the field into `app/components/report/FrostDepthField.vue` if the template gets crowded.
- Modify `app/components/Report.vue`.
- Create `tests/fixtures/frost-depth.js`.
- Modify `tests/test-suite.spec.js`.

**Approach:**
1. **Section shell:** `<ReportSection id="frost-depth" title="Modified Berggren frost depth">`, then the R16 note with a link per KTD10, then the inputs, the Period control (copied from `DesignIndex.vue`'s control block and its custom-period rules), the summary sentence, `EnsembleRangePlot`, the exclusion note, "Show the numbers", and `<DataPanel dataset="degree-days">` (KTD9).
2. **Inputs:**
   - One labeled `<input type="number">` per row of U1's input table, each with its help note and a unit suffix taken from `useUnitLabels` plus the new unit kinds.
   - A field-level message with `aria-describedby`, and `aria-invalid` when the value fails the range check (R4). Results recompute on every input event that leaves all fields valid (R5), but a field's message appears only when the field loses focus. Typing "100" therefore doesn't flash a range error at "1" and "10" against the 20 lb/ft³ minimum.
   - Inputs go in a `no-print` block. Below the summary sentence, add a line that shows on screen and in print, listing the six values the results were computed from in the current units (for example, "Computed for 100 lb/ft³ dry unit weight, 15 % water content, 0.78 BTU/hr·ft·°F, 200-day freezing season, n_FI 0.75, n_T 0.85"). The chart title isn't printed (it's only the chart's accessible name and download title) and the numbers table is hidden in print, so this line is how a printed report records the inputs. Keep the inputs in the chart title too, for downloads.
3. **State:** stored imperial inputs, a last-valid snapshot (KTD7), and computed results from U1. Display conversion goes through the `convert` and `display` helpers in the `DesignIndex.vue` style, with depth precision per KTD6.
4. **Loading and failure:** reuse the design index loading and error markup, wording it as "frost depth". The exclusion note under the chart names models with missing years (R15) and also, for each scenario, the models with no seasonal frost that were left out of the median (AE3). That way a median from fewer models is never shown without saying so.
5. **Report wiring (`Report.vue`):**
   - Add the section after Hydrology in its own `NuxtErrorBoundary`.
   - Add a `sections` entry `{ id: 'frost-depth', label: 'Modified Berggren frost depth', present: isDesignIndexPresent }`.
   - Add an `onFrostDepthFailed` handler, the counterpart to `onDesignIndexFailed`.
6. **Fixture:** hand-built freezing and thawing series that give easily checked MAATs and design FIs. For example, set each model's TI − FI per year so its MAAT is a round number, then check depths with U1's function.

**Patterns to follow:** `app/components/reports/DesignIndex.vue` (controls, `views` computation, summary markup, table, exclusion text, `failed` emit) and `app/components/Report.vue` (boundary, `sections`, failure handlers). Use the `test.describe('Design freezing and thawing index')` block in `tests/test-suite.spec.js` for the shape of locators and routes.

**Test scenarios:**
- The section is last: its contents entry follows Hydrology, and the section sits before "About these data".
- Defaults show: Period 2030–2059 and the six fields with R3's defaults and imperial units.
- The summary sentence gives the baseline depth and each scenario's median depth and change, matching depths computed by hand from the fixture.
- Changing water content from 15 to 20 updates the median depth with no button press.
- Covers AE4. Clearing water content and moving focus away shows a field message and leaves the summary and table showing the previous values. Entering 60 does the same. Fixing the value recomputes.
- Typing "100" into a cleared unit-weight field shows no range message while typing and updates the results once the value is valid.
- After water content changes to 20, the line listing the inputs used reads 20 %, and it stays visible under print emulation (`page.emulateMedia({ media: 'print' })`).
- Covers AE5. With 120 lb/ft³ entered, switching to metric shows 1922 kg/m³ and depths in m. Switching back shows 120 lb/ft³ and the same depths in ft.
- The numbers table shows one row per model per scenario, with depth, design FI and MAAT in the current units.
- A fixture model with a missing year in the period is named in the exclusion note and left out of the chart.
- A fixture model with zero freezing index reads "No seasonal frost" in the table, is left out of the median, and is named in the exclusion note for that scenario.
- When the degree-day route fails, the section shows its error and retry and leaves the contents list. The rest of the report is unaffected.
- The note links to `/guidance#modified-berggren-frost-depth`.
- Changing this section's Period leaves the design index section's Period unchanged, and the reverse holds too (R2).

**Verification:** The new Playwright block passes, existing report tests still pass, and the section looks right by hand in both unit systems and in print preview.

---

## Verification Contract

| Check | Command or method | Proves |
|---|---|---|
| Calculation and conversions | `npm run test:unit` | U1, plus no regression in `tests/unit/design-index.test.mjs` |
| Report and Guidance behavior | `npm test` (Playwright starts `npm run dev` itself), or `npx playwright test -g "frost depth\|Design freezing\|Guidance"` for the affected blocks | U2, U3, U4 |
| Formatting | `npx prettier --check app tests` | Matches `.prettierrc` |
| Static build | `npm run generate` | The new section and the Guidance changes build into the static site |
| Visual and accessibility pass | The `anti-slop-ui` skill's scripted audits (axe, overflow, type scale) on `/report/...` and `/guidance` | No new issues from the section or the write-up |

The README notes that live-API Playwright tests time out about 25 % of the time. The new tests mock `**/degree_days/**` and `/eds/all` the way the design index tests do, so they shouldn't depend on the live API. If one does fail, rerun just that test before treating it as a real failure.

---

## Definition of Done

- R1–R17 hold in the running app, and AE1–AE5 are each covered by a passing test.
- `npm run test:unit`, the affected Playwright blocks, `npx prettier --check app tests` and `npm run generate` all pass.
- The report makes one freezing-index and one thawing-index request per place, with both sections shown (U2).
- The section has been checked by hand at one Alaska location in both unit systems, and the baseline MAAT shown matches CRU-TS to within about 1 °F (the KTD1 stop condition).
- No debugging code, abandoned approaches or unused exports are left in the diff.
