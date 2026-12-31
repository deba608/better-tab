import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanBoards, curveOf, edgeOf, bendTo, PIC_KEY, isLight, setGround, startBoard, STARTS } from '../js/board-core.js';

test('a vision board: junk is dropped, there is always one board', () => {
  for (const v of [null, 5, {}, { list: [] }, { list: [{ id: '<b>' }] }]) assert.equal(cleanBoards(v).list.length, 1);
  const b = cleanBoards({ list: [{ id: 'a', name: 'Year', items: [
    { id: 'n', kind: 'note', text: 'hi', color: 'red;}', x: 'a', w: 9e9 }, { id: 'p', kind: 'photo' }, { id: 'q', kind: 'photo', pic: 'x-1', ar: 1.5 },
    { id: 'z', kind: 'script' }, { id: '"><img>', kind: 'note' }, { id: 's', kind: 'sticker', s: '🌊' }],
  links: [{ id: 'l', a: 'n', b: 'q', arrow: 'none' }, { id: 'm', a: 'n', b: 'gone' }, { id: 'o', a: 'n', b: 'n' }] }] }).list[0];
  assert.deepEqual(b.items.map((x) => x.id), ['n', 'q', 's']);
  assert.deepEqual([b.items[0].color, b.items[0].x, b.items[0].w], ['white', 0, 3000]);
  assert.deepEqual(b.links.map((l) => [l.id, l.arrow]), [['l', 'none']]);
  assert.deepEqual(cleanBoards({ list: [b] }).list[0], b);
  assert.ok(PIC_KEY.test('pic:ab-1') && !PIC_KEY.test('pic:../x'));
});

test('a connector starts and ends at the edges, with the heads asked for', () => {
  const a = { cx: 0, cy: 0, w: 100, h: 60, r: 0 }, b = { cx: 400, cy: 0, w: 100, h: 60, r: 0 };
  assert.deepEqual(edgeOf(a, 400, 0, 10).map(Math.round), [60, 0]);
  assert.deepEqual(edgeOf({ ...a, r: 90 }, 400, 0, 10).map(Math.round), [40, 0]);
  assert.equal(curveOf(a, b, 0, 'none').heads, '');
  assert.equal(curveOf(a, b, 0, 'end').heads.split('M').length - 1, 2);
  assert.equal(curveOf(a, b, 0, 'both').heads.split('M').length - 1, 4);
  assert.equal(bendTo(a, b, 200, 2), 0);
  assert.equal(bendTo(a, b, 200, 80), 0.2);
});

test('a board has a colour, and words on it stay readable', () => {
  const b = cleanBoards({ list: [{ id: 'a', bg: 'url(x)', pat: 'x', items: [{ id: 't', kind: 'text', text: 'hi' }, { id: 'n', kind: 'note', text: 'n' }] }] }).list[0];
  assert.deepEqual([b.bg, b.pat], ['', 'dots']);
  setGround(b, '#ffffff'); setGround(b, '#ffffff');
  assert.deepEqual([b.items[0].color, b.items[1].color], ['dark', 'white']);
  setGround(b, '#1f3157'); assert.equal(b.items[0].color, 'white');
  assert.ok(isLight('#cfe4fb') && !isLight('#7a7bb8') && !isLight(''));
  assert.deepEqual(cleanBoards({ list: [b] }).list[0], b);
});
test('boards to start from are well-formed', () => {
  let n = 0;
  for (const [k] of STARTS) { const b = startBoard(k, () => `i${n++}`); assert.deepEqual(cleanBoards({ list: [b] }).list[0], b); }
});
