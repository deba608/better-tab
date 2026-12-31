// The vision board's rules: tidying what's saved, and where a connector runs. No DOM in here.
const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const goodId = (v) => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
const num = (v, a, b, or) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const one = (v, list) => (list.includes(v) ? v : list[0]);

export const PAPERS = ['white', 'yellow', 'mint', 'sky', 'lilac', 'peach', 'lime', 'lavender', 'coral', 'dark'];
export const INKS = ['white', 'dark', 'yellow', 'mint', 'sky', 'lilac', 'peach', 'lime', 'lavender', 'coral'];
/** What a board can be made of; '' is glass on the planner's gradient. Any other #rrggbb is fine too. */
export const GROUNDS = [['', 'Glass'], ['#ffffff', 'White'], ['#f6f0e4', 'Paper'], ['#e6f7bd', 'Lime'], ['#cdeedd', 'Mint'], ['#cfe4fb', 'Sky'], ['#ddd4f8', 'Lilac'], ['#fbdcc0', 'Peach'], ['#fbeaa6', 'Yellow'], ['#ffd0c2', 'Coral'], ['#7a7bb8', 'Lavender'], ['#24493e', 'Forest'], ['#1f3157', 'Navy'], ['#35264a', 'Plum'], ['#1b1c21', 'Black']];
export const PATTERNS = [['dots', 'Dots'], ['grid', 'Grid'], ['lines', 'Lines'], ['plain', 'Plain']];
export const isLight = (c) => !!c && parseInt(c.slice(1, 3), 16) * 0.299 + parseInt(c.slice(3, 5), 16) * 0.587 + parseInt(c.slice(5, 7), 16) * 0.114 > 150;
/** A board's new colour. Between dark and light, white words, shapes and connectors turn dark, or back, so they stay readable. */
export function setGround(b, bg) {
  const was = isLight(b.bg), now = isLight(bg), from = now ? 'white' : 'dark', to = now ? 'dark' : 'white';
  b.bg = bg;
  if (was !== now) for (const x of [...b.items, ...b.links]) if (x.color === from && x.kind !== 'note') x.color = to;
}
/** Boards to start from: words and notes with what goes where. id() makes a new id. */
export const STARTS = [['blank', 'Empty board'], ['year', 'Year ahead'], ['life', 'Parts of life'], ['trip', 'A trip']];
export function startBoard(kind, id) {
  const note = (text, x, y, color, v = {}) => ({ id: id(), kind: 'note', text, x, y, w: 200, h: 170, r: 0, z: 1, color, font: 'hand', ...v });
  const title = (text, y = 0) => ({ id: id(), kind: 'text', text, x: 0, y, w: 200, r: 0, z: 2, color: 'dark', font: 'plain', size: 52 });
  const b = { name: 'New board', bg: '', pat: 'dots', items: [], links: [] };
  if (kind === 'year') Object.assign(b, { name: 'Year ahead', bg: '#ddd4f8', items: [title('My year', -190), ...['January to March', 'April to June', 'July to September', 'October to December'].map((t, i) => note(`${t}\n`, (i - 1.5) * 230, 10, ['yellow', 'mint', 'sky', 'peach'][i], { r: [-1.5, 1, -1, 1.5][i], h: 230 }))] });
  if (kind === 'life') {
    const mid = title('My life'), around = ['Health', 'Work', 'Money', 'People', 'Learning', 'Fun'].map((t, i) => { const a = ((i * 60 - 90) * Math.PI) / 180; return note(`${t}\n`, Math.round(Math.cos(a) * 400), Math.round(Math.sin(a) * 265), ['mint', 'lavender', 'lime', 'coral', 'sky', 'yellow'][i], { h: 130, w: 180 }); });
    Object.assign(b, { name: 'Parts of life', bg: '#f6f0e4', items: [mid, ...around], links: around.map((n) => ({ id: id(), a: mid.id, b: n.id, arrow: 'none', dash: true, bend: 0.1, color: 'dark' })) });
  }
  if (kind === 'trip') Object.assign(b, { name: 'A trip', bg: '#cfe4fb', items: [title('Where to next?', -200), ...['Places to see', 'Food to try', 'To book', 'To pack'].map((t, i) => note(`${t}\n`, (i - 1.5) * 230, 10, ['white', 'peach', 'yellow', 'mint'][i], { h: 210, r: [1, -1, 1.5, -1.5][i] })), { id: id(), kind: 'sticker', s: '✈️', x: 260, y: -200, w: 84, r: -8, z: 3, color: 'white' }] });
  return { id: id(), ...b };
}
export const FRAMES = ['print', 'tape', 'plain'];
export const FONTS = ['plain', 'hand'];
export const ARROWS = ['end', 'none', 'both'];
export const SHAPES = ['tape', 'ring', 'line', 'star', 'spark', 'check'];
export const PIC_KEY = /^pic:[\w-]{1,60}$/;

