// Today's widgets the way the planner draws them: a coloured card each, with one thing to see and one to do.
// They read and change what the widgets on your other pages use, so both always show the same. A widget that has no
// card of its own here is put, as it is, in a coloured one (FRAMED). Look: today.css.
import { esc, ymd, addDays, dateOf, uid, clamp, clock, minsOf, hhmm, nowMins, plural, dayOf, daysTo, lastDays, calm, ripple, morph, I, ico } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { fmtTime } from './timefmt.js';
import { plan, journal, money, scripts } from './plan-store.js';
import { MOODS, isDue, streak, habitLook, journalWords, sizesOf, areaOf } from './planner-core.js';
import { money as price, hereCurrency, readMoney, guessCat } from './money-core.js';
import { OPEN_GROUPS } from './scripts-core.js';
import { nameIt } from './scripts-store.js';
import { openScripts, paint } from './scripts.js';
import { openNotes, listNotes, titleOf, when } from './notes.js';
import { face, writeDay } from './journal-kit.js';
import { WIDGET_TYPES } from './widgets.js';
import { newDay } from '../widgets/goals/widget.js';
import { nextOf } from '../widgets/countdown/widget.js';
import { sunrise, handle, rise, pullSun, sleptAs, week as nightly } from '../widgets/sleep/sunrise.js';
import { glasses, drunk, amount, pressGlass, slosh } from '../widgets/water/widget.js';
import { pomoEnsure, pomoLeft, pomoToggle, pomoFinish } from '../widgets/pomodoro/widget.js';

const CAM = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="6" width="12.5" height="12" rx="3"/><path d="M17 10.5l3.3-2.4a.45.45 0 0 1 .7.4v7a.45.45 0 0 1-.7.4L17 13.5z"/></svg>';
const BOTTLE = ico('<path d="M10 3.5h4v3l1.6 2.3a3 3 0 0 1 .5 1.7V19a1.5 1.5 0 0 1-1.5 1.5H9.4A1.500 1.500 0 0 1 7.900 19v-8.500a3 3 0 0 1 .5-1.700L10 6.500zM8 13h8"/>');
const SKIP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6.600v10.800a.9.9 0 0 0 1.400.75l8.100-5.400a.9.9 0 0 0 0-1.500L7.400 5.850a.9.9 0 0 0-1.400.75z"/><rect x="16.500" y="5.500" width="2.400" height="13" rx="1.2"/></svg>';
/** The two that are only here. */
const OWN = {
  week: { name: 'This week', description: 'Your seven days side by side. Add things and drag them around.', icon: ico('<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M9.200 5v14M14.800 5v14"/>') },
  brain: { name: 'Brain dump', description: 'Get it out of your head now, sort it out later.', icon: ico('<path d="M12 6a3 3 0 0 0-5.300-1.700A3 3 0 0 0 4.500 9a3.300 3.300 0 0 0 .3 5.500A3 3 0 0 0 8 18.500a2.500 2.500 0 0 0 4-1.500zM12 6a3 3 0 0 1 5.300-1.700A3 3 0 0 1 19.500 9a3.300 3.300 0 0 1-.3 5.500A3 3 0 0 1 16 18.500a2.500 2.500 0 0 1-4-1.500z"/>') },
};
/** What the list to add from says about those that look different here. */
const SAYS = { goals: 'What you want to get done.', habits: 'Tick off today’s habits.', water: 'Fill a glass each time you drink.', pomodoro: 'A timer with breaks.', sleep: 'How long you slept.', supps: 'Tick them off as you take them.', reading: 'Your book and today’s pages.', journal: 'A few words, and how it was.', countdown: 'Days until what you’re waiting for.', spending: 'Type “chai 20” and it’s added.', notes: 'Your latest notes.', scripts: 'What you’re working on.', meeting: 'What’s next, with a Join button.', worldclock: 'Times in other cities.', coffee: 'Tap the mug for each one.', year: 'A dot for every day.', dayring: 'Drag along the ring to block out time.' };
/** Name, icon and so on of anything that can be on Today; undefined for what isn't there (a widget that's not downloaded, say). */
export const typeOf = (t) => OWN[t] || (WIDGET_TYPES[t] && !WIDGET_TYPES[t].away ? WIDGET_TYPES[t] : undefined);
const REAL = { '1x1': '2x2', '2x1': '4x2', '2x2': '4x4' }; // a widget's own size for a card's

