# Anti-slop project context

Arctic-EDS's own design decisions, for the `anti-slop-ui` skill
(`ua-snap/claude-skills`). The skill holds the general rules and the audit
scripts; this file holds only what is specific to this site. Date changes.

## Product

- **What it is, for whom:** climate and permafrost projections for a site
  in Alaska, for engineers and land managers.
- **What users are deciding:** whether a number is safe to design or plan
  with.
- **One adjective:** precise.
- **Visual direction:** an engineering data sheet: one left edge, hairline
  rules where other sites use boxes, numbers in aligned digits beside their
  units, color used only for data.

## Type

- **Type system:** Bulma 1 (subset in `app/assets/scss/bulma-subset.scss`).
  Sizes only from `title` / `subtitle` `is-1` to `is-5`, the `is-size-1` to
  `is-size-5` helpers and their breakpoint variants, and `.content`.
  Weights only from `has-text-weight-*`. No `font-size`, `letter-spacing`
  or `line-height` in our own CSS. (2026-12-08)
- **Size steps in px:** 20, 24, 32, 40, 48.
- **Body size, the floor:** `is-size-5`, 1.25rem / 20px, set in
  `bulma-subset.scss` as `$body-font-size`, with `$size-small` and
  `$size-normal` raised to match so buttons, inputs, help text, tags and
  breadcrumbs are 20px too. Never use `is-size-6`, `is-size-7`, `is-6` or
  `.is-small`. Third-party widget text (Leaflet controls, dropdown items)
  gets `is-size-5`. (2026-12-08)
- **Exempt:** superscripts such as km²; the home page's sample-report
  screenshot, a zoomed-out picture whose alt text carries its content
  (2026-12-09); headings inside `.content` (About, Guidance, Data
  sources), which keep Bulma's own sizes, 35px for h2 and 30px for h3, with
  no override (2026-12-10); MathML subscripts, superscripts and accents
  such as an overbar, which the browser sets a step smaller, as math is
  set (2026-12-17). Run `audit-text.js` with
  `--ignore=.is-family-secondary,.content h2,.content h3,msub > :not(:first-child),msup > :not(:first-child),mover > :not(:first-child)`.
- **Lede:** `is-size-4` / `subtitle is-4`. Small headings are `title is-5`
  and differ from body by weight.
- **Family:** IBM Plex Sans. Barlow 900 is only the wordmark
  (`.is-family-secondary`). Numbers use `tabular-nums`, not a monospace
  face.
- **Equations** are MathML, set in the system math font (STIX Two Math
  on macOS, Cambria Math on Windows) at the text's size, one to a line
  on the text's left edge, split at their equals signs so they wrap on
  phones. Symbols in table row headers carry a name too ("Thermal ratio,
  α"), since axe doesn't read MathML text. (2026-12-16)
- **No grey text.** Everything is in the ink color; the one exception is
  input placeholders (6.2:1). (2026-12-08)
- **Line length:** 65ch, set once in `app/assets/scss/main.scss` on `p`,
  `li`, `dt`, `dd`, `figcaption`, `blockquote` and `.prose`. Don't add other
  caps. A block that needs a rule across the full width wraps its `<p>` in a
  `<div>` that carries the rule. (2026-12-09)
- **Units in sentences are spelled out** ("6.1 inches"); charts and tables
  keep the symbol.

## Copy

- **About and Guidance** are the team's own writing and stay as they are
  until their authors revise them. (2026-12-10)
- **Lens topic names** keep their title case and ampersands ("Culverts &
  Drainage"). (2026-12-10)

## Color

- **Text** `#1d2329`, **rules** `#dfe3e7`, **shade** `#f3f5f7`.
- **Buttons** slate `#3d5d7c`, **links** `#275d9b`. No new hex values in
  components: in CSS use the `main.scss` properties (`--ink`, `--muted`,
  `--rule`, `--rule-strong`, `--shade`) or Bulma's (`--bulma-primary`,
  `--bulma-white`); in charts use `palette` from `app/utils/chart.js`.
  (2026-12-10)
- **Data colors:** red-orange means warmer, blue means cooler. Keep orange,
  amber and red out of the interface. One exception: form validation
  messages and the invalid field's border keep Bulma's `is-danger` red,
  a convention readers expect, shown only while a value can't be used.
  (2026-12-16)
- **Where tokens live:** `app/assets/scss/bulma-subset.scss`,
  `app/assets/scss/main.scss`, the chart palette in `app/utils/chart.js`,
  and the dataset pages' map legends in `app/data/map_content.js`. Pass all four to
  `audit-css.js --tokens`.

## Layout

- **Page column:** home page `container is-max-widescreen` (1152px,
  centered, text left-aligned); text pages `is-max-desktop` (960px). The
  dataset pages (`/data/<slug>`) are `is-max-widescreen`. (2026-12-11)
- Columns are in `rem` so they grow with 20px type. The report's data
  panel moves under its chart below 1408px for this reason.
- Anything that scrolls sideways gets `v-scroll-region` so it can be
  reached by keyboard.

## Charts

- Chart text is 20px and ink, in the page and in downloads; download
  titles are 24px.
- Margins are sized from measured label widths (`textWidth` in
  `app/utils/chart.js`).
- When space runs out, drop or move labels; never shrink them. Check every
  chart at 375px.
- Every chart has a "Show the numbers" table.

## Verification

- **Dev server:** `npm run dev`; set `MOCK_API=1` to work without the API.
- **Pages to audit:** `/`, `/for/roads`, `/report/64.8378/-147.716`,
  `/about`, `/guidance`, `/glossary`, `/data-sources`,
  `/data/air-temperature/64.8378/-147.716`. The Maps page was retired;
  `/maps` redirects to `/data-sources`. (2026-12-11)
- **Tests:** `npm test` (Playwright). Known failures with `MOCK_API=1`: the
  five mock-API resilience tests per browser (malformed JSON, server error
  retry, missing report section, missing nested key, place with no data),
  which also fail on `main`.
