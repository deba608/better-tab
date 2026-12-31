// The planner's Health page: a ring for water, sleep, supplements and reading, a card to log each, how it went, and the last 30 days.
// It keeps everything where the four widgets do (widgets/water, sleep, supps, reading), the mood in the journal. Look: pages.css.
import { esc, ymd, addDays, dateOf, clamp, clock, minsOf, hhmm, nowMins, plural, dayOf, lastDays, calm, confetti, I, ico } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { journal } from './plan-store.js';
import { face, writeDay } from './journal-kit.js';
import { MOODS, weekOf } from './planner-core.js';
import { pillOf } from '../widgets/supps/widget.js';
import { LEFT, RIGHT } from './planner-calendar.js';

import { M } from './planner-menu.js';

const G = {
  set: ico('<path d="M4 8h9M17.5 8H20M4 16h2.5M11 16h9"/><circle cx="15.2" cy="8" r="2.2"/><circle cx="8.8" cy="16" r="2.2"/>'),
  glass: ico('<path d="M6.5 4.500h11l-1.3 14a1.5 1.5 0 0 1-1.5 1.300H9.300a1.5 1.5 0 0 1-1.5-1.300z"/><path d="M7.2 11h9.6"/>'),
  bottle: ico('<path d="M10 3.500h4v3l1.6 2.300a3 3 0 0 1 .5 1.700v8.500a1.5 1.5 0 0 1-1.5 1.500H9.400a1.5 1.5 0 0 1-1.5-1.500v-8.500a3 3 0 0 1 .5-1.700L10 6.500zM8 13h8"/>'),
};
const TONE = { water: 'var(--p-sea)', sleep: 'var(--p-dusk)', supps: 'var(--p-leaf)', read: 'var(--p-sun)' };
const one = (n) => +n.toFixed(1), long = (h) => { const m = Math.round((h % 1) * 60); return `${Math.floor(h)}<i>h</i>${m ? ` ${m}<i>m</i>` : ''}`; };
const LO = 3, HI = 11;

