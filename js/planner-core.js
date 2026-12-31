// The planner's rules: its events, habits, year goals and journal, and reading what's typed. No DOM in here.
import { ymd, addDays, dateOf, uid, parseTask, REPEATS } from './todo-core.js';
import { cleanItems } from './board-core.js';

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const goodId = (v) => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
export const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && ymd(dateOf(v)) === v;
const isTime = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const pad = (n) => String(n).padStart(2, '0');
const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
const timeOf = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

/* ---------------- saved data ---------------- */
/** Anything in (a backup, an older save, nothing at all), well-formed planner data out. */
export const REMIND = [[null, 'Off'], [0, 'When it starts'], [5, '5 minutes before'], [10, '10 minutes before'], [15, '15 minutes before'], [30, '30 minutes before'], [60, 'An hour before']];
/** Events to announce between two moments (ms), and when the next one after `to` is: { due: [{ id, title, day, time, at }], next }. */
export function eventAlerts(plan, from, to) {
  const due = [], ahead = plan.remind * 6e4; let next = Infinity;
  if (!Number.isInteger(plan.remind)) return { due, next };
  const start = ymd(new Date(Math.max(from, to - 864e5))), last = addDays(ymd(new Date(to)), 8);
  for (let d = start; d <= last && next === Infinity; d = addDays(d, 1)) for (const e of eventsOn(plan, d)) {
    const at = e.time ? +dateOf(d, e.time) - ahead : 0;
    if (at > from && at <= to && at > to - 72e5) due.push({ id: e.id, title: e.title, day: d, time: e.time, at }); // nothing older than two hours
    else if (at > to) next = Math.min(next, at);
  }
  return { due, next: next === Infinity && plan.events.some((e) => e.time) ? to + 6048e5 : next }; // none this week: look again in a week
}
export const COLORS = [['#7a7bb8', 'Lavender'], ['#d0f96c', 'Lime'], ['#a5ecc8', 'Mint'], ['#ffd3a3', 'Peach'], ['#a9d4fb', 'Sky'], ['#cdbcf7', 'Lilac'], ['#ffe27a', 'Yellow'], ['#ffb59f', 'Coral'], ['#f5b8d0', 'Rose'], ['#dcdce8', 'Grey']];
// Each theme shows these in its own colours (gradients.css, --p-..), so they have other names there too. What's saved stays the same.
const NAMES = {
  pink: 'Berry,Pink,Orchid,Peach,Lilac,Magenta,Cream,Coral,Rose,Blush', meadow: 'Fern,Lime,Leaf,Apricot,Sky,Bluebell,Buttercup,Clay,Blossom,Mist', mist: 'Blue,Sun,Mint,Peach,Sky,Periwinkle,Butter,Coral,Pink,Cloud',
  cafe: 'Navy,Honey,Mint,Oat,Sky,Lilac,Butter,Blush,Pink,Cloud', aurora: 'Teal,Green,Mint,Straw,Sky,Violet,Lime,Apricot,Lilac,Frost', mocha: 'Mocha,Caramel,Pistachio,Apricot,Sage,Latte,Vanilla,Terracotta,Rosewood,Oat',
  mono: 'Slate,Olive,Teal,Amber,Steel,Violet,Gold,Rust,Rose,Grey',
};
/** The colours to pick from, with the names they have in this theme. */
export const colorsIn = (tint) => { const n = NAMES[tint]?.split(','); return n ? COLORS.map(([c], i) => [c, n[i]]) : COLORS; };
const CATS = ['Work', 'Personal', 'Health', 'Social', 'Study'].map((name, i) => ({ id: name.toLowerCase(), name, c: COLORS[i][0] }));
// The colours of the calendar's first days, and what they are now. The five it came with go to the five it comes with.
const WERE = ['#b693ff', '#82c5ff', '#86f0a2', '#ffe07a', '#ff9e8c', '#8cefff', '#ff94b8', '#ffb866', '#d2f26b', '#d5d8e0'], NOW = [0, 4, 2, 6, 7, 4, 8, 3, 1, 9];
function colorOf({ id, c }) {
  if (COLORS.some(([v]) => v === c)) return c;
  const was = WERE.indexOf(c), first = CATS.findIndex((x) => x.id === id);
  return was < 0 ? COLORS[0][0] : was === first ? CATS[first].c : COLORS[NOW[was]][0];
}
function cleanCats(l) {
  const out = l.filter((c, i) => l.findIndex((x) => x.id === c.id) === i).slice(0, 12).map((c) => ({ id: c.id, name: str(c.name, 40).trim() || 'Category', c: colorOf(c) }));
  return out.length ? out : CATS.map((c) => ({ ...c }));
}
// What an event is probably about, until you pick a category for it.
const ABOUT = [
  ['health', /\b(gym|run(ning)?|yoga|work ?out|training|doctor|dentist|physio|therapy|walk|swim(ming)?|football|cricket|tennis|badminton|cycling|pilates|check-?up|haircut|massage)\b/i],
  ['social', /\b(lunch|dinner|breakfast|brunch|coffee|drinks|party|birthday|wedding|movie|concert|date|friends?|family|mum|mom|dad|trip|holiday|festival)\b/i],
  ['study', /\b(class|lecture|exam|test|quiz|study|course|lesson|homework|tutorial|tuition|seminar|library|piano|guitar|practice|revision)\b/i],
  ['work', /\b(stand-?up|meet(ing)?|review|sprint|sync|client|interview|demo|deadline|office|work|project|retro|planning|presentation|design|1:1|catch-?up|webinar|team|launch|shoot|edit(ing)?)\b/i],
];
/** The category of an event: the one picked for it, or a guess from its name. it: { title, cat?, kind? } */
export function catOf(plan, it) {
  const by = (id) => id && plan.cats.find((c) => c.id === id);
  return by(it.cat) || (it.kind === 'linked' && by(plan.tags[it.title.toLowerCase().slice(0, 200)])) || by(ABOUT.find(([id, words]) => by(id) && words.test(it.title))?.[0]) || by('personal') || plan.cats[0];
}
/** The colour of an event: its own, or its category's. */
export const tintOf = (plan, it) => it.c || catOf(plan, it).c;

