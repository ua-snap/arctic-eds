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

## Open items

- [ ] One legend shared by the freezing and thawing plots; the two are
      identical and stack to four lines on phones. Skipped for now
      (2026-12-11).
- [ ] `ChartDownload` buttons are named only "SVG" and "JPEG", so a screen
      reader's button list can't tell the charts apart. Shared by every
      section; may belong on `remove-ai-slop-design`. Skipped for now
      (2026-12-11).
- [ ] On phones the table is 373px wide and scrolls inside its region (by
      85px at 320px, 30px at 375px), so the Change (%) column is cut off
      until scrolled; right-aligned, its signs and digits are the part cut
      off. Not taken up in pass 3 (2026-12-11).
- [ ] A lede for the section, if the user comes back to it.