export function createHealth(P, env) {
  let day = ymd(), seen = ymd(), back = 0, shows = 'water';
  const W = () => env.widget('water').data, S = () => env.widget('sleep').data, U = () => env.widget('supps').data, B = () => env.widget('reading').data;
  const at = (d, k = day) => d.days?.[k] || {}, ml = (k = day) => (at(W(), k).log || []).reduce((a, b) => a + b, 0);
  /** What each day is measured by: its amount and what's wanted. */
  const LINES = {
    water: { name: 'Water', of: (k) => ml(k) / (W().ml || 250), goal: () => W().goal, says: (n) => plural(one(n), 'glass', 'glasses') },
    sleep: { name: 'Sleep', of: (k) => at(S(), k).h || 0, goal: () => S().goal, says: (n) => plural(one(n), 'hour') },
    supps: { name: 'Supplements', of: (k) => U().list.filter((x) => at(U(), k).t?.[x.id]).length, goal: () => U().list.length, says: (n) => `${one(n)} of ${U().list.length}` },
    read: { name: 'Reading', of: (k) => at(B(), k).p || 0, goal: () => B().goal, says: (n) => plural(one(n), 'page') },
  };
  const lines = () => Object.keys(LINES).filter((k) => k !== 'supps' || U().list?.length), part = (l, k) => clamp(LINES[l].of(k) / (LINES[l].goal() || 1), 0, 1);
  const score = (k) => Math.round((lines().reduce((n, l) => n + part(l, k), 0) / lines().length) * 100);

  const rings = (k, big) => { const ls = lines(), w = big ? 11 : 8, step = big ? 14 : 11; return `<svg viewBox="-85 -85 170 170" aria-hidden="true">${ls.map((l, i) => { const r = 76 - i * step, f = part(l, k); return `<g style="--c:${TONE[l]}"><circle r="${r}" pathLength="100" class="t" stroke-width="${w}"/><circle r="${r}" pathLength="100" class="f${f ? '' : ' none'}" stroke-width="${w}" transform="rotate(-90)" style="stroke-dashoffset:${(100 - f * 100).toFixed(1)}"/></g>`; }).join('')}</svg>`; };
  const gear = (t, n) => `<button type="button" class="pl-ic" data-a="setup" data-v="${t}" aria-label="${n} settings" title="${n} settings">${G.set}</button>`;

  function left() {
    const t = ymd(), days = weekOf(addDays(t, back * 7), P.first()), n = score(day), m = journal.get().days[day]?.m || 0;
    return `<section class="pg-board he-left" data-k="left"><header class="pg-top"><h1>${day === t ? 'Today' : esc(dateOf(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))}</h1>
        <span class="pg-acts">${day === t && !back ? '' : '<button type="button" class="cl-today" data-a="henow">Today</button>'}<span class="pl-steps"><button type="button" class="pl-ic" data-a="heweek" data-n="-1" aria-label="Week before" ${back <= -5 ? 'disabled' : ''}>${LEFT}</button><button type="button" class="pl-ic" data-a="heweek" data-n="1" aria-label="Week after" ${back ? '' : 'disabled'}>${RIGHT}</button></span></span></header>
      <div class="he-days">${days.map((k) => `<button type="button" data-a="heday" data-day="${k}" aria-pressed="${k === day}" class="${k === t ? 'now' : ''}" ${k > t || k < addDays(t, -39) ? 'disabled' : ''} aria-label="${esc(dayName(k, t, 'long'))}, ${score(k)}%"><small>${dateOf(k).toLocaleDateString(undefined, { weekday: 'narrow' })}</small>${rings(k)}<b>${+k.slice(8)}</b></button>`).join('')}</div>
      <div class="pg-card he-sum"><div class="he-rings">${rings(day, true)}<div><strong>${n}<i>%</i></strong><small>${n >= 100 ? 'All done' : 'of the day'}</small></div></div>
        <ul>${lines().map((l) => `<li style="--c:${TONE[l]}"><i></i><span>${LINES[l].name}</span><b>${one(LINES[l].of(day))}<u>/${LINES[l].goal()}</u></b></li>`).join('')}</ul>
        <div class="he-mood"><b>${m ? MOODS[m - 1] : day === t ? 'How do you feel?' : 'How was it?'}</b><div role="radiogroup" aria-label="How do you feel?">${MOODS.map((name, i) => `<button type="button" role="radio" data-a="hemood" data-m="${i + 1}" aria-checked="${m === i + 1}" aria-label="${name}" title="${name}">${face(i + 1)}</button>`).join('')}</div></div></div></section>`;
  }

  function water() {
    const d = W(), n = one(ml() / d.ml), f = clamp(ml() / (d.goal * d.ml), 0, 1), l = (x) => `${+(x / 1000).toFixed(2)} L`, many = Math.max(d.goal, Math.ceil(n));
    return `<section class="he-card he-water" data-k="water" style="--f:${f.toFixed(3)}"><div class="he-sea" aria-hidden="true"><svg viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0 10q25-12 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v12H0z"/></svg></div>
      <header><b>Water</b>${gear('water', 'Water')}</header><div class="he-big"><strong>${n}<i> of ${d.goal}</i></strong><small>${f >= 1 ? 'Goal reached' : `${l(ml())} of ${l(d.goal * d.ml)}`}</small></div>
      <div class="he-cups" role="group" aria-label="Glasses">${many <= 16 ? Array.from({ length: many }, (_, i) => `<button type="button" data-a="heglass" data-n="${i + 1}" class="${n >= i + 1 ? 'on' : n > i ? 'half' : ''}" aria-label="${plural(i + 1, 'glass', 'glasses')}" title="${plural(i + 1, 'glass', 'glasses')}"></button>`).join('') : ''}</div>
      <footer><button type="button" class="he-b" data-a="hepour" data-n="${d.ml}">${G.glass}Glass</button><button type="button" class="he-b" data-a="hepour" data-n="${d.bottle || 500}">${G.bottle}Bottle</button><button type="button" class="he-b ic" data-a="heundo" aria-label="Undo the last one" title="Undo the last one" ${ml() ? '' : 'disabled'}>${I.undo}</button></footer></section>`;
  }

  const slept = (h, g) => (h < g - 2 ? 'Rough night' : h < g - 0.5 ? 'A bit short' : h <= g + 1.5 ? 'Slept well' : 'Slept in');
  const bed = (h) => `${clock(hhmm((minsOf(S().wake) - h * 60 + 1440) % 1440))} to ${clock(S().wake)}`;
  function sleep() {
    const d = S(), h = at(d).h, x = h ?? d.goal, p = ((x - LO) / (HI - LO)).toFixed(3), nights = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
    return `<section class="he-card he-sleep${h == null ? ' ask' : ''}" data-k="sleep"><svg class="he-stars" viewBox="0 0 300 200" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${[[24, 60, 1.2], [96, 22, .9], [150, 52, 1.3], [190, 18, 1], [222, 74, .8], [282, 96, 1.2], [128, 96, .7], [60, 128, .9], [250, 142, 1]].map(([a, b, r], i) => `<circle cx="${a}" cy="${b}" r="${r}" style="--i:${i}"/>`).join('')}</svg>
      <header><b>Sleep</b>${gear('sleep', 'Sleep')}</header><div class="he-two"><div class="he-big"><strong data-o="h">${h == null ? 'Last night?' : long(h)}</strong><small data-o="say">${h == null ? 'Slide to say how long' : slept(h, d.goal)}</small></div>
        <div class="he-nights" aria-hidden="true">${nights.map((k) => `<i class="${k === day ? 'at' : ''}${(at(d, k).h || 0) >= d.goal ? ' met' : ''}" style="--f:${clamp((at(d, k).h || 0) / HI, 0, 1).toFixed(2)}" title="${esc(dayName(k, ymd(), 'long'))}: ${at(d, k).h ? plural(at(d, k).h, 'hour') : 'nothing'}"></i>`).join('')}</div></div>
      <div class="he-slide" data-k="r${day}${h == null ? 'n' : ''}" style="--p:${p}"><input type="range" min="${LO}" max="${HI}" step="0.25" value="${x}" data-hours aria-label="Hours slept"><p><span data-o="bed">${bed(x)}</span><span>Goal ${one(d.goal)}h</span></p></div></section>`;
  }

  function supps() {
    const d = U(), list = [...(d.list || [])].sort((a, b) => a.time.localeCompare(b.time)), t = at(d).t || {}, n = list.filter((s) => t[s.id]).length;
    return `<section class="he-card he-supps" data-k="supps"><header><b>Supplements</b>${list.length ? `<span>${n === list.length ? 'All taken' : `${n} of ${list.length}`}</span>` : ''}${gear('supps', 'Supplements')}</header>
      ${list.length ? `<div class="he-pills">${list.map((s) => `<button type="button" role="checkbox" data-k="${esc(s.id)}" data-a="hetake" data-id="${esc(s.id)}" aria-checked="${!!t[s.id]}" class="${t[s.id] ? 'on' : ''}">${pillOf(s.shape, s.color, !!t[s.id])}<span><b>${esc(s.name)}</b><small>${clock(t[s.id] || s.time)}${Number.isFinite(s.left) && d.stock !== false ? `, ${s.left} left` : ''}</small></span><i>${I.check}</i></button>`).join('')}</div>`
        : `<div class="he-none"><span>${pillOf('capsule', '#6f63e8')}${pillOf('softgel', '#f2a93b')}${pillOf('gummy', '#ef6a7a')}</span><p>Vitamins or anything you take each day.</p><button type="button" class="he-b" data-a="setup" data-v="supps">${I.plus}Add one</button></div>`}</section>`;
  }

  function reading() {
    const d = B(), p = at(d).p || 0, left = d.pages ? d.pages - d.at : Infinity, pace = lastDays(7).reduce((n, k) => n + (at(d, k).p || 0), 0) / 7;
    const end = left <= 0 ? 'Finished' : pace >= 1 && d.pages ? `Done by ${dateOf(addDays(ymd(), Math.ceil(left / pace))).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : '';
    return `<section class="he-card he-read" data-k="read"><header><b>Reading</b>${gear('reading', 'Reading')}</header>
      ${d.book ? `<div class="he-two"><div class="he-book" style="--b:${esc(d.color)}" title="${esc(d.book)}"><b>${esc(d.book)}</b></div><div class="he-big"><strong>${p}<i> of ${d.goal}</i></strong><small>pages${day === ymd() ? ' today' : ''}</small>
          <form data-f="hepage"><label>Page <input name="t" inputmode="numeric" maxlength="4" autocomplete="off" value="${d.at}" data-commit aria-label="Page you're on"></label>${d.pages ? ` of ${d.pages}` : ''}</form></div></div>
        ${d.pages ? `<div class="pg-fill" style="--f:${clamp(d.at / d.pages, 0, 1).toFixed(3)}"></div>` : ''}
        <footer><button type="button" class="he-b ic" data-a="heread" data-n="-1" aria-label="One page less" title="One page less" ${p ? '' : 'disabled'}>${I.minus}</button><button type="button" class="he-b ic" data-a="heread" data-n="1" aria-label="One more page" title="One more page">${I.plus}</button><button type="button" class="he-b" data-a="heread" data-n="10">10 pages</button><small>${end}</small></footer>`
      : `<div class="he-none"><div class="he-book" style="--b:#2d6a9f"><b>Your book</b></div><p>What are you reading?</p><button type="button" class="he-b" data-a="setup" data-v="reading">${I.plus}Add a book</button></div>`}</section>`;
  }

  /** One thing worth knowing from the 30 days, once there's enough to say it. */
  function notes(l, days) {
    const L = LINES[l], got = days.filter((k) => L.of(k) > 0), mean = (ks, of) => ks.reduce((n, k) => n + of(k), 0) / ks.length, met = got.filter((k) => L.of(k) >= L.goal()).length;
    if (!got.length) return 'Nothing yet. It fills in as you log your days.';
    const out = [met ? `Goal reached on ${plural(met, 'day')}.` : 'The goal wasn’t reached yet.'], mood = (k) => journal.get().days[k]?.m || 0, felt = got.filter(mood), good = felt.filter((k) => L.of(k) >= L.goal()), bad = felt.filter((k) => L.of(k) < L.goal());
    if (good.length > 3 && bad.length > 3 && mean(good, mood) - mean(bad, mood) >= 0.5) out.push('You feel better on those days.');
    else if (got.length > 13) {
      const by = Array.from({ length: 7 }, (_, i) => got.filter((k) => dateOf(k).getDay() === i)).filter((x) => x.length > 1).sort((a, b) => mean(b, L.of) - mean(a, L.of));
      if (by.length > 3) out.push(`${dateOf(by[0][0]).toLocaleDateString(undefined, { weekday: 'long' })} is your best day.`);
    }
    return out.join(' ');
  }
  function trend() {
    const ls = lines(), l = ls.includes(shows) ? shows : 'water', L = LINES[l], days = lastDays(30), v = days.map(L.of), g = L.goal(), top = Math.max(g * 1.15, ...v) || 1, got = v.filter(Boolean);
    return `<section class="pg-card he-trend" data-k="trend" style="--c:${TONE[l]}"><div class="pg-h"><b>30 days</b><strong>${got.length ? `${L.says(got.reduce((a, b) => a + b, 0) / got.length)}${l === 'supps' ? '' : ' a day'}` : ''}</strong><div class="pg-seg" style="--n:${ls.length};--i:${ls.indexOf(l)}" role="radiogroup" aria-label="Show">${ls.map((k) => `<button type="button" role="radio" data-a="heshow" data-v="${k}" aria-checked="${k === l}">${LINES[k].name}</button>`).join('')}</div></div>
      <div class="he-bars" style="--g:${(g / top).toFixed(3)}">${days.map((k, i) => `<button type="button" data-a="heday" data-day="${k}" class="${v[i] >= g ? 'met' : ''}" aria-pressed="${k === day}" title="${esc(dayName(k, ymd(), 'long'))}: ${esc(L.says(v[i]))}" aria-label="${esc(dayName(k, ymd(), 'long'))}: ${esc(L.says(v[i]))}"><i style="--f:${(v[i] / top).toFixed(3)}"></i><small>${(29 - i) % 5 === 0 ? +k.slice(8) : ''}</small></button>`).join('')}</div>
      <p class="pg-dim">${notes(l, days)}</p></section>`;
  }

  /* ---------------- changing things ---------------- */
  const saved = () => env.save();
  /** Runs fn, saves, and cheers when that filled a ring. */
  function log(l, fn) { const was = part(l, day); fn(); saved(); P.draw(); const el = P.main().querySelector(`[data-k="${l}"] .he-big, [data-k="${l}"] header`); if (was < 1 && part(l, day) >= 1 && el) confetti(el, [TONE[l], '#ffffff', 'var(--p-yellow)', 'var(--p-lilac)']); return false; }
  function drink(to) { const x = dayOf(W(), day), log = x.log ||= []; let n = log.reduce((a, b) => a + b, 0); while (log.length && n > to) n -= log.pop(); if (to > n) log.push(to - n); }
  function read(n) { const d = B(), x = dayOf(d, day), was = x.p || 0; x.p = Math.max(0, was + n); d.at = clamp(d.at + (x.p - was), 0, d.pages || 9999); }
  const hours = (el) => clamp(+el.value, LO, HI);
  /** Takes back what a day has for water, sleep, reading or supplements. */
  function clear(l) {
    const d = { water: W, sleep: S, read: B, supps: U }[l](), k = day, x = dayOf(d, k), was = structuredClone(x), page = d.at;
    if (l === 'water') x.log = []; if (l === 'sleep') delete x.h; if (l === 'supps') x.t = {}; if (l === 'read') read(-(x.p || 0));
    saved(); P.draw(); P.toast('Cleared', () => { d.days[k] = was; if (l === 'read') d.at = page; saved(); P.draw(); });
  }
  return {
    menuAt(t) {
      const l = t.closest('.he-card')?.dataset.k, set = { water: 'water', sleep: 'sleep', supps: 'supps', read: 'reading' }[l];
      return set && { items: [LINES[l].of(day) > 0 && { icon: M.undo, label: day === ymd() ? 'Clear today' : 'Clear this day', run: () => clear(l) }, { icon: M.set, label: 'Settings', run: () => P.main().querySelector(`.he-card [data-a="setup"][data-v="${set}"]`).click() }] };
    },
    view() {
      if (seen !== ymd()) { if (day === seen) day = ymd(); seen = ymd(); }
      return `<div class="pg he">${left()}<div class="he-side" data-k="side">${water()}${sleep()}${supps()}${reading()}${trend()}</div></div>`;
    },
    bind(main) {
      main.addEventListener('input', (e) => { // sliding: only what it changes, saved on letting go
        if (!('hours' in e.target.dataset)) return;
        const h = hours(e.target), c = e.target.closest('.he-sleep'), put = (o, t) => { c.querySelector(`[data-o="${o}"]`).innerHTML = t; };
        c.classList.remove('ask'); e.target.parentElement.style.setProperty('--p', (h - LO) / (HI - LO)); put('h', long(h)); put('say', slept(h, S().goal)); put('bed', esc(bed(h)));
      });
      main.addEventListener('change', (e) => { if ('hours' in e.target.dataset) { const h = hours(e.target); log('sleep', () => { dayOf(S(), day).h = h; }); main.querySelector('[data-hours]')?.focus({ preventScroll: true }); } });
    },
    on: {
      heday: (b) => { day = b.dataset.day; }, henow: () => { day = ymd(); back = 0; }, heweek: (b) => { back = Math.min(0, back + +b.dataset.n); }, heshow: (b) => { shows = b.dataset.v; },
      hepour: (b) => log('water', () => { (dayOf(W(), day).log ||= []).push(+b.dataset.n); }),
      heundo: () => log('water', () => { dayOf(W(), day).log?.pop(); }),
      heglass: (b) => log('water', () => { const n = +b.dataset.n; drink((b.classList.contains('on') && Math.floor(ml() / W().ml) === n ? n - 1 : n) * W().ml); }), // the last full one again: empties it
      hetake: (b) => log('supps', () => {
        const d = U(), t = dayOf(d, day).t ||= {}, s = d.list.find((x) => x.id === b.dataset.id), count = Number.isFinite(s.left);
        if (t[s.id]) { delete t[s.id]; if (count) s.left++; return; }
        t[s.id] = day === ymd() ? hhmm(nowMins()) : s.time; if (count) s.left = Math.max(0, s.left - 1);
        if (!calm()) b.querySelector('.su-pill')?.animate([{ transform: 'none' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      }),
      heread: (b) => log('read', () => read(+b.dataset.n)),
      hepage: (t, f) => { const n = parseInt(t, 10); f.elements.t.blur(); if (!Number.isFinite(n)) return; const d = B(); return log('read', () => { const to = clamp(n, 0, d.pages || 9999), x = dayOf(d, day); x.p = Math.max(0, (x.p || 0) + to - d.at); d.at = to; }); },
      hemood: (b) => { const m = +b.dataset.m; writeDay(day, { m: journal.get().days[day]?.m === m ? 0 : m }); return false; },
    },
  };
}
