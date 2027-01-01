// Planner mode's rules (js/planner-core.js): reading what's typed, repeats, streaks, and tidying saved data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readPlan, isOn, eventsOn, streak, lanes, weekOf, readGoal, cleanPlan, cleanJournal, cleanPlanner, sizesOf, eventAlerts, spans, catOf, readLine, writeLine, journalWords, TINTS } from '../js/planner-core.js';

const now = new Date(2026, 11, 29, 16, 0); // a Tuesday
const read = (t) => readPlan(t, { now }).map((p) => [p.kind, p.title, p.day, p.time, p.to]);

test('a typed line becomes events and tasks', () => {
  assert.deepEqual(read('gym at 8'), [['event', 'Gym', '2026-12-29', '20:00', '']]);
  assert.deepEqual(read('team call tomorrow 3pm to 4pm, buy milk today'), [['event', 'Team call', '2026-12-30', '15:00', '16:00'], ['task', 'Buy milk', '2026-12-29', '', '']]);
  assert.deepEqual(read('buy milk, eggs'), [['task', 'Buy milk, eggs', '', '', '']]);
  assert.deepEqual(read('   '), []);
});
test('repeating events: skipped days, and the 31st in shorter months', () => {
  const e = { id: 'a', title: 'Rent', day: '2026-12-31', time: '', repeat: 'month', skip: ['2027-01-31'] };
  assert.equal(isOn(e, '2027-01-31'), false);
  assert.equal(isOn(e, '2027-02-28'), true);
  assert.equal(isOn(e, '2027-02-27'), false);
  assert.equal(isOn(e, '2026-11-30'), false);
  assert.equal(eventsOn({ events: [{ ...e, repeat: '', skip: [], end: '2027-01-02' }] }, '2027-01-01').length, 1);
});
test('days in a row count only the days a habit is for, and today can still be done', () => {
  const h = { days: [1, 2, 3, 4, 5], done: { '2026-12-24': 1, '2026-12-25': 1, '2026-12-28': 1 } };
  assert.equal(streak(h, '2026-12-29'), 3);
  h.done['2026-12-29'] = 1;
  assert.equal(streak(h, '2026-12-29'), 4);
  assert.equal(streak(h, '2026-12-31'), 0);
});
test('events at the same time sit side by side', () => {
  const a = { start: 60, end: 120 }, b = { start: 90, end: 150 }, c = { start: 150, end: 200 }, at = lanes([a, b, c]);
  assert.deepEqual([at.get(a), at.get(b), at.get(c)], [{ lane: 0, of: 2 }, { lane: 1, of: 2 }, { lane: 0, of: 1 }]);
});
test('weeks and goals', () => {
  assert.deepEqual([weekOf('2026-12-29', 1)[0], weekOf('2026-12-29', 0)[0], weekOf('2027-01-03', 1)[6]], ['2026-12-28', '2026-12-27', '2027-01-03']);
  assert.equal(readGoal('read 12 books', 2026).of, 12);
  assert.equal(readGoal('Finish 2026 taxes', 2026).of, 1);
});
test('damaged data is tidied, and good data is unchanged', () => {
  assert.deepEqual({ ...cleanPlan(null), cats: 5 }, { events: [], cats: 5, tags: {}, habits: [], remind: null, dump: [], weeks: {}, year: [] });
  const good = cleanPlan({ events: [{ id: 'a', title: 'Gym', day: '2026-12-29', time: '20:00', to: '21:00' }], habits: [{ id: 'h', name: 'Read', days: [1], done: { '2026-12-28': 1 } }], year: [{ id: 'y', t: 'Run', y: 2026, of: 1, n: 0 }] });
  assert.deepEqual(cleanPlan(good), good);
  assert.equal(cleanPlan({ events: [{ id: '"><img>', day: '2026-12-29' }, { id: 'b', day: '2026-02-31' }] }).events.length, 0);
  assert.deepEqual(cleanJournal({ days: { '2026-12-29': { t: 'Hi', m: 9 }, x: { t: 'no' }, '2026-12-28': { t: ' ' } } }), { days: { '2026-12-29': { t: 'Hi', m: 0 } } });
  const p = cleanPlanner({ cards: ['goals', 'nope'], kept: { water: { data: { ml: 1 } }, bad: { data: {} } } });
  assert.deepEqual([p.cards, Object.keys(p.kept), p.on], [['week', 'brain', 'goals'], ['water'], false]);
  assert.equal(cleanPlanner().cards.length, 8);
  assert.equal(cleanPlanner({ cards: ['goals', 'habits', 'water', 'pomodoro'] }).cards.length, 8); // the first planner's own four
  assert.deepEqual(cleanPlanner({ v: 4, cards: ['goals', 'habits', 'water', 'pomodoro'] }).cards.length, 4);
  assert.deepEqual(cleanPlanner({ v: 3, cards: ['goals', 'water'], wide: ['goals', 'nope'] }).size, { goals: '2x1' }); // wide ones stay wide
  assert.deepEqual(cleanPlanner({ v: 4, cards: [], size: { week: '4x2', water: '4x2' } }), { ...cleanPlanner({ v: 4, cards: [] }), size: { week: '4x2' } }); // an empty page stays empty
  assert.deepEqual([sizesOf('week')[0], sizesOf('water')[0]], ['4x1', '1x1']);
  assert.deepEqual(cleanPlan({ dump: [{ id: 'a', t: 'Call mum' }, { id: 'b', t: ' ' }, { t: 'no id' }] }).dump, [{ id: 'a', t: 'Call mum' }]);
});

