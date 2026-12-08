# Themes and tokens

Two layers:

- `--a-*` - structure: fonts, spacing, radii, sizes, z-index. Theme-independent.
- `--c-*` - palette: every colour a component uses. A theme swaps these only.

## Structural tokens (`src/scss/_tokens.scss`)

| Token | Default | Used for |
| --- | --- | --- |
| `--a-font-sans` | system UI stack | base font |
| `--a-font-mono` | SF Mono / Fira Code | code, IDs, paths |
| `--a-fs-xs|sm|md|lg|xl` | 0.65 / 0.7 / 0.8 / 0.9 / 1.1rem | type scale |
| `--a-space-1..5` | 0.25 / 0.5 / 0.75 / 1 / 1.5rem | gaps and padding |
| `--a-radius-sm|--a-radius|--a-radius-lg` | 0.4 / 0.5 / 0.75rem | corners |
| `--a-radius-pill` | 999px | chips |
| `--a-header-height` | 2.6rem | chrome header and mobile bar |
| `--a-nav-width` | 12.5rem | sidebar chrome rail (drag to override), `.page-split-side` |
| `--a-cards-width` | 18rem | `.cards-column` |
| `--a-sidebar-width` | 17rem | mobile drawer |
| `--a-context-actions-gap` | 0.25rem | gap between the stacked context actions in the sidebar rail |
| `--a-z-dropdown` | 100 | menus |
| `--a-z-drawer` | 900 | mobile drawer (scrim = 899) |
| `--a-z-modal` | 1000 | dialogs |
| `--a-z-tooltip` | 1200 | tooltips (always on top) |
| `--a-transition` | 0.15s | hover/colour transitions |
| `--a-focus-ring` | `0 0 0 2px var(--c-accent-ring)` | `:focus-visible` |

## Palette variables

Surfaces (deep to raised): `--c-surface-deep`, `--c-surface`, `--c-surface-2`,
`--c-surface-3`, `--c-muted-bg`, `--c-surface-tinted`, `--c-surface-tinted-2`,
`--c-input-bg`.

Borders: `--c-border`, `--c-border-2`.

Chrome surfaces, all translucent by design so the page image shows through:
`--c-header-bg` (transparent by default, no border), `--c-context-bg` (context
row), `--c-nav-bg` (primary tabs bar and the mobile bar), `--c-sidebar-bg`
(sidebar rail and mobile drawer), `--c-content-bg` (the page sheet) and
`--c-footer-bg` (transparent). The header gets a background only with
`.chrome--sticky-header`; the drawer and the sticky header apply a backdrop
blur.

Page background: `--c-page-image` (a `url()`, optional) and `--c-page-veil`
(a colour with alpha, painted over the image so text stays readable). The
`body::before` paints veil + image in a viewport-fixed layer behind the page
(a fixed element, not `background-attachment`, so it holds on mobile browsers
too): it never scrolls, is cover-sized and re-crops when the window is resized.
`body` is a stacking context (`isolation: isolate`) for it, so the layer sits
above a background an app paints on `body` and below the content - an app that
gives `body` a colour does not lose the image.

Panels that sit on the content sheet - cards, section-rail items, split panes -
read `--c-panel-bg`, which defaults to `--c-surface-2` per theme (night moves it
to `#1a1e2b`, one step off its sheet instead of above it). The default `.btn`
fill reads `--btn-bg`, defaulting to `--c-border` (day lightens it to
`#d7dce7`); the neutral `.badge` and `.status-badge` follow `--btn-bg` too.
Section-rail labels read `--nav-item-fg` (defaults to `--c-muted`; day and dawn
use `--c-text-soft` because muted text reads as disabled on a light panel).

Text (bright to faint): `--c-text`, `--c-text-2`, `--c-text-muted`,
`--c-text-dim`, `--c-text-soft`, `--c-text-faint`, `--c-text-ghost`,
`--c-text-ghost-2`, `--c-text-dimmer`, `--c-text-dimmest`, plus the alias
`--c-muted` (= `--c-text-ghost`).

Overlays and tints: `--c-overlay`, `--c-overlay-2`, `--c-overlay-3`,
`--c-overlay-dark`, `--c-hover-tint`, `--c-hover-tint-2`, `--c-hover-tint-3`,
`--c-hover-tint-7`.

Status families (each has a foreground, a background and often a border/bright):

