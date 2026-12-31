// The planner's Habits page: today's as cards you press, and a week, a month or a year of them.
// The same habits as in the Habits widget (js/plan-store.js, `plan`). Look: pages.css.
import { esc, ymd, addDays, dateOf, uid, plural, calm, confetti, I, ico } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { plan } from './plan-store.js';
import { M } from './planner-menu.js';
import { colorsIn, isDue, streak, bestRun, habitLook, weekOf, splitEmoji, emojisFor } from './planner-core.js';
import { openBox, closeItem, BIN, EMOJIS, segs } from './planner-item.js';
import { LEFT, RIGHT } from './planner-calendar.js';

const VIEWS = [['week', 'Week'], ['month', 'Month'], ['year', 'Year']], WHEN = [['m', 'Morning'], ['a', 'Afternoon'], ['e', 'Evening'], ['', 'Any time']];
const IDEAS = ['Drink water', 'Read 10 pages', 'Walk outside', 'Stretch', 'Meditate', 'No phone in bed', 'Sleep by 11', 'Write in journal', 'Tidy for 10 minutes'];
export const FLAME = ico('<path d="M12 3.5c.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.3 2.2-4.3.2 1.5.8 2.3 1.6 2.6C10.5 9 10.8 6 12 3.5z"/>');
const ALL = [0, 1, 2, 3, 4, 5, 6];
const edit = (id, fn) => plan.change((d) => { const h = d.habits.find((x) => x.id === id); if (h) fn(h, d); });
const short = (d, o = { day: 'numeric', month: 'short' }) => dateOf(d).toLocaleDateString(undefined, o);
const often = (h) => (h.days.length === 7 ? 'Every day' : h.days.length === 5 && !h.days.includes(0) && !h.days.includes(6) ? 'Weekdays' : `${h.days.length} days a week`);