test('event reminders: at the right moment, once, and never for old ones', () => {
  const at = (d, t) => +new Date(`${d}T${t}:00`), p = cleanPlan({ remind: 10, events: [{ id: 'a', title: 'Gym', day: '2027-01-04', time: '08:00', repeat: 'day' }, { id: 'b', title: 'Trip', day: '2027-01-05' }] });
  const now = eventAlerts(p, at('2027-01-05', '07:40'), at('2027-01-05', '07:50'));
  assert.deepEqual(now.due.map((e) => [e.id, e.day]), [['a', '2027-01-05']]);
  assert.equal(now.next, at('2027-01-06', '07:50'));
  assert.equal(eventAlerts(p, at('2027-01-05', '07:50'), at('2027-01-05', '08:30')).due.length, 0);
  assert.equal(eventAlerts(p, at('2027-01-04', '09:00'), at('2027-01-05', '12:00')).due.length, 0);
  assert.deepEqual(eventAlerts(cleanPlan({ ...p, remind: 7 }), 0, 1), { due: [], next: Infinity });
});
test('planner settings: junk falls back, the order keeps only pages', () => {
  const p = cleanPlanner({ v: 3, theme: 5, order: ['money', 'money', 'x', 'calendar'], off: ['bills', 'y'] });
  assert.deepEqual([p.theme, p.bar, p.apps, p.order, p.off], ['light', true, true, ['money', 'calendar'], ['bills']]);
});

test('categories: picked, remembered for a connected calendar, or guessed', () => {
  const p = cleanPlan({ tags: { 'mystery block': 'study' } }), of = (title, x = {}) => catOf(p, { title, ...x }).id;
  assert.deepEqual([of('Gym'), of('Sprint review'), of('Lunch with Sam'), of('Buy paint'), of('Gym', { cat: 'work' }), of('Gym', { cat: 'gone' })], ['health', 'work', 'social', 'personal', 'work', 'health']);
  assert.deepEqual([of('Mystery block', { kind: 'linked' }), of('Mystery block')], ['study', 'personal']);
  const q = cleanPlan({ cats: [{ id: 'a', name: ' ', c: 'red' }, { id: 'a', name: 'Twice' }] });
  assert.deepEqual(q.cats, [{ id: 'a', name: 'Category', c: '#7a7bb8' }]);
  assert.equal(catOf(q, { title: 'Gym' }).id, 'a');
});
test('all-day things on days in a row are one bar', () => {
  const a = { key: 'a' }, b = { key: 'b' }, bars = spans([[b], [a, b], [a], [], [a]]);
  assert.deepEqual(bars.map((x) => [x.it.key, x.from, x.len, x.row]), [['b', 0, 2, 0], ['a', 1, 2, 1], ['a', 4, 1, 0]]);
});
test('older saves open the calendar by the hour', () => {
  assert.deepEqual([cleanPlanner({ view: 'hours' }).view, cleanPlanner({ view: 'month' }).view, cleanPlanner({}).cal], ['week', 'month', { n: 5, work: false, tall: false, big: '', mute: [] }]);
});
test('the first colours of the calendar become the new ones', () => {
  const { cats } = cleanPlan({ cats: [{ id: 'work', name: 'Work', c: '#b693ff' }, { id: 'personal', name: 'Home', c: '#82c5ff' }, { id: 'x', name: 'X', c: '#82c5ff' }, { id: 'y', name: 'Y', c: '#ffd3a3' }] });
  assert.deepEqual(cats.map((c) => c.c), ['#7a7bb8', '#d0f96c', '#a9d4fb', '#ffd3a3']);
});

