# Design cleanup checklist

An audit of the home page, the topic ("lens") pages and the report, in two
passes:

1. Against the gist
   [LLM UI Smells & How to Avoid Them](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb).
   Smell numbers in brackets refer to it.
2. Against the `anti-slop-design` skill (v4.1.0): its brief-and-direction
   protocol and its pre-emit checklist, Gates 1 to 6.

Checked items are done on the `remove-ai-slop-design` branch. Unchecked
items are still open.

## Third pass: Bulma's type system only

Our house rules are in [anti-slop-checklist.md](anti-slop-checklist.md).
This pass applied the typography rules to the home page, lens pages, report
and site chrome.

- [x] **Removed every hand-set size.** About 30 `font-size` values between
      0.7rem and 1.25rem are gone, along with `letter-spacing` and
      `line-height` tweaks. Sizes and weights now come only from Bulma:
      `title is-6` for panel and chart labels, `is-size-5` for ledes and
      summary values, and `has-text-weight-semibold` where a CSS weight used
      to be.
- [x] **No text below body size.** `is-size-7` and `is-small` are gone from
      these pages, including the chart download buttons. A script found no
      rendered HTML text under 16px on the home page, a lens page or the
      report.
- [x] **No grey text.** `has-text-grey` and every `color: $muted` rule are
      gone. Notes, captions, the table min-to-max ranges, the "How it was
      made" terms and the summary's column headings are now in the text
      color.
- [x] **Sample image** retaken from the new summary (now 1352px tall at 2x).
- [x] **SVG chart labels.** Chart text is now body size and the ink
      color, in the page and in SVG/JPEG downloads. Margins come from the
      measured width of the labels (`textWidth` in `utils/chart.js`), not
      fixed pixels. On phones (under 480px): axis numbers that would collide
      are thinned out; range plots put the label and value on a line above
      each bar; return-period and monthly charts move their series labels
      into a key above the plot; the permafrost "Frozen" label moves to the
      legend when the shaded band is too narrow to hold it. Checked at 375px
      and at the pane's desktop width; both downloads checked by capturing
      the file in the page.
- [x] **Other pages.** About, Guidance, Glossary, Data sources and Maps
      audited in the fifth pass below.

## Fourth pass: nothing smaller than `is-size-5`

- [x] **Body text is `is-size-5` (20px)**, set in Bulma's config
      (`$body-font-size`), with `$size-small` and `$size-normal` raised to
      match so buttons, inputs, help text and breadcrumbs follow.
- [x] **Small classes replaced.** `title is-6` → `title is-5` (contents
      label, data panel and chart headings); `is-size-6` dropped from the
      menu, search help and map legends; the search results and map legend
      rows get `is-size-5` because Bulma and Leaflet hard-code smaller
      sizes there. Ledes and hero/topic subtitles went up to `is-size-4` so
      they still stand out from body text.
- [x] **Charts at 20px.** `TEXT_SIZE` 20 and `TEXT_LINE` 26 in
      `utils/chart.js`, with the fixed offsets in each chart re-spaced. The
      return-period chart now uses a key above the plot on phones, like the
      monthly charts, because its labels ran into the 100-year marker.
      Download titles are 24px.
- [x] **Report layout.** The contents column is 16rem and the data panel
      23rem; the panel moves under its chart below 1408px (was 1024px), so
      three columns only appear when they fit.
- [x] **Segmented controls** wrap cleanly on phones: options stretch to fill
      each row and the dividers stay right on the second row.
- [x] **Sample image** retaken at 956px wide, its display width, so its text
      is 20px on the page. (Superseded in the seventh pass: it's now a
      zoomed-out preview.)
- [x] **Checked:** a script found no text under 20px on the home page, a
      lens page, the report (SVG text included), About, Guidance, Glossary,
      Data sources or Maps, except the superscript in "km²". Screens checked
      at 375px, 1024px and 1440px.


## Brief and direction (second pass)

- **Product:** projected climate data for one Alaska site, built by
  UAF/SNAP and funded through ESTCP.
- **Audience:** civil engineers and planners, many at military installations,
  putting numbers into design calculations.
- **Their anxiety:** "Can I trust this number enough to design with it?"
  Precision wins over warmth.
- **Not like:** a climate-risk startup landing page.
- **Axes:** medium-dense, cool, institutional, still, structural ornament
  only, high type contrast.
