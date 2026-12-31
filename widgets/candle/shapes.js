// What Focus candle can show, drawn in little squares. Each one gets a pen and draws itself in every picture:
//   put(x, y, color, a)  one square. x counts from the middle, y from the floor up
//   f  how much time is left, from 1 to 0     on  is it running     t  the step of the animation     big  room for the larger drawing
// It returns where its light comes from: [x, y, how strong].
const W = '#ffffff', FLAME = '#ffe3a1', CORE = '#fff8e6';
const rows = (list, fn) => list.forEach((r, i) => [...r].forEach((c, x) => { if (c !== '.') fn(x - (r.length - 1) / 2, list.length - 1 - i, c); }));
const stars = (put, t, big) => [[-8, 9], [-5, 11], [7, 10], [9, 6], [-9, 4], [5, 12], [-11, 13], [11, 14]].slice(0, big ? 8 : 5).forEach(([x, y], i) => put(x, y, W, (t + i * 5) % 14 < 2 ? 0.75 : 0.28));

const FLAMES = {
  small: [['..#..', '.###.', '.###.', '..#..'], ['...#.', '..##.', '.###.', '..#..'], ['.#...', '.##..', '.###.', '..#..'], ['.....', '..#..', '.###.', '..#..']],
  big: [['...#...', '...#...', '..###..', '.#####.', '.#####.', '..###..'], ['....#..', '...##..', '..###..', '.#####.', '.#####.', '..###..'], ['..#....', '..##...', '..###..', '.#####.', '.#####.', '..###..'], ['.......', '...#...', '..###..', '..####.', '.#####.', '..###..']],
};
function candle({ put, f, on, t, big }) {
  const half = big ? 3 : 2, h = Math.max(1, Math.round((big ? 10 : 6) * f));
  for (let y = 0; y < h; y++) for (let x = -half; x <= half; x++) put(x, y, W, x === -half ? 0.62 : x === half ? 0.8 : 1);
  if (h > 2) put(half + 1, h - 2, W, 0.55);
  if (h > 4) put(half + 1, h - 3, W, 0.4);
  put(0, h, W, 0.45);
  const shape = FLAMES[big ? 'big' : 'small'][[0, 0, 1, 0, 2, 0, 3, 0, 2, 1][t % 10]];
  if (on) {
    rows(shape, (x, y) => put(x, h + 1 + y, y < shape.length / 2 - 0.5 && Math.abs(x) < 1.5 ? CORE : FLAME, 1));
    for (let i = 0; i < 3; i++) { const life = (t + i * 4) % 12; put([-2, 2, 1][i], h + shape.length + Math.floor(life / 2) - 1, '#ffd9a0', 0.7 * (1 - life / 12)); }
  }
  return [0, h + 3, 1];
}

function hourglass({ put, f, on, t, big }) {
  const H = big ? 19 : 13, half = big ? 5 : 3, mid = (H - 1) / 2, sand = '#ffd98a';
  const wide = (y) => (y === 0 || y === H - 1 ? half + 1 : Math.min(half, Math.max(0, Math.abs(y - mid) - 0.5) * (big ? 0.95 : 0.9) + 0.5 | 0));
  const top = [], low = [];
  for (let y = 0; y < H; y++) {
    const k = wide(y), cap = y === 0 || y === H - 1;
    for (let x = -k; x <= k; x++) {
      if (cap) put(x, y, W, 0.95);
      else if (Math.abs(x) === k && y !== mid) put(x, y, W, 0.34);
      else (y > mid ? top : low).push([x, y]);
    }
  }
  top.sort((a, b) => a[1] - b[1] || Math.abs(b[0]) - Math.abs(a[0]));
  low.sort((a, b) => a[1] - b[1] || Math.abs(a[0]) - Math.abs(b[0]));
  const left = Math.round(top.length * f), down = Math.round((low.length - 1) * (1 - f));
  top.slice(0, left).forEach(([x, y]) => put(x, y, sand, 1));
  low.slice(0, down).forEach(([x, y]) => put(x, y, sand, 1));
  if (on) for (let y = 1; y < mid + 1; y++) if ((y + t) % 3) put(0, y, sand, 0.8);
  return [0, mid, 0.55];
}

