// Aurora A2UI renderer: A2UI component trees -> aurora markup in a DOM target.
// Re-renders a surface whenever an envelope touches it; input values live in
// the surface data model, so an agent update never loses state.

import {
  applyMessages,
  bindingPath,
  callFunction,
  checkFailures,
  createState,
  evaluate,
  getAtPath,
  isBinding,
  isCall,
  joinPath,
  setAtPath,
} from './protocol.js';

const el = (tag, cls) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
};

const txt = (value, ctx) => {
  const resolved = evaluate(value, ctx);
  return resolved == null ? '' : String(resolved);
};

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

const domId = (node, ctx, suffix = '') =>
  `a2ui-${String(ctx.surface.id).replace(/[^\w-]/g, '_')}-${String(node.id).replace(/[^\w-]/g, '_')}${suffix}`;

const BTN_VARIANT = {
  default: '',
  primary: 'btn-primary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  success: 'btn-success',
  warning: 'btn-warning',
  info: 'btn-info',
  chrome: 'chrome-action',
  'chrome-icon': 'chrome-action chrome-action--icon',
};

function applyCommon(node, element, ctx) {
  if (!element) return element;
  if (typeof node.weight === 'number' && Number.isFinite(node.weight)) element.style.flexGrow = String(node.weight);
  if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(element.tagName)) element.dataset.a2uiFocus = String(node.id);
  const a11y = node['@accessibility'] || node.accessibility;
  if (isObject(a11y)) {
    const label = txt(a11y.label, ctx);
    if (label) element.setAttribute('aria-label', label);
    const description = txt(a11y.description, ctx);
    if (description) element.setAttribute('aria-description', description);
    if (a11y.live) element.setAttribute('aria-live', a11y.live);
    if (evaluate(a11y.hidden, ctx)) element.setAttribute('aria-hidden', 'true');
  }
  return element;
}

function alignStyles(element, node) {
  const justify = { start: 'flex-start', center: 'center', end: 'flex-end', 'space-between': 'space-between' }[node.justify];
  const align = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' }[node.align];
  if (justify) element.style.justifyContent = justify;
  if (align) element.style.alignItems = align;
}

function variantValue(value) {
  return isObject(value) ? value.variant : undefined;
}

function cellLabel(value, ctx) {
  if (isObject(value)) {
    if (typeof value.label === 'string' || isBinding(value.label) || isCall(value.label)) return txt(value.label, ctx);
    if (value.text != null) return txt(value.text, ctx);
    return '';
  }
  return value == null ? '' : txt(value, ctx);
}

// ── builders ──
// Every builder receives (node, ctx) and returns an Element or null (Toast
// renders into the surface's toast stack). ctx:
//   { surface, data, scopePath, index, onAction, surfaceEl, rerender, validators }