// An emoji is the start of an event's name, so it's there wherever the name is.
const EMO = /^((?:\p{RI}\p{RI}|\p{Extended_Pictographic}(?:\uFE0F|\p{EMod})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{EMod})?)*))\s*/u;
/** '🏃 Run' → ['🏃', 'Run'] */
export function splitEmoji(title) { const m = EMO.exec(title); return m ? [m[1], title.slice(m[0].length)] : ['', title]; }
const FITS = [
  [/\b(run(ning)?|jog)\b/i, '🏃👟💨'], [/\b(gym|work ?out|training|lift(ing)?)\b/i, '💪🏋️🔥'], [/\b(yoga|pilates|meditat\w*|stretch\w*|breathe)\b/i, '🧘🌿✨'], [/\b(cycl\w*|bike|ride)\b/i, '🚴⛰️'], [/\bswim\w*/i, '🏊🌊'],
  [/\b(football|soccer)\b/i, '⚽🥅'], [/\bcricket\b/i, '🏏🏆'], [/\b(tennis|badminton)\b/i, '🎾🏸'], [/\bbasketball\b/i, '🏀'], [/\bwalk\w*/i, '🚶🌳🐕'],
  [/\b(doctor|dentist|check-?up|physio|hospital|clinic)\b/i, '🩺🦷💊'], [/\b(haircut|salon|barber|massage|spa)\b/i, '💇💆'],
  [/\bcoffee|chai|tea\b/i, '☕🍵🥐'], [/\b(lunch|dinner|brunch|breakfast|food|eat)\b/i, '🍽️🍜🍕'], [/\b(drinks?|party|bar)\b/i, '🥂🎉🪩'], [/\bbirthday\b/i, '🎂🎁🎈'], [/\b(wedding|anniversary|date)\b/i, '💍💐❤️'],
  [/\b(movie|film|cinema|netflix)\b/i, '🎬🍿'], [/\b(concert|music|gig|piano|guitar|practice)\b/i, '🎵🎸🎹'], [/\bgam(e|es|ing)\b/i, '🎮🎲'],
  [/\b(trip|holiday|vacation|travel|beach)\b/i, '🏝️🧳🗺️'], [/\b(flight|fly|airport)\b/i, '✈️🧳'], [/\b(train|bus|drive|car)\b/i, '🚆🚗'],
  [/\b(meet\w*|sync|stand-?up|catch-?up|1:1|team)\b/i, '👋💬🧑‍💻'], [/\b(call|phone|zoom|interview)\b/i, '📞🎙️'], [/\b(review|deadline|report|planning|plan)\b/i, '📋✅⏰'], [/\b(launch|demo|release|sprint)\b/i, '🚀🎯'], [/\b(design|draw|paint|art)\b/i, '🎨✏️'], [/\b(cod(e|ing)|build|bug|dev)\b/i, '💻🐛'], [/\b(shoot|video|photo|edit(ing)?|record\w*)\b/i, '🎥📸'],
  [/\b(class|lecture|school|exam|test|study|course|lesson|homework|quiz)\b/i, '📚✏️🎓'], [/\b(read\w*|book|library)\b/i, '📖📚'], [/\b(water|drink|hydrat\w*)\b/i, '💧🥤'], [/\b(journal\w*|write|writing|diary)\b/i, '📝✍️📔'], [/\b(vitamins?|medicines?|pills?|supplements?)\b/i, '💊🌿'], [/\b(phone|screen|social media|instagram)\b/i, '📵🌙'], [/\b(steps|10k)\b/i, '👟🚶'], [/\b(cook\w*|salad|fruit|protein)\b/i, '🥗🍳'], [/\b(sav(e|ing)|money|budget)\b/i, '💰🐷'], [/\b(sugar|smok\w*|junk)\b/i, '🚫🍬'], [/\b(wake|morning)\b/i, '🌅☀️'], [/\b(shop\w*|groceries|market|buy)\b/i, '🛒🛍️'], [/\b(clean\w*|laundry|chores?)\b/i, '🧹🧺'], [/\b(pay|bill|bank|tax\w*|rent)\b/i, '💸🏦'], [/\b(family|mum|mom|dad|home)\b/i, '🏡❤️'], [/\b(dog|cat|vet|pet)\b/i, '🐶🐱'], [/\b(sleep|nap|rest)\b/i, '😴🌙'],
];
const USUAL = { work: '💼💻📋🎯🚀', health: '💪🏃🧘🥗💊', social: '🎉☕🍽️🥂❤️', study: '📚✏️🎓🧠📝', '': '✨📌🎉☕❤️🔥⭐' };
const chars = (s) => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);
/** A handful of emojis that suit a name, the closest first. */
export function emojisFor(title, cat = '', n = 7) {
  return [...new Set([...FITS.filter(([words]) => words.test(title)).flatMap(([, e]) => chars(e)), ...chars(USUAL[cat] || ''), ...chars(USUAL[''])])].slice(0, n);
}
export function cleanPlan(v) {
  const list = (k) => (obj(v) && Array.isArray(v[k]) ? v[k] : []).filter((x) => obj(x) && goodId(x.id));
  return {
    events: list('events').filter((e) => isDay(e.day)).slice(0, 5000).map((e) => ({
      id: e.id, title: str(e.title, 200) || 'Event', day: e.day, end: isDay(e.end) && e.end > e.day && !isTime(e.time) ? e.end : '',
      time: isTime(e.time) ? e.time : '', to: isTime(e.time) && isTime(e.to) && e.to > e.time ? e.to : '',
      repeat: REPEATS.some(([r]) => r === e.repeat) ? e.repeat : '', skip: (Array.isArray(e.skip) ? e.skip : []).filter(isDay).slice(-400),
      place: str(e.place, 200), note: str(e.note, 2000), cat: goodId(e.cat) ? e.cat : '', c: COLORS.some(([c]) => c === e.c) ? e.c : '',
    })),
    cats: cleanCats(list('cats')),
    tags: Object.fromEntries(Object.entries(obj(v) && obj(v.tags) ? v.tags : {}).filter(([t, id]) => t && t.length <= 200 && goodId(id)).slice(-500)), // a connected calendar's events by name → category
    habits: list('habits').slice(0, 60).map((h) => {
      const days = (Array.isArray(h.days) ? h.days : []).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
      return { id: h.id, name: str(h.name, 80) || 'Habit', ...(typeof h.e === 'string' && h.e ? { e: h.e.slice(0, 16) } : {}), ...(COLORS.some(([c]) => c === h.c) ? { c: h.c } : {}), ...(['m', 'a', 'e'].includes(h.w) ? { w: h.w } : {}), days: days.length ? [...new Set(days)] : [0, 1, 2, 3, 4, 5, 6], done: Object.fromEntries(Object.keys(obj(h.done) ? h.done : {}).filter(isDay).sort().slice(-800).map((d) => [d, 1])) };
    }),
    remind: REMIND.some(([m]) => m === v?.remind) ? v.remind : null, // minutes before an event
    dump: list('dump').filter((x) => str(x.t, 300).trim()).slice(-300).map((x) => ({ id: x.id, t: str(x.t, 300) })), // the brain dump
    weeks: Object.fromEntries(Object.entries(obj(v) && obj(v.weeks) ? v.weeks : {}).filter(([d, w]) => isDay(d) && obj(w) && (w.good || w.next)).sort().slice(-520).map(([d, w]) => [d, { good: str(w.good, 2000), next: str(w.next, 140) }])),
    year: list('year').slice(0, 300).map((g) => {
      const of = Math.min(99999, Math.max(1, Math.round(+g.of) || 1));
      return { id: g.id, t: str(g.t, 120) || 'Goal', y: Number.isInteger(g.y) ? g.y : new Date().getFullYear(), of, n: Math.min(of, Math.max(0, Math.round(+g.n) || 0)),
        ...(typeof g.e === 'string' && g.e ? { e: g.e.slice(0, 16) } : {}), ...(COLORS.some(([c]) => c === g.c) ? { c: g.c } : {}), ...(isDay(g.by) ? { by: g.by } : {}), ...(isDay(g.s) ? { s: g.s } : {}), ...(str(g.note, 600) ? { note: str(g.note, 600) } : {}),
        ...(Array.isArray(g.steps) && g.steps.length ? { steps: g.steps.filter((x) => obj(x) && goodId(x.id) && str(x.t, 120)).slice(0, 30).map((x) => ({ id: x.id, t: str(x.t, 120), ok: !!x.ok })) } : {}) };
    }),
  };
}
export const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great'];
export function cleanJournal(v) {
  const days = {};
  for (const [k, e] of Object.entries(obj(v) && obj(v.days) ? v.days : {})) {
    if (!isDay(k) || !obj(e)) continue;
    const i = cleanItems(e.i, 60), t = str(e.t, 50000), m = Number.isInteger(e.m) && e.m >= 1 && e.m <= 5 ? e.m : 0;
    if (t.trim() || m || i.length) days[k] = { t, m, ...(i.length ? { i } : {}) };
  }
  return { days };
}
/** What the planner itself remembers (state.planner): what it shows, and widget data no widget holds. */
export const CARDS = ['week', 'brain', 'goals', 'habits', 'water', 'pomodoro', 'sleep', 'supps', 'reading', 'journal', 'dayring', 'countdown', 'spending', 'notes', 'scripts', 'meeting', 'forecast', 'worldclock', 'coffee', 'candle', 'breathe', 'year', 'copy', 'capture', 'pet'];
/** The planner's themes. Their gradients and colours are in gradients.css. */
export const TINTS = [['lavender', 'Lavender'], ['pink', 'Pink'], ['meadow', 'Meadow'], ['mist', 'Sky'], ['cafe', 'Café'], ['aurora', 'Aurora'], ['mocha', 'Mocha'], ['mono', 'Mono']];
const WAS = { forest: 'aurora', ocean: 'mist', lagoon: 'mist', plum: 'cafe', dusk: 'cafe', sunset: 'cafe', olive: 'meadow', iris: 'meadow', graphite: 'mocha' }; // names from before
/** What can be hidden at the top right; search stays. */
export const TOOLS = ['next', 'timer', 'day', 'pics', 'theme', 'tint'];
export const PAGES = ['calendar', 'board', 'focus', 'habits', 'health', 'content', 'journal', 'money', 'goals'];
export const SHARED = ['goals', 'water', 'pomodoro', 'sleep', 'supps', 'reading', 'dayring', 'countdown', 'spending', 'notes', 'year', 'candle', 'breathe', 'calendar', 'habits', 'journal', 'meeting', 'forecast', 'worldclock', 'coffee', 'copy', 'capture', 'pet'];
/** How big a widget on Today can be: across x down, the first one is how it starts. Today's own two are bigger. */
const SIZES = { week: ['4x1', '4x2'], brain: ['2x2', '2x1'], ...Object.fromEntries(['goals', 'habits', 'notes', 'scripts', 'spending', 'supps', 'copy', 'pet', 'forecast', 'dayring', 'worldclock'].map((k) => [k, ['1x1', '2x1', '2x2']])), meeting: ['2x1', '1x1'], year: ['2x1', '1x1'] };
export const sizesOf = (type) => SIZES[type] || ['1x1', '2x1'];
const START = ['week', 'brain', 'goals', 'habits', 'water', 'pomodoro', 'sleep', 'journal'], FIRST_START = 'goals,habits,water,pomodoro';
export function cleanPlanner(v) {
  const p = obj(v) ? v : {};
  // Before version 4 a widget was small or wide, and there was no week or brain dump.
  const was = p.v >= 4 && obj(p.size) ? p.size : Object.fromEntries((Array.isArray(p.wide) ? p.wide : []).map((k) => [k, '2x1']));
  const some = (list, from, otherwise) => (Array.isArray(list) ? [...new Set(list)].filter((x) => from.includes(x)) : otherwise);
  return {
    on: !!p.on, seen: !!p.seen, asked: !!p.asked || !!p.name, v: 4, name: str(p.name, 40), theme: ['dark', 'auto'].includes(p.theme) ? p.theme : 'light', tint: TINTS.some(([k]) => k === p.tint) ? p.tint : WAS[p.tint] || 'lavender',
    first: [0, 1, 6].includes(p.first) ? p.first : null,
    size: Object.fromEntries(Object.entries(was).filter(([k, z]) => CARDS.includes(k) && sizesOf(k).includes(z))),
    cards: !(p.v >= 2) && String(p.cards) === FIRST_START ? START : p.v >= 4 || !Array.isArray(p.cards) ? some(p.cards, CARDS, START) : [...new Set(['week', 'brain', ...some(p.cards, CARDS, START)])], hide: some(p.hide, PAGES, []), view: ['day', 'month', 'list'].includes(p.view) ? p.view : 'week', cal: { n: Number.isInteger(p.cal?.n) && p.cal.n >= 1 && p.cal.n <= 7 ? p.cal.n : 5, work: !!p.cal?.work, tall: !!p.cal?.tall, big: ['all', 'time'].includes(p.cal?.big) ? p.cal.big : '', mute: (Array.isArray(p.cal?.mute) ? p.cal.mute : []).filter(goodId).slice(0, 40) }, posts: ['week', 'month'].includes(p.posts) ? p.posts : 'stages', postsSmall: !!p.postsSmall, paper: ['dots', 'lines', 'plain'].includes(p.paper) ? p.paper : 'grid',
    say: str(p.say, 60), turn: !!p.turn, turned: str(p.turned, 10), start: [...PAGES, 'last'].includes(p.start) ? p.start : 'today', last: PAGES.includes(p.last) ? p.last : 'today', tools: some(p.tools, TOOLS, []), // tools: what's hidden at the top right
    bar: p.bar !== false, pics: p.pics !== false, wide: p.v >= 4 && p.wide === true, apps: p.apps !== false,
    order: p.v >= 3 ? some(p.order, PAGES, []) : [], // an order from before the pages were rearranged is dropped
    // where each widget was put on Today, per layout ("how many across:how wide the day is"): { '6:2': { brain: [2, 3] } }, row and column
    spots: Object.fromEntries(Object.entries(obj(p.spots) ? p.spots : {}).filter(([k, m]) => /^\d+:\d+$/.test(k) && obj(m)).slice(-12).map(([k, m]) => [k, Object.fromEntries(Object.entries(m).filter(([t, at]) => CARDS.includes(t) && Array.isArray(at) && at.length === 2 && at.every((n) => Number.isInteger(n) && n > 0 && n < 100)))])),
    off: some(p.off, ['posts', 'bills', 'counts', 'late'], []),
    use: Object.fromEntries(Object.entries(obj(p.use) ? p.use : {}).filter(([k, id]) => SHARED.includes(k) && typeof id === 'string')),
    kept: Object.fromEntries(Object.entries(obj(p.kept) ? p.kept : {}).filter(([k, w]) => SHARED.includes(k) && obj(w) && obj(w.data)).map(([k, w]) => [k, { id: `kept-${k}`, type: k, data: w.data }])),
  };
}

