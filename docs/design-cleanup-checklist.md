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

## Modified Berggren frost depth

Branch `feat/modified-berggren-frost-depth`. Checked on Fairbanks
(`/report/64.8378/-147.7164`) and `/guidance#modified-berggren-frost-depth`
at 320, 375, 768, 1024 and 1440px.

### Audit (2026-12-15)

Scope: the frost depth report section, its styles in `Report.vue`, the
Guidance write-up and `hash-scroll.client.js`, at commit 7d0862d.

Measured: `audit-css.js` 0 on the five files; `audit-text.js --sizes --svg`
0 on both pages at every width; axe 0 violations on both pages at every
width. axe left two items to check by hand in the section: contrast on the
data panel's hidden arrows (shared by every section) and
`th-has-data-cells` on the table's scenario rows, which are built like the
design index table's.

Findings:

- [x] The table caption is centered (`text-align: -webkit-center`); the
      design index table's is left-aligned. Its left-align rule only
      reaches tables inside `.chart-table`, and this table no longer is
      one. Medium (one left edge). Fixed in pass 1.
- [x] The summary sentence uses unit symbols ("8.0 ft", "−0.2 ft"); the
      context file spells out units in sentences ("8.0 feet"). Medium.
      Fixed in pass 1.
- [x] The invalid-value message is red (`#cc0029`, 5.8:1) with a pink
      field border (`#ff6685`, 2.8:1); the context file keeps red out of
      the interface because red-orange means warmer in the data. The
      message text carries the state, so the border's contrast isn't a
      WCAG failure. Kept as is: the user chose red for validation, now
      recorded as an exception in the context file. (2026-12-16)
- [x] "Computed for … 15.0% water content" shows a decimal the field
      doesn't ("15"). Low. Fixed in pass 1.
- [x] The note at the top names PCASE without saying what it is; the
      Guidance write-up spells it out. Low. Fixed in pass 1.
- Checked and fine: tabular figures in the table and summary; a 3px focus
  ring on every input; tab order inputs, Period, Years averaged, then the
  data panel; no sideways scroll at 320px; the table fits at 375px.

### Pass 1: layout and copy (2026-12-15)

- [x] The table caption is left-aligned, like the design index table's:
      the rule now sits on the shared `.design-index-results,
      .frost-depth-results` block. The selector left over from the
      per-model table (`.model-rows`) is gone.
- [x] Sentences spell the depth unit out: the summary ("8.0 feet",
      "−0.2 feet", "meters" in metric) and the near-zero note. The table
      caption and cells keep "ft" and "m".
- [x] The "Computed for" line shows each value as its field does, without
      trailing zeros: "15% water content", not "15.0%".
- [x] PCASE is out of the report: the note now says only that the method
      gives frost depth for one layer of uniform soil and can overstate
      depths in temperate climates. The comparison with PCASE stays in the
      Guidance write-up, behind the note's "Read more" link. (User's call.)

After: `audit-css.js` 0; `audit-text.js` and axe 0 on the report page at
every width; caption `text-align: left`.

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
