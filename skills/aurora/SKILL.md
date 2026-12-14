---
name: aurora
description: >
  Knowledge base for aurora - a small, themeable UI pattern library (SCSS +
  vanilla JS) with an application chrome in two navigation modes, reusable
  components and patterns, and four themes with a system default. Use when
  building or documenting UI in ~/code/aurora, when styling a web UI with this
  class vocabulary, or when adding components/themes to the library.
---

# aurora

A small UI pattern library: one CSS entry point, one optional behaviour
script, four themes (dawn, day, dusk, night) that follow the OS by default,
and a catalog that shows everything live.

- Library: `~/code/aurora/src/scss/aurora.scss`
- Behaviour: `~/code/aurora/src/js/aurora.js`
- Built CSS + catalog: `~/code/aurora/catalog/`
- Catalog (local): `http://localhost:38080/`

Install as a package (`@randomcodemonkey/aurora`, MIT) - `aurora.css`, `aurora.js` and the
theme backgrounds in `bg/`, or the SCSS sources under `scss/`:

```sh
npm i github:randomcodemonkey/aurora#vX.Y.Z        # or the release tarball, see README
```
```js
import '@randomcodemonkey/aurora/aurora.css';
import '@randomcodemonkey/aurora';                 // side-effect script, window.aurora
```

## Build and run

```sh
cd ~/code/aurora
./build.sh      # sass src/scss/aurora.scss -> catalog/assets/aurora.css, copies aurora.js
npm run serve   # python3 -m http.server 38080 --directory catalog
```

`build.sh` finds `sass` on PATH, else falls back to `$HOME/node_modules/.bin/sass`.
The build also copies Font Awesome Free out of `node_modules`, so run
`npm install` once in the repo; nothing else in the repo needs node_modules.

## Versions and the local dev loop

**Do not bump the version for a fix.** The number in `package.json` moves only
when a batch of fixes is being released - that is a decision for the user, made
when the change is committed/pushed, not after every small edit.

A consumer that installs the release tarball still has to pick up your local
build. Reinstall the **same** version into its `node_modules` - npm will not do
it by version number alone, so replace the directory:

```sh
cd ~/code/aurora && ./build.sh && npm pack            # same version, new tarball
cd /path/to/consumer
rm -rf node_modules/@randomcodemonkey/aurora
mkdir -p node_modules/@randomcodemonkey/aurora
tar -xzf ~/code/aurora/randomcodemonkey-aurora-<version>.tgz \
  --strip-components=1 -C node_modules/@randomcodemonkey/aurora
```

`package.json` keeps pointing at the published release URL, so nothing else has
to change and the tree stays consistent for `npm ci` and the image build.
A Vite consumer pre-bundles bare imports: delete its `node_modules/.vite` after
replacing the package directory, or it keeps serving the previous build. A
symlink (`ln -s ~/code/aurora node_modules/@randomcodemonkey/aurora`) works the
same way if you prefer live source over a packed copy.

## What is in the box

| Layer | Classes | Docs |
| --- | --- | --- |
| Chrome (app frame) | `.chrome`, `.chrome-header`, `.chrome-context`, `.chrome-nav`, `.chrome-main`, `.chrome-footer`; nav as tabs (default) or sidebar (`.chrome--sidebar`); `.chrome--pinned` for apps with an inner scroll area, `.chrome--mobile-header` keeps header actions in the mobile bar | `references/chrome.md` |
| Login page | `.login`, `.login-main`, `.login-header`, `.login-title`, `.login-desc`, `.login-box`, `.login-actions`, `.login-alt` | `references/chrome.md` |
| Components | `.btn`, `.badge`, `.card`, `.data-table` (+ `.table-toolbar`/`.table-footer`/`.pagination`), `.alert`/`.toast` (icon + title + body, `.toast-stack--top-center`), `.modal`, `.field`, `.dropdown`, `.menu` (`<details>`), `.tabs`, `.list`, `.timeline`, `.crumbs`, `.typeahead`, `[data-copy]`, ... | `references/components.md` |
| Patterns | card dashboard, responsive table, split page (deep linked), master/detail, dialog form, editable list, alerts and toasts | `references/patterns.md` |
| Icons | Font Awesome Free (solid), bundled: `@randomcodemonkey/aurora/fontawesome.css`. Preferred over unicode glyphs, emoji and inline SVG | `references/components.md` |
| Themes | `system` (default), `dawn`, `day`, `dusk`, `night` | `references/themes.md` |
| A2UI renderer | separate package `@randomcodemonkey/aurora-a2ui` in `a2ui/`: an A2UI catalog + AG-UI transport that renders agent-built surfaces with every class above | `a2ui/skills/aurora-a2ui/SKILL.md` |

## Golden rules

1. Do not add new colours to components: use the `--c-*` palette variables.
   Structural values (spacing, radii, sizes) use the `--a-*` tokens.
2. One component = one class vocabulary. A new look is a modifier on the
   existing class, not a new class family.
3. The frame is at least `100dvh`; the whole page scrolls, so the footer sits
   at the end of the document. `.chrome--sticky-header` opts into a pinned
   header. The only fixed piece is the sidebar nav rail, which stays in view
   and scrolls internally.
4. Rows are header / context / primary nav / content / footer. Separate them
   with small margins and translucent surfaces (no divider borders): the page
   image shows in the gaps. The header is transparent and borderless.
5. Every table cell carries `data-label`: that attribute is the mobile card
   label when rows collapse below 768px.
6. The mobile breakpoint is 768px, fixed in the SCSS. Both chrome layouts
   collapse header + primary nav into the same drawer. Second-level navigation
   (`.chrome-nav-group` > `.chrome-subnav`) exists only where the nav is vertical:
   sidebar mode and the drawer - never in the tab bar.
7. The chrome is translucent over a fixed, cover-sized theme image. Keep new
   surfaces opaque enough for text; never paint a solid background on the
   frame, header, nav or sidebar.
8. Behaviour lives in `aurora.js` (drawer, dropdown, modal, tabs). Keep it
   dependency-free and DOM-hook based (`data-chrome-toggle`, `data-dropdown-toggle`,
   `data-modal-open`, `data-tabs`). Markup that a framework renders after load is
   wired by calling the exported entry point again (e.g. `aurora.mountModals(root)`).
9. Cards never nest. A `.card` inside a `.card-body` doubles the frame and the
   padding without adding meaning: cut the body into sections, or use
   `.page-split` when the parts need their own rail.
10. A split page is deep linked: each section has an id and the open one is in
   the URL (`history.replaceState(null, '', '#' + id)`), restored on load.
11. Icons are Font Awesome Free solid: `<i class="fa-solid fa-gear" aria-hidden="true"></i>`.
   Prefer them over unicode glyphs, emoji or inline SVG; an icon-only button
   still needs an `aria-label`.

## Naming

Classes are short, unprefixed and component-scoped: one base class per
component (`.card`, `.badge`, `.data-table`) plus modifiers for variants
(`.badge.success`), sizes (`btn-sm`) and state (`.is-active`, `.is-open`,
`.collapsed`). Structural classes of the frame are all `chrome-*`. Prefix a
selector in your app only when you need to scope an override.