/* ---------------- events ---------------- */
/** Is an event on this day? */
export function isOn(e, day) {
  if (day < e.day || e.skip?.includes(day)) return false;
  if (!e.repeat) return day === e.day || (!!e.end && day <= e.end);
  const a = dateOf(e.day), b = dateOf(day);
  const lastDay = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), date = Math.min(a.getDate(), lastDay) === b.getDate(); // the 31st is the 30th in April
  return { day: () => true, weekday: () => b.getDay() > 0 && b.getDay() < 6, week: () => a.getDay() === b.getDay(), month: () => date, year: () => date && a.getMonth() === b.getMonth() }[e.repeat]();
}
export const eventsOn = (plan, day) => plan.events.filter((e) => isOn(e, day)).sort((a, b) => a.time.localeCompare(b.time));
/** The planner's events on a day, the way the Events widget lists a calendar's. */
export const asCalendar = (plan, day) => eventsOn(plan, day).map((e) => ({
  title: e.title, loc: e.place, who: '', url: '', own: true, allDay: !e.time,
  start: dateOf(day, e.time), end: e.time ? dateOf(day, e.to || timeOf(Math.min(1439, mins(e.time) + 60))) : dateOf(addDays(day, 1)),
}));

/** Side by side when they overlap: each gets a lane, and how many lanes its group has. Items: { start, end } in minutes. */
export function lanes(items) {
  const out = new Map();
  let group = [], end = -1;
  const close = () => { const n = Math.max(0, ...group.map((g) => out.get(g).lane + 1)); for (const g of group) out.get(g).of = n; group = []; };
  for (const it of [...items].sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (it.start >= end) { close(); end = -1; }
    const busy = group.filter((g) => g.end > it.start).map((g) => out.get(g).lane);
    let lane = 0; while (busy.includes(lane)) lane++;
    out.set(it, { lane, of: 1 }); group.push(it); end = Math.max(end, it.end);
  }
  close();
  return out;
}