- success: `--c-success`, `--c-success-bg`, `--c-success-border`, `--c-success-bright`
- danger: `--c-danger`, `--c-danger-bg`, `--c-danger-border`, `--c-danger-bright`, `--c-danger-strong`
- warning: `--c-warning`, `--c-warning-bg`, `--c-warning-bright`
- info: `--c-info`, `--c-info-bg`, `--c-info-bright`, `--c-link`
- gold (warning buttons): `--c-gold`, `--c-gold-bg`, `--c-gold-bg-3`, `--c-gold-border`
- accent: `--c-accent`, `--c-accent-contrast` (text on a solid accent fill),
  `--c-accent-ring`, `--c-accent-dim`, `--c-accent-deep`, `--c-accent-border`
- amber (running/live dot): `--c-amber`

A theme must define at least the surfaces, borders, text scale, status families
and accent. Missing values fall through to the night `:root` defaults, which is
how the dusk theme stays short.

## Built-in themes

| Theme | Activation | Notes |
| --- | --- | --- |
| night | default (`:root`), or `data-theme="night"` | dark blue-charcoal, teal accent |
| day | `data-theme="day"` | paper surfaces, graphite text |
| dusk | `data-theme="dusk"` | neutral dark, overrides only what differs |
| dawn | `data-theme="dawn"` | light green paper, deep green text, moss accent |

```html
<html data-theme="day">
```

## System theme

With **no `data-theme`** the page follows the OS: `prefers-color-scheme: dark`
gets night, `prefers-color-scheme: light` gets day. That is the default, so a
plain `<html>` already behaves like a system-aware app and reacts live when the
user switches their OS theme - no JavaScript involved:

```css
@media (prefers-color-scheme: light) {
  html:not([data-theme]) { /* the day palette */ }
}
```

Nothing else is needed: `data-theme="night"` also lands on the `:root` palette,
it just opts out of the media query. Store the choice in your app and set the
attribute before first paint if you want to avoid a flash; the catalog keeps it
in `localStorage['aurora-theme']` with `system` meaning "no attribute".

## Adding a theme

1. Create `src/scss/themes/_<name>.scss`:
   ```scss
   html[data-theme='mint'] {
     color-scheme: dark;          // or light
     --c-surface-deep: #0f1f1a;
     --c-surface: #14261f;
     --c-surface-2: #1b3128;
     --c-border: #2b4a3c;
     --c-border-2: #3a6350;
     --c-text: #e6f5ec;
     --c-text-2: #d6ecdf;
     --c-text-ghost: #87a595;
     --c-accent: #4fd1a5;
     --c-accent-contrast: #06130f;
     --c-header-bg: transparent;
     --c-context-bg: rgba(20, 38, 31, 0.42);
     --c-nav-bg: rgba(20, 38, 31, 0.5);
     --c-content-bg: rgba(15, 31, 26, 0.92);
     --c-page-image: url('bg/mint.jpg');
     --c-page-veil: rgba(15, 31, 26, 0.5);
     --c-accent-ring: rgba(79, 209, 165, 0.35);
   }
   ```
2. `@use 'themes/mint';` in `aurora.scss`.
3. Check the catalog with the new theme: header, cards, table, forms, modal.

Rules of thumb: keep the text scale ordered (each step dimmer), keep status
foregrounds readable on their `-bg`, and set `--c-accent-ring` with low alpha -
it is used for focus rings.

## Theme images

Each built-in theme ships two background files in `src/img/bg/`: `<theme>.jpg`
(1728x1117) and `<theme>@2x.jpg` (3456x2234, the master). `build.sh` copies both
to `catalog/assets/bg/`, which is where the `url()`s resolve from the built CSS.
The theme points `--c-page-image` at an `image-set()`, so a 2x client fetches the
master and everyone else the half-size file, and only the active theme's image is
ever fetched:

```css
--c-page-image: image-set(
  url('bg/night.jpg') 1x,
  url('bg/night@2x.jpg') 2x
);
```

The layer is viewport-fixed and paints them `cover`, centred, behind the veil, so
they stay sharp at up to 1728 CSS px on a retina screen and never scroll. They
are low-contrast and sit behind a veil, so they read as texture rather than a
picture. To use your own, drop both sizes in and point `--c-page-image` at them
(relative to the CSS file) - a plain `url()` works if you want a single file;
keep it at least 3456 px wide for retina and low contrast, or it will look soft
and blocky when scaled up.

## Component-level overrides

Because components only read variables, a consumer can re-theme a component
without touching the library:

```css
.my-app .card { border-radius: var(--a-radius); }
.my-app { --a-header-height: 3rem; --a-nav-width: 14rem; }
```
