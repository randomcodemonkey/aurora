# aurora

A small, themeable UI pattern library: one CSS entry point, one optional
behaviour script, four themes, and a catalog that shows every piece live.
With no `data-theme` set, the themes follow the OS light/dark preference.

- **Chrome** - the application frame: header, context row, primary nav, content
  sheet and footer, collapsing into one drawer below 768px. The sidebar mode adds
  a second navigation level (`.chrome-nav-group` > `.chrome-subnav`); the tab bar
  is one level deep and hides it.
- **Login page** - a standalone page: centred header and form box, footer below.
- **Components** - buttons, badges, cards, responsive data table (with toolbar,
  footer and pagination), modals, forms, dropdowns and `<details>` menus, tabs,
  lists, timelines, breadcrumbs, toasts, typeahead/autocomplete, a copy button,
  stats, progress, chips,
  alerts, empty/loading states, code, dividers, tooltips.
- **Patterns** - card dashboard, responsive record table, split page (deep
  linked), master/detail, dialog form, editable list, alerts and toasts.
- **Themes** - dawn, day, dusk, night, plus a system mode that picks day or
  night from `prefers-color-scheme`. Everything is driven
  by CSS variables.

## Install

The library ships one compiled stylesheet, one optional script and the theme
backgrounds. Pick whichever route fits; all three need no build step.

```sh
# GitHub release tarball (no registry, no token)
npm i https://github.com/randomcodemonkey/aurora/releases/download/vX.Y.Z/randomcodemonkey-aurora-X.Y.Z.tgz

# or straight from the repository at a tag
npm i github:randomcodemonkey/aurora#vX.Y.Z
```

```js
import '@randomcodemonkey/aurora/aurora.css';
import '@randomcodemonkey/aurora';              // side-effect script, window.aurora
import '@randomcodemonkey/aurora/fontawesome.css';   // optional: icons
```

Without a bundler, copy `aurora.css`, `aurora.js`, `fontawesome.css`, the `fa/`
and `bg/` folders out of `node_modules/@randomcodemonkey/aurora/catalog/assets/` and use
`<link>` + `<script>`. Keep `bg/` beside the CSS: every theme points
`--c-page-image` at `bg/<theme>.jpg`; keep `fa/` beside `fontawesome.css` for the
same reason. The urls are relative, so the files follow the stylesheet into any
sub-path.

A bundler rewrites those urls to its own output paths (`/assets/...`). If the app
is served under a reverse-proxy prefix, prefix the urls inside the built CSS as
well - the HTML-only rewriting most servers do misses them, and the symptom is
missing theme images and icon glyphs that render as empty boxes.
Override `--c-page-image` (or `--c-page-veil`) to bring your own backdrop.

Sass consumers can import the sources instead: `@use '@randomcodemonkey/aurora/scss/aurora.scss'`.

## A2UI (optional, separate package)

`a2ui/` is `@randomcodemonkey/aurora-a2ui`: an
[A2UI](https://a2ui.org) catalog and renderer that lets an agent build aurora UI
over AG-UI. Every aurora component, chrome element and pattern is in the
catalog; the agent's `ACTIVITY_SNAPSHOT` events render into a DOM target. It is
packed as its own tarball and is **not** part of this package's distribution.

```sh
cd a2ui && node build.js && node check.js && npm pack
```

The catalog site has a live page at `catalog/a2ui.html` (`/a2ui.html` in the
catalog image): a chat that streams from an AG-UI endpoint and renders the
agent's A2UI surfaces. `./build.sh` copies the a2ui modules to
`catalog/a2ui/`. The catalog container proxies `/agui/run` to `AGUI_URL`
(with `AGUI_TOKEN` as a bearer token when set); without it the page shows a
static example and an offline note.

See `a2ui/README.md` and `a2ui/skills/aurora-a2ui/SKILL.md` (agent-facing).

## Build and view

```sh
./build.sh      # SCSS -> catalog/assets/aurora.css, copies aurora.js
npm run serve   # http://localhost:38080
```

`build.sh` uses `sass` from PATH, else `$HOME/node_modules/.bin/sass`; there is
no node_modules in the repo.

## Structure

```
src/scss/
  aurora.scss            entry: tokens, themes, base, chrome, components, patterns
  _tokens.scss           structural variables (--a-*)
  _base.scss             reset, typography, utilities
  themes/                dawn, day, dusk, night (+ the system default)
  chrome/_chrome.scss    frame, tabbed/sidebar nav modes, mobile drawer
  components/            one file per component family
  patterns/_patterns.scss page split, master/detail
src/js/aurora.js         drawer, dropdown, modal, tabs, resizable rail, section
                         rail that falls back to a menu (no dependencies)
src/img/bg/              background images per theme, 1x + @2x (copied on build)
catalog/                 the catalog site (static HTML): components, chrome and
                         patterns each behind a section rail
skills/aurora/           the same documentation as markdown
a2ui/                    optional A2UI catalog + AG-UI renderer (own package)
```

## Usage

```html
<link rel="stylesheet" href="aurora.css">
<script src="aurora.js" defer></script>

<div class="chrome">
  <div class="chrome-top">
    <header class="chrome-header">...</header>
    <div class="chrome-nav-region">
      <div class="chrome-context">...title, description, actions...</div>
      <nav class="chrome-nav">...</nav>
    </div>
  </div>
  <main class="chrome-main">
    <div class="chrome-content">...</div>
  </main>
  <footer class="chrome-footer">...</footer>
</div>
```

The full markup, class reference and examples live in the catalog and in
`skills/aurora/references/`.

## Release

`.github/workflows/release.yml` builds and packs on every `v*` tag and attaches
the tarball to the GitHub release:

```sh
npm version patch          # bumps package.json, commits the tag
git push --follow-tags
```

The workflow refuses a tag that does not match `package.json`, so the tarball
name always equals the version it contains.

## License

MIT - see [LICENSE](LICENSE).
