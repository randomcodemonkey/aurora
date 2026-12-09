# Patterns

Patterns are compositions of the components. No extra CSS is required; the
markup below is the whole recipe.

## 0. Page header row

Title on the left, actions on the right. The strip is one control tall with or
without actions, so a page without any lines up with one that has them; it has
the container inset and the bottom margin built in. Inside a spaced container
(`.stack`, `.stack-lg`, `.chrome-content`) the bottom margin is dropped - the
gap already spaces the page.

```html
<div class="header-row">
  <h2 class="header-title">Stacks</h2>
  <div class="header-actions">
    <button class="btn btn-primary">New stack</button>
  </div>
</div>
```

## 1. Card dashboard

Side column of status cards next to one large work area. The column is
`.cards-column` (max `--a-cards-width`); the work area is a card that scrolls
inside the height it is given.

<div class="row" style="align-items: stretch">
  <div class="cards-column">
    <div class="card">
      <div class="card-header"><span class="card-title">Status</span></div>
      <div class="card-body">
        <div class="row">
          <span class="connection-dot dot-green"></span><span>connected</span>
        </div>
        <div class="stat-value stat-value--compact">3</div>
        <div class="stat-label">running jobs</div>
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <span class="card-title">Quota</span><span class="badge warning">80%</span>
      </div>
      <div class="card-body">
        <div class="progress-bar"><div class="progress-fill" style="width: 80%"></div></div>
      </div>
    </div>
  </div>

  <div class="card card--scroll grow">
    <div class="card-header"><span class="card-title">Editor</span></div>
    <div class="card-body">...</div>
  </div>
</div>
```

Mobile: the column stops being a column (`.cards-column` drops its max width)
and the work area follows. Give the wrapper `align-items: stretch` so both sides
are the same height on desktop.

## 2. Responsive record table

Desktop: a real table with right-aligned actions. Mobile: rows become cards.
The only rule is one `data-label` per cell, matching its column header.

```html
<div class="table-responsive">
  <table class="data-table">
    <thead>
      <tr><th>Task</th><th>State</th><th class="data-table-actions">Actions</th></tr>
    </thead>
    <tbody>
      <tr>
        <td data-label="Task">nightly-backup</td>
        <td data-label="State"><span class="badge success">on</span></td>
        <td data-label="Actions" class="data-table-actions">
          <button class="btn btn-sm">Run</button>
          <button class="btn btn-sm btn-danger">Stop</button>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

Inside a card, prefer `.card.card--flush` around the `.table-responsive` so the
table can run edge to edge.

## 3. Settings page with section rail

```html
<div class="page-split">
  <div class="page-split-side">
    <div class="page-nav">
      <button class="page-nav-item is-active">General</button>
      <button class="page-nav-item">Integrations</button>
      <button class="page-nav-item">Notifications</button>
    </div>
  </div>

  <div class="page-split-main">
    <div class="card">
      <div class="card-header">
        <span class="card-title">General</span>
        <div class="card-actions"><button class="btn btn-sm btn-primary">Save</button></div>
      </div>
      <div class="card-body">
        <div class="field">
          <label class="field-label" for="name">Display name</label>
          <input class="input" id="name">
        </div>
      </div>
    </div>
  </div>
</div>
```

`.page-nav-item` is a small panel: card surface (`--c-surface-2`), a border and
the muted text colour, brightening on hover; the active item takes `--c-border`
as its fill. The rail is sticky on desktop. Below 768px it becomes a row of pills; when the
pills do not fit, `aurora.js` hides the row and inserts a `.page-nav-collapsed`
dropdown carrying the same items, labelled with the active one (it scrolls at
60vh, so a long rail never runs off screen). Keep one `.card` per section so the
form keeps a single visual container. Switching which section is shown is app
logic - the rail only owns the active state (`.is-active` / `aria-current`).

## 4. Master / detail

```html
<div class="split-pane">
  <div class="split-pane-side">
    <ul class="list" style="padding: .5rem">
      <li class="list-item is-active">...</li>
      <li class="list-item">...</li>
    </ul>
  </div>
  <div class="split-pane-main">
    <pre class="pre">...</pre>
  </div>
</div>
```

Both panes scroll independently. The frame needs a bounded height: either
inside `.card--scroll`/`.chrome-main`, or with an explicit height. On mobile the
list stacks above the detail and is capped at 40% height.

## 5. Dialog form

```html
<button class="btn btn-primary" data-modal-open="task-modal">New task</button>

<div class="modal-overlay" id="task-modal">
  <div class="modal">
    <div class="modal-header">
      <h3>New task</h3>
      <button class="modal-close" data-modal-close aria-label="Close">&times;</button>
    </div>
    <div class="modal-body">
      <div class="form-section">
        <div class="field">
          <label class="field-label" for="t-name">Name</label>
          <input class="input" id="t-name">
        </div>
        <div class="field">
          <label class="field-label" for="t-cron">Schedule</label>
          <input class="input" id="t-cron" value="0 3 * * *">
          <span class="field-hint">Standard five-field cron.</span>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn" data-modal-close>Cancel</button>
      <button class="btn btn-primary">Create</button>
    </div>
  </div>
</div>
```

Cancel is a plain button that closes with `data-modal-close`; the primary
action is last. Use `.modal-body` for the scrolling part so the footer stays
pinned.

## 6. Editable list

```html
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

The library styles the row and its drag states (`.dragging`, `.drag-over`).
Implementing the drag itself is app behaviour, as is persisting the order.

## 7. Alerts and toasts

```html
<div class="alert danger">
  <span class="alert-icon" data-icon="danger" aria-hidden="true"></span>
  <div class="alert-body">
    <span class="alert-title">Provider unreachable</span>
    Webhook delivery failed three times. Retrying in 30 s.
  </div>
</div>
```

```js
aurora.toast('Webhook delivery failed after 3 retries.', {
  variant: 'danger',
  title: 'Provider unreachable',
});
```

Same anatomy, two slots. The icon names the severity, the title says what
happened, the body says what it means; put the detail in the body, never in the
title. `.alert` sits where the problem is - inside the card, form or page it
affects. A toast is for something that happened elsewhere: it stacks bottom-right,
stays out of the layout and must not carry the only copy of anything the user
needs, because it disappears.
