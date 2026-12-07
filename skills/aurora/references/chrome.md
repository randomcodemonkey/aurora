# Chrome - the application frame

The chrome is the outer shell of every page, top to bottom:

1. **Header** - brand and global actions. Transparent, no border.
2. **Context** - the current page: title, a few words of description, and
   page-level actions.
3. **Primary navigation** - tabs, or a sidebar (nav mode 2).
4. **Content** - the page sheet, which fills the remaining height.
5. **Footer** - at the end of the page, not pinned.

The frame is at least the viewport tall and the whole page scrolls. The rows are
separated by small margins, not borders: the themed page image shows in the
gaps. The content sheet fills the width, with the same small margin at the sides
as at the bottom. Every bar background is a theme variable (see `themes.md`).

## DOM

```html
<div class="chrome">                         <!-- add chrome--sidebar for nav mode 2 -->
  <div class="chrome-mobilebar">             <!-- mobile only -->
    <button class="chrome-menu-btn" data-chrome-toggle aria-label="Open menu" aria-expanded="false">&#9776;</button>
    <span class="chrome-mobilebar-title">Nimbus</span>
  </div>

  <div class="chrome-top">                   <!-- becomes the mobile drawer -->
    <header class="chrome-header">
      <button class="chrome-drawer-close" data-chrome-close aria-label="Close menu">&times;</button>
      <a class="chrome-brand" href="/">
        <img class="chrome-logo" src="logo.svg" alt="">
        <span class="chrome-brand-text">Nimbus</span>
        <span class="chrome-brand-sub">console</span>     <!-- optional -->
      </a>
      <div class="chrome-actions">
        <a class="chrome-action" href="/docs">Docs</a>
        <button class="chrome-action chrome-action--icon" aria-label="Search">...</button>
        <div class="dropdown">
          <button class="chrome-action dropdown-toggle" data-dropdown-toggle aria-expanded="false">Account</button>
          <div class="dropdown-menu">...</div>
        </div>
        <span class="badge warning">3</span>
      </div>
    </header>

    <div class="chrome-nav-region">           <!-- context + nav; both leave it on desktop -->
      <div class="chrome-context">
        <div class="chrome-context-main">
          <h1 class="chrome-context-title">Overview</h1>
          <p class="chrome-context-desc">Workspace and running jobs</p>
        </div>
        <div class="chrome-context-actions">
          <button class="chrome-action">Refresh</button>
        </div>
      </div>

      <nav class="chrome-nav" aria-label="Primary">
        <a class="chrome-tab" href="/" aria-current="page">Overview</a>
        <a class="chrome-tab" href="/jobs">Jobs <span class="badge">12</span></a>
      </nav>
    </div>
  </div>

  <main class="chrome-main">
    <div class="chrome-content">...page...</div>
  </main>

  <footer class="chrome-footer">
    <span>Nimbus console</span>
    <span class="chrome-footer-end">v1.4.0</span>
  </footer>

  <div class="chrome-scrim" data-chrome-close></div>
</div>
```

`.chrome-top` and `.chrome-nav-region` are `display: contents` on desktop, so
their children are the grid rows. They exist for the drawer (stacking); in
sidebar mode the header unpacks too, so the brand, the context title/description
and the header actions become one top row and the context actions join the rail.

## Rows and backgrounds

| Row | Element | Background variable | Default |
| --- | --- | --- | --- |
| Header | `.chrome-header` | `--c-header-bg` | `transparent`, no border |
| Context | `.chrome-context` | `--c-context-bg` | subtle translucent, rounded |
| Primary nav | `.chrome-nav` | `--c-nav-bg` | subtle translucent, rounded |
| Content sheet | `.chrome-content` | `--c-content-bg` | semi-opaque, borderless, rounded |
| Footer | `.chrome-footer` | `--c-footer-bg` | transparent |

Grid rows are `auto / auto / auto / minmax(0,1fr) / auto` (header, context, nav,
content, footer). The gaps between the context, nav and content come from small
margins: 1.25rem beside the context, the nav and the content sheet, `--a-space-1`
above the context and the nav, and `--a-space-2` below the content sheet. That is
the "border": the page image showing between two translucent surfaces. The sheet
itself has no border; a consumer that wants one can add it on `.chrome-content`.

