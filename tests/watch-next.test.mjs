import test from 'node:test';
import assert from 'node:assert/strict';
import { nextOnPrime, nextOnNetflix, nextOnHotstar, parsePage, isFinished, shouldLook } from '../js/watch-next.js';

// A small Prime Video: two seasons, the first long enough to come in two parts.
const ep = (s, n, out = true) => ({
  self: { compactGTI: `S${s}E${n}`, link: `/detail/S${s}E${n}?ref_=x`, isLaunched: out, sequenceNumber: n, titleType: 'episode' },
  detail: { episodeNumber: n, title: `Title ${s}.${n}`, duration: 1800, images: { covershot: `https://img/${s}-${n}.jpg` } },
});
function pageFor(season, eps, parts) {
  const ids = eps.map((e) => e.self.compactGTI);
  const state = {
    atf: { state: {
      pageTitleId: 'T' + season, self: { ['T' + season]: { titleType: 'season', sequenceNumber: season } },
      seasons: { ['T' + season]: [2, 1].map((n) => ({ sequenceNumber: n, seasonLink: `/detail/SEASON${n}?ref_=x` })) },
    } },
    btf: { state: {
      self: Object.fromEntries(eps.map((e) => [e.self.compactGTI, e.self])),
      detail: { detail: Object.fromEntries(eps.map((e) => [e.self.compactGTI, e.detail])) },
      episodeList: { cardTitleIds: ids, actions: { episodePages: parts } },
    } },
  };
  return `<script type="application/json">{"other":1}</script><script type="application/json" id="d">${JSON.stringify({ init: { preparations: { body: state } } })}</script>`;
}
const S1 = pageFor(1, [ep(1, 1), ep(1, 2)], [{ text: { string: 'Episodes 1-2' }, token: 'a=' }, { text: { string: 'Folgen 3-4' }, token: 'b=' }]);
const S2 = pageFor(2, [ep(2, 1), ep(2, 2), ep(2, 3, false)], []);
const asked = [];
const load = async (url) => {
  asked.push(url);
  if (url.includes('getDetailWidgets')) return JSON.stringify({ widgets: { episodeList: { episodes: [ep(1, 3), ep(1, 4)] } } });
  if (/MOVIE/.test(url)) return pageFor(1, [], []);
  if (/BROKEN/.test(url)) return '<html></html>';
  return /SEASON2|S2E/.test(url) ? S2 : S1;
};
const after = async (path, season, episode) => (await nextOnPrime({ url: 'https://www.primevideo.com' + path, season, episode, poster: '' }, load)).ep;

test('the next episode of the same season', async () => {
  assert.deepEqual(await after('/detail/S1E1', 1, 1), {
    season: 1, episode: 2, episodeTitle: 'Title 1.2', url: 'https://www.primevideo.com/detail/S1E2', poster: 'https://img/1-2.jpg', duration: 1800,
  });
});

test('later parts of a long season, then the next season', async () => {
  assert.equal((await after('/region/eu/detail/S1E2', 1, 2)).episode, 3);
  assert.match(asked.at(-1), /^https:\/\/www\.primevideo\.com\/region\/eu\/api\/getDetailWidgets\?titleID=T1&/);
  assert.match(new URL(asked.at(-1)).searchParams.get('widgets'), /"widgetToken":"b%3D"/);
  const first = await after('/detail/S1E2', 1, 4);
  assert.deepEqual([first.season, first.episode], [2, 1]);
});

test('the episode the player showed wins over an address that stayed behind', async () => {
  assert.equal((await after('/detail/S1E1', 2, 1)).episodeTitle, 'Title 2.2');
});

test('without an episode number the address is used', async () => {
  assert.equal((await after('/detail/S1E1', null, null)).episode, 2);
  assert.equal(await after('/detail/SEASON1', null, null), null);
});

test('no next episode: not out yet, a movie, an unknown page', async () => {
  assert.equal(await after('/detail/S2E2', 2, 2), null);
  assert.deepEqual(await nextOnPrime({ url: 'https://www.primevideo.com/detail/MOVIE' }, load), { ep: null, movie: true });
  await assert.rejects(nextOnPrime({ url: 'https://www.primevideo.com/detail/BROKEN' }, load));
  assert.equal(parsePage('<script type="application/json">{"episodeList"</script>'), null);
});

test('when an episode counts as finished, and when to look again', () => {
  assert.equal(isFinished({ position: 94, duration: 100 }), false);
  assert.equal(isFinished({ position: 95, duration: 100 }), true);
  assert.equal(isFinished({ position: 90, duration: 100, done: true }), true);
  const now = 1e12, hours = (h) => now - h * 3600e3;
  assert.equal(shouldLook({}, now), true);
  assert.equal(shouldLook({ next: { at: hours(99), ep: {} } }, now), false);
  assert.equal(shouldLook({ next: { at: hours(99), ep: null, movie: true } }, now), false);
  assert.equal(shouldLook({ next: { at: hours(1), ep: null } }, now), false);
  assert.equal(shouldLook({ next: { at: hours(13), ep: null } }, now), true);
  assert.equal(shouldLook({ next: { at: hours(1), ep: null, failed: true } }, now), true);
});

