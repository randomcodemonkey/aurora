/* Catalog behaviour: header menus, about dialog, snippet copy. */
(() => {
  const THEMES = { system: 'System', dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };
  const NAV = { tabs: 'Tabs', sidebar: 'Sidebar' };

  // A header dropdown that selects a named mode; persists in localStorage.
  const bindMenu = (menu, { key, values, initial, apply }) => {
    if (!menu) return;
    const label = menu.querySelector('[data-option-label]');
    const options = [...menu.querySelectorAll('[data-option]')];

    const render = (value) => {
      if (!values[value]) value = initial;
      apply(value);
      if (label) label.textContent = values[value];
      options.forEach((o) => o.classList.toggle('is-active', o.dataset.option === value));
    };

    render(localStorage.getItem(key) || initial);

    options.forEach((option) =>
      option.addEventListener('click', () => {
        localStorage.setItem(key, option.dataset.option);
        render(option.dataset.option);
        menu.querySelector('[data-dropdown-toggle]')?.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
      }));

    window.addEventListener('storage', (e) => { if (e.key === key && e.newValue) render(e.newValue); });
  };

  // "system" is just "no data-theme": CSS then follows prefers-color-scheme.
  // Previews are same-origin iframes; paint them too so none contradicts the
  // header switcher.
  let theme = 'system';
  const paint = (doc, value) => {
    if (!doc) return;
    if (value === 'system') doc.documentElement.removeAttribute('data-theme');
    else doc.documentElement.setAttribute('data-theme', value);
  };
  const paintFrames = () =>
    document.querySelectorAll('iframe').forEach((f) => {
      try { paint(f.contentDocument, theme); } catch { /* not ours */ }
    });

  bindMenu(document.querySelector('.chrome-theme-menu'), {
    key: 'aurora-theme',
    values: THEMES,
    initial: 'system',
    apply: (value) => {
      theme = value;
      paint(document, value);
      paintFrames();
    },
  });

  document.querySelectorAll('iframe').forEach((f) => f.addEventListener('load', paintFrames));

  // Nav mode lives only on the catalog pages, so the menu is injected.
  const chrome = document.querySelector('.chrome');
  const themeMenu = document.querySelector('.chrome-theme-menu');
  if (chrome && themeMenu) {
    const navMenu = document.createElement('div');
    navMenu.className = 'dropdown chrome-nav-menu';
    navMenu.innerHTML = `
      <button class="chrome-action dropdown-toggle" data-dropdown-toggle aria-expanded="false" aria-haspopup="true">
        Nav: <span data-option-label>Tabs</span> <span aria-hidden="true">&#9662;</span>
      </button>
      <div class="dropdown-menu">
        <span class="dropdown-label">Navigation</span>
        <button class="dropdown-item" data-option="tabs">Tabs</button>
        <button class="dropdown-item" data-option="sidebar">Sidebar</button>
      </div>`;
    themeMenu.after(navMenu);
    bindMenu(navMenu, {
      key: 'aurora-nav',
      values: NAV,
      initial: 'tabs',
      apply: (mode) => chrome.classList.toggle('chrome--sidebar', mode === 'sidebar'),
    });
  }

  // About dialog: injected once, opened by any [data-modal-open="about-modal"].
  if (document.querySelector('[data-modal-open="about-modal"]') && !document.getElementById('about-modal')) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'about-modal';
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3>About aurora</h3>
          <button class="modal-close" data-modal-close aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <p class="doc-text">
            A small, themeable UI pattern library: an application chrome in two
            navigation modes, reusable components and patterns, and four themes.
            One CSS file, one optional behaviour script, no dependencies. Pick a
            theme or a navigation mode from the header to see the catalog live in
            it.
          </p>
          <div class="detail-row"><span class="detail-key">Version</span><span class="detail-val">0.1.0</span></div>
          <div class="detail-row"><span class="detail-key">Styles</span><span class="detail-val">src/scss/aurora.scss</span></div>
          <div class="detail-row"><span class="detail-key">Behaviour</span><span class="detail-val">src/js/aurora.js</span></div>
          <div class="detail-row"><span class="detail-key">Themes</span><span class="detail-val">system, dawn, day, dusk, night</span></div>
        </div>
        <div class="modal-footer">
          <button class="btn" data-modal-close>Close</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }

  // Doc pages: one section at a time behind a section rail. The open section is
  // in the URL (#components, #split-page), so a reload or a shared link lands on
  // it - the same rule the split-page pattern asks of implementations.
  const railHost = document.querySelector('[data-section-rail]');
  const split = railHost?.closest('.page-split');
  const sections = split ? [...split.querySelectorAll(':scope > .page-split-main > .doc-section')] : [];
  if (railHost && sections.length > 1) {
    const nav = document.createElement('div');
    nav.className = 'page-nav';
    const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const hashOf = (index) => decodeURIComponent(location.hash.slice(1)) === sections[index].id;
    // The hash may name a section, or an element inside one (a link to a table
    // deep in a hidden section has to open that section first).
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!id) return -1;
      const direct = sections.findIndex((section) => section.id === id);
      const el = direct > -1 ? null : split.querySelector('#' + CSS.escape(id));
      return direct > -1 ? direct : sections.findIndex((section) => section.contains(el));
    };

    const show = (index, sync = true) => {
      sections.forEach((section, i) => { section.hidden = i !== index; });
      [...nav.children].forEach((item, i) => item.classList.toggle('is-active', i === index));
      const top = split.getBoundingClientRect().top + window.scrollY - 16;
      if (window.scrollY > top) window.scrollTo(0, top);
      // replaceState, not a hash jump: the browser would otherwise scroll the
      // section to the top and undo the 16px offset.
      if (sync && !hashOf(index)) history.replaceState(null, '', '#' + sections[index].id);
    };

    sections.forEach((section, index) => {
      const title = section.querySelector('.doc-h2')?.textContent.trim() || `Section ${index + 1}`;
      section.id = section.id || slug(title);
      const item = document.createElement('button');
      item.className = 'page-nav-item';
      item.type = 'button';
      item.textContent = title;
      item.addEventListener('click', () => show(index));
      nav.append(item);
    });

    railHost.append(nav);
    addEventListener('hashchange', () => { const index = fromHash(); if (index > -1) show(index, false); });
    // A plain visit keeps a clean URL: only a section the user picked (or an
    // incoming deep link) puts an id in the address bar.
    show(Math.max(fromHash(), 0), false);
  }

  // Every demo is shown on both rendering canvases: the page, and a card body.
  const cloneIds = (root, suffix) => {
    const renamed = new Map();
    root.querySelectorAll('[id]').forEach((el) => {
      renamed.set(el.id, el.id + suffix);
      el.id += suffix;
    });
    if (!renamed.size) return;
    root.querySelectorAll('[for], [data-modal-open]').forEach((el) =>
      ['for', 'data-modal-open'].forEach((attr) => {
        const value = el.getAttribute(attr);
        if (value && renamed.has(value)) el.setAttribute(attr, renamed.get(value));
      }));
  };

  const canvas = (label, body) => {
    const wrap = document.createElement('div');
    wrap.className = 'demo-canvas';
    const tag = document.createElement('span');
    tag.className = 'demo-canvas-label';
    tag.textContent = label;
    wrap.append(tag, body);
    return wrap;
  };

  document.querySelectorAll('.demo > .demo-body').forEach((body) => {
    // Frames, chrome previews and cards are page-level: a card inside a card body
    // is a nesting mistake, so those demos get the page canvas only. Same for
    // data-canvas="page": a second set of triggers for a dialog, toast or menu
    // adds nothing.
    if (body.dataset.canvas === 'page' || body.querySelector('iframe, .chrome, .card')) return;

    const wraps = document.createElement('div');
    wraps.className = 'demo-canvases';
    body.replaceWith(wraps);

    // The card canvas is a copy of the page one (ids suffixed to stay unique).
    const card = document.createElement('div');
    card.className = 'card';
    const cardBody = document.createElement('div');
    cardBody.className = 'card-body ' + body.className;
    cardBody.innerHTML = body.innerHTML;
    // Triggers marked page-only stay out of the copy: one set is enough.
    cardBody.querySelectorAll('[data-canvas="page"]').forEach((el) => el.remove());
    cloneIds(cardBody, '-card');
    card.append(cardBody);
    // Behaviour components in the copy need their own instance.
    cardBody.querySelectorAll('[data-typeahead]').forEach((el) => window.aurora?.typeahead?.(el));

    wraps.append(canvas('page', body), canvas('card body', card));
  });

  // Copy buttons on snippets.
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pre = btn.closest('.demo')?.querySelector('pre');
      if (!pre) return;
      try {
        await navigator.clipboard.writeText(pre.textContent);
        btn.textContent = 'copied';
      } catch {
        btn.textContent = 'copy failed';
      }
      setTimeout(() => { btn.textContent = 'copy'; }, 1200);
    });
  });
})();

// Toast demo buttons on the components page.
document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-demo-toast]');
  if (!trigger || !window.aurora?.toast) return;
  const kind = trigger.dataset.demoToast;
  const messages = {
    success: ['Job saved', 'success', 'Backup complete'],
    danger: ['Webhook delivery failed after 3 retries.', 'danger', 'Crawl failed'],
    warning: ['Retrying in 30 s.', 'warning', 'Rate limit reached'],
    info: ['1 204 of 3 000 artifacts written.', 'info', 'Syncing'],
    sticky: ['Kept until dismissed.', 'info', 'Crawl stopped'],
  };
  const [message, variant, title] = messages[kind] || ['Saved', '', ''];
  window.aurora.toast(message, { variant, title, timeout: kind === 'sticky' ? 0 : 4000 });
});
