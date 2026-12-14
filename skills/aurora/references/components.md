# Components

All colour comes from `--c-*` variables; structure from `--a-*` tokens. Every
class below is a standalone component - no wrapper element is required beyond
what the markup shows.

## Badge and status

```html
<span class="badge">default</span>
<span class="badge success">success</span>
<span class="badge danger">danger</span>
<span class="badge warning">warning</span>
<span class="badge info">info</span>
<span class="badge success pulse">live</span>

<span class="connection-dot dot-green"></span>
<span class="status-badge status-streaming">
  <span class="connection-dot dot-yellow"></span>streaming
</span>
```

- `.badge` + `.success|danger|warning|info`, `.pulse` animates opacity.
- Dots: `.dot-green|yellow|amber|blue|gray|red`.
- Status pills: `.status-connected|streaming|idle|loading|disconnected`.
- Both pills are tinted buttons: the background, border and text of each variant
  fall back to the `.btn` triple of the same name (warning uses the gold family,
  info the accent border). The colours come from `--badge-bg|-border|-fg` and
  `--status-bg|-border|-fg`, and no rule sets those variables on the pill - the
  variants only supply fallbacks - so an inherited value wins:

  ```scss
  html[data-theme='mint'] {          // retune every badge in the theme
    --badge-bg: var(--c-surface-3);
    --badge-border: var(--c-border);
    --badge-fg: var(--c-text-muted);
  }
  ```

  Status pills do the same with `status` in place of `badge`, so the two
  families can diverge. One instance can override too:
  `<span class="badge success" style="--badge-bg: #123">`.

## Buttons

The default `.btn` fill is `--btn-bg` (falls back to `--c-border`), so a theme
can lighten or darken the neutral button without touching borders; the neutral
badge and status pill inherit the same value.

```html
<button class="btn">Default</button>
<button class="btn btn-primary">Primary</button>
<button class="btn btn-success">Success</button>
<button class="btn btn-info">Info</button>
<button class="btn btn-warning">Warning</button>
<button class="btn btn-danger">Danger</button>
<button class="btn btn-ghost">Ghost</button>
<button class="btn" disabled>Disabled</button>

<button class="btn btn-sm">Small</button>
<button class="btn btn-lg btn-primary">Large</button>
<button class="btn btn-block">Full width</button>
<button class="btn btn-icon" aria-label="Settings">...</button>

<div class="btn-group">...</div>
<div class="btn-group btn-group--vertical">...</div>
```

- `.btn` is inline-flex with intrinsic width. `.btn-block` = 100%.
- `.btn-group` wraps with a gap; `--vertical` stacks full width.
- Labels and icons: put an `<svg>`/`<img>` inside; it is sized to `1em`.

## Card

```html
<div class="card">
  <div class="card-header">
    <span class="card-title">Usage <span class="badge info">7d</span></span>
    <div class="card-actions">
      <button class="btn btn-sm">Details</button>
      <button class="card-toggle" aria-expanded="true" aria-label="Collapse">&#9662;</button>
    </div>
  </div>
  <div class="card-body">...</div>
</div>
```

- `.card-caret` is the same caret with no behaviour: use it when the app owns
  the state (a React card toggles `.collapsed` from its header, and the caret is
  only the affordance). One handler, one place to click.
- `.card-toggle` flips `.collapsed` on the card (aurora.js does this and keeps
  `aria-expanded` in sync); `.collapsed` hides everything but the header.
- `.card-subtitle` is the inline, normal-case name after the section label.
- `.card--flush` removes padding (tables, split panes); the header and footer
  keep their own inset.
- Cards never nest: a `.card` inside a `.card-body` doubles the frame and the
  padding without adding meaning. Cut the body into sections instead, or use
  `.page-split` when the parts need their own rail.
- `.card--scroll` makes the card scroll its own content.
- `.card-success`, `.card-warning`, `.card-danger`, `.card-info`, `.card-accent`
  highlight the card with a coloured border and a faint tint of the same hue -
  the active or attention-needing panel. Both sides are mixed from the theme's
  own state colour (`--c-success`, ...), so the variants read in every theme.
- Footer: `.card-footer` holds a card's actions and is pinned to the bottom
  (`margin-top: auto`), so action rows line up across cards of different heights.