/** What lasts all day, a list for each day, as bars: { it, from, len, row }. The same thing on days in a row is one bar. */
export function spans(days) {
  const out = [], rows = [];
  days.forEach((list, i) => {
    for (const it of list) {
      const on = it.kind !== 'task' && out.find((b) => b.it.key === it.key && b.from + b.len === i);
      if (on) on.len++; else out.push({ it, from: i, len: 1, row: 0 });
    }
  });
  for (const b of out.sort((a, c) => a.from - c.from || c.len - a.len)) {
    let r = 0; while (rows[r]?.some((x) => x.from < b.from + b.len && b.from < x.from + x.len)) r++;
    b.row = r; (rows[r] ||= []).push(b);
  }
  return out;
}

/* ---------------- weeks ---------------- */
export function weekStart(set = null) {
  if (set != null) return set;
  try { const l = new Intl.Locale(navigator.language); return (l.getWeekInfo?.() || l.weekInfo).firstDay % 7; } catch { return 1; }
}
export const weekOf = (day, first) => { const s = addDays(day, -((dateOf(day).getDay() - first + 7) % 7)); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };

/* ---------------- habits ---------------- */
export const isDue = (h, day) => h.days.includes(dateOf(day).getDay());
/** Days in a row, counting only the days it's planned for. Today doesn't break it until it's over. */
export function streak(h, today = ymd()) {
  let n = 0, day = today;
  if (!h.done[day]) day = addDays(day, -1);
  for (let i = 0; i < 800; i++, day = addDays(day, -1)) {
    if (h.done[day]) n++; else if (isDue(h, day)) break;
  }
  return n;
}
/** The most days in a row there have been. */
export function bestRun(h, today = ymd()) {
  const all = Object.keys(h.done).sort();
  let best = 0, n = 0;
  for (let d = all[0]; d && d <= today; d = addDays(d, 1)) { if (h.done[d]) best = Math.max(best, ++n); else if (isDue(h, d) && d < today) n = 0; }
  return best;
}
/** A habit's emoji, words and colour: the ones picked, or what fits its name and place in the list. */
const OWN = [[/\b(water|hydrat\w*)\b/i, '💧'], [/\b(phone|screen|scroll\w*|social media|instagram)\b/i, '📵']]; // what these are about as a habit
export function habitLook(h, i = 0) {
  const [own, words] = splitEmoji(h.name), about = ABOUT.find(([, re]) => re.test(h.name))?.[0] || '';
  return { e: h.e || own || OWN.find(([re]) => re.test(h.name))?.[1] || emojisFor(h.name, about, 1)[0], name: words || h.name, c: h.c || COLORS[[2, 3, 4, 5, 6, 7, 1, 8, 0][i % 9]][0] };
}
/** "Read 12 books" → a year goal counted to 12. */
/** How far a goal is, 0 to 1: its count, or its steps when it's done or not done. */
export const goalPart = (g) => (g.n >= g.of ? 1 : g.of === 1 && g.steps?.length ? Math.min(0.99, g.steps.filter((x) => x.ok).length / g.steps.length) : g.n / g.of);
/** Where an even pace would have it today, 0 to 1: from the day it was added (or 1 January) to its last day. */
export function goalPace(g, today = ymd()) {
  const from = g.s && g.s.slice(0, 4) === String(g.y) ? g.s : `${g.y}-01-01`, to = g.by || `${g.y}-12-31`, all = (dateOf(to) - dateOf(from)) / 864e5;
  return all <= 0 ? 1 : Math.min(1, Math.max(0, (dateOf(today) - dateOf(from)) / 864e5 / all));
}
export function readGoal(text, y) {
  const m = text.match(/(?:^|\s)(\d{1,5})(?=\s+\p{L})/u), n = m ? +m[1] : 1;
  return { id: uid(), t: text[0].toUpperCase() + text.slice(1, 120), y, of: n > 1 && !(n >= 1900 && n <= 2100) ? n : 1, n: 0 };
}

