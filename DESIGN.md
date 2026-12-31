---
version: alpha
name: micro-image
description: An image component for Next.js, Astro, React, Vue, Svelte, Solid and Preact, and a proxy you host, that download each photo at the width of the box it fills.
# The stylesheets and pages that hold the shipped values, as paths or globs. Before anything ships, write "code: none".
code:
  - apps/docs/src/globals.css
  - apps/docs/src/**/*.tsx
  - apps/docs/public/favicon.svg
# The names are the same in every project, the values are this project's own. Add names it needs.
# A product with one theme keeps one of light and dark. A color that differs per theme, such as primary, goes under both.
# The first twelve names of each theme are the site's own: `bg-paper` in Tailwind, `var(--paper)` in CSS.
colors:
  light:
    paper: "#F9F9F8"
    panel: "#FDFDFC"
    well: "#F1F0EF"
    line: "#DAD9D6"
    line-strong: "#BCBBB5"
    ink: "#21201C"
    muted: "#63635E"
    signal: "#EF5F00"
    logo-tile: "#FF5600"
    logo-dot: "#FFFFFF"
    on-signal: "#111110"
    signal-soft: "#FFDFB5"
    signal-ink: "#AE4612"
    alert-ink: "#CE2C31"
    hatch: "{colors.light.line-strong}"
    primary: "{colors.light.panel}"
    primary-hover: "{colors.light.signal-soft}"
    on-primary: "{colors.light.ink}"
    surface: "{colors.light.paper}"
    surface-raised: "{colors.light.panel}"
    surface-hover: "{colors.light.well}"
    surface-selected: "{colors.light.well}"
    on-surface: "{colors.light.ink}"
    on-surface-muted: "{colors.light.muted}"
    on-surface-link: "{colors.light.ink}"
    on-surface-error: "{colors.light.alert-ink}"
    focus: "{colors.light.signal-ink}"
    disabled: "{colors.light.panel}"
    on-disabled: "{colors.light.ink}"
  dark:
    paper: "#111110"
    panel: "#191918"
    well: "{colors.dark.paper}"
    line: "#31312E"
    line-strong: "#494844"
    ink: "#EEEEEC"
    muted: "#CECDC9"
    signal: "#F76B15"
    logo-tile: "#FF5600"
    logo-dot: "#FFFFFF"
    on-signal: "{colors.dark.paper}"
    signal-soft: "#562800"
    signal-ink: "#FFB47A"
    alert-ink: "#FF9592"
    hatch: "{colors.dark.line-strong}"
    primary: "{colors.dark.panel}"
    primary-hover: "{colors.dark.signal-soft}"
    on-primary: "{colors.dark.ink}"
    surface: "{colors.dark.paper}"
    surface-raised: "{colors.dark.panel}"
    surface-hover: "{colors.dark.panel}"
    surface-selected: "{colors.dark.panel}"
    on-surface: "{colors.dark.ink}"
    on-surface-muted: "{colors.dark.muted}"
    on-surface-link: "{colors.dark.ink}"
    on-surface-error: "{colors.dark.alert-ink}"
    focus: "{colors.dark.signal-ink}"
    disabled: "{colors.dark.panel}"
    on-disabled: "{colors.dark.ink}"
typography:
  headline-xl:
    fontFamily: Archivo
    fontSize: 80px
    fontWeight: 740
    lineHeight: 1.04
    letterSpacing: -0.028em
  headline-lg:
    fontFamily: Archivo
    fontSize: 48px
    fontWeight: 740
    lineHeight: 1.04
    letterSpacing: -0.028em
  headline-md:
    fontFamily: Archivo
    fontSize: 28px
    fontWeight: 740
    lineHeight: 1.04
    letterSpacing: -0.028em
  wordmark:
    fontFamily: Archivo
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.55
    letterSpacing: -0.03em
  body-lg:
    fontFamily: Archivo
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.625
  body-md:
    fontFamily: Archivo
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.7
  body-sm:
    fontFamily: Archivo
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.625
  label-lg:
    fontFamily: Archivo
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Archivo
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  label-sm:
    fontFamily: Archivo
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.375
  spec:
    fontFamily: Archivo
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.33
  number:
    fontFamily: Archivo
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.02em
  code:
    fontFamily: Martian Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.85
