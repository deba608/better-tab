// Supplements: a piece of clear candy for each one (gel.js draws them). Press it when you take it.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { esc, clamp, range, calm, minsOf, hhmm, clock, nowMins, dayOf, lastDays, ymd, addDays, uid, live, I, ico, ripple, listRow, swatches } from '../../js/widget-kit.js';
import { parseTask } from '../../js/todo-core.js';
import { openTimes, popJustClosed } from '../../js/todo-pop.js';
import { gel, ready } from './gel.js';

/* ---------- the candies ---------- */
const SHAPES = [['capsule', 'Capsule'], ['softgel', 'Softgel'], ['tablet', 'Tablet'], ['gummy', 'Gummy'], ['drops', 'Drops'], ['powder', 'Ring']];
const CANDY = ['#ff9f1c', '#ffc727', '#8ed12f', '#1fc98b', '#19c2dc', '#3d8bff', '#7a5cff', '#c55bf2', '#ff4d5e', '#7d8b99'], MAX = 12;
/* What a name brings to mind: [words, shape, colour]. Only a first guess, until the person picks. */
const KNOWN = [[/omega|fish|krill|cod|vit(amin)?\.? ?e\b/i, 'softgel', '#ffc727'], [/vit(amin)?\.? ?d|d3|sun/i, 'softgel', '#ff9f1c'], [/vit(amin)?\.? ?c\b|ascorb/i, 'gummy', '#ff9f1c'], [/iron|b ?12|beet/i, 'tablet', '#ff4d5e'],
  [/magnes|melaton|sleep/i, 'capsule', '#7a5cff'], [/zinc|calcium|selen/i, 'tablet', '#7d8b99'], [/multi|\bb ?-?comp|biotin/i, 'gummy', '#8ed12f'], [/ashwa|green|spiru|moringa|turmeric|herb/i, 'capsule', '#1fc98b'],
  [/probio|enzyme|fib(er|re)/i, 'capsule', '#19c2dc'], [/creatine|protein|whey|collagen|electro/i, 'powder', '#3d8bff'], [/drops?|oil|syrup|iodine|tincture/i, 'drops', '#19c2dc']];
const PEN = ico('<path d="M4.5 19.5l1-4L16.2 4.8a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.5L8.5 18.5z"/>');
const BIN = ico('<path d="M4.5 7h15M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7M6.5 7l.8 11.2c.1 1 .8 1.8 1.8 1.8h5.8c1 0 1.7-.8 1.8-1.8L17.5 7"/>');
const CLOCK = ico('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>');
const candy = (shape, color, cls = 'su-gel', big = false) => `<img class="${cls}" src="${gel(shape, color, big)}" alt="" draggable="false">`;
let waits = null;
/** A candy for a page of the planner. One that has to be worked out first leaves its place empty, and draw() is called once it's there. */
export function candyOf(shape, color, draw) {
  if (ready(shape, color)) return candy(shape, color);
  if (!waits) { const all = waits = []; setTimeout(() => { waits = null; for (const [x, c] of all) gel(x, c); draw(); }, 0); }
  waits.push([shape, color]);
  return '<i class="su-gel"></i>';
}

/** The shapes to pick from, drawn in the supplement's own colour. */
function shapes(s, set) {
  const box = document.createElement('div');
  box.className = 'su-shapes';
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', 'Shape');
  for (const [id, name] of SHAPES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = name;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', name);
    b.setAttribute('aria-checked', String(s.shape === id));
    b.innerHTML = candy(id, s.color);
    b.addEventListener('click', () => set(id));
    box.append(b);
  }
  return box;
}

