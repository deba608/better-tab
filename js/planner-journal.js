// The planner's Journal page: an open notebook. The left page is written on, with lists and boxes to tick; pictures,
// stickers and notes lie anywhere on both. Look: journal.css, and board.css for what lies on it.
// A day is saved as { t: its words, m: its face, i: what lies on it }. Lists are plain text: each line starts with ☐, ☑ or •,
// so the Journal widget shows and searches the same words. Things on the page are placed on a sheet 1000 wide.
import { esc, clamp, uid, calm, I, ico } from './widget-kit.js';
import { journal } from './plan-store.js';
import { savePic, showPic, picsIn } from './pics.js';
import { openMenu } from './todo-pop.js';
import { M } from './planner-menu.js';
import { dayName } from './todo-core.js';
import { BIN } from './planner-item.js';
import { G, COLOR, INNER, put, kindClass, btn, dots, stickers } from './board-kit.js';
import { PAPERS, INKS, FRAMES, SHAPES, PATTERNS } from './board-core.js';
import { MOODS, askFor, readLine, writeLine, journalWords } from './planner-core.js';
import { face, moods, editDay, startWriting } from './journal-kit.js';

const L = {
  dot: ico('<path d="M10 7h9.500M10 12h9.500M10 17h9.500"/><path d="M5.300 7h.01M5.300 12h.01M5.300 17h.01" stroke-width="3"/>'),
  tick: ico('<rect x="4" y="5" width="6" height="6" rx="1.800"/><path d="M4.500 16.500l1.800 1.800 3.500-3.800M13.500 8H20M13.500 16.500H20"/>'),
};
const EASE = 'cubic-bezier(.32, .72, 0, 1)', WIDE = 1000;
/** env: toast(text, undo), draw(), st() → state.planner, set(v), top(title, sub, end), box(...), steps(...), short(day), weekday(day) */
export function createJournal(env) {
  let el = null, scroll, sheet, text, layer, bar, tray, headEl, day = '', today = '', k = 1, picked = null, writing = null, busy = false, open = false, flush = () => {};
  const undo = [], redo = [], fresh = new Set();
  const entry = (d = day) => journal.get().days[d] || { t: '', m: 0 };
  const items = () => entry().i || [], item = (id) => items().find((x) => x.id === id);
  const node = (id) => layer.querySelector(`[data-id="${id}"]`);
  const typing = () => document.activeElement?.matches?.('input, textarea, [contenteditable]:not([contenteditable="false"])');

  /* ---------------- what lies on the page: saving ---------------- */
  /** fn(list): set values, it runs twice (see plan-store.js). */
  function change(fn, keep = true) {
    const on = day;
    if (keep) { undo.push([on, JSON.stringify(items())]); if (undo.length > 60) undo.shift(); redo.length = 0; }
    editDay(on, (e) => { e.i ||= []; fn(e.i); });
  }
  const patch = (id, v) => change((l) => { const x = l.find((y) => y.id === id); if (x) Object.assign(x, v); });
  function back(from, to) {
    stopWriting();
    const last = from.findLastIndex(([d]) => d === day);
    if (last < 0) return;
    const [[, was]] = from.splice(last, 1);
    to.push([day, JSON.stringify(items())]);
    picked = null;
    change((l) => { l.splice(0, l.length, ...JSON.parse(was)); }, false);
  }
  const top = () => Math.max(0, ...items().map((x) => x.z)) + 1;
  const tilt = () => +(Math.random() * 7 - 3.5).toFixed(1);
  /** Where something new goes: the first free place on the right page in sight, else a little further than the last one. */
  function room(v) {
    const w = v.w, h = v.kind === 'photo' ? w / v.ar + (v.frame === 'print' ? 45 : 0) : v.h || w, up = scroll.scrollTop / k, low = up + (scroll.clientHeight - 90) / k;
    const all = items().map((o) => { const m = node(o.id); return [o.x, o.y, m?.offsetWidth || o.w, m?.offsetHeight || o.w]; });
    for (let y = up + 60 + h / 2; y + h / 2 < low; y += 20) for (let x = 530 + w / 2; x + w / 2 < 975; x += 15) if (all.every(([a, b, c, d]) => Math.abs(a - x) > (c + w) / 2 + 8 || Math.abs(b - y) > (d + h) / 2 + 8)) return [x, y];
    const n = all.length;
    return [600 + (n % 6) * 55, up + 170 + (n % 7) * 45];
  }
  function add(v, where) {
    if (items().length >= 60) { env.toast('This page is full. Remove something first'); return null; }
    const n = items().length, [x, y] = where || room(v);
    const it = { id: uid(), x: clamp(x, 20, WIDE - 20), y: Math.max(20, y), w: 200, r: +((n % 2 ? 1 : -1) * (1 + Math.random() * 2.5)).toFixed(1), z: top(), ...v };
    fresh.add(it.id); picked = it.id;
    change((l) => { if (!l.some((o) => o.id === it.id)) l.push(structuredClone(it)); });
    return it;
  }
  function remove(id) {
    const on = day, gone = structuredClone(item(id));
    if (!gone) return;
    if (picked === id) picked = null;
    change((l) => { const i = l.findIndex((x) => x.id === id); if (i >= 0) l.splice(i, 1); });
    env.toast('Removed', () => editDay(on, (e) => { e.i ||= []; if (!e.i.some((x) => x.id === id)) e.i.push(structuredClone(gone)); }));
  }
  /** A picture becomes a polaroid; as a sticker, or cut out already, it's just the picture. */
  async function addPicture(blob, where, sticker = false) {
    const on = day;
    try {
      const { id, ar, clear } = await savePic(blob, 1200);
      if (day !== on || !el?.isConnected) return;
      const plain = sticker || clear;
      add({ kind: 'photo', pic: id, ar, frame: plain ? 'plain' : 'print', text: '', w: plain ? (ar > 1 ? 170 : 130) : ar > 1.15 ? 210 : 178 }, where);
    } catch { env.toast('That picture couldn’t be added'); }
  }
  async function addPictures(list, where, sticker) { let i = 0; for (const f of list) { await addPicture(f, where && [where[0] + i * 34, where[1] + i * 34], sticker); i++; } }
  /** Pictures from what's pasted or dropped. false when there are none. */
  function takePictures(data, where) {
    const { files, url, text: words } = picsIn(data);
    if (files.length) { addPictures(files, where); return true; }
    if (!url || (words && words !== url && !/^https?:\S+$/.test(words))) return false; // words with a picture among them stay words
    fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => addPicture(b, where)).catch(() => env.toast('That picture couldn’t be added'));
    return true;
  }

  /* ---------------- drawing ---------------- */
  const here = (e) => { const r = sheet.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  function size() {
    if (!el?.isConnected) return;
    k = sheet.offsetWidth / WIDE;
    el.style.setProperty('--k', k);
    layer.style.transform = `scale(${k})`;
    const low = Math.max(0, ...items().map((x) => x.y + (node(x.id)?.offsetHeight || x.w) / 2));
    sheet.style.setProperty('--low', `${low * k + 90}px`);
    placeBar();
  }
  function drawItems() {
    const list = items(), ids = new Set(list.map((x) => x.id));
    if (picked && !ids.has(picked)) picked = null;
    for (const n of [...layer.children]) if (!ids.has(n.dataset.id)) n.remove();
    for (const x of list) {
      let n = node(x.id);
      if (!n) {
        n = document.createElement('div');
        n.dataset.id = x.id; n.innerHTML = INNER[x.kind](x);
        layer.append(n);
        if (x.kind === 'photo') showPic(n.firstChild, x.pic).then((there) => { if (!there) n.classList.add('lost'); });
        if (fresh.delete(x.id) && !calm()) n.animate([{ opacity: 0, scale: 1.22, translate: '0 -26px', rotate: '5deg' }, { opacity: 1, offset: 0.5 }, {}], { duration: 420, easing: EASE });
      }
      n.className = `${kindClass(x)}${picked === x.id ? ' on' : ''}${writing === x.id ? ' writing' : ''}${n.classList.contains('lost') ? ' lost' : ''}`;
      if (x.color) { n.style.setProperty('--c', COLOR[x.color]); n.classList.toggle('dim', x.color === 'dark'); }
      const t = n.querySelector('.vb-t');
      if (t && writing !== x.id) { if (t.textContent !== x.text) t.textContent = x.text; t.hidden = x.kind === 'photo' && x.frame !== 'print'; }
      if (!busy || picked !== x.id) put(n, x);
    }
    size(); drawBar();
  }
  const hands = document.createElement('div');
  hands.className = 'vb-hands';
  hands.innerHTML = `<i data-h="size" title="Resize"></i><i data-h="turn" title="Turn">${G.turn}</i>`;
  function drawBar() {
    const x = picked && item(picked);
    for (const n of layer.children) n.classList.toggle('on', n.dataset.id === picked);
    bar.hidden = !x || busy;
    if (!x) { hands.remove(); return; }
    const paint = x.color && !(x.kind === 'sticker' && !SHAPES.includes(x.s)) ? dots(x.kind === 'note' ? PAPERS : INKS, x.color) : '';
    bar.innerHTML = `${paint}${x.frame ? btn('frame', G.frame, 'Change frame') : ''}${x.font ? btn('font', G.font, 'Handwriting', `aria-pressed="${x.font === 'hand'}"`) : ''}${btn('front', G.front, 'Bring to front')}${btn('copy', G.copy, 'Duplicate')}${btn('del', BIN, 'Delete')}`;
    node(x.id)?.append(hands);
    placeBar();
  }
  function placeBar() {
    const q = !bar.hidden && node(picked)?.getBoundingClientRect();
    if (!q) return;
    const r = el.getBoundingClientRect();
    let y = q.top - r.top - 62;
    if (y < 8) y = Math.min(q.bottom - r.top + 26, r.height - 120);
    bar.style.left = `${clamp(q.left + q.width / 2 - r.left, bar.offsetWidth / 2 + 10, r.width - bar.offsetWidth / 2 - 10)}px`; bar.style.top = `${y}px`;
  }
  const pick = (id) => { if (writing && writing !== id) stopWriting(); picked = id; drawItems(); };

  /* ---------------- words on a picture or a note ---------------- */
  function write(id) {
    const t = node(id)?.querySelector('.vb-t');
    if (!t || t.hidden) return;
    picked = writing = id; drawItems();
    t.contentEditable = 'plaintext-only'; t.focus({ preventScroll: true });
    const s = getSelection(); s.selectAllChildren(t); if (t.textContent) s.collapseToEnd();
  }
  function stopWriting() {
    if (!writing) return;
    const id = writing, x = item(id), t = node(id)?.querySelector('.vb-t');
    writing = null;
    if (!t || !x) return;
    const words = t.innerText.replace(/\n$/, '').slice(0, x.kind === 'photo' ? 200 : 4000);
    t.contentEditable = 'false'; t.blur();
    if (words !== x.text) patch(id, { text: words }); else drawItems();
  }

  /* ---------------- the page's own words ---------------- */
  // Each line is a .jl; data-t is '', dot, tick or done.
  const lineEl = ([type, words]) => { const d = document.createElement('div'); d.className = 'jl'; d.dataset.t = type; if (words) d.textContent = words; else d.append(document.createElement('br')); return d; };
  const fill = (t) => { text.replaceChildren(...t.split('\n').map((l) => lineEl(readLine(l)))); hint(); };
  const textOf = (n) => [...n.children].map((l) => writeLine(l.dataset.t, l.textContent.replace(/\u00a0/g, ' '))).join('\n').slice(0, 50000);
  const hint = () => text.classList.toggle('jn-blank', text.children.length < 2 && !text.textContent && !text.firstChild?.dataset?.t);
  const caretLine = () => { const n = getSelection().anchorNode; return n && text.contains(n) ? (n.nodeType === 1 ? n : n.parentNode).closest('.jl') : null; };
  const caretTo = (l, end = true) => { text.focus({ preventScroll: true }); const s = getSelection(); s.selectAllChildren(l); if (end) s.collapseToEnd(); else s.collapseToStart(); };
  const atStart = (l) => { const s = getSelection(); if (!s.isCollapsed || !l) return false; const r = document.createRange(); r.selectNodeContents(l); r.setEnd(s.anchorNode, s.anchorOffset); return !r.toString(); };
  const beforeCaret = (l) => { const s = getSelection(), r = document.createRange(); r.selectNodeContents(l); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString(); };
  const changed = () => { hint(); text.dispatchEvent(new Event('input', { bubbles: true })); if (document.activeElement !== text) flush(); };
  /** Chrome may leave loose words or a line in a line: every child is a line again. */
  function tidy() {
    for (const n of [...text.childNodes]) {
      if (n.nodeType === 1 && n.nodeName === 'DIV') { n.classList.add('jl'); n.dataset.t ??= ''; const inner = n.querySelectorAll('div'); if (inner.length) { n.after(...[...inner].map((d) => lineEl([d.dataset.t || '', d.textContent]))); inner.forEach((d) => d.remove()); } continue; }
      if (n.nodeName === 'BR' && text.children.length > 1) { n.remove(); continue; }
      const l = lineEl(['', '']), was = getSelection().anchorNode === n && getSelection().anchorOffset;
      n.replaceWith(l);
      if (n.nodeType === 3) { l.replaceChildren(n); if (was !== false) getSelection().collapse(n, was); }
    }
    if (!text.firstChild) { const l = lineEl(['', '']); text.append(l); if (document.activeElement === text) caretTo(l, false); }
    hint();
  }
  /** The chosen lines become a list, or plain again when they all are already. With no line chosen, a new one starts. */
  function list(type) {
    const s = getSelection(), all = [...text.children];
    let on = text.contains(s.anchorNode) && s.rangeCount ? all.filter((l) => s.getRangeAt(0).intersectsNode(l)) : [];
    if (!on.length) {
      let l = all.at(-1);
      if (l.textContent) { l = lineEl([type, '']); text.append(l); } else l.dataset.t = type;
      caretTo(l); l.scrollIntoView({ block: 'nearest' });
      return changed();
    }
    const same = on.every((l) => l.dataset.t === type || (type === 'tick' && l.dataset.t === 'done'));
    for (const l of on) l.dataset.t = same ? '' : type;
    changed();
  }
  function toggle(l) {
    l.dataset.t = l.dataset.t === 'done' ? 'tick' : 'done';
    l.classList.remove('pop'); if (l.dataset.t === 'done' && !calm()) { void l.offsetWidth; l.classList.add('pop'); }
    changed();
  }
  const boxAt = (e) => { const l = e.target.closest?.('.jl'); return l && /tick|done/.test(l.dataset.t) && e.clientX - l.getBoundingClientRect().left < parseFloat(getComputedStyle(l).paddingLeft) ? l : null; };
  function pasteWords(words) {
    words.replace(/\r/g, '').split('\n').forEach((raw, i) => {
      if (i) document.execCommand('insertParagraph');
      const l = caretLine(), [type, rest] = readLine(raw, true);
      if (type && l && !beforeCaret(l)) { l.dataset.t = type; if (rest) document.execCommand('insertText', false, rest); } else if (raw) document.execCommand('insertText', false, raw);
    });
    tidy();
  }
  function bindWords() {
    text.addEventListener('beforeinput', (e) => {
      const l = caretLine();
      if (/^format/.test(e.inputType)) return e.preventDefault();
      if (e.inputType === 'insertLineBreak') { e.preventDefault(); document.execCommand('insertParagraph'); return; }
      if (e.inputType === 'insertParagraph' && l?.dataset.t && !l.textContent) { e.preventDefault(); l.dataset.t = ''; changed(); return; }
      if (e.inputType === 'deleteContentBackward' && l?.dataset.t && atStart(l)) { e.preventDefault(); l.dataset.t = ''; changed(); return; }
      if (e.inputType === 'insertText' && e.data === ' ' && l && !l.dataset.t && getSelection().isCollapsed) {
        const [type] = readLine(`${beforeCaret(l)} `, true), mark = beforeCaret(l);
        if (!type || mark.length > 3) return;
        e.preventDefault();
        for (let i = 0; i < mark.length; i++) document.execCommand('delete');
        (caretLine() || l).dataset.t = type; changed();
      }
    });
    text.addEventListener('input', (e) => {
      if (!e.isTrusted && !e.inputType) return;
      tidy();
      if (e.inputType === 'insertParagraph') { const l = caretLine(); if (l?.dataset.t === 'done' && !l.textContent) l.dataset.t = 'tick'; l?.classList.remove('pop'); l?.scrollIntoView({ block: 'nearest' }); }
    });
    text.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { const l = caretLine(); if (/tick|done/.test(l?.dataset.t)) { e.preventDefault(); toggle(l); } } else if (e.key === 'Escape') { e.preventDefault(); text.blur(); } });
    text.addEventListener('paste', (e) => { e.preventDefault(); if (!takePictures(e.clipboardData)) pasteWords(e.clipboardData.getData('text/plain')); });
    text.addEventListener('drop', (e) => e.preventDefault());
    text.addEventListener('pointermove', (e) => { text.style.cursor = boxAt(e) ? 'pointer' : ''; });
  }

  /* ---------------- the pointer ---------------- */
  function down(e) {
    if (e.button || e.target.closest('.vb-tools, .vb-bar, .vb-tray')) return;
    if (open) sheetOf(false);
    const n = e.target.closest('.vb-i'), id = n?.dataset.id, hand = e.target.closest('[data-h]')?.dataset.h;
    if (id && writing === id && !hand) return; // choosing words in it
    const l = !id && boxAt(e);
    if (l) { e.preventDefault(); stopWriting(); if (picked) pick(null); toggle(l); return; }
    if (!id) {
      stopWriting(); if (picked) pick(null);
      // Under the words, or beside them on the left page: carry on writing.
      if (!e.target.closest('.jn-text, button') && here(e)[0] < WIDE / 2 && e.target.closest('.jn-sheet')) { e.preventDefault(); caretTo(text.lastElementChild); }
      return;
    }
    e.preventDefault(); if (typing()) document.activeElement.blur();
    el.focus({ preventScroll: true });
    const again = picked === id, x = { ...item(id) }, start = here(e), what = hand || 'move';
    if (!again) pick(id);
    let live = false, now = x;
    el.setPointerCapture(e.pointerId);
    const move = (ev) => {
      if (!live && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 4) return;
      if (!live) { live = busy = true; bar.hidden = true; n.classList.add('held'); }
      const [px, py] = here(ev);
      now = { ...x, z: what === 'move' ? top() : x.z };
      if (what === 'move') { now.x = clamp(x.x + px - start[0], 0, WIDE); now.y = Math.max(0, x.y + py - start[1]); }
      if (what === 'size') {
        if (x.kind === 'note' && !ev.shiftKey) { const a = (-x.r * Math.PI) / 180, dx = px - x.x, dy = py - x.y; now.w = clamp(Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) * 2, 80, 480); now.h = clamp(Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) * 2, 50, 600); } else { now.w = clamp(x.w * Math.hypot(px - x.x, py - x.y) / Math.hypot(start[0] - x.x, start[1] - x.y), 28, 700); if (x.h) now.h = x.h * (now.w / x.w); }
      }
      if (what === 'turn') { let a = (Math.atan2(py - x.y, px - x.x) - Math.atan2(start[1] - x.y, start[0] - x.x)) * 180 / Math.PI + x.r; a = ((a + 540) % 360) - 180; const near = Math.round(a / 45) * 45; now.r = Math.abs(a - near) < 3 ? near : +a.toFixed(1); }
      put(n, now);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('lostpointercapture', () => {
      el.removeEventListener('pointermove', move); n.classList.remove('held'); busy = false;
      if (!live) { if (again && what === 'move') write(id); else drawBar(); return; }
      patch(id, { x: now.x, y: now.y, w: now.w, r: now.r, z: now.z, ...(now.h ? { h: now.h } : {}) });
    }, { once: true });
  }

  /* ---------------- the tools ---------------- */
  function sheetOf(to) {
    open = to; tray.hidden = !open;
    if (open) tray.innerHTML = stickers(`<button type="button" class="jn-own" data-own>${G.photo}<span>Your own picture</span></button>`);
    el.querySelector('[data-tool="sticker"]').setAttribute('aria-pressed', String(open));
  }
  const stick = (s) => { sheetOf(false); add({ kind: 'sticker', s, color: s === 'tape' ? 'yellow' : el.closest('.pl').classList.contains('light') ? 'lavender' : 'lime', w: s === 'ring' || s === 'line' ? 150 : s === 'tape' ? 110 : 72 }); };
  const next = (l, now) => l[(l.indexOf(now) + 1) % l.length];
  const DO = {
    color: (x, b) => patch(x.id, { color: b.dataset.v }), frame: (x) => patch(x.id, { frame: next(FRAMES, x.frame) }), font: (x) => patch(x.id, { font: x.font === 'hand' ? 'plain' : 'hand' }),
    front: (x) => patch(x.id, { z: top() }), copy: (x) => add({ ...structuredClone(x), id: uid(), z: top() }, [x.x + 24, x.y + 24]), del: (x) => remove(x.id),
  };
  let asSticker = false;
  const file = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
  file.addEventListener('change', async () => { await addPictures([...file.files], null, asSticker); file.value = ''; });
  const choose = (sticker) => { asSticker = sticker; file.click(); };
  const TOOL = {
    photo: () => choose(false), sticker: () => sheetOf(!open), tick: () => list('tick'), dot: () => list('dot'),
    note: () => { const n = items().filter((x) => x.kind === 'note').length, it = add({ kind: 'note', text: '', color: PAPERS[1 + (n % 8)], font: 'hand', w: 170, h: 130 }); if (it) write(it.id); },
  };
  function build(host) {
    el = host; el.tabIndex = -1; picked = writing = null; open = busy = false;
    el.innerHTML = `<div class="jn-scroll"><div class="jn-sheet"><div class="jn-page"><div class="jn-head"></div><div class="jn-text" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Journal" spellcheck="true"></div></div><p class="jn-hint">Paste a picture here, or add a sticker</p><div class="jn-items"></div></div></div>
      <div class="vb-bar" role="toolbar" aria-label="Change it" hidden></div><div class="vb-tray" hidden></div>
      <div class="vb-tools" role="toolbar" aria-label="Add">${[['photo', 'Picture', G.photo], ['sticker', 'Sticker', G.sticker], ['note', 'Note', G.note], ['tick', 'Tick boxes', L.tick], ['dot', 'List', L.dot]].map(([a, name, icon]) => `<button type="button" data-tool="${a}" aria-label="${name}" title="${name}" ${a === 'sticker' ? 'aria-pressed="false"' : ''}>${icon}<span>${name}</span></button>`).join('')}</div>`;
    [scroll, sheet, headEl, text, layer, bar, tray] = ['.jn-scroll', '.jn-sheet', '.jn-head', '.jn-text', '.jn-items', '.vb-bar', '.vb-tray'].map((s) => el.querySelector(s));
    bindWords();
    new ResizeObserver(size).observe(sheet);
    scroll.addEventListener('scroll', placeBar);
    el.addEventListener('pointerdown', down);
    for (const x of [bar, el.querySelector('.vb-tools')]) x.addEventListener('pointerdown', (e) => e.preventDefault()); // the caret stays where it is
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tool) { stopWriting(); if (open && b.dataset.tool !== 'sticker') sheetOf(false); TOOL[b.dataset.tool](); }
      if (b.dataset.b) { stopWriting(); const x = item(picked); if (x) DO[b.dataset.b](x, b); }
      if (b.dataset.s) stick(b.dataset.s);
      if ('own' in b.dataset) { sheetOf(false); choose(true); }
    });
    tray.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); const s = e.target.elements.t.value.trim(); if (s) stick(s); });
    layer.addEventListener('keydown', (e) => { if (writing && e.key === 'Enter' && item(writing)?.kind === 'photo') { e.preventDefault(); stopWriting(); } });
    layer.addEventListener('focusout', (e) => { if (e.target.classList?.contains('vb-t')) setTimeout(() => { if (writing && document.activeElement !== e.target) stopWriting(); }, 0); });
    layer.addEventListener('input', placeBar);
    const files = (e) => [...e.dataTransfer.types].some((t) => t === 'Files' || t === 'text/uri-list');
    el.addEventListener('dragover', (e) => { if (files(e)) { e.preventDefault(); e.stopPropagation(); el.classList.add('drop'); } });
    el.addEventListener('dragleave', (e) => { if (!el.contains(e.relatedTarget)) el.classList.remove('drop'); });
    el.addEventListener('drop', (e) => { el.classList.remove('drop'); if (files(e)) { e.preventDefault(); e.stopPropagation(); takePictures(e.dataTransfer, here(e)); } });
  }
  const active = () => el?.isConnected && el.closest('.pl:not([hidden])') && !document.querySelector('.pl-scrim, dialog[open]');
  document.addEventListener('paste', (e) => { if (!active() || typing()) return; if (takePictures(e.clipboardData)) e.preventDefault(); });
  addEventListener('keydown', (e) => {
    if (!active()) return;
    const run = (fn) => { e.preventDefault(); fn(); };
    if (e.key === 'Escape' && writing) return run(() => { const id = writing; stopWriting(); pick(id); });
    if (e.key === 'Escape' && open) return run(() => sheetOf(false));
    if (typing()) return;
    if (e.key === 'Escape' && picked) return run(() => pick(null));
    const mod = e.metaKey || e.ctrlKey, key = e.key.toLowerCase(), x = item(picked);
    if (mod && key === 'z') return run(() => (e.shiftKey ? back(redo, undo) : back(undo, redo)));
    if (mod && key === 'd' && x) return run(() => DO.copy(x));
    if (mod || e.altKey || !x) return;
    if (key === 'backspace' || key === 'delete') return run(() => remove(x.id));
    if (key === 'enter' && !e.target.closest?.('button')) return run(() => write(x.id));
    const step = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key], by = e.shiftKey ? 20 : 4;
    if (step) run(() => patch(x.id, { x: clamp(x.x + step[0] * by, 0, WIDE), y: Math.max(0, x.y + step[1] * by) }));
  });

  /* ---------------- the page ---------------- */
  const PAPER = () => env.st().paper;
  const brief = (e) => { const n = e.i?.filter((x) => x.kind === 'photo').length || 0; return e.t.replace(/\s+/g, ' ').trim().slice(0, 120) || (n ? `${n} ${n === 1 ? 'picture' : 'pictures'}` : ''); };
  return {
    bind(main) { flush = startWriting(main, () => day, '.jn-text', textOf); },
    menuAt(t) {
      const x = item(t.closest('.vb-i')?.dataset.id);
      if (x) { stopWriting(); pick(x.id); return { items: [{ icon: M.copy, label: 'Duplicate', run: () => DO.copy(x) }, { icon: M.up, label: 'Bring to front', run: () => DO.front(x) }, null, { icon: M.bin, label: 'Remove', run: () => DO.del(x) }] }; }
    },
    on: { paper: (b) => { openMenu(b, 'Paper', PATTERNS.map(([value, label]) => ({ value, label })), PAPER(), (v) => { env.set({ paper: v }); env.draw(); }); return false; } },
    view(jday, now, q) {
      const d = journal.get().days, find = q.toLowerCase();
      const past = Object.keys(d).filter((n) => !find || journalWords(d[n]).toLowerCase().includes(find) || (d[n].m && MOODS[d[n].m - 1].toLowerCase() === find)).sort().reverse().slice(0, 200);
      const pic = (e) => { const p = e.i?.find((x) => x.kind === 'photo'); return p ? `<img alt="" data-pic="${p.pic}" data-keep="${p.pic}" data-k="${p.pic}">` : '<u></u>'; };
      return `${env.top('Journal', '', '<span class="jn-acts"><button type="button" class="pl-btn" data-a="paper">Paper</button><button type="button" class="pl-btn" data-a="week">Your week</button></span>')}<div class="pl-grid fill jn-grid">${env.box(8, 4, 'jn-book', '<div class="jn" data-keep="jn" data-k="jn"></div>')}
        ${env.box(2, 4, 'pl-entries', `<form class="pl-new find" data-f="none" data-blank><input type="search" name="t" data-find placeholder="Search" aria-label="Search your journal" autocomplete="off"></form><div class="pl-scroll">${past.map((n) => `<button type="button" class="pl-entry" data-k="${n}" data-a="jday" data-day="${n}" aria-pressed="${n === jday}"><span>${d[n].m ? face(d[n].m) : ''}</span><b>${esc(dayName(n, now, 'long'))}</b>${pic(d[n])}<small>${esc(brief(d[n]))}</small></button>`).join('') || `<p class="pl-dim">${find ? 'Nothing found' : 'Your days show up here'}</p>`}</div>`)}</div>`;
    },
    after(main, jday, now) {
      const host = main.querySelector('.jn');
      if (!host) return;
      if (!host.firstChild) { build(host); day = ''; }
      for (const img of main.querySelectorAll('.pl-entry img:not([src])')) showPic(img, img.dataset.pic);
      const moved = day !== jday;
      if (moved) { stopWriting(); flush(); day = jday; picked = null; layer.replaceChildren(); scroll.scrollTop = 0; }
      today = now; el.dataset.pat = PAPER(); text.dataset.day = day; text.dataset.hint = askFor(day);
      const e = entry(), h = `<b class="pl-big">${esc(env.short(day))}</b><div class="pl-foot"><p><b>${esc(day === today ? 'Today' : env.weekday(day))}</b><span>${e.m ? MOODS[e.m - 1] : 'How was it?'}</span></p>${env.steps('jstep', 'Day before', 'Day after', day >= today ? 'disabled' : '')}</div>${moods(e.m)}`;
      if (headEl.innerHTML !== h && headEl.dataset.h !== h) { const m = document.activeElement?.closest?.('.jn-head [data-a]'), at = m && `[data-a="${m.dataset.a}"]${m.dataset.m ? `[data-m="${m.dataset.m}"]` : `[data-n="${m.dataset.n}"]`}`; headEl.innerHTML = h; headEl.dataset.h = h; if (at) headEl.querySelector(at)?.focus({ preventScroll: true }); }
      if (moved || (document.activeElement !== text && textOf(text) !== e.t)) fill(e.t);
      sheet.classList.toggle('bare', !items().length);
      if (!busy) drawItems();
    },
    leave() { if (!el) return; stopWriting(); flush(); picked = null; open = false; },
    pics: () => Object.values(journal.get().days).flatMap((e) => (e.i || []).map((x) => x.pic)),
  };
}
