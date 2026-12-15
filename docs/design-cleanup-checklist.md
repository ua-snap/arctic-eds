# Design cleanup log

Passes from the `anti-slop-ui` skill, checked against
`docs/anti-slop-context.md`. One section per pass; deferred work is under
Open items.

## Design freezing & thawing index

Branch `feat/design-index-redesign`. Checked on Fairbanks
(`/report/64.8378/-147.7164`) and Utqiagvik (`/report/71.2906/-156.7886`)
at 320, 375, 768 and 1440px, every disclosure open.

### Pass 1: type, color and accessibility (2026-12-10)

Baseline: the section was laid out for 12px chart text and used Sass
colors the base branch had removed.

- [x] Text in ink: the removed `$muted` and `$accent` are gone. (99c4970)
- [x] Sizes and weights from Bulma classes only; no `font-size`,
      `font-weight` or `line-height` of our own, no extra line-length cap,
      no `.is-small`. (99c4970)
- [x] Range plot laid out for 20px chart text: measured labels, ink text,
      rows spaced by `TEXT_LINE`, the scale inset by half a tick label so
      the end labels aren't clipped, every other tick label when they
      crowd. (99c4970)
- [x] Reference labels spaced by the page's line height, 30px; at 28px
      their boxes overlapped in Firefox. (9467ad4)
- [x] "Show the numbers" tables reachable by keyboard when they scroll
      sideways (`v-scroll-region`; axe `scrollable-region-focusable`).
      (29886d5)
- [x] White strokes use `palette.paper`; no hex colors in the
      components. (29886d5)
- [x] Summaries set as plain body text, one sentence each, like the other
      report sections; value and unit kept on one line. (f63478c, 340bfc9,
      301105c)

Decided with the user (2026-12-10): no lede for this section for now, and
"°F·days" stays abbreviated in sentences, as in Degree Days, although the
context file spells units out.

After: `audit-css.js` 0; section text sizes, overflow and axe 0 at every
width.

### Pass 2: charts (2026-12-11)

Baseline: `audit-css.js` 0; section text sizes, overflow and axe 0;
`audit-text.js --svg` OK. Findings were judgment calls.

- [x] Range of projections meets 3:1 (WCAG 1.4.11): the 22% band was
      about 1.3:1 against white. It is now a 3px line in the accent color,
      5.6:1 blue and 4.8:1 orange; a band dark enough for 3:1 would have
      hidden the dots. The legend matches. (99dd48f)
- [x] Every dot visible: overlapping dots stack into as many lanes as they
      need and the row grows to fit. At 375px, 4–5 dots used to merge in
      Fairbanks' freezing rows. The median line is drawn under the dots.
      (13d3326)
- [x] One rule for the range labels: each number sits at its own end,
      beside the bar when both fit, otherwise both under it. The combined
      "low–high" form is gone. (13d3326)

After: `audit-css.js` 0; section text sizes, overflow and axe 0 at every
width; the section's browser tests pass.

### Pass 3: numbers table (2026-12-11)

Scope: the "Show the numbers" table only. Baseline: `audit-css.js` 0 on
`DesignIndex.vue` and `Report.vue`; every cell and caption 20px,
`tabular-nums`; section axe and page overflow 0 at every width.

- [x] Number columns and their headings right-aligned, so places line up
      down each column, as the context file's "numbers in aligned digits"
      asks. This table only; the other report tables stay left-aligned.
- [x] The table fits its content instead of the full width: no
      `is-fullwidth`, and "Historical baseline" breaks before its years,
      which had set the label column at 312px. At 1440px the table is
      545px instead of 671px, and the caption wraps to it.
- [x] Decided with the user: a change under 1% stays "0%"; "Historical
      baseline" keeps its name and wraps.

After: `audit-css.js` 0; section text sizes, overflow and axe 0 at every
width; the section's browser tests pass.

### Pass 4: final audit of the whole module (2026-12-11)