- Layouts: `.cards-column` (max `--a-cards-width`), `.grid-2`, `.grid-3`,
  `.grid-auto` (auto-fill, min 16rem), `.grid-auto--wide` (min 22rem, for cards
  holding a row of controls). Grids collapse to one column on mobile.

## Stats, progress, detail rows

```html
<div class="stat-value">1 284</div>
<div class="stat-value stat-value--compact">2.4M</div>
<div class="stat-label">requests</div>
<div class="stat-grid">...</div>

<div class="progress-bar"><div class="progress-fill" style="width:72%"></div></div>
<div class="progress-bar progress-bar--thin">
  <div class="progress-fill progress-fill--warning" style="width:88%"></div>
</div>

<div class="detail-row">
  <span class="detail-key">Region</span><span class="detail-val">eu-north-1</span>
</div>
```

## Responsive data table

```html
<div class="table-responsive">
  <table class="data-table">
    <thead>
      <tr><th>Name</th><th>State</th><th class="data-table-actions">Actions</th></tr>
    </thead>
    <tbody>
      <tr>
        <td data-label="Name">nightly-backup</td>
        <td data-label="State"><span class="badge success">enabled</span></td>
        <td data-label="Actions" class="data-table-actions">
          <button class="btn btn-sm">Run</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

Desktop: horizontal scroll inside `.table-responsive`, actions right aligned.
Mobile (< 768px): `thead` hidden, each row is a card, each `td[data-label]`
renders its label via `::before`; `.data-table-actions` fold to the end. The
label is one line and ellipsizes at 55% of the row when the column name is long,
while the value wraps (`overflow-wrap: anywhere`, so a long path or id cannot
stretch the card past the viewport). Do not add `white-space: nowrap` or
`text-overflow` to a cell - card mode needs the wrap.

Above and below the table (same card): `.table-toolbar` for filters, `.table-footer`
for counts and pagination - the footer's last child hugs the right edge, so a
count stays left.

The toolbar has one standard shape: filter fields start at the left with their
labels above (`label.field` + `.field-label`), the apply/clear pair sits at the
right in `.table-toolbar-end`. The row is bottom-aligned so a labelled field and
a bare button share a baseline; below 768px the fields stack full width and the
buttons stay right-aligned.

```html
<div class="table-toolbar">
  <div class="table-filters">
    <label class="field">
      <span class="field-label">State</span>
      <select class="select">...</select>
    </label>
    <label class="field">
      <span class="field-label">Owner</span>
      <input class="input" placeholder="team or person">
    </label>
  </div>
  <div class="table-toolbar-end">
    <button class="btn btn-sm">Clear</button>
    <button class="btn btn-sm btn-primary">Apply</button>
  </div>
</div>
<div class="table-responsive">...</div>
<div class="table-footer">
  <span class="table-count">Showing 1-2 of 24</span>
  <div class="pagination">
    <button class="btn btn-sm" disabled>Previous</button>
    <span class="pagination-page">Page 1 of 12</span>
    <button class="btn btn-sm">Next</button>
  </div>
</div>
```

`.pagination` is only a flex row - the controls are ordinary `.btn`s, so a page
picker or a page-size select drops in the same slot.

## Forms

```html
<div class="field">
  <label class="field-label" for="name">Display name</label>
  <input class="input" id="name">
  <span class="field-hint">Shown in the header.</span>
</div>

<div class="field">
  <label class="field-label" for="note">Note</label>
  <textarea class="textarea" id="note" rows="2"></textarea>
  <span class="field-error">This field is required.</span>
</div>

<div class="field-row">
  <div class="field"><select class="select">...</select></div>
  <div class="field"><input class="input"></div>
</div>

<label class="checkbox-row"><input type="checkbox"> Notify on failure</label>

<label class="toggle">
  <input type="checkbox" checked><span class="toggle-slider"></span>
</label>

<div class="form-section">
  <div class="form-section-head">
    <span class="form-section-title">General</span>
    <button class="btn btn-sm">Add</button>
  </div>
  ...
</div>

<div class="form-actions">
  <button class="btn btn-primary">Save</button>
  <button class="btn">Cancel</button>
