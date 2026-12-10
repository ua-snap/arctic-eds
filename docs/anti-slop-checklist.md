# Arctic-EDS anti-slop checklist

Run this before you merge any change to what people see on the site. A
"no" on any item is a reason to change the work, not to explain it away.

This is our own list. It grows as we decide things. Where we haven't made a
rule of our own yet, the sources below fill the gap.

## Sources

- **[G] LLM UI Smells & How to Avoid Them**, a GitHub gist:
  <https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb>. Its
  test is the "motivated move": a flourish has to show state or direct
  attention, or it goes. Cited below as [G §n] for its numbered smells.
- **[S] anti-slop-design**, a Claude Code skill by Feranmi (MIT, v4.1.0):
  <https://github.com/Ferousco-dev/anti-slop-design>. Cited below as
  [S nn] for its reference modules, and [S Gate n] for its pre-emit
  checklist (module 13).
- **[H] House rules.** Our own decisions, with the date each was made.

The audit these rules came from, page by page, is in
[design-cleanup-checklist.md](design-cleanup-checklist.md).

## Direction

The site should read like an engineering data sheet: one left edge, hairline
rules where other sites use boxes, numbers in aligned digits beside their
units, and color used only for data. Users are engineers and planners deciding
whether a number is safe to design with, so precision beats warmth. [S 15]

## Typography

- [ ] **Bulma's type system only.** Sizes come from Bulma: `title` and
      `subtitle` with `is-1` to `is-5`, the `is-size-1` to `is-size-5`
      helpers (their `-mobile`, `-tablet` and `-desktop` variants too), and
      `.content`. Weights come from the `has-text-weight-*` helpers. No
      `font-size`, `letter-spacing` or `line-height` in our own CSS. [H,
      2026-12-08]
- [ ] **Never set a size by hand.** No `0.85rem` for a label or `1.2rem` for
      a lede. If text needs to stand out, use a step on Bulma's scale. If it
      needs to recede, put it lower on the page or in its own group; don't
      shrink it. [H, 2026-12-08]
- [ ] **Nothing smaller than Bulma's `is-size-5` (1.25rem, 20px).** That is
      the body size: it's set once in `bulma-subset.scss` (`$body-font-size`,
      plus `$size-small` and `$size-normal` for buttons, inputs, help text,
      tags and breadcrumbs). Don't use `is-size-6`, `is-size-7`, `title
      is-6`, `subtitle is-6` or `.is-small`. Text inside third-party widgets
      (Leaflet's 12px controls, Bulma's 0.875rem dropdown items) gets
      `is-size-5`. Superscripts (km²) are the only exception. A screenshot
      shown as a zoomed-out preview (the home page's sample report) is a
      picture, not text, and may be smaller, as long as alt text carries
      its content. [H, 2026-12-08; preview exception 2026-12-09]
- [ ] **Body copy is the floor, so emphasis goes up.** Ledes and hero
      subtitles use `is-size-4` / `subtitle is-4`; small headings are
      `title is-5` and differ from body text by weight. [H, 2026-12-08]
- [ ] **Body copy is capped at 65 characters a line**, everywhere. The
      cap (`max-width: 65ch`) is set once in `main.scss` on `p`, `li`,
      `dt`, `dd`, `figcaption` and `blockquote`, plus `.prose` for
      wrappers, so ledes get the same measure in their own size and
      charts, tables and headings keep the full width. Don't add other
      line-length caps; a block that needs a rule across the full width
      wraps its `<p>` in a `<div>` that carries the rule. [H, 2026-12-09,
      S 04]
- [ ] **Citations are paragraphs, not blockquotes.** A blockquote is for
      quoted words; a grey box around a reference is decoration. [H]
- [ ] **Layouts are sized for 20px text.** Columns in `rem` grow with the
      type; a side column that wraps a word per line is too narrow. The
      report's data panel moves under its chart below 1408px for this
      reason. [H, 2026-12-08]
- [ ] **No grey text.** Body text, notes, captions, table headings and
      metadata are all in the text color. Don't use `has-text-grey` or a
      muted color to mark something as secondary; use order, spacing or a
      heading. The one exception is input placeholders, which have to look
      different from typed text: they're large and 6.2:1. [H, 2026-12-08]
- [ ] **One family.** IBM Plex Sans for everything. Barlow 900 is only the
      Arctic-EDS wordmark. No monospace face for numbers; tables use
      `font-variant-numeric: tabular-nums`, which aligns digits without
      changing size or weight. [H, 2026-12-08; G §8; S 04]
- [ ] **No uppercase, letter-spaced labels** over headings or cards. If the
      heading says what the section is, it doesn't need a label above it.
      [G §1; S 04]

## Color

- [ ] **Neutrals on white, plus one blue.** Ink `#1d2329`, rules `#dfe3e7`,
      shade `#f3f5f7`, slate `#3d5d7c` for buttons, `#275d9b` for links.
      They're shared in `main.scss` and `bulma-subset.scss`. Don't add new
      hex values in components. [H, 2026-12-08; S 03]
