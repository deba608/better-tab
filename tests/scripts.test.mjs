import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanScripts, mainOf, nameOf, nextNumber, isBlank, inGroup, titleOf, toAdopt, adopt, isAdopted, pieces, linkToken, briefText, siteOf, topOf, putInOrder } from '../js/scripts-core.js';
import { cleanContent } from '../js/content-core.js';

const links = (t) => pieces(t).filter((p) => p.url).map((p) => p.url);

test('scripts: junk is dropped, and every script has a version', () => {
  assert.deepEqual(cleanScripts(null), { list: [], brief: true });
  const { list } = cleanScripts({ list: [{ id: 'c', stage: 'done' }, { id: 'a', stage: 'x', use: 'gone', pics: ['p1', 'p1', '../x'] }, { id: 'a' }, { title: 'no id' }, { id: 'b', use: 'v2', v: [{ id: 'v1', n: 1, t: 'One' }, { id: 'v2', n: 2, t: 'Two' }, { id: 'v2' }, null] }] });
  assert.deepEqual(list.map((s) => [s.id, s.stage, s.use, s.v.length, s.pics.length]), [['c', 'done', '', 1, 0], ['a', 'draft', '', 1, 1], ['b', 'draft', 'v2', 2, 0]]);
  assert.deepEqual(cleanScripts({ list }).list, list);
});
test('scripts: the newest version is used until another is picked', () => {
  const s = { use: '', v: [{ id: 'a', n: 1, name: '' }, { id: 'c', n: 3, name: 'Short cut' }] };
  assert.equal(nameOf(mainOf(s)), 'Short cut'); assert.equal(nameOf(mainOf({ ...s, use: 'a' })), 'V1'); assert.equal(nextNumber(s), 4);
});
test('scripts: groups, names and empty ones', () => {
  const s = (v) => ({ title: '', brief: '', post: '', pics: [], stage: 'draft', use: '', at: 1, v: [{ id: 'v1', n: 1, t: '' }], ...v });
  assert.ok(isBlank(s())); assert.ok(!isBlank(s({ brief: 'x' }))); assert.ok(!isBlank(s({ pics: ['a'] }))); assert.ok(!isBlank(s({ post: 'p' })));
  assert.equal(titleOf(s({ v: [{ id: 'v1', n: 1, t: 'Hello there\nmore' }] })), 'Hello there');
  assert.equal(titleOf(s({ title: 'Mine' }), { title: 'The post' }), 'The post');
  assert.equal(titleOf(s({ brief: '[Brand doc](https://a.co/x) first' })), 'Brand doc first');
  assert.deepEqual(inGroup([s({ at: 1 }), s({ at: 5 }), s({ stage: 'ready', at: 9 })], 'draft').map((x) => x.at), [5, 1]);
});
test('scripts: what posts kept themselves moves over once, and nothing is lost', () => {
  const { list } = cleanContent({ list: [{ id: 'p1', title: 'One', stage: 'make', script: 'Say this', links: 'https://a.co/x', made: '2026-12-01' }, { id: 'p2', title: 'Two' }, { id: 'p3', title: 'Three', stage: 'posted', script: 'Old words' }] });
  const d = cleanScripts(null), old = toAdopt(list);
  assert.deepEqual(old.map((p) => p.id), ['p1', 'p3']);
  adopt(d, old); adopt(d, old);
  assert.deepEqual(d.list.map((s) => [s.post, s.stage, s.v.length, s.v[0].t, s.brief]), [['p1', 'ready', 1, 'Say this', 'https://a.co/x'], ['p3', 'done', 1, 'Old words', '']]);
  assert.ok(old.every((p) => isAdopted(cleanScripts(d), p)));
  // An older backup brings other words for the same post: they become a version of their own.
  adopt(d, [{ ...old[0], script: 'Say that' }]);
  assert.deepEqual(d.list[0].v.map((v) => v.t), ['Say this', 'Say that']);
  assert.ok(!isAdopted({ list: [] }, old[0]));
  // No room left for another version: it stays in the post.
  const full = { list: [{ ...d.list[0], v: Array.from({ length: 30 }, (_, i) => ({ id: `v${i}`, n: i + 1, name: '', t: `${i}` })) }] };
  adopt(full, [old[0]]); assert.equal(full.list[0].v.length, 30); assert.ok(!isAdopted(full, old[0]));
});
test('briefs: links are found without the sentence around them', () => {
  assert.deepEqual(links('See https://youtu.be/a1, (https://a.co/b) and www.foo.com/x_(y). Not http://localhost or javascript:alert(1)'), ['https://youtu.be/a1', 'https://a.co/b', 'https://www.foo.com/x_(y)']);
  assert.deepEqual(pieces('[Brand doc](https://a.co/x) ok').map((p) => p.label || p.t), ['Brand doc', ' ok']);
  assert.deepEqual(links('[bad](javascript:alert(1))'), []);
  assert.equal(linkToken('Brand [doc]', 'https://a.co/x(1)'), '[Brand doc](https://a.co/x%281%29)'); assert.equal(linkToken('https://a.co/x', 'https://a.co/x'), 'https://a.co/x');
  for (const t of ['a https://a.co/x, b', '[A](https://a.co) [B](https://b.co)\n\nwww.c.com', '']) assert.equal(pieces(t).map((p) => p.t ?? p.raw).join(''), t);
  assert.equal(briefText('Read [the doc](https://a.co/x)'), 'Read the doc');
  assert.deepEqual(['https://m.youtube.com/watch?v=1', 'https://in.pinterest.com/pin/1', 'https://netflix.com', 'https://twitter.com/a', 'https://pinterest.evil.example/a'].map(siteOf), ['youtube', 'pinterest', '', 'x', '']);
});

test('scripts keep the order they were dragged into', () => {
  const l = cleanScripts({ list: [{ id: 'a', at: 3 }, { id: 'b', at: 2 }, { id: 'c', at: 1 }, { id: 'x', stage: 'ready', at: 9 }, { id: 'y', stage: 'ready', at: 8, o: -2 }] }).list, ids = (k) => inGroup(l, k).map((s) => s.id).join('');
  assert.equal(ids('draft') + topOf(l, 'draft'), 'abc0');
  putInOrder(l, { draft: ['c', 'a', 'b'], ready: ['x', 'y'], nope: ['a'] });
  assert.equal(ids('draft'), 'cab');
  assert.ok(l.filter((s) => s.stage === 'ready').every((s) => s.o === 0)); // untouched: still the last one worked on first
  l.find((s) => s.id === 'b').at = 99;
  assert.equal(ids('draft'), 'cab');
  putInOrder(l, { draft: ['c', 'b'], ready: ['x', 'a', 'y'] });
  putInOrder(l, { draft: ['c', 'b'], ready: ['x', 'a', 'y'] }); // it can run twice
  assert.deepEqual([ids('draft'), ids('ready'), topOf(l, 'ready')], ['cb', 'xay', 4]);
  assert.equal(inGroup(cleanScripts({ list: l }).list, 'ready').map((s) => s.id).join(''), 'xay');
});
