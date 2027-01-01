// The planner's one popup: add or change an event or a task, or read what a connected calendar says about one.
import { esc, clock, ymd, dateOf, uid, addDays, minsOf, hhmm, calm, I, ico } from './widget-kit.js';
import { REPEATS, newTask, addTask, patchTask, removeTasks, restoreTasks, taskOf, listOf, dayName } from './todo-core.js';
import { changeTodos, todos } from './todo-store.js';
import { plan } from './plan-store.js';
import { catOf, tintOf, splitEmoji, emojisFor, colorsIn } from './planner-core.js';
import { openMenu, openCalendar, openTimes, closePop, CHEVRON } from './todo-pop.js';
import { callIn } from './calendar-feed.js';

let box = null, from = null, whenClosed = null;
export const BIN = ico('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>');
export function closeItem() {
  if (!box) return;
  closePop();
  const el = box; box = null;
  el.classList.remove('in');
  setTimeout(() => el.remove(), 180);
  if (from?.isConnected) from.focus({ preventScroll: true });
  const fn = whenClosed; whenClosed = null; fn?.();
}
const CLOCK = ico('<circle cx="12" cy="12" r="8"/><path d="M12 7.8V12l2.8 1.8"/>'), DATE = ico('<rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>'), AGAIN = ico('<path d="M5 11a7 7 0 0 1 12-4l2 2M19 5v4h-4M19 13a7 7 0 0 1-12 4l-2-2M5 19v-4h4"/>'), LINK = ico('<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>'), COPY = ico('<rect x="8.5" y="8.5" width="11" height="11" rx="3"/><path d="M15.5 5.5a2 2 0 0 0-2-1h-6a3 3 0 0 0-3 3v6a2 2 0 0 0 1 2"/>'), TO = ico('<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>'), SMILE = ico('<circle cx="12" cy="12" r="8.2"/><path d="M8.5 14a4.2 4.2 0 0 0 7 0M9.2 9.7v.1M14.800 9.7v.1"/>');
/** A line of a popup that opens a drop-down. icon: drawn, or a colour for a dot. */
const pick = (k, label, text, icon, off = false) => `<button type="button" class="td-pick it-f${off ? ' unset' : ''}" data-p="${k}" aria-haspopup="true" aria-label="${label}: ${esc(text)}" title="${label}"><i ${icon[0] === '#' ? `class="it-dot" style="--c:${icon}"` : ''}>${icon[0] === '#' ? '' : icon}</i><span>${esc(text)}</span>${CHEVRON}</button>`;
export const EMOJIS = '😀😍🥳😎🤔😴🥹🔥✨⭐❤️💜🎉🎂🎁🎈👋🙌🙏💪🧠👀💼💻📞📋📌⏰✅🎯🚀💡📚🎓✏️🎨🎵🎸🎮🎬📸🏃🧘🏋️🚴🏊⚽🏏🎾🏆☕🍵🍽️🍕🍜🥗🍿🥂✈️🚗🚆🏝️⛰️🗺️🏡🛒💸🏦🩺🦷💊💇🧹🐶🐱🌸🌿🌙☀️🌈';
/** A new event lands: its card pops in and its emoji flies up. */
export function cheer(key, emoji) {
  if (calm()) return;
  setTimeout(() => {
    const el = [...document.querySelectorAll('.pl [data-item]')].find((x) => x.dataset.item === key && x.offsetWidth);
    if (!el) return;
    el.animate([{ scale: .82, opacity: 0 }, { scale: 1.05, opacity: 1, offset: .55 }, { scale: 1 }], { duration: 460, easing: 'cubic-bezier(.3, .7, .3, 1)' });
    if (!emoji) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 7; i++) {
      const e = document.createElement('span'), x = (i - 3) * 17 + Math.random() * 12 - 6, up = 70 + Math.random() * 60;
      e.className = 'it-fly'; e.textContent = emoji; e.setAttribute('aria-hidden', 'true');
      e.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + Math.min(24, r.height / 2)}px`;
      document.body.append(e);
      e.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: `translate(calc(-50% + ${x * .6}px), ${-up * .6}px) scale(1.1) rotate(${x / 2}deg)`, opacity: 1, offset: .4 }, { transform: `translate(calc(-50% + ${x * 1.5}px), ${-up}px) scale(.8) rotate(${x}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 350, delay: i * 35, easing: 'cubic-bezier(.2, .7, .4, 1)', fill: 'backwards' }).finished.finally(() => e.remove());
    }
  }, 60);
}
const longDay = (d) => (d ? dateOf(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: d.slice(0, 4) === ymd().slice(0, 4) ? undefined : 'numeric' }) : 'No date');