</div>
```

`.field-row` puts fields side by side and wraps; each field grows from 12rem.
`.select` draws its own caret and must not be given a background image.
Add `.select--sm` for a compact picker in a toolbar row - it matches `.btn-sm`
and `.typeahead--sm` (1.4rem).

A `.status-badge` can be a control: add `.status-badge--action` (or put it in
`.chrome-actions`) and it takes the header-action metrics - same height and font
size as the buttons beside it - while keeping its state colours. Use it for a
pill that opens a page or filters a list.

## Dropdown

```html
<div class="dropdown">
  <button class="btn dropdown-toggle" data-dropdown-toggle aria-expanded="false" aria-haspopup="true">
    Actions
  </button>
  <div class="dropdown-menu">
    <span class="dropdown-label">Record</span>
    <button class="dropdown-item">Open</button>
    <button class="dropdown-item is-active">Duplicate</button>
    <div class="dropdown-sep"></div>
    <button class="dropdown-item">Delete <span class="badge danger">!</span></button>
  </div>
</div>
```

Right aligned by default; `.dropdown-menu--left` aligns to the left edge.
`.dropdown-menu--scroll` caps the panel at 60vh and scrolls it - use it for a
list that can grow (models, sessions). State is `.is-open` on the `.dropdown`
element.

A `.dropdown` closes on the next click, which is wrong for a form control. For
checkbox lists - column pickers, multi-select filters - use the `<details>` menu
instead: it stays open while you tick boxes, is CSS-only, and `aurora.js` closes
it on an outside click or Escape.

```html
<details class="menu menu--right">
  <summary class="btn btn-sm">Columns</summary>
  <div class="menu-panel">
    <label class="menu-item"><input type="checkbox" checked> Name</label>
    <label class="menu-item"><input type="checkbox"> Owner</label>
  </div>
</details>
```

`.menu--right` aligns the panel to the right edge; `.menu-panel` scrolls at
60vh.

## Typeahead

```html
<div class="typeahead" data-typeahead>
  <div class="typeahead-control">
    <input class="typeahead-input" placeholder="Job name">
  </div>
  <div class="typeahead-menu" role="listbox">
    <button type="button" class="typeahead-option">nightly-backup</button>
    <button type="button" class="typeahead-option" data-value="42">digest-mailer</button>
  </div>
</div>
```

Options are the `.typeahead-option` children - their text is the value unless
`data-value` overrides it. Typing filters them, values are matched
case-insensitively, arrow keys move `.is-active`, Enter picks, Escape closes,
an outside click closes. A pick sets the input text and `data-value` on the
`.typeahead` root and fires `typeahead:change`.

Add `.typeahead--sm` for a compact picker in a toolbar or a table cell (smaller
control, input and options). The menu is always at least as wide as the control
and grows to its content up to `min(90vw, 26rem)`, so a narrow control still
shows whole labels; a label wraps with its own line-height and the hint stays on
the last line.

As a picker: once an option is picked the input carries its label, so focusing
again lists every option and selects the label - typing replaces it instead of
filtering the label. Leaving the field without a pick puts the label back.

The menu is rebuilt whenever the list filters, so handlers bound to the option
elements are gone by the time a click lands - read the pick from the `root`
element instead (`root.dataset.value` plus the `typeahead:change` event, whose
detail carries `values` and `labels`).

Multi-select, options fetched from an endpoint:

```html
<div class="typeahead" data-typeahead data-multi
     data-typeahead-name="jobs"        <!-- hidden inputs for form posts -->
     data-typeahead-min="1"            <!-- characters before the first fetch -->
     data-typeahead-param="filter"     <!-- query param name, default q -->
     data-typeahead-url="/api/jobs">   <!-- GET /api/jobs?filter=<value> -->
  <div class="typeahead-control"><input class="typeahead-input"></div>
  <div class="typeahead-menu" role="listbox"></div>