rounded:
  option: 4px
  control: 6px
  code: 8px
  card: 12px
spacing:
  tap: 40px
  button: 36px
  button-touch: 44px
  stack: 16px
  gap: 12px
  gap-cards: 24px
  figure: 40px
  section: 64px
  margin: 32px
  measure: 736px
  page: 1408px
motion:
  state-change:
    duration: 150ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  draw:
    duration: 200ms
    timingFunction: cubic-bezier(0.23, 1, 0.32, 1)
# These use the light colors. In the dark theme, read {colors.light.x} as {colors.dark.x}.
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "{spacing.button}"
    padding: 0 14px
  button-primary-hover:
    backgroundColor: "{colors.light.primary-hover}"
    textColor: "{colors.light.on-primary}"
  button-secondary:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "{spacing.button}"
    padding: 0 14px
  button-secondary-hover:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
  button-disabled:
    backgroundColor: "{colors.light.disabled}"
    textColor: "{colors.light.on-disabled}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: "{spacing.button}"
    padding: 0 14px
  link:
    textColor: "{colors.light.on-surface-link}"
    typography: "{typography.body-md}"
  field:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.control}"
    height: "{spacing.button-touch}"
    padding: 0 14px
  row:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.on-surface-muted}"
    typography: "{typography.label-lg}"
    rounded: "{rounded.control}"
    height: "{spacing.button}"
    padding: 0 12px
  row-selected:
    backgroundColor: "{colors.light.surface-selected}"
    textColor: "{colors.light.on-surface}"
  card:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    rounded: "{rounded.card}"
    padding: 20px
  code-block:
    backgroundColor: "{colors.light.surface-raised}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.code}"
    rounded: "{rounded.code}"
    padding: 16px
  choice:
    backgroundColor: "{colors.light.well}"
    textColor: "{colors.light.muted}"
    typography: "{typography.label-md}"
    rounded: "{rounded.control}"
    height: 38px
    padding: 2px
  choice-picked:
    backgroundColor: "{colors.light.ink}"
    textColor: "{colors.light.paper}"
    rounded: "{rounded.option}"
  fold:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.on-surface}"
    typography: "{typography.label-lg}"
    height: 48px
---

# micro-image

These rules decide what ships. A color or font that isn't in this file isn't in the product. A draft may break any rule if it says which one and why.

Each rule ends with how a break is caught: `[lint]` a command fails, `[axe]` an accessibility test fails, `[review]` someone looks at the screen.

This file is about the docs site in `apps/docs`. The published component ships no color, no font and no stylesheet. How to write the code, for both, is in `.claude/skills/design/design.md`.

## Overview

- **What it is:** a component and a proxy that download a photo at the width of the box it fills. The docs let you drag that box and watch which file the browser picks.
- **Who it is for:** a developer whose page downloads a 665 KB photo for a 240px thumbnail, and who wants to see the 15 KB one arrive before installing anything.
- **Looks like:** the plan of a building, drawn over a photo: lengths between two ticks, stripes over the part nobody sees, one orange handle to pull. See `@apps/docs/src/figures/box-stage.tsx` at the top of `@apps/docs/src/pages/index.tsx`.
- **Never looks like:** a landing page for an image CDN, where fast is a word and not a file size.

## Logo

- **Files:** the mark with the name, `@.github/logo-light.svg` for a light page and `@.github/logo-dark.svg` for a dark one. The icon, `@apps/docs/public/favicon.svg`, from which `favicon.ico` and `apple-touch-icon.png` are made.
- **Shows:** an arrow made of dots that go from small to big, because micro-image sends the size that fits. In the header the mark is 24px high, with the name after it in `wordmark` at `font-stretch: 112%`, both in `ink`, as in `@apps/docs/src/layouts/site.tsx`. The icon is seven dots in `logo-dot` on `logo-tile`.

