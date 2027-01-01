// The content planner's rules: stages, platforms, usual steps, and tidying what's saved. No DOM in here.
import { ymd, addDays, uid } from './widget-kit.js';
import { weekOf, COLORS } from './planner-core.js';

const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const goodId = (v) => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const day = (v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+new Date(`${v}T12:00`)) ? v : '');
const time = (v) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '');

export const STAGES = [['idea', 'Ideas'], ['write', 'Writing'], ['make', 'Making'], ['ready', 'Ready'], ['posted', 'Posted']];
const IDS = STAGES.map(([k]) => k);
/** id, name, longest caption (0: none), where you post. Limits checked 2026-12-30 against Buffer's and Publer's help pages. */
export const PLACES = [
  ['youtube', 'YouTube', 5000, 'https://studio.youtube.com/'], ['instagram', 'Instagram', 2200, 'https://www.instagram.com/'], ['tiktok', 'TikTok', 2200, 'https://www.tiktok.com/upload'],
  ['x', 'X', 280, 'https://x.com/compose/post'], ['threads', 'Threads', 500, 'https://www.threads.net/'], ['linkedin', 'LinkedIn', 3000, 'https://www.linkedin.com/feed/'],
  ['facebook', 'Facebook', 5000, 'https://www.facebook.com/'], ['pinterest', 'Pinterest', 500, 'https://www.pinterest.com/pin-creation-tool/'], ['bluesky', 'Bluesky', 300, 'https://bsky.app/'],
  ['blog', 'Blog', 0, ''], ['mail', 'Newsletter', 0, ''], ['podcast', 'Podcast', 0, ''],
];
export const placeOf = (id) => PLACES.find(([k]) => k === id);
export const KINDS = [['short', 'Short video'], ['video', 'Full video'], ['photo', 'Photo carousel'], ['text', 'Text post'], ['story', 'Story'], ['article', 'Article'], ['audio', 'Podcast'], ['live', 'Live']];
/** What new posts are coloured with, in turn. COLORS in planner-core.js has all there are to pick from. */
export const TURN = ['#d0f96c', '#7a7bb8', '#ffd3a3', '#a9d4fb', '#ffb59f', '#a5ecc8', '#ffe27a', '#cdbcf7'];
/** The colour for a new post: one that's unused, or was given out longest ago. */
export const nextColor = (list) => TURN.map((c) => [c, list.findLastIndex((p) => p.c === c)]).sort((a, b) => a[1] - b[1])[0][0];
/** The vibes you start with, to pick one for a day. */
export const VIBES = [['funny', 'Funny', '#ffe27a'], ['creative', 'Creative', '#cdbcf7'], ['tech', 'Tech', '#a9d4fb']];
/** The colour for a new vibe: one that's unused, or was given out longest ago. */
export const nextVibe = (list) => COLORS.map(([c]) => [c, list.findLastIndex((v) => v.c === c)]).sort((a, b) => a[1] - b[1])[0][0];
/** The goals: where they're saved, name, least and most, to begin with. Posts and new ideas are for a week, ready ones to have in stock. */
export const GOALS = [['aim', 'Posts a week', 1, 30, 3], ['ideas', 'New ideas a week', 1, 30, 5], ['stock', 'Ready to post', 1, 15, 3]];
export const STEPS = {
  video: ['Outline', 'Script', 'Film', 'Edit', 'Thumbnail', 'Title and description'], short: ['Hook', 'Film', 'Edit', 'On-screen text', 'Cover'],
  photo: ['Pick or shoot pictures', 'Edit', 'Caption', 'Hashtags'], text: ['First line', 'Write', 'Read it out loud'], story: ['Frames', 'Sticker or link'],
  article: ['Outline', 'Draft', 'Edit', 'Cover picture', 'Links'], audio: ['Questions', 'Record', 'Edit', 'Show notes'], live: ['Topic', 'Test sound and light', 'Tell people when'],
};