test('an emoji at the start of a name, and which ones suit it', async () => {
  const { splitEmoji, emojisFor, tintOf } = await import('../js/planner-core.js');
  assert.deepEqual(splitEmoji('🏃 Run'), ['🏃', 'Run']);
  assert.deepEqual(splitEmoji('🧑‍💻Code'), ['🧑‍💻', 'Code']);
  assert.deepEqual(splitEmoji('3 things'), ['', '3 things']);
  assert.equal(emojisFor('Birthday party')[0], '🥂');
  assert.equal(new Set(emojisFor('Gym', 'health')).size, 7);
  const p = cleanPlan({ events: [{ id: 'a', title: 'Gym', day: '2027-01-01', c: '#ffe27a' }, { id: 'b', title: 'Gym', day: '2027-01-01', c: 'red' }] });
  assert.equal(p.events[1].c, '');
  assert.equal(tintOf(p, p.events[0]), '#ffe27a');
  assert.equal(tintOf(p, p.events[1]), p.cats.find((c) => c.id === 'health').c);
});

test('how many days the calendar shows', () => {
  assert.deepEqual([1, 7, 8, 0, 'x'].map((n) => cleanPlanner({ cal: { n } }).cal.n), [1, 7, 5, 5, 5]);
});

test('a day in the journal keeps its lists and what lies on it', () => {
  assert.deepEqual(['☐ Milk', '☑ Eggs', '• Bread', '- not typed', ''].map((l) => readLine(l)), [['tick', 'Milk'], ['done', 'Eggs'], ['dot', 'Bread'], ['', '- not typed'], ['', '']]);
  assert.deepEqual(['- a', '[] b', '[ ] b', '- [x] c', '-5 degrees', '* d'].map((l) => readLine(l, true)[0]), ['dot', 'tick', 'tick', 'done', '', 'dot']);
  for (const l of ['☐ Milk', '☑ ', '• x', 'plain']) assert.equal(writeLine(...readLine(l)), l);
  const pic = { id: 'a', kind: 'photo', pic: 'p1', ar: 1.5, frame: 'print', text: 'Lake', x: 600, y: 200, w: 200, r: 2, z: 1 };
  const { days } = cleanJournal({ days: { '2026-12-30': { t: '', m: 0, i: [pic, { kind: 'photo', id: 'b' }] }, '2026-12-29': { t: 'old words', m: 3 }, '2026-12-28': { t: ' ', i: [] } } });
  assert.deepEqual(days['2026-12-30'].i, [pic]);
  assert.deepEqual(days['2026-12-29'], { t: 'old words', m: 3 });
  assert.equal(days['2026-12-28'], undefined);
  assert.equal(journalWords(days['2026-12-30']), 'Lake');
});

test('the planner has seven themes, each with its own gradient', async () => {
  const css = (await import('node:fs')).readFileSync(new URL('../gradients.css', import.meta.url), 'utf8');
  assert.equal(TINTS.length, 7);
  for (const [k] of TINTS) { assert.match(css, new RegExp(`\\[data-tint="${k}"\\]`)); assert.equal(cleanPlanner({ tint: k }).tint, k); }
  assert.equal(cleanPlanner({ tint: 'nope' }).tint, 'lavender');
  assert.equal(cleanPlanner({}).tint, 'lavender');
  assert.equal(cleanPlanner({ tint: 'ocean' }).tint, 'mist'); // names from before
  assert.equal(cleanPlanner({ tint: 'olive' }).tint, 'meadow');
  assert.equal(cleanPlanner({ tint: 'cafe' }).tint, 'lavender'); // gone
  for (const v of ['--bg-l', '--bg-d', '--t-glass']) assert.equal(css.match(new RegExp(`^  ${v}: `, 'gm')).length, 7);
});

