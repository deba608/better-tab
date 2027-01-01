// The rules for scripts: tidying what's saved, versions, what a brief's links look like, and bringing in what posts
// used to keep themselves. No DOM in here. The app: scripts.js. The brief: brief.js.
import { COLORS } from './planner-core.js';
import { TURN, saying } from './content-core.js';

const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const goodId = (v) => typeof v === 'string' && /^[\w-]{1,70}$/.test(v);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const when = (v) => (Number.isFinite(v) && v > 0 ? v : 0);

export const MOST = 60000, MOST_VERSIONS = 30, MOST_PICS = 24;
/** id, what the group is called, what one of them is. */
export const GROUPS = [['draft', 'Ideas', 'Idea'], ['ready', 'Writing', 'Writing'], ['done', 'Done', 'Done']]; // 'ready' is what it was first called
/** The ones still being worked on. Done ones stay out of the way: only the Scripts app has them, folded away. */
export const OPEN_GROUPS = GROUPS.filter(([k]) => k !== 'done');

/** A script: { id, title, stage, c: colour, post: the post it's for, use: the version picked ('' is the newest), at, brief, pics, v: [{ id, n, name, t, at }],
    o: its place in its group, the highest first; 0 till that group is put in an order by hand } */
export function cleanScripts(v) {
  const seen = new Set();
  const list = (Array.isArray(v?.list) ? v.list : []).filter((s) => obj(s) && goodId(s.id) && !seen.has(s.id) && seen.add(s.id)).slice(0, 3000).map((s, i) => {
    const had = new Set(), at = when(s.at);
    const versions = (Array.isArray(s.v) ? s.v : []).filter((x) => obj(x) && goodId(x.id) && !had.has(x.id) && had.add(x.id)).slice(0, MOST_VERSIONS)
      .map((x, j) => ({ id: x.id, n: Number.isInteger(x.n) && x.n > 0 ? x.n : j + 1, name: str(x.name, 40), t: str(x.t, MOST), at: when(x.at) }));
    if (!versions.length) versions.push({ id: 'v1', n: 1, name: '', t: '', at: 0 });
    return {
      id: s.id, title: str(s.title, 200), stage: GROUPS.some(([k]) => k === s.stage) ? s.stage : 'draft', c: COLORS.some(([c]) => c === s.c) ? s.c : TURN[i % TURN.length],
      post: goodId(s.post) ? s.post : '', use: versions.some((x) => x.id === s.use) ? s.use : '', at, brief: str(s.brief, MOST),
      pics: [...new Set(Array.isArray(s.pics) ? s.pics : [])].filter(goodId).slice(0, MOST_PICS), v: versions, o: Number.isInteger(s.o) && s.o > 0 ? s.o : 0,
    };
  });
  return { list, brief: v?.brief !== false }; // brief: shown beside the script
}

export const nameOf = (v) => v.name || `V${v.n}`;
/** The version a post, the widget and the lists go by: the picked one, or the newest. */
export const mainOf = (s) => s.v.find((x) => x.id === s.use) || s.v.reduce((a, b) => (b.n > a.n ? b : a));
export const nextNumber = (s) => Math.max(...s.v.map((x) => x.n)) + 1;
export const wordsIn = (s) => saying(mainOf(s).t);
/** Nothing in it, so it needn't be kept. */
export const isBlank = (s) => !s.post && !s.title.trim() && !s.brief.trim() && !s.pics.length && s.v.every((x) => !x.t.trim());
/** One group: in the order it was dragged into, or else the one worked on last first. */
export const inGroup = (list, k) => list.filter((s) => s.stage === k).sort((a, b) => (b.o || 0) - (a.o || 0) || b.at - a.at);
/** The place of one that joins a group: on top. */
export const topOf = (list, k, id = '') => { const o = Math.max(0, ...list.filter((s) => s.stage === k && s.id !== id).map((s) => s.o || 0)); return o && o + 1; };
/** Puts groups in the order given: { group: [ids] }. One dragged to another group belongs there now. A group that was already so is left alone. */
export function putInOrder(list, groups) {
  for (const [k, ids] of Object.entries(groups)) {
    if (!GROUPS.some(([x]) => x === k) || inGroup(list, k).map((s) => s.id).join() === ids.join()) continue;
    ids.forEach((id, i) => { const s = list.find((x) => x.id === id); if (s) { s.stage = k; s.o = ids.length - i; } });
  }
}
const firstWords = (t) => t.trim().split('\n')[0].slice(0, 60);
/** What it's called: its post's name when it has one, so both always say the same. */
export const titleOf = (s, post = null) => post?.title || s.title.trim() || firstWords(mainOf(s).t) || firstWords(briefText(s.brief)) || 'New script';

