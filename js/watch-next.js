// Keep watching: finds the episode after the one you finished, so its card can offer it.
// Used by the new tab page only, and only for a finished episode.
//
// Each finder gets the finished record → { ep: { season, episode, episodeTitle, url, poster,
// duration } }, { ep: null } when there's none yet, { ep: null, movie: true }, or null to try
// again next time without saving anything. It throws when the answer can't be read.

/* ---------- Prime Video ---------- */
// Prime Video's show page carries its episode list as data (the same in every language):
//   atf.state.self / seasons        the season the page is about, and links to the others
//   btf.state.episodeList           episode ids on this page, 24 at a time, with tokens for the rest
//   btf.state.self / detail.detail  each episode's link, number and title

const LIMIT = 12000; // ms per request

export const FINISHED = 0.95;
/** Watched to the end, or Prime Video already moved on to the next episode (see watch-prime.js). */
export const isFinished = (rec) => !!rec && (rec.done === true || rec.position / rec.duration >= FINISHED);

const AGAIN = 12 * 60 * 60 * 1000;      // new episodes come out weekly: look again twice a day
const AFTER_ERROR = 10 * 60 * 1000;
/** Time to look (again) for the episode after this finished one? */
export function shouldLook(rec, now = Date.now()) {
  const n = rec?.next;
  if (!n) return true;
  if (n.ep || n.movie) return false;
  return now - n.at > (n.failed ? AFTER_ERROR : AGAIN);
}