test('habits keep their colour, emoji and time of day, and know their best run', async () => {
  const { cleanPlan, bestRun, habitLook } = await import('../js/planner-core.js');
  const done = Object.fromEntries(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06'].map((d) => [d, 1]));
  const [h] = cleanPlan({ habits: [{ id: 'a', name: 'Drink water', days: [0, 1, 2, 3, 4, 5, 6], done, c: '#a9d4fb', w: 'm', x: 'no' }] }).habits;
  assert.equal(h.c, '#a9d4fb'); assert.equal(h.w, 'm'); assert.equal(bestRun(h, '2026-12-08'), 3);
  assert.equal(habitLook({ name: 'Drink water' }).e, '💧'); assert.equal(habitLook({ name: 'No phone in bed' }).e, '📵');
  assert.deepEqual(habitLook({ name: '🎸 Guitar' }, 1).name, 'Guitar');
});

test('goals keep their steps and last day, and know how far they should be', async () => {
  const { cleanPlan, goalPart, goalPace } = await import('../js/planner-core.js');
  const [a, b] = cleanPlan({ year: [
    { id: 'a', t: 'Move', y: 2026, of: 1, n: 0, by: '2026-12-31', steps: [{ id: 's1', t: 'Pack', ok: 1 }, { id: 's2', t: 'Go' }, { t: 'no id' }] },
    { id: 'b', t: 'Read', y: 2026, of: 12, n: 3, by: 'soon' }] }).year;
  assert.equal(a.steps.length, 2); assert.equal(goalPart(a), 0.5); assert.equal(goalPart(b), 0.25); assert.equal(b.by, undefined);
  assert.equal(goalPace(b, '2026-01-01'), 0); assert.equal(goalPace(b, '2026-12-31'), 1); assert.ok(Math.abs(goalPace(b, '2026-07-02') - 0.5) < 0.01);
});

test('a card on Today lies where it was put, and none lie on each other', async () => {
  const { placeCards, cleanPlanner } = await import('../js/planner-core.js');
  const sets = [[[4, 1], [2, 2], [1, 1], [1, 1], [1, 1], [1, 1]], [[4, 1], [2, 2]], [[2, 2], [2, 2], [2, 2], [1, 2], [1, 1]], [], [[1, 2], [2, 1], [4, 2], [1, 1]]];
  for (const set of sets) for (const [cols, day] of [[2, 2], [4, 4], [4, 2], [4, 3], [6, 2], [6, 3], [8, 2]]) for (const spots of [[], [[2, 3], [1, 3], [9, 9], [2, 3]]]) for (const first of [-1, 0]) {
    const most = day === cols ? cols : Math.max(2, cols - day), items = set.map(([w, h], i) => ({ w: Math.min(w, most), h, at: spots[i] })), at = placeCards(items, { cols, day, first }), used = new Set();
    assert.equal(at.length, set.length + 1);
    for (const p of [{ r: 1, c: 1, w: day, h: 2 }, ...at]) for (let r = p.r; r < p.r + p.h; r++) for (let c = p.c; c < p.c + p.w; c++) { assert.ok(c <= cols && !used.has(`${r} ${c}`)); used.add(`${r} ${c}`); }
  }
  // a big one half in sight, the day as wide as half, and the one in hand goes first
  const big = placeCards([{ w: 1, h: 1, at: [2, 4] }, { w: 2, h: 2, at: [2, 4] }], { cols: 6, day: 2, first: 1 });
  assert.deepEqual(big[1], { r: 2, c: 4, w: 2, h: 2 }); assert.deepEqual([Math.abs(big[0].r - 2) + Math.abs(big[0].c - 4)], [1]);
  assert.deepEqual(cleanPlanner({ v: 4, spots: { '6:2:s': { brain: [1, 3] }, '6:2': { brain: [2, 3], nope: [1, 1], water: [0, 1] }, x: {} } }).spots, { '6:2:s': { brain: [1, 3] }, '6:2': { brain: [2, 3] } });
});