/* ---------- Netflix ---------- */

const nfEps = (from, to, base) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => (from < to ? from + i : from - i))
  .map((n) => ({ node: { __typename: 'Episode', videoId: base + n, number: n, runtimeSec: 60, title: `It's [${n}]`, merchStill300: { url: 'https://img/a.jpg' } } }));
const nfSeason = (n, edges, more) => ({ node: { numberLabelV2: `Season ${n}`, episodes: { edges, pageInfo: { hasNextPage: more } } } });
const nfPage = (...seasons) => `<script>netflix.reactContext = {"videos":[{"__typename":"Movie"}],"x":{"videos":${JSON.stringify([{ __typename: 'Show', title: 'My Show', seasons: { edges: seasons } }])
  .replace(/ /g, '\\x20').replace(/'/g, '\\x27').replace(/\//g, '\\x2F')}}};</script>`;
const nf = async (id, html, meta, rec = {}) => {
  const got = [];
  const r = await nextOnNetflix({ url: `https://www.netflix.com/watch/${id}?t=1`, title: 'My Show', poster: 'p', ...rec }, async (url, accept, cred) => {
    got.push([new URL(url).pathname, cred]);
    if (url.includes('metadata')) { if (!meta) throw new Error('401'); return JSON.stringify(meta); }
    return html;
  });
  return { ...r, got };
};

test('Netflix: same season, next season, the end, and the name when it was never seen', async () => {
  const html = nfPage(nfSeason(1, nfEps(1, 3, 100), false), nfSeason(2, nfEps(1, 2, 200), false));
  const a = await nf(102, html, null, { title: 'Netflix' });
  assert.deepEqual(a.ep, { title: 'My Show', season: 1, episode: 3, episodeTitle: "It's [3]", url: 'https://www.netflix.com/watch/103', poster: 'p', duration: 60 });
  assert.deepEqual(a.got, [['/title/102', 'omit']]); // read signed out
  assert.equal((await nf(103, html)).ep.url, 'https://www.netflix.com/watch/201');
  assert.equal((await nf(202, html)).ep, null);
});

test('Netflix: shows listed newest first', async () => {
  const html = nfPage(nfSeason(2, nfEps(14, 5, 200), true), nfSeason(1, nfEps(15, 6, 100), true));
  assert.equal((await nf(207, html)).ep.episode, 8);
  assert.equal((await nf(214, html)).ep, null);
});

test("Netflix: long seasons use the signed-in site's list", async () => {
  const html = nfPage(nfSeason(1, nfEps(1, 10, 100), true), nfSeason(2, nfEps(1, 10, 200), false));
  const meta = { video: { type: 'show', title: 'My Show', seasons: [{ seq: 1, episodes: [10, 11, 12].map((n) => ({ seq: n, id: 100 + n, episodeId: 100 + n, title: 'T' + n, runtime: 9 })) }, { seq: 2, episodes: [{ seq: 1, episodeId: 201, title: 'B' }] }] } };
  assert.equal((await nf(110, html, meta)).ep.url, 'https://www.netflix.com/watch/111');
  assert.equal((await nf(112, html, meta)).ep.url, 'https://www.netflix.com/watch/201');
  await assert.rejects(nf(110, html, null));
  assert.equal((await nf(5, '<script>{"videos":[{"__typename":"Movie"}]}</script>')).movie, true);
});

/* ---------- JioHotstar ---------- */

test('JioHotstar: from the cards seen, else the show page, else nothing', async () => {
  const cards = { 1: { show: '77', season: 1, episode: 5, title: 'Five', img: 'i5', path: '/in/shows/x/77/five/1/watch' }, 2: { show: '77', season: 2, episode: 1, title: 'Two one', path: '/in/shows/x/77/s2/2/watch' }, 3: { show: '8', season: 1, episode: 6, path: '/no' } };
  const after = (o) => nextOnHotstar({ url: 'https://www.hotstar.com/in/shows/x/77/four/9/watch?a=1', show: '77', season: 1, episode: 4, hasNext: true, poster: 'p', ...o }, async () => cards);
  assert.deepEqual((await after({})).ep, { season: 1, episode: 5, episodeTitle: 'Five', url: 'https://www.hotstar.com/in/shows/x/77/five/1/watch', poster: 'i5', duration: 0 });
  assert.equal((await after({ hasNext: null })).ep.episode, 5);
  assert.equal((await after({ episode: 9, hasNext: false })).ep.episodeTitle, 'Two one');
  assert.equal((await after({ episode: 9 })).ep.url, 'https://www.hotstar.com/in/shows/x/77');
  assert.equal((await after({ season: 3 })).ep.url, 'https://www.hotstar.com/in/shows/x/77');
  assert.equal(await after({ season: 3, hasNext: null }), null);
  assert.equal((await after({ hasNext: false })).ep.episode, 5); // came out later
  assert.equal(await after({ season: 3, hasNext: false }), null);
  assert.equal(await after({ show: '' }), null);
});