- **Below 24px, use the icon and not the mark.** [review]
  Why: at 16px, the smallest of the mark's 19 dots is thinner than a pixel.
  <!-- 2026-12-31: logo B -->

- **Every app icon and favicon has its own background.** [review]
  Why: it sits on white tabs and on dark sidebars, and a bare mark disappears on one of them.
  <!-- 2026-12-26: house rule icon-tile -->

## Colors

- `paper`, `surface`: the page, and at 60% the veil over it while the menu is open.
- `panel`, `surface-raised`, `primary`, `disabled`: what lies on the page: a figure, a code block, a button.
- `well`, `surface-hover`, `surface-selected`: the track of a `choice` and the floor a figure stands on; the row under the pointer; the page you are on in the sidebar. In dark, both rows are `panel`.
- `line`, `line-strong`: the edge of a panel and the line between two parts of it; the edge of a button, and every bar in a chart that isn't micro-image's.
- `ink`, `on-surface`, `on-surface-link`, `on-primary`, `on-disabled`: every word, a link and a button included.
- `muted`, `on-surface-muted`: the words that support them: the paragraph under a page's title, a caption, a label.
- `signal`, `on-signal`: the bytes micro-image downloads and the work its proxy does, the handle you drag, the line under a link; and the two grip lines on that handle.
- `logo-tile`, `logo-dot`: the square of the icon and the dots on it, and nothing else.
- `signal-ink`, `focus`: orange as text, and the ring around the focused control.
- `signal-soft`, `primary-hover`: behind the piece of code a figure is about, the text you select, and a `button-primary` under the pointer.
- `alert-ink`, `on-surface-error`: what went wrong.
- `hatch`: stripes over the pixels a browser downloaded and never showed.
- **Themes:** light and dark, following the system until the reader picks one.
- **In a figure, `signal` marks only what micro-image downloads or runs, and what the reader can drag or press.** [review]
  Why: the reader learns it once on the home page and reads every later figure with it.
  <!-- 2026-12-26: apps/docs/src/globals.css, "Two of them mean something in the figures" -->
- **`hatch` covers only pixels that were downloaded and never shown.** [review]
  Why: it is the waste the product removes, and a decorative stripe would make it mean nothing.
  <!-- 2026-12-26: apps/docs/src/globals.css, "Two of them mean something in the figures" -->
- **No word sits on solid `signal`.** [review]
  Why: ink and white are both too faint on it by APCA, though ink passes WCAG AA.
  <!-- 2026-12-26: moved here from .claude/skills/design/design.md -->
- **Every color in a component is a name from this file, never a hex, `rgb()`, `hsl()` or a step of the palette.** [lint] `npm run lint` fails.
  Why: a rebrand edits `apps/docs/src/globals.css` and no other file.
  <!-- 2026-12-26: .claude/skills/design/design.md, Color & tokens -->
- **Every text, except on a disabled control, reaches 4.5:1 against what is behind it, in every theme; text of 24px, or 19px bold, reaches 3:1.** [axe]
  Why: this is the WCAG AA line, and below it people with moderately low vision lose the words.
  <!-- 2026-12-17: house rule contrast -->

## Typography

- `headline-xl`, `headline-lg`, `headline-md`: the home page's title, every other page's title, and the title of a section, all at `font-stretch: 112%`. A plain page's title is `headline-lg`: 36px, and 48px from 640px. The home page's is `clamp(44px, 1.4rem + 4.8vw, 80px)`, and its section titles are 30px, and 44px from 640px.
- `wordmark`: the name, in the header.
- `body-lg`, `body-md`, `body-sm`: the paragraph under a title, in `muted`, 20px below it (24px on the home page); every other sentence of a page; a caption and the label of a control, in `muted`.
- `label-lg`, `label-md`, `label-sm`: a link in the header, the sidebar or a table's text; the words on a button and on the picked option, which is weight 500 (the others, 400); the title of a code block and the name of a measured value, in `muted`.
- `number`: a measured value under a figure; the proxy figure's counts are 24px.
- `spec`: a length, an axis or a bar's name inside a drawing.
- `code`: commands, listings and names from the code, at `font-stretch: 80%`, and 75 to 78% in a figure and in the home page's listings.
- **Every number that updates or sits in a column uses `font-variant-numeric: tabular-nums`.** [review]
  Why: digits of different widths make a number jump as it changes and break the column.
  <!-- 2026-12-17: house rule tabular-numbers -->