Scope: the whole section, every disclosure open, at commit 5f20de6.
Measured: `audit-css.js` 0 on `DesignIndex.vue` and
`EnsembleRangePlot.vue`; section text sizes, page overflow and axe 0 at
320, 375, 768 and 1440px on both places. Nothing new to fix; judgment calls:

- Kept: the thawing plot's axis runs to 7,000 °F·days, so about a third
  of it is empty for 2030–2059 at Fairbanks. The domain is shared across
  periods so the plot holds still when the period changes.
- Kept: the historical baseline line stops behind the row labels, which
  sit on paper, so it never runs through the text.
- Decided with the user: there are always 9 models, so the fixed
  "Nine climate projections" and "9 GCMs" stay.

### Pass 5: numbers table on phones (2026-12-11)

Baseline: on phones the table was 373px wide and scrolled inside its
region (by 85px at 320px, 30px at 375px), so Change (%) was cut off. Each
column was already as narrow as its longest word; the 80px of cell padding
was the slack.

- [x] The outer cells have no outside padding, so the row labels line up
      with the caption and the text above at every width.
- [x] Up to 768px, the cell padding on each side is 0.25em (5px) instead
      of 0.5em. The table fits from 360px up, in Chromium and Firefox; at
      320px it still scrolls, by 35px.
- [x] Tried and reverted: keeping "(1980–2009)" on one line. It widened
      the label column so the table scrolled again at 360 and 375px, so
      the years may still break after the en dash on phones.

After: `audit-css.js` 0; section text sizes, page overflow and axe 0 at
every width; the full browser suite passes (62).

## NG-IDF curves

Branch `ngidf`. The report section (`app/components/reports/NgIdf.vue`),
the `ng-idf` entry in `app/data/datasets.js`, its dataset page
(`/data/ng-idf`) and the 100-year value labels in `ReturnPeriodChart.vue`.
Checked on Dutch Harbor (`/report/community/AK101`, `/data/ng-idf`,
`/data/ng-idf/community/AK101`) and `/data-sources` at 320, 375, 768, 1024
and 1440px against the IGF data API, with "Show the numbers" open.

### Audit (2026-12-15)

Baseline: `audit-css.js` 1 (a hex color in NgIdf.vue); `audit-text.js` 1
(a 12px note on the report at every width); axe 0 on the standard run,
but 3 serious (`scrollable-region-focusable`) with the section's tables
open. The dataset page and Data sources were clean. The section was
written before the house rules from #519 and #524, and missed three
things every other report section has.

### Pass 1: conventions (2026-12-15)

- [x] "Show the numbers" tables reachable by keyboard when they scroll
      sideways (`v-scroll-region`; axe `scrollable-region-focusable`, 3
      tables).
- [x] The note above the tables is body size, not `is-size-7` (12px), and
      reads "depth in inches" instead of "depth in in".
- [x] "Show the numbers" is semibold, like the other sections.
- [x] The historical band color moved from a hex in NgIdf.vue to
      `palette.historicalBand` in `app/utils/chart.js`.
- [x] The design line takes its weight from `has-text-weight-semibold`,
      not a `font-weight` in the component's own CSS; that `<style>`
      block is gone.

After: `audit-css.js` 0; `audit-text.js` 0 at every width; axe with the
tables open leaves only the moderate `landmark-complementary-is-top-level`
on the data panel, shared by every section. The tables get
`role="region"` and `tabindex="0"` only while they scroll, and held arrow
keys scroll them as far as the DOT section's. The Chrome browser suite
passes (38).

### Pass 2: copy (2026-12-15)

- [x] Units spelled out in sentences (`unit.depthWords`): the headline and
      the design line now say "6.0 inches" and "1.2 inches", as the DOT
      section does; "mm" stays in metric. A range gives its unit once:
      "5.3 to 5.9 inches", not "5.3 inches to 5.9 inches".
- [x] "Reaching the ground" is now "reaching the soil" in the headline,
      the chart note and the dataset summary. Snow reaches the ground too;
      the model measures water reaching the soil. Decided with the user
      (2026-12-15).
- [x] The design line is plain body text, not a whole bold paragraph: bold
      marks labels only [C: Boldface Overuse]. Chosen as the default while
      the question was open; to bold it again, add
      `has-text-weight-semibold` back.