/* ---------------- typing a plan: "gym at 8, call Sam tomorrow" ---------------- */
const CLOCK = '(\\d{1,2})(?::([0-5]\\d))?\\s*(am|pm)?';
/** One plan out of some words: { kind: 'event' | 'task', title, day, time, to, repeat, pri, list, told }. */
function readOne(text, lists, now) {
  let s = text.replace(/\s+/g, ' ').trim(), to = '', len = 0;
  const range = s.match(new RegExp(`(?:^|\\s)(from\\s+)?${CLOCK}\\s*(?:-|–|to|until)\\s*${CLOCK}(?=$|\\s)`, 'i'));
  if (range && (range[1] || range[3] || range[4] || range[6] || range[7] || range.index + range[0].length === s.length)) {
    const at = (h, m, ap) => (h > (ap ? 12 : 23) ? NaN : ((+h % (ap ? 12 : 24)) + (ap?.toLowerCase() === 'pm' ? 12 : 0)) * 60 + (+m || 0));
    const bare = !range[4] && !range[7], late = bare && +range[2] < 7 && +range[5] <= 12 ? 'pm' : undefined; // "gym 5-6" is in the evening
    const b = at(range[5], range[6], range[7] || late);
    let a = at(range[2], range[3], range[4] || range[7] || late);
    if (!range[4] && range[7] && a >= b) a -= 720; // "9-1pm" starts in the morning
    if (a >= 0 && b > a) { to = timeOf(b); s = `${s.slice(0, range.index)} ${timeOf(a)} ${s.slice(range.index + range[0].length)}`.trim(); }
  }
  // "at 8" with no am or pm: the next 8 to come round, or the likelier one on another day
  const bareAt = !to && s.match(/(?:^|\s)at (\d{1,2})(?=$|[\s,.])(?!\s*(?:am|pm|:))/i);
  const lasts = s.match(/(?:^|\s)for (\d{1,3}(?:\.5)?) ?(minutes?|mins?|m|hours?|hrs?|h)(?=$|[\s,.])/i);
  if (bareAt && +bareAt[1] < 24) {
    let h = +bareAt[1];
    if (h >= 1 && h < 7) h += 12;
    else if (h < 12 && !parseTask(s, lists, { now }).due && h * 60 <= now.getHours() * 60 + now.getMinutes() && (h + 12) * 60 > now.getHours() * 60 + now.getMinutes()) h += 12;
    s = s.replace(bareAt[0], ` at ${pad(h)}:00`).trim();
  }
  const without = lasts ? s.replace(lasts[0], ' ').replace(/\s+/g, ' ').trim() : s;
  let t = parseTask(without, lists, { now });
  if (lasts && t.time) len = Math.round(+lasts[1] * (/^h/i.test(lasts[2]) ? 60 : 1)); else if (lasts) t = parseTask(s, lists, { now });
  if (t.time && !to && len) to = mins(t.time) + len < 1440 ? timeOf(mins(t.time) + len) : '23:59';
  const title = t.text.replace(/^[,.\s]+|[,.\s]+$/g, '') || text.trim();
  return { kind: t.time ? 'event' : 'task', title: title[0].toUpperCase() + title.slice(1), day: t.due || '', time: t.time || '', to: t.time && to > t.time ? to : '', repeat: t.repeat || '', pri: t.pri || 0, list: t.list || '', told: t.found.length > 0 };
}
/** Everything in what was typed. Commas split it only when each part says when, so "buy milk, eggs" stays one. */
export function readPlan(text, { lists = [], now = new Date() } = {}) {
  if (!text.trim()) return [];
  const parts = text.split(/,(?!\d)|;|\n/).map((x) => x.trim()).filter(Boolean).map((x) => readOne(x, lists, now));
  return parts.length > 1 && parts.every((p) => p.told) ? parts.slice(0, 12) : [readOne(text, lists, now)];
}