## Header

- One flex row, `align-items: center`: `.chrome-brand` at the start,
  `.chrome-actions` at the end.
- Transparent and borderless by default, so the page image runs behind it.
- Action items are compact translucent buttons (`.chrome-action`): button
  radius, `--c-hover-tint-2` background, `--a-fs-lg` label, no underline for
  links. `.chrome-action--icon` is square; `.is-active` / `aria-current` mark a
  state, and an open dropdown (`.dropdown.is-open > .dropdown-toggle`) keeps its
  button highlighted.
- A badge inside `.chrome-actions` is vertically centered.

## Pinned frame

`.chrome` is a page: it is at least the viewport tall and the whole document
scrolls. Apps that own an inner scroll area - a chat log with a fixed input, a
split view with its own panes - use `.chrome--pinned` instead:

```html
<div class="chrome chrome--pinned">
```

The frame is `height: 100%` through the `html` -> `body` -> (your mount node)
percentage chain - the base stylesheet makes `html` and `body` full height, so
give your mount node `height: 100%` too. Neither the frame nor the content sheet
scrolls, the app's own region inside the sheet does. Viewport units are wrong
here: iOS positions `100dvh` and `position: fixed` boxes inside the safe area, so
a frame sized that way stops short of the screen edge (a band at the bottom) and
the overflowing document scrolls the bar out of view. Percentage heights follow
the real page box. `.chrome-content` becomes a flex column that fills the
remaining height, so the app's root inside it can use `flex: 1; min-height: 0`.

## Keeping header actions in the mobile bar

By default a phone shows only `.chrome-mobilebar` (menu button + title); header,
context and nav travel together in the drawer. When the header actions are
compact enough to earn their place in the bar - a status pill, a menu button -
opt in with `.chrome--mobile-header`:

```html
<div class="chrome chrome--mobile-header">
  <div class="chrome-top">
    <header class="chrome-header">
      <button class="chrome-menu-btn" data-chrome-toggle aria-label="Open menu">&#9776;</button>
      <a class="chrome-brand" href="/">...</a>
      <span class="chrome-bar-title">Workspace / jobs</span>  <!-- truncates -->
      <div class="chrome-actions">
        <span class="status-badge status-connected">Idle</span>
        <div class="dropdown">...</div>
      </div>
    </header>

    <div class="chrome-nav-region">            <!-- the drawer, below the bar -->
      <button class="chrome-drawer-close" data-chrome-close aria-label="Close menu">&times;</button>
      <div class="chrome-context">...</div>
      <nav class="chrome-nav">...</nav>
    </div>
  </div>

  <main class="chrome-main">...</main>
</div>
```

- `.chrome-mobilebar` is not used in this mode (the header is the bar): the menu
  toggle lives in `.chrome-actions`. The drawer keeps no close button of its own
  - the bar's toggle sits right above it and closes it, so `.chrome-drawer-close`
  is hidden here rather than spending a row inside the drawer.
- `.chrome-bar-title` is the context text in the bar. It is a flex item that
  ellipsizes: it gives up width first, so the actions stay visible however long
  the title is. Above the breakpoint it is `display: none` - the context row
  carries the title there.
- The bar keeps its actions as a row of compact buttons; a dropdown opened from
  the bar floats like it does on desktop. Only dropdowns inside the drawer open
  inline.
- The drawer and its scrim start below the bar (`--a-header-height`), so the
  actions stay usable while it is open.
- The brand shrinks to its logo (`.chrome-brand-text` hidden): the bar title is
  the title in this mode.

## Context row

Three sections:

- `.chrome-context-title` - the primary context (page, workspace, record). One
  line, ellipsized in the row.
- `.chrome-context-desc` - a few words at most, smaller than the title and
  muted. It sits beside the title, baseline aligned, and ellipsizes first.
- `.chrome-context-actions` - same button vocabulary as the header, aligned to
  the end.

In nav mode 2 (`.chrome--sidebar`) the title and the description ride the top
row instead of getting a band of their own: the brand, then the title, then the
description, then the header actions, all at the height of
`--a-header-height`. There is no bar look there - transparent, no padding of its
own, one small inset from the rail's edge. The description takes the leftover
width, so it ellipsizes long before the header actions.