- **Visual idea:** every page reads like an engineering data sheet. One left
  edge, hairline rules where there were boxes, values in tabular figures
  beside their units, and color used only in the data.

## Site-wide

- [x] **Uppercase, letter-spaced labels.** The report's `.eyebrow` and
      `.panel-heading` were small caps with wide tracking. They are now
      sentence-case semibold labels. (Smell 1)
- [x] **Hidden emoji.** The SNAP link in the footer had `title="🐨🐨🐨"`.
      Removed. (Smell 6)
- [x] **Warm cream palette.** The page was `#faf9f7`, the band `#f4f2ee` and
      the rules `#e3dfd8`. Now the page is white and the neutrals are cool:
      ink `#1d2329` (15.9:1), muted `#59626b` (6.2:1), rules `#dfe3e7`. They
      are shared as CSS custom properties in `main.scss`, and the chart greys
      follow them. (Smell 8)
- [x] **Too many typefaces.** Barlow, IBM Plex Sans, IBM Plex Mono and
      Overpass all loaded. Now IBM Plex Sans sets everything, and tables use
      `tabular-nums` so digits still line up. Barlow 900 is only the
      wordmark. Plex Mono and Overpass are no longer downloaded, nor is the
      separate arrow-glyph font file. (Smell 8)
- [x] **Navigation in heavy display type.** The menu links were Barlow 900.
      They are now Plex Sans semibold.
- [x] **University banner.** It was uppercase, separated by a pipe and eight
      `&nbsp;`s. Now normal case, separated by a thin rule, and it stacks on
      phones.
- [x] **Amber accent.** Amber clashed with the charts, where orange means
      warmer. The search button is now the primary slate, and the `accent`
      color is gone.
- [x] **Large headings.** `.title.is-1` and `.is-2` are set at -0.02em
      tracking, as display type is.
- [x] **Other pages.** Audited in the fifth pass below.

## Home page

- [x] **Hero tagline.** "See how far your design parameters shift." is now a
      literal h1: "Climate projections for engineering design in Alaska". The
      subtitle names the parameters a report covers. The test that checks
      the h1 is updated.
- [x] **Centered hero.** The hero is left-aligned on the same edge as every
      section below it. (Skill Gate 1)
- [x] **Alternating band backgrounds.** Sections now share the white page,
      separated by a rule inside the column.
- [x] **Marketing heading on the sample.** "Reports include summarized data,
      maps, and streamlined data access." used "streamlined", and the report
      has no maps. Now "Sample report: Fairbanks". (Smells 2, 7)
- [x] **"SAMPLE" pill.** It was an amber badge for a state that never
      changes. The heading now says it's a sample, and a thin frame marks the
      image as a picture. (Smell 3)
- [x] **Six identical cards.** Each card had an uppercase label, a
      dramatized question and a "More … questions →" footer. Now a
      two-column list: the kind of work as the link, with a real question
      from that topic under it. (Smells 1, 5; skill Gate 1)
- [x] **Dramatized questions.** "Will the roof collapse?" and the like are
      gone. The unused `question` field is removed from `data/topics.js`.
      (Smell 7)
- [x] **Two-line section header.** "Scientific datasets for engineering and
      transportation across Alaska" plus a rhetorical subtitle is now one
      heading: "Start from your kind of project".
- [x] **"Arctic-EDS Functionality".** Now "What's in a report".
- [x] **"Key ideas you'll meet".** Eight rounded pill buttons hid their
      definitions behind a click. Now a definition list with the definitions
      showing, plus a link to the glossary. (Smells 1, 5)
- [x] **Search button "Show the shift".** Now "Get report". (Smell 7)
- [x] **Sample image.** Retaken from the restyled summary at 1180px wide and
      2x.

## Lens pages (`/for/[topic]`)

- [x] **Label repeating the breadcrumb.** The topic name showed in the
      breadcrumb and again as an uppercase label over the h1. Removed.
      (Smell 1)
- [x] **The h1 was the dramatized question.** The h1 is now the topic name,
      such as "Culverts & Drainage", set in Plex Sans.
- [x] **Search in a box under a slogan.** "Choose your site, see the
      parameter shift" sat inside a `.box`. Now the search sits on the page
      under "Get a report for your site". (Smells 5, 7)
- [x] **Section headings styled as small labels.** They are real headings
      now. "The data in play" is now "Datasets". (Smell 1)
