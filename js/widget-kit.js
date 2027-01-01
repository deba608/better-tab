// What many of the widgets in widgets/ share: drawing without losing animations, a day's data, the layout
// (title, one button, one big number, one quiet line) and the list editor in their Settings.
import { ymd, addDays, dateOf, uid } from './todo-core.js';
import { fmtTime } from './timefmt.js';
import { CHEVRON, openCalendar, openTimes } from './todo-pop.js';
export { ymd, addDays, dateOf, uid };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const minsOf = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const hhmm = (mins) => { const m = ((Math.round(mins) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const nowMins = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
/** "09:30" the way the person reads times: "9:30 am", or "09:30" with the 24-hour clock on. */
export const clock = (time) => fmtTime(dateOf('2026-01-01', time), { minutes: 'auto' });
export const daysTo = (day) => Math.round((dateOf(day) - dateOf(ymd())) / 86400000);
/** d.days: what a widget knows about each day. Only the last few weeks are kept. */
export function dayOf(d, key = ymd()) {
  d.days ||= {};
  const old = addDays(ymd(), -40);
  for (const k of Object.keys(d.days)) if (k < old) delete d.days[k];
  return (d.days[key] ||= {});
}
export const lastDays = (n) => range(n, (i) => addDays(ymd(), i - n + 1));

/* ---------------- drawing ----------------
   A widget is a function that returns its HTML. After every change it's drawn again and only what differs is
   touched, so transitions run and typing isn't interrupted. data-k names a row; data-live is styled by its own code;
   data-keep is left alone for as long as its value stays the same (the planner draws whole widgets in those). */
export function morph(a, b) {
  if (a.nodeType === 1 && a.dataset.keep && a.dataset.keep === b.dataset?.keep) return;
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && a.dataset.k !== b.dataset.k)) { a.replaceWith(b); return; }
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === 'style' && 'live' in a.dataset)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => (x[i] ? morph(x[i], n) : a.append(n)));
  x.slice(y.length).forEach((n) => { if (n.className !== 'dw-ripple') n.remove(); }); // ripple() takes itself away
}

/**
 * view() returns the widget's HTML. `on` says what [data-a="name"] buttons and [data-f="name"] forms do: each one
 * saves and draws again, unless it returns false. every: draw again every so many seconds (0: only at midnight).
 */
export function live(body, w, api, view, on = {}, { every = 30 } = {}) {
  body.innerHTML = '<div class="dw"></div>';
  const root = body.firstChild;
  let day = ymd();
  const draw = () => {
    const t = document.createElement('template');
    t.innerHTML = `<div class="dw">${view()}</div>`;
    morph(root, t.content.firstChild);
  };
  const act = (name, ...args) => { if (on[name]?.(...args) !== false) { api.save(); draw(); } };
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b); });
  root.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, text = f.elements.t.value.trim();
    if (!text && !('blank' in f.dataset)) return; // [data-blank]: empty means something here
    act(f.dataset.f, text, f);
    f.reset();
  });
  root.addEventListener('change', (e) => { if (e.target.matches('[data-commit]')) e.target.form.requestSubmit(); }); // saved on leaving it
  draw();
  const timer = setInterval(() => {
    if (!root.isConnected) return clearInterval(timer);
    if (ymd() !== day || every) { day = ymd(); draw(); }
  }, (every || 30) * 1000);
  return { root, draw };
}

/** Press and drag over `sel`: move(x, y, done), with x and y from 0 to 1 across it. */
export function dragOver(root, sel, move) {
  root.addEventListener('pointerdown', (e) => {
    if (e.button || !e.target.closest(sel)) return;
    e.preventDefault();
    const at = (ev, done) => { const r = root.querySelector(sel).getBoundingClientRect(); move((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height, done); };
    const go = (ev) => { if (ev.pointerId === e.pointerId) at(ev, false); };
    const up = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', go); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      at(ev, true);
    };
    addEventListener('pointermove', go); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    at(e, false);
  });
}