export const BUILDERS = {
  Text(node, ctx) {
    const variant = node.variant || 'body';
    const content = txt(node.text, ctx);
    if (variant === 'h1' || variant === 'h2' || variant === 'h3') return Object.assign(document.createElement(variant), { textContent: content });
    if (variant === 'code') return Object.assign(el('code'), { textContent: content });
    if (variant === 'eyebrow') return Object.assign(el('span', 'eyebrow'), { textContent: txt(node.text, ctx) });
    if (variant === 'mono') return Object.assign(el('span', 'mono'), { textContent: txt(node.text, ctx) });
    if (variant === 'caption') return Object.assign(el('span', 'muted'), { textContent: txt(node.text, ctx) });
    return Object.assign(el('p'), { textContent: txt(node.text, ctx) });
  },

  Image(node, ctx) {
    const img = el('img');
    img.src = txt(node.url, ctx);
    img.alt = txt(node.description, ctx);
    if (node.fit) img.style.objectFit = node.fit;
    return img;
  },

  Icon(node, ctx) {
    const icon = el('i', `fa-solid fa-${String(txt(node.name, ctx)).trim()}`);
    icon.setAttribute('aria-hidden', 'true');
    return icon;
  },

  Row(node, ctx) {
    const row = el('div', 'row');
    alignStyles(row, node);
    row.append(...renderChildList(node.children, ctx));
    return row;
  },

  Column(node, ctx) {
    const column = el('div', node.gap === 'lg' ? 'stack-lg' : 'stack');
    alignStyles(column, node);
    column.append(...renderChildList(node.children, ctx));
    return column;
  },

  Grid(node, ctx) {
    const cls = { 2: 'grid-2', 3: 'grid-3', wide: 'grid-auto grid-auto--wide' }[node.columns] || 'grid-auto';
    const grid = el('div', cls);
    grid.append(...renderChildList(node.children, ctx));
    return grid;
  },

  List(node, ctx) {
    const horizontal = node.direction === 'horizontal';
    const list = el(horizontal ? 'div' : 'ul', horizontal ? 'row' : 'list');
    list.append(...renderChildList(node.children, ctx));
    return list;
  },

  ListItem(node, ctx) {
    const row = el('li', `list-item${node.active ? ' is-active' : ''}${node.children ? ' list-item--stack' : ''}`);
    const dot = node.dot ? el('span', `connection-dot dot-${node.dot}`) : null;
    if (dot) row.append(dot);

    const tag = node.href ? 'a' : node.action ? 'button' : 'span';
    const main = el(tag, 'list-item-main');
    if (tag === 'a') main.href = String(node.href);
    if (tag === 'button') main.type = 'button';
    main.append(el('span', 'list-item-title'));
    main.firstChild.textContent = txt(node.title, ctx);
    if (node.meta != null) main.append(Object.assign(el('span', 'list-item-meta'), { textContent: txt(node.meta, ctx) }));
    attachAction(main, node, ctx);
    row.append(main);

    if (node.badge != null || node.children) {
      const actions = el('span', 'list-item-actions');
      if (node.badge != null) actions.append(badgeEl(node.badge, node.badgeVariant, ctx));
      row.append(actions);
    }
    row.append(...renderChildList(node.children, ctx));
    return row;
  },

  Card(node, ctx) {
    const card = el('div', `card${node.variant && node.variant !== 'default' ? ` card-${node.variant}` : ''}${node.flush ? ' card--flush' : ''}${node.scroll ? ' card--scroll' : ''}`);
    if (node.title != null || node.actions || node.badge != null) {
      const header = el('div', 'card-header');
      const title = el('span', 'card-title');
      title.textContent = txt(node.title, ctx);
      if (node.badge != null) title.append(badgeEl(node.badge, node.badgeVariant, ctx));
      if (node.subtitle != null) title.append(Object.assign(el('span', 'card-subtitle'), { textContent: txt(node.subtitle, ctx) }));
      header.append(title);
      const actions = el('div', 'card-actions');
      actions.append(...renderChildList(node.actions, ctx));
      if (actions.childNodes.length) header.append(actions);
      card.append(header);
    }
    const body = el('div', 'card-body');
    body.append(...renderChildList(node.children, ctx));
    card.append(body);
    if (node.footer) {
      const footer = el('div', 'card-footer');
      footer.append(...renderChildList(node.footer, ctx));
      card.append(footer);
    }
    return card;
  },

  HeaderRow(node, ctx) {
    const row = el('div', 'header-row');
    row.append(Object.assign(el('h2', 'header-title'), { textContent: txt(node.title, ctx) }));
    const actions = el('div', 'header-actions');
    actions.append(...renderChildList(node.actions, ctx));
    row.append(actions);
    return row;
  },

  Stat(node, ctx) {
    const stack = el('div', 'stack');
    stack.append(Object.assign(el('div', `stat-value${node.compact ? ' stat-value--compact' : ''}`), { textContent: txt(node.value, ctx) }));
    if (node.label != null) stack.append(Object.assign(el('div', 'stat-label'), { textContent: txt(node.label, ctx) }));
    return stack;
  },

  Progress(node, ctx) {
    const value = Math.max(0, Math.min(100, Number(evaluate(node.value, ctx)) || 0));
    const bar = el('div', `progress-bar${node.thin ? ' progress-bar--thin' : ''}`);
    const fill = el('div', `progress-fill${node.variant && node.variant !== 'default' ? ` progress-fill--${node.variant}` : ''}`);
    fill.style.width = `${value}%`;
    bar.append(fill);
    return bar;
  },

  DetailRow(node, ctx) {
    const row = el('div', 'detail-row');
    row.append(Object.assign(el('span', 'detail-key'), { textContent: txt(node.key, ctx) }));
    row.append(Object.assign(el('span', 'detail-val'), { textContent: txt(node.value, ctx) }));
    return row;
  },

  Table(node, ctx) {
    const columns = evaluate(node.columns, ctx) || [];
    const rows = evaluate(node.rows, ctx);
    const list = Array.isArray(rows) ? rows : [];

    const wrap = el('div');
    if (node.toolbar) {
      const toolbar = el('div', 'table-toolbar');
      toolbar.append(...renderChildList(node.toolbar, ctx));
      wrap.append(toolbar);
    }
    const responsive = el('div', 'table-responsive');
    const table = el('table', 'data-table');
    const head = el('thead');
    const headRow = el('tr');
    for (const column of columns) headRow.append(Object.assign(el('th'), { textContent: txt(column.label, ctx) }));
    head.append(headRow);
    table.append(head);

    const body = el('tbody');
    if (!list.length) {
      const tr = el('tr');
      const td = el('td');
      td.colSpan = Math.max(1, columns.length);
      td.append(Object.assign(el('div', 'empty'), { textContent: txt(node.empty ?? 'Nothing here yet.', ctx) }));
      tr.append(td);
      body.append(tr);
    }
    for (const row of list) {
      const tr = el('tr');
      for (const column of columns) {
        const td = el('td', column.format === 'actions' ? 'data-table-actions' : '');
        td.dataset.label = txt(column.label, ctx);
        const value = row == null ? undefined : row[column.key];
        td.append(renderCell(value, column, node, ctx));
        tr.append(td);
      }
      body.append(tr);
    }
    table.append(body);
    responsive.append(table);
    wrap.append(responsive);
    if (node.footer) {
      const footer = el('div', 'table-footer');
      footer.append(...renderChildList(node.footer, ctx));
      wrap.append(footer);
    }
    return wrap;
  },

  Button(node, ctx) {
    const variant = node.variant || 'default';
    const chrome = variant === 'chrome' || variant === 'chrome-icon';
    const cls = [chrome ? '' : 'btn', BTN_VARIANT[variant] || '', node.size && node.size !== 'md' ? `btn-${node.size}` : '', node.block ? 'btn-block' : '']
      .filter(Boolean)
      .join(' ');
    const button = el(node.href ? 'a' : 'button', cls);
    if (node.href) button.href = String(node.href);
    else button.type = 'button';
    if (node.variant === 'chrome-icon') button.setAttribute('aria-label', txt(node.label, ctx));
    if (node.copy != null) button.dataset.copy = txt(node.copy, ctx);
    if (node.child) {
      const child = renderNode(node.child, ctx);
      if (child) button.append(child);
    } else {
      button.append(document.createTextNode(txt(node.label, ctx)));
    }
    attachAction(button, node, ctx);
    return button;
  },

  TextField(node, ctx) {
    const variant = node.variant || 'shortText';
    let control;
    if (variant === 'longText') {
      control = el('textarea', 'textarea');
      control.rows = 3;
    } else {
      control = el('input', 'input');
      control.type = { number: 'number', obscured: 'password', email: 'email' }[variant] || 'text';
    }
    const value = evaluate(node.value, ctx);
    control.value = value == null ? '' : String(value);
    if (node.placeholder != null) control.placeholder = txt(node.placeholder, ctx);
    control.addEventListener('input', () => {
      writeBinding(node.value, ctx, control.value);
      validateField(node, ctx, field, error, control);
    });
    const { field, error } = fieldShell(node, ctx, control);
    return field;
  },

  CheckBox(node, ctx) {
    const label = el('label', 'checkbox-row');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = !!evaluate(node.value, ctx);
    label.append(input, document.createTextNode(` ${txt(node.label, ctx)}`));
    input.addEventListener('change', () => writeBinding(node.value, ctx, input.checked));
    const holder = el('div');
    holder.append(label);
    return holder;
  },

  Toggle(node, ctx) {
    const row = el('div', 'row');
    const toggle = el('label', 'toggle');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = !!evaluate(node.value, ctx);
    toggle.append(input, el('span', 'toggle-slider'));
    input.addEventListener('change', () => writeBinding(node.value, ctx, input.checked));
    row.append(toggle);
    if (node.label != null) row.append(Object.assign(el('span'), { textContent: txt(node.label, ctx) }));
    return row;
  },

  ChoicePicker(node, ctx) {
    const options = evaluate(node.options, ctx) || [];
    const current = evaluate(node.value, ctx);
    const selected = new Set(node.multiple ? (Array.isArray(current) ? current : []) : [current]);
    const write = (values) => {
      writeBinding(node.value, ctx, node.multiple ? values : values[0]);
      validateField(node, ctx, field, error, null);
    };

    const { field, error } = fieldShell(node, ctx, el('div'), { noControl: true });
    field.querySelector('.field-label')?.remove();

    if (node.display === 'radio') {
      for (const option of options) {
        const label = el('label', 'checkbox-row');
        const input = el('input');
        input.type = node.multiple ? 'checkbox' : 'radio';
        input.name = domId(node, ctx, '-choice');
        input.checked = selected.has(option.value);
        if (input.type === 'checkbox') {
          input.addEventListener('change', () => {
            const next = new Set(selected);
            if (input.checked) next.add(option.value);
            else next.delete(option.value);
            write([...next]);
          });
        } else {
          input.addEventListener('change', () => write([option.value]));
        }
        label.append(input, document.createTextNode(` ${txt(option.label, ctx)}`));
        field.append(label);
      }
      if (node.label != null) field.prepend(Object.assign(el('span', 'field-label'), { textContent: txt(node.label, ctx) }));
      return field;
    }

    if (node.display === 'chips') {
      const group = el('div', 'btn-group');
      for (const option of options) {
        const active = selected.has(option.value);
        const button = Object.assign(el('button', `btn btn-sm${active ? ' btn-primary' : ''}`), {
          type: 'button',
          textContent: txt(option.label, ctx),
        });
        button.addEventListener('click', () => {
          if (node.multiple) {
            const next = new Set(selected);
            if (next.has(option.value)) next.delete(option.value);
            else next.add(option.value);
            write([...next]);
          } else {
            write([option.value]);
          }
        });
        group.append(button);
      }
      if (node.label != null) field.append(Object.assign(el('span', 'field-label'), { textContent: txt(node.label, ctx) }));
      field.append(group);
      return field;
    }

    const select = el('select', 'select');
    select.multiple = !!node.multiple;
    for (const option of options) {
      const entry = Object.assign(el('option'), { value: String(option.value), textContent: txt(option.label, ctx) });
      entry.selected = selected.has(option.value);
      select.append(entry);
    }
    select.addEventListener('change', () => write([...select.selectedOptions].map((o) => o.value)));
    if (node.label != null) field.prepend(Object.assign(el('label', 'field-label'), { textContent: txt(node.label, ctx), htmlFor: domId(node, ctx, '-select') }));
    select.id = domId(node, ctx, '-select');
    select.dataset.a2uiFocus = String(node.id);
    field.append(select);
    return field;
  },

  Slider(node, ctx) {
    const input = el('input', 'input');
    input.type = 'range';
    input.min = String(node.min ?? 0);
    input.max = String(node.max ?? 100);
    input.step = String(node.step ?? 1);
    const value = Number(evaluate(node.value, ctx));
    input.value = String(Number.isFinite(value) ? value : node.min ?? 0);
    input.addEventListener('input', () => writeBinding(node.value, ctx, Number(input.value)));
    const { field } = fieldShell(node, ctx, input);
    return field;
  },

  DateTimeInput(node, ctx) {
    const input = el('input', 'input');
    input.type = { time: 'time', datetime: 'datetime-local' }[node.variant] || 'date';
    input.value = txt(node.value, ctx);
    input.addEventListener('input', () => writeBinding(node.value, ctx, input.value));
    const { field } = fieldShell(node, ctx, input);
    return field;
  },

  Badge(node, ctx) {
    return badgeEl(node.label, node.variant, ctx, node.pulse);
  },

  Alert(node, ctx) {
    const variant = node.variant || 'info';
    const alert = el('div', `alert ${variant}`);
    const alertIcon = el('span', 'alert-icon');
    alertIcon.dataset.icon = variant;
    alertIcon.setAttribute('aria-hidden', 'true');
    alert.append(alertIcon);
    const body = el('div', 'alert-body');
    if (node.title != null) body.append(Object.assign(el('span', 'alert-title'), { textContent: txt(node.title, ctx) }));
    body.append(document.createTextNode(txt(node.text, ctx)));
    alert.append(body);
    return alert;
  },

  Toast(node, ctx) {
    let stack = ctx.surfaceEl.querySelector('.a2ui-toast-stack');
    if (!stack) {
      stack = el('div', 'toast-stack a2ui-toast-stack');
      stack.setAttribute('aria-live', 'polite');
      ctx.surfaceEl.append(stack);
    }
    const variant = node.variant || 'default';
    const toast = el('div', `toast${variant !== 'default' ? ` ${variant}` : ''}`);
    toast.setAttribute('role', 'status');
    if (variant !== 'default' && node.icon !== false) {
      const toastIcon = el('span', 'toast-icon');
      toastIcon.dataset.icon = variant;
      toastIcon.setAttribute('aria-hidden', 'true');
      toast.append(toastIcon);
    }
    const body = el('span', 'toast-body');
    if (node.title != null) body.append(Object.assign(el('span', 'toast-title'), { textContent: txt(node.title, ctx) }));
    body.append(document.createTextNode(txt(node.text, ctx)));
    toast.append(body);
    const close = Object.assign(el('button', 'toast-close'), { type: 'button', textContent: '×' });
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => toast.remove());
    toast.append(close);
    stack.append(toast);
    return null;
  },

  Spinner(node, ctx) {
    if (node.label != null) {
      const block = el('div', 'loading-block');
      block.append(el('span', `spinner${node.large ? ' spinner--lg' : ''}`), document.createTextNode(txt(node.label, ctx)));
      return block;
    }
    return el('span', `spinner${node.large ? ' spinner--lg' : ''}`);
  },

  Empty(node, ctx) {
    return Object.assign(el('div', 'empty'), { textContent: txt(node.text ?? 'Nothing here yet.', ctx) });
  },

  Divider(node) {
    return el('span', `divider${node.axis === 'vertical' ? '' : ' divider--horizontal'}`);
  },

  Tabs(node, ctx) {
    const tabs = evaluate(node.tabs, ctx) || [];
    const wrap = el('div', 'stack');
    const bar = el('div', `tabs${node.variant === 'pills' ? ' tabs--pills' : ''}`);
    const panels = el('div', 'stack');
    const buttons = [];
    const panes = [];
    tabs.forEach((tab, index) => {
      const button = Object.assign(el('button', `tab${index === 0 ? ' is-active' : ''}`), { type: 'button', textContent: txt(tab.title, ctx) });
      button.setAttribute('aria-selected', String(index === 0));
      const panel = el('div');
      if (index !== 0) panel.style.display = 'none';
      const child = renderNode(tab.child, ctx);
      if (child) panel.append(child);
      button.addEventListener('click', () => {
        buttons.forEach((b, i) => {
          b.classList.toggle('is-active', i === index);
          b.setAttribute('aria-selected', String(i === index));
          panes[i].style.display = i === index ? '' : 'none';
        });
      });
      buttons.push(button);
      panes.push(panel);
      bar.append(button);
      panels.append(panel);
    });
    wrap.append(bar, panels);
    return wrap;
  },

  Modal(node, ctx) {
    const host = el('div');
    host.style.display = 'contents';
    const id = domId(node, ctx, '-modal');
    const trigger = renderNode(node.trigger, ctx);
    if (trigger) {
      trigger.addEventListener('click', () => openModal(overlay, true));
      host.append(trigger);
    }
    const overlay = el('div', 'modal-overlay');
    overlay.id = id;
    const modal = el('div', `modal${node.size && node.size !== 'md' ? ` modal-${node.size}` : ''}`);
    const header = el('div', 'modal-header');
    header.append(Object.assign(el('h3'), { textContent: txt(node.title, ctx) }));
    const close = Object.assign(el('button', 'modal-close'), { type: 'button', textContent: '×' });
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => openModal(overlay, false));
    header.append(close);
    const body = el('div', 'modal-body');
    const content = renderNode(node.content, ctx);
    if (content) body.append(content);
    modal.append(header, body);
    if (node.footer) {
      const footer = el('div', 'modal-footer');
      footer.append(...renderChildList(node.footer, ctx));
      modal.append(footer);
    }
    overlay.append(modal);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) openModal(overlay, false);
    });
    host.append(overlay);
    return host;
  },

  Dropdown(node, ctx) {
    const dropdown = el('div', 'dropdown');
    const chrome = node.variant === 'chrome';
    const toggle = Object.assign(el('button', [chrome ? '' : 'btn', 'dropdown-toggle', BTN_VARIANT[node.variant] || ''].filter(Boolean).join(' ')), {
      type: 'button',
      textContent: txt(node.label, ctx),
    });
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-haspopup', 'true');
    toggle.addEventListener('click', () => {
      const open = !dropdown.classList.contains('is-open');
      closeDropdowns(ctx.surfaceEl);
      dropdown.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    const menu = el('div', `dropdown-menu${node.left ? ' dropdown-menu--left' : ''}`);
    for (const item of evaluate(node.items, ctx) || []) {
      if (isObject(item) && item.separator) {
        menu.append(el('div', 'dropdown-sep'));
        continue;
      }
      const button = Object.assign(el('button', `dropdown-item${item.active ? ' is-active' : ''}`), { type: 'button' });
      button.disabled = !!item.disabled;
      button.append(document.createTextNode(cellLabel(item.label, ctx)));
      if (item.badge != null) button.append(badgeEl(item.badge, item.badgeVariant, ctx));
      button.addEventListener('click', () => dropdown.classList.remove('is-open'));
      attachAction(button, item, ctx);
      menu.append(button);
    }
    dropdown.append(toggle, menu);
    return dropdown;
  },

  Menu(node, ctx) {
    const details = el('details', `menu${node.right ? ' menu--right' : ''}`);
    details.append(Object.assign(el('summary', 'btn btn-sm'), { textContent: txt(node.label, ctx) }));
    const panel = el('div', 'menu-panel');
    for (const item of evaluate(node.items, ctx) || []) {
      if (isObject(item) && item.separator) {
        panel.append(el('div', 'dropdown-sep'));
        continue;
      }
      const row = el('button', `menu-item${item.active ? ' is-active' : ''}`);
      row.type = 'button';
      row.append(document.createTextNode(cellLabel(item.label, ctx)));
      if (item.badge != null) row.append(badgeEl(item.badge, item.badgeVariant, ctx));
      row.addEventListener('click', () => {
        details.open = false;
      });
      attachAction(row, item, ctx);
      panel.append(row);
    }
    details.append(panel);
    return details;
  },

  Typeahead(node, ctx) {
    const root = el('div', `typeahead${node.size === 'sm' ? ' typeahead--sm' : ''}`);
    root.dataset.typeahead = '';
    const control = el('div', 'typeahead-control');
    const input = el('input', 'typeahead-input');
    input.value = txt(node.value, ctx);
    if (node.placeholder != null) input.placeholder = txt(node.placeholder, ctx);
    control.append(input);
    const menu = el('div', 'typeahead-menu');
    menu.setAttribute('role', 'listbox');
    for (const option of evaluate(node.options, ctx) || []) {
      const entry = Object.assign(el('button', 'typeahead-option'), { type: 'button', textContent: txt(option.label, ctx) });
      entry.dataset.value = String(option.value);
      entry.addEventListener('click', () => {
        input.value = txt(option.label, ctx);
        root.dataset.value = String(option.value);
        writeBinding(node.value, ctx, option.value);
        root.dispatchEvent(new CustomEvent('typeahead:change', { bubbles: true, detail: { values: [option.value] } }));
      });
      menu.append(entry);
    }
    root.append(control, menu);
    const shell = el('div', 'field');
    if (node.label != null) shell.append(Object.assign(el('span', 'field-label'), { textContent: txt(node.label, ctx) }));
    shell.append(root);
    return shell;
  },

  Toolbar(node, ctx) {
    const toolbar = el('div', 'toolbar');
    toolbar.append(...renderChildList(node.children, ctx));
    const end = el('span', 'toolbar-end');
    end.append(...renderChildList(node.end, ctx));
    toolbar.append(end);
    return toolbar;
  },

  FormSection(node, ctx) {
    const section = el('div', 'form-section');
    const head = el('div', 'form-section-head');
    head.append(Object.assign(el('span', 'form-section-title'), { textContent: txt(node.title, ctx) }));
    const actions = el('div', 'card-actions');
    actions.append(...renderChildList(node.actions, ctx));
    if (actions.childNodes.length) head.append(actions);
    section.append(head);
    section.append(...renderChildList(node.children, ctx));
    return section;
  },

  Timeline(node, ctx) {
    const list = el('ol', 'timeline');
    for (const item of evaluate(node.items, ctx) || []) {
      const row = el('li', `timeline-item${item.variant && item.variant !== 'default' ? ` ${item.variant}` : ''}`);
      const head = el('div', 'timeline-head');
      head.append(Object.assign(el('span', 'timeline-title'), { textContent: cellLabel(item.title, ctx) }));
      if (item.time != null) head.append(Object.assign(el('span', 'timeline-time'), { textContent: txt(item.time, ctx) }));
      row.append(head);
      if (item.text != null) row.append(Object.assign(el('p', 'timeline-body'), { textContent: cellLabel(item.text, ctx) }));
      list.append(row);
    }
    return list;
  },

  Crumbs(node, ctx) {
    const nav = el('nav', 'crumbs');
    nav.setAttribute('aria-label', 'Breadcrumb');
    const items = evaluate(node.items, ctx) || [];
    items.forEach((item, index) => {
      const last = index === items.length - 1;
      const label = cellLabel(item.label ?? item, ctx);
      if (!last && item.href) {
        const link = Object.assign(el('a'), { href: String(item.href), textContent: label });
        nav.append(link);
      } else {
        const current = Object.assign(el('span'), { textContent: label });
        if (last) current.setAttribute('aria-current', 'page');
        nav.append(current);
      }
    });
    return nav;
  },

  PageSplit(node, ctx) {
    const sections = evaluate(node.sections, ctx) || [];
    const split = el('div', 'page-split');
    const side = el('div', 'page-split-side');
    const rail = el('div', 'page-nav');
    const main = el('div', 'page-split-main');
    const buttons = [];
    const panes = [];
    const activeId = (location.hash || '').replace(/^#/, '');
    let initial = sections.findIndex((section) => section.id === activeId);
    if (initial < 0) initial = 0;

    sections.forEach((section, index) => {
      const button = Object.assign(el('button', `page-nav-item${index === initial ? ' is-active' : ''}`), {
        type: 'button',
        textContent: cellLabel(section.title, ctx),
      });
      const pane = el('div');
      if (index !== initial) pane.style.display = 'none';
      const child = renderNode(section.child, ctx);
      if (child) pane.append(child);
      button.addEventListener('click', () => {
        buttons.forEach((b, i) => b.classList.toggle('is-active', i === index));
        panes.forEach((p, i) => (p.style.display = i === index ? '' : 'none'));
        if (section.id) history.replaceState(null, '', `#${section.id}`);
      });
      buttons.push(button);
      panes.push(pane);
      rail.append(button);
      main.append(pane);
    });
    side.append(rail);
    split.append(side, main);
    return split;
  },

  SplitPane(node, ctx) {
    const split = el('div', 'split-pane');
    const side = el('div', 'split-pane-side');
    side.append(...renderChildList(node.side, ctx));
    const main = el('div', 'split-pane-main');
    main.append(...renderChildList(node.children, ctx));
    split.append(side, main);
    return split;
  },

  EditableList(node, ctx) {
    const values = evaluate(node.items, ctx);
    const list = Array.isArray(values) ? [...values] : [];
    const binding = isBinding(node.items) ? joinPath(ctx.scopePath, bindingPath(node.items)) : null;
    const commit = (next) => {
      if (binding) ctx.surface.data = setAtPath(ctx.surface.data, binding, next);
      ctx.rerender();
    };
    const wrap = el('div');
    const rows = el('div', 'sortable-list');
    list.forEach((value, index) => {
      const row = el('div', 'sortable-list-item');
      const handle = Object.assign(el('span', 'sortable-list-drag-handle'), { textContent: '⋮⋮' });
      handle.setAttribute('aria-hidden', 'true');
      row.append(handle);
      const input = el('input', 'sortable-list-input');
      input.value = value == null ? '' : String(value);
      if (index === 0 && node.placeholder != null) input.placeholder = txt(node.placeholder, ctx);
      input.addEventListener('input', () => {
        if (binding) ctx.surface.data = setAtPath(ctx.surface.data, `${binding}/${index}`, input.value);
      });
      const remove = Object.assign(el('button', 'sortable-list-remove'), { type: 'button', textContent: '×' });
      remove.setAttribute('aria-label', 'Remove');
      remove.addEventListener('click', () => {
        const current = binding ? [...(getAtPath(ctx.surface.data, binding) || [])] : [...list];
        current.splice(index, 1);
        commit(current);
      });
      row.append(input, remove);
      rows.append(row);
    });
    wrap.append(rows);
    const add = el('div', 'sortable-list-add');
    const input = el('input', 'sortable-list-input');
    input.placeholder = txt(node.placeholder ?? 'Add', ctx);
    const button = Object.assign(el('button', 'btn btn-sm'), { type: 'button', textContent: txt(node.addLabel ?? 'Add', ctx) });
    const addValue = () => {
      if (!input.value.trim()) return;
      const current = binding ? [...(getAtPath(ctx.surface.data, binding) || [])] : [...list];
      commit([...current, input.value]);
    };
    button.addEventListener('click', addValue);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') addValue();
    });
    add.append(input, button);
    wrap.append(add);
    return wrap;
  },

  Chrome(node, ctx) {
    const chrome = el('div', `chrome${node.mode === 'sidebar' ? ' chrome--sidebar' : ''}${node.pinned ? ' chrome--pinned' : ''}${node.sticky ? ' chrome--sticky-header' : ''}${node.mobileHeader ? ' chrome--mobile-header' : ''}`);
    const top = el('div', 'chrome-top');

    if (!node.mobileHeader) {
      const bar = el('div', 'chrome-mobilebar');
      const menu = Object.assign(el('button', 'chrome-menu-btn'), { type: 'button', textContent: '☰' });
      menu.setAttribute('aria-label', 'Open menu');
      menu.dataset.chromeToggle = '';
      menu.setAttribute('aria-expanded', 'false');
      bar.append(menu, Object.assign(el('span', 'chrome-mobilebar-title'), { textContent: txt(node.brand, ctx) }));
      chrome.append(bar);
    }

    const header = el('header', 'chrome-header');
    if (!node.mobileHeader) {
      const drawerClose = Object.assign(el('button', 'chrome-drawer-close'), { type: 'button', textContent: '×' });
      drawerClose.setAttribute('aria-label', 'Close menu');
      drawerClose.dataset.chromeClose = '';
      header.append(drawerClose);
    } else {
      const menu = Object.assign(el('button', 'chrome-menu-btn'), { type: 'button', textContent: '☰' });
      menu.setAttribute('aria-label', 'Open menu');
      menu.dataset.chromeToggle = '';
      header.append(menu);
    }
    const brand = el('a', 'chrome-brand');
    brand.href = node.brandHref || '/';
    if (node.logo) brand.append(Object.assign(el('img', 'chrome-logo'), { src: String(node.logo), alt: '' }));
    brand.append(Object.assign(el('span', 'chrome-brand-text'), { textContent: txt(node.brand, ctx) }));
    if (node.brandSub != null) brand.append(Object.assign(el('span', 'chrome-brand-sub'), { textContent: txt(node.brandSub, ctx) }));
    header.append(brand);
    if (node.mobileHeader && node.title != null) {
      header.append(Object.assign(el('span', 'chrome-bar-title'), { textContent: txt(node.title, ctx) }));
    }
    const actions = el('div', 'chrome-actions');
    actions.append(...renderChildList(node.actions, ctx));
    header.append(actions);
    top.append(header);

    const region = el('div', 'chrome-nav-region');
    if (node.title != null || node.description != null || node.crumbs || node.contextActions) {
      const context = el('div', 'chrome-context');
      const main = el('div', 'chrome-context-main');
      if (node.crumbs) main.append(BUILDERS.Crumbs({ items: node.crumbs }, ctx));
      if (node.title != null) main.append(Object.assign(el('h1', 'chrome-context-title'), { textContent: txt(node.title, ctx) }));
      if (node.description != null) main.append(Object.assign(el('p', 'chrome-context-desc'), { textContent: txt(node.description, ctx) }));
      context.append(main);
      const contextActions = el('div', 'chrome-context-actions');
      contextActions.append(...renderChildList(node.contextActions, ctx));
      if (contextActions.childNodes.length) context.append(contextActions);
      region.append(context);
    }
    if (node.nav) {
      const nav = el('nav', 'chrome-nav');
      nav.setAttribute('aria-label', 'Primary');
      for (const item of evaluate(node.nav, ctx) || []) {
        const tab = renderNavTab(item, ctx, 'chrome-tab');
        if (item.items && item.items.length) {
          const group = el('div', `chrome-nav-group${item.active ? ' is-open' : ''}`);
          group.append(tab);
          const subnav = el('div', 'chrome-subnav');
          for (const sub of evaluate(item.items, ctx) || []) subnav.append(renderNavTab(sub, ctx, 'chrome-subnav-item'));
          group.append(subnav);
          nav.append(group);
        } else {
          nav.append(tab);
        }
      }
      region.append(nav);
    }
    top.append(region);
    chrome.append(top);

    const main = el('main', 'chrome-main');
    const content = el('div', 'chrome-content');
    content.append(...renderChildList(node.children, ctx));
    main.append(content);
    chrome.append(main);

    if (node.footer != null || node.footerEnd != null) {
      const footer = el('footer', 'chrome-footer');
      if (node.footer != null) footer.append(Object.assign(el('span'), { textContent: txt(node.footer, ctx) }));
      if (node.footerEnd != null) footer.append(Object.assign(el('span', 'chrome-footer-end'), { textContent: txt(node.footerEnd, ctx) }));
      chrome.append(footer);
    }

    const scrim = el('div', 'chrome-scrim');
    scrim.dataset.chromeClose = '';
    chrome.append(scrim);

    chrome.querySelectorAll('[data-chrome-toggle]').forEach((toggle) => {
      toggle.addEventListener('click', () => {
        const open = !chrome.classList.contains('is-open');
        chrome.classList.toggle('is-open', open);
        chrome.querySelectorAll('[data-chrome-toggle]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
      });
    });
    chrome.querySelectorAll('[data-chrome-close]').forEach((close) => {
      close.addEventListener('click', () => chrome.classList.remove('is-open'));
    });
    return chrome;
  },

  Login(node, ctx) {
    const login = el('div', 'login');
    const main = el('main', 'login-main');
    const header = el('header', 'login-header');
    header.append(Object.assign(el('h1', 'login-title'), { textContent: txt(node.title, ctx) }));
    if (node.description != null) header.append(Object.assign(el('p', 'login-desc'), { textContent: txt(node.description, ctx) }));
    main.append(header);
    const box = el('div', 'card login-box');
    box.append(...renderChildList(node.children, ctx));
    if (node.alt != null) box.append(Object.assign(el('p', 'login-alt'), { textContent: txt(node.alt, ctx) }));
    main.append(box);
    login.append(main);
    const footer = el('footer', 'chrome-footer');
    if (node.footer != null) footer.append(Object.assign(el('span'), { textContent: txt(node.footer, ctx) }));
    login.append(footer);
    return login;
  },
};

// ── shared pieces ──

function badgeEl(label, variant, ctx, pulse) {
  const badge = Object.assign(el('span', `badge${variant && variant !== 'default' ? ` ${variant}` : ''}${pulse ? ' pulse' : ''}`), {
    textContent: txt(label, ctx),
  });
  return badge;
}

function renderNavTab(item, ctx, cls) {
  const tag = item.href ? 'a' : 'button';
  const tab = el(tag, `${cls}${item.active ? ' is-active' : ''}`);
  if (tag === 'a') tab.href = String(item.href);
  else tab.type = 'button';
  if (item.active) tab.setAttribute('aria-current', 'page');
  const label = Object.assign(el('span', 'chrome-tab-text'), { textContent: cellLabel(item.label, ctx) });
  tab.append(label);
  if (item.badge != null) tab.append(badgeEl(item.badge, 'default', ctx));
  return tab;
}

function renderCell(value, column, component, ctx) {
  const holder = document.createDocumentFragment();
  const format = column.format || 'text';
  if (format === 'actions') {
    for (const action of Array.isArray(value) ? value : []) {
      if (!isObject(action)) continue;
      const button = Object.assign(el('button', `btn btn-sm${action.variant && action.variant !== 'default' ? ` btn-${action.variant}` : ''}`), {
        type: 'button',
        textContent: cellLabel(action.label, ctx),
      });
      attachAction(button, action, ctx, component.id);
      holder.append(button);
    }
    return holder;
  }
  if (format === 'badge') {
    holder.append(badgeEl(isObject(value) ? value.label : value, variantValue(value), ctx));
    return holder;
  }
  if (format === 'mono') {
    holder.append(Object.assign(el('span', 'mono'), { textContent: cellLabel(value, ctx) }));
    return holder;
  }
  if (format === 'dot') {
    holder.append(el('span', `connection-dot dot-${cellLabel(value, ctx) || 'gray'}`));
    return holder;
  }
  holder.append(document.createTextNode(cellLabel(value, ctx)));
  return holder;
}

function writeBinding(valueProp, ctx, value) {
  if (!isBinding(valueProp)) return;
  const path = joinPath(ctx.scopePath, bindingPath(valueProp));
  ctx.surface.data = setAtPath(ctx.surface.data, path, value);
}

function fieldShell(node, ctx, control) {
  const field = el('div', 'field');
  const id = domId(node, ctx, '-input');
  const label = Object.assign(el('label', 'field-label'), { textContent: txt(node.label, ctx), htmlFor: id });
  if (control.tagName !== 'DIV') control.id = id;
  field.append(label, control);
  if (node.hint != null) field.append(Object.assign(el('span', 'field-hint'), { textContent: txt(node.hint, ctx) }));
  control.dataset.a2uiFocus = String(node.id);
  const error = Object.assign(el('span', 'field-error'), { textContent: '' });
  error.hidden = true;
  field.append(error);
  return { field, error };
}

function validateField(node, ctx, field, error, control) {
  const messages = checkFailures(node, { ...ctx, data: ctx.surface.data });
  error.textContent = messages[0] || '';
  error.hidden = !messages.length;
  if (control) control.setAttribute('aria-invalid', String(!!messages.length));
  return !messages.length;
}

function attachAction(element, node, ctx, sourceId = node.id) {
  if (!node || !node.action) return;
  element.addEventListener('click', (event) => {
    if (element.tagName === 'A' && !node.href) event.preventDefault();
    fireAction(node.action, node, ctx, sourceId);
  });
}

function resolveContext(context, ctx) {
  const out = {};
  for (const [key, value] of Object.entries(context || {})) out[key] = evaluate(value, ctx);
  return out;
}

function fireAction(action, node, ctx, sourceId) {
  const event = action.event || (typeof action.name === 'string' ? action : null);
  if (event && typeof event.name === 'string') {
    const userMessage = event.userMessage == null ? undefined : String(evaluate(event.userMessage, ctx));
    const payload = {
      version: '1.0',
      action: {
        name: event.name,
        surfaceId: ctx.surface.id,
        sourceComponentId: String(sourceId ?? node.id),
        timestamp: new Date().toISOString(),
        context: resolveContext(event.context, ctx),
      },
    };
    if (userMessage != null) payload.action.userMessage = userMessage;
    ctx.onAction?.(payload);
    return;
  }
  const call = action.functionCall || (isCall(action) ? action : null);
  if (!call) return;
  const name = call['@call'] || call.call;
  const args = evaluate(call.args || {}, ctx) || {};
  if (name === 'openUrl') {
    try {
      const url = new URL(String(args.url ?? ''), window.location.href);
      if (url.protocol === 'http:' || url.protocol === 'https:') window.open(url.href, '_blank', 'noopener,noreferrer');
    } catch {
      // not a URL
    }
    return;
  }
  callFunction(name, args, { ...ctx, data: ctx.surface.data });
}

function openModal(overlay, open) {
  overlay.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
}

function closeDropdowns(root) {
  root.querySelectorAll('.dropdown.is-open').forEach((dropdown) => {
    dropdown.classList.remove('is-open');
    dropdown.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false');
  });
}

function renderNode(id, ctx) {
  if (typeof id !== 'string') return null;
  const node = ctx.surface.components.get(id);
  if (!node) return Object.assign(el('div', 'empty'), { textContent: `Missing component: ${id}` });
  const builder = BUILDERS[node.component];
  if (!builder) return Object.assign(el('div', 'empty'), { textContent: `Unsupported component: ${node.component}` });
  const element = builder(node, ctx);
  return applyCommon(node, element, ctx);
}

function renderChildList(list, ctx) {
  if (!list) return [];
  if (Array.isArray(list)) return list.map((id) => renderNode(id, ctx)).filter(Boolean);
  if (isObject(list) && typeof list.componentId === 'string' && typeof list.path === 'string') {
    const base = joinPath(ctx.scopePath, list.path);
    const items = getAtPath(ctx.surface.data, base);
    if (!Array.isArray(items)) return [];
    return items
      .map((_, index) => renderNode(list.componentId, { ...ctx, scopePath: `${base}/${index}`, index }))
      .filter(Boolean);
  }
  return [];
}

// ── renderer ──

/**
 * @param {object} options
 * @param {Element} options.target  Element the surfaces render into.
 * @param {(message: object) => void} [options.onAction]  Receives renderer-to-agent action envelopes.
 */
export function createRenderer({ target, onAction } = {}) {
  if (!target) throw new Error('createRenderer: target element is required');
  const state = createState();
  const surfaceEls = new Map();
  const controller = new AbortController();
  const { signal } = controller;

  document.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && !event.target.closest('.dropdown')) closeDropdowns(target);
    },
    { signal },
  );

  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape') return;
      closeDropdowns(target);
      target.querySelectorAll('.modal-overlay.open').forEach((overlay) => openModal(overlay, false));
      target.querySelectorAll('.chrome.is-open').forEach((chrome) => chrome.classList.remove('is-open'));
    },
    { signal },
  );

  function surfaceElement(surface) {
    let element = surfaceEls.get(surface.id);
    if (!element) {
      element = el('div', 'a2ui-surface');
      element.dataset.surfaceId = surface.id;
      surfaceEls.set(surface.id, element);
      target.append(element);
    }
    return element;
  }

  function renderSurface(surface) {
    const element = surfaceElement(surface);
    const focused = document.activeElement instanceof HTMLElement && element.contains(document.activeElement)
      ? document.activeElement.dataset.a2uiFocus
      : null;
    if (element.querySelector('.modal-overlay.open')) document.body.style.overflow = '';
    element.replaceChildren();
    const ctx = {
      surface,
      data: surface.data,
      scopePath: '/',
      index: undefined,
      onAction,
      surfaceEl: element,
      rerender: () => renderSurface(surface),
      validators: [],
    };
    const root = renderNode('root', ctx);
    if (root) element.append(root);
    if (focused) {
      const next = element.querySelector(`[data-a2ui-focus="${CSS.escape(focused)}"]`);
      if (next instanceof HTMLElement) next.focus({ preventScroll: true });
    }
  }

  function removeSurface(surfaceId) {
    surfaceEls.get(surfaceId)?.remove();
    surfaceEls.delete(surfaceId);
  }

  return {
    state,
    target,
    /** Apply A2UI envelopes (one object or an array). */
    apply(messages) {
      const changes = applyMessages(state, messages);
      for (const change of changes) {
        if (change.deleted) removeSurface(change.surfaceId);
        else {
          const surface = state.surfaces.get(change.surfaceId);
          if (surface) renderSurface(surface);
        }
      }
      return changes;
    },
    /** Current data model of a surface (for sendDataModel / actions metadata). */
    getDataModel(surfaceId) {
      return state.surfaces.get(surfaceId)?.data;
    },
    renderAll() {
      for (const surface of state.surfaces.values()) renderSurface(surface);
    },
    destroy() {
      controller.abort();
      for (const element of surfaceEls.values()) element.remove();
      surfaceEls.clear();
      state.surfaces.clear();
    },
  };
}