/* ---------------- journal ---------------- */
const MARKS = { dot: '• ', tick: '☐ ', done: '☑ ' };
/** A line of the journal: [its kind ('', dot, tick or done), its words]. typed: also from "- ", "* ", "[] " and "[x] ". */
export function readLine(line, typed = false) {
  const kept = line.match(/^([•☐☑])(?: |$)/);
  if (kept) return [{ '•': 'dot', '☐': 'tick', '☑': 'done' }[kept[1]], line.slice(kept[0].length)];
  const m = typed && line.match(/^\s*(?:[-*] )?\[( ?|x)\] |^\s*[-*] /i);
  return m ? [m[1] === undefined ? 'dot' : /x/i.test(m[1]) ? 'done' : 'tick', line.slice(m[0].length)] : ['', line];
}
export const writeLine = (type, words) => (MARKS[type] || '') + words;
/** Everything written on a day, also on its pictures and notes. */
export const journalWords = (e) => [e.t, ...(e.i || []).map((x) => x.text || '')].filter(Boolean).join(' ');
const ASK = ['What made today good?', 'What’s on your mind?', 'What did you learn today?', 'Who are you thankful for?', 'What would make tomorrow better?', 'What felt hard today?', 'What are you looking forward to?', 'What did you do for yourself?', 'What do you want more of this week?', 'What made you laugh?', 'What are you proud of?', 'What can you let go of?', 'Where did your time go today?', 'What’s one small win?'];
export const askFor = (day) => ASK[Math.floor(dateOf(day).getTime() / 86400000 + 1) % ASK.length];