export default {
  name: 'Supplements',
  description: 'A clear candy for each one, in its own colour. Press it when you take it.',
  icon: ico('<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.7 9.3l4.6 5.4"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ list: [], days: {} }),
  mount(body, w, api) {
    const d = w.data, S = w.size;
    let form = null; // the one being added or changed: { id (when it's there already), name, shape, color, time, left, own (picked by hand) }
    const has = (s, k = ymd()) => d.days?.[k]?.t?.[s.id], all = (k) => d.list.length > 0 && d.list.every((s) => has(s, k));
    // Days in a row. Counted up as each day ends, so a new supplement doesn't undo the days before it.
    const run = () => {
      const last = addDays(ymd(), -1), kept = addDays(ymd(), -40);
      let day = d.run ? addDays(d.run.day, 1) : Object.keys(d.days || {}).sort()[0] || ymd(), n = d.run?.n || 0;
      if (day < kept) { day = kept; n = 0; }
      for (; day <= last; day = addDays(day, 1)) n = all(day) ? n + 1 : 0;
      d.run = { day: last, n };
      return n + (all(ymd()) ? 1 : 0);
    };
    const line = (list) => { // the day, from 6 am to midnight: filled up to now, a bead for each one
      const x = (m) => clamp((m - 360) / 1080, 0, 1) * 100, by = {}, wide = S === '4x2' || S === '4x4' ? 180 : 80, now = nowMins();
      for (const s of list) (by[s.time] ||= []).push(s);
      const mid = (at, half) => clamp(at, half, 100 - half), hour = 900 / wide, clockHalf = 1300 / wide, here = mid(x(now), clockHalf); // the times stay inside the ends
      const hours = [360, 720, 1080, 1440].map((m) => [mid(x(m), hour), clock(hhmm(m))]).filter(([at]) => Math.abs(at - here) > hour + clockHalf);
      return `<div class="su-day" aria-hidden="true"><i style="width:${x(now).toFixed(2)}%"></i>${Object.entries(by).map(([t, ss]) => `<span style="left:${x(minsOf(t)).toFixed(2)}%">${ss.map((s) => `<b class="${has(s) ? 'on' : ''}" style="--c:${esc(s.color)}"></b>`).join('')}</span>`).join('')}${hours.map(([at, t]) => `<small style="left:${at.toFixed(2)}%">${t}</small>`).join('')}<em style="left:${here.toFixed(2)}%">${clock(hhmm(Math.floor(now)))}</em></div>`;
    };
    const stock = (s) => (d.stock === false || !Number.isFinite(s.left) ? '' : `<small class="${s.left < 7 ? 'low' : ''}">${s.left} left</small>`);
    const sorted = () => [...d.list].sort((a, b) => a.time.localeCompare(b.time));

    const none = () => `<div class="su-none" data-a="new" role="button" tabindex="0"><span>${candy('softgel', '#ff9f1c')}${candy('capsule', '#7a5cff')}${candy('gummy', '#1fc98b')}</span><b>Supplements</b><p>Add your supplements here</p></div>`;
    const one = (s) => `<div class="su-i" data-k="${esc(s.id)}" style="--c:${esc(s.color)}"><div class="su-take" role="button" tabindex="0" data-a="take" data-id="${esc(s.id)}" aria-pressed="${!!has(s)}" title="${esc(s.name)}, ${clock(s.time)}"><span class="su-p">${candy(s.shape, s.color)}<i class="su-ok">${I.check}</i></span><b>${esc(s.name)}</b><span class="su-t">${clock(has(s) || s.time)}${stock(s)}</span>${S === '4x4' && d.week !== false ? `<span class="su-week">${lastDays(7).map((k) => `<i class="${has(s, k) ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>
      <button type="button" class="su-pen" data-a="edit" data-id="${esc(s.id)}" title="Edit or remove" aria-label="Edit or remove ${esc(s.name)}">${PEN}</button></div>`;
    // One big: each one fills the widget in its own colour, the evening ones dark. Slides up and down.
    const big = () => d.view === 'big', night = (s) => minsOf(s.time) >= 1080 || minsOf(s.time) < 300;
    const slide = (s) => `<div class="su-s ${night(s) ? 'night' : ''}" data-k="${esc(s.id)}" style="--c:${esc(s.color)}"><div class="su-face" data-a="take" data-id="${esc(s.id)}" role="button" tabindex="0" aria-pressed="${!!has(s)}" title="${esc(s.name)}, ${clock(s.time)}"><span class="su-p">${candy(s.shape, s.color, 'su-gel', ready(s.shape, s.color, true))}<i class="su-ok">${I.check}</i></span><b>${esc(s.name)}</b><span class="su-t">${has(s) ? `Taken at ${clock(has(s))}` : `at ${clock(s.time)}`}${stock(s)}</span></div>
      <button type="button" class="su-pen" data-a="edit" data-id="${esc(s.id)}" title="Edit or remove" aria-label="Edit or remove ${esc(s.name)}">${PEN}</button></div>`;
    let cur = null; // the one in view
    const bigs = (list) => {
      const s = list.find((x) => x.id === cur) || list.find((x) => !has(x)) || list[0];
      return `<div class="su-one" data-k="one">${list.map(slide).join('')}</div>
        <div class="su-over ${night(s) ? 'night' : ''}" data-k="over" style="--c:${esc(s.color)}">${list.length > 1 ? `<div class="su-dots" aria-hidden="true">${list.map((x) => `<i class="${x === s ? 'on' : ''}"></i>`).join('')}</div>` : ''}${S !== '2x2' && d.line !== false ? line(list) : ''}</div>`;
    };
    let busy = false; // the larger pictures come one at a time, whenever the page has nothing else to do
    const sharpen = () => {
      if (busy || !big() || form) return;
      const s = sorted().sort((a, b) => (b.id === cur) - (a.id === cur)).find((x) => !ready(x.shape, x.color, true));
      if (!s) return;
      busy = true;
      requestIdleCallback(() => { busy = false; if (!v.root.isConnected) return; gel(s.shape, s.color, true); v.draw(); }, { timeout: 600 });
    };
    const sheet = () => `<form class="su-form" data-k="form" data-f="save" data-blank data-nodrag style="--c:${esc(form.color)}">
      <button type="button" class="su-big" data-a="next" title="Change the shape" aria-label="Change the shape, now ${SHAPES.find(([id]) => id === form.shape)?.[1] || 'Tablet'}">${candy(form.shape, form.color)}</button>
      <div class="su-set"><input name="t" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Vitamin D" aria-label="Name" value="${esc(form.name)}">
        <div class="su-kinds" role="radiogroup" aria-label="Shape">${SHAPES.map(([id, name]) => `<button type="button" data-a="shape" data-v="${id}" role="radio" aria-checked="${form.shape === id}" title="${name}" aria-label="${name}">${candy(id, form.color)}</button>`).join('')}</div>
        <div class="su-cols" role="radiogroup" aria-label="Colour">${CANDY.map((c, i) => `<button type="button" data-a="color" data-v="${c}" role="radio" aria-checked="${form.color === c}" aria-label="Colour ${i + 1}" style="--c:${c}"></button>`).join('')}</div>
        <div class="su-bar"><button type="button" class="su-when" data-a="time" aria-haspopup="true" title="Time" aria-label="Time: ${clock(form.time)}">${CLOCK}${clock(form.time)}</button>${S === '2x2' ? '' : `<label class="su-left" title="How many are left"><input name="left" type="number" min="0" max="9999" placeholder="0" value="${form.left ?? ''}" aria-label="How many are left">left</label>`}<s></s>
          ${form.id ? `<button type="button" class="su-x" data-a="remove" title="Remove" aria-label="Remove ${esc(form.name)}">${BIN}</button>` : `<button type="button" class="su-x" data-a="close" title="Cancel" aria-label="Cancel">${I.x}</button>`}<button type="submit" class="su-save" title="Save" aria-label="Save">${I.check}</button></div></div></form>`;

    let late = false; // the candies are worked out just after the page is there, so a new tab never waits for them
    const v = live(body, w, api, () => {
      const list = sorted(), need = list.length ? list : [{ shape: 'softgel', color: '#ff9f1c' }];
      if (!late && need.some((s) => !ready(s.shape, s.color))) { setTimeout(() => { late = true; if (v.root.isConnected || !document.hidden) { v.draw(); start(); } }, 0); return ''; }
      late = true;
      if (form) return sheet();
      const add = d.list.length < MAX ? `<button type="button" class="su-add dw-quiet" data-a="new" title="Add a supplement" aria-label="Add a supplement">${I.plus}</button>` : '';
      if (!list.length) return none() + add;
      if (big()) { setTimeout(sharpen, 0); return bigs(list) + add; }
      const next = list.find((s) => !has(s)), n = run();
      return `<div class="su-tiles" data-k="tiles">${list.map(one).join('')}</div>
        ${d.line !== false ? line(list) : ''}
        ${S === '4x4' || S === '2x4' ? `<div class="su-foot"><span>${next ? `Next: <b>${esc(next.name)}</b>${S === '4x4' ? ` at ${clock(next.time)}` : ''}` : 'That’s all for today'}</span>${n > 1 ? `<span>${n} days in a row</span>` : ''}</div>` : ''}${add}`;
    }, {
      new: () => { open({ name: '', time: '09:00', ...looks(d.list.length) }); return false; },
      edit: (b) => { const s = d.list.find((x) => x.id === b.dataset.id); if (s) open({ ...s, own: true }); return false; },
      next: () => pick('shape', SHAPES[(SHAPES.findIndex(([id]) => id === form.shape) + 1) % SHAPES.length][0]),
      shape: (b) => pick('shape', b.dataset.v),
      color: (b) => pick('color', b.dataset.v),
      time: (b) => { openTimes(b, form.time, (t) => { if (form) { form.time = t; v.draw(); } }, { clear: false }); return false; },
      remove: () => { d.list = d.list.filter((x) => x.id !== form.id); shut(); setTimeout(start, 0); },
      close: () => { shut(); v.draw(); start(); return false; },
      save: () => { if (!keep()) return false; },
      take(b) {
        const t = dayOf(d).t ||= {}, s = d.list.find((x) => x.id === b.dataset.id), count = Number.isFinite(s.left);
        if (t[s.id]) { delete t[s.id]; if (count) s.left++; return; }
        t[s.id] = hhmm(nowMins());
        if (count) s.left = Math.max(0, s.left - 1);
        if (!calm()) b.querySelector('.su-gel').animate([{ transform: 'none' }, { transform: 'translateY(-9%) rotate(-7deg)', offset: 0.35 }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3,.8,.3,1)' });
        if (all(ymd())) ripple(b, d.list.map((x) => x.color));
        else if (S === '2x2' || big()) setTimeout(() => { const i = v.root.querySelector('[data-a="take"][aria-pressed="false"]'); if (i) show(i.parentElement, true); }, 900);
      },
    }, { every: 60 });

    /* ---------- adding and changing, in the widget ---------- */
    function looks(i) { return { shape: SHAPES[i % SHAPES.length][0], color: CANDY[(i * 3) % (CANDY.length - 1)] }; }
    function open(it) {
      form = it; v.draw();
      const i = v.root.querySelector('.su-form input'); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length);
      document.addEventListener('click', away, true);
    }
    function shut() { form = null; document.removeEventListener('click', away, true); }
    function pick(key, value) { read(); form[key] = value; form.own = true; v.draw(); return false; }
    function read() {
      const f = v.root.querySelector('.su-form')?.elements;
      if (!f) return;
      form.name = f.t.value;
      if (f.left) { if (f.left.value === '') delete form.left; else form.left = clamp(Math.round(+f.left.value) || 0, 0, 9999); }
    }
    /** Saves what's in the form. False when there is no name yet. */
    function keep() {
      read();
      const said = parseTask(form.name), time = said.time || form.time; // "Zinc 9 pm" sets the time too
      const name = (said.time && said.found.length === 1 ? said.text : form.name).trim() || d.list.find((x) => x.id === form.id)?.name;
      if (!name) { v.root.querySelector('.su-form input').focus(); return false; }
      const { shape, color, left } = form, was = d.list.find((x) => x.id === form.id), it = was || { id: uid() };
      Object.assign(it, { name, color, shape, time });
      if (left == null) delete it.left; else it.left = left;
      if (!was) d.list.push(it);
      shut();
      setTimeout(() => {
        const at = v.root.querySelector(`[data-k="${it.id}"]`);
        if (!at) return;
        show(at);
        if (!was && !calm()) at.querySelector('.su-gel').animate([{ transform: 'translateY(-26%) scale(.82)', opacity: 0, filter: 'blur(5px)' }, { transform: 'none', opacity: 1, filter: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,1.1,.3,1)' });
      }, 0);
      return true;
    }
    function away(e) { // a click anywhere else keeps what was typed, and closes an empty one
      if (!form || !v.root.isConnected) return shut();
      if (v.root.contains(e.target) || e.target.closest?.('.td-pop') || popJustClosed()) return;
      read();
      if (form.name.trim()) { keep(); api.save(); } else { shut(); setTimeout(start, 0); }
      v.draw();
    }
    v.root.addEventListener('input', (e) => { // a first guess at how it looks, from its name
      if (!form || form.own || e.target.name !== 't') return;
      const k = KNOWN.find(([words]) => words.test(e.target.value));
      if (k && (form.shape !== k[1] || form.color !== k[2])) { read(); [, form.shape, form.color] = k; v.draw(); }
    });
    v.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && form) { e.preventDefault(); e.stopPropagation(); shut(); v.draw(); start(); }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.su-none, [data-a="take"]')) { e.preventDefault(); e.target.click(); }
    });
    let from = [0, 0]; // not real buttons, so the widget can be picked up by them; moving it isn't a click
    v.root.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; });
    v.root.addEventListener('click', (e) => { if (e.detail && e.target.closest('.su-none, [data-a="take"]') && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 4) e.stopPropagation(); }, true);

    /* ---------- the row that slides ---------- */
    const row = S === '4x2' || S === '2x2', box = () => v.root.querySelector('.su-tiles, .su-one');
    function show(it, smooth = false) {
      const b = box();
      if (!b || !it) return;
      const to = big() ? { top: it.offsetTop } : row ? { left: it.offsetLeft - (S === '2x2' ? (b.clientWidth - it.offsetWidth) / 2 : it.previousElementSibling ? it.offsetWidth : 0) } : { top: it.offsetTop - b.offsetTop - it.offsetHeight / 2 };
      b.scrollTo({ ...to, behavior: smooth && !calm() ? 'smooth' : 'instant' });
    }
    function start() { if (row || big()) show(v.root.querySelector('[data-a="take"][aria-pressed="false"]')?.parentElement); } // at the next one
    new ResizeObserver((_, o) => { if (!v.root.isConnected) return; if (box()?.clientWidth) { start(); o.disconnect(); } }).observe(v.root);
    let at = null; // where it was slid to: putting the widget down somewhere else would send it back to the first one
    v.root.addEventListener('scroll', (e) => {
      const b = box();
      if (e.target !== b) return;
      at = [b.scrollLeft, b.scrollTop];
      if (!big() || !b.clientHeight) return;
      const id = [...b.children].find((c) => c.offsetTop + c.offsetHeight > b.scrollTop + b.clientHeight / 2)?.dataset.k;
      if (id && id !== cur) { cur = id; v.draw(); }
    }, true);
    v.root.addEventListener('animationstart', (e) => { if (e.animationName === 'su-on' && at) e.target.scrollTo({ left: at[0], top: at[1], behavior: 'instant' }); });
    let turned = 0, last = 0, speed = 0;
    v.root.addEventListener('wheel', (e) => { // an ordinary mouse wheel moves the row too; one at a time where one fills the widget
      const b = e.target.closest('.su-tiles, .su-one'), dy = Math.abs(e.deltaY);
      if (!b || !(row || big()) || dy <= Math.abs(e.deltaX) || (b.scrollWidth <= b.clientWidth && b.scrollHeight <= b.clientHeight)) return;
      e.preventDefault();
      if (S === '4x2' && !big()) { b.scrollLeft += e.deltaY; return; }
      const t = e.timeStamp, fresh = (t - last > 180 && dy >= 4) || (t - turned > 320 && dy >= 60 && dy >= speed); // a flick on a trackpad rolls on for a while, and still is one step
      last = t; speed = dy;
      if (!fresh) return;
      turned = t;
      const mid = big() ? b.scrollTop + b.clientHeight / 2 : b.scrollLeft + b.clientWidth / 2;
      const i = [...b.children].findIndex((c) => (big() ? c.offsetTop + c.offsetHeight : c.offsetLeft + c.offsetWidth) > mid);
      show(b.children[clamp((i < 0 ? 0 : i) + Math.sign(e.deltaY), 0, b.children.length - 1)], true);
    }, { passive: false });
  },
  // Appearance: what to show
  chips: (w) => [['line', 'Day line'], ['stock', 'Left'], ['week', 'Week dots']].map(([k, label]) => ({ label, get: () => w.data[k] !== false, set: (v) => { w.data[k] = v; } })),
  settings: (w) => [
    { label: 'Look', choice: [['', 'All'], ['big', 'Big']], get: () => w.data.view || '', set: (v) => { w.data.view = v; } },
    listRow(w, 'Your supplements', 'list', {
      hint: 'Vitamin D',
      read: (name) => { const i = w.data.list.length, k = KNOWN.find(([words]) => words.test(name)); return { name, color: k?.[2] || CANDY[(i * 3) % (CANDY.length - 1)], shape: k?.[1] || SHAPES[i % SHAPES.length][0], time: '09:00' }; },
      line: (s) => clock(s.time),
      fields: [['time', 'Time', 'time'], ['left', 'How many left', 'number'], ['shape', 'Shape', shapes], ['color', 'Colour', (s, set) => swatches(s.color, set, CANDY)]],
      max: MAX, long: 40,
    }),
  ],
};
