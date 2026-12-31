// The planner's Calendar page: a day or a few by the hour (they slide), a month, or a few days as lists. Beside it a small month, what
// to show, and Later. Look: calendar.css.
import { esc, clock, ymd, addDays, dateOf, minsOf, hhmm, nowMins, calm, I, ico, uid } from './widget-kit.js';
import { newTask, addTask, patchTask, sortTasks } from './todo-core.js';
import { changeTodos, todos } from './todo-store.js';
import { plan } from './plan-store.js';
import { weekOf, lanes, spans, catOf, tintOf, splitEmoji, COLORS, colorsIn } from './planner-core.js';
import { openItem, openBox, closeItem, BIN } from './planner-item.js';
import { openMenu } from './todo-pop.js';
import { openCalendar as connectCalendar } from './calendar-link.js';

const CHEV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const LEFT = CHEV('M14.5 6l-6 6 6 6'), RIGHT = CHEV('M9.5 6l6 6-6 6');
const SLIDERS = ico('<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'), PEN = ico('<path d="M5 19l1-4L16.5 4.5a1.8 1.8 0 0 1 2.6 0l.4.4a1.8 1.8 0 0 1 0 2.6L9 18z"/>');
const CAM = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="6" width="12.5" height="12" rx="3"/><path d="M17 10.5l3.3-2.4a.45.45 0 0 1 .7.4v7a.45.45 0 0 1-.7.4L17 13.5z"/></svg>';
const KINDS = [['task', 'Tasks'], ['post', 'Posts'], ['bill', 'Bills'], ['count', 'Countdowns']];
const MORE = CHEV('M8 9.500l4-4 4 4M8 14.500l4 4 4-4'), LESS = CHEV('M8 5l4 4 4-4M8 19l4-4 4 4');
const TINT = { post: '#cdbcf7', bill: '#ffd3a3', count: '#dcdce8' }, DARK = '#7a7bb8'; // DARK: the one that white goes on
const FIND = ico('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>');
const nDays = (n) => (n === 7 ? 'Week' : n === 1 ? '1 day' : `${n} days`), VIEWS = (n) => [['day', 'Day'], ['week', nDays(n)], ['month', 'Month'], ['list', 'List']];