- **Monospace is only for code and prompts; labels, captions and values never use it.** [review]
  Why (inferred): monospace labels are what a model reaches for by default, so they make a page look generated.
  <!-- 2026-12-16: house rule no-monospace -->

## Layout

- `stack`, `gap`, `gap-cards`: the space between two paragraphs; between two buttons, two code blocks or the parts of a card; and between two cards.
- `figure`, `section`: the space above and below a figure; the space above the title of a section.
- **Page:** a docs page's title is 40px under the header, 56px from 1280px, and the blocks below it are `figure` and `section` apart. On the home page a section starts 80px below the one before, 112px from 640px.
- `margin`, `page`: the space at the sides of the window, and the widest the page gets.
- `measure`: the widest a line of text gets, and the column that text and cards share on every page but the home page and the 404 page: right of the sidebar, or centered where there is none. A page of figures gives the figures 960px.
- `tap`, `button`, `button-touch`: the smallest height and width of anything you tap, and the height of a button and a row with a mouse and on a touch screen; an option of a `choice` is 32px, and 40px on a touch screen.
- **On a phone:** under 640px `headline-lg` is 36px, `headline-md` is 24px, `margin` is 20px and a card's padding is 16px. `headline-xl` shrinks with the window down to 44px. Columns stack, and under 1024px the sidebar moves into a menu. Cards side by side stack under 640px, the panes inside a figure under 1024px. Under 640px a `choice` with long names puts two on a line.
- **Every tap target, except a link inside a sentence or a heading, is at least `{spacing.tap}` tall and wide on a touch screen.** [review]
  Why: a thumb misses a smaller one, or hits what is next to it. A mouse doesn't, and lower buttons keep a figure's controls on one line.
  <!-- 2026-12-26: house rule tap-size; apps/docs/src/components/controls.component.tsx -->
- **Every input sets its text at 16px or larger.** [review]
  Why: iOS Safari zooms the whole page when a smaller one gets focus.
  <!-- 2026-12-17: house rule input-text -->
- **No page scrolls sideways from 320px up; every word too long for its line wraps or ends in "…".** [review]
  Why: on a page wider than the phone, the end of every line is off the screen.
  <!-- 2026-07-03: house rule no-sideways-scroll -->
- **No font, picture or number moves anything else when it arrives.** [review]
  Why: the line someone reads, or the button they reach for, is no longer where it was. The product promises the same.
  <!-- 2026-12-23: house rule nothing-jumps -->

## Elevation

- **Every figure, code block, `button-primary` and `button-secondary` has a 1px border and no shadow.** [review]
  Why (inferred): a drawing has lines and no light, and a figure that casts one looks like a card to press.
  <!-- 2026-12-26: apps/docs/src/components/figure.component.tsx and resize-handle.component.tsx -->
- **Handle:** a handle on a photo has a 3px ring of `panel` around it, which keeps it apart from an orange desert.
- **Icon buttons:** the copy button and the ones in the header have no border.

## Shapes

- `card`, `code`, `control`, `option`: a figure; a code block; a button, a row and the track of a `choice`; one option in it, and code inside a sentence. A photo and a bar in a chart have square corners.
- **A selected, hovered or flagged row is tinted whole, never marked by a colored border on one side.** [review]
  Why: the side stripe is a mark of generated pages.
  <!-- 2026-12-16: house rule no-side-stripe -->

## Motion