/** cls: an extra class. closed(): called when it's gone, however that came about. near: open beside this rectangle, not in the middle. */
export function openBox(label, fill, { cls = '', closed = null, near = null } = {}) {
  closeItem();
  whenClosed = closed;
  from = document.activeElement;
  box = document.createElement('div');
  box.className = `pl-scrim ${cls}`;
  box.innerHTML = `<form class="pl-pop" role="dialog" aria-modal="true" aria-label="${label}"></form>`;
  const el = box;
  // On the way down, so letting go outside after selecting text doesn't close it.
  el.addEventListener('pointerdown', (e) => { if (e.target === el) closeItem(); });
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeItem(); return; }
    if (e.key !== 'Tab') return;
    const all = [...el.querySelectorAll('button:not(:disabled), input, textarea, a[href]')], i = all.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  });
  document.body.append(el);
  fill(el.firstChild);
  if (near && innerWidth > 700) {
    const pop = el.firstChild;
    el.classList.add('near');
    const place = () => {
      const w = pop.offsetWidth, h = pop.offsetHeight, right = near.right + 10 + w <= innerWidth - 12, left = near.left - 10 - w >= 12;
      const x = right ? near.right + 10 : left ? near.left - 10 - w : Math.max(12, Math.min(innerWidth - w - 12, near.right - w)), y = right || left ? near.top - 8 : near.bottom + h + 8 < innerHeight ? near.bottom + 8 : near.top - h - 8;
      Object.assign(pop.style, { left: `${x}px`, top: `${Math.max(12, Math.min(innerHeight - h - 12, y))}px` });
    };
    place(); new ResizeObserver(place).observe(pop);
  }
  requestAnimationFrame(() => el.classList.add('in'));
}
/** The categories, to pick one from. */
const pickCat = (b, on, then) => openMenu(b, 'Category', plan.get().cats.map((c) => ({ value: c.id, label: c.name, color: c.c })), on, then);
const catNow = (it) => catOf(plan.get(), it);
export const segs = (s) => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);

/**
 * it: { kind: 'event' | 'task', id?, day, time?, to?, title? }. Without an id it's a new one.
 * on: the day a repeating event was opened from. toast(text, undo) says what happened.
 */
