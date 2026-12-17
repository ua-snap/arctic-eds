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

### Audit 2: the whole branch (2026-12-17)

Scope: every UI change on the branch against `origin/main`, at commit
32901d3: the frost depth section with its new step-by-step calculation,
the design index's switch to mean plus 1.5 standard deviations, the
Guidance write-up, and `main.scss`. Every disclosure open, at 320, 375,
768, 1024 and 1440px.

Measured: `audit-css.js` 0 on `FrostDepth.vue`,
`FrostDepthCalculation.vue`, `DesignIndex.vue`, `Report.vue`,
`guidance.vue` and `main.scss`. On `/guidance`, `audit-text.js --sizes
--svg` finds 0 and axe finds 0 violations at every width. On the report,
axe finds 0 violations (2 items to check by hand), there's no page
overflow, and `audit-text.js` finds 10 elements under 20px (item 2).

Findings:

- [x] 1. The step-by-step table doesn't fit the column at 1024px and
      wider: it is 684px in a 672px column, so it scrolls and cuts off the
      last column. Its row labels get 128px and wrap one word per line
      ("Mean / freezing / index, F̄"). The cause is
      `.frost-depth-steps thead th { white-space: nowrap }`, which holds
      the three column headings at full width. At 768px it fits, with
      205px row labels. At 320 and 375px it scrolls by about 310–370px,
      which a four-column table has to, and the region can be reached by
      keyboard. High ([H] a side column that wraps one word per line is
      too narrow). Fixed in pass 2.
- [x] 2. MathML subscripts, superscripts and overbars render at 14px,
      and the 2 in the exponent of e<sup>−ξ²</sup> at 11px: 10 elements,
      all in the calculation. These are the math version of superscripts,
      which are exempt. Decided with the user: exempt, now in the context
      file with an `--ignore` selector for them. (2026-12-17)
- [x] 3. Guidance sets λ = ξ √(2/μ) and the equation for ξ as plain text
      with slashes and `<sup>`. The context file says equations are
      MathML, and the report sets the same equation that way. The slashes
      also leave precedence ambiguous: "e<sup>−ξ²</sup>/erf ξ". Medium.
- [x] 4. `.frost-depth-note { max-width: 65ch }` repeats the global cap on
      `p`. Low ([H] no other caps).
- [x] 5. The validation message reads "Enter a value from 1 to 100 %.",
      with a space before the percent sign. Low.
- [x] 6. The calculation table's caption, "Step by step, 2030–2059",
      doesn't name what the table holds. Low.
- [x] 7. Guidance references aren't in alphabetical order. The last one,
      "Aldrich, H. P. (n.d.) … p. 26", is incomplete. Berggren (1943),
      Aldrich and Paynter (1966) and Aldrich (n.d.) aren't cited in the
      text. `.frost-depth-references` has no styles. Low ([S Gate 3]
      every claim can be checked).
      - [x] Berggren (1943) and Aldrich and Paynter (1966) replaced with
            the user's verified entries: the journal is *Eos, Transactions
            American Geophysical Union*, pages 71–77; Aldrich is "Jr.", and
            the publisher is the U.S. Army Cold Regions Research and
            Engineering Laboratory, Hanover, NH. (2026-12-17)
      - [x] Aldrich (n.d.) is Aldrich (1956), from the user; the list is
            in alphabetical order; and all three are cited in the text.
            (Pass 3)
- [x] 8. On Guidance, "n-factors" breaks at its hyphen at the end of a
      line at 1440px ("n- / factors"). Low.
- [x] 9. The report's opening paragraph names "Modified Berggren" twice
      under a heading that already names it. Its last sentence, "Enter
      soil and site parameters to compute Modified Berggren design frost
      depth projections", could be shorter. Low, copy.
- Checked and fine: the tab order goes link, six inputs, Period, Show
  the calculation, the table region, then the data panel. Each stop has a
  3px focus ring. The validation message is 20px and red, the recorded
  exception. No equation overflows at 320px. The design index's new
  caption, period note and method text name the method. The input
  styling matches `.chart-select select`.

### Pass 2: calculation table layout (2026-12-17)

- [x] The column headings wrap at their spaces, so the table fits the
      column at 768px and wider. Only the baseline's years,
      "(1980–2009)", stay on one line. The row labels went from 128px to
      256px at 1440px, which is two lines each.
- [x] The row labels have a 10rem minimum, so on phones, where the table
      still scrolls, they get two or three words to a line instead of
      one. At 375px the table scrolls by 145px, down from 311px.