- `state-change`, `draw`: a color or a border changing; a bar growing to its value. Nothing slides in when a page opens.
- **Every movement stops under `prefers-reduced-motion: reduce`.** [review]
  Why: movement makes some people dizzy, and this setting is how they say so.
  <!-- 2026-12-17: house rule reduced-motion -->

## Pictures

- **Pictures:** one photo in every figure that shows a file arriving (the format and ruler figures draw only bytes and widths), the sandstone towers of `@apps/docs/public/neom-bA32w6lebJg-unsplash.jpg`, so two file sizes can be compared. Drawings are lines of 1px and flat fills on dots of `line-strong`, 16px apart.
- **Icons:** drawn for the site with lines of 1.5px, in `muted`, 18px; the menu button's is 20px, and the GitHub mark is a filled shape.
- **Charts:** `signal` is micro-image, `line-strong` is everything it is compared with, `hatch` is waste. A bar of `Bars` has its number at its end; the other charts give it in a row, on an axis or on hover.

## Voice & Content Strategy

- **Writes like this:** "15 KB for a Thumbnail, Not 665"
- **Never like this:** "Blazing-Fast Images, Zero Effort"
- **Capitals:** title case for a page's headings, buttons and links in a menu; sentence case for everything else, a figure's title and its options included. The name is micro-image, in small letters, also at the start of a sentence.
- **Every "micro-image" stays on one line.** [review]
  Why: a browser breaks it at its hyphen, and half a name reads as a typing error.
  <!-- 2026-12-26: apps/docs/src/components/prose.component.tsx, keepName() -->
- **Every error says what failed and what to do next, and every empty view says how to fill it.** [review]
  Why: "Something went wrong" leaves the reader with nothing to do. "Couldn't sign out. Try again." is enough.
  <!-- 2026-12-17: house rule error-text -->
- **One thing has one name on every screen.** [review]
  Why (inferred): people read two names as two things.
  <!-- 2026-12-17: house rule one-name -->
- **Every page says each thing once.** [review]
  Why (inferred): the second time reads as filler, and it goes stale when only the first is changed.
  <!-- 2026-12-23: house rule said-once -->
- **No line answers a question the reader didn't ask: how the page or a picture was made, a worry they didn't have, a welcome.** [review]
  Why: people skip a wall of text, and the line they came for goes with it.
  <!-- 2026-12-21: house rule nobody-asked -->
- **Every number and claim is one the product can prove.** [review]
  Why: an invented figure is a promise somebody has to keep.
  <!-- 2026-12-17: house rule no-unproven-claim -->

## Components