- [ ] **Color belongs to the data.** In charts, red-orange means warmer and
      blue means cooler. Don't use orange, amber or red in the interface,
      where it would compete with that meaning. [H, 2026-12-08]
- [ ] **No purple or indigo, no gradients, no glow, no blur** used as
      decoration. [G §4; S Gate 1]
- [ ] **No cream or oatmeal "tasteful" palette.** [G §8]
- [ ] **Every text and background pair meets 4.5:1.** [S Gate 4]

## Layout and containers

- [ ] **Rules and spacing, not cards.** Don't give every block a 1px border,
      a radius and a white fill. Separate sections with a hairline rule or
      space. [G §5; S 02, S Gate 1]
- [ ] **No grids of identical cards.** A list of kinds of work, datasets or
      questions is a list. [G §5; S Gate 1]
- [ ] **No centered hero** made of a badge, a headline, a grey subheading and
      two buttons. Use the same left edge as the rest of the page. [S Gate 1]
- [ ] **No alternating background bands.** [S 05]
- [ ] **Show the product early.** The home page shows a real report, not a
      description of one. [S 05]

## Labels, badges and state

- [ ] **A badge shows an exceptional state**, such as an error, a missing
      section or an in-flight download. Never use one for something always
      true, like "Sample" on a sample. [G §3]
- [ ] **No pill tags** for metadata that plain text can carry, such as
      "Answered by: Freezing index". [G §3]
- [ ] **No emoji in the interface**, including hidden ones in `title`
      attributes. [G §6; S Gate 1]
- [ ] **Animate only for state.** No fade-in on scroll and no pulsing dots.
      [G §3; S 07]

## Copy

- [ ] **Say what it is.** A heading names the thing ("Datasets", "Sample
      report: Fairbanks"), not a feeling ("The data in play"). [G §7]
- [ ] **No marketing verbs** such as elevate, unlock, streamline, seamless or
      empower, and no "It's not just X, it's Y". [G §7; S 08]
- [ ] **No leakage.** Copy talks about the user's site and design question,
      not our stack, data pipeline or brief. [G §2]
- [ ] **Buttons name the action**, such as "Get report" or "Download CSV".
      [S Gate 3]
- [ ] **Claims are checkable.** "Reports project permafrost out to 2120", not
      "Mistakes can be costly". [S Gate 3]
- [ ] **Vary sentence length**, and use contractions where they're natural.
      Read it aloud. [S Gate 3]
- [ ] **No em dashes** in headlines, taglines or buttons. [S Gate 1]
- [ ] **Spell out units that read as words** in sentences: "6.1 inches",
      not "6.1 in". Charts and tables keep the symbol. [H]

## Charts and data

- [ ] **Every chart has its numbers in text**, in a "Show the numbers" table,
      never only in a tooltip. [S 19, S Gate 1]
- [ ] **Units and time windows** are stated on every chart and summary row.
      [S 19]
- [ ] **No rainbow or red-green palettes**, and no two y-axes in one plot.
      [S 19]
- [ ] **Tabular figures** wherever numbers line up or get compared. [S Gate 5]
- [ ] **Chart text follows the type rules too**: body size (20px), ink
      color, in the page and in downloads; download titles are 24px
      (`is-size-4`). No 11px axis labels. [H]
- [ ] **Measure labels, don't guess.** Size chart margins from the labels'
      measured width (`textWidth`), so longer units or bigger numbers never
      clip. [H]
- [ ] **When space runs out, drop or move labels; never shrink them.** Thin
      out colliding axis numbers, move end-of-line labels into a key, put a
      label that won't fit inside its shape into the legend. Check every
      chart at 375px. [H, S 19]

## Accessibility (a defect, not a preference)

- [ ] A visible `:focus-visible` ring, a skip link, landmarks, and one h1 per
      page with no gaps in heading levels. [S Gate 4]
- [ ] Works by keyboard alone, in visual order. [S Gate 4]
- [ ] No horizontal scroll at 320px wide or at 200% zoom. [S Gate 4]
- [ ] axe-core run with no critical or serious violations. [S Gate 4]
- [ ] **Anything that scrolls sideways can be reached by keyboard.** Put
      `v-scroll-region` on a wide table's wrapper. [H, axe]

## Before you merge

- [ ] Checked at 375, 768, 1024 and 1440px wide. [S Gate 5]
- [ ] **The motivated-move test:** for each decorative element, does it show
      state, hierarchy or a next step? If not, delete it. [G §1]
- [ ] **The logo test:** remove the wordmark. Could this page be anyone's?
      [S Gate 2]
- [ ] **Name the visual idea** in one sentence about something you can see,
      not something you avoided. [S Gate 6]
- [ ] Run the Playwright suite (`npm test`).