const TONES = { week: '#ffffff', brain: '#f5b8d0', goals: '#ffe27a', habits: '#a5ecc8', water: '#ffffff', pomodoro: '#ffb59f', sleep: 'night', journal: '#ffffff', supps: '#ffffff', reading: '#ffd3a3', countdown: '#f5b8d0', spending: '#d0f96c', notes: '#ffe27a', scripts: '#cdbcf7', coffee: '#ffd3a3', year: '#a5ecc8', meeting: '#7a7bb8', worldclock: '#a9d4fb', dayring: '#cdbcf7', forecast: '#a9d4fb', candle: '#ffb59f', breathe: '#a5ecc8', copy: '#dcdce8', capture: '#dcdce8', pet: '#d0f96c' };
const TITLES = { pomodoro: 'Focus', spending: 'Spent today', meeting: 'Next up' };

/**
 * P: the planner's shared pieces. env: the planner's. own: { type: (size) → html } for cards made elsewhere (week, brain).
 * setUp(type, el): a widget's settings.
 */
export function createCards(P, env, own) {
  const D = (t) => env.widget(t).data, today = () => ymd();
  let notes = null, read = 0, hours = null;
  const b = (a, icon, label, more = '', cls = '') => `<button type="button" class="pc-b ${cls}" data-a="${a}" ${more} aria-label="${label}" title="${label}">${icon}</button>`;
  const num = (n, of = '', cls = '') => `<strong class="pc-n ${cls}">${n}${of ? `<i>${of}</i>` : ''}</strong>`;
  const field = (f, hint, max = 80) => `<form class="pc-f" data-f="${f}"><input name="t" maxlength="${max}" autocomplete="off" placeholder="${hint}" aria-label="${hint}"></form>`;
  const none = (text, button) => `<div class="pc-none"><p>${text}</p>${button || ''}</div>`;
  const text = (a, label, more = '') => `<button type="button" class="pc-t" data-a="${a}" ${more}>${label}</button>`;
  const one = (n) => +n.toFixed(1);

  /* Each gives { side: what's at the right of its title, body }. W: it's wide, T: it's tall. */
  const CARD = {
    goals({ T }) {
      const d = D('goals'), l = d.list ||= []; if (newDay(d)) env.save();
      const left = l.filter((x) => !x.ok).length, rows = [...l].sort((x, y) => !!x.ok - !!y.ok);
      return { side: l.length ? `<u>${l.length - left}/${l.length}</u>` : '', body: `<div class="pc-list">${rows.map((x) => `<button type="button" class="pc-row${x.ok ? ' ok' : ''}" role="checkbox" aria-checked="${!!x.ok}" data-k="${esc(x.id)}" data-a="pcgoal" data-id="${esc(x.id)}"><i>${I.check}</i><b>${esc(x.t || x.text || '')}</b></button>`).join('')}</div>${field('pcgoal', l.length ? 'Next goal' : T ? 'What do you want to get done?' : 'Your first goal')}` };
    },
    /* A row for each, pressed anywhere to tick today off. Wider: the six days before it too. Tall: also how many in a row. */
    habits({ W, T }) {
      const t = today(), all = plan.get().habits, l = all.filter((h) => isDue(h, t) || h.done[t]), n = l.filter((h) => h.done[t]).length, days = lastDays(7);
      if (!T && l.length > 5) l.sort((x, y) => !!x.done[t] - !!y.done[t]); // what's left to do is what you see
      if (!all.length) return { body: none('Small things, every day.', text('page', 'Pick a habit', 'data-v="habits"')) };
      if (!l.length) return { body: none('None for today.') };
      const letters = W ? `<span class="pc-hd" aria-hidden="true">${days.map((k) => `<i>${dateOf(k).toLocaleDateString(undefined, { weekday: 'narrow' })}</i>`).join('')}</span>` : '';
      return { side: `<u>${n}/${l.length}</u>${letters}`, body: `<div class="pc-hab${T ? ' tall' : ''}">${l.map((h) => {
        const { e, name } = habitLook(h, all.indexOf(h)), s = streak(h, t), past = W ? `<span>${days.slice(0, 6).map((k) => `<u class="${h.done[k] ? 'on' : isDue(h, k) ? '' : 'no'}"></u>`).join('')}</span>` : '';
        return `<button type="button" role="checkbox" aria-checked="${!!h.done[t]}" aria-label="${esc(name)}" title="${esc(name)}${s > 1 ? `, ${s} days in a row` : ''}" data-k="${h.id}" data-a="pchabit" data-id="${h.id}"><i>${esc(e)}</i><b>${esc(name)}${T && s > 1 ? `<small>${s} days in a row</small>` : ''}</b>${past}<em>${I.check}</em></button>`;
      }).join('')}</div>` };
    },
    /* The same glasses as the Water widget's: press an empty one to fill it, a full one to take it back. */
    water({ W }) {
      const d = D('water'), ml = drunk(d), n = one(ml / d.ml), text = amount(ml), done = ml >= d.goal * d.ml;
      return { title: '', body: `${glasses(d, 'pcw', ...(W ? [205, 160] : [156, 76]), 'pcglass')}<div class="pc-low"><div><small>${!done ? 'Today' : W ? 'Goal reached' : 'Done'}</small>${num(text, 'ml', text.length > 5 ? 'n6' : text.length > 3 ? 'n5' : '')}${W ? `<small>${n} of ${d.goal} glasses</small>` : ''}</div><span>${b('pcback', I.undo, 'Remove the last one', dayOf(d).log?.length ? '' : 'disabled', 'big soft')}${b('pcpour', BOTTLE, 'Add a bottle', `data-n="${d.bottle || 500}"`, 'big soft')}${b('pcpour', I.plus, 'Add a glass', `data-n="${d.ml}"`, 'big')}</span></div>` };
    },
    pomodoro({ W }) {
      const d = D('pomodoro'), run = pomoEnsure(d), left = pomoLeft(d), all = { focus: d.focus, short: d.short, long: d.long }[run.phase] * 60 + (run.extra || 0), on = run.running;
      return { title: run.phase === 'focus' ? 'Focus' : 'Break', side: b('pcskip', SKIP, run.phase === 'focus' ? 'Skip to the break' : 'Skip the break', '', 'quiet'),
        body: `${W ? `<form class="pc-task" data-f="pctask" data-blank><input name="t" maxlength="60" autocomplete="off" placeholder="What are you working on?" aria-label="Focus task" value="${esc(d.task || '')}" data-commit></form>` : ''}<div class="pc-low"><div>${num(timer(left), '', 'clk')}<small>${d.today ? `${plural(d.today, 'session')} today` : on ? 'Stay with it' : 'Ready'}</small></div>${b('pcgo', on ? I.pause : I.play, on ? 'Pause' : 'Start', '', 'big')}</div><div class="pc-ticks" data-live style="--f:${clamp(1 - left / all, 0, 1).toFixed(4)}" aria-hidden="true"></div>` };
    },
    /* A moon that fills up to a full one at your goal, and a scale to slide along: a line for every quarter of an hour. */
    /* The Sleep widget's sun: pull it up as far as you slept. Wide: also the nights before. */
    sleep({ W }) {
      const d = D('sleep'), h = hours ?? dayOf(d).h, told = h != null, big = told ? num(long(h)) : '', bed = told && `${clock(hhmm(minsOf(d.wake) - h * 60))} to ${clock(d.wake)}`;
      const words = told ? `<div class="pc-rest"><b>${sleptAs(h, d.goal)}</b>${W ? `<small>${bed}</small>` : ''}</div>` : '<div class="pc-rest"><b>Pull up the sun</b><small>to log last night</small></div>';
      const nights = W ? nightly(lastDays(7).map((k, i) => { const v = i === 6 ? h : d.days?.[k]?.h; return { h: v, now: i === 6, title: esc(`${dayName(k, today(), 'short')}${v ? `: ${one(v)} h` : ''}`) }; })) : '';
      // Wide: the hours are in the sky.
      return { title: '', body: sunrise(`${handle(h ?? d.goal, d.goal, told)}<header class="sr-top"><b>Sleep</b></header>${W && told ? big.replace('class="pc-n', 'class="sr-top pc-n') : ''}<div class="sr-glass pc-bed"><div>${W ? '' : big}${words}</div>${nights}</div>`, P.dark() ? 'sr-bare' : '') };
    },
    journal({ W }) {
      const e = journal.get().days[today()], w = e ? journalWords(e).trim() : '';
      return { side: b('page', I.plus, 'Write', 'data-v="journal"', 'quiet'), body: `<button type="button" class="pc-page" data-a="page" data-v="journal">${w ? esc(w.slice(0, W ? 260 : 120)) : '<span>What made today good?</span>'}</button><div class="pc-moods" role="radiogroup" aria-label="How was it?">${MOODS.map((n, i) => `<button type="button" role="radio" data-a="pcmood" data-m="${i + 1}" aria-checked="${e?.m === i + 1}" aria-label="${n}" title="${n}">${face(i + 1)}</button>`).join('')}</div>` };
    },
    /* The pills themselves, as big as they fit: press one when you take it. Tall: a row for each. */
    reading({ W }) {
      const d = D('reading'), p = dayOf(d).p || 0;
      if (!d.book) return { body: none('What are you reading?', text('setup', 'Add a book', 'data-v="reading"')) };
      return { side: b('pcread', I.undo, 'One page less', `data-n="-1" ${p ? '' : 'disabled'}`, 'quiet'), body: `<div class="pc-read"><div class="pc-book" style="--b:${esc(d.color)}"><b>${esc(d.book)}</b></div><div>${num(p, `/${d.goal}`)}<small>${d.pages ? `Page ${d.at} of ${d.pages}` : 'pages today'}</small></div></div><div class="pc-foot">${W ? text('pcread', '10 pages', 'data-n="10"') : ''}${text('pcread', W ? '1 page' : 'One more page', 'data-n="1"')}</div>` };
    },
    countdown({ W }) {
      const l = (D('countdown').list || []).filter((e) => e.date).map((e) => ({ ...e, day: nextOf(e) })).filter((e) => e.day >= today()).sort((x, y) => x.day.localeCompare(y.day)), e = l.find((x) => x.id === D('countdown').first) || l[0];
      if (!e) return { body: none('What are you waiting for?', text('setup', 'Add a day', 'data-v="countdown"')) };
      const n = daysTo(e.day), rest = l.filter((x) => x !== e).slice(0, 4), on = dateOf(e.day);
      return { title: e.name, side: b('setup', I.plus, 'Add a day', 'data-v="countdown"', 'quiet'), body: `<div class="pc-count"><div>${n ? num(n, n === 1 ? 'day' : 'days', n > 99 ? 'c3' : '') : num('Today', '', 'now')}<small>${esc(on.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }))}</small></div>${W && rest.length ? `<ul>${rest.map((x) => `<li><b>${daysTo(x.day) || '0'}</b><span>${esc(x.name)}</span></li>`).join('')}</ul>` : ''}</div>` };
    },
    spending({ W, T }) {
      const d = D('spending'), m = money.get(), cur = m.cur || d.cur || hereCurrency(), sum = (k) => m.list.reduce((n, x) => n + (x.day === k && !x.in ? x.v : 0), 0), days = lastDays(7), v = days.map(sum), top = Math.max(...v, 1), now = v[6], left = d.limit - now;
      const big = price(now, cur, now > 999 ? 0 : 2), l = m.list.filter((x) => x.day === today()).reverse();
      const bars = `<div class="pc-bars" aria-hidden="true">${days.map((k, i) => `<i class="${i === 6 ? 'now' : ''}" style="--f:${(v[i] / top).toFixed(3)}" title="${esc(dayName(k, today(), 'short'))}: ${esc(price(v[i], cur))}"><small>${dateOf(k).toLocaleDateString(undefined, { weekday: 'narrow' })}</small></i>`).join('')}</div>`;
      return { side: b('page', M_NEXT, 'Open Money', 'data-v="money"', 'quiet'), body: `<div class="pc-spend"><div>${num(esc(big), '', big.length > 7 ? 'long' : '')}<small>${d.limit ? (left < 0 ? `${esc(price(-left, cur))} over` : `${esc(price(left, cur))} left`) : `${esc(price(v.reduce((x, y) => x + y, 0), cur, 0))} in 7 days`}</small></div>${W ? bars : ''}</div>${T ? `<div class="pc-list lines">${l.map((x) => `<div class="pc-line" data-k="${x.id}"><b>${esc(x.n)}</b><span>${x.in ? '+' : ''}${esc(price(x.v, cur))}</span></div>`).join('')}</div>` : ''}${field('pcspend', 'chai 20')}` };
    },
    notes({ T }) {
      const l = (notes || []).slice(0, T ? 9 : 4);
      return { side: b('pcnote', I.plus, 'New note', 'data-v="new"', 'quiet'), body: l.length ? `<div class="pc-list lines">${l.map((n) => `<button type="button" class="pc-line" data-k="${esc(n.id)}" data-a="pcnote" data-v="${esc(n.id)}"><b>${esc(titleOf(n))}</b><span>${esc(when(n.at))}</span></button>`).join('')}</div>` : notes ? none('No notes yet.', text('pcnote', 'Write one', 'data-v="new"')) : '' };
    },
    scripts({ T }) {
      const l = scripts.get().list.filter((s) => OPEN_GROUPS.some(([k]) => k === s.stage)).sort((x, y) => y.at - x.at).slice(0, T ? 9 : 4);
      return { side: b('pcscript', I.plus, 'New script', 'data-v=""', 'quiet'), body: l.length ? `<div class="pc-list lines">${l.map((s) => `<button type="button" class="pc-line dot" data-k="${esc(s.id)}" data-a="pcscript" data-v="${esc(s.id)}" style="${paint(s)}"><b>${esc(nameIt(s))}</b></button>`).join('')}</div>` : none('Nothing in the works.', text('pcscript', 'Write one', 'data-v=""')) };
    },
    coffee({ W }) {
      const d = D('coffee'), k = d.drink === 'tea' ? 'tea' : 'coffee', it = k === 'tea' ? 'cup' : 'mug', of = (x) => d.days?.[x]?.[k] || 0, n = of(today()), week = lastDays(7).reduce((x, q) => x + of(q), 0);
      return { title: k === 'tea' ? 'Tea' : 'Coffee', side: b('pccup', I.minus, `Take one ${it} off`, `data-n="-1" ${n ? '' : 'disabled'}`, 'quiet'), body: `<div class="pc-low"><div>${num(n)}<small>${W ? `${plural(week, it)} in 7 days` : `${n === 1 ? it : `${it}s`} today`}</small></div><button type="button" class="pc-mug${n ? ' hot' : ''}" data-a="pccup" data-n="1" aria-label="Add a ${it}" title="Add a ${it}"><svg viewBox="0 0 100 100" aria-hidden="true"><path class="s" d="M36 22c-5-6 5-9 0-15M50 22c-5-6 5-9 0-15M64 22c-5-6 5-9 0-15"/><path class="h" d="M76 45h6a12 12 0 0 1 0 25h-9"/><path class="m" d="M20 34h58v32a22 22 0 0 1-22 22H42a22 22 0 0 1-22-22z"/><ellipse class="i" cx="49" cy="35" rx="26" ry="5"/><path class="e" d="M40 58v.5M58 58v.5"/><path class="f" d="M45 65q4 4 8 0"/></svg></button></div>` };
    },
    year({ W }) {
      const t = today(), y = +t.slice(0, 4), first = `${y}-01-01`, all = Math.round((dateOf(`${y + 1}-01-01`) - dateOf(first)) / 864e5), n = Math.round((dateOf(t) - dateOf(first)) / 864e5) + 1, cols = W ? 37 : 24;
      return { title: String(y), side: `<u>${Math.round((n / all) * 100)}%</u>`, body: `<svg class="pc-dots" viewBox="0 0 ${cols * 10} ${Math.ceil(all / cols) * 10}" role="img" aria-label="Day ${n} of ${all}">${Array.from({ length: all }, (_, i) => `<circle cx="${(i % cols) * 10 + 5}" cy="${Math.floor(i / cols) * 10 + 5}" r="${i === n - 1 ? 4.800 : 3.300}" class="${i < n - 1 ? 'was' : i === n - 1 ? 'now' : ''}"/>`).join('')}</svg><small class="pc-say">${all - n ? `${plural(all - n, 'day')} left` : 'The last day'}</small>` };
    },
    meeting({ W }) {
      const t = today(), now = nowMins(), map = P.index(t, addDays(t, 13)), l = [];
      for (const [day, items] of map) for (const it of items) if (it.time && (it.kind === 'event' || it.kind === 'linked') && (day > t || it.live || minsOf(it.time) >= now)) l.push({ ...it, on: day });
      const [x] = l, call = x && P.callOf(x);
      if (!x) return { body: none('Nothing coming up.', text('new', 'Add an event', `data-day="${t}"`)) };
      const mins = minsOf(x.time) - now, soon = x.on === t ? (x.live ? 'Now' : mins < 60 ? `In ${Math.max(1, Math.round(mins))} min` : `Today, ${clock(x.time)}`) : `${dayName(x.on, t)}, ${clock(x.time)}`;
      return { body: `<button type="button" class="pc-next" data-a="open" data-item="${esc(x.key)}" data-day="${x.on}"><b>${esc(x.title)}</b><small>${esc(soon)}</small></button><div class="pc-foot">${call ? `<a class="pc-t" href="${esc(call.url)}" target="_blank" rel="noopener noreferrer">${CAM}Join</a>` : ''}${l[1] && (W || !call) ? `<small>Then ${esc(l[1].title)}</small>` : ''}</div>` };
    },
    worldclock() {
      const d = D('worldclock'), l = (d.clocks || (d.zones || []).map((tz) => ({ tz }))).slice(0, 4), now = new Date();
      if (!l.length) return { body: none('Times in other cities.', text('setup', 'Add a city', 'data-v="worldclock"')) };
      const mine = now.getTime(), at = (tz) => { try { return new Date(now.toLocaleString('en-US', { timeZone: tz })); } catch { return now; } };
      return { side: b('setup', I.plus, 'Add a city', 'data-v="worldclock"', 'quiet'), body: `<div class="pc-cities">${l.map((c) => { const x = at(c.tz), h = x.getHours(), off = Math.round((x - mine) / 36e5 * 2) / 2; return `<div data-k="${esc(c.tz)}"><i class="${h < 6 || h > 18 ? 'dark' : ''}"></i><b>${esc(c.label || c.tz.split('/').pop().replace(/_/g, ' '))}<small>${off ? `${off > 0 ? '+' : '−'}${Math.abs(off)} h` : 'Same time'}</small></b><strong>${esc(fmtTime(x))}</strong></div>`; }).join('')}</div>` };
    },
  };
  const M_NEXT = ico('<path d="M8 16L16 8M9.500 8H16v6.500"/>');
  const timer = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const long = (h) => { const m = Math.round((h % 1) * 60); return `${Math.floor(h)}<i>h</i>${m ? ` ${m}<i>m</i>` : ''}`; };

  /** The sizes one can be here. A widget that's only framed can only be what it can be itself. */
  const sizes = (t) => sizesOf(t).filter((z) => CARD[t] || own[t] || WIDGET_TYPES[t]?.sizes?.includes(REAL[z]));
  const sizeOf = (t) => { const l = sizes(t), z = P.st().size[t]; return l.includes(z) ? z : l[0]; };

  function card(t, order, at, over = '') {
    const size = sizeOf(t), [w, h] = size.split('x').map(Number), tone = TONES[t] || '#dcdce8', type = typeOf(t);
    const open = `<section class="pc pc-${t}${tone === '#ffffff' ? ' paper' : tone === 'night' ? ' night' : ''}" data-type="${t}" data-size="${size}" data-k="${t}:${size}" aria-label="${esc(TITLES[t] || type.name)}" style="order:${order};grid-area:${areaOf(at)}${tone[0] === '#' && tone !== '#ffffff' ? `;--c:${tone}` : ''}">`;
    if (own[t]) return `${open}${own[t](size)}${over}</section>`;
    if (!CARD[t]) return `${open.replace('class="pc', 'class="pc frame')}<div class="pl-slot" data-keep="${t}:${size}:${P.dark()}" data-k="${t}:${size}:${P.dark()}" data-type="${t}" data-size="${REAL[size]}"></div>${over}</section>`;
    const { title = TITLES[t] || type.name, side = '', body, back = '' } = CARD[t]({ W: w > 1, T: h > 1 });
    return `${open}${back}${title ? `<header><b>${esc(title)}</b>${side}</header>` : ''}${body}${over}</section>`;
  }

  const el = (t) => P.main().querySelector(`.pc[data-type="${t}"]`);
  const shine = () => { const d = D('sleep'); rise(el('sleep')?.querySelector('.sr'), { h: hours ?? dayOf(d).h ?? null, goal: d.goal }); };
  /** Changes a widget's data, and cheers when that got you to the goal. x: what was pressed. */
  function log(t, full, fn, x) { const was = full(); fn(); env.save(); P.draw(); if (!was && full()) ripple(x?.isConnected ? x : el(t)?.querySelector('header, .big:last-child')); return false; }
/** Changes today's water, and the water in the glasses that got some moves. */
  function drink(fn) { const d = D('water'), was = drunk(d); log('water', () => drunk(d) >= d.goal * d.ml, () => fn(d)); requestAnimationFrame(() => slosh(el('water'), d, was)); return false; }
  const shake = (x) => x?.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 240);

  return {
    card, sizes, sizeOf, info: (t) => { const x = typeOf(t); return { name: t === 'pomodoro' ? 'Focus' : x.name, icon: x.icon || '', says: SAYS[t] || x.description || '' }; },
    /** Notes are kept apart from the rest, so they're read now and then. */
    after() {
      shine();
      if (!el('notes') || Date.now() - read < 1500) return;
      read = Date.now();
      listNotes().then((l) => { const was = JSON.stringify((notes || []).slice(0, 9)); if (!notes || JSON.stringify(l.slice(0, 9)) !== was) { notes = structuredClone(l); P.draw(); } }).catch(() => {});
    },
    /** Every second: only the timer moves. */
    tick() {
      const c = el('pomodoro'), d = c && D('pomodoro');
      if (!d?.run?.running) return;
      const left = pomoLeft(d), all = { focus: d.focus, short: d.short, long: d.long }[d.run.phase] * 60 + (d.run.extra || 0);
      c.querySelector('.pc-n').textContent = timer(left); c.querySelector('.pc-ticks').style.setProperty('--f', clamp(1 - left / all, 0, 1).toFixed(4));
    },
    bind(main) {
      pullSun(main, () => hours ?? dayOf(D('sleep')).h ?? null, () => D('sleep').goal, (h, done) => { // pulling: only its card, saved on letting go
        if (done) { hours = null; dayOf(D('sleep')).h = h; env.save(); P.draw(); return; }
        hours = h; const c = el('sleep'), t = document.createElement('template'); if (!c) return;
        t.innerHTML = CARD.sleep({ W: c.dataset.size !== '1x1' }).body; morph(c.querySelector('.sr'), t.content.firstChild); shine();
      }, '.pc');
    },
    on: {
      page: (x) => { P.go(x.dataset.v); return false; },
      pcgoal: (x, f) => {
        const d = D('goals');
        if (f) { d.list.push({ id: uid(), t: x, ok: false }); env.save(); return undefined; }
        const g = d.list.find((y) => y.id === x.dataset.id); if (!g) return false;
        return log('goals', () => d.list.length > 0 && d.list.every((y) => y.ok), () => { g.ok = !g.ok; }, x);
      },
      pchabit: (x) => { const t = today(), h = plan.get().habits.find((y) => y.id === x.dataset.id), to = !h?.done[t]; if (!h) return false; plan.change((d) => { const y = d.habits.find((q) => q.id === h.id); if (y) { if (to) y.done[t] = 1; else delete y.done[t]; } }); if (to && plan.get().habits.filter((y) => isDue(y, t)).every((y) => y.done[t])) ripple(x.isConnected ? x : el('habits')?.querySelector('header')); return false; },
      pcpour: (x) => drink((d) => (dayOf(d).log ||= []).push(+x.dataset.n)),
      pcback: () => drink((d) => dayOf(d).log?.pop()),
      pcglass: (x) => drink((d) => pressGlass(d, +x.dataset.n)),
      pcgo: () => { pomoToggle(D('pomodoro')); env.save(); P.timer(); },
      pcskip: () => { pomoFinish(D('pomodoro')); env.save(); P.timer(); },
      pctask: (t) => { D('pomodoro').task = t; env.save(); },
      pcmood: (x) => { const t = today(), m = +x.dataset.m; writeDay(t, { m: journal.get().days[t]?.m === m ? 0 : m }); return false; },
      pcread: (x) => { const d = D('reading'), o = dayOf(d); return log('reading', () => (o.p || 0) >= d.goal, () => { const was = o.p || 0; o.p = Math.max(0, was + +x.dataset.n); d.at = clamp(d.at + o.p - was, 0, d.pages || 9999); }, x); },
      pcspend: (t, f) => { const x = readMoney(t); if (!x) { shake(f); return false; } const e = { id: uid(), ...x }, cur = D('spending').cur; money.change((m) => { if (!m.cur && cur) m.cur = cur; if (!m.list.some((y) => y.id === e.id)) m.list.push({ ...e, cat: e.in ? 'in' : guessCat(e.n, m.list) }); }); return false; },
      pcnote: (x) => { read = 0; if (x.dataset.v === 'new') openNotes(null, { create: true }); else openNotes(x.dataset.v); return false; },
      pcscript: (x) => { if (x.dataset.v) openScripts(x.dataset.v); else openScripts(null, { create: true }); return false; },
      pccup: (x) => {
        const d = D('coffee'), k = d.drink === 'tea' ? 'tea' : 'coffee', o = dayOf(d), n = +x.dataset.n; o[k] = Math.max(0, (o[k] || 0) + n); env.save();
        if (n > 0 && !calm()) el('coffee')?.querySelector('.pc-mug svg').animate([{ transform: 'none' }, { transform: 'translateY(-7%) rotate(-5deg)', offset: 0.35 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.3,.5,1)' });
      },
    },
  };
}