- `button-primary`: runs a figure again. A 1px `signal` border, and an orange triangle 8px wide before the words, 8px away; `Button` with `tone="play"` in `@apps/docs/src/components/controls.component.tsx`.
- `button-secondary`, `button-disabled`: a 1px `line-strong` border; either button at 50% opacity. Both are `Button` in `@apps/docs/src/components/controls.component.tsx`.
- `link`: `ink`, weight 500 over a 1px `signal` line, 3px below the words. In the header, a menu, the footer or a list it is `muted` with no line, and `ink` under the pointer. One that stands alone is in `label-lg`, still at weight 500, and as tall as a button. One that leaves the site ends in a ↗, also inside a sentence; `A` in `@apps/docs/src/components/prose.component.tsx`.
- `field`: a 1px `line-strong` border. Its label is directly above it in `body-sm` and `muted`, as on a slider, and its error 4px below it in `body-sm` and `on-surface-error`, as the note under a measured value; not built yet.
- `row`: a page in the sidebar, `NavList` in `@apps/docs/src/layouts/site.tsx`. The height decides, 36px and 44px on a touch screen; the padding is 12px at the sides only. Rows touch each other, and nothing separates them, the last one included. A place on a page can have its own `row` under the page's, 16px further in.
- `card`: a figure, `@apps/docs/src/components/figure.component.tsx`. A 1px `line` border. Its title is in `label-md` at weight 600 and `ink`, in a bar 52px tall with a 1px `line` under it from edge to edge. Inside, text is `label-lg` in `ink`; a measured value is `number`, with its name above it and its small line below it in `label-sm` and `muted`, 4px apart. Its caption lies 12px under the card in `body-sm` and `muted`.
- `code-block`: a 1px `line` border, and a top edge with the name of the file and a copy button, `@apps/docs/src/components/code-block.component.tsx`.
- `choice`, `choice-picked`: one option out of a set, side by side on a track with a 1px `line` border, `Segmented` in `@apps/docs/src/components/controls.component.tsx`.
- `fold`: the tables behind a figure, closed until the reader opens them; `Fold` in `@apps/docs/src/components/prose.component.tsx`. A 1px `line` above and below, words at weight 500, and before them an arrow that points right, or down once it is open.
- **States:** under the pointer a `button-secondary` gets a `muted` border, a `row` gets `ink` words and `surface-hover`, a `link` and a `fold` a 2px line. A pressed button is 97% of its size, a header icon button 95%. Focus is a 2px ring of `focus`, 2px away; in a `choice` it sits inside the option, and on a drag handle it is a 2px ring of `ink`. A wrong `field` has a 1px `on-surface-error` border. In the sidebar the page you are on is a `row-selected`, at weight 500; in the header its words are `ink`.
- **Every view has one `button-primary`; all its other buttons are `button-secondary`.** [review]
  Why (inferred): with several equal buttons people stop to compare instead of acting.
  <!-- 2026-12-17: house rule one-main-action -->
- **Every control has its own look for `:hover`, `:focus-visible`, `:active` and `:disabled`.** [review]
  Why (inferred): a control that doesn't react reads as broken, and a disabled one that looks idle gets clicked.
  <!-- 2026-12-22: house rule control-states -->
- **Every action works with the keyboard alone.** [review]
  Why: some people can't use a pointer, and a click handler on a `div` leaves them out.
  <!-- 2026-07-03: house rule keyboard -->
- **Every view that loads or runs something is drawn empty, running, partly done, failed and done.** [review]
  Why: people get stuck in the first four, and those are the ones nobody draws.
  <!-- 2026-12-17: house rule data-states -->
- **Every wait shows the step, the time or the count, never a spinner alone.** [review]
  Why: a spinner with no number tells people nothing.
  <!-- 2026-12-17: house rule waiting-progress -->
- **Every navigation, card and button link that leaves the site ends in a ↗ at 0.8em and 70% opacity, 0.25em after the words.** [review]
  Why (inferred): people know before they click that they are leaving.
  <!-- 2026-12-17: house rule leaving-arrow -->

## Do's and Don'ts

- **No gradient, glass, blurred shadow, emoji, filler stat, purple-to-blue palette, row of three icon cards or card inside a card, unless a name or a rule here asks for it.** [review]
  Why: these are what a model draws when nobody decided, so the page could belong to any product.
  <!-- 2026-12-17: house rule no-default-look -->
- **Every screen and mock uses real names, numbers and errors at their real length.** [review]
  Why: placeholder text hides the long names and large numbers that break a layout.
  <!-- 2026-12-17: house rule real-content -->
- **Every new screen, logo and icon is shown as a picture, in every theme and at phone width, before it ships.** [review]
  Why: the owner approves what they can see, and won't read a description of it.
  <!-- 2026-12-26: house rule shown-first -->

## Open questions

- Which look the site keeps: this one, or one of three others drawn on 2026-12-26, called Ladder (black and gray), Fit (orange on white) and Resolve (teal, with a serif).
  Default: this one, because it is the one that is built.
- The GitHub icon in the header leaves the site without a ↗.
  Default: none, because the arrow follows words and the icon has none.
- `Compare` on the showcase page hatches the part of the original that was not downloaded.
  Default: keep it, as the saving.
- No accessibility test exists yet, so every `[axe]` rule is checked by eye.
  Default: one test that runs axe on every page in both themes.