/** The show page's data, or null when the page isn't what we expect. */
export function parsePage(html) {
  for (const m of String(html).matchAll(/<script\b[^>]*\btype="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!m[1].includes('"episodeList"')) continue;
    let body;
    try { body = JSON.parse(m[1])?.init?.preparations?.body; } catch { continue; }
    const top = body?.atf?.state, list = body?.btf?.state;
    if (!top || !list) continue;
    const season = top.self?.[top.pageTitleId];
    return {
      titleId: top.pageTitleId,
      season: season?.titleType === 'season' ? season.sequenceNumber : null,
      seasons: (top.seasons?.[top.pageTitleId] || []).map((s) => ({ number: s.sequenceNumber, link: s.seasonLink })),
      episodes: (list.episodeList?.cardTitleIds || []).map((id) => episode(list.self?.[id], list.detail?.detail?.[id])).filter(Boolean),
      pages: (list.episodeList?.actions?.episodePages || []).map(pageRange).filter(Boolean),
    };
  }
  return null;
}

function episode(self, detail) {
  const number = detail?.episodeNumber ?? self?.sequenceNumber;
  if (!self?.link || !Number.isInteger(number)) return null;
  return {
    number, link: self.link, id: self.compactGTI || '', out: self.isLaunched !== false,
    title: String(detail?.title || '').slice(0, 80), duration: Number(detail?.duration) || 0,
    poster: detail?.images?.covershot || detail?.images?.packshot || '',
  };
}

// "Episodes 25-48" → { from: 25, to: 48, token }
function pageRange(p) {
  const n = (p?.text?.string || '').match(/\d+/g)?.map(Number);
  return n && p.token ? { from: n[0], to: n[n.length - 1], token: p.token } : null;
}

async function get(url, accept, credentials = 'include') {
  const r = await fetch(url, { credentials, headers: { accept }, signal: AbortSignal.timeout(LIMIT) });
  if (!r.ok) throw new Error(`The site answered ${r.status}`);
  return r.text();
}

export async function nextOnPrime(rec, load = get) {
  const at = new URL(rec.url);
  const link = (l) => { const u = new URL(l, at); return u.origin === at.origin ? u : null; };
  const open = async (url) => {
    const page = parsePage(await load(url.href, 'text/html'));
    if (!page) throw new Error('No episode data on the page');
    return page;
  };

  let page = await open(at);
  if (!page.episodes.length) return { ep: null, movie: true };

  // When one episode plays into the next the address can stay behind, so the season and number
  // the player showed come first. The address is used when the player gave no number.
  let number = Number.isInteger(rec.episode) ? rec.episode : null;
  if (number === null) {
    number = page.episodes.find((e) => e.id && at.pathname.includes(e.id))?.number ?? null;
    if (number === null) return { ep: null };
  } else if (rec.season && page.season && rec.season !== page.season) {
    const url = link(page.seasons.find((s) => s.number === rec.season)?.link || 'about:blank');
    if (!url) return { ep: null };
    page = await open(url);
  }

  let next = page.episodes.find((e) => e.number === number + 1);
  if (!next) { // long seasons: the episode may be on a later part of the list
    const part = page.pages.find((p) => p.from <= number + 1 && number + 1 <= p.to);
    if (part) {
      const url = new URL(at.pathname.replace(/\/(?:detail|dp)\/.*$/i, '') + '/api/getDetailWidgets', at);
      url.searchParams.set('titleID', page.titleId);
      url.searchParams.set('isTvodOnRow', '');
      // Tokens go in percent-encoded once more, as Prime Video's own page sends them.
      url.searchParams.set('widgets', JSON.stringify([{ widgetType: 'EpisodeList', widgetToken: encodeURIComponent(part.token) }]));
      const more = JSON.parse(await load(url.href, 'application/json'))?.widgets?.episodeList?.episodes || [];
      next = more.map((e) => episode(e.self, e.detail)).find((e) => e?.number === number + 1);
    }
  }
  if (!next) { // last one of the season: the first of the next season
    const later = page.seasons.filter((s) => page.season && s.number > page.season).sort((a, b) => a.number - b.number)[0];
    const url = later && link(later.link);
    if (url) {
      page = await open(url);
      next = page.episodes.filter((e) => e.number > 0).sort((a, b) => a.number - b.number)[0];
    }
  }
  const url = next?.out && link(next.link);
  if (!url) return { ep: null };
  return {
    ep: {
      season: page.season ?? rec.season ?? null, episode: next.number, episodeTitle: next.title,
      url: url.origin + url.pathname, poster: rec.poster || next.poster, duration: next.duration,
    },
  };
}

/* ---------- Netflix ---------- */
// Netflix's public page for a show (opened signed out, by any of its episode ids) lists the first
// ten episodes of every season, newest first for some shows. For longer seasons the signed-in
// site's own episode list is used.

/** The show on Netflix's public page: { title, seasons: [{ number, more, newestFirst, episodes }] }, or null for a movie. */
export function parseNetflix(html) {
  // The data is JavaScript with \x20-style escapes: make it JSON, then cut out each "videos" list.
  const text = String(html).replace(/\\(?:x([0-9a-f]{2})|[^])/gi, (all, hex) => (hex ? '\\u00' + hex : all));
  for (let i = text.indexOf('"videos":['); i >= 0; i = text.indexOf('"videos":[', i + 1)) {
    let list;
    try { list = JSON.parse(cutList(text, i + 9)); } catch { continue; }
    const show = list.find((v) => v?.seasons?.edges);
    if (!show) continue;
    const seasons = show.seasons.edges.map(({ node }, n) => {
      const episodes = (node?.episodes?.edges || []).map((e) => e.node).filter((e) => e?.videoId && Number.isInteger(e.number))
        .map((e) => ({ id: e.videoId, number: e.number, title: e.title || '', duration: e.runtimeSec || 0, poster: e.merchStill300?.url || '' }));
      return {
        number: Number(String(node?.numberLabelV2 || '').match(/\d+/)?.[0]) || n + 1,
        more: !!node?.episodes?.pageInfo?.hasNextPage,
        newestFirst: episodes.length > 1 && episodes[0].number > episodes[episodes.length - 1].number,
        episodes: episodes.sort((a, b) => a.number - b.number),
      };
    });
    return { title: show.title || '', seasons: seasons.sort((a, b) => a.number - b.number) };
  }
  return null;
}

// The [...] starting at `from`, skipping brackets inside strings.
function cutList(text, from) {
  for (let i = from, depth = 0, quoted = false; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === '[' || c === '{') depth++;
    else if ((c === ']' || c === '}') && --depth === 0) return text.slice(from, i + 1);
  }
  return '';
}