The context actions stay in the rail, above the tabs, as they always did: a
vertical stack one step smaller, inset by the rail's padding, spaced by
`--a-context-actions-gap`, with a rule under it (an empty actions container
renders nothing). A `.dropdown` in the band fills it like a button, label
ellipsized. The band sits one level above the tabs in the rail's stacking order,
so a menu opened from it (a picker, a menu) covers the tabs instead of losing
the click to them. On mobile the whole context
moves into the drawer between the header items and the nav tabs, where it
stacks.

A `.crumbs` row fits above the title (or in place of the description) when the
page sits somewhere in a path.

## Primary navigation

`.chrome-tab` items inside `.chrome-nav`. Mark the current one with
`aria-current="page"` (or `.is-active`). The bar is a rounded, translucent
surface with a small gap to its neighbours. The active marker is a 2px accent
rule drawn as a pseudo element along the bottom edge, so it never shifts the
label - the text stays vertically centred in the tab.

In sidebar mode the same tabs render as a vertical rail, with the same accent
rule on the left edge of the active item. The rail is `--a-nav-width` wide
(12.5rem by default) and resizable: `aurora.js` appends a `.chrome-nav-resizer`
to the frame that drags the right border (pointer, or arrow keys / Home on the
handle) between 180 and 480 px and remembers the width in
`localStorage['aurora-nav-width']`. Labels that no longer fit truncate with an
ellipsis rather than running into the rail edge. The rail column is painted for
the whole page height (`--c-sidebar-bg` plus a right border), and `.chrome-nav`
is pinned to the viewport and scrolls its own tabs when they overflow. The
footer sits in the content column, so it never runs under the rail.

## Second-level navigation (sidebar only)

A tab that owns child pages becomes a group:

```html
<nav class="chrome-nav" aria-label="Primary">
  <a class="chrome-tab" href="/">Overview</a>
  <div class="chrome-nav-group is-open">
    <a class="chrome-tab is-active" href="/settings">Settings</a>
    <div class="chrome-subnav">
      <a class="chrome-subnav-item" href="/settings/general">General</a>
      <a class="chrome-subnav-item" href="/settings/integrations"
         aria-current="page">Integrations</a>
    </div>
  </div>
</nav>
```

A tab or sub-item that carries other elements (a status dot, an icon, row
actions) lays them out in a row instead of relying on the bare-text block
ellipsis; put the label in `.chrome-tab-text` so it is the part that truncates:

```html
<button class="chrome-subnav-item" aria-current="page">
  <span class="connection-dot"></span>
  <span class="chrome-tab-text">worker-a</span>
</button>
```

The children show only where the navigation is vertical: in sidebar mode and in
the mobile drawer. A group opens when it carries `.is-open` **or** when the
current page is inside it (`.is-active` / `aria-current="page"` on the tab or on
one of its `.chrome-subnav-item`s), so the state usually needs no JavaScript.

In tabs mode the group dissolves into the row (`display: contents`) and
`.chrome-subnav` stays `display: none`: the tab bar is one level deep. A page
that lives at the second level is therefore **unreachable** in tabs mode - keep
those pages as top-level tabs, link them from the page itself, or use the
sidebar.

## Content and footer

- `.chrome-main`: the page area; it grows with the content and the document
  scrolls. Its padding holds the gaps around the sheet.
- `body.is-resizing` is set while a rail is dragged: `col-resize` cursor and no
  text selection.
- `.chrome-content--scroll`: let the sheet itself scroll. Use it for document
  views (a list of cards, a settings page) inside a pinned frame - the card
  grows and the whole sheet scrolls, so nothing is clipped at the fold. Panes
  that scroll inside themselves (a chat transcript, a split editor, a table
  with a pinned header) leave it off.
- `.chrome-content`: the sheet, full width inside the frame margins, rounded
  surface with vertical gaps and **no padding**. What sits in it owns its own
  edges: a card, a table or a pane fills the sheet edge to edge, so a view needs
  no negative margins and the sheet is never a second frame. Loose content (a
  heading over cards, a form) adds its own padding.
- `.chrome-footer`: flex row that wraps; `.chrome-footer-end` pushes an item
  right. Just text: no border, no background. Not pinned: it sits after the
  content and is reached by scrolling.