export function createHabits(P) {
  let view = 'week', back = 0, day = ymd(), seen = ymd(), fresh = '';
  const list = () => plan.get().habits, look = (h) => habitLook(h, list().indexOf(h));
  /** From its first tick: a new habit doesn't count against the days before it. */
  const since = (h) => Object.keys(h.done).sort()[0] || ymd();
  const due = (d) => list().filter((h) => isDue(h, d) && d >= since(h)), part = (d) => { const l = due(d); return l.length ? l.filter((h) => h.done[d]).length / l.length : null; };
  const rate = (days, l = list()) => { let n = 0, k = 0; for (const h of l) { const from = since(h); for (const d of days) if (d <= ymd() && d >= from && isDue(h, d)) { n++; if (h.done[d]) k++; } } return n ? Math.round((k / n) * 100) : 0; };

  /* ---------------- one day's, as cards ---------------- */
  function card(h) {
    const { e, name, c } = look(h), ok = !!h.done[day], n = streak(h, day === ymd() ? ymd() : day), week = weekOf(day, P.first());
    return `<div class="ha-card${ok ? ' done' : ''}${fresh === h.id ? ' new' : ''}" data-k="${h.id}" style="--c:${c}"><button type="button" class="ha-hit" role="checkbox" aria-checked="${ok}" aria-label="${esc(name)}" data-a="htick" data-id="${h.id}" data-day="${day}" ${day > ymd() ? 'disabled' : ''}>
        <i class="ha-e">${esc(e)}</i><span><b>${esc(name)}</b><small>${n > 1 ? `${n} days in a row` : ok ? 'Done' : esc(often(h))}</small></span><em class="ha-ring">${I.check}</em></button>
      <div class="ha-dots" aria-hidden="true">${week.map((d) => `<i class="${h.done[d] ? 'on' : ''}${isDue(h, d) ? '' : ' no'}${d === day ? ' at' : ''}"></i>`).join('')}</div></div>`;
  }
  function today() {
    const all = list(), l = all.filter((h) => isDue(h, day) || h.done[day]), done = l.filter((h) => h.done[day]).length, parts = WHEN.map(([k, n]) => [k, n, l.filter((h) => (h.w || '') === k)]).filter(([, , x]) => x.length);
    const left = IDEAS.filter((t) => !all.some((h) => h.name.toLowerCase().includes(t.toLowerCase())));
    return `<section class="pg-board ha-day" data-k="day"><header class="pg-top"><h1 class="ha-when">${day === ymd() ? 'Today' : esc(short(day, { weekday: 'short', day: 'numeric' }))}${l.length ? ` <span>${done}/${l.length}</span>` : ''}</h1>
        <span class="pg-acts">${day === ymd() ? '' : '<button type="button" class="cl-today" data-a="hnow">Today</button>'}<span class="pl-steps"><button type="button" class="pl-ic" data-a="hday" data-n="-1" aria-label="Day before">${LEFT}</button><button type="button" class="pl-ic" data-a="hday" data-n="1" aria-label="Day after" ${day >= ymd() ? 'disabled' : ''}>${RIGHT}</button></span></span></header>
      <div class="pg-scroll ha-cards">${parts.map(([k, n, x]) => `<div class="ha-part" data-k="p${k}">${parts.length > 1 || k ? `<small>${n}</small>` : ''}${x.map(card).join('')}</div>`).join('') || (all.length ? '<p class="ha-none">Nothing for this day.</p>' : '')}
        ${all.length < 4 && day === ymd() ? `<div class="ha-ideas" data-k="ideas"><small>${all.length ? 'Or try' : 'Start with one or two'}</small>${left.slice(0, all.length ? 4 : 7).map((t) => `<button type="button" data-a="hidea" data-v="${t}"><i>${habitLook({ name: t }).e}</i>${t}</button>`).join('')}</div>` : ''}</div>
      <form class="pl-new ha-new" data-f="habit"><input name="t" maxlength="80" autocomplete="off" placeholder="New habit" aria-label="New habit"></form></section>`;
  }

  /* ---------------- how it's going ---------------- */
  function tiles() {
    const t = ymd(), all = list(), l = all.filter((h) => isDue(h, t) || h.done[t]), done = l.filter((h) => h.done[t]).length, runs = all.map((h) => [streak(h, t), h]).sort((a, b) => b[0] - a[0])[0];
    const month = [], start = `${t.slice(0, 7)}-01`; for (let d = start; d <= t; d = addDays(d, 1)) month.push(d);
    const full = month.filter((d) => part(d) === 1).length, ten = Array.from({ length: 14 }, (_, i) => addDays(t, i - 13));
    return `<div class="ha-tiles" data-k="tiles"><div class="pg-tile" style="--c:#d0f96c"><span>Today</span><strong>${done}<i>/${l.length}</i></strong><div class="ct-segs">${l.length <= 12 ? l.map((_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('') : ''}</div><small>${!l.length ? 'Nothing to do' : done === l.length ? 'All done' : `${l.length - done} to go`}</small></div>
      <div class="pg-tile" style="--c:#ffd3a3"><span>Longest run now</span><strong>${runs?.[0] || 0}<i> ${runs?.[0] === 1 ? 'day' : 'days'}</i></strong><small>${runs?.[0] ? esc(look(runs[1]).name) : 'Tick one to start'}</small></div>
      <div class="pg-tile" style="--c:#a5ecc8"><span>This month</span><strong>${rate(month)}<i>%</i></strong><div class="pg-fill" style="--f:${(rate(month) / 100).toFixed(2)}"></div><small>of your habits kept</small></div>
      <div class="pg-tile" style="--c:#a9d4fb"><span>Perfect days</span><strong>${full}<i> this month</i></strong><div class="ha-two">${ten.map((d) => `<i style="--f:${(part(d) || 0).toFixed(2)}" title="${esc(dayName(d, t, 'long'))}"></i>`).join('')}</div><small>The last two weeks</small></div></div>`;
  }
  const namer = (h) => { const { e, name } = look(h); return `<button type="button" class="ha-name" data-a="hopen" data-id="${h.id}" title="Change"><i>${esc(e)}</i><span><b>${esc(name)}</b><small>${esc(often(h))}</small></span></button>`; };
  function week() {
    const t = ymd(), days = weekOf(addDays(t, back * 7), P.first());
    return `<div class="ha-week"><div class="ha-row head"><span></span>${days.map((d) => `<button type="button" class="cl-day${d === t ? ' now' : ''}${d === day ? ' at' : ''}" data-a="hpick" data-day="${d}" ${d > t ? 'disabled' : ''}><b>${+d.slice(8)}</b><small>${short(d, { weekday: 'short' })}</small></button>`).join('')}<small title="Days in a row now">${FLAME}</small></div>
      <div class="pg-scroll">${list().map((h) => {
        const { c, name } = look(h), n = streak(h, t);
        return `<div class="ha-row" data-k="${h.id}" style="--c:${c}">${namer(h)}${days.map((d, i) => { const on = !!h.done[d]; return `<button type="button" class="ha-cell${on ? ' on' : ''}${on && i && h.done[days[i - 1]] ? ' l' : ''}${on && i < 6 && h.done[days[i + 1]] ? ' r' : ''}${isDue(h, d) ? '' : ' no'}" role="checkbox" aria-checked="${on}" aria-label="${esc(name)}, ${esc(dayName(d, t, 'long'))}" data-a="htick" data-id="${h.id}" data-day="${d}" ${d > t ? 'disabled' : ''}><i>${I.check}</i></button>`; }).join('')}<b class="ha-n${n ? '' : ' none'}">${n}</b></div>`;
      }).join('')}</div></div>`;
  }
  const monthStart = () => { const d = dateOf(`${ymd().slice(0, 7)}-01`); return ymd(new Date(d.getFullYear(), d.getMonth() + back, 1)); };
  function month() {
    const t = ymd(), start = monthStart(), m = start.slice(0, 7), days = [], d0 = dateOf(start), last = ymd(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
    for (let x = weekOf(start, P.first())[0]; x <= last || days.length % 7; x = addDays(x, 1)) days.push(x);
    return `<div class="ha-month" style="--rows:${days.length / 7}">${days.slice(0, 7).map((d) => `<small>${short(d, { weekday: 'short' })}</small>`).join('')}${days.map((d) => {
      const l = list().filter((h) => h.done[d]), f = part(d);
      return `<button type="button" data-a="hpick" data-day="${d}" data-k="${d}" class="${d.slice(0, 7) === m ? '' : 'out'}${d === t ? ' now' : ''}${f === 1 ? ' full' : ''}" aria-pressed="${d === day}" ${d > t ? 'disabled' : ''} aria-label="${esc(dayName(d, t, 'long'))}, ${l.length} done"><b>${+d.slice(8)}</b><span>${l.slice(0, 12).map((h) => `<i style="--c:${look(h).c}"></i>`).join('')}</span></button>`;
    }).join('')}</div>`;
  }
  function year() {
    const t = ymd(), end = weekOf(t, P.first())[6], from = addDays(end, -53 * 7 + 1), days = Array.from({ length: 371 }, (_, i) => addDays(from, i));
    const months = days.filter((d, i) => i % 7 === 0).map((d, i, a) => (i && d.slice(5, 7) !== a[i - 1].slice(5, 7) ? `<small style="grid-column:${i + 1}">${short(d, { month: 'short' })}</small>` : '')).join('');
    return `<div class="ha-year pg-scroll">${list().map((h) => { const { c } = look(h), n = Object.keys(h.done).length; return `<div class="ha-y" data-k="${h.id}" style="--c:${c}"><div class="ha-y-h">${namer(h)}<p><b>${n}</b> ${n === 1 ? 'time' : 'times'}</p><p><b>${bestRun(h)}</b> best run</p><p><b>${rate(days, [h])}%</b> kept</p></div><div class="ha-months">${months}</div><div class="ha-map" aria-hidden="true">${days.map((d) => `<i class="${h.done[d] ? 'on' : ''}${d > t ? ' ahead' : ''}"></i>`).join('')}</div></div>`; }).join('')}</div>`;
  }
  const none = () => `<div class="pg-empty"><div class="ha-ghost" aria-hidden="true"><i style="--c:#a5ecc8;--w:5;--x:0"></i><i style="--c:#ffd3a3;--w:3;--x:3"></i><i style="--c:#cdbcf7;--w:4;--x:1"></i></div><b>Keep the row going</b><p>Every day you tick a habit joins the one before it. Start with one on the left.</p></div>`;
  function main() {
    const t = ymd(), w = weekOf(addDays(t, back * 7), P.first()), i = VIEWS.findIndex(([k]) => k === view), same = view === 'year' ? 'The last year' : view === 'month' ? `${esc(short(monthStart(), { month: 'long' }))}, <span>${monthStart().slice(0, 4)}</span>` : back ? `${esc(short(w[0]))} <span>to ${esc(short(w[6]))}</span>` : 'This week';
    return `<section class="pg-board" data-k="main"><header class="pg-top"><h1>${same}</h1>${view === 'year' ? '' : `<span class="pl-steps"><button type="button" class="pl-ic" data-a="hstep" data-n="-1" aria-label="Before">${LEFT}</button><button type="button" class="pl-ic" data-a="hstep" data-n="1" aria-label="After" ${back ? '' : 'disabled'}>${RIGHT}</button></span>`}
        <span class="pg-acts"><span class="pg-seg" style="--n:3;--i:${i}" role="radiogroup" aria-label="Show">${VIEWS.map(([k, n]) => `<button type="button" role="radio" data-a="hview" data-v="${k}" aria-checked="${k === view}">${n}</button>`).join('')}</span><button type="button" class="cl-add" data-a="hopen">${I.plus}New habit</button></span></header>
      <div class="pg-card ha-main" data-k="${view}">${list().length ? { week, month, year }[view]() : none()}</div></section>`;
  }

  /* ---------------- one habit ---------------- */
  function open(id) {
    const saved = list().find((h) => h.id === id), at = saved ? list().indexOf(saved) : list().length;
    const own = saved ? splitEmoji(saved.name) : ['', ''], d = { name: own[1], e: saved?.e || own[0], c: saved?.c || '', w: saved?.w || '', days: [...(saved?.days || ALL)] };
    let all = false;
    openBox('Habit', (form) => {
      const now = () => habitLook({ name: d.name, e: d.e, c: d.c }, at), emo = (e) => `<button type="button" data-e="${e}" aria-pressed="${now().e === e}" aria-label="${e}">${e}</button>`;
      const keep = () => { d.name = form.elements.name?.value ?? d.name; };
      const draw = () => {
        const x = now(), n = saved && Object.keys(saved.done).length;
        form.innerHTML = `<div class="it-top"><h3>${saved ? 'Change habit' : 'New habit'}</h3><button type="button" class="pl-btn ic" data-x="no" aria-label="Close" title="Close">${I.x}</button></div>
          <div class="it-colors" role="radiogroup" aria-label="Colour">${colorsIn(document.body.dataset.tint).map(([c, name]) => `<button type="button" role="radio" data-c="${c}" style="--c:${c}" aria-checked="${x.c === c}" aria-label="${name}" title="${name}"></button>`).join('')}</div>
          <div class="it-name"><button type="button" class="it-emo" data-x="emoji" aria-expanded="${all}" aria-label="Emoji" title="Emoji">${x.e}</button><input class="pl-in pl-name" name="name" maxlength="70" autocomplete="off" placeholder="Read 10 pages" aria-label="Name" value="${esc(d.name)}"></div>
          <div class="it-quick" role="group" aria-label="Quick emojis">${emojisFor(d.name, 'health').map(emo).join('')}</div><div class="it-all" ${all ? '' : 'hidden'}>${all ? segs(EMOJIS).map(emo).join('') : ''}</div>
          <div class="ha-days" role="group" aria-label="Days">${weekOf(ymd(), P.first()).map((k) => { const i = dateOf(k).getDay(); return `<button type="button" data-d="${i}" aria-pressed="${d.days.includes(i)}" aria-label="${short(k, { weekday: 'long' })}">${short(k, { weekday: 'narrow' })}</button>`; }).join('')}</div>
          <div class="pl-seg ha-w" role="radiogroup" aria-label="When">${WHEN.map(([k, n2]) => `<button type="button" role="radio" data-w="${k}" aria-checked="${d.w === k}">${n2}</button>`).join('')}</div>
          ${n ? `<div class="ha-facts"><p><b>${streak(saved)}</b>in a row now</p><p><b>${bestRun(saved)}</b>best run</p><p><b>${n}</b>${n === 1 ? 'time' : 'times'} in all</p></div>` : ''}
          <div class="pl-pop-foot">${saved ? `<button type="button" class="pl-btn ic" data-x="del" aria-label="Delete" title="Delete">${BIN}</button>` : ''}<span></span><button type="button" class="pl-btn" data-x="no">Cancel</button><button class="pl-btn main">${saved ? 'Save' : 'Add'}</button></div>`;
      };
      form.addEventListener('click', (ev) => {
        const b = ev.target.closest('button'), s = b?.dataset;
        if (!b) return;
        if (s.x === 'no') return closeItem();
        if (s.x === 'del') { closeItem(); return remove(saved.id); }
        keep();
        if (s.c) d.c = s.c; if (s.e) d.e = d.e === s.e ? '' : s.e; if ('w' in s) d.w = s.w; if (s.x === 'emoji') all = !all;
        if (s.d) { const n = +s.d, l = d.days.includes(n) ? d.days.filter((y) => y !== n) : [...d.days, n]; if (l.length) d.days = l; }
        if (s.c || s.e || 'w' in s || s.x === 'emoji' || s.d) { const k = Object.keys(s)[0]; draw(); form.querySelector(`[data-${k}="${CSS.escape(s[k])}"]`)?.focus({ preventScroll: true }); }
        if (s.e && !calm()) form.querySelector('.it-emo').animate([{ scale: .5, rotate: '-18deg' }, { scale: 1.25, rotate: '8deg', offset: .55 }, { scale: 1, rotate: '0deg' }], { duration: 420, easing: 'cubic-bezier(.3, .7, .3, 1)' });
      });
      form.addEventListener('input', () => { keep(); form.querySelector('.it-emo').textContent = now().e; form.querySelector('.it-quick').innerHTML = emojisFor(d.name, 'health').map(emo).join(''); });
      form.addEventListener('submit', (ev) => {
        ev.preventDefault(); keep();
        const name = d.name.trim();
        if (!name) return form.elements.name.focus();
        const v = { name: name[0].toUpperCase() + name.slice(1), days: d.days, e: d.e, c: d.c, w: d.w };
        closeItem();
        if (saved) edit(saved.id, (h) => Object.assign(h, structuredClone(v))); else add(v);
      });
      draw(); const i = form.elements.name; i.focus(); if (!saved) i.select();
    });
  }
  function add(v) {
    const h = { id: uid(), days: ALL, done: {}, ...v };
    fresh = h.id; day = ymd();
    plan.change((d) => { if (!d.habits.some((x) => x.id === h.id)) d.habits.push(structuredClone(h)); });
    P.main().querySelector(`.ha-card[data-k="${h.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function remove(id) {
    const i = list().findIndex((x) => x.id === id), h = structuredClone(list()[i]);
    plan.change((d) => { d.habits = d.habits.filter((x) => x.id !== id); });
    P.toast('Habit deleted', () => plan.change((d) => { if (!d.habits.some((x) => x.id === id)) d.habits.splice(i, 0, structuredClone(h)); }));
  }
  /** One place up or down among the habits. */
  const shift = (id, n) => { const l = list().map((h) => h.id), i = l.indexOf(id); l.splice(i, 1); l.splice(i + n, 0, id); plan.change((d) => { d.habits.sort((a, b) => l.indexOf(a.id) - l.indexOf(b.id)); }); };
  return {
    open,
    menuAt(t) {
      const id = t.closest('.ha-card, .ha-row, .ha-y')?.dataset.k, l = list(), h = l.find((x) => x.id === id), i = l.indexOf(h), on = h?.done[day], at = day === ymd() ? '' : ` on ${short(day, { weekday: 'short', day: 'numeric' })}`;
      return h && { colors: { now: look(h).c, pick: (c) => edit(id, (x) => { x.c = c; }) }, items: [
        { icon: on ? M.undo : M.check, label: `${on ? 'Not done' : 'Done'}${at}`, run: () => { const v = !on; edit(id, (x) => { if (v) x.done[day] = 1; else delete x.done[day]; }); } }, { icon: M.edit, label: 'Change', run: () => open(id) },
        i > 0 && { icon: M.up, label: 'Move up', run: () => shift(id, -1) }, i < l.length - 1 && { icon: M.down, label: 'Move down', run: () => shift(id, 1) }, null, { icon: M.bin, label: 'Remove', run: () => remove(id) }] };
    },
    view() { if (seen !== ymd()) { if (day === seen) day = ymd(); seen = ymd(); } return `<div class="pg ha">${today()}<div class="ha-side" data-k="side">${tiles()}${main()}</div></div>`; },
    on: {
      htick: (b) => {
        const ok = b.getAttribute('aria-checked') !== 'true', { day: k, id } = b.dataset;
        edit(id, (h) => { if (ok) h.done[k] = 1; else delete h.done[k]; });
        if (!ok) return false;
        const el = P.main().querySelector(`.ha-card[data-k="${id}"] .ha-e`);
        if (el && k === day && !calm()) el.animate([{ scale: 1 }, { scale: 1.28, rotate: '-10deg', offset: .35 }, { scale: 1.1, rotate: '7deg', offset: .65 }, { scale: 1, rotate: '0deg' }], { duration: 520, easing: 'ease-out' });
        if (k === ymd() && list().every((h) => !isDue(h, k) || h.done[k])) confetti(P.main().querySelector('.ha-tiles .pg-tile') || b);
        return false;
      },
      hopen: (b) => { open(b.dataset.id); return false; },
      habit: (t) => { add({ name: t[0].toUpperCase() + t.slice(1) }); return false; },
      hidea: (b) => { add({ name: b.dataset.v }); return false; },
      hview: (b) => { view = b.dataset.v; back = 0; },
      hstep: (b) => { back = Math.min(0, back + +b.dataset.n); },
      hday: (b) => { const to = addDays(day, +b.dataset.n); if (to <= ymd()) day = to; },
      hpick: (b) => { day = b.dataset.day; },
      hnow: () => { day = ymd(); },
    },
  };
}
