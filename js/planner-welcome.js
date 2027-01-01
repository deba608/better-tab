// What someone new finds in the planner: a vision board and a post in every stage, each with its script. Both show how
// it works, and can be changed or deleted like anything else. Only ever added when nothing was saved there before.
import * as store from './store.js';
import { ymd, addDays, uid } from './widget-kit.js';
import { boards, content, scripts, BOARDS_KEY, CONTENT_KEY } from './plan-store.js';
import { savePic } from './pics.js';
import { startBoard } from './board-core.js';
import { newPost } from './content-core.js';
import { scriptForPost } from './scripts-core.js';

/** The welcome board, with its pictures saved: BetterTab's own wallpapers, small. */
export async function welcomeBoard() {
  const [glen, dusk, peak] = await Promise.all(['-glen', '-dusk', ''].map(async (n) => savePic(await (await fetch(`assets/wallpaper${n}-thumb.jpg`)).blob())));
  const on = (kind, x, y, w, r, v) => ({ id: uid() + uid(), kind, x, y, w, r, z: 1, ...v });
  const photo = (p, x, y, w, r, frame, text) => on('photo', x, y, w, r, { pic: p.id, ar: p.ar, frame, text });
  const note = (text, x, y, color, r) => on('note', x, y, 210, r, { text, color, font: 'hand', h: 130, z: 2 });
  const sticker = (s, x, y, w, r, color) => on('sticker', x, y, w, r, { s, color, z: 3 });
  const trip = photo(glen, -395, 10, 290, -5, 'print', 'Somewhere green'), slow = photo(dusk, 400, -40, 300, 4, 'print', 'Slower evenings'), climb = photo(peak, 330, 265, 230, -3, 'tape', '');
  const hi = note('Hi! This board is for anything you’re dreaming of. Drag things anywhere.', 0, -60, 'yellow', -2), add = note('Paste a picture, or add notes, text and stickers from the bar below.', -20, 190, 'mint', 2), yours = note('Keep what you like and delete the rest.', -370, 275, 'lilac', 3);
  const link = (a, b, bend, v = {}) => ({ id: uid() + uid(), a: a.id, b: b.id, arrow: 'end', dash: false, bend, color: 'dark', ...v });
  return {
    ...startBoard('blank', uid), name: 'Welcome', bg: '#f6f0e4',
    items: [on('text', 0, -265, 400, 0, { text: 'Welcome to your vision board', color: 'dark', font: 'hand', size: 54 }), trip, slow, climb, hi, add, yours,
      sticker('✈️', -545, -130, 76, -10, 'white'), sticker('spark', 205, 65, 62, 8, 'coral'), sticker('star', -205, 135, 52, -12, 'yellow'), sticker('☀️', 575, -185, 70, 6, 'white'), sticker('🌿', 130, 275, 60, 10, 'white')],
    links: [link(hi, trip, 0.18), link(hi, slow, -0.18), link(add, climb, 0.16, { dash: true })],
  };
}

const step = (t, ok = false) => ({ id: uid() + uid(), t, ok });
/** One or two posts in every stage, with their scripts: { post, text, brief }. Made a while ago, so they don't count as this week's ideas. */
function welcomePosts() {
  const made = addDays(ymd(), -14), at = ['instagram'], list = [];
  const add = (title, stage, text, brief, v = {}) => { const post = { ...newPost({ title, stage, on: at, made, ...v }, list.map((x) => x.post)), id: `welcome-${list.length + 1}` }; list.push({ post, text, brief }); };
  add('Welcome! Ideas start here', 'idea', 'Hi, and welcome!\n\nAn idea can be one line. Write it down before it’s gone, and come back to it when you have time.', 'Anything that helps goes here: notes, links, pictures.');
  add('3 things I wish I knew sooner', 'idea', 'Nobody tells you this when you start.\n\nOne:\nTwo:\nThree:', '');
  add('My morning in 30 seconds', 'write', 'I stopped checking my phone in the morning. Here’s what happened.\n\nDay one was hard. By day five I had an extra hour.\n\nTry it tomorrow and tell me how it goes.', 'Open with the phone on the table.\nKeep it under 30 seconds.', { kind: 'short' });
  add('A tour of my desk', 'make', 'This is where everything gets made.\n\nStart wide, then go close: the lamp, the notebook, the plant I keep forgetting to water.', 'Film near the window, before noon.', { kind: 'video', on: ['youtube'], steps: [step('Script', true), step('Film', true), step('Edit'), step('Thumbnail')] });
  add('One small habit that stuck', 'ready', 'I read two pages a day. That’s it.\n\nTwo pages is so little that I never skip it, and most days I read more.', '', { caption: 'Two pages a day. That’s the whole trick.', tags: '#habits #reading' });
  add('Hello, this is me', 'posted', 'Hi! I’m new here, and this is my first post.\n\nFollow along if you like small, useful ideas.', '', { posted: ymd(), caption: 'First one. Hello!' });
  return list;
}

const empty = async (key) => (await store.get(key))[key] === undefined;
/** For someone who opens the planner for the first time. What they already have is left alone. Needs the saved data loaded. */
export async function welcome() {
  const jobs = [];
  if (await empty(BOARDS_KEY)) {
    const b = { ...await welcomeBoard(), id: 'welcome' };
    jobs.push(boards.change((d) => { if (d.list.length === 1 && !d.list[0].items.length) d.list = [structuredClone(b)]; }));
  }
  if (await empty(CONTENT_KEY) && !scripts.get().list.length) {
    const l = welcomePosts(), at = Date.now();
    jobs.push(content.change((d) => { if (!d.list.length) d.list = l.map((x) => structuredClone(x.post)); }));
    jobs.push(scripts.change((d) => { if (!d.list.length) d.list = l.map(({ post, text, brief }, i) => { const s = scriptForPost(post, at - i * 1000); s.brief = brief; s.v[0].t = text; s.v[0].at = s.at; return s; }); }));
  }
  await Promise.all(jobs);
}