### Pinned header (opt-in)

`.chrome--sticky-header` pins the header while the page scrolls and gives it
`--c-nav-bg` + a backdrop blur, so content can pass underneath it. In sidebar
mode the rail then starts below the header:

```html
<div class="chrome chrome--sidebar chrome--sticky-header">...</div>
```

## Mobile (< 768px)

Both nav modes collapse into one drawer (`.chrome-top`), in this order: header
items, context, primary tabs. The drawer scrolls its own content: its sections
keep their natural height (they never shrink to fit), so a long menu scrolls
instead of overlapping. The slim `.chrome-mobilebar` stays sticky so the
drawer can always be reopened. Dropdowns inside the drawer open inline, full
width. The context is not constrained by the rail width: its title and
description wrap, and its actions become full-width rows.

A phone has no room to spare, so the frame margins drop to `--a-space-1` beside
and below the sheet.

### Full screen on a phone (iOS standalone)

Do not ask for `viewport-fit=cover` in a standalone web app:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

With cover, iOS lifts the page under the status bar but keeps the page height at
screen-minus-status-bar, so the bottom 59px of the screen is outside the page and
shows the page background as an empty band - the app looks short. Without it the
page box is the area below the status bar down to the home indicator edge, which
is what the frame should fill.

The frame therefore takes its height from the percentage chain (`html`, `body`
and your mount node at `100%`), never from `100dvh` or a fixed box: on iOS those
report the *safe* area, so the frame ends short of the screen edge and the
overflowing document scrolls the bar out of view. With a percentage height the
frame is the page box itself, so the bar cannot move, no safe-area padding is
needed anywhere, and the app's own region inside the sheet is the only scroll
area.

In landscape without cover the page is inset by the notch, so nothing pads for
it. A landscape phone can therefore fall just under the 768px breakpoint; write
mobile breakpoints that tolerate that, or accept the mobile layout there.

The 4px mobile frame margin keeps a sliver of the theme image visible.

## Login page

A standalone page without the app chrome: header and description centred above
the form box, both centred in the viewport, footer at the end.

```html
<div class="login">
  <main class="login-main">
    <header class="login-header">
      <h1 class="login-title">Sign in to Nimbus</h1>
      <p class="login-desc">Use your workspace account.</p>
    </header>
    <form class="card login-box">
      <div class="field">
        <label class="field-label" for="email">Email</label>
        <input class="input" id="email" type="email" autocomplete="username">
      </div>
      <div class="field">
        <label class="field-label" for="password">Password</label>
        <input class="input" id="password" type="password" autocomplete="current-password">
      </div>
      <label class="checkbox-row"><input type="checkbox" checked> Keep me signed in</label>
      <div class="login-actions">
        <button class="btn btn-primary btn-block">Sign in</button>
      </div>
      <p class="login-alt">No account yet? Ask your admin.</p>
    </form>
  </main>
  <footer class="chrome-footer">...</footer>
</div>
```

- `.login` is a `100dvh` column with a 1.25rem side margin and `.chrome-footer`
  as its last child, so the footer sits below the box.
- `.login-main` takes the remaining height and centres its children both ways:
  `.login-header` (title + description, text centred, 24rem max) over
  `.login-box`.
- `.login-box` is layout only - 20rem max, form rhythm, generous padding. Add
  `card` for the surface. `.login-actions` stacks the buttons full width,
  `.login-alt` is the small trailing note.
- Below 600px (its own breakpoint, earlier than the chrome's 768px) the box drops
  its max width and spans the page with a 1.25rem margin on each side. It keeps
  its natural height - header and box stay centred as a group, the footer still
  ends the page.

## Behaviour hooks (aurora.js)

| Attribute | Effect |
| --- | --- |
| `data-chrome-toggle` | toggles `.is-open` on the closest `.chrome` |
| `data-chrome-close` | closes the drawer (scrim, close button) |
| `data-dropdown-toggle` | toggles `.is-open` on the closest `.dropdown` |
| `data-modal-open="id"` / `data-modal-close` | open/close `#id.modal-overlay` |
| `data-tabs` | clicking a `.tab` inside moves `.is-active` + `aria-selected` |
| `data-demo-nav` | (catalog only) clicking a chrome tab moves the active state |
