// App folder: apps grouped in a folder.

const ICONS = {
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>',
};

export default {
  name: 'App folder',
  description: 'Shortcuts to your apps, grouped in a folder. They stay on the bar too.',
  icon: ICONS.folder,
  size: '2x2',
  sizes: ['2x2', '2x4', '4x2', '4x4'],
  dynamicSize: true,
  hideName: true, // the icons say what it is
  create: () => ({ ids: [] }),
  mount(body, w, api) {
    const d = w.data;
    body.innerHTML = '<div class="fd-grid"></div>';
    const grid = body.querySelector('.fd-grid');
    const all = () => api.apps?.all() || [];
    // Drop ids of apps that were deleted since.
    // Apps this mode has (a folder moved from another mode keeps the others for when it goes back).
    const mine = () => (d.ids || []).filter((id) => all().some((a) => a.id === id));
    const appIcon = (app) => { const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.dataset.appIcon = app.id; img.src = api.apps.icon(app); return img; };
    const changed = () => { api.save(); api.apps.changed(); draw(); };
    const compact = () => !!d.compact;
    let dragId = null;

    function put(id) {
      if (!id || mine().includes(id) || !all().some((a) => a.id === id)) return;
      d.ids = d.ids || [];
      const before = w.size;
      if (!compact() && !api.fitFolder?.(mine().length + 1)) return; // grows if needed; refuses when there's no room
      d.ids.push(id);
      api.save();
      api.apps.changed();
      if (w.size !== before) api.refresh?.(); // rebuild so the widget's size class updates
      else draw();
    }
    // One app tile: icon, name, an × to take it out, and drag to reorder.
    function tile(id, list = grid) {
        const app = all().find((a) => a.id === id);
        const a = document.createElement('a');
        a.className = 'fd-app';
        a.href = app.url;
        a.title = app.name;
        if (d.newTab) { a.target = '_blank'; a.rel = 'noopener'; }
        a.append(appIcon(app));
        a.insertAdjacentHTML('beforeend', `<span class="fd-name"></span><button type="button" class="fd-out" title="Remove from folder">${ICONS.x}</button>`);
        a.querySelector('.fd-name').textContent = app.name;
        const out = a.querySelector('.fd-out');
        out.setAttribute('aria-label', `Remove ${app.name} from this folder`);
        out.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          d.ids = (d.ids || []).filter((x) => x !== id);
          changed();
        });
        // drag to reorder inside the folder
        a.addEventListener('dragstart', (e) => { dragId = id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/uri-list', app.url); a.classList.add('dragging'); });
        a.addEventListener('dragend', () => { dragId = null; draw(); });
        a.addEventListener('dragover', (e) => {
          if (!dragId || dragId === id) return;
          e.preventDefault();
          const r = a.getBoundingClientRect();
          grid.querySelectorAll('.drop-before,.drop-after').forEach((x) => x.classList.remove('drop-before', 'drop-after'));
          a.classList.add(e.clientX < r.left + r.width / 2 ? 'drop-before' : 'drop-after');
        });
        a.addEventListener('drop', (e) => {
          if (!dragId) return;
          e.preventDefault();
          e.stopPropagation();
          const ids = mine().filter((x) => x !== dragId);
          ids.splice(ids.indexOf(id) + (a.classList.contains('drop-after') ? 1 : 0), 0, dragId);
          d.ids = ids;
          api.save();
          if (list !== grid) { draw(); pop?.redraw(); }
        });
        return a;
    }
    const addTile = (onClick) => {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'fd-app fd-add';
      add.setAttribute('aria-label', 'Add apps');
      add.innerHTML = '<span class="fd-plus" aria-hidden="true">+</span><span class="fd-name">Add</span>';
      add.addEventListener('click', onClick);
      return add;
    };
    let pop = null; // the open "More" popup, if any

    function draw() {
      grid.innerHTML = '';
      const ids = mine(), n = ids.length;
      grid.className = `fd-grid icon-${d.size || 'm'}` + (d.hideNames ? ' no-names' : '');
      if (compact()) {
        // Three apps, then More (the rest are in the popup) or Add when there's room.
        const more = n > 3;
        for (const id of ids.slice(0, more ? 3 : n)) grid.append(tile(id));
        if (more) grid.append(moreTile(ids.slice(3)));
        else grid.append(addTile(() => api.openPicker?.()));
        grid.style.setProperty('--cols', '2');
        grid.style.setProperty('--rows', '2');
      } else {
        for (const id of ids) grid.append(tile(id));
        // + while there's a free slot. When full, Add app is on right-click.
        if (n < (api.folderCap?.(w.size) ?? 4)) grid.append(addTile(() => api.openPicker?.()));
        grid.style.setProperty('--cols', String(api.folderCols?.(w.size) ?? 2));
        grid.style.setProperty('--rows', String(api.folderRows?.(w.size) ?? 2));
      }
      api.setCount(n ? `${n} app${n === 1 ? '' : 's'}` : '');
    }
    // "More": a tiny preview of the next apps; opens the whole folder.
    function moreTile(rest) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'fd-app fd-more';
      b.setAttribute('aria-label', `Show all ${mine().length} apps`);
      b.setAttribute('aria-haspopup', 'dialog');
      b.innerHTML = '<span class="fd-mini" aria-hidden="true"></span><span class="fd-name"></span>';
      b.querySelector('.fd-name').textContent = `+${rest.length} more`;
      const mini = b.querySelector('.fd-mini');
      for (const id of rest.slice(0, 4)) { const app = all().find((a) => a.id === id); if (app) mini.append(appIcon(app)); }
      b.addEventListener('click', () => openPop());
      return b;
    }

    // The whole folder in a popup that grows out of the widget, in the widget's own look.
    function openPop() {
      const cardEl = card();
      if (!cardEl || pop) return;
      const el = document.createElement('div');
      el.className = 'fd-pop ' + [...cardEl.classList].filter((c) => c.startsWith('bg-') || c === 'theme-own').join(' ');
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', d.title || 'App folder');
      el.innerHTML = '<div class="fd-pop-head"><span class="fd-pop-title"></span><span class="fd-pop-count"></span></div><div class="fd-grid fd-pop-grid"></div>';
      el.querySelector('.fd-pop-title').textContent = d.title || 'App folder';
      const list = el.querySelector('.fd-pop-grid');
      document.body.append(el);
      const redraw = () => {
        const ids = mine();
        list.className = `fd-grid fd-pop-grid icon-${d.size || 'm'}` + (d.hideNames ? ' no-names' : '');
        list.replaceChildren(...ids.map((id) => tile(id, list)), addTile(() => { closePop(); api.openPicker?.(); }));
        const k = ids.length + 1, cols = k <= 4 ? 2 : k <= 9 ? 3 : 4, rows = Math.ceil(k / cols);
        list.style.setProperty('--cols', cols);
        list.style.setProperty('--rows', rows);
        el.style.setProperty('--cols', cols);
        el.style.setProperty('--rows', rows);
        el.querySelector('.fd-pop-count').textContent = `${ids.length} app${ids.length === 1 ? '' : 's'}`;
        place();
      };
      // Centred on the widget, kept on screen.
      const place = () => {
        const r = cardEl.getBoundingClientRect(), pw = el.offsetWidth, ph = el.offsetHeight;
        el.style.left = Math.max(8, Math.min(r.left + r.width / 2 - pw / 2, innerWidth - pw - 8)) + 'px';
        el.style.top = Math.max(8, Math.min(r.top + r.height / 2 - ph / 2, innerHeight - ph - 8)) + 'px';
      };
      // Grows out of the widget's own box (and shrinks back into it).
      const fromCard = () => {
        const r = cardEl.getBoundingClientRect(), p = el.getBoundingClientRect();
        return `translate(${r.left - p.left}px, ${r.top - p.top}px) scale(${r.width / p.width}, ${r.height / p.height})`;
      };
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const onDown = (e) => { if (!el.contains(e.target) && !cardEl.contains(e.target)) closePop(); };
      const onKey = (e) => { if (e.key === 'Escape') closePop(); };
      function closePop() {
        if (!pop) return;
        pop = null;
        document.removeEventListener('pointerdown', onDown, true);
        document.removeEventListener('keydown', onKey);
        const done = () => { el.remove(); cardEl.classList.remove('fd-popped'); };
        if (still) return done();
        el.animate([{ transform: 'none', opacity: 1 }, { transform: fromCard(), opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.then(done, done);
      }
      pop = { redraw, close: closePop };
      redraw();
      cardEl.classList.add('fd-popped'); // the widget's own tiles step back while the popup is open
      if (!still) el.animate([{ transform: fromCard(), opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.9,.25,1)' });
      list.addEventListener('click', (e) => { if (e.target.closest('a.fd-app') && !e.target.closest('.fd-out')) closePop(); });
      list.addEventListener('click', (e) => { if (e.target.closest('.fd-out')) setTimeout(() => { draw(); pop?.redraw(); }, 0); });
      setTimeout(() => { document.addEventListener('pointerdown', onDown, true); document.addEventListener('keydown', onKey); }, 0);
      list.querySelector('.fd-app')?.focus({ preventScroll: true });
    }

    // Drag an app from the bar onto the folder.
    const card = () => body.closest('.widget');
    body.addEventListener('dragover', (e) => {
      if (!e.dataTransfer.types.includes('application/x-app-id')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      card()?.classList.add('fd-over');
    });
    body.addEventListener('dragleave', (e) => { if (!body.contains(e.relatedTarget)) card()?.classList.remove('fd-over'); });
    body.addEventListener('drop', (e) => {
      card()?.classList.remove('fd-over');
      const id = e.dataTransfer.getData('application/x-app-id');
      if (!id) return;
      e.preventDefault();
      put(id);
    });
    draw();
  },
  ownName: true, // its own "Show folder name" switch instead of the generic Name pill
  settings: (w, ctx) => [
    { label: 'Folder name', text: true, placeholder: 'App folder', get: () => w.data.title, set: (v) => { w.data.title = v; } },
    {
      label: 'Layout', choice: [['grow', 'Expanded'], ['compact', 'Compact']], redraw: true,
      hint: () => (w.data.compact ? 'A small square: three apps and More for the rest' : 'Grows to show every app'),
      get: () => (w.data.compact ? 'compact' : 'grow'),
      set: (v) => {
        if (v === 'compact') { w.data.compact = true; w.size = '2x2'; return; }
        w.data.compact = false;
        ctx.fitFolder?.((w.data.ids || []).length + 1); // grows back to fit them all
      },
    },
    { label: 'Show folder name', hint: 'Off hides the folder’s title bar', get: () => !!w.showName, set: (v) => { w.showName = v; } },
    { label: 'Show app names', hint: 'Icons shrink a little to make room', get: () => !w.data.hideNames, set: (v) => { w.data.hideNames = !v; } },
    { label: 'Open apps in a new tab', get: () => !!w.data.newTab, set: (v) => { w.data.newTab = v; } },
    { label: 'Icon size', choice: [['s', 'S'], ['m', 'M'], ['l', 'L']], get: () => w.data.size || 'm', set: (v) => { w.data.size = v; } },
    {
      actions: [
        { label: 'Add apps…', run: () => { setTimeout(() => ctx.openPicker?.(), 0); } },
        { label: 'Empty folder', disabled: () => !(w.data.ids || []).length, run: () => { w.data.ids = []; } },
      ],
    },
  ],
};