</div>
```

`data-multi` renders picks as removable `.typeahead-token` chips
(`.typeahead-token-label` + a `.typeahead-token-remove` button; click a selected
option or its `x` to remove, Backspace removes the last). `.is-selected` marks a
picked option, `.typeahead-empty` carries a note ("No matches") and
`.typeahead-option-hint` is the trailing grey text inside an option (a pick takes
the option's own text, never the hint).
`typeahead:change` carries `detail.values` and `detail.labels`. The URL response
may be an array of strings, of objects, or `{items: [...]}`; map the field names
with `data-typeahead-value` / `data-typeahead-label` (defaults `value` / `label`).

Backend filtering: the input's current value goes out as the
`data-typeahead-param` query parameter (`q` by default), 150 ms after the last
keystroke, and only once `data-typeahead-min` characters are typed. The menu shows
`.typeahead-loading` with a `.spinner` while the request is open and the root
carries `aria-busy`; a new search, Escape or closing the menu aborts the request it
replaced, so only the last answer is ever rendered.

The fetch helper is exposed for other uses:

```js
const options = await aurora.typeaheadLoad('/api/jobs', { query: 'api', param: 'filter' });
// [{ value: 'api-gateway', label: 'api-gateway' }, ...]
```

`aurora.typeahead(el)` returns the instance for anything imperative
(`open(bool)`, `pick(option)`, `selected` Map).

Inputs get `autocapitalize="off"`: mobile keyboards must not capitalise values
behind the user's back (hosts, tags, names). A field that wants sentence
capitalisation asks for it itself:

```html
<input class="input" autocapitalize="sentences">
```

## Tabs

```html
<div class="tabs" data-tabs>
  <button class="tab is-active" aria-selected="true">Info</button>
  <button class="tab" aria-selected="false">Chart</button>
</div>

<div class="tabs tabs--pills" data-tabs>...</div>
```

The chrome's primary navigation uses `.chrome-tab` instead - same look, but it
belongs to the frame, not to page content.

## Lists

```html
<ul class="list">
  <li class="list-item">
    <span class="connection-dot dot-green"></span>
    <span class="list-item-main">
      <span class="list-item-title">api-gateway</span>
      <span class="list-item-meta">running</span>
    </span>
    <span class="list-item-actions"><button class="btn btn-sm">Open</button></span>
  </li>
</ul>

<div class="sortable-list">
  <div class="sortable-list-item">
    <span class="sortable-list-drag-handle" aria-hidden="true">&#8942;&#8942;</span>
    <input class="sortable-list-input" value="/work/alpha">
    <button class="sortable-list-remove" aria-label="Remove">&times;</button>
  </div>
</div>

<div class="sortable-list-add">
  <input class="sortable-list-input" placeholder="Add a path">
  <button class="btn btn-sm">Add</button>
</div>
```

Drag-and-drop is app behaviour; the library styles `.dragging` and `.drag-over`.
`.list-item.is-active` (or `aria-selected="true"`) marks the selected row.

A row that is itself a control is a `<button>` (or `<a>`) with `.list-item`: it
keeps the row look and gets a hover state, no UA chrome. A row whose content
runs below the header line (a diff, a log tail) gets `.list-item--stack`:

```html
<ul class="list">
  <li class="list-item list-item--stack">
    <button type="button" class="list-item-main">
      <span class="row">
        <span class="badge warning">modified</span>
        <span class="mono muted truncate">edit</span>
        <span class="list-item-meta row-end">14:02</span>
      </span>
    </button>
    <div class="pre">- old line
+ new line</div>
  </li>
</ul>
```

## Toolbars

A row of controls above a panel or list - a search field left, actions right.
`.table-toolbar` is the table-sized variant (labelled fields, bottom border,
stacked on mobile); `.toolbar` stays one light row:

```html
<div class="toolbar">
  <input class="input input--sm grow" type="search" placeholder="Search.." aria-label="Search">
  <span class="muted">12</span>
  <span class="toolbar-end"><button class="btn btn-sm">Refresh</button></span>
</div>
```

`.input--sm` is the compact field for such rows (matches `.btn-sm` and
`.select--sm`).

## Modal

```html
<button class="btn btn-primary" data-modal-open="my-modal">Open</button>

<div class="modal-overlay" id="my-modal">
  <div class="modal modal-sm">
    <div class="modal-header">
      <h3>Delete job</h3>
      <button class="modal-close" data-modal-close aria-label="Close">&times;</button>
    </div>
    <div class="modal-body">...</div>
    <div class="modal-footer">
      <button class="btn" data-modal-close>Cancel</button>
      <button class="btn btn-danger">Delete</button>
    </div>
  </div>
