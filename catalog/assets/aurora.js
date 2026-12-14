// aurora - tiny behaviour layer. No dependencies, no framework.
// Drawer:  [data-chrome-toggle] toggles .is-open on the closest .chrome;
//          [data-chrome-close] and the scrim close it.
// Dropdown:[data-dropdown-toggle] toggles .is-open on the closest .dropdown.
// Modal:   [data-modal-open="<id>"] opens #<id>.modal-overlay;
//          [data-modal-close] / overlay click / Escape close it.
//          .modal[data-fullscreen] gets a header toggle for .is-fullscreen;
//          dialog markup rendered after load is wired with aurora.mountModals().
// Cards:   .card-toggle flips .collapsed on the closest .card.
// Tabs:    clicking a .tab inside [data-tabs] moves .is-active and aria-selected.
// Rail:    in .chrome--sidebar the resizer drags the rail width (persisted).
// Menus:   <details class="menu"> closes on an outside click or Escape.
// Copy:    [data-copy] copies its value, or [data-copy-target]'s text.
// Toast:   aurora.toast(message, {variant, title, timeout}) stacks a toast with
//          the variant's severity icon (!icon: false to drop it).
// Tooltip: any [data-tooltip] element shows one fixed tooltip, placed inside
//          the viewport (flipped above the host when there is no room below).
// Typeahead: [data-typeahead] filters its option children (or a URL) as you
//          type; data-multi turns it into a token picker. Url lookups debounce
//          150ms, send data-typeahead-param=<value> and abort the request they
//          replaced.
// Inputs:  every input, textarea and contenteditable gets autocapitalize="off"
//          unless it brings its own autocapitalize attribute (keyboards
//          otherwise capitalise the first letter).
(() => {
  const qs = (sel, root = document) => root.querySelector(sel);

  const setDrawer = (chrome, open) => {
    if (!chrome) return;
    chrome.classList.toggle('is-open', open);
    chrome.querySelectorAll('[data-chrome-toggle]').forEach((b) =>
      b.setAttribute('aria-expanded', String(open)));
  };

  const closeDrawers = () => document.querySelectorAll('.chrome.is-open').forEach((c) => setDrawer(c, false));

  const closeDropdown = (menu) => menu && menu.closest('.dropdown')?.classList.remove('is-open');

  const closeAllDropdowns = (except) =>
    document.querySelectorAll('.dropdown.is-open').forEach((d) => { if (d !== except) d.classList.remove('is-open'); });

  // <details> menus: no click-outside behaviour of their own.
  const closeMenus = (except) =>
    document.querySelectorAll('.menu[open]').forEach((m) => { if (m !== except) m.open = false; });

  const setModal = (overlay, open) => {
    if (!overlay) return;
    overlay.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    // a dialog that closes in full screen reopens at its normal size
    if (!open) overlay.querySelectorAll('.modal.is-fullscreen').forEach((m) => setFullscreen(m, false));
  };

  // Full screen is opt-in per dialog: .modal[data-fullscreen] gets a toggle in
  // its header (next to the close button), which switches .is-fullscreen on.
  const setFullscreen = (modal, on) => {
    if (!modal) return;
    modal.classList.toggle('is-fullscreen', on);
    const label = on ? 'Exit full screen' : 'Full screen';
    const btn = modal.querySelector('[data-fullscreen-toggle]');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', label);
    btn.title = label;
    const icon = btn.querySelector('i');
    if (icon) icon.className = `fa-solid ${on ? 'fa-compress' : 'fa-expand'}`;
  };

  const mountFullscreenToggle = (modal) => {
    if (!modal?.hasAttribute('data-fullscreen')) return;
    if (modal.querySelector('[data-fullscreen-toggle]')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'modal-fullscreen-toggle';
    btn.setAttribute('data-fullscreen-toggle', '');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Full screen');
    btn.title = 'Full screen';
    btn.innerHTML = '<i class="fa-solid fa-expand" aria-hidden="true"></i>';
    const header = modal.querySelector(':scope > .modal-header');
    const close = header?.querySelector('.modal-close');
    if (close) header.insertBefore(btn, close);
    else (header || modal).appendChild(btn);
  };

  // Dialogs added after load (frameworks) are wired by calling this again.
  const mountModals = (root = document) => {
    if (root.matches?.('.modal')) mountFullscreenToggle(root);
    else root.querySelectorAll('.modal').forEach(mountFullscreenToggle);
  };

  document.addEventListener('click', (e) => {
    const drawerToggle = e.target.closest('[data-chrome-toggle]');
    if (drawerToggle) {
      const chrome = drawerToggle.closest('.chrome');
      setDrawer(chrome, !chrome.classList.contains('is-open'));
      return;
    }
    if (e.target.closest('[data-chrome-close]')) {
      closeDrawers();
      return;
    }

    const ddToggle = e.target.closest('[data-dropdown-toggle]');
    if (ddToggle) {
      const dd = ddToggle.closest('.dropdown');
      const open = !dd.classList.contains('is-open');
      closeAllDropdowns(dd);
      dd.classList.toggle('is-open', open);
      ddToggle.setAttribute('aria-expanded', String(open));
      return;
    }
    if (!e.target.closest('.dropdown')) closeAllDropdowns();
    const option = e.target.closest('.typeahead-option');
    if (option) {
      typeaheads.get(option.closest('[data-typeahead]'))?.pick(option);
      return;
    }
    const tokenRemove = e.target.closest('[data-typeahead-remove]');
    if (tokenRemove) {
      const root = tokenRemove.closest('[data-typeahead]');
      typeaheads.get(root)?.pick({ dataset: { value: tokenRemove.dataset.typeaheadRemove }, textContent: tokenRemove.getAttribute('aria-label').replace(/^Remove /, '') });
      return;
    }
    if (!e.target.closest('[data-typeahead]')) {
      document.querySelectorAll('[data-typeahead].is-open').forEach((ta) => typeaheads.get(ta)?.open(false));
    }
    if (e.target.closest('.menu > summary')) closeMenus(e.target.closest('.menu'));
    else if (!e.target.closest('.menu')) closeMenus();

    const opener = e.target.closest('[data-modal-open]');
    if (opener) {
      setModal(document.getElementById(opener.getAttribute('data-modal-open')), true);
      return;
    }
    const closer = e.target.closest('[data-modal-close]');
    if (closer) {
      setModal(closer.closest('.modal-overlay'), false);
      return;
    }
    const fullscreenToggle = e.target.closest('[data-fullscreen-toggle]');
    if (fullscreenToggle) {
      const modal = fullscreenToggle.closest('.modal');
      setFullscreen(modal, !modal?.classList.contains('is-fullscreen'));
      return;
    }
    if (e.target.classList.contains('modal-overlay')) {
      setModal(e.target, false);
      return;
    }

    const cardToggle = e.target.closest('.card-toggle');
    if (cardToggle) {
      const card = cardToggle.closest('.card');
      const open = card.classList.toggle('collapsed') === false;
      cardToggle.setAttribute('aria-expanded', String(open));
      return;
    }

    const tab = e.target.closest('[data-tabs] .tab');
    if (tab) {
      const tabs = tab.closest('[data-tabs]');
      tabs.querySelectorAll('.tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      tabs.dispatchEvent(new CustomEvent('tabchange', { detail: { tab }, bubbles: true }));
      return;
    }

    // Clicking a nav tab in a demo just moves the active state.
    const navTab = e.target.closest('.chrome-nav .chrome-tab');
    if (navTab && navTab.closest('[data-demo-nav]')) {
      navTab.closest('.chrome-nav').querySelectorAll('.chrome-tab').forEach((t) => {
        t.classList.toggle('is-active', t === navTab);
        if (t === navTab) t.setAttribute('aria-current', 'page');
        else t.removeAttribute('aria-current');
      });
    }
  });

  // Sidebar rail: drag its right border (or use arrow keys on the handle).
  const WIDTH_KEY = 'aurora-nav-width';

  const initRail = (chrome) => {
    if (chrome.dataset.railReady || !qs('.chrome-nav-region', chrome)) return;
    chrome.dataset.railReady = '1';

    // The region is often display: contents (the rail is a grid column), so it
    // has no box of its own: measure the rail column instead.
    const railWidth = () => {
      const col = parseFloat(getComputedStyle(chrome).gridTemplateColumns);
      return Number.isFinite(col) && col > 0 ? col : 200;
    };
    const clamp = (w) => Math.max(180, Math.min(w, 480));
    const set = (w) => chrome.style.setProperty('--a-nav-width', Math.round(clamp(w)) + 'px');
    const remember = (w) => localStorage.setItem(WIDTH_KEY, String(Math.round(clamp(w))));

    const saved = parseFloat(localStorage.getItem(WIDTH_KEY));
    if (saved) set(saved);

    const handle = document.createElement('div');
    handle.className = 'chrome-nav-resizer';
    handle.tabIndex = 0;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-label', 'Resize navigation');
    chrome.append(handle);

    let startX = 0;
    let startW = 0;
    let width = 0;

    handle.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startW = width = railWidth();
      handle.setPointerCapture(e.pointerId);
      document.body.classList.add('is-resizing');
      e.preventDefault();
    });

    handle.addEventListener('pointermove', (e) => {
      if (!startW) return;
      width = clamp(startW + e.clientX - startX);
      set(width);
    });

    const end = () => {
      if (!startW) return;
      startW = 0;
      document.body.classList.remove('is-resizing');
      remember(width);
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);

    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 40 : 16;
      const current = railWidth();
      if (e.key === 'ArrowLeft') set((width = current - step));
      else if (e.key === 'ArrowRight') set((width = current + step));
      else if (e.key === 'Home') set((width = 180));
      else return;
      e.preventDefault();
      remember(width);
    });
  };

  // Keyboards capitalise the first letter by default; opt out everywhere and let
  // a field ask for it with its own autocapitalize attribute.
  const disableAutoCapitalize = () =>
    document
      .querySelectorAll('input, textarea, [contenteditable]:not([contenteditable="false"])')
      .forEach((el) => {
        if (!el.hasAttribute('autocapitalize')) el.setAttribute('autocapitalize', 'off');
      });
  disableAutoCapitalize();

  // The sidebar class can arrive later (nav mode switch), so watch for it.
  const initRails = () => document.querySelectorAll('.chrome--sidebar').forEach(initRail);
  initRails();
  new MutationObserver(() => {
    initRails();
    syncSectionMenus();
    disableAutoCapitalize();
  }).observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class'],
  });

  // Section rail: when it collapses into a row of pills that does not fit, the
  // same items are offered as a dropdown (built here, flipped with hidden).
  const sectionMenus = new Map();

  const buildSectionMenu = (nav) => {
    if (sectionMenus.has(nav) || nav.children.length < 2) return;

    const wrap = document.createElement('div');
    wrap.className = 'dropdown page-nav-collapsed';
    wrap.hidden = true;
    wrap.innerHTML = `
      <button class="btn dropdown-toggle" data-dropdown-toggle aria-expanded="false" aria-haspopup="true">
        <span data-nav-current></span><span aria-hidden="true">&#9662;</span>
      </button>
      <div class="dropdown-menu dropdown-menu--left"></div>`;

    const menu = wrap.querySelector('.dropdown-menu');
    const label = wrap.querySelector('[data-nav-current]');

    [...nav.children].forEach((item) => {
      const entry = document.createElement('button');
      entry.className = 'dropdown-item';
      entry.type = 'button';
      entry.textContent = item.textContent.trim();
      entry.addEventListener('click', () => {
        item.click();
        wrap.classList.remove('is-open');
        wrap.querySelector('[data-dropdown-toggle]').setAttribute('aria-expanded', 'false');
      });
      menu.append(entry);
    });

    nav.after(wrap);
    sectionMenus.set(nav, { wrap, label, menu });
  };

  const syncSectionMenu = (nav) => {
    const parts = sectionMenus.get(nav);
    if (!parts) return;
    const { wrap, label, menu } = parts;
    const active = nav.querySelector('.is-active, [aria-current="page"]') || nav.children[0];
    const text = active ? active.textContent.trim() : '';
    if (label.textContent !== text) label.textContent = text;
    [...menu.children].forEach((entry) => entry.classList.toggle('is-active', entry.textContent === text));

    // Measure with the pills shown, then hide whichever presentation is unused.
    nav.hidden = false;
    const isRow = getComputedStyle(nav).flexDirection === 'row';
    const overflowing = isRow && nav.scrollWidth > nav.clientWidth + 1;
    nav.hidden = overflowing;
    wrap.hidden = !overflowing;
  };

  // Guard against the observer re-entering on our own text/class writes.
  let syncingMenus = false;
  const syncSectionMenus = () => {
    if (syncingMenus) return;
    syncingMenus = true;
    document.querySelectorAll('.page-nav').forEach(buildSectionMenu);
    sectionMenus.forEach((_, nav) => syncSectionMenu(nav));
    syncingMenus = false;
  };

  // Typeahead: options are the .typeahead-option children, or loaded from
  // data-typeahead-url with ?q=<query>. Filtering, keyboard and the token list
  // are handled here; the state is exposed as a typeahead:change event.
  const typeaheads = new WeakMap();

  const typeaheadLoad = async (url, { query = '', param = 'q', valueField = 'value', labelField = 'label', signal } = {}) => {
    const target = new URL(url, location.href);
    if (query) target.searchParams.set(param, query);
    const response = await fetch(target, { headers: { accept: 'application/json' }, signal });
    if (!response.ok) throw new Error(`typeahead: ${response.status}`);
    const data = await response.json();
    const list = Array.isArray(data) ? data : data.items || data.values || [];
    return list.map((item) =>
      typeof item === 'string'
        ? { value: item, label: item }
        : { value: String(item[valueField] ?? item.value ?? ''), label: String(item[labelField] ?? item.label ?? item[valueField] ?? '') });
  };

  // The trailing hint is presentation only; the value picked into the input
  // or a token is the option's own text.
  const optionLabel = (option) => {
    const copy = option.cloneNode(true);
    copy.querySelector('.typeahead-option-hint')?.remove();
    return copy.textContent.trim();
  };

  const initTypeahead = (root) => {
    if (typeaheads.has(root)) return typeaheads.get(root);
    const input = qs('.typeahead-input', root);
    const menu = qs('.typeahead-menu', root);
    const control = qs('.typeahead-control', root) || root;
    if (!input || !menu) return null;

    const multi = root.hasAttribute('data-multi');
    const url = root.getAttribute('data-typeahead-url') || '';
    const name = root.getAttribute('data-typeahead-name') || '';
    const minChars = Number(root.getAttribute('data-typeahead-min') || (url ? 2 : 1));
    const valueField = root.getAttribute('data-typeahead-value') || 'value';
    const labelField = root.getAttribute('data-typeahead-label') || 'label';
    const param = root.getAttribute('data-typeahead-param') || 'q';
    const selected = new Map();
    let options = [...menu.children]
      .filter((child) => child.classList.contains('typeahead-option'))
      .map((child) => ({
        value: child.dataset.value || optionLabel(child),
        label: optionLabel(child),
        // The trailing hint is part of the option's look, so a re-render keeps it.
        hint: child.querySelector('.typeahead-option-hint')?.textContent || '',
      }));
    let active = -1;
    let timer = 0;
    let inFlight = null; // AbortController of the request on screen, if any

    const stopLoading = () => {
      root.removeAttribute('aria-busy');
      qs('.typeahead-loading', menu)?.remove();
    };

    // Dropping the request on the floor is not enough: its .then handlers would
    // still render. Abort also rejects the fetch, so the search bails out.
    const cancel = () => {
      clearTimeout(timer);
      inFlight?.abort();
      inFlight = null;
      stopLoading();
    };

    const emit = () =>
      root.dispatchEvent(new CustomEvent('typeahead:change', {
        bubbles: true,
        detail: { values: [...selected.keys()], labels: [...selected.values()] },
      }));

    const visible = () => [...menu.querySelectorAll('.typeahead-option')];

    const render = (list, note = '') => {
      menu.textContent = '';
      stopLoading();
      if (note) {
        const empty = document.createElement('div');
        empty.className = 'typeahead-empty';
        empty.textContent = note;
        menu.appendChild(empty);
        active = -1;
        return;
      }
      list.forEach((option) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'typeahead-option';
        item.setAttribute('role', 'option');
        item.dataset.value = option.value;
        item.textContent = option.label;
        if (option.hint) {
          const hint = document.createElement('span');
          hint.className = 'typeahead-option-hint';
          hint.textContent = option.hint;
          item.appendChild(hint);
        }
        // data-value lets a page mark the current value without faking a pick
        if (selected.has(option.value) || option.value === root.dataset.value) {
          item.classList.add('is-selected');
          item.setAttribute('aria-selected', 'true');
        }
        menu.appendChild(item);
      });
      active = -1;
    };

    const showLoading = () => {
      menu.textContent = '';
      const row = document.createElement('div');
      row.className = 'typeahead-loading';
      row.innerHTML = '<span class="spinner"></span><span>Loading...</span>';
      menu.appendChild(row);
      root.setAttribute('aria-busy', 'true');
      active = -1;
    };

    const open = (state) => {
      root.classList.toggle('is-open', state);
      input.setAttribute('aria-expanded', String(state));
      if (!state) {
        cancel();
        active = -1;
        visible().forEach((item) => item.classList.remove('is-active'));
      }
    };

    const syncFields = () => {
      root.querySelectorAll('input[type="hidden"][data-typeahead-value]').forEach((field) => field.remove());
      if (!name) return;
      selected.forEach((label, value) => {
        const field = document.createElement('input');
        field.type = 'hidden';
        field.name = name;
        field.value = value;
        field.dataset.typeaheadValue = '';
        root.appendChild(field);
      });
    };

    // Tokens only exist in multi mode; a single pick lives in the input.
    const syncTokens = () => {
      control.querySelectorAll('.typeahead-token').forEach((token) => token.remove());
      if (multi) {
        selected.forEach((tokenLabel, tokenValue) => {
          const token = document.createElement('span');
          token.className = 'typeahead-token';
          const text = document.createElement('span');
          text.className = 'typeahead-token-label';
          text.textContent = tokenLabel;
          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'typeahead-token-remove';
          remove.setAttribute('aria-label', `Remove ${tokenLabel}`);
          remove.dataset.typeaheadRemove = tokenValue;
          remove.textContent = '\u00d7';
          token.append(text, remove);
          control.insertBefore(token, input);
        });
      }
      syncFields();
    };

    const toggleToken = (value, label) => {
      if (selected.has(value)) selected.delete(value);
      else selected.set(value, label);
      syncTokens();
      emit();
    };

    const pick = (item) => {
      if (!item) return;
      const value = item.dataset.value;
      const label = optionLabel(item) || item.dataset.value;
      if (multi) {
        toggleToken(value, label);
        input.value = '';
        render(filtered(''));
      } else {
        selected.clear();
        selected.set(value, label);
        input.value = label;
        root.dataset.value = value;
        syncTokens();
        emit();
        open(false);
      }
    };

    const filtered = (query) => {
      const needle = query.trim().toLowerCase();
      return needle ? options.filter((option) => option.label.toLowerCase().includes(needle)) : options;
    };

    const search = async (query) => {
      cancel();
      const request = (inFlight = new AbortController());
      showLoading();
      open(true);
      try {
        const list = await typeaheadLoad(url, { query, param, valueField, labelField, signal: request.signal });
        if (request.signal.aborted) return;
        options = list;
        render(filtered(query));
        if (!visible().length) render([], 'No matches');
      } catch {
        if (request.signal.aborted) return;
        render([], 'Could not load options');
      } finally {
        if (inFlight === request) inFlight = null;
      }
    };

    const onChange = () => {
      if (!url) {
        render(filtered(input.value), filtered(input.value).length ? '' : 'No matches');
        open(true);
        return;
      }
      if (input.value.trim().length < minChars) {
        cancel();
        open(false);
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(() => search(input.value.trim()), 150);
    };

    const move = (step) => {
      const items = visible();
      if (!items.length) return;
      active = (active + step + items.length) % items.length;
      items.forEach((item, index) => item.classList.toggle('is-active', index === active));
      items[active].scrollIntoView({ block: 'nearest' });
    };

    input.addEventListener('input', onChange);
    // After a pick the input holds a label, not a query: show the whole list
    // again and select the text so typing replaces it. Same when the page
    // prefilled the input with one of the option labels. Leaving without a pick
    // restores the label.
    const currentLabel = () => {
      if (multi) return '';
      const picked = selected.size ? selected.get(root.dataset.value) : '';
      if (picked) return picked;
      // A page may prefill the picked value (data-value) while showing its own
      // text, so trust the attribute before falling back to the visible label.
      const match = options.find((option) => option.value === root.dataset.value)
        || options.find((option) => option.label === input.value.trim());
      return match ? match.label : '';
    };
    const pickedLabel = currentLabel;

    input.addEventListener('focus', () => {
      const label = pickedLabel();
      if (label) {
        render(options);
        open(true);
        input.select();
        return;
      }
      if (!root.classList.contains('is-open')) {
        if (url && !options.length && input.value.trim().length >= minChars) search(input.value.trim());
        else { render(filtered(input.value)); open(true); }
      }
    });
    input.addEventListener('blur', () => {
      const label = pickedLabel();
      if (label) input.value = label;
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!root.classList.contains('is-open')) open(true);
        move(event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === 'Enter') {
        if (active >= 0) {
          event.preventDefault();
          pick(visible()[active]);
        }
      } else if (event.key === 'Escape') {
        open(false);
      } else if (event.key === 'Backspace' && multi && !input.value) {
        const last = [...selected.keys()].pop();
        if (last) toggleToken(last, selected.get(last));
      }
    });
    control.addEventListener('click', (event) => {
      if (event.target.closest('.typeahead-token-remove')) return;
      input.focus();
    });

    const instance = { root, multi, pick, open, selected };
    typeaheads.set(root, instance);
    return instance;
  };

  document.querySelectorAll('[data-typeahead]').forEach(initTypeahead);

  // aurora.typeahead(el) returns the instance ({ open, pick, selected }).
  // Declarative use only needs the attributes on the element.
  const typeaheadApi = (target) => {
    const root = typeof target === 'string' ? qs(target) : target;
    return root ? initTypeahead(root) : null;
  };

  // Copy: [data-copy] holds the text, or names the element to read with
  // [data-copy-target]; the button shows the copied state for a moment.
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const target = btn.getAttribute('data-copy-target');
    const text = (target ? qs(target)?.textContent || '' : btn.getAttribute('data-copy')).trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    const label = btn.textContent;
    btn.textContent = btn.dataset.copiedLabel || 'Copied';
    btn.classList.add('is-copied');
    setTimeout(() => {
      btn.textContent = label;
      btn.classList.remove('is-copied');
    }, 1500);
  });

  // Toast: one stack per page, appended to <body> on first use.
  const dismissToast = (toast) => {
    toast.classList.add('is-hiding');
    setTimeout(() => toast.remove(), 200);
  };

  const toast = (message, { variant = '', timeout = 4000, title = '', icon = true } = {}) => {
    let stack = qs('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = `toast ${variant}`.trim();
    el.setAttribute('role', 'status');
    if (icon && variant) {
      const glyph = document.createElement('span');
      glyph.className = 'toast-icon';
      glyph.setAttribute('data-icon', variant);
      glyph.setAttribute('aria-hidden', 'true');
      el.appendChild(glyph);
    }
    const body = document.createElement('div');
    body.className = 'toast-body';
    if (title) {
      const head = document.createElement('span');
      head.className = 'toast-title';
      head.textContent = title;
      body.appendChild(head);
    }
    body.appendChild(document.createTextNode(message));
    el.appendChild(body);
    if (timeout > 0) setTimeout(() => dismissToast(el), timeout);
    const close = document.createElement('button');
    close.className = 'toast-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss');
    close.textContent = '\u00d7';
    close.addEventListener('click', () => dismissToast(el));
    el.appendChild(close);
    stack.appendChild(el);
    return el;
  };

  // Tooltips: one fixed element for every [data-tooltip]. Fixed keeps it out
  // of any scrolling ancestor's clip; the placement clamps it into the viewport
  // and flips it above the host when there is no room below.
  const tooltipEl = document.createElement('div');
  tooltipEl.className = 'tooltip-pop';
  tooltipEl.setAttribute('role', 'tooltip');
  document.body.appendChild(tooltipEl);
  let tooltipHost = null;

  const hideTooltip = () => {
    tooltipHost = null;
    tooltipEl.classList.remove('is-visible');
  };

  const placeTooltip = (host) => {
    const text = host.dataset.tooltip || '';
    if (!text) { hideTooltip(); return; }
    if (tooltipEl.textContent !== text) tooltipEl.textContent = text;
    tooltipEl.classList.add('is-visible');
    const pad = 8;
    const gap = 8;
    const r = host.getBoundingClientRect();
    const t = tooltipEl.getBoundingClientRect();
    let top = r.bottom + gap;
    if (top + t.height > window.innerHeight - pad) top = r.top - gap - t.height;
    top = Math.max(pad, Math.min(top, window.innerHeight - t.height - pad));
    const left = Math.max(pad, Math.min(r.left + r.width / 2 - t.width / 2, window.innerWidth - t.width - pad));
    tooltipEl.style.top = `${Math.round(top)}px`;
    tooltipEl.style.left = `${Math.round(left)}px`;
  };

  const showTooltip = (host) => {
    if (!host.dataset.tooltip) { hideTooltip(); return; }
    tooltipHost = host;
    placeTooltip(host);
  };

  // A visible tooltip follows its host: fixed positioning means it has to be
  // repositioned on scroll and resize rather than moving with the content.
  let tooltipFrame = 0;
  const followTooltip = () => {
    if (!tooltipHost || tooltipFrame) return;
    tooltipFrame = requestAnimationFrame(() => {
      tooltipFrame = 0;
      if (tooltipHost) placeTooltip(tooltipHost);
    });
  };

  const tooltipHostOf = (node) => (node instanceof Element ? node.closest('[data-tooltip]') : null);

  document.addEventListener('pointerover', (e) => {
    const host = tooltipHostOf(e.target);
    if (host) {
      if (host !== tooltipHost) showTooltip(host);
    } else if (tooltipHost) {
      hideTooltip();
    }
  });

  document.addEventListener('pointerout', (e) => {
    const host = tooltipHostOf(e.target);
    if (host && !host.contains(e.relatedTarget)) hideTooltip();
  });

  document.addEventListener('focusin', (e) => {
    const host = tooltipHostOf(e.target);
    if (host) showTooltip(host);
  });

  document.addEventListener('focusout', hideTooltip);
  document.addEventListener('pointerdown', hideTooltip);
  document.addEventListener('scroll', followTooltip, true);
  window.addEventListener('resize', followTooltip);

  window.aurora = Object.assign(window.aurora || {}, {
    toast,
    typeahead: typeaheadApi,
    typeaheadLoad,
    mountModals,
  });

  mountModals();

  syncSectionMenus();
  window.addEventListener('resize', syncSectionMenus);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeDrawers();
    closeAllDropdowns();
    closeMenus();
    document.querySelectorAll('.modal-overlay.open').forEach((o) => setModal(o, false));
  });
})();
