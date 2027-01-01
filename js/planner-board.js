// Vision board: pictures, notes, words and stickers you move around freely, with connectors between them.
// What's saved is in js/plan-store.js (`boards`); each picture is kept by itself under `pic:<id>`. Look: board.css.
import { esc, clamp, uid, calm, I } from './widget-kit.js';
import { boards } from './plan-store.js';
import { savePic, showPic, picsIn } from './pics.js';
import { openMenu } from './todo-pop.js';
import { M } from './planner-menu.js';
import { BIN, openBox, closeItem } from './planner-item.js';
import { G, COLOR, INNER, put, kindClass, btn, dots, stickers } from './board-kit.js';
import { welcomeBoard } from './planner-welcome.js';
import { PAPERS, INKS, FRAMES, ARROWS, SHAPES, GROUNDS, PATTERNS, STARTS, isLight, setGround, startBoard, curveOf, bendTo } from './board-core.js';

/** env: toast(text, undo), draw() → the planner's page again */
export function createBoard(env) {
  let el = null, world, svg, layer, bar, tray, at = null, view = null, picked = null, writing = null, linking = false, open = '';
  const views = new Map(), undo = [], redo = [];
  const board = () => { const l = boards.get().list; return l.find((b) => b.id === at) || l[0]; };
  const item = (id) => board().items.find((x) => x.id === id), link = (id) => board().links.find((l) => l.id === id);
  const node = (id) => layer.querySelector(`[data-id="${id}"]`);

  /* ---------------- saving ---------------- */
  const snap = () => { const { items, links, bg, pat } = board(); return JSON.stringify({ items, links, bg, pat }); };
  const ink = () => (isLight(board().bg) ? 'dark' : 'white');
  /** fn(board): set values, it runs twice (see plan-store.js). */
  function change(fn, { keep = true } = {}) {
    const id = board().id;
    if (keep) { undo.push([id, snap()]); if (undo.length > 80) undo.shift(); redo.length = 0; }
    boards.change((d) => { const b = d.list.find((x) => x.id === id); if (b) fn(b); });
  }
  const patch = (id, v) => change((b) => { const x = [...b.items, ...b.links].find((y) => y.id === id); if (x) Object.assign(x, v); });
  function back(from, to) {
    stopWriting();
    const last = from.findLastIndex(([id]) => id === board().id);
    if (last < 0) return;
    const [[id, was]] = from.splice(last, 1);
    to.push([id, snap()]);
    change((b) => Object.assign(b, JSON.parse(was)), { keep: false });
    pick(null); env.draw();
  }
  const top = () => Math.max(0, ...board().items.map((x) => x.z)) + 1;

  /* ---------------- looking around ---------------- */
  const show = () => {
    world.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
    el.style.setProperty('--k', view.k); el.style.setProperty('--vx', `${view.x}px`); el.style.setProperty('--vy', `${view.y}px`);
    el.querySelector('.vb-zoom b').textContent = `${Math.round(view.k * 100)}%`;
    placeBar();
  };
  const here = (cx, cy) => { const r = el.getBoundingClientRect(); return [(cx - r.left - view.x) / view.k, (cy - r.top - view.y) / view.k]; };
  const middle = () => { const r = el.getBoundingClientRect(); return here(r.left + r.width / 2, r.top + r.height / 2); };
  function zoom(k, cx, cy) {
    const r = el.getBoundingClientRect(), px = (cx ?? r.left + r.width / 2) - r.left, py = (cy ?? r.top + r.height / 2) - r.top, to = clamp(k, 0.2, 3);
    view.x = px - ((px - view.x) / view.k) * to; view.y = py - ((py - view.y) / view.k) * to; view.k = to;
    show();
  }
  /** Everything in sight, no bigger than it is. */
  function fit() {
    const r = el.getBoundingClientRect(), all = board().items.map(boxOf);
    if (!all.length) { view.k = 1; view.x = r.width / 2; view.y = r.height / 2; return show(); }
    const reach = (b) => Math.hypot(b.w, b.h) / 2 * 0.86;
    const x1 = Math.min(...all.map((b) => b.cx - Math.max(b.w / 2, reach(b) * 0.8))), x2 = Math.max(...all.map((b) => b.cx + Math.max(b.w / 2, reach(b) * 0.8)));
    const y1 = Math.min(...all.map((b) => b.cy - b.h / 2 - 12)), y2 = Math.max(...all.map((b) => b.cy + b.h / 2 + 12));
    view.k = clamp(Math.min((r.width - 80) / (x2 - x1), (r.height - 130) / (y2 - y1)), 0.2, 1);
    view.x = r.width / 2 - ((x1 + x2) / 2) * view.k; view.y = (r.height - 56) / 2 - ((y1 + y2) / 2) * view.k;
    show();
  }

  /* ---------------- drawing ---------------- */
  // x and y are an item's middle, so turning and sizing it keeps it in place.
  function boxOf(x) { const n = node(x.id); return { cx: x.x, cy: x.y, w: n?.offsetWidth || x.w, h: n?.offsetHeight || x.h || x.w, r: x.r }; }
  const picture = async (img, id) => { if (!(await showPic(img, id))) img.closest('.vb-i')?.classList.add('lost'); };
  function draw() {
    if (!el?.isConnected) return;
    const b = board(), ids = new Set(b.items.map((x) => x.id));
    el.style.setProperty('--ground', b.bg || 'transparent'); el.dataset.pat = b.pat; el.classList.toggle('lit', isLight(b.bg)); el.classList.toggle('solid', !!b.bg);
    for (const n of [...layer.children]) if (!ids.has(n.dataset.id)) n.remove();
    for (const x of b.items) {
      let n = node(x.id);
      if (!n) {
        n = document.createElement('div');
        n.dataset.id = x.id; n.innerHTML = INNER[x.kind](x);
        layer.append(n);
        if (x.kind === 'photo') picture(n.firstChild, x.pic);
        if (fresh.delete(x.id) && !calm()) n.animate([{ opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1 }], { duration: 300, easing: 'cubic-bezier(.32, .72, 0, 1)' });
      }
      n.className = `${kindClass(x)}${picked === x.id ? ' on' : ''}${writing === x.id ? ' writing' : ''}${n.classList.contains('lost') ? ' lost' : ''}`;
      if (x.color) { n.style.setProperty('--c', COLOR[x.color]); n.classList.toggle('dim', x.color === 'dark'); }
      const t = n.querySelector('.vb-t');
      if (t && writing !== x.id) { if (t.textContent !== x.text) t.textContent = x.text; t.hidden = x.kind === 'photo' && x.frame !== 'print'; }
      put(n, x);
    }
    drawLinks();
    el.querySelector('.vb-none').hidden = b.items.length > 0;
    if (picked && !ids.has(picked) && !link(picked)) picked = null;
    drawBar();
  }
  function drawLinks(draft = '') {
    const b = board();
    svg.innerHTML = b.links.map((l) => {
      const p = item(l.a), q = item(l.b);
      if (!p || !q) return '';
      const c = curveOf(boxOf(moved.get(p.id) || p), boxOf(moved.get(q.id) || q), bent?.id === l.id ? bent.bend : l.bend, l.arrow);
      return `<g data-link="${l.id}" class="${picked === l.id ? 'on' : ''}" style="color:${COLOR[l.color]}"><path class="hit" d="${c.d}"/><path d="${c.d}" ${l.dash ? 'stroke-dasharray="2 9"' : ''}/><path d="${c.heads}"/>${picked === l.id ? `<circle class="grip" cx="${c.mid[0]}" cy="${c.mid[1]}" r="${7 / view.k}"/>` : ''}</g>`;
    }).join('') + draft;
  }
  const fresh = new Set(), moved = new Map(); let bent = null;

  /* ---------------- the bar over what's picked ---------------- */
  function drawBar() {
    const x = picked && item(picked), l = picked && !x && link(picked);
    for (const n of layer.children) n.classList.toggle('on', n.dataset.id === picked);
    el.classList.toggle('linking', linking);
    el.querySelector('[data-tool=link]').setAttribute('aria-pressed', String(linking));
    bar.hidden = !(x || l) || !!busy;
    if (x) {
      const paint = x.color ? dots(x.kind === 'note' ? PAPERS : INKS, x.color) : '';
      bar.innerHTML = `${x.kind === 'sticker' && !SHAPES.includes(x.s) ? '' : paint}${x.frame ? btn('frame', G.frame, 'Change frame') : ''}${x.font ? btn('font', G.font, 'Handwriting', `aria-pressed="${x.font === 'hand'}"`) : ''}${btn('front', G.front, 'Bring to front')}${btn('copy', G.copy, 'Duplicate')}${btn('del', BIN, 'Delete')}`;
      node(x.id)?.append(hands);
    } else hands.remove();
    if (l) bar.innerHTML = `${dots(INKS, l.color)}${btn('arrow', G[l.arrow], { end: 'Arrow at the end', none: 'No arrow', both: 'Arrow at both ends' }[l.arrow])}${btn('flip', G.turn, 'Turn around')}${btn('dash', l.dash ? G.dash : G.solid, l.dash ? 'Dotted' : 'Solid')}${btn('del', BIN, 'Delete')}`;
    placeBar();
  }
  const hands = document.createElement('div');
  hands.className = 'vb-hands';
  hands.innerHTML = `<i data-h="size" title="Resize"></i><i data-h="turn" title="Turn">${G.turn}</i>${['n', 'e', 's', 'w'].map((d) => `<i data-h="link" class="${d}" title="Drag to connect"></i>`).join('')}`;
  function placeBar() {
    if (!el || bar.hidden) return;
    const r = el.getBoundingClientRect(), x = item(picked), l = link(picked);
    let cx, y;
    if (x) { const q = node(x.id)?.getBoundingClientRect(); if (!q) return; cx = q.left + q.width / 2 - r.left; y = q.top - r.top - 74; if (y < 8) y = Math.min(q.bottom - r.top + 34, r.height - 120); }
    else if (l) { const g = svg.querySelector(`[data-link="${l.id}"] .grip`)?.getBoundingClientRect(); if (!g) return; cx = g.left + g.width / 2 - r.left; y = g.top - r.top - 66; if (y < 8) y += 96; }
    bar.style.left = `${clamp(cx, bar.offsetWidth / 2 + 10, r.width - bar.offsetWidth / 2 - 10)}px`; bar.style.top = `${y}px`;
  }
  const pick = (id) => { if (writing && writing !== id) stopWriting(); picked = id; draw(); };

  /* ---------------- adding ---------------- */
  function add(v, where = null) {
    const [x, y] = where || middle(), n = board().items.length, off = where ? 0 : (n % 5) * 18 - 36;
    const it = { id: uid(), x: x + off, y: y + off, w: 200, r: 0, z: top(), ...v };
    fresh.add(it.id);
    change((b) => { if (!b.items.some((i) => i.id === it.id)) b.items.push(structuredClone(it)); });
    pick(it.id);
    return it;
  }
  const tilt = () => +(Math.random() * 7 - 3.5).toFixed(1);
  const MAKE = {
    note: (where) => write(add({ kind: 'note', text: '', color: PAPERS[1 + (board().items.filter((x) => x.kind === 'note').length % 8)], font: 'hand', w: 190, h: 150, r: tilt() / 2 }, where).id),
    text: (where) => write(add({ kind: 'text', text: '', color: ink(), font: 'plain', size: 40 }, where).id),
  };
  async function addPicture(blob, where = null) {
    if (!/^image\//.test(blob.type)) return false;
    try {
      const { id, ar, clear } = await savePic(blob);
      add({ kind: 'photo', pic: id, ar, frame: clear ? 'plain' : 'print', text: '', w: ar > 1 ? 250 : 200, r: tilt() }, where);
      return true;
    } catch { env.toast('That picture couldn’t be added'); return false; }
  }
  async function addPictures(list, where) { let i = 0; for (const f of list) if (await addPicture(f, where && [where[0] + i * 34, where[1] + i * 34])) i++; return i; }
  async function fromAddress(url, where) {
    try { const r = await fetch(url); const b = await r.blob(); return r.ok && addPicture(b, where); } catch { env.toast('That picture couldn’t be added'); return false; }
  }

  /* ---------------- writing ---------------- */
  function write(id) {
    const n = node(id), t = n?.querySelector('.vb-t');
    if (!t || t.hidden) return;
    picked = writing = id; draw();
    t.contentEditable = 'plaintext-only'; t.focus({ preventScroll: true });
    const s = getSelection(); s.selectAllChildren(t); if (t.textContent) s.collapseToEnd();
  }
  function stopWriting() {
    if (!writing) return;
    const id = writing, x = item(id), t = node(id)?.querySelector('.vb-t');
    writing = null;
    if (!t || !x) return;
    const text = t.innerText.replace(/\n$/, '').slice(0, 4000);
    t.contentEditable = 'false'; t.blur();
    if (x.kind === 'text' && !text.trim()) { remove(id, true); return; }
    if (text !== x.text) patch(id, { text });
  }
  function remove(id, quiet = false) {
    if (picked === id) picked = null;
    change((b) => { b.items = b.items.filter((x) => x.id !== id); b.links = b.links.filter((l) => l.id !== id && l.a !== id && l.b !== id); });
    if (!quiet) env.toast('Deleted', () => back(undo, redo));
  }
  function twin(id) {
    const x = item(id);
    if (x) add({ ...structuredClone(x), id: uid(), z: top() }, [x.x + 26, x.y + 26]);
  }
  const next = (list, now) => list[(list.indexOf(now) + 1) % list.length];
  const DO = {
    color: (x, b) => patch(x.id, { color: b.dataset.v }), frame: (x) => patch(x.id, { frame: next(FRAMES, x.frame) }), font: (x) => patch(x.id, { font: x.font === 'hand' ? 'plain' : 'hand' }),
    front: (x) => patch(x.id, { z: top() }), copy: (x) => twin(x.id), del: (x) => remove(x.id), arrow: (x) => patch(x.id, { arrow: next(ARROWS, x.arrow) }), dash: (x) => patch(x.id, { dash: !x.dash }),
    flip: (x) => patch(x.id, { a: x.b, b: x.a, bend: -x.bend }),
  };

  /* ---------------- the pointer ---------------- */
  let busy = null;
  function down(e) {
    if (e.button && e.button !== 1) return;
    if (e.target.closest('.vb-tools, .vb-bar, .vb-zoom, .vb-tray, .vb-none button')) return;
    if (open) sheet('');
    const hand = e.target.closest('[data-h]')?.dataset.h, n = e.target.closest('.vb-i'), id = n?.dataset.id;
    if (id && writing === id && !hand) return; // choosing words in it
    if (e.target.closest('.grip')) return drag(e, 'bend');
    const line = e.target.closest('[data-link]');
    stopWriting();
    e.preventDefault(); el.focus({ preventScroll: true });
    if (e.button === 1) return drag(e, 'pan');
    if (id && (linking || hand === 'link')) return drag(e, 'link', id);
    if (id) { const again = picked === id; if (!again) pick(id); return drag(e, hand || 'move', id, again); }
    if (line) return pick(line.dataset.link);
    linking = false; pick(null);
    drag(e, 'pan');
  }
  function drag(e, what, id = null, again = false) {
    const x0 = e.clientX, y0 = e.clientY, from = { ...view }, x = id && { ...item(id) }, start = here(x0, y0), n = id && node(id);
    let live = false, to = null, end = null;
    const box = x && boxOf(x), l = what === 'bend' && link(picked);
    el.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (!live && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      if (!live) { live = true; busy = what; el.classList.add(`is-${what}`); if (what !== 'pan') bar.hidden = true; n?.classList.add('held'); }
      const [px, py] = here(ev.clientX, ev.clientY);
      if (what === 'pan') { view.x = from.x + ev.clientX - x0; view.y = from.y + ev.clientY - y0; show(); return; }
      if (what === 'bend') { bent = { id: l.id, bend: bendTo(boxOf(item(l.a)), boxOf(item(l.b)), px, py) }; drawLinks(); return; }
      if (what === 'link') {
        const over = [...layer.children].filter((m) => m !== n && inside(m, ev)).pop();
        for (const m of layer.children) m.classList.toggle('aim', m === over);
        to = over?.dataset.id || null; end = [px, py];
        const c = curveOf(box, to ? boxOf(item(to)) : { cx: px, cy: py, w: 1, h: 1, r: 0 }, 0.16);
        drawLinks(`<g class="draft"><path d="${c.d}"/><path d="${c.heads}"/></g>`);
        return;
      }
      const now = { ...x };
      if (what === 'move') { now.x = x.x + px - start[0]; now.y = x.y + py - start[1]; now.z = top(); }
      if (what === 'size') {
        const k = Math.max(0.05, Math.hypot(px - x.x, py - x.y) / Math.hypot(start[0] - x.x, start[1] - x.y));
        if (x.kind === 'text') now.size = clamp(x.size * k, 12, 300);
        else if (x.kind === 'note' && !ev.shiftKey) { const a = (-x.r * Math.PI) / 180, dx = px - x.x, dy = py - x.y; now.w = clamp(Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) * 2, 90, 900); now.h = clamp(Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) * 2, 60, 900); }
        else { now.w = clamp(x.w * k, 28, 1600); if (x.h) now.h = x.h * (now.w / x.w); }
      }
      if (what === 'turn') { let a = (Math.atan2(py - x.y, px - x.x) - Math.atan2(start[1] - x.y, start[0] - x.x)) * 180 / Math.PI + x.r; a = ((a + 540) % 360) - 180; const near = Math.round(a / 45) * 45; now.r = Math.abs(a - near) < 3 ? near : +a.toFixed(1); }
      moved.set(id, now); put(n, now); drawLinks();
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.classList.remove(`is-${what}`); n?.classList.remove('held'); busy = null;
      for (const m of layer.children) m.classList.remove('aim');
      if (!live) { if (what === 'move' && again) write(id); else drawBar(); if (what === 'link' && linking) pick(id); return; }
      if (moved.has(id)) { const v = moved.get(id); moved.clear(); patch(id, { x: v.x, y: v.y, w: v.w, r: v.r, z: v.z, ...(v.h ? { h: v.h } : {}), ...(v.size ? { size: v.size } : {}) }); }
      if (bent) { const v = bent; bent = null; patch(v.id, { bend: v.bend }); }
      if (what === 'link' && end) {
        linking = false;
        const fits = to || add({ kind: 'note', text: '', color: 'yellow', font: 'hand', w: 170, h: 120 }, end).id;
        if (!board().links.some((k) => (k.a === id && k.b === fits) || (k.a === fits && k.b === id))) {
          const nl = { id: uid(), a: id, b: fits, arrow: 'end', dash: false, bend: board().links.length % 2 ? -0.16 : 0.16, color: ink() };
          change((b) => { if (!b.links.some((k) => k.id === nl.id)) b.links.push({ ...nl }); }, { keep: !!to });
          if (to) pick(nl.id); else write(fits);
        }
      }
      drawLinks(); drawBar();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('lostpointercapture', up, { once: true });
  }
  const inside = (m, ev) => { const r = m.getBoundingClientRect(); return ev.clientX > r.left - 6 && ev.clientX < r.right + 6 && ev.clientY > r.top - 6 && ev.clientY < r.bottom + 6; };

  /* ---------------- the sticker sheet ---------------- */
  function sheet(what) {
    open = what === open ? '' : what;
    tray.hidden = !open;
    if (open) tray.innerHTML = stickers();
    for (const b of el.querySelectorAll('.vb-tools [data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === open || (b.dataset.tool === 'link' && linking)));
  }
  const stick = (s) => { add({ kind: 'sticker', s, color: s === 'tape' ? 'yellow' : ink(), w: s === 'ring' || s === 'line' ? 170 : s === 'tape' ? 120 : 84, r: SHAPES.includes(s) ? 0 : tilt() * 2 }); sheet(''); };
  const TOOL = {
    photo: () => file.click(), note: () => MAKE.note(), text: () => MAKE.text(), sticker: () => sheet('sticker'),
    link: () => { linking = !linking; picked = null; if (linking && board().items.length < 2) { linking = false; env.toast('Add two things first, then connect them'); } draw(); },
  };
  const file = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
  file.addEventListener('change', async () => { await addPictures([...file.files]); file.value = ''; });

  /* ---------------- putting it on the page ---------------- */
  function build(host) {
    el = host; at = board().id; view = views.get(at) || null;
    el.tabIndex = -1;
    el.innerHTML = `<div class="vb-world"><svg class="vb-links" aria-hidden="true"></svg><div class="vb-items"></div></div>
      <div class="vb-none" hidden><p>Paste or drop a picture here, or start with a note.</p></div>
      <div class="vb-bar" role="toolbar" aria-label="Change it" hidden></div>
      <div class="vb-tray" hidden></div>
      <div class="vb-tools" role="toolbar" aria-label="Add">${[['photo', 'Picture'], ['note', 'Note'], ['text', 'Text'], ['sticker', 'Sticker'], ['link', 'Connector']].map(([k, n]) => `<button type="button" data-tool="${k}" aria-label="${n}" aria-pressed="false">${G[k]}<span>${n}</span></button>`).join('')}</div>
      <div class="vb-zoom"><button type="button" data-z="-1" aria-label="Zoom out" title="Zoom out">${G.minus}</button><b>100%</b><button type="button" data-z="1" aria-label="Zoom in" title="Zoom in">${I.plus}</button><button type="button" data-z="0" aria-label="Show everything" title="Show everything">${G.fit}</button></div>`;
    world = el.querySelector('.vb-world'); svg = el.querySelector('svg.vb-links'); layer = el.querySelector('.vb-items'); bar = el.querySelector('.vb-bar'); tray = el.querySelector('.vb-tray');
    const first = !view;
    view ||= { x: 0, y: 0, k: 1 }; views.set(at, view);
    draw();
    if (first) fit(); else show();
    el.addEventListener('pointerdown', down);
    el.addEventListener('dblclick', (e) => { if (e.target === el || e.target === svg || e.target === world || e.target === layer) MAKE.note(here(e.clientX, e.clientY)); });
    el.addEventListener('wheel', (e) => {
      if (e.target.closest('.vb-tray')) return;
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) zoom(view.k * Math.exp(-clamp(e.deltaY, -60, 60) * 0.01), e.clientX, e.clientY);
      else { view.x -= e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; view.y -= e.shiftKey && !e.deltaX ? 0 : e.deltaY; show(); }
    }, { passive: false });
    el.addEventListener('focusout', (e) => { if (e.target.classList?.contains('vb-t')) setTimeout(() => { if (writing && document.activeElement !== e.target) stopWriting(); }, 0); });
    el.addEventListener('input', () => { if (writing) { drawLinks(); placeBar(); } });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tool) { stopWriting(); if (b.dataset.tool !== 'link') linking = false; if (b.dataset.tool !== 'sticker' && open) sheet(''); TOOL[b.dataset.tool](); }
      if (b.dataset.b) { stopWriting(); const x = item(picked) || link(picked); if (x) DO[b.dataset.b](x, b); }
      if (b.dataset.z) { if (b.dataset.z === '0') fit(); else zoom(view.k * (b.dataset.z > 0 ? 1.2 : 1 / 1.2)); }
      if (b.dataset.s) stick(b.dataset.s);
    });
    bar.addEventListener('pointerdown', (e) => e.preventDefault()); // keeps the words being written picked
    tray.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); const s = e.target.elements.t.value.trim(); if (s) stick(s); });
    el.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].some((t) => t === 'Files' || t === 'text/uri-list' || t === 'text/plain')) { e.preventDefault(); e.stopPropagation(); el.classList.add('drop'); } });
    el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove('drop'); });
    el.addEventListener('drop', (e) => {
      e.preventDefault(); e.stopPropagation(); el.classList.remove('drop');
      take(e.dataTransfer, here(e.clientX, e.clientY));
    });
  }
  /** What's pasted or dropped: pictures first, else a picture on a web page, else words. */
  async function take(data, where = null) {
    const { files, url, text } = picsIn(data);
    if (files.length) return addPictures(files, where);
    if (url && await fromAddress(url, where)) return true;
    if (text) add({ kind: 'note', text: text.slice(0, 4000), color: 'white', font: 'plain', w: 210, h: 110 }, where);
    return true;
  }
  const active = () => el?.isConnected && el.closest('.pl:not([hidden])') && !document.querySelector('.pl-scrim, dialog[open]');
  const typing = () => document.activeElement?.matches?.('input, textarea, [contenteditable]:not([contenteditable="false"])');
  document.addEventListener('paste', (e) => { if (!active() || typing()) return; e.preventDefault(); take(e.clipboardData); });
  addEventListener('keydown', (e) => {
    if (!active()) return;
    if (e.key === 'Escape' && (writing || picked || linking || open)) { e.preventDefault(); if (writing) { const id = writing; stopWriting(); if (item(id)) pick(id); } else { linking = false; if (open) sheet(''); pick(null); } return; }
    if (typing()) return;
    if (full && e.key === 'Escape') { e.preventDefault(); setFull(false); return; }
    const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), x = item(picked);
    const run = (fn) => { e.preventDefault(); fn(); };
    if (mod && k === 'z') return run(() => (e.shiftKey ? back(redo, undo) : back(undo, redo)));
    if (mod && k === 'y') return run(() => back(redo, undo));
    if (mod && k === 'd' && x) return run(() => twin(x.id));
    if (mod || e.altKey) return;
    if ((k === 'backspace' || k === 'delete') && picked) return run(() => remove(picked));
    if (k === 'f') return run(() => setFull(!full));
    if (k === 'enter' && x) return run(() => write(x.id));
    const step = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k], by = e.shiftKey ? 20 : 4;
    if (step && x) run(() => patch(x.id, { x: x.x + step[0] * by, y: x.y + step[1] * by }));
  });
  boards.watch(() => { if (el?.isConnected && !busy) draw(); });
  addEventListener('resize', () => { if (el?.isConnected) placeBar(); });

  /* ---------------- more than one board ---------------- */
  const goTo = (id) => { stopWriting(); at = id; picked = null; linking = false; view = views.get(id) || null; layer.replaceChildren(); const first = !view; view ||= { x: 0, y: 0, k: 1 }; views.set(id, view); draw(); if (first) fit(); else show(); env.draw(); };
  const rename = () => setTimeout(() => { const i = document.querySelector('.vb-name input'); i?.focus(); i?.select(); }, 60);
  /** A new board next to the open one, opened. */
  function addBoard(b, then = () => {}) {
    const now = board().id;
    if (boards.get().list.length >= 40) return env.toast('That’s 40 boards. Delete one first');
    boards.change((d) => { if (!d.list.some((x) => x.id === b.id)) d.list.splice(d.list.findIndex((x) => x.id === now) + 1, 0, structuredClone(b)); });
    goTo(b.id); then();
  }
  function dropBoard(id) {
    const list = boards.get().list, i = list.findIndex((x) => x.id === id), gone = structuredClone(list[i]), only = list.length === 1 && startBoard('blank', uid);
    if (only) boards.change((d) => { if (!d.list.some((x) => x.id === only.id)) d.list.push(structuredClone(only)); });
    if (board().id === id) goTo((only || list[i + 1] || list[i - 1]).id);
    boards.change((d) => { d.list = d.list.filter((x) => x.id !== id); });
    env.draw();
    env.toast('Board deleted', () => { boards.change((d) => { if (!d.list.some((x) => x.id === id)) d.list.splice(i, 0, structuredClone(gone)); if (only) d.list = d.list.filter((x) => x.id !== only.id || x.items.length); }); goTo(id); });
  }
  /** What can be done with a board: the open one, or the one whose tab was right clicked. */
  function boardMenu(b, id) {
    const x = boards.get().list.find((y) => y.id === id);
    openMenu(b, 'Board', [{ value: 'name', label: 'Rename' }, { value: 'copy', label: 'Duplicate' }, { value: 'look', label: 'Colour' }, ...(x.items.length ? [{ value: 'clear', label: 'Clear everything' }] : []), { value: 'del', label: 'Delete' }], '', (v) => {
      if (v !== 'del' && v !== 'copy' && board().id !== id) goTo(id);
      if (v === 'name') rename();
      if (v === 'copy') { if (board().id !== id) goTo(id); addBoard({ ...structuredClone(x), id: uid(), name: `${x.name} copy`.slice(0, 60) }); }
      if (v === 'look') look(el.parentNode.querySelector('[data-a="vlook"]').getBoundingClientRect());
      if (v === 'clear') { pick(null); change((y) => { y.items = []; y.links = []; }); env.toast('Cleared', () => back(undo, redo)); }
      if (v === 'del') dropBoard(id);
    });
  }
  /** The board's colour and pattern. They show at once. */
  function look(near) {
    stopWriting();
    openBox('Board colour', (form) => {
      const draw = () => {
        const { bg, pat } = board(), own = bg && !GROUNDS.some(([c]) => c === bg);
        form.innerHTML = `<div class="it-top"><h3>Board colour</h3><button type="button" class="pl-btn ic" data-x aria-label="Close" title="Close">${I.x}</button></div>
          <div class="vb-grounds" role="radiogroup" aria-label="Colour">${GROUNDS.map(([c, n]) => `<button type="button" role="radio" data-g="${c}" class="${c ? '' : 'glass'}" style="--c:${c || 'transparent'}" aria-checked="${c === bg}" aria-label="${n}" title="${n}"></button>`).join('')}<label class="any" title="Any colour" ${own ? `style="--c:${bg}" data-on` : ''}><input type="color" value="${bg || '#7a7bb8'}" aria-label="Any colour"></label></div>
          <div class="vb-pats" role="radiogroup" aria-label="Pattern">${PATTERNS.map(([k, n]) => `<button type="button" role="radio" data-p="${k}" aria-checked="${k === pat}"><i class="p-${k}"></i>${n}</button>`).join('')}</div>`;
      };
      form.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if ('x' in b.dataset) return closeItem();
        if ('g' in b.dataset) change((y) => setGround(y, b.dataset.g)); else change((y) => { y.pat = b.dataset.p; });
        draw(); env.draw(); form.querySelector(`[data-${'g' in b.dataset ? 'g' : 'p'}="${'g' in b.dataset ? b.dataset.g : b.dataset.p}"]`)?.focus();
      });
      form.addEventListener('change', (e) => { if (e.target.type === 'color') { const c = e.target.value; change((y) => setGround(y, c)); draw(); env.draw(); form.querySelector('.any input').focus(); } });
      form.addEventListener('input', (e) => { if (e.target.type === 'color') el.style.setProperty('--ground', e.target.value); });
      form.addEventListener('submit', (e) => e.preventDefault());
      draw(); form.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true });
    }, { near });
  }

  /* ---------------- all over the tab ---------------- */
  let full = false, growing = null;
  /** The board takes the whole tab, or goes back to its place. What's on it stays where it is on the screen. */
  function setFull(to) {
    if (!el?.isConnected || to === full || growing) return;
    const root = el.closest('.pl'), ease = { duration: calm() ? 1 : 460, easing: 'cubic-bezier(.4, 0, .1, 1)' }, a = el.getBoundingClientRect();
    const size = (on) => { root.classList.toggle('vb-full', on); document.body.classList.toggle('vb-whole', on); };
    const cut = (in_, out) => `inset(${in_.top - out.top}px ${out.right - in_.right}px ${out.bottom - in_.bottom}px ${in_.left - out.left}px round 30px)`;
    const follow = (p, q) => { view.x += p.left - q.left; view.y += p.top - q.top; show(); };
    full = to; el.classList.add('still'); // its entrance doesn't play again
    if (to) {
      root.classList.add('vb-cover'); size(true); env.draw();
      const b = el.getBoundingClientRect(); follow(a, b);
      growing = el.animate([{ clipPath: cut(a, b) }, { clipPath: 'inset(0 0 0 0 round 0px)' }], ease);
      growing.finished.catch(() => {}).finally(() => { growing = null; });
      return;
    }
    size(false); const b = el.getBoundingClientRect(); size(true); root.classList.remove('vb-cover');
    growing = el.animate([{ clipPath: 'inset(0 0 0 0 round 0px)' }, { clipPath: cut(b, a) }], ease);
    growing.finished.catch(() => {}).finally(() => { growing = null; if (!full) { size(false); if (el.isConnected) { follow(a, el.getBoundingClientRect()); env.draw(); } } });
  }
  const plain = () => { full = false; growing?.cancel(); document.body.classList.remove('vb-whole'); el?.closest('.pl')?.classList.remove('vb-full', 'vb-cover'); };

  const on = {
    vgo: (b) => { if (b.dataset.id !== board().id) goTo(b.dataset.id); else rename(); return false; },
    vnew: (b) => { openMenu(b, 'New board', [...STARTS, ['welcome', 'Welcome']].map(([value, label]) => ({ value, label })), '', async (v) => { if (v === 'welcome') addBoard(await welcomeBoard()); else addBoard(startBoard(v, uid), rename); }); return false; },
    vmore: (b) => { boardMenu(b, board().id); return false; },
    vlook: (b) => { look(b.getBoundingClientRect()); return false; },
    vfull: () => { setFull(!full); return false; },
    vname: (t) => { const { id } = board(); if (t) boards.change((d) => { const b = d.list.find((x) => x.id === id); if (b) b.name = t; }); },
  };
  const tabs = () => { const { list } = boards.get(), now = board().id; return list.length < 2 ? '' : list.map((b) => `<button type="button" role="tab" class="vb-tab" draggable="true" data-k="${b.id}" data-a="vgo" data-id="${b.id}" aria-selected="${b.id === now}" title="${esc(b.name)}"><i class="${b.bg ? '' : 'glass'}" style="--c:${b.bg || 'transparent'}"></i><span>${esc(b.name)}</span></button>`).join(''); };
  const ib = (a, icon, name) => `<button type="button" class="pl-ic" data-a="${a}" aria-label="${name}" title="${name}">${icon}</button>`;
  /** Tabs: right click for their menu, drag to put them in another order. */
  function bindTabs(main) {
    let moving = null;
    const tab = (e) => e.target.closest?.('.vb-tab');
    main.addEventListener('contextmenu', (e) => { const t = tab(e); if (t) { e.preventDefault(); boardMenu(t, t.dataset.id); } });
    main.addEventListener('dragstart', (e) => { const t = tab(e); if (!t) return; moving = t.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-board', moving); });
    main.addEventListener('dragover', (e) => {
      const t = moving && tab(e);
      if (!moving) return;
      if (t) e.preventDefault();
      if (!t || t.dataset.id === moving) return;
      const ids = boards.get().list.map((b) => b.id), r = t.getBoundingClientRect(), from = ids.indexOf(moving), to = ids.indexOf(t.dataset.id);
      if (from < to ? e.clientX < r.left + r.width / 2 : e.clientX > r.left + r.width / 2) return;
      ids.splice(to, 0, ...ids.splice(from, 1));
      boards.change((d) => { d.list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); }); env.draw();
    });
    main.addEventListener('drop', (e) => { if (moving) e.preventDefault(); });
    main.addEventListener('dragend', () => { moving = null; });
  }
  return {
    on,
    bind: bindTabs,
    menuAt(t, e) {
      const x = item(t.closest('.vb-i')?.dataset.id);
      if (x) { stopWriting(); pick(x.id); return { items: [{ icon: M.copy, label: 'Duplicate', run: () => DO.copy(x) }, { icon: M.up, label: 'Bring to front', run: () => DO.front(x) }, null, { icon: M.bin, label: 'Remove', run: () => DO.del(x) }] }; }
      if (t.closest('.vb')) { const at = new DOMRect(e.clientX, e.clientY, 0, 0); return { items: [{ icon: M.hue, label: 'Board colour', run: () => look(at) }, { icon: M.wide, label: full ? 'Back to the page' : 'Fill the tab', run: () => setFull(!full) }] }; }
    },
    view: () => `<header class="pl-top vb-head"><form class="vb-name" data-f="vname" data-blank><input name="t" maxlength="60" autocomplete="off" spellcheck="false" value="${esc(board().name)}" aria-label="Board name" data-commit></form>${ib('vmore', G.more, 'Rename, duplicate or delete')}<div class="vb-tabs" role="tablist" aria-label="Boards">${tabs()}</div><span class="vb-acts"><button type="button" class="pl-btn vb-new" data-a="vnew">${I.plus}<span>New board</span></button>${ib('vlook', `<i class="vb-hue${board().bg ? '' : ' glass'}" style="--c:${board().bg || 'transparent'}"></i>`, 'Board colour')}${ib('vfull', full ? G.small : G.full, full ? 'Back to the planner' : 'Fill the tab')}</span></header><div class="vb pl-glass" data-keep="vb" data-k="vb"></div>`,
    after(main) { const host = main.querySelector('.vb'); if (host && !host.firstChild) build(host); },
    leave() { plain(); stopWriting(); picked = null; linking = false; open = ''; },
    pics: () => boards.get().list.flatMap((b) => b.items.map((x) => x.pic)),
    find: (has) => boards.get().list.flatMap((b) => b.items.filter((x) => x.text && has(x.text)).map((x) => ({ kind: 'Board', title: x.text.replace(/\s+/g, ' ').slice(0, 90), sub: b.name, id: x.id, board: b.id }))),
    goTo(id, thing) { if (el?.isConnected) { goTo(id); const x = item(thing); if (x) { const r = el.getBoundingClientRect(); view.x = r.width / 2 - x.x * view.k; view.y = r.height / 2 - x.y * view.k; show(); pick(thing); } } },
  };
}
