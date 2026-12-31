import test from 'node:test';
import assert from 'node:assert/strict';
import { VIBES, nextVibe, newPost, laneOf, laneTo, dayIn, cleanContent, stageTo, inStage, pace, board, nextColor, TURN, saying, captionOf } from '../js/content-core.js';

test('content: junk is dropped, posted ones know when', () => {
  assert.deepEqual(cleanContent(null), { list: [], sets: [], vibes: VIBES.map(([id, name, c]) => ({ id, name, c })), days: {}, last: { on: ['instagram'], kind: 'short' }, aim: 3, ideas: 5, stock: 3 });
  const { list } = cleanContent({ list: [{ id: 'a', title: 'A', stage: 'nope', on: ['x', 'x', 'myspace'], day: '2027-13-40', steps: [{ id: 's', t: 'Film', ok: 1 }, { t: 'no id' }] }, { id: 'b', title: ' ' }, { id: 'c', title: 'C', stage: 'posted', day: '2027-01-02' }] });
  assert.deepEqual(list.map((p) => [p.id, p.stage, p.on.join(), p.day, p.posted]), [['a', 'idea', 'x', '', ''], ['c', 'posted', '', '2027-01-02', '2027-01-02']]);
  assert.deepEqual(list[0].steps, [{ id: 's', t: 'Film', ok: true }]);
  assert.deepEqual(cleanContent({ list }).list, list);
});
test('content: stages, order and the weekly aim', () => {
  assert.deepEqual(stageTo({ day: '', posted: '' }, 'posted', '2027-01-06'), { stage: 'posted', posted: '2027-01-06' });
  assert.deepEqual(stageTo({ day: 'x', posted: 'x' }, 'make'), { stage: 'make', posted: '' });
  const l = [{ id: 1, stage: 'make', day: '' }, { id: 2, stage: 'make', day: '2027-01-09' }, { id: 3, stage: 'make', day: '2027-01-08' }, { id: 4, stage: 'idea', day: '' }];
  assert.deepEqual(inStage(l, 'make').map((p) => p.id), [3, 2, 1]);
  const out = (posted) => ({ posted });
  assert.deepEqual(pace({ aim: 1, list: [out('2027-01-06'), out('2026-12-30'), out('2026-12-10')] }, '2027-01-06', 1), { now: 1, run: 2 });
  assert.deepEqual(pace({ aim: 2, list: [out('2027-01-06')] }, '2027-01-06', 1), { now: 1, run: 0 });
});
test('content: how long a script takes, and what a caption has room for', () => {
  assert.deepEqual(saying('one two '.repeat(150)), { words: 300, time: '2:00' });
  assert.deepEqual(captionOf({ caption: 'Hi 🌊', tags: '#sea', on: ['youtube', 'x', 'blog'] }), { text: 'Hi 🌊\n\n#sea', used: 10, room: 280, name: 'X' });
});
test('content: the boxes on top', () => {
  const p = (stage, v) => ({ stage, day: '', time: '', posted: '', made: '2026-11-01', ...v });
  const c = { aim: 15, ideas: 5, stock: 3, list: [p('posted', { posted: '2027-01-04' }), p('posted', { posted: '2027-01-05' }), p('posted', { posted: '2026-12-29' }), p('ready', { day: '2027-01-07', time: '18:00' }), p('ready', { day: '2027-01-07', time: '09:00', made: '2027-01-06' }), p('make', { day: '2027-01-02' }), p('ready', {})] };
  const g = board(c, '2027-01-06', 1);
  assert.deepEqual([g.now, g.togo, g.left, g.aDay, g.ideas, g.ready, g.lasts, g.weeks], [2, 13, 5, 3, 1, 3, 1, [0, 0, 0, 0, 0, 0, 1, 2]]);
  assert.equal(cleanContent({ aim: 15, ideas: 99 }).aim, 15); assert.equal(cleanContent({ aim: 15, ideas: 99 }).ideas, 5);
});
test('content: every post has its own colour and keeps it', () => {
  const list = [];
  for (let i = 0; i < 9; i++) list.push({ id: `p${i}`, title: 'x', c: nextColor(list) });
  assert.equal(new Set(list.slice(0, 8).map((p) => p.c)).size, 8); assert.equal(list[8].c, list[0].c);
  assert.deepEqual(cleanContent({ list }).list.map((p) => p.c), list.map((p) => p.c));
  assert.deepEqual(cleanContent({ list: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B', c: 'red' }, { id: 'c', title: 'C', c: '#dcdce8' }] }).list.map((p) => p.c), [TURN[0], TURN[1], '#dcdce8']);
});

test('content: a week has what is for a day and what went out', () => {
  const t = '2026-12-31', idea = { stage: 'idea', posted: '', day: '2026-12-30' };
  assert.equal(laneOf(idea), 'idea'); assert.equal(laneOf({ stage: 'make' }), 'idea');
  assert.deepEqual(laneTo(idea, 'idea', '2027-01-01', t), { stage: 'idea', posted: '', day: '2027-01-01' });
  assert.equal(laneTo({ stage: 'posted' }, 'idea', t, t).stage, 'ready');
  assert.deepEqual(laneTo(idea, 'posted', '2026-12-30', t), { stage: 'posted', posted: '2026-12-30', day: '2026-12-30' });
  assert.equal(laneTo(idea, 'posted', '2027-01-02', t).posted, t); // not later than today
  assert.equal(dayIn({ stage: 'posted', posted: t, day: '2026-12-29' }), t);
});
test('content: vibes for a day', () => {
  const c = cleanContent({ vibes: [{ id: 'a', name: 'Funny', c: '#ffe27a' }, { id: 'b', name: ' ' }, { id: 'd', name: 'Odd', c: 'red' }], days: { '2026-12-31': 'a', '2027-01-01': 'gone', junk: 'a' } });
  assert.deepEqual(c.vibes.map((v) => v.id), ['a', 'd']); assert.deepEqual(c.days, { '2026-12-31': 'a' });
  assert.deepEqual(cleanContent({ vibes: [] }).vibes, []); // all deleted: they don't come back
  assert.ok(!VIBES.some((v) => v[2] === nextVibe(cleanContent(null).vibes)));
});
test('content: a new post starts with what was picked last', () => {
  assert.deepEqual(cleanContent({ list: [{ id: 'a', title: 'A', on: ['x'] }, { id: 'b', title: 'B' }] }).last, { on: ['x'], kind: 'short' });
  const last = { on: ['youtube'], kind: 'video' }, p = newPost({ title: 'A' }, [], cleanContent({ last }).last);
  assert.deepEqual([p.on, p.kind], [['youtube'], 'video']); p.on.push('x'); assert.equal(last.on.length, 1);
  assert.deepEqual(cleanContent({ last: { on: [], kind: 'text' } }).last, { on: [], kind: 'text' });
});