/** P: what the planner shares with its pages (see planner.js). */
export function calendarPage(P) {
  let at = ymd(), mini = '', scrolled = false, cellH = 110, editing = false, ghost = null, hold = null; // hold: the mouse is making or stretching something
  let q = '', found = [], pick = 0; // what's typed in the search, what it found, and the one Enter opens
  let slid = null, wait = 0, frame = 0; // slid: how far (px) the days are from their place while they slide
  const view = () => P.st().view, set = () => P.st().cal, first = () => P.first();
  let growing = false; // while one area gets bigger
  const big = () => set().big, HOUR = () => (set().tall ? 104 : 70) * (big() === 'time' ? 1.4 : 1); // px
  const isToday = (d) => d === ymd();
  const fmt = (d, o) => dateOf(d).toLocaleDateString(undefined, o);
  const cat = (it) => catOf(plan.get(), it);
  const own = (it) => it.kind === 'event' || it.kind === 'linked';
  const color = (it) => (own(it) ? tintOf(plan.get(), it) : (it.kind === 'post' && it.c) || TINT[it.kind]) || 'transparent';
  const off = (k) => set().mute.includes(k), flipOff = (k) => { const l = set().mute; keep({ mute: l.includes(k) ? l.filter((x) => x !== k) : [...l, k] }); };
  const shown = (it) => !(off(it.kind) || (own(it) && off(cat(it).id)) || (it.idea && off('idea')) || (it.done && off('done')));
  /** Kinds that can't show here anyway, because they're switched off in Settings. */
  const gone = () => { const st = P.st(); return { post: st.hide.includes('content') || st.off.includes('posts'), bill: st.hide.includes('money') || st.off.includes('bills'), count: st.off.includes('counts') }; };
  const allDay = (it) => !it.time || (own(it) && it.time === '00:00' && it.to === '23:59');
  const endOf = (it) => Math.min(1440, Math.max(minsOf(it.time) + 25, it.to ? minsOf(it.to) : minsOf(it.time) + (it.kind === 'task' ? 30 : 60)));
  const over = (it, day) => !it.done && (day < ymd() || (isToday(day) && !allDay(it) && endOf(it) <= nowMins()));

  const has = (it) => q.toLowerCase().split(/\s+/).every((w) => `${it.title} ${it.place || it.ev?.loc || ''}`.toLowerCase().includes(w));

  /** One thing on the board. size: 'line' (its name), 'short' (name and time beside it) or 'full', which can be 'low', 'thin' or in a 'list'. */
  function card(it, day, size, style = '', more = '', attrs = '') {
    const full = size.startsWith('full'), call = full && !size.endsWith('thin') && !it.done && P.callOf(it), todo = it.kind !== 'count' && !own(it), where = it.kind === 'linked' ? it.ev.loc : it.place, place = where && !/^https?:/i.test(where) ? where : '';
    const when = allDay(it) ? '' : size.startsWith('full') && !size.endsWith('list') && it.to ? `${clock(it.time)} – ${clock(it.to)}` : clock(it.time);
    const [emo, name] = splitEmoji(it.title), tall = emo && size === 'full';
    return `<div class="pl-ev ${it.kind} ${size}${q && !has(it) ? ' dim' : ''}${it.done ? ' done' : ''}${it.live ? ' live' : ''}${over(it, day) ? ' gone' : ''}" data-k="${esc(it.key)}" style="--c:${color(it)};${color(it) === DARK ? '--t:#fff;' : ''}${style}" ${it.move ? 'draggable="true"' : ''} data-item="${esc(it.key)}" data-day="${day}" ${attrs} title="${esc(it.title)}${when ? `, ${esc(when)}` : ''}">
      ${todo ? P.tick(it) : ''}<button type="button" data-a="open" data-item="${esc(it.key)}" data-day="${day}">${tall ? `<em class="cl-emo">${emo}</em>` : ''}<b>${esc(tall ? name : it.title)}</b>${it.tag ? '<u class="pl-tag">Post date</u>' : ''}${when && size !== 'line' ? `<small>${esc(when)}</small>` : ''}${full && place ? `<span>${esc(place)}</span>` : ''}</button>${call ? `<a class="cl-join" href="${esc(call.url)}" target="_blank" rel="noopener noreferrer" aria-label="Join ${esc(it.title)}" title="Join">${CAM}</a>` : ''}${more}</div>`;
  }
  const dayName = (day) => esc(fmt(day, { weekday: 'long', day: 'numeric', month: 'long' }));
  const mark = (day) => (P.marked(day) ? '<i class="cl-mark" title="Marked in Calendar"></i>' : '');
  const cls = (day) => (isToday(day) ? ' now' : day < ymd() ? ' past' : '');
  const head = (day) => `<button type="button" class="cl-day${cls(day)}" data-a="cday" data-day="${day}" data-drop="${day}" title="${dayName(day)}"><b>${+day.slice(8)}</b><small>/ ${fmt(day, { weekday: 'short' })}</small>${mark(day)}</button>`;

  /* ---------------- the board ---------------- */
  function hours(days, map) {
    const h = HOUR(), now = nowMins(), here = days.includes(ymd());
    const rows = spans(days.map((d) => map.get(d).filter(allDay))), n = Math.max(1, ...rows.map((r) => r.row + 1));
    const col = (day) => {
      const l = map.get(day).filter((it) => !allDay(it)).map((it) => ({ it, start: minsOf(it.time), end: endOf(it) })), pos = lanes(l), g = ghost?.day === day ? ghost : null;
      return `<div class="pl-hcol${cls(day)}" data-drop="${day}" data-hours="${day}"><i class="cl-ghost" ${g ? `style="${box(g.start, g.end)}"` : 'hidden'}>${g ? label(g) : ''}</i>${l.map((x) => {
        const p = pos.get(x), len = x.end - x.start, tall = (len / 60) * h;
        return card(x.it, day, tall < 34 ? 'line' : tall < 54 ? 'short' : `full${tall < 72 ? ' low' : ''}${p.of > 1 && days.length > 1 ? ' thin' : ''}`, `${box(x.start, x.end)};left:${(p.lane / p.of) * 100}%;width:calc(${100 / p.of}% - ${p.of > 1 ? 3 : 0}px)`, x.it.kind === 'event' && x.it.move ? `<i class="cl-size" data-size="${x.it.id}"></i>` : '');
      }).join('')}</div>`;
    };
    const b = big(), grip = (k, name) => `data-a="cbig" data-v="${k}" aria-pressed="${b === k}" aria-label="${name}: ${b === k ? 'normal size' : 'make bigger'}" title="${b === k ? 'Normal size' : 'Make bigger'}"`;
    return `<div class="cl-hours${slid === null ? '' : ' sliding'}${b ? ` big-${b}` : ''}${growing ? ' growing' : ''}" style="--d:${days.length};--h:${h}px${slid === null ? '' : `;--x:${-slid}px;--cw:${colW}px`}"><div class="cl-row cl-heads"><span></span>${days.map(head).join('')}</div>
      <div class="cl-row cl-all" ${off('allday') ? 'hidden' : ''}><span><button type="button" ${grip('all', 'All day')}>All day${b === 'all' ? LESS : MORE}</button></span><div class="cl-bars" style="grid-template-rows:repeat(${n}, minmax(min-content, auto)) 1fr">${days.map((d, i) => `<div class="cl-slot${cls(d)}" style="grid-area:1/${i + 1}/-1/auto" data-drop="${d}" data-cell="${d}"></div>`).join('')}${rows.map((r) => card(r.it, days[r.from], 'line', `grid-area:${r.row + 1}/${r.from + 1}/auto/span ${r.len}`, '', `data-drop="${days[r.from]}"`)).join('')}</div></div>
      <div class="cl-scroll"><div class="cl-row cl-body"><div class="cl-times" ${grip('time', 'Hours').replace(/aria-(pressed|label)="[^"]*"/g, '')}><button type="button" ${grip('time', 'Hours')}>${b === 'time' ? LESS : MORE}</button>${Array.from({ length: 23 }, (_, i) => `<span class="${here && Math.floor(now / 60) === i + 1 ? 'on' : ''}" ${here && Math.abs(now - (i + 1) * 60) < 22 ? 'hidden' : ''} style="top:${(i + 1) * h}px">${esc(clock(hhmm((i + 1) * 60)))}</span>`).join('')}</div>${days.map(col).join('')}
        ${here ? `<div class="cl-now" style="top:${(now / 60) * h}px;--i:${days.indexOf(ymd())}"><b>${esc(clock(hhmm(now)))}</b><i></i></div>` : ''}</div></div></div>`;
  }
  const box = (a, b) => `top:${(a / 60) * HOUR()}px;height:${((b - a) / 60) * HOUR() - 3}px`;
  const label = (g) => `${esc(clock(hhmm(g.start)))} – ${esc(clock(hhmm(g.end % 1440)))}`;

  function month(days, map) {
    const w = set().work ? 5 : 7, rows = days.length / w, room = Math.max(1, Math.floor((cellH - 34) / 23));
    return `<div class="cl-month" style="--d:${w}"><div class="cl-wd">${days.slice(0, w).map((d) => `<span>${fmt(d, { weekday: 'short' })}</span>`).join('')}</div><div class="cl-cells" style="grid-template-rows:repeat(${rows}, minmax(0, 1fr))">${days.map((day) => {
      // Post dates come first. They have a tag below, so they take the room of two.
      const l = [...map.get(day)].sort((a, b) => !!b.tag - !!a.tag), tall = (x) => x.reduce((n, it) => n + (it.tag ? 2 : 1), 0);
      let show = l; while (show.length > 1 && tall(show) + (show.length < l.length) > room) show = show.slice(0, -1);
      return `<div class="cl-cell${cls(day)}${day.slice(0, 7) === at.slice(0, 7) ? '' : ' out'}" data-drop="${day}" data-cell="${day}"><button type="button" class="cl-num" data-a="cday" data-day="${day}" title="${dayName(day)}"><b>${+day.slice(8)}</b>${mark(day)}</button>${show.map((it) => card(it, day, 'line')).join('')}${l.length > show.length ? `<button type="button" class="cl-more" data-a="cday" data-day="${day}">${l.length - show.length} more</button>` : ''}</div>`;
    }).join('')}</div></div>`;
  }
  const lists = (days, map) => `<div class="cl-lists" style="--d:${days.length}">${days.map((day) => `<div class="pl-col${cls(day)}" data-drop="${day}">${head(day)}<div class="cl-list">${map.get(day).map((it) => card(it, day, 'full list')).join('')}<button type="button" class="cl-plus" data-a="new" data-day="${day}" aria-label="Add on ${dayName(day)}" title="Add">${I.plus}</button></div></div>`).join('')}</div>`;

  /* ---------------- the days, and sliding them ---------------- */
  let colW = 100;
  const hidden = (d) => set().work && !(dateOf(d).getDay() % 6), onward = (d, by) => { do d = addDays(d, by); while (hidden(d)); return d; };
  function run(from, n) { const out = []; for (let d = hidden(from) ? onward(from, 1) : from; out.length < n; d = onward(d, 1)) out.push(d); return out; }
  const slides = () => view() === 'week' || view() === 'day';
  const hoursEl = () => P.main().querySelector('.cl-hours');
  /** Move the days by so many px. Two more are drawn, one on each side, until they rest. */
  function slide(dx) {
    if (slid === null) { colW = P.main().querySelector('.pl-hcol').getBoundingClientRect().width; slid = 0; P.draw(); }
    cancelAnimationFrame(frame); clearTimeout(wait);
    slid += dx;
    let moved = false;
    while (Math.abs(slid) > colW) { const by = Math.sign(slid); at = onward(days()[0], by); slid -= by * colW; moved = true; }
    if (moved) { mini = ''; P.draw(); } else hoursEl()?.style.setProperty('--x', `${-slid}px`);
  }
  /** They come to rest on the nearest day. */
  function settle() {
    clearTimeout(wait);
    if (slid === null) return;
    const from = slid, by = Math.abs(slid) > colW * .3 ? Math.sign(slid) : 0, to = by * colW, t0 = performance.now(), ms = calm() ? 1 : 240;
    const end = () => { if (by) at = onward(days()[0], by); slid = null; mini = ''; P.draw(); };
    const go = (t) => {
      if (slid === null) return;
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      if (k === 1) return end();
      slid = from + (to - from) * (1 - (1 - k) ** 3); hoursEl()?.style.setProperty('--x', `${-slid}px`);
      frame = requestAnimationFrame(go);
    };
    frame = requestAnimationFrame(go);
  }
  function wheel(e) {
    const dx = e.deltaX * (e.deltaMode ? 24 : 1), pg = e.target.closest('.cl-page');
    if (!pg || !slides() || Math.abs(dx) <= Math.abs(e.deltaY) || pg.scrollWidth > pg.clientWidth + 2) return;
    e.preventDefault();
    if (hold) return;
    slide(dx); wait = setTimeout(settle, 110);
  }
  /** Dragging the dates along. */
  function drag(e) {
    let x = e.clientX, moved = 0;
    const move = (m) => { const by = x - m.clientX; if (!moved && Math.abs(by) < 6) return; moved = 1; x = m.clientX; slide(by); };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moved) return;
      settle();
      const no = (c) => { c.stopPropagation(); c.preventDefault(); };
      addEventListener('click', no, true); setTimeout(() => removeEventListener('click', no, true), 0);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  const work = (l) => (set().work ? l.filter((d) => dateOf(d).getDay() % 6) : l);
  function monthDays(any) {
    const start = `${any.slice(0, 7)}-01`, d = dateOf(start), last = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)), out = [];
    for (let x = weekOf(start, first())[0]; x <= last || out.length % 7; x = addDays(x, 1)) out.push(x);
    return out;
  }
  const days = () => (view() === 'day' ? [at] : view() === 'month' ? work(monthDays(at)) : run(at, set().n));

  /* ---------------- beside it ---------------- */
  function small() {
    // always six weeks, so what's below stays in its place
    const on = mini || at, from = weekOf(`${on.slice(0, 7)}-01`, first())[0], list = Array.from({ length: 42 }, (_, i) => addDays(from, i)), map = P.index(list[0], list.at(-1));
    return `<section class="cl-card cl-mini"><header><b>${fmt(on, { month: 'long', year: 'numeric' })}</b><button type="button" class="pl-ic" data-a="cmini" data-n="-1" aria-label="Month before">${LEFT}</button><button type="button" class="pl-ic" data-a="cmini" data-n="1" aria-label="Month after">${RIGHT}</button></header>
      <div class="cl-mdays">${list.slice(0, 7).map((d) => `<small>${fmt(d, { weekday: 'narrow' })}</small>`).join('')}${list.map((d) => `<button type="button" data-a="cgo" data-day="${d}" data-drop="${d}" class="${d.slice(0, 7) === on.slice(0, 7) ? '' : 'out'}${isToday(d) ? ' now' : ''}" aria-label="${dayName(d)}">${+d.slice(8)}<i ${map.get(d).some((it) => !it.done && shown(it)) ? '' : 'hidden'}></i></button>`).join('')}</div></section>`;
  }
  function kinds(map) {
    const spent = {}, { cats } = plan.get();
    for (const l of map.values()) for (const it of l) if (own(it) && !allDay(it)) spent[cat(it).id] = (spent[cat(it).id] || 0) + endOf(it) - minsOf(it.time);
    const no = gone();
    const row = (id, name, c, end = '') => `<button type="button" class="cl-kind" data-k="${id}" data-a="cmute" data-v="${id}" role="checkbox" aria-checked="${!set().mute.includes(id)}" style="--c:${c}${c === DARK ? ';--t:#fff' : c === 'var(--sol)' ? ';--t:var(--inv)' : ''}"><i>${I.check}</i><b>${esc(name)}</b><small>${end}</small></button>`;
    const change = (c) => `<div class="cl-kind" data-k="edit-${c.id}" style="--c:${c.c}"><button type="button" class="cl-dot" data-a="ccolor" data-id="${c.id}" aria-label="Colour of ${esc(c.name)}" title="Colour"></button><form data-f="cname" data-id="${c.id}" data-blank><input name="t" maxlength="40" value="${esc(c.name)}" autocomplete="off" aria-label="Name" data-commit></form><button type="button" class="pl-ic" data-a="cdel" data-id="${c.id}" aria-label="Remove ${esc(c.name)}" title="Remove" ${cats.length < 2 ? 'disabled' : ''}>${BIN}</button></div>`;
    const hrs = (m) => (m ? `${+(m / 60).toFixed(1)}h` : '');
    return `<section class="cl-card cl-kinds"><header><b>Show</b><button type="button" class="pl-ic" data-a="cedit" aria-label="${editing ? 'Done' : 'Change categories'}" title="${editing ? 'Done' : 'Change categories'}">${editing ? I.check : PEN}</button></header>
      <div class="pl-scroll">${editing ? cats.map(change).join('') + (cats.length < 12 ? '<form class="pl-new" data-k="cnew" data-f="cnew"><input name="t" maxlength="40" autocomplete="off" placeholder="New category" aria-label="New category"></form>' : '')
        : cats.map((c) => row(c.id, c.name, c.c, hrs(spent[c.id]))).join('') + KINDS.filter(([k]) => !no[k]).map(([k, n]) => row(k, n, TINT[k] || 'var(--sol)')).join('')}</div>
      ${P.calState() === 'on' ? '' : `<button type="button" class="pl-btn" data-a="connect">${P.calState() === 'bad' ? 'Couldn’t reach your calendar' : 'Connect calendar'}</button>`}</section>`;
  }
  function later() {
    const l = sortTasks(todos().tasks.filter((t) => !t.due && !t.done));
    return `<section class="cl-card pl-later" data-drop=""><header><b>Later</b></header><div class="pl-scroll">${l.map((t) => P.taskRow(t)).join('') || '<p class="pl-dim">Things with no day yet. Drag them onto one.</p>'}</div>
      <form class="pl-new" data-f="later"><input name="t" maxlength="300" autocomplete="off" placeholder="Add for later" aria-label="Add for later"></form></section>`;
  }

  /** Gives the all-day area or the hours more room ('' for neither). y: what's under the mouse stays there. */
  function grow(to, y) {
    const el = (s) => P.main().querySelector(s), all = el('.cl-all'), s = el('.cl-scroll'), was = all.offsetHeight, h0 = HOUR();
    const from = s.getBoundingClientRect(), hour = (s.scrollTop + (y ? y - from.top : from.height / 2)) / h0;
    growing = !calm(); if (growing) P.draw();
    keep({ big: to }); P.draw();
    const h1 = HOUR(), now = all.offsetHeight, place = (h) => { const r = s.getBoundingClientRect(); s.scrollTop = hour * h - (y ? y - r.top : r.height / 2); };
    if (!growing) return place(h1);
    const ms = 320, t0 = performance.now();
    all.animate([{ height: `${was}px`, minHeight: 0, maxHeight: 'none' }, { height: `${now}px`, minHeight: 0, maxHeight: 'none' }], { duration: ms, easing: 'cubic-bezier(.3, .7, .2, 1)' });
    const go = () => {
      if (!s.isConnected) { growing = false; return; }
      place(parseFloat(getComputedStyle(el('.cl-hours') || s).getPropertyValue('--h')) || h1);
      if (performance.now() - t0 < ms + 40) requestAnimationFrame(go); else { growing = false; P.draw(); place(h1); }
    };
    go();
  }

  /* ---------------- making and stretching with the mouse ---------------- */
  const minAt = (col, y, step, round = Math.floor) => Math.max(0, Math.min(1440, round((((y - col.getBoundingClientRect().top) / HOUR()) * 60) / step) * step));
  function show(col, g) {
    const el = col.querySelector('.cl-ghost');
    el.hidden = false; el.style.cssText = box(g.start, g.end); el.textContent = `${clock(hhmm(g.start))} – ${clock(hhmm(g.end % 1440))}`;
  }
  function make(day, start, end) {
    ghost = { day, start, end };
    P.draw();
    const el = P.main().querySelector(`[data-hours="${day}"] .cl-ghost`);
    openItem({ kind: 'event', day, time: hhmm(start), to: hhmm(Math.min(1439, end)) }, { toast: P.toast, near: el?.getBoundingClientRect(), closed: () => { ghost = null; P.draw(); } });
  }
  function down(e) {
    if (e.button || e.pointerType === 'touch') return;
    const grip = e.target.closest('[data-size]'), col = e.target.closest('[data-hours]');
    if (!col || (!grip && e.target.closest('.pl-ev'))) return;
    const scroll = col.closest('.cl-scroll'), y0 = e.clientY, ev = grip?.closest('.pl-ev'), item = grip && plan.get().events.find((x) => x.id === grip.dataset.size);
    if (grip && !item) return;
    const start = grip ? minsOf(item.time) : minAt(col, y0, 15);
    e.preventDefault();
    document.activeElement?.blur?.();
    hold = { moved: false, end: 0 };
    const move = (m) => {
      if (!hold.moved && Math.abs(m.clientY - y0) < 5) return;
      hold.moved = true;
      const r = scroll.getBoundingClientRect();
      if (m.clientY > r.bottom - 20) scroll.scrollTop += 8; else if (m.clientY < r.top + 20) scroll.scrollTop -= 8;
      const to = minAt(col, m.clientY, 15, Math.round);
      hold.start = grip ? start : Math.min(start, to); hold.end = grip ? Math.max(start + 15, to) : Math.max(start + 15, to);
      if (grip) { ev.style.height = `${((hold.end - start) / 60) * HOUR() - 3}px`; const s = ev.querySelector('small'); if (s) s.textContent = `${clock(hhmm(start))} – ${clock(hhmm(hold.end % 1440))}`; } else show(col, hold);
    };
    const up = (m) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      const h = hold; hold = null;
      if (m.type === 'pointercancel') return P.draw();
      if (grip) {
        if (h.moved) plan.change((d) => { const x = d.events.find((y) => y.id === item.id); if (x) x.to = hhmm(Math.min(1439, h.end)); }); else P.draw();
      } else if (h.moved) make(col.dataset.hours, h.start, h.end);
      else if (big() !== 'time') grow('time', y0); // the first click makes the hours bigger, the next ones add
      else { const s = Math.min(1410, minAt(col, y0, 30)); make(col.dataset.hours, s, Math.min(1440, s + 60)); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /** A right click: an empty part gets something new, and anywhere else has the view's settings. */
  function menu(e) {
    if (e.target.closest('input, .pl-ev, [data-item]')) return; // those have a menu of their own
    e.preventDefault();
    const col = e.target.closest('[data-hours]'), cell = e.target.closest('[data-cell]');
    if (col) { const s = Math.min(1410, minAt(col, e.clientY, 30)); make(col.dataset.hours, s, Math.min(1440, s + 60)); }
    else if (cell) openItem({ kind: 'event', day: cell.dataset.cell }, { toast: P.toast, near: new DOMRect(e.clientX, e.clientY, 0, 0) });
    else options(new DOMRect(e.clientX, e.clientY, 0, 0));
  }
  /** How the calendar looks. Every change shows at once. */
  function options(near) {
    openBox('Calendar view', (form) => {
      const flip = (k, name, on) => `<button type="button" class="it-flip" role="switch" aria-checked="${on}" data-o="${k}"><span>${name}</span><i></i></button>`;
      const no = gone(), what = () => [['event', 'Events'], ...(P.calState() === 'on' ? [['linked', 'Connected calendar']] : []), ...KINDS, ['idea', 'Post ideas'], ['done', 'Done']].filter(([k]) => !no[k === 'idea' ? 'post' : k]);
      const draw = () => {
        const s = set();
        form.innerHTML = `<div class="it-top"><h3>Calendar view</h3><button type="button" class="pl-btn ic" data-o="x" aria-label="Close" title="Close">${I.x}</button></div>
          <label class="it-range"><span>Days shown</span><b>${s.n}</b><input type="range" name="n" min="1" max="7" step="1" value="${s.n}" style="--p:${(s.n - 1) / 6}" aria-label="Days shown"></label><div class="it-ticks" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="${i < s.n ? 'on' : ''}">${i + 1}</i>`).join('')}</div>
          ${flip('work', 'Weekends', !s.work)}${flip('tall', 'Bigger hours', s.tall)}${flip('allday', 'All-day area', !off('allday'))}
          <div class="cl-what"><span>Show</span><div role="group" aria-label="Show">${what().map(([k, name]) => `<button type="button" data-w="${k}" aria-pressed="${!off(k)}" ${k === 'idea' && off('post') ? 'disabled' : ''}>${I.check}${name}</button>`).join('')}</div></div>`;
      };
      const change = (v) => {
        const el = P.main().querySelector('.cl-scroll'), top = el && el.scrollTop / HOUR();
        keep(v); P.draw();
        const now = P.main().querySelector('.cl-scroll'); if (el && now) now.scrollTop = top * HOUR();
      };
      form.addEventListener('input', (e) => {
        if (e.target.name !== 'n') return;
        const n = +e.target.value;
        if (view() !== 'list') P.set({ view: 'week' });
        change({ n });
        e.target.style.setProperty('--p', (n - 1) / 6); form.querySelector('.it-range b').textContent = n;
        form.querySelectorAll('.it-ticks i').forEach((x, i) => x.classList.toggle('on', i < n));
      });
      form.addEventListener('click', (e) => {
        const b = e.target.closest('[data-o]'), k = b?.dataset.o;
        if (k === 'x') closeItem();
        if (k === 'allday') { change({ mute: off(k) ? set().mute.filter((x) => x !== k) : [...set().mute, k] }); b.setAttribute('aria-checked', String(!off(k))); }
        const w = e.target.closest('[data-w]');
        if (w) { flipOff(w.dataset.w); P.draw(); for (const x of form.querySelectorAll('[data-w]')) { x.setAttribute('aria-pressed', String(!off(x.dataset.w))); if (x.dataset.w === 'idea') x.disabled = off('post'); } }
        if (k === 'work' || k === 'tall') { change({ [k]: !set()[k] }); b.setAttribute('aria-checked', String(k === 'work' ? !set().work : set().tall)); }
      });
      form.addEventListener('submit', (e) => e.preventDefault());
      draw();
      form.querySelector('input').focus({ preventScroll: true });
    }, { near });
  }

  /* ---------------- search ---------------- */
  function look(text) {
    q = text.trim(); pick = 0; found = [];
    if (!q) return;
    const now = ymd(), map = P.index(addDays(now, -90), addDays(now, 270)), seen = new Set();
    for (const d of [...map.keys()].sort((a, b) => (a < now) - (b < now) || (a < now ? b.localeCompare(a) : a.localeCompare(b)))) for (const it of map.get(d)) if (found.length < 7 && has(it) && !seen.has(it.kind + it.title)) { seen.add(it.kind + it.title); /* a repeating one shows once */ found.push({ it, day: d }); }
    for (const t of todos().tasks) if (found.length < 7 && !t.due && !t.done && has({ title: t.text })) found.push({ it: { kind: 'task', title: t.text, id: t.id }, day: '' });
  }
  /** Go to something that was found, and point at it. */
  function reach(n) {
    const f = found[n];
    if (!f) return;
    const box = P.main().querySelector('.cl-find input'); box.value = ''; box.blur(); look('');
    if (!f.day) { P.draw(); openItem({ kind: 'task', id: f.it.id }, { toast: P.toast }); return; }
    if (!days().includes(f.day)) { at = f.day; mini = ''; }
    P.draw();
    const el = [...P.main().querySelectorAll('.cl-page .pl-ev')].find((x) => x.dataset.item === f.it.key && (x.dataset.day === f.day || x.closest('.cl-bars')));
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    if (!calm()) el.animate([{ scale: 1 }, { scale: 1.07 }, { scale: 1 }, { scale: 1.07 }, { scale: 1 }], { duration: 900, delay: 250, easing: 'ease-in-out' });
  }
  const findBox = () => `<div class="cl-find">${FIND}<input data-cfind maxlength="100" autocomplete="off" spellcheck="false" placeholder=" " aria-label="Search events, tasks and meetings"><span aria-hidden="true"><b>Search</b> event, task, meeting …</span>
    <div class="cl-found" role="listbox" ${q ? '' : 'hidden'}>${found.map(({ it, day }, i) => `<button type="button" role="option" aria-selected="${i === pick}" data-a="creach" data-n="${i}"><i style="--c:${it.kind === 'task' ? 'var(--lav)' : color(it)}"></i><b>${esc(it.title)}</b><span>${day ? `${isToday(day) ? 'Today' : esc(fmt(day, { weekday: 'short', day: 'numeric', month: 'short' }))}${it.time ? `, ${esc(clock(it.time))}` : ''}` : 'Later'}</span></button>`).join('') || '<p class="pl-dim">Nothing found</p>'}</div></div>`;

  /** An event of a connected calendar can't be changed, so its category is remembered by its name. */
  const setCat = (it, id) => plan.change((d) => { if (it.kind === 'linked') d.tags[it.title.toLowerCase().slice(0, 200)] = id; else { const x = d.events.find((y) => y.id === it.id); if (x) x.cat = id; } });
  const step = (n) => { mini = ''; if (view() === 'month') { const d = dateOf(at); at = ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); } else if (view() === 'day') at = addDays(at, n); else { at = days()[0]; for (let i = set().n; i; i--) at = onward(at, n); } };
  const keep = (v) => P.set({ cal: { ...set(), ...v } });
  const category = (id, fn) => plan.change((d) => { const c = d.cats.find((x) => x.id === id); if (c) fn(c); });

  return {
    view() {
      const list = days(), pad = slid === null ? list : [onward(list[0], -1), ...list, onward(list.at(-1), 1)], every = P.index(pad[0], pad.at(-1)), all = new Map(list.map((d) => [d, every.get(d)])), v = view(), map = new Map([...every].map(([d, l]) => [d, l.filter(shown)])), here = list.includes(ymd()) && (v !== 'month' || at.slice(0, 7) === ymd().slice(0, 7));
      const mid = v === 'month' ? at : list[0], home = v === 'month' ? here : list[0] === run(ymd(), 1)[0], views = VIEWS(set().n);
      return `<div class="cl-wrap fill"><div class="cl"><aside class="cl-side">${small()}${kinds(all)}${later()}</aside>
        <section class="pl-board cl-board"><header class="cl-bar"><div class="cl-when"><h1>${esc(fmt(mid, { month: 'long' }))}, <span>${mid.slice(0, 4)}</span></h1><button type="button" class="cl-b" data-a="step" data-n="-1" aria-label="Back">${LEFT}</button><button type="button" class="cl-b" data-a="step" data-n="1" aria-label="Forward">${RIGHT}</button><button type="button" class="cl-today" data-a="today" ${home ? 'disabled' : ''}>Today</button></div>
          ${findBox()}
          <div class="cl-views" role="radiogroup" aria-label="View" style="--i:${views.findIndex(([k]) => k === v)}">${views.map(([k, n]) => `<button type="button" role="radio" data-a="view" data-v="${k}" aria-checked="${v === k}">${n}</button>`).join('')}</div>
          <div class="cl-acts"><button type="button" class="cl-b" data-a="copts" aria-label="Calendar view" title="Calendar view">${SLIDERS}</button><button type="button" class="cl-add" data-a="new" data-day="${here ? ymd() : list[0]}" aria-label="Add event">${I.plus}<span>Add event</span></button></div></header>
          <div class="cl-panel"><div class="cl-page" data-k="${v}">${v === 'month' ? month(list, map) : v === 'list' ? lists(list, map) : hours(pad, map)}</div></div></section></div></div>`;
    },
    after(root) {
      const c = root.querySelector('.cl-cell'), s = root.querySelector('.cl-scroll');
      if (c && Math.abs(c.clientHeight - cellH) > 4) { cellH = c.clientHeight; P.draw(); }
      // the first time the hours show, start at the morning, or a little before now
      if (s && !scrolled) s.scrollTop = (nowMins() < 360 ? 6.7 : Math.min(7.7, nowMins() / 60 - 1.5)) * HOUR();
      scrolled = !!s;
    },
    leave() { scrolled = false; editing = false; mini = ''; slid = null; look(''); },
    busy: () => !!hold,
    bind(main) {
      const here = (e) => e.target.closest?.('.cl-board');
      main.addEventListener('pointerdown', (e) => { if (!here(e)) return; if (e.target.closest('.cl-heads') && !e.button) drag(e); else down(e); });
      main.addEventListener('wheel', (e) => { if (here(e)) wheel(e); }, { passive: false });
      main.addEventListener('input', (e) => { if (e.target.matches('[data-cfind]')) { look(e.target.value); P.draw(); } });
      main.addEventListener('keydown', (e) => {
        if (!e.target.matches('[data-cfind]')) return;
        const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (by && found.length) { e.preventDefault(); pick = (pick + by + found.length) % found.length; P.draw(); }
        if (e.key === 'Enter') { e.preventDefault(); reach(pick); }
        if (e.key === 'Escape') { e.preventDefault(); e.target.value = ''; look(''); e.target.blur(); P.draw(); }
      });
      main.addEventListener('contextmenu', (e) => { if (here(e)) menu(e); });
    },
    key: (k) => ({ ArrowLeft: () => { step(-1); }, ArrowRight: () => { step(1); }, t: () => { at = ymd(); mini = ''; } })[k],
    on: {
      step: (b) => step(+b.dataset.n),
      today: () => { at = ymd(); mini = ''; },
      view: (b) => { P.set({ view: b.dataset.v }); },
      creach: (b) => { reach(+b.dataset.n); return false; },
      cday: (b) => { at = b.dataset.day; mini = ''; P.set({ view: view() === 'day' ? 'week' : 'day' }); },
      cgo: (b) => { at = b.dataset.day; mini = ''; },
      cmini: (b) => { const d = dateOf(mini || at); mini = ymd(new Date(d.getFullYear(), d.getMonth() + +b.dataset.n, 1)); },
      cmute: (b) => flipOff(b.dataset.v),
      cbig: (b) => { grow(big() === b.dataset.v ? '' : b.dataset.v); return false; },
      cedit: () => { editing = !editing; },
      ccolor: (b) => { const c = plan.get().cats.find((x) => x.id === b.dataset.id); openMenu(b, 'Colour', colorsIn(document.body.dataset.tint).map(([value, label]) => ({ value, label, color: value })), c.c, (v) => category(c.id, (x) => { x.c = v; })); return false; },
      cname: (t, f) => { if (t) category(f.dataset.id, (c) => { c.name = t; }); },
      cnew: (t) => { const { cats } = plan.get(), c = { id: uid(), name: t, c: (COLORS.find(([v]) => !cats.some((x) => x.c === v)) || COLORS[cats.length % COLORS.length])[0] }; plan.change((d) => { if (!d.cats.some((x) => x.id === c.id)) d.cats.push({ ...c }); }); return false; },
      cdel: (b) => {
        const { cats } = plan.get(), i = cats.findIndex((c) => c.id === b.dataset.id), c = { ...cats[i] };
        plan.change((d) => { if (d.cats.length > 1) d.cats = d.cats.filter((x) => x.id !== c.id); });
        P.toast('Category removed', () => plan.change((d) => { if (!d.cats.some((x) => x.id === c.id)) d.cats.splice(i, 0, { ...c }); }));
        return false;
      },
      copts: (b) => { options(b.getBoundingClientRect()); return false; },
      new: (b) => { openItem({ kind: 'event', day: b.dataset.day }, { toast: P.toast, near: b.getBoundingClientRect() }); return false; },
      connect: () => { connectCalendar(); return false; },
      later: (text) => { const t = newTask({ text }); changeTodos((d) => addTask(d, t)); return false; },
    },
    goTo: (day) => { at = day; mini = ''; },
    setCat,
    click(e) { // an empty part of a day, or an hour touched with a finger
      if (e.target.closest('.pl-ev, button, a')) return;
      const hour = e.pointerType === 'touch' && e.target.closest('[data-hours]'), cell = e.target.closest('[data-cell]');
      if (hour && big() !== 'time') grow('time', e.clientY); else if (cell?.matches('.cl-slot') && big() !== 'all') grow('all'); else if (hour) { const s = Math.min(1410, minAt(hour, e.clientY, 30)); make(hour.dataset.hours, s, Math.min(1440, s + 60)); } else if (cell) { const r = cell.getBoundingClientRect(); openItem({ kind: 'event', day: cell.dataset.cell }, { toast: P.toast, near: r }); }
    },
    /** Something is being dragged over the page: show where it would land. */
    over(el, y, { it, grab }) {
      for (const g of P.main().querySelectorAll('.cl-ghost:not([hidden])')) if (!el?.contains(g)) g.hidden = true;
      if (!el?.dataset.hours) return;
      const start = Math.min(1425, minAt(el, y - grab, 15, Math.round));
      show(el, { start, end: Math.min(1440, start + (allDay(it) ? (it.kind === 'task' ? 30 : 60) : endOf(it) - minsOf(it.time))) });
    },
    /** Something was dropped on a day (or on Later), at an hour when it's by the hour. */
    drop(it, from, el, y, grab) {
      const day = el.dataset.drop, time = el.dataset.hours ? hhmm(Math.min(1425, minAt(el, y - grab, 15, Math.round))) : undefined;
      if (it.kind === 'task') {
        if (day === it.day && time === undefined) return;
        changeTodos((d) => patchTask(d, it.id, { due: day, ...(day && time ? { time } : {}) }));
      } else if (it.kind === 'post') P.setPost(it.id, day, time);
      else if (day) {
        plan.change((d) => {
          const e = d.events.find((x) => x.id === it.id);
          if (!e) return;
          const by = Math.round((dateOf(day) - dateOf(from)) / 86400000);
          e.day = addDays(it.day, by); if (e.end) e.end = addDays(it.end, by);
          if (time) { const len = it.to ? minsOf(it.to) - minsOf(it.time) : 60; e.day = day; e.time = time; e.to = hhmm(Math.min(1439, minsOf(time) + len)); e.end = ''; }
        });
      }
    },
  };
}