/**
 * Where Today's cards go. items: [{ w, h, at: [r, c] }] in order; cols across; the day is `day` wide and `tall` rows high at the top left.
 * A card with `at` lies there, wherever that is; if another has that place already, in the nearest one that's free. The
 * others take the first place they fit in. `first`: the index of the one that chooses before all others (it's being dragged).
 * Gives [{ r, c, w, h }], counted from 1, with the "Add widget" place as the last one.
 */
export function placeCards(items, { cols, day, tall = 2, first = -1 }) {
  const full = [], out = [];
  const fits = (r, c, w, h) => { if (r < 1 || c < 1 || c + w - 1 > cols) return false; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (full[y]?.[x]) return false; return true; };
  const fill = (r, c, w, h) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) (full[y] ||= [])[x] = true; };
  const put = (i, r, c) => { const { w, h } = all[i]; fill(r, c, w, h); out[i] = { r, c, w, h }; };
  const all = [...items, { w: 1, h: 1 }];
  fill(1, 1, day, tall);
  const near = (i) => {
    const { w, h, at: [r0, c0] } = all[i]; let best = null;
    for (let r = 1; r <= Math.max(full.length, r0) + 1; r++) for (let c = 1; c + w - 1 <= cols; c++) {
      const far = Math.hypot(r - r0, c - c0); if ((!best || far < best[0]) && fits(r, c, w, h)) best = [far, r, c];
    }
    put(i, best[1], best[2]);
  };
  if (all[first]?.at) near(first);
  const kept = all.map((_, i) => i).filter((i) => all[i].at && !out[i]);
  for (const i of kept) { const { w, h, at: [r, c] } = all[i]; if (fits(r, c, w, h)) put(i, r, c); }
  for (const i of kept) if (!out[i]) near(i);
  all.forEach(({ w, h }, i) => { for (let r = 1; !out[i]; r++) for (let c = 1; c + w - 1 <= cols; c++) if (fits(r, c, w, h)) { put(i, r, c); break; } });
  return out;
}
/** The same as CSS says it. */
export const areaOf = ({ r, c, w, h }) => `${r} / ${c} / span ${h} / span ${w}`;