export function openItem(it, { on = it.day, toast = () => {}, near = null, closed = null } = {}) {
  const saved = it.id && (it.kind === 'task' ? taskOf(todos(), it.id) : plan.get().events.find((e) => e.id === it.id));
  if (it.id && !saved) return;
  const d = { kind: it.kind, title: it.title || '', day: it.day || '', end: '', time: it.time || '', to: it.to || '', repeat: '', place: '', note: '', cat: '', c: '', ...saved, ...(saved && it.kind === 'task' ? { title: saved.text, day: saved.due } : {}) };
  [d.emoji, d.title] = splitEmoji(d.title);
  let all = false, offered = '';
  openBox(saved ? 'Change' : 'Add', (form) => {
    const keep = () => { for (const i of form.querySelectorAll('[name]')) d[i.name] = i.value; };
    const quick = () => emojisFor(d.title, d.kind === 'event' ? catNow(d).id : '');
    const emo = (e) => `<button type="button" data-e="${e}" aria-pressed="${d.emoji === e}" aria-label="${e}">${e}</button>`;
    const link = () => /^https?:\/\/\S+$/i.test(d.place.trim());
    function draw() {
      const ev = d.kind === 'event', kind = ev ? 'event' : 'task', now = ev && catNow(d);
      offered = quick().join('');
      form.innerHTML = `<div class="it-top">${saved ? `<h3>Change ${kind}</h3>` : `<div class="pl-seg" role="radiogroup" aria-label="Kind">${[['event', 'Event'], ['task', 'Task']].map(([k, n]) => `<button type="button" role="radio" data-k="${k}" aria-checked="${d.kind === k}">${n}</button>`).join('')}</div>`}<button type="button" class="pl-btn ic" data-x="no" aria-label="Close" title="Close">${I.x}</button></div>
        ${ev ? `<div class="it-colors" role="radiogroup" aria-label="Colour">${colorsIn(document.body.dataset.tint).map(([c, n]) => `<button type="button" role="radio" data-c="${c}" style="--c:${c}" aria-checked="${tintOf(plan.get(), d) === c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>` : ''}
        <div class="it-name"><button type="button" class="it-emo" data-x="emoji" aria-expanded="${all}" aria-label="Emoji" title="Emoji">${d.emoji || SMILE}</button><input class="pl-in pl-name" name="title" maxlength="190" autocomplete="off" placeholder="${ev ? 'New event' : 'New task'}" aria-label="Name" value="${esc(d.title)}"></div>
        <div class="it-quick" role="group" aria-label="Quick emojis">${quick().map(emo).join('')}</div>
        <div class="it-all" ${all ? '' : 'hidden'}>${all ? segs(EMOJIS).map(emo).join('') : ''}</div>
        ${ev ? `<div class="it-times">${pick('time', 'Starts', d.time ? clock(d.time) : 'All day', CLOCK)}${d.time ? `<i class="it-to">${TO}</i>${pick('to', 'Ends', d.to ? clock(d.to) : 'No end', CLOCK)}` : ''}</div>` : ''}
        ${pick('day', 'Date', longDay(d.day), DATE)}
        ${!ev && d.day ? pick('time', 'Time', d.time ? clock(d.time) : 'No time', CLOCK) : ''}
        ${ev && !d.time && !d.repeat ? pick('end', 'Last day', d.end ? `Until ${longDay(d.end)}` : 'One day', TO) : ''}
        ${ev ? pick('cat', 'Category', now.name, now.c) : ''}
        ${d.day ? pick('repeat', 'Repeats', d.repeat ? REPEATS.find(([r]) => r === d.repeat)[1] : 'Doesn’t repeat', AGAIN) : ''}
        ${ev ? `<label class="it-link"><i>${LINK}</i><input class="pl-in" name="place" maxlength="200" autocomplete="off" placeholder="Place or link" aria-label="Place or link" value="${esc(d.place)}"><button type="button" class="pl-btn" data-x="copy" ${link() ? '' : 'hidden'}>Copy</button></label>` : ''}
        <textarea class="pl-in" name="note" rows="2" maxlength="2000" placeholder="Notes" aria-label="Notes">${esc(d.note)}</textarea>
        <div class="pl-pop-foot">${saved ? `<button type="button" class="pl-btn ic" data-x="del" aria-label="Delete" title="${ev && saved.repeat ? 'Delete every day' : 'Delete'}">${BIN}</button>` : ''}${saved && ev ? `<button type="button" class="pl-btn ic" data-x="twin" aria-label="Copy to next day" title="Copy to next day">${COPY}</button>` : ''}${saved && ev && saved.repeat ? '<button type="button" class="pl-btn" data-x="one">Delete this day</button>' : ''}<span></span>${saved && ev && saved.repeat ? '' : '<button type="button" class="pl-btn" data-x="no">Cancel</button>'}<button class="pl-btn main">${saved ? 'Save' : 'Add'}</button></div>`;
    }
    const set = (k, v) => {
      keep();
      if (k === 'time' && v && d.to && d.time) { const len = minsOf(d.to) - minsOf(d.time); d.to = minsOf(v) + len < 1440 ? hhmm(minsOf(v) + len) : ''; }
      if (k === 'time' && v && !d.time && d.kind === 'event') d.to = hhmm(Math.min(1439, minsOf(v) + 60)); // an hour, until you say otherwise
      d[k] = v;
      if (k === 'day' && d.end && d.end <= v) d.end = '';
      if (k === 'time' && v) d.end = '';
      draw();
      form.querySelector(`[data-p="${k}"]`)?.focus({ preventScroll: true });
    };
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.k) { keep(); d.kind = b.dataset.k; if (d.kind === 'event' && !d.day) d.day = ymd(); draw(); form.querySelector('.pl-name').focus(); }
      if (b?.dataset.c) { d.c = b.dataset.c === catNow(d).c ? '' : b.dataset.c; paint(); }
      if (b?.dataset.e) {
        d.emoji = d.emoji === b.dataset.e ? '' : b.dataset.e;
        paint();
        if (!calm()) form.querySelector('.it-emo').animate([{ scale: .5, rotate: '-18deg' }, { scale: 1.25, rotate: '8deg', offset: .55 }, { scale: 1, rotate: '0deg' }], { duration: 420, easing: 'cubic-bezier(.3, .7, .3, 1)' });
      }
      if (b?.dataset.x === 'emoji') { keep(); all = !all; draw(); form.querySelector('.it-emo').focus({ preventScroll: true }); }
      if (b?.dataset.x === 'copy') { keep(); navigator.clipboard?.writeText(d.place.trim()).then(() => { b.textContent = 'Copied'; }, () => {}); }
      const p = b?.dataset.p;
      if (p === 'day') openCalendar(b, d.day, (v) => set('day', v), { clear: d.kind === 'task' });
      if (p === 'end') openCalendar(b, d.end, (v) => set('end', v > d.day ? v : ''), { clear: !!d.end });
      if (p === 'time' || p === 'to') openTimes(b, d[p], (v) => set(p, v));
      if (p === 'cat') pickCat(b, catNow(d).id, (v) => { d.c = ''; set('cat', v); });
      if (p === 'repeat') openMenu(b, 'Repeats', REPEATS.map(([value, label]) => ({ value, label })), d.repeat, (v) => set('repeat', v));
      if (b?.dataset.x === 'no') closeItem();
      if (b?.dataset.x === 'del') { closeItem(); removeItem({ kind: d.kind, id: saved.id }, toast); }
      if (b?.dataset.x === 'twin') {
        const to = addDays(on, 1), copy = { ...structuredClone(saved), id: uid(), day: to, end: '', repeat: '', skip: [] };
        closeItem(); putEvent(copy); cheer(`e${copy.id}`);
        toast(`Copied to ${dayName(to)}`, () => plan.change((x) => { x.events = x.events.filter((y) => y.id !== copy.id); }));
      }
      if (b?.dataset.x === 'one') {
        closeItem();
        plan.change((all) => { const x = all.events.find((y) => y.id === saved.id); if (x && !x.skip.includes(on)) x.skip.push(on); });
        toast('Deleted for that day', () => plan.change((all) => { const x = all.events.find((y) => y.id === saved.id); if (x) x.skip = x.skip.filter((y) => y !== on); }));
      }
    });
    // The category, its colour and the emojis offered follow the name.
    const paint = () => {
      const l = quick();
      if (l.join('') !== offered) { offered = l.join(''); form.querySelector('.it-quick').innerHTML = l.map(emo).join(''); }
      for (const x of form.querySelectorAll('[data-e]')) x.setAttribute('aria-pressed', String(x.dataset.e === d.emoji));
      form.querySelector('.it-emo').innerHTML = d.emoji || SMILE;
      const f = form.querySelector('[data-p="cat"]');
      if (!f) return;
      const c = catNow(d); f.querySelector('span').textContent = c.name; f.querySelector('i').style.setProperty('--c', c.c);
      for (const x of form.querySelectorAll('[data-c]')) x.setAttribute('aria-checked', String(x.dataset.c === tintOf(plan.get(), d)));
    };
    form.addEventListener('input', (e) => {
      if (e.target.name === 'title') {
        const [first, rest] = splitEmoji(e.target.value);
        if (first && rest) { d.emoji = first; e.target.value = rest; } // typed at the front
        d.title = e.target.value; paint();
      }
      if (e.target.name === 'place') { d.place = e.target.value; const c = form.querySelector('[data-x="copy"]'); c.hidden = !link(); c.textContent = 'Copy'; }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      keep();
      const title = [d.emoji, d.title.trim()].filter(Boolean).join(' '), id = saved?.id || uid();
      if (!d.title.trim()) return form.querySelector('.pl-name').focus();
      if (d.kind === 'task') {
        const t = { text: title, due: d.day, time: d.day ? d.time : '', repeat: d.day ? d.repeat : '', note: d.note };
        if (saved) { for (const k of Object.keys(t)) if (t[k] === saved[k]) delete t[k]; if (Object.keys(t).length) changeTodos((all) => patchTask(all, saved.id, t)); } else { const n = newTask({ ...t, id }); changeTodos((all) => addTask(all, n)); }
      } else putEvent({ id, title, day: d.day, end: d.time || d.repeat ? '' : d.end, time: d.time, to: d.time && d.to > d.time ? d.to : '', repeat: d.repeat, skip: saved?.skip || [], place: d.place.trim(), note: d.note, cat: d.cat, c: d.c });
      closeItem();
      if (!saved) cheer(`${d.kind === 'task' ? 't' : 'e'}${id}`, d.emoji);
      if (!saved) toast(d.day ? `Added to ${dayName(d.day)}` : 'Added to Later');
    });
    draw();
    const name = form.querySelector('.pl-name');
    name.focus(); if (!saved) name.select();
  }, { near, closed });
}
/** Save an event, new or changed. */
export const putEvent = (e) => plan.change((all) => { const i = all.events.findIndex((x) => x.id === e.id); if (i < 0) all.events.push(structuredClone(e)); else all.events[i] = structuredClone(e); });
export function removeItem({ kind, id }, toast) {
  if (kind === 'task') {
    const index = todos().tasks.findIndex((t) => t.id === id), task = structuredClone(todos().tasks[index]);
    changeTodos((all) => removeTasks(all, [id]));
    toast('Task deleted', () => changeTodos((all) => restoreTasks(all, [{ task, index }])));
  } else {
    const e = structuredClone(plan.get().events.find((x) => x.id === id));
    plan.change((all) => { all.events = all.events.filter((x) => x.id !== id); });
    toast('Event deleted', () => putEvent(e));
  }
}

/** An event from the connected calendar. It's changed there, so this only shows it. */
export function openLinked(ev, { near = null, cat = '', setCat = null } = {}) {
  const call = callIn(`${ev.loc} ${ev.url}`), url = ev.url || (/^https:\/\/\S+$/i.test(ev.loc.trim()) ? ev.loc.trim() : '');
  const t = (x) => clock(hhmm(x.getHours() * 60 + x.getMinutes()));
  openBox('Event', (form) => {
    form.innerHTML = `<h3>${esc(ev.title)}</h3><p>${esc(longDay(ymd(ev.start)))}${ev.allDay ? '' : `, ${esc(t(ev.start))}${ev.end ? ` to ${esc(t(ev.end))}` : ''}`}</p>
      ${ev.loc && !url ? `<p>${esc(ev.loc)}</p>` : ''}${ev.who ? `<p>${esc(ev.who)}</p>` : ''}${setCat ? pick('cat', 'Category', plan.get().cats.find((c) => c.id === cat)?.name || '', plan.get().cats.find((c) => c.id === cat)?.c || '#dcdce8') : ''}<p class="pl-dim">From your connected calendar</p>
      <div class="pl-pop-foot"><span></span><a class="pl-btn" href="https://calendar.google.com/calendar/u/0/r/day/${ymd(ev.start).replaceAll('-', '/')}" target="_blank" rel="noreferrer">Open calendar</a>${call || url ? `<a class="pl-btn" href="${esc(call?.url || url)}" target="_blank" rel="noreferrer">${call ? 'Join' : 'Open link'}</a>` : ''}<button class="pl-btn main">Done</button></div>`;
    form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-p]');
      if (b) pickCat(b, cat, (v) => { const c = plan.get().cats.find((x) => x.id === v); cat = v; b.querySelector('span').textContent = c.name; b.querySelector('i').style.setProperty('--c', c.c); setCat(v); });
    });
    form.querySelector('.main').focus();
  }, { near });
}
/** The colour of a task's list, for its tick. */
export const listColor = (t) => listOf(todos(), t.list)?.color || '';