/** The next episode, null when there's none, or undefined when the list is too short to tell. */
export function afterOnNetflix(show, id) {
  const at = show.seasons.findIndex((s) => s.episodes.some((e) => e.id === id));
  if (at < 0) return undefined;
  const season = show.seasons[at], all = season.episodes;
  const i = all.findIndex((e) => e.id === id);
  if (all[i + 1]) return { season: season.number, ...all[i + 1] };
  if (season.more && !season.newestFirst) return undefined;
  const later = show.seasons[at + 1];
  if (!later) return null;
  const first = later.episodes[0];
  return first?.number === 1 ? { season: later.number, ...first } : undefined;
}

export async function nextOnNetflix(rec, load = get) {
  const id = Number(new URL(rec.url).pathname.match(/\/watch\/(\d+)/)?.[1]);
  if (!id) return { ep: null, movie: true };
  const site = 'https://www.netflix.com';
  let show = null, next;
  try {
    const html = await load(`${site}/title/${id}`, 'text/html', 'omit');
    show = parseNetflix(html);
    if (!show && /"__typename":"Movie"/.test(html)) return { ep: null, movie: true };
    if (show) next = afterOnNetflix(show, id);
  } catch { /* not on the public site: ask the signed-in one */ }
  if (next === undefined) {
    const { video } = JSON.parse(await load(`${site}/nq/website/memberapi/release/metadata?movieid=${id}`, 'application/json'));
    if (video?.type === 'movie') return { ep: null, movie: true };
    if (!Array.isArray(video?.seasons)) throw new Error('No episode list');
    show = {
      title: video.title || '',
      seasons: video.seasons.map((s) => ({
        number: s.seq, more: false, newestFirst: false,
        episodes: (s.episodes || []).map((e) => ({ id: e.episodeId || e.id, number: e.seq, title: e.title || '', duration: e.runtime || 0, poster: '' })).sort((a, b) => a.number - b.number),
      })).sort((a, b) => a.number - b.number),
    };
    next = afterOnNetflix(show, id);
    if (next === undefined) throw new Error('Episode not in the list');
  }
  if (!next) return { ep: null };
  return {
    ep: {
      ...(rec.title === 'Netflix' && show.title ? { title: show.title } : {}), // its name was never on screen
      season: next.season, episode: next.number, episodeTitle: next.title.slice(0, 80),
      url: `${site}/watch/${next.id}`, poster: rec.poster || next.poster, duration: next.duration,
    },
  };
}

/* ---------- JioHotstar ---------- */
// JioHotstar only gives its episode lists to its own pages, so the next episode comes from the
// episode cards seen there (kept by watch-hotstar.js). If its card was never seen but the player
// had a Next Episode button, the card opens the show's page. Without that button it was the newest
// episode; one that came out since is offered once its card has been seen.
export async function nextOnHotstar(rec, readCards) {
  if (!rec.show) return null;
  const cards = Object.entries(await readCards() || {}).filter(([, c]) => c.show === rec.show && c.path);
  const find = (s, e) => cards.find(([, c]) => c.season === s && c.episode === e);
  const hit = Number.isInteger(rec.episode) && rec.season
    && (find(rec.season, rec.episode + 1) || (rec.hasNext === false && find(rec.season + 1, 1)));
  const at = new URL(rec.url);
  if (hit) {
    const c = hit[1];
    return { ep: { season: c.season, episode: c.episode, episodeTitle: (c.title || '').slice(0, 80), url: at.origin + c.path, poster: c.img || rec.poster, duration: 0 } };
  }
  if (!rec.hasNext) return null;
  const page = at.pathname.match(/^.*?\/shows\/[^/]+\/\d+/)?.[0];
  return page ? { ep: { season: null, episode: null, episodeTitle: '', sub: '', url: at.origin + page, poster: rec.poster, duration: 0 } } : null;
}