</div>
```

Sizes: `.modal-sm` (360px), default (500px), `.modal-lg` (720px), `.modal-xl`
(1000px). The overlay is `display: none` until `.open`; `aurora.js` also locks
body scroll, closes on overlay click and Escape.

### Full screen

`data-fullscreen` on the dialog opts into a header toggle (injected by
`aurora.js`, next to the close button) that switches `.is-fullscreen` on the
dialog: `position: fixed; inset: 0`, no max size, no radius. Closing the dialog
restores its normal size; a toggle's label and `aria-pressed` follow the state.

```html
<div class="modal modal-xl" data-fullscreen>
  <div class="modal-header"><h3>Diagram</h3>
    <button class="modal-close" data-modal-close aria-label="Close">&times;</button>
  </div>
  ...
</div>
```

Dialogs rendered after page load (React and friends) need one call after mount:
`aurora.mountModals(root)` — it is idempotent and only touches dialogs marked
`data-fullscreen`.

## Chips, alerts, small pieces

```html
<span class="chip">react <button class="chip-x" aria-label="Remove">&times;</button></span>
<div class="chip-list">...</div>

<div class="alert success">Settings saved.</div>

<div class="alert danger">
  <span class="alert-icon" data-icon="danger" aria-hidden="true"></span>
  <div class="alert-body">
    <span class="alert-title">Provider unreachable</span>
    Webhook delivery failed three times. Retrying in 30 s.
  </div>
</div>

<span class="spinner"></span>
<span class="spinner spinner--lg"></span>
<div class="loading-block"><span class="spinner spinner--lg"></span>Loading...</div>
<div class="empty">Nothing here yet.</div>

<span data-tooltip="Appears on hover">hover me</span>
<span class="divider"></span>            <!-- vertical rule, stretches -->
<span class="divider divider--horizontal"></span>
<code>npm run build</code>
<pre class="pre">...</pre>
<span class="kbd">Esc</span>
```

Anything with `data-tooltip` shows a tooltip on hover or keyboard focus.
aurora.js keeps one fixed element for it, so a scrolling rail or pane cannot
clip it: the tooltip is clamped into the viewport and flips above the host when
there is no room below. No class is needed; `.tooltip-host` is a no-op kept for
old markup.

`.empty` centers italic muted text. `.pre` wraps long lines
(`white-space: pre-wrap`) and never scrolls on its own — the page scrolls.

### Alert and toast anatomy

Both take the same three parts: an icon, a title, and a body. `.alert-icon` /
`.toast-icon` is a `currentColor` mask, so `data-icon="success|danger|warning|info"`
draws the severity glyph; put any inline `<svg>` in the span instead for a
custom one. The icon is the first child, `.alert-body` the second (`.alert` turns
into a two-column grid only when an icon is present), `.alert-title` /
`.toast-title` is the bold line above the body text.

## Toast

```js
aurora.toast('Backup complete', { variant: 'success', title: 'Job saved' });
aurora.toast('Kept until dismissed.', { variant: 'info', timeout: 0 });
aurora.toast('Syncing 1 204 of 3 000');                 // no variant, no icon
```

The first call creates `.toast-stack` (fixed bottom-right,
`aria-live="polite"`, `--a-z-toast`) and appends `.toast` elements with a
`.toast-body`. Variants `success|danger|warning|info` tint the whole toast, the
same fills `.alert` uses, and add `.toast-icon` with that variant's glyph;
`icon: false` drops it, `title` becomes a `.toast-title` above the message.
Every toast carries a `.toast-close`; `timeout: 0` disables the auto-dismiss. A
dismissing toast gets `.is-hiding` for the 0.18s out animation before it is
removed. The stack is
`pointer-events: none`, so the page underneath stays usable; only the toasts
themselves take clicks. `aurora.toast()` returns the element.

`.toast-stack--top-center` moves the stack to the top centre, for a notice the
user reads while the page has no content of its own yet — a loading state — rather
than a corner notice they can ignore:

```html
<div class="toast-stack toast-stack--top-center">
  <div class="toast info" role="status" aria-live="polite">
    <span class="spinner"></span>
    <span class="toast-body">Creating new session…</span>
  </div>