- [x] Checked the even-count case, with four data columns ("middle two,
      shallower" and "deeper"). It fits at 1024 and 1440px, with 185–188px
      row labels.

After: `audit-css.js` 0. On the report, `audit-text.js` (with the MathML
scripts ignored) and axe find 0 at 320, 375, 768, 1024 and 1440px. The
step-by-step table is 684 → 672px in a 672px column at 1440px, and
654 → 488px at 375px. The design index and frost depth browser tests pass
(58, Chrome and Firefox).

### Pass 3: copy and type (2026-12-17)

The user allowed edits to the new Guidance section and a shorter opening
for the report section.

- [x] Guidance sets λ and the equation for ξ in MathML. The markup lives
      in one component, `LambdaEquations.vue`, which the report's
      calculation also uses. The math font and equation styles moved from
      `Report.vue` to `main.scss`, so both pages get them, and the
      equation list has no bullets inside `.content`. (Item 3)
- [x] The extra `max-width: 65ch` on `.frost-depth-note` is gone. (Item 4)
- [x] Validation messages put the percent sign right after its number:
      "Enter a value from 1 to 100%." Other units keep their space.
      (Item 5)
- [x] The calculation table's caption is "Frost depth calculation,
      2030–2059". (Item 6)
- [x] References: Aldrich (1956), *Highway Research Board Bulletin*
      (135), 124–149, replaces the incomplete n.d. entry. The list is in
      alphabetical order, and the sources not yet cited are now cited:
      Aldrich (1956) and Berggren (1943) for the equation in the opening
      paragraph, and Aldrich and Paynter (1966) for layered soils in the
      first assumption. (Item 7)
- [x] "n-factors" doesn't break at its hyphen (`is-nowrap`, three places).
      (Item 8)
- [x] The report's opening paragraph ends "Enter the soil and site values
      to compute design frost depths." "Modified Berggren" now appears
      once, in the first sentence. (Item 9)

After: `audit-css.js` 0. `audit-text.js` and axe find 0 on the report and
Guidance at 320, 375, 768, 1024 and 1440px. Guidance's one axe item to
check by hand is contrast on the equation's minus signs, which are ink.
The frost depth, design index and Guidance browser tests pass (58), and
so do the unit tests (56).

### Guidance edits from the user (2026-12-17)

- [x] The "Comparison with PCASE" section is gone. Bianchini and Gonzalez
      (2012) stays in the references, since the opening paragraph quotes
      it.
- [x] The assumption "Only frost depth is computed. Thaw depth isn't." is
      gone.
- [x] The report section's opening paragraph is the user's wording: "The
      Modified Berggren method estimates how deep frost reaches over one
      freezing season for a single layer of uniform soil. Read more about
      the method and its assumptions. Enter the soil and site values to
      compute design frost depths."
- [x] "Show the calculation" no longer opens with "The calculation follows
      UFC 3-130-06 in imperial units." The sentences on solving for ξ and
      the λ chart are replaced with a link to the Guidance write-up.

### Pass 4: explanatory text and Guidance structure (2026-12-17)

The user rewrote the Guidance write-up first, removing the λ section among
other things. This pass works from their text.

- [x] Guidance groups the write-up under a new "Report methods" heading,
      after a rule, one level down: the method is an h3 (its
      `#modified-berggren-frost-depth` anchor is unchanged) and its
      subsections are h4s at `is-size-5`, 20px and bold, on the type scale.
      Bulma's own h4 size, 25px, isn't on it.
- [x] Guidance copy: "The report's frost depth section" (not "The frost
      depth section"); "All the soil water freezes at 32 °F (0 °C)", stated
      like the other assumptions; "frame and inform that work" (not
      "enhance").
- [x] The report's calculation linked to the write-up for "how ξ is
      found", which the write-up no longer covers. It now reads "The
      method's assumptions and sources are in the method write-up."
- [x] `LambdaEquations.vue` is folded back into the calculation, since
      Guidance no longer uses it, and the `.content` equation-list rule is
      gone.
- [x] The calculation's even-count note spells out "feet", and the
      near-zero note reads "The percent change is left out because the
      historical depth is under 0.1 feet" (not "No percent change: …").
- [x] A custom period under 30 years now gets the same caution as in the
      design index section, since the frost depths come from the same
      design freezing index. A new test covers it.
- [x] Aldrich and Paynter (1953) and TM 5-852-6 are out of the references:
      neither is cited since the λ section went. Seven remain, all cited.

After: `audit-css.js` 0. `audit-text.js` and axe find 0 on the report and
Guidance at 320, 375, 768, 1024 and 1440px. The browser tests for the
three sections pass (60), and so do the unit tests (56).

### Audit 3: the branch with pass 4 (2026-12-17)

Scope: the report's frost depth section and Guidance, including the
uncommitted pass 4, at 320, 375, 768, 1024 and 1440px, every disclosure
open.

Measured: `audit-css.js` 0 on the 7 changed style and markup files. On both
pages, `audit-text.js --sizes --svg` finds 0 and axe finds 0 violations at
every width. Both frost depth tables fit the column from 768px up and
scroll in a keyboard-reachable region below that.

Findings:

- [x] 1. In "Show the calculation", the new line "The method's assumptions
      and sources are in the method write-up" has no space above it, so it
      reads as the end of the "where F is …" paragraph.
      `.frost-depth-calculation-text` has no `p + p` spacing, though
      `.design-index-method-text` does (0.6rem). Low.
      Fixed: `.frost-depth-calculation-text p + p` has the same 0.6rem
      (9.6px) spacing.
- [x] The calculation's link reads "guidance section" (not "the method
      write-up"), at the user's request.
- [ ] 2. Guidance says the Arctic-EDS "supplies the projected design
      freezing index and mean annual air temperature". It supplies the
      historical baseline values too. Low, copy, the user's own wording.
      Left as is: the user chose only the spacing fix. (2026-12-17)
- Noted, not a finding: the calculation is always in imperial units, and
  nothing says so now that its first sentence is gone. Its row labels
  still show °F and ft.

### Design index methodology, tightened (2026-12-17)

At the user's request, Strunk and White style: the "Calculation
methodology" text keeps every fact in fewer words, mostly in the active
voice.

- [x] The first paragraph, on calendar-year sums, keeps its earlier
      wording: the user preferred it to the tightened version.
- [x] UFC 3-130-01 is the subject: it "directs this method" (not "This is
      the method … directs").
- [x] The per-projection computation, the baseline and the bias
      adjustment are each said once, in shorter sentences. "is not a
      design value prescription" is now "does not prescribe a design
      value".

- [x] The user then set the final text: the tightened version with the
      original first paragraph, "prescribes" (not "directs") for
      UFC 3-130-01, and the original "is not a design value
      prescription".
- [x] "UFC 3-130-01" links to the frost depth references on Guidance
      (`/guidance#frost-depth-references`, a new id on that h4). The link
      lands with the heading at the top of the window.

The design index and Guidance browser tests pass (28).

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