export function cleanContent(v) {
  const list = (Array.isArray(v?.list) ? v.list : []).filter((p) => obj(p) && goodId(p.id) && str(p.title, 200).trim()).slice(0, 3000).map((p, i) => ({
    id: p.id, title: str(p.title, 500), stage: IDS.includes(p.stage) ? p.stage : 'idea', kind: STEPS[p.kind] ? p.kind : 'video',
    on: [...new Set(Array.isArray(p.on) ? p.on : [])].filter((k) => placeOf(k)), day: day(p.day), time: time(p.time), posted: day(p.posted), made: day(p.made) || ymd(),
    hook: str(p.hook, 300), script: str(p.script, 60000), caption: str(p.caption, 10000), tags: str(p.tags, 2000), links: str(p.links, 5000), pic: goodId(p.pic) ? p.pic : '',
    c: COLORS.some(([c]) => c === p.c) ? p.c : TURN[i % TURN.length], // no colour: from before posts had their own
    steps: (Array.isArray(p.steps) ? p.steps : []).filter((s) => obj(s) && goodId(s.id) && str(s.t, 200).trim()).slice(0, 60).map((s) => ({ id: s.id, t: str(s.t, 200), ok: !!s.ok })),
  }));
  for (const p of list) if (p.stage === 'posted') p.posted ||= p.day || ymd(); else p.posted = '';
  const sets = (Array.isArray(v?.sets) ? v.sets : []).filter((s) => obj(s) && goodId(s.id) && str(s.tags, 2000).trim()).slice(0, 60).map((s) => ({ id: s.id, name: str(s.name, 60) || 'Hashtags', tags: str(s.tags, 2000) }));
  const vibes = (Array.isArray(v?.vibes) ? v.vibes : VIBES.map(([id, name, c]) => ({ id, name, c }))).filter((x) => obj(x) && goodId(x.id) && str(x.name, 24).trim()).slice(0, 60).map((x) => ({ id: x.id, name: str(x.name, 24), c: COLORS.some(([c]) => c === x.c) ? x.c : TURN[0] }));
  const days = Object.fromEntries(Object.entries(obj(v?.days) ? v.days : {}).filter(([d, id]) => day(d) && vibes.some((x) => x.id === id)).slice(-3000));
  // Where it goes and its type, as last picked: new posts start with them. Before anything was picked: like the newest post.
  const places = (l) => [...new Set(Array.isArray(l) ? l : [])].filter((k) => placeOf(k));
  const last = obj(v?.last) ? { on: places(v.last.on), kind: STEPS[v.last.kind] ? v.last.kind : 'short' } : { on: list.findLast((p) => p.on.length)?.on.slice() || ['instagram'], kind: 'short' };
  return { list, sets, vibes, days, last, ...Object.fromEntries(GOALS.map(([k, , min, max, n]) => [k, Number.isInteger(v?.[k]) && v[k] >= min && v[k] <= max ? v[k] : n])) };
}
/** A post with nothing but what's given. Its script and brief are in js/scripts-store.js; `script` and `links` are where they were before. */
export const newPost = (v, list, last) => ({ id: uid(), title: 'New post', stage: 'idea', kind: last?.kind || 'short', on: [...(last?.on || [])], day: '', time: '', posted: '', made: ymd(), hook: '', script: '', caption: '', tags: '', links: '', pic: '', steps: [], c: nextColor(list), ...v });
/** Moves a post on (or back). What it sets, so it can run twice. Its day stays as picked: only a picked one is on the calendar. */
export const stageTo = (p, stage, today = ymd()) => ({ stage, posted: stage === 'posted' ? p.posted || today : '' });
/** Within a stage: the next one out first, those without a day after them in the order they came; posted ones newest first. */
export const inStage = (list, stage) => list.map((p, i) => [p, i]).filter(([p]) => p.stage === stage)
  .sort(([a, i], [b, j]) => (stage === 'posted' ? b.posted.localeCompare(a.posted) || j - i : (a.day || '9').localeCompare(b.day || '9') || (a.time || '99').localeCompare(b.time || '99') || i - j)).map(([p]) => p);
/** Only an idea: its words, and maybe a day. One that already has a caption, steps or the like opens as a post, so nothing is hidden. */
export const isIdea = (p) => p.stage === 'idea' && !(p.hook || p.caption || p.tags || p.pic || p.time || p.steps?.length);
/** The week's lanes: what's for a day, however far it is, and what went out. */
export const LANES = [['idea', 'Ideas'], ['posted', 'Posted']];
export const laneOf = (p) => (p.stage === 'posted' ? 'posted' : 'idea');
export const dayIn = (p) => (p.stage === 'posted' ? p.posted : p.day);
/** What to change to put a post in a lane on a day. Posted can't be later than today. */
export function laneTo(p, lane, day, today = ymd()) {
  if (lane === 'posted') { const on = day && day < today ? day : today; return { stage: 'posted', posted: on, day: on }; }
  return { stage: p.stage === 'posted' ? 'ready' : p.stage, posted: '', day };
}
/** Posts out this week, and how many weeks in a row reached the aim (this one counts once it does). */
export function pace({ list, aim }, today, first) {
  const count = (d) => { const w = weekOf(d, first); return list.filter((p) => p.posted >= w[0] && p.posted <= w[6]).length; };
  const now = count(today);
  let run = now >= aim ? 1 : 0;
  for (let d = addDays(today, -7), n = 0; n < 520 && count(d) >= aim; d = addDays(d, -7), n++) run++;
  return { now, run };
}
/** What the boxes on top say. lasts: days the ready ones cover at your aim. */
export function board(c, today, first) {
  const { now, run } = pace(c, today, first), week = weekOf(today, first), left = week.filter((d) => d >= today).length;
  const ready = c.list.filter((p) => p.stage === 'ready').length, togo = Math.max(0, c.aim - now);
  return { now, run, togo, aDay: Math.ceil(togo / left), left, ideas: c.list.filter((p) => p.made >= week[0] && p.made <= week[6]).length, ready, lasts: Math.floor(ready * 7 / c.aim) };
}
/** Words and how long they take to say, at 150 a minute. */
export function saying(text) {
  const words = (text.match(/\S+/g) || []).length, s = Math.round(words / 2.5);
  return { words, time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
}
/** The caption as it's posted, and the platform with the least room for it: { text, used, room, name }. */
export function captionOf(p) {
  const text = [p.caption.trim(), p.tags.trim()].filter(Boolean).join('\n\n'), least = p.on.map(placeOf).filter((x) => x[2]).sort((a, b) => a[2] - b[2])[0];
  return { text, used: [...text].length, room: least?.[2] || 0, name: least?.[1] || '' };
}