function plant({ put, f, on, t, big }) {
  const pot = big ? ['#########', '#########', '.#######.', '.#######.', '..#####..'] : ['#######', '.#####.', '.#####.'];
  rows(pot, (x, y) => put(x, y, W, y === pot.length - 1 ? 1 : x < 0 ? 0.72 : 0.86));
  const full = big ? 11 : 7, p = 1 - f, h = Math.max(1, Math.round(full * Math.min(1, p / 0.85))), green = '#8df0a8', deep = '#4fc777', y0 = pot.length;
  const lean = (y) => (on && y > full * 0.6 && t % 16 < 6 ? 1 : 0); // a little wind at the top
  for (let y = 0; y < h; y++) put(lean(y), y0 + y, deep, 1);
  const leaf = (y, side, n) => { for (let i = 1; i <= n; i++) { put(side * i + lean(y), y0 + y + (i > 1 ? 1 : 0), green, 1); if (i > 1 && i < n) put(side * i + lean(y), y0 + y, deep, 1); } };
  (big ? [[2, 1, 4], [4, -1, 4], [7, 1, 3], [8, -1, 3]] : [[1, 1, 3], [3, -1, 3], [5, 1, 2]]).forEach(([y, side, n]) => { if (h > y + 1) leaf(y, side, Math.min(n, h - y)); });
  if (h === 1) { put(-1, y0 + 1, green, 1); put(1, y0 + 1, green, 1); }
  if (p >= 0.85) rows(big ? ['.###.', '#####', '##o##', '#####', '.###.'] : ['.#.', '#o#', '.#.'], (x, y, c) => put(x + lean(full), y0 + h + y, c === 'o' ? '#ffcf5a' : '#ffb3cf', 1));
  return [0, y0 + h, 0.5];
}

function moon({ put, f, t, big }) {
  const R = big ? 7.4 : 5.4, c = Math.round(R) + (big ? 1 : 0), p = 0.1 + (1 - f) * 0.9;
  stars(put, t, big);
  const holes = big ? ['-3,2', '-2,2', '-3,1', '2,-3', '3,-3', '1,4', '-1,-2'] : ['-2,1', '-1,1', '2,-2', '1,3'];
  for (let y = -Math.floor(R); y <= R; y++) for (let x = -Math.floor(R); x <= R; x++) {
    const half = Math.sqrt(R * R - y * y);
    if (Math.abs(x) > half) continue;
    const lit = x >= half * (1 - 2 * p);
    put(x, c + y, lit ? '#fff6dc' : W, lit ? (holes.includes(`${x},${y}`) ? 0.68 : 1) : 0.15);
  }
  return [0, c, 0.35 + p * 0.55];
}

function rocket({ put, f, on, t, big, rows: tall }) {
  const body = big ? ['...#...', '..###..', '..###..', '.#####.', '.##o##.', '.#ooo#.', '.##o##.', '.#####.', '#######', '#.###.#'] : ['..#..', '.###.', '.#o#.', '.###.', '#####', '#...#'];
  stars(put, t, big);
  const y0 = Math.round((tall - body.length - (big ? 3 : 2)) * (1 - f)) + (on ? (big ? 3 : 2) : 0);
  rows(body, (x, y, c) => put(x, y0 + y, c === 'o' ? '#8fb6ff' : W, c === 'o' ? 1 : x < 0 ? 0.8 : 1));
  if (on) {
    const k = big ? 1 : 0;
    for (let x = -k; x <= k; x++) for (let i = 1; i <= (big ? 3 : 2); i++) if (!(Math.abs(x) && i > 2 - (t + x) % 2)) put(x, y0 - i, i === 1 ? CORE : '#ffb056', 1);
    if (!k && t % 2) put(0, y0 - 3, '#ffb056', 0.5);
  }
  return [0, y0, on ? 0.8 : 0.2];
}

/* The light in the card, from its bright edge to where it fades: [name, --g1 … --g4, the frame, the frame's other end] */
export const GLOWS = {
  orange: ['Orange', '#ffd3a3', '#ff7630', '#d23a0e', '#46130a', '#26201f', '#33221d'],
  gold: ['Gold', '#fff0b8', '#f0a91f', '#a86408', '#3b2304', '#24211c', '#30291b'],
  green: ['Green', '#c6ffd4', '#2fc468', '#0f7a3d', '#06301b', '#1c2320', '#1c2d25'],
  blue: ['Blue', '#a9d2ff', '#4a7dff', '#1c45c4', '#0b1a4d', '#1e212b', '#20263b'],
  purple: ['Purple', '#e3c8ff', '#9a5cff', '#5626bd', '#1f0d4d', '#221f2b', '#2a213b'],
};
export const SHAPES = {
  candle: ['Candle', candle, 'orange'], hourglass: ['Hourglass', hourglass, 'gold'], plant: ['Plant', plant, 'green'],
  moon: ['Moon', moon, 'blue'], rocket: ['Rocket', rocket, 'purple'],
};