- [x] The chart note is two paragraphs: what the curves and shading show,
      then the dashed line and the provisional status. Each sentence is
      shorter.
- [x] "Pseudo-global warming" is explained where it appears: medium and
      high "rerun the same weather with two amounts of added warming". The
      CESM2-LE note says "four runs of the CESM2-LE climate model" in
      place of "members", here, in the table note and in the dataset
      page's limitations.
- [x] Precipitation's note says what it counts: "rain and snow when they
      fall, as conventional IDF curves do".
- [x] Dataset page title is "Next-generation IDF curves for rain plus
      snowmelt", without the colon, and the author line is the paper's
      authors, as on the other dataset pages.
- [x] Dataset page facts in plain words, keeping the technical names for
      people who search them: DHSVM "a hydrology model that tracks snow
      building up and melting"; "Forcing" renamed "Weather"; the fit "to
      the largest event in each water year"; the uncertainty named per
      model.
- [x] A curly apostrophe in "each curve’s", as in the rest of the site.

After: `audit-css.js` 0; `audit-text.js` 0 at every width on all four
pages; axe with the tables open leaves only the shared moderate
`landmark-complementary-is-top-level`. Read against the IGF API on
AK101 and AK1, imperial and metric, WRF and CESM2-LE. The Chrome browser
suite passes (38); one freezing-index test timed out loading the page
once on the dev server and passed on rerun.

### Pass 3: chart (2026-12-15)

Scope: `ReturnPeriodChart.vue`, so the DOT precipitation chart changes
too. Baseline: on phones the last x-axis number (500 here, 1000 on the DOT
chart) was dropped, because the right margin was 16px and half of "1000"
is 22px. At 320px three more texts ran past the chart's right edge: the
DOT 100-year values ("14.6 in"), "100-yr" on the NG-IDF chart, and the
axis title on both, cut at "(log scale".

- [x] The narrow chart's right margin fits half the last period number,
      so the number sits centered on the axis end.
- [x] The first and last period numbers and the 100-year number are always
      shown; the others fill in where they clear every shown number by
      8px. Before, the rule ran left to right only, so 500 would have
      pushed out 1000, and 50 the 100 under the dashed line.
- [x] The 100-year values and "100-yr" go left of the dashed line when
      they would run off the chart on the right. The values move together,
      so they stay in one column.
- [x] The axis title is kept inside the chart, and breaks before "(log
      scale)" if it still doesn't fit. At 320px one line fits once it's
      kept inside, so the break is a fallback.

After: no chart text past the chart's edges, and 2, 100 and the last
period shown, on both charts at 320, 375, 768, 1024 and 1440px.
`audit-css.js` 0; `audit-text.js --svg` 0 at every width; axe no
violations. The Chrome browser suite passes (38); the Utqiaġvik search test
timed out waiting for the place dropdown once and passed on rerun.

## Open items

- [ ] One legend shared by the freezing and thawing plots; the two are
      identical and stack to four lines on phones. Skipped for now
      (2026-12-11).
- [ ] `ChartDownload` buttons are named only "SVG" and "JPEG", so a screen
      reader's button list can't tell the charts apart. Shared by every
      section; may belong on `remove-ai-slop-design`. Skipped for now
      (2026-12-11).
- [ ] A lede for the section, if the user comes back to it. Not now
      (2026-12-11).
- [ ] Where to put the paragraph on the models' offset from Daymet, taken
      out of the methodology. Not now (2026-12-11).
- [ ] The DOT precipitation section's table note has the same "Depth in
      in" wording (`unit.depth` where `unit.depthWords` belongs). Seen in
      the NG-IDF audit; outside its scope (2026-12-15).
- [ ] axe `landmark-complementary-is-top-level` (moderate): each report
      section's data panel is an `<aside>` inside a `<section>`. Shared by
      every section (2026-12-15).
- [ ] NG-IDF dataset page: the "4 km grid" comes from the WRF forcing grid
      and isn't confirmed for the curves themselves (2026-12-15).