/* ---------------- what posts used to keep ---------------- */
export const stageOfPost = (p) => ({ idea: 'draft', posted: 'done' }[p.stage] || 'ready');
/** The script that belongs to a post, made the first time it's needed. The same post always gives the same id. */
export const scriptForPost = (p, at = Date.now()) => ({ id: `s-${p.id}`, title: p.title, stage: stageOfPost(p), c: p.c, post: p.id, use: '', at, brief: '', pics: [], v: [{ id: 'v1', n: 1, name: '', t: '', at: 0 }] }); // at 0: nobody knows when it was written
/** Posts whose script or links are still in the post itself. */
export const toAdopt = (posts) => posts.filter((p) => p.script.trim() || p.links.trim()).map((p) => ({ ...p }));
/** Puts those into `d` (the saved scripts). It can run twice: what's already there isn't added again. */
export function adopt(d, posts, at = Date.now()) {
  for (const p of posts) {
    let s = d.list.find((x) => x.post === p.id);
    if (!s) { s = scriptForPost(p, +new Date(`${p.made}T12:00`) || at); d.list.push(s); }
    const text = p.script.trim() && p.script, first = s.v[0];
    if (text && !s.v.some((x) => x.t === text)) {
      if (s.v.length === 1 && !first.t.trim()) first.t = text;
      else if (s.v.length < MOST_VERSIONS) s.v.push({ id: `p${nextNumber(s)}`, n: nextNumber(s), name: '', t: text, at: 0 });
    }
    const links = p.links.trim();
    if (links && !s.brief.includes(links)) s.brief = [s.brief.trimEnd(), links].filter(Boolean).join('\n\n').slice(0, MOST);
  }
}
/** Is everything from this post in the saved scripts? Only then is it taken out of the post. */
export const isAdopted = (d, p) => {
  const s = d.list.find((x) => x.post === p.id);
  return !!s && (!p.script.trim() || s.v.some((x) => x.t === p.script)) && (!p.links.trim() || s.brief.includes(p.links.trim()));
};

/* ---------------- links in a brief ----------------
   A brief is saved as plain text. A link is itself, or [words](link) when it was pasted with words of its own. */
const LINK = /\[([^[\]\n]{1,200})\]\((https?:\/\/[^\s()]+)\)|(?:https?:\/\/|www\.)[^\s<>"]+/gi;
const web = (u) => { try { const x = new URL(/^www\./i.test(u) ? `https://${u}` : u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : ''; } catch { return ''; } };
/** Dots, commas and brackets after a link belong to the sentence around it. */
function trim(u) {
  for (;;) {
    const c = u.at(-1), odd = (a, b) => u.split(a).length < u.split(b).length;
    if (/[.,;:!?'"*…’”]/.test(c) || (c === ')' && odd('(', ')')) || (c === ']' && odd('[', ']'))) u = u.slice(0, -1); else return u;
  }
}
/** The text in pieces: { t } or { url, label, raw: as it's saved }. */
export function pieces(text) {
  const out = []; let i = 0;
  for (const m of text.matchAll(LINK)) {
    const raw = m[2] ? m[0] : trim(m[0]), url = web(m[2] || raw);
    if (!url) continue;
    if (m.index > i) out.push({ t: text.slice(i, m.index) });
    out.push({ url, label: m[1] || linkName(url), raw });
    i = m.index + raw.length;
  }
  if (i < text.length) out.push({ t: text.slice(i) });
  return out;
}
/** A link short enough to read: "youtube.com/watch?v=a1b2". */
export function linkName(url) {
  const u = new URL(url); let rest = `${u.pathname}${u.search}`;
  try { rest = decodeURIComponent(rest); } catch { /* as it is */ }
  const s = `${u.hostname.replace(/^www\./, '')}${rest.replace(/\/$/, '')}`;
  return s.length > 38 ? `${s.slice(0, 37)}…` : s;
}
/** How a link with its own words is saved. */
export function linkToken(label, url) {
  const u = web(url), name = label.replace(/[[\]\s]+/g, ' ').trim().slice(0, 200);
  if (!u) return label;
  return !name || web(name) === u || name === u ? u : `[${name}](${u.replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
}
export const briefText = (brief) => pieces(brief).map((p) => p.t ?? p.label).join('');
/** Which platform's mark goes on a link: a key of MARKS in brand-marks.js, or ''. */
export function siteOf(url) {
  const h = new URL(url).hostname.replace(/^(www|m|mobile|vm|vt)\./, ''), is = (...l) => l.some((d) => h === d || h.endsWith(`.${d}`));
  return is('youtube.com', 'youtu.be') ? 'youtube' : is('instagram.com') ? 'instagram' : is('tiktok.com') ? 'tiktok' : is('x.com', 'twitter.com', 't.co') ? 'x' : is('threads.net', 'threads.com') ? 'threads'
    : is('linkedin.com', 'lnkd.in') ? 'linkedin' : is('facebook.com', 'fb.watch') ? 'facebook' : is('pinterest.com', 'pin.it') || /(^|\.)pinterest\.(com?\.)?[a-z]{2,3}$/.test(h) ? 'pinterest' : is('bsky.app') ? 'bluesky' : '';
}