/* ---------------- pieces ---------------- */
const line = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const I = {
  plus: line('M12 5v14M5 12h14'), minus: line('M5 12h14'), check: line('M5 12.5l4.5 4.5L19 7.5'), x: line('M6 6l12 12M18 6L6 18'), undo: line('M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.85l10.5-6.5a1 1 0 0 0 0-1.7L9.5 4.65A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>',
};
/** The line icon a widget has in menus. */
export const ico = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
export const act = (a, icon, label, cls = '') => `<button type="button" class="dw-act ${cls}" data-a="${a}" aria-label="${esc(label)}" title="${esc(label)}">${I[icon]}</button>`;
export const big = (text, unit = '') => { const n = String(text).length; return `<p class="dw-n ${n > 8 ? 'xs' : n > 4 ? 's' : ''}">${esc(text)}${unit ? `<small>${esc(unit)}</small>` : ''}</p>`; };
export const cap = (text) => (text ? `<p class="dw-m">${text}</p>` : '');
export const pill = (a, label, attrs = '') => `<button type="button" class="dw-pill" data-a="${a}" ${attrs}>${label}</button>`;
export const field = (name, hint) => `<form data-f="${name}"><input name="t" placeholder="${esc(hint)}" maxlength="80" autocomplete="off" aria-label="${esc(hint)}"></form>`;
export const row = (name, val, k, a = '', attrs = '') => `<${a ? `button type="button" data-a="${a}" ${attrs}` : 'div'} class="dw-r" data-k="${esc(k)}"><b>${esc(name)}</b><span>${esc(val)}</span></${a ? 'button' : 'div'}>`;
/** Rows that scroll when there are more than fit, with no scrollbar: the last one fades out instead. */
export const list = (rows) => `<div class="dw-list"><div class="dw-rows">${rows}</div></div>`;
/** One layout at every size. main goes under the title; side is what bigger sizes add. */
export function frame(S, { title = '', button = '', main = '', side = '' }) {
  const top = `<div class="dw-top"><span class="dw-t">${esc(title)}</span>${button}</div>`;
  if (S === '2x2') return `${top}<div class="dw-gap"></div>${main}`;
  if (S === '4x2') return `<div class="dw-two"><div>${top}<div class="dw-gap"></div>${main}</div><div class="dw-side">${side}</div></div>`;
  return `${top}<div class="dw-lead">${main}</div><div class="dw-more">${side}</div>`;
}
/** Seven bars, one a day, today last. top: what a full bar stands for, when no day has more. */
export function bars(value, label, top = 1) {
  const days = lastDays(7), max = Math.max(top, ...days.map(value));
  return `<div class="dw-week">${days.map((k) => `<div class="${k === ymd() ? 'now' : ''}" title="${esc(label(value(k)))}"><i><u style="height:${clamp((value(k) / max) * 100, 4, 100)}%"></u></i><span>${dateOf(k).toLocaleDateString(undefined, { weekday: 'narrow' })}</span></div>`).join('')}</div>`;
}

/** For a widget with nothing in it yet: a line and a button, which does what `edit` says. */
export const nothing = (text, label) => `<div class="dw-none"><p>${text}</p>${pill('edit', label)}</div>`;

/* A colour with light and shadow in it, as a fill for drawings: fill="${gloss('#ff8a3d')}". kind: 'ball', or 'body' for flat
   sides. The fills are kept in one hidden svg on the page, so a widget can be drawn again without losing them. */
let fills = null;
const made = new Set();
export function gloss(color, kind = 'ball') {
  const id = `gl-${kind}-${color.replace(/\W/g, '')}`;
  if (!made.has(id)) {
    if (!fills) {
      document.body.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" style="position:absolute;width:0;height:0"></svg>');
      fills = document.body.lastElementChild;
    }
    const mix = (c, n) => `stop-color:color-mix(in oklab, ${esc(color)} ${n}%, ${c})`;
    fills.insertAdjacentHTML('beforeend', kind === 'ball'
      ? `<radialGradient id="${id}" cx=".36" cy=".28" r=".85"><stop style="${mix('white', 42)}"/><stop offset=".45" style="${mix('white', 88)}"/><stop offset="1" style="${mix('black', 78)}"/></radialGradient>`
      : `<linearGradient id="${id}" x2="0" y2="1"><stop style="${mix('white', 62)}"/><stop offset=".55" style="${mix('white', 100)}"/><stop offset="1" style="${mix('black', 80)}"/></linearGradient>`);
    made.add(id);
  }
  return `url(#${id})`;
}

/* What a finished thing can be part of: the smallest one around it is where ripple() plays. */
const CARDS = '.widget, .pc, .pg-tile, .ct-box, .he-card, .go-card, .mn-goal, .pg-card';

/**
 * Finishing something: rings spread from it through its own widget or card, never outside, and what's ticked in there
 * hops one after the other. colors: one ring each, three at most. Without them the card picks (.dw-ripple in widgets/shared.css).
 */
export function ripple(from, colors = []) {
  let card = from?.closest(CARDS);
  if (!card || calm()) return;
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const own = card.matches('.widget') && getComputedStyle(from).getPropertyValue('--a');
  const rings = colors.length ? colors.slice(0, 3) : [own, own];
  requestAnimationFrame(() => { // once the change is drawn, which can replace the card
    if (!card.isConnected) card = document.elementFromPoint(x, y)?.closest(CARDS);
    if (!card) return;
    const c = card.getBoundingClientRect(), far = Math.hypot(Math.max(x - c.left, c.right - x), Math.max(y - c.top, c.bottom - y));
    const el = document.createElement('div');
    el.className = 'dw-ripple';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = `--x:${x - c.left}px;--y:${y - c.top}px;--d:${far * 2.4}px`;
    el.innerHTML = rings.map((k) => `<u${k ? ` style="--ring:${esc(k)}"` : ''}></u>`).join('');
    card.querySelector(':scope > .dw-ripple')?.remove();
    card.append(el);
    Promise.allSettled([...el.children].map((u, i) => u.animate([{ scale: 0.06, opacity: 0 }, { opacity: 1, offset: 0.25 }, { scale: 1, opacity: 0 }],
      { duration: 1400, delay: i * 200, easing: 'cubic-bezier(.3, .5, .5, 1)', fill: 'both' }).finished)).then(() => el.remove());
    const done = [...card.querySelectorAll('[role="checkbox"][aria-checked="true"], [aria-pressed="true"]')].map((b) => b.querySelector('i, em, svg') || b);
    (done.length ? done.slice(0, 12) : from.isConnected && from !== card ? [from] : []).forEach((e, i) => e.animate(
      [{ translate: '0 0' }, { translate: '0 -5px', offset: 0.35 }, { translate: '0 1px', offset: 0.7 }, { translate: '0 0' }],
      { duration: 460, delay: 60 + i * 55, easing: 'ease-out' }));
  });
}
export { ripple as confetti }; // its name before 2026-12-31, for what still asks for it

/* ---------------- the list editor in Settings ----------------
   A line to type a new one into, then a row for each. Pressing a row opens it to change. */
const opened = new Map(); // widget id -> the item that's open
const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
const button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', () => run(b)); return b; };

/**
 * A settings row that edits a list of { id, name, … }.
 * hint: what the empty line says. read(text) → a new item. line(item) → what its row says on the right.
 * fields: [key, label, 'date' | 'time' | 'text' | 'number' | choices], for the open row. A function in place of
 * the kind draws its own: (item, set) → an element. long: the most letters in the empty line and in text. need: the field to ask for when read() found none.
 */
export const listRow = (w, label, key, { hint, read, line: says, fields, need, max = 40, long = 80 }) => ({
  label, custom: (box, changed, redraw) => {
    const all = () => (w.data[key] ||= []);
    const done = () => { changed(); redraw(); };
    const form = el('form', 'dw-add');
    const input = el('input', 'w-input');
    Object.assign(input, { type: 'text', maxLength: long, placeholder: hint, autocomplete: 'off' });
    input.setAttribute('aria-label', hint);
    const add = el('button', '', 'Add');
    add.type = 'submit';
    form.append(input, add);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || all().length >= max) return input.focus();
      const it = { id: uid(), ...read(text) };
      all().push(it);
      const ask = need && !it[need];
      if (ask) opened.set(w.id, it.id); else opened.delete(w.id);
      done();
      const menu = document.querySelector('.w-menu:not([hidden])');
      if (ask) menu?.querySelector(`.dw-item.open [data-key="${need}"]`)?.click(); else menu?.querySelector('.dw-add input')?.focus();
    });
    box.append(form);

    for (const it of all()) {
      const open = opened.get(w.id) === it.id, card = el('div', `dw-item${open ? ' open' : ''}`);
      const head = button('dw-item-head', '', () => { if (open) opened.delete(w.id); else opened.set(w.id, it.id); redraw(); });
      head.setAttribute('aria-expanded', String(open));
      head.append(el('b', '', it.name), el('span', '', says(it)));
      head.insertAdjacentHTML('beforeend', CHEVRON);
      card.append(head);
      if (open) {
        const more = el('div', 'dw-item-more');
        const name = el('input', 'w-input');
        Object.assign(name, { type: 'text', maxLength: 40, value: it.name });
        name.setAttribute('aria-label', 'Name');
        name.addEventListener('change', () => { it.name = name.value.trim() || it.name; name.value = it.name; head.firstChild.textContent = it.name; changed(); });
        name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); opened.delete(w.id); name.blur(); redraw(); } });
        more.append(name);
        for (const [f, title, kind] of fields) {
          const r = el('div', 'dw-item-row');
          r.append(el('span', '', title));
          const set = (v) => { it[f] = v; done(); };
          if (typeof kind === 'function') { r.append(kind(it, set)); more.append(r); continue; }
          if (kind === 'number') {
            const n = el('input', 'w-input dw-number');
            Object.assign(n, { type: 'number', min: 0, max: 9999, placeholder: 'None', value: it[f] ?? '' });
            n.setAttribute('aria-label', title);
            n.addEventListener('change', () => { if (n.value === '') delete it[f]; else it[f] = clamp(Math.round(+n.value) || 0, 0, 9999); n.value = it[f] ?? ''; changed(); });
            r.append(n);
            more.append(r);
            continue;
          }
          if (kind === 'text') {
            const t = el('input', 'w-input');
            Object.assign(t, { type: 'text', maxLength: long, value: it[f] || '', autocomplete: 'off' });
            t.dataset.key = f;
            t.setAttribute('aria-label', title);
            t.addEventListener('click', () => t.focus());
            t.addEventListener('change', () => { it[f] = t.value.trim(); head.children[1].textContent = says(it); changed(); });
            t.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); t.blur(); opened.delete(w.id); redraw(); } });
            r.append(t);
            more.append(r);
            continue;
          }
          if (Array.isArray(kind)) {
            const seg = el('div', 's-seg');
            seg.setAttribute('role', 'radiogroup');
            seg.setAttribute('aria-label', title);
            for (const [v, text] of kind) { const b = button('', text, () => set(v)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String((it[f] || '') === v)); seg.append(b); }
            r.append(seg);
          } else {
            const b = button('td-pick', '', () => (kind === 'date' ? openCalendar : openTimes)(b, it[f] || '', set, { clear: false }));
            b.dataset.key = f;
            b.setAttribute('aria-haspopup', 'true');
            const text = !it[f] ? 'Choose' : kind === 'date' ? dateOf(it[f]).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : clock(it[f]);
            b.setAttribute('aria-label', `${title}: ${text}`);
            b.append(el('span', '', text));
            b.insertAdjacentHTML('beforeend', CHEVRON);
            r.append(b);
          }
          more.append(r);
        }
        more.append(button('dw-item-remove', 'Remove', () => { w.data[key] = all().filter((x) => x !== it); opened.delete(w.id); done(); }));
        card.append(more);
      }
      box.append(card);
    }
    box.classList.add('dw-edit');
  },
});
/** Opens an item when Settings is opened next. */
export const openItem = (w, id) => { if (id) opened.set(w.id, id); else opened.delete(w.id); };