- [x] **Questions as heavy display titles.** Now a plain list in body type.
- [x] **Dataset tags.** The light-blue pills under each question are now
      plain text: "Answered by: …". (Smell 3)
- [x] **Intro copy.** Filler such as "Mistakes can be costly." and "Key
      challenges of ensuring structural safety…" is rewritten. Each intro now
      says what the data answers, in sentences of varied length. (Skill
      Gate 3)
- [ ] **Dense mid-dot detail lines.** "2 models, RCP 8.5 · adjusted to NOAA
      Atlas 14 · 481 m grid · …" would read better as a small table with
      Models, Scenarios, Grid and Years columns, like the report's "How it
      was made" panel. That needs the `detail` strings in `data/topics.js`
      split into fields.

## Report

- [x] **"Report" label over the place name.** Removed. (Smell 1)
- [x] **"Summary" label over the real heading.** The h2 is now "Summary",
      with the period under it. (Smell 1)
- [x] **Cards inside the page.** The summary, every chart and every data
      panel had a 1px border, 10px radius and white fill. Now spacing and
      rules set them apart, and the data panel has one left rule (a top rule
      when it sits under the chart). (Smell 5; skill "uniform 1px border on
      every card")
- [x] **Contents list as stacked chips.** Now plain links. A dark left bar
      and bold text mark the current section; on phones, an underline.
- [x] **Calculation links as grey chips.** Now ordinary links with the ↗
      marker. (Smell 5)
- [x] **Full-width download buttons.** The seven solid "Download CSV ↓"
      buttons down the page are now plain semibold links. They outweighed
      the charts.
- [x] **Topic note (`ReportLens`).** It was a tinted notification box. Now
      one sentence with a dark left rule: "For foundations, start with A, B
      and C."
- [x] **Table figures.** "Show the numbers" tables are in Plex Sans with
      tabular figures and a semibold caption, not Plex Mono and Overpass.
- [x] **Section ledes.** Read aloud in the sixth pass; three rewritten.

## Skill pre-emit checklist: results

**Gate 1, instant fails.** No hits after the second pass. The centered hero
and the six-card grid were the two hits before it. There are no gradients,
blur, glows, Inter, buzzwords in headlines, em dashes in headlines, or `div`
click handlers. Charts have a "Show the numbers" table, the bar scales
include zero, and the palette is red-orange against blue, not red against
green.

**Gate 2, intention.** Thesis: an engineering data sheet. Typeface: IBM Plex
Sans, drawn for engineering documentation, with tabular figures for the
numbers. Primary color: the existing slate `#3d5d7c`, not a framework
default. Removed: the amber accent, Plex Mono, Overpass, and every card
border on the three pages.

**Gate 3, copy.** The headline says what the product does in eight words.
The buttons name their action ("Get report", "Download CSV"). The lens
intros are rewritten. The section ledes still need a read-aloud check.

**Gate 4, accessibility.** Every new grey passes 4.5:1 on white. The
`:focus-visible` ring, skip link, landmarks and single h1 per page are
unchanged. Not done: an axe-core run, and a keyboard-only pass on the new
layouts.

**Gate 5, craft.** Tabular figures are on every table. Checked at 375px and
1400px wide, with no horizontal scroll. Not checked at 768px or 1024px.
Dark mode is deliberately left out; `bulma-subset.scss` explains why.

**Gate 6, final six.** The visual idea is visible: one left edge, hairlines,
tabular figures, and color only in the data. Described without the product
name, it reads "quiet, precise, cool, ruled, number-first", which fits a
technical reference tool. The weakest remaining area is the home page below
the sample. It's clean now, but nothing on it is specific to the product.
The best candidate is a strip of the real dataset specs (models, grid sizes,
years) as a table.

- [x] **Open from the gates:** axe-core, keyboard, 768px and 1024px, and the
      lede read-aloud are done in the sixth pass.
- [ ] **Dataset-specs table on the home page.** The skill suggests one as
      proof that the numbers are real. A design addition, not a check:
      waiting on a decision.

## Fifth pass: About, Guidance, Glossary, Data sources, Maps

Audited against [anti-slop-checklist.md](anti-slop-checklist.md).

- [x] **Line length.** Prose ran about 95 characters a line at 20px. A new
      `.prose` class (44rem, in `main.scss`) keeps it near 70, inside the
      usual `is-max-desktop` container so the left edge still matches the
      home and topic pages.
- [x] **One h1 style.** Every page's h1 is now `title is-1
      is-size-2-mobile`, like the home and topic pages. Before, they were a
      mix of `.content h1` (40px) and `title is-3`. The h1 text the tests
      check is unchanged.
- [x] **Citations aren't quotes.** The grey-boxed `<blockquote>` references
      on About and Guidance are plain paragraphs under their headings.
- [x] **Fake headings.** A fully bold paragraph on Guidance is now a plain
      sentence. On About, Funding, License and Rasdaman were h3s under "A
      path forward"; they're h2s of their own.
- [x] **Copy craft.** En dashes in compound words (decision-makers,
      well-organized, coarse-scale, well-vetted), hyphens standing in for
      dashes, "12 km x 12 km" (now ×), "CC by" (now CC BY) and typos
      (emssions, exceedence, e.g without a period, "rest of world", the
      `#reanalaysis` anchor) are fixed. "Bias-correction" as a noun is now
      "bias correction", as on the rest of the site.
- [x] **Glossary.** Entries split by rules instead of indented under each
      term; sub-terms sit behind a thin left rule. h1 shortened to
      "Glossary".
- [x] **Data sources.** One heading per topic with its catalog records under
      it, instead of "Temperature:" repeated on each line.
- [x] **Maps.**
      - The intro was three bullets with stale instructions ("select a
        community or point at the bottom of the page", "these maps aren't
        interactive") and a ⇩ arrow. It's now two sentences pointing to the
        report for single-site numbers.
      - Layer choices were `div role="button"` rows with a tinted fill and a
        ▶ marker. They're real `<button aria-pressed>` elements with the
        same left bar and semibold text as the report's contents list.
      - The page sits in a `container` now (it had none); the h1 is
        sentence case ("Statewide climate maps").
- [x] **Alt text and captions.** The atlas images on About have specific
      alt text and short captions.
- [x] **Tab titles.** Each page sets its own (`About · Arctic-EDS` and so
      on); before, all five showed "Arctic-EDS".
- [x] **Checked:** a script found no text under 20px, no grey text and one
      h1 on each page; map layer buttons still switch layers and update
      `aria-pressed`; no sideways scrolling at 375px.
- [ ] **Maps page isn't linked** from the menu, footer or any page. Out of
      scope here: separate work will address the Maps page.
- [ ] **Guidance copy.** The limitations list leads every item with a bold
      sentence, and the page is long. It reads fine and is the team's own
      writing, so it's left as is; worth a read-through by its authors.

## Sixth pass: the skill's remaining gates

- [x] **axe-core 4.14** (WCAG 2.2 A/AA plus best practice) on all eight
      pages at 1440px and 375px, with every "Show the numbers" table open.
      Two violations, both on the report, now fixed:
      - Wide tables scrolled sideways but couldn't be reached by keyboard
        (serious). A new `v-scroll-region` directive
        (`plugins/scroll-region.js`) makes a table wrapper focusable, a
        region and labeled by its caption, only while it overflows, so
        tables that fit add no tab stops.
      - The permafrost table's corner header cell was empty (minor). It now
        has screen-reader text, "Measure".
      The rerun found no violations. axe couldn't decide the contrast of
      chart text (SVG over a plot); that text is ink on white, 15.9:1.
- [x] **Keyboard only.** Tabbed through every page at both widths: a visible
      focus ring on every stop, nothing focused off screen, and no traps
      (the report is 95 stops, skip link to footer). The order follows the
      page; the only upward moves are the expected ones in the report's
      columns (contents list to section, chart column to data panel). Also
      checked by keyboard: the skip link, place search (type, arrow, Enter),
      era buttons (arrow keys select), "Show the numbers" (Enter), the phone
      menu, and scrolling a focused wide table.
- [x] **768px and 1024px.** No page scrolls sideways at 768px. The
      permafrost "Frozen" label fit its band but sat on the coldest line;
      the band is now always named "Below freezing" in the legend (in the
      page and in downloads) instead. 1024px was checked in the fourth pass.
- [x] **Section ledes read aloud.**
      - Air temperature said "January +11°F, July +6°F" and "5-model
        average". Now "January is 11°F warmer and July 6°F warmer… (mean
        of 5 models, RCP 8.5)", matching the other sections' wording.
      - Precipitation frequency put the unit "in" beside the word "in"
        ("6.1 in (GFDL CM3) in 2050–2079"). The era now leads the sentence.
      - Permafrost dropped its articles and gave no time for the first
        change. Now "The top of the permafrost deepens from 7.9 ft to
        19.7 ft below the surface by late century; the ground 1 m down warms
        past 32°F by mid-century."
      - Intros spell out "inches" (`depthWords` in `useUnitLabels`); charts
        and tables keep "in". Checked in both imperial and metric.


## Seventh pass: review list (2026-12-09)

Global

- [x] **65ch for all body copy.** One rule in `main.scss` caps `p`, `li`,
      `dt`, `dd`, `figcaption`, `blockquote` and `.prose` at 65ch. It
      replaces `.content { max-width: 50em }`, `.prose` at 44rem, the
      report's `.lede` at 40em, `.report-about` at 44rem, the home lede at
      38em and the lens lists at 50em. The report summary's footnote now
      sits in a `<div>` so its rule still spans the table. The download
      row (`p.chart-download`) is left out: it's a right-aligned control.

Home page

- [x] **Width.** Home sections used `container is-max-desktop` (960px,
      centered), which read as a narrow column under a full-width navbar.
      They're now `container is-fluid`, like the navbar, with the
      section's side padding dropped so the text lines up with the brand
      (32px). Copy stays at 65ch; the project list fills the width in
      columns of at least 24rem (three at 1440px).
- [x] **Sample report** retaken 1300px wide (each row on one line) and
      shown in a frame up to 60rem wide that holds the top 75% of the
      summary and fades over the last fifth, so about 60% reads clearly.
      Phones show the same picture, too small to read; the link under it
      opens the real report.
- [x] **"Example project types and questions"**, with the intro line
      about infrastructure and activity planning.
- [x] **"What's in a report?"** with a question mark.
- [x] **Terms used in reports** moved as-is to the Glossary (top, under
      its own h2, as `components/ReportTerms.vue`). The home list now
      points to the glossary instead.

Lens pages

- [x] **Place search** capped at 40rem (input about 30rem, the least that
      fits the placeholder at the input's 24px). The suggestion list is
      at least the input's width and grows to fit its longest name: the
      longest of the Data API's 565 EDS places is 58 characters, "Stony
      River (Gidighuyghatno' Xidochagg Qay / K'qizaghetnu)", one line at
      572px. On phones the list stops at the screen edge and names wrap.
      Applies on the home page too (same component).
- [x] **Questions a report can answer** is a `dl`: question in semibold,
      "Answered by" below with a bar down the left, space between entries,
      no rules.

Checked: no horizontal overflow, no copy wider than 65ch and no text
under 20px on all eight pages at 375, 768 and 1440px.

Follow-up from review (same day)

- [x] **Home width, again.** Full width read too wide and the project list
      looked odd stretched across the screen. Home now uses one centered
      `container is-max-widescreen` (1152px): wider than the 960px text
      pages so the sample and project list have room, still centered.
      Text stays left-aligned inside the column (a centered hero is one of
      the skill's instant rejects, and centered paragraphs lose their
      left edge). The project list is a fixed 3 × 2 grid (2 columns on
      tablets, 1 on phones); the sample preview fills the column.
- [x] **Headings balance** (`text-wrap: balance` on `.title` and
      `.subtitle`), so a wrapped h1 doesn't leave one word on its own line.
- [x] **Questions list** without the bar: questions in semibold down the
      left, the datasets that answer each one beside them, under a single
      row of column labels ("Question", "Answered by") with one rule
      beneath. Screen readers hear "Answered by" in each answer; phones
      stack the pair, show "Answered by" inline and drop the labels.

## Open from review

- [ ] **Segmented controls still feel generic.** The joined-button look
      (`SegmentedControl.vue`, `.segmented` in `Report.vue`) is the iOS
      default most component libraries ship. Guidance supports it for
      small sets that change the view at once, but two-option controls
      (Units, RCP, Runoff/Evapotranspiration) share the toggle problem NN/g
      found: it's not always clear which state is on. Options to mock up:
      inline radios with visible dots, or underlined text tabs for view
      switches like the contents list. Sources were gathered in the
      2026-12-09 session (Apple HIG, Primer, GOV.UK, NN/g, W3C APG).
- [ ] **Issue: link dataset names to `/dataset/…` pages.** Before or just
      after opening this branch's PR, file an issue to cross-link the
      dataset names on the lens pages ("Answered by", "Datasets") with the
      new `/dataset/xxx` routes to be built. Reference issue #517.