</div>
```

Written as markup it survives re-renders (the app owns it); `aurora.toast()`
still uses the bottom-right corner.

## Timeline

```html
<ol class="timeline">
  <li class="timeline-item success">
    <div class="timeline-head">
      <span class="timeline-title">Acknowledged</span>
      <span class="timeline-time">12:04</span>
    </div>
    <p class="timeline-body">ops@example - on it.</p>
  </li>
  <li class="timeline-item">...</li>
</ol>
```

An ordered event history: dot as a pseudo element, connector drawn down to the
next item, `.timeline-time` pushed to the right edge. Item variants use the
usual names: `success|danger|warning|info|accent`.

## Breadcrumbs

```html
<nav class="crumbs" aria-label="Breadcrumb">
  <a href="/repositories">repositories</a>
  <a href="/repositories/maven-central">maven-central</a>
  <span aria-current="page">lib 1.4.2</span>
</nav>
```

Slashes are pseudo elements on every item but the first, so the markup stays a
plain row of links. In the chrome it belongs in the context row (above the
title, or in place of the description).

## Copy button

```html
<button class="btn btn-sm" data-copy="npm i aurora">Copy</button>
<button class="btn btn-sm" data-copy data-copy-target="#permalink">Copy link</button>
<code id="permalink">https://example.org/alerts/4711</code>
```

`aurora.js` writes `[data-copy]`'s value (or the text of `[data-copy-target]`)
to the clipboard, swaps the label to `data-copied-label` (default "Copied") and
marks the button `.is-copied` for 1.5s.

## Utilities

| Class | Effect |
| --- | --- |
| `.row` | flex row, centered, gap |
| `.row--fields` | `.row` for labelled fields plus trailing controls (a button, a bare `.checkbox-row`): bottom-aligned so the controls share the inputs' line, wrapping |
| `.row-end` | `margin-left: auto` (push to the row end) |
| `.stack`, `.stack-lg` | flex column with small / large gap |
| `.grow` | `flex: 1; min-width: 0; min-height: 0` |
| `.truncate` | ellipsis, no wrap |
| `.mono`, `.muted`, `.faint` | monospace font (beats `.input`/`.textarea`/`.select`) / muted / faint text |
| `.eyebrow` | small uppercase section label |
| `.text-default`, `.text-muted|faint`, `.text-success|danger|warning|info|live` | text colour |
| `.bg-default`, `.bg-success|danger|warning|info|live` | state tint as background **plus** its text colour, so the element is readable on its own |
| `.border-default`, `.border-success|danger|warning|info|live` | 1px solid border in the state palette (`default` uses `--c-border-2`, `live` the amber token) |
| `.empty`, `.empty--panel` | ASCII/plain "nothing here" line, or a centred panel version that takes the leftover space and can hold an icon |
| `.visually-hidden` | screen-reader only |
| `.btn-group.btn-group--vertical` | stacked buttons |

## Icons

Font Awesome Free ships with the library - the solid face only, no CDN, no extra
package for the consumer:

```html
<link rel="stylesheet" href="@randomcodemonkey/aurora/fontawesome.css">
<i class="fa-solid fa-bars" aria-hidden="true"></i>
```

Font Awesome is the preferred icon set: use these `<i>` icons rather than
unicode glyphs, emoji or inline SVG. Icons are `aria-hidden="true"`; if the icon
is the only content of a button, give the button an `aria-label`. Icon size follows `font-size` (icons are
`1em`), so a button that already sets a font size needs no icon rule. Reach for
`fa-bars`, `fa-xmark`, `fa-chevron-down`, `fa-magnifying-glass`, `fa-thumbtack`,
`fa-check`, `fa-circle-info` rather than drawing an SVG.

Font Awesome draws on the baseline, which puts a glyph's ink about `0.09em` below
the middle of a flex row. Icons placed straight inside a control (`.btn`,
`.chrome-action`, `.chrome-tab`, `.chrome-subnav-item`, `.dropdown-item`,
`.menu-item`, `.typeahead-option`, `.tab`) are nudged back up for you - do not add
your own `margin-top` or `vertical-align` to an icon. Toolbar rows and tabs also
set a tight `line-height` (1.2) for the same reason: a flex row centres the line
box, and the inherited 1.5 leading leaves a label without descenders visibly
above the middle.