/** A number, from min to max. Emptied, it's the lowest one again, which reads `none` when that is 0. */
export const numberRow = (label, d, key, hint, { min = 0, max = 1e8, step = 1, none = 'None' } = {}) => ({
  label, hint, custom: (box, changed) => {
    const i = el('input', 'w-input dw-number');
    Object.assign(i, { type: 'number', min, max, step, placeholder: none, value: d[key] || '' });
    i.setAttribute('aria-label', label);
    i.addEventListener('change', () => { d[key] = clamp(+i.value || 0, min, max); i.value = d[key] || ''; changed(); });
    box.append(i);
  },
});

/** A time of the day, picked from the same list the To-do app uses. */
export const timeRow = (label, d, key) => ({
  label, custom: (box, changed) => {
    const b = button('td-pick', '', () => openTimes(b, d[key], (v) => { d[key] = v; show(); changed(); }, { clear: false }));
    const show = () => { b.replaceChildren(el('span', '', clock(d[key]))); b.insertAdjacentHTML('beforeend', CHEVRON); b.setAttribute('aria-label', `${label}: ${clock(d[key])}`); };
    b.setAttribute('aria-haspopup', 'true');
    show();
    box.append(b);
  },
});

export const COLORS = ['#ff8a3d', '#f2b705', '#8bc34a', '#22a873', '#1fb5cc', '#3f82f6', '#6f63e8', '#e4572e', '#8d6e54', '#7d8b99'];
/** Round colours to pick from. */
export function swatches(now, set, colors = COLORS) {
  const box = el('div', 'dw-colors');
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', 'Colour');
  for (const [i, c] of colors.entries()) {
    const b = button('', '', () => { for (const x of box.children) x.setAttribute('aria-checked', String(x === b)); set(c); });
    b.style.setProperty('--c', c);
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', `Colour ${i + 1}`);
    b.setAttribute('aria-checked', String(c === now));
    box.append(b);
  }
  return box;
}