/** The things on a board, or on a day in the journal. */
export const cleanItems = (list, max = 600) => (Array.isArray(list) ? list : []).filter((x) => obj(x) && goodId(x.id) && ['photo', 'note', 'text', 'sticker'].includes(x.kind) && (x.kind !== 'photo' || goodId(x.pic))).slice(0, max).map((x) => ({
  id: x.id, kind: x.kind, x: num(x.x, -1e5, 1e5, 0), y: num(x.y, -1e5, 1e5, 0), w: num(x.w, 24, 3000, 200), r: num(x.r, -360, 360, 0), z: num(x.z, 0, 1e9, 0),
  ...(x.kind === 'photo' ? { pic: x.pic, ar: num(x.ar, 0.05, 20, 1), frame: one(x.frame, FRAMES), text: str(x.text, 200) }
    : x.kind === 'note' ? { text: str(x.text, 4000), color: one(x.color, PAPERS), font: one(x.font, FONTS), h: num(x.h, 40, 3000, 150) }
      : x.kind === 'text' ? { text: str(x.text, 2000), color: one(x.color, INKS), font: one(x.font, FONTS), size: num(x.size, 10, 400, 40) }
        : { s: SHAPES.includes(x.s) ? x.s : str(x.s, 16) || 'star', color: one(x.color, INKS) }),
}));
/** Anything in, well-formed boards out: always at least one. */
export function cleanBoards(v) {
  const list = (Array.isArray(v?.list) ? v.list : []).filter((b) => obj(b) && goodId(b.id)).slice(0, 40).map((b) => {
    const items = cleanItems(b.items);
    const ids = new Set(items.map((x) => x.id));
    const links = (Array.isArray(b.links) ? b.links : []).filter((l) => obj(l) && goodId(l.id) && ids.has(l.a) && ids.has(l.b) && l.a !== l.b).slice(0, 1000).map((l) => ({ id: l.id, a: l.a, b: l.b, arrow: one(l.arrow, ARROWS), dash: !!l.dash, bend: num(l.bend, -2, 2, 0.16), color: one(l.color, INKS) }));
    return { id: b.id, name: str(b.name, 60) || 'Vision board', bg: /^#[0-9a-f]{6}$/i.test(b.bg || '') ? b.bg : '', pat: one(b.pat, PATTERNS.map(([k]) => k)), items, links };
  });
  return { list: list.length ? list : [{ id: 'first', name: 'Vision board', bg: '', pat: 'dots', items: [], links: [] }] };
}

const turn = (x, y, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
/** Where a line from the middle of a box towards (tx, ty) leaves it, `gap` further out. Box: { cx, cy, w, h, r }. */
export function edgeOf(box, tx, ty, gap = 10) {
  const [dx, dy] = turn(tx - box.cx, ty - box.cy, -box.r), len = Math.hypot(dx, dy) || 1;
  const k = Math.min(box.w / 2 / (Math.abs(dx) || 1e-6), box.h / 2 / (Math.abs(dy) || 1e-6)), t = Math.min(k + gap / len, 1);
  const [x, y] = turn(dx * t, dy * t, box.r);
  return [box.cx + x, box.cy + y];
}
/** A connector between two boxes: a soft curve, with a head at the end, at both, or none. bend is how far it bows, next to its length. */
export function curveOf(a, b, bend = 0.16, arrow = 'end', head = 11) {
  const mx = (a.cx + b.cx) / 2, my = (a.cy + b.cy) / 2, dx = b.cx - a.cx, dy = b.cy - a.cy;
  const qx = mx - dy * bend * 2, qy = my + dx * bend * 2;
  const [x1, y1] = edgeOf(a, qx, qy), [x2, y2] = edgeOf(b, qx, qy);
  // The curve goes through the same middle even though its ends are at the edges.
  const cx = qx, cy = qy, f = (n) => +n.toFixed(1);
  const tip = (x, y) => { const at = Math.atan2(y - cy, x - cx); return [0.5, -0.5].map((o) => `M${f(x - head * Math.cos(at + o))} ${f(y - head * Math.sin(at + o))}L${f(x)} ${f(y)}`).join(''); };
  return {
    d: `M${f(x1)} ${f(y1)}Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}`,
    heads: (arrow !== 'none' ? tip(x2, y2) : '') + (arrow === 'both' ? tip(x1, y1) : ''),
    mid: [(x1 + 2 * cx + x2) / 4, (y1 + 2 * cy + y2) / 4],
  };
}
/** The bend that takes the middle of the curve to a point. */
export function bendTo(a, b, x, y) {
  const dx = b.cx - a.cx, dy = b.cy - a.cy, len2 = dx * dx + dy * dy || 1, mx = (a.cx + b.cx) / 2, my = (a.cy + b.cy) / 2;
  const n = ((x - mx) * -dy + (y - my) * dx) / len2;
  return Math.min(1.5, Math.max(-1.5, Math.abs(n) < 0.03 ? 0 : n));
}
