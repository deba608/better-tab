// A look back at a week: what got done, habits, mood, money and posts, and two lines to write for yourself.
import { esc, ymd, addDays, dateOf } from './widget-kit.js';
import { todos } from './todo-store.js';
import { plan, journal, content, money } from './plan-store.js';
import { MOODS, weekOf, isDue, eventsOn } from './planner-core.js';
import { money as price, hereCurrency } from './money-core.js';
import { openBox, closeItem } from './planner-item.js';
import { face } from './journal-kit.js';
import { LEFT, RIGHT } from './planner-calendar.js';

/** The numbers of a week. days: its seven days. */
export function weekIn(days, widget, today = ymd()) {
  const inn = (d) => d >= days[0] && d <= days[6], upTo = days.filter((d) => d <= today);
  const done = todos().tasks.filter((t) => t.done && inn(ymd(new Date(t.done)))), p = plan.get();
  let due = 0, kept = 0;
  for (const h of p.habits) { const since = Object.keys(h.done).sort()[0]; for (const d of upTo) if (since && d >= since && isDue(h, d)) { due++; if (h.done[d]) kept++; } }
  const list = money.get().list.filter((x) => inn(x.day)), water = widget('water').data, sleep = widget('sleep').data, read = widget('reading').data;
  const mean = (of) => { const l = upTo.map(of).filter(Boolean); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; };
  return {
    done, events: upTo.reduce((n, d) => n + eventsOn(p, d).length, 0), habits: due ? Math.round((kept / due) * 100) : null, moods: days.map((d) => journal.get().days[d]?.m || 0),
    spent: list.reduce((n, x) => n + (x.in ? 0 : x.v), 0), posts: content.get().list.filter((x) => x.posted && inn(x.posted)),
    sleep: mean((d) => sleep.days?.[d]?.h || 0), water: mean((d) => (water.days?.[d]?.log || []).reduce((a, b) => a + b, 0) / (water.ml || 250)), pages: upTo.reduce((n, d) => n + (read.days?.[d]?.p || 0), 0),
  };
}
/** env: first() → the day weeks start on, widget(type), hidden() → pages that are hidden. */
export function openWeek(env, start = weekOf(ymd(), env.first())[0]) {
  let from = start, form = null, t = 0; const later = {};
  const flush = () => { clearTimeout(t); if (!Object.keys(later).length) return; const v = { ...later }, k = from; for (const x of Object.keys(later)) delete later[x]; plan.change((d) => { d.weeks[k] = { good: '', next: '', ...d.weeks[k], ...v }; }); };
  const num = (n) => +n.toFixed(1);
  function draw() {
    const days = weekOf(from, env.first()), w = weekIn(days, env.widget), now = days.includes(ymd()), note = plan.get().weeks[from] || { good: '', next: '' }, hid = env.hidden();
    const f = (d, o) => dateOf(d).toLocaleDateString(undefined, o), cur = money.get().cur || env.widget('spending').data.cur || hereCurrency();
    const facts = [[w.done.length, w.done.length === 1 ? 'task done' : 'tasks done'], w.habits === null || hid.includes('habits') ? null : [`${w.habits}%`, 'of habits kept'], w.events ? [w.events, w.events === 1 ? 'event' : 'events'] : null, w.spent && !hid.includes('money') ? [price(w.spent, cur, 0), 'spent'] : null,
      w.posts.length ? [w.posts.length, w.posts.length === 1 ? 'post out' : 'posts out'] : null, w.sleep ? [num(w.sleep), 'hours of sleep a night'] : null, w.water ? [num(w.water), 'glasses a day'] : null, w.pages ? [w.pages, w.pages === 1 ? 'page read' : 'pages read'] : null].filter(Boolean);
    form.innerHTML = `<div class="wk-top"><div><h3>${now ? 'This week' : 'Your week'}</h3><p class="pl-dim">${esc(`${f(days[0], { day: 'numeric', month: 'short' })} – ${f(days[6], { day: 'numeric', month: 'short' })}`)}</p></div><span class="pl-steps"><button type="button" class="pl-btn ic" data-n="-7" aria-label="Week before">${LEFT}</button><button type="button" class="pl-btn ic" data-n="7" aria-label="Week after" ${now ? 'disabled' : ''}>${RIGHT}</button></span></div>
      <div class="wk-facts">${facts.map(([n, s]) => `<div><b>${esc(String(n))}</b><small>${s}</small></div>`).join('')}</div>
      ${w.moods.some(Boolean) ? `<div class="wk-moods">${days.map((d, i) => `<div title="${w.moods[i] ? MOODS[w.moods[i] - 1] : ''}">${w.moods[i] ? face(w.moods[i]) : '<i></i>'}<small>${f(d, { weekday: 'narrow' })}</small></div>`).join('')}</div>` : ''}
      ${w.done.length ? `<ul class="wk-done">${[...w.done].sort((a, b) => b.pri - a.pri || b.done - a.done).slice(0, 5).map((x) => `<li>${esc(x.text)}</li>`).join('')}${w.done.length > 5 ? `<li class="more">and ${w.done.length - 5} more</li>` : ''}</ul>` : ''}
      <label class="ct-sec"><span>What went well?</span><textarea class="pl-in" name="good" rows="2" maxlength="2000">${esc(note.good)}</textarea></label>
      <label class="ct-sec"><span>What matters next week?</span><input class="pl-in" name="next" maxlength="140" autocomplete="off" placeholder="Shows under your greeting all week" value="${esc(note.next)}"></label>
      <div class="pl-pop-foot"><span></span><button class="pl-btn main">Done</button></div>`;
  }
  openBox('Your week', (el) => {
    form = el; draw();
    form.addEventListener('input', (e) => { later[e.target.name] = e.target.value; clearTimeout(t); t = setTimeout(flush, 500); });
    form.addEventListener('click', (e) => { const n = +e.target.closest('button')?.dataset.n; if (n) { flush(); from = addDays(from, n); draw(); form.querySelector(`[data-n="${n}"]:not(:disabled)`)?.focus(); } });
    form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
    form.querySelector('.pl-btn.main').focus();
  }, { cls: 'wk', closed: flush });
}
/** What was written last week for this one. */
export const focusOf = (day, first) => plan.get().weeks[addDays(weekOf(day, first)[0], -7)]?.next || '';

const KEYS = [['1 – 9', 'Go to a page'], ['T', 'Back to today'], ['N', 'Add an event or a task'], ['W', 'Look back at your week'], ['/', 'Search everything'], ['?', 'This list'], ['In the calendar', ''], ['← →', 'Back and forward'], ['T', 'Today'], ['On the vision board', ''], ['⌫', 'Delete what’s picked'], ['↵', 'Write in it'], ['⌘ D', 'Duplicate'], ['⌘ Z', 'Undo'], ['Arrows', 'Nudge it']];
export function openKeys() {
  const mac = /Mac/.test(navigator.platform);
  openBox('Shortcuts', (form) => {
    form.innerHTML = `<h3>Shortcuts</h3><div class="wk-keys">${KEYS.map(([k, n]) => (n ? `<div><span>${n}</span><kbd>${mac ? k : k.replace('⌘', 'Ctrl')}</kbd></div>` : `<small>${k}</small>`)).join('')}</div><div class="pl-pop-foot"><span></span><button class="pl-btn main">Done</button></div>`;
    form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
    form.querySelector('button').focus();
  });
}
