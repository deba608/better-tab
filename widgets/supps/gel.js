// The supplements as pieces of clear candy, worked out like small photographs: each square of the picture gets a
// thickness and a slope, light is soaked up on its way through, gathers on the far side, and a window is mirrored on top.
// A shape is measured once, a colour is then quick. gel('capsule', '#7a5cff') gives a picture's address, kept for next time.
const SMALL = 176, BIG = 384; // the picture's size in dots
const len = Math.hypot, clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)), mix = (a, b, f) => a + (b - a) * f;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const turn = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)];
const box = (x, y, w, h, r) => { const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r; return len(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };
const melt = (a, b, k) => { const h = clamp(0.5 + (b - a) / (2 * k)); return mix(b, a, h) - k * h * (1 - h); }; // two shapes run into each other

/** Half as wide as a drop is, from its tip down. */
const half = (y) => { const c = -(y + 0.03) / 0.85; if (Math.abs(c) >= 1) return -Math.abs(c) + 1; const a = Math.acos(c); return 0.7 * Math.sin(a) * Math.sin(a / 2) ** 1.7; };

/* How far a point is from the edge (below 0: inside), with the picture from -1 to 1. round: how wide the curved edge is there.
   dent(x, y): pressed in there. milk(x, y): how much of the clear part shows, 0 to 1. */
const FORMS = {
  capsule: { d: (x, y) => { const [a, b] = turn(x, y, -0.9); return box(a, b, 0.86, 0.42, 0.42); }, round: 0.42, dent: (x, y) => { const [a] = turn(x, y, -0.9); return 0.07 * Math.exp(-((a / 0.035) ** 2)); }, milk: (x, y) => { const [a] = turn(x, y, -0.9); return ease(0.012, -0.012, a); } },
  softgel: { d: (x, y) => { const [a, b] = turn(x, y, 0.5), k = len(a / 0.84, b / 0.55); return (k - 1) * k / (len(a / 0.84 ** 2, b / 0.55 ** 2) || 1); }, round: 0.55 },
  tablet: { d: (x, y) => len(x, y) - 0.74, round: 0.36, dent: (x, y) => { const [a, b] = turn(x, y, 0.62); return 0.13 * Math.exp(-((b / 0.055) ** 2)) * ease(0.62, 0.42, Math.abs(a)); } },
  gummy: { d: (x, y) => { const [a, b] = turn(x, y, 0.16); return box(a, b, 0.68, 0.68, 0.36); }, round: 0.5, dent: (x, y) => 0.1 * Math.exp(-((x * x + y * y) / 0.13)) },
  drops: { d: (x, y) => { const f = half(y) - Math.abs(x), g = (half(y + 0.01) - half(y - 0.01)) / 0.02; return -f / len(1, g); }, high: (x, y) => Math.sqrt(Math.max(0, half(y) ** 2 - x * x)) },
  powder: { d: (x, y) => Math.abs(len(x, y) - 0.5) - 0.27, round: 0.27 },
};

/** What the light does in every dot of a shape: [cover, thickness, glow, rim, mirror, milk] */
const seen = {};
function measure(id, N) {
  if (seen[id + N]) return seen[id + N];
  const { d, round, high, dent = () => 0, milk = () => 0 } = FORMS[id], px = 2 / N, H = new Float32Array((N + 2) ** 2), D = new Float32Array((N + 2) ** 2), M = N + 2;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const x = (i - 0.5) * px - 1, y = (j - 0.5) * px - 1, e = -d(x, y), t = clamp(e / round);
    D[j * M + i] = e;
    H[j * M + i] = e <= 0 ? 0 : high ? high(x, y) : round * Math.sqrt(1 - (1 - t) ** 2) - dent(x, y) * t;
  }
  for (let turnOf = 0; turnOf < 2; turnOf++) for (const step of [1, M]) { // softened a little, so nothing on it is sharp
    const was = H.slice();
    for (let p = 2 * step; p < H.length - 2 * step; p++) if (D[p] > 0) H[p] = (was[p - 2 * step] + was[p - step] * 2 + was[p] * 3 + was[p + step] * 2 + was[p + 2 * step]) / 9;
  }
  const out = new Float32Array(N * N * 6);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const p = (j + 1) * M + i + 1, cover = clamp(D[p] / px + 0.5);
    if (!cover) continue;
    let nx = (H[p - 1] - H[p + 1]) / (2 * px), ny = (H[p - M] - H[p + M]) / (2 * px);
    const s = 1 / len(1, len(nx, ny)); nx *= s; ny *= s; // the slope of the surface, facing out
    const x = (i + 0.5) * px - 1, y = (j + 0.5) * px - 1, rx = 2 * s * nx, ry = 2 * s * ny; // where a look at it is mirrored to
    const away = nx * 0.5 + ny * 0.86; // 1 on the side the light leaves by
    const pane = (a, b, w, h, soft) => { const [u, v] = turn(rx - a, ry - b, 0.32); return ease(soft, -soft, box(u, v, w, h, 0.1)); };
    const o = (j * N + i) * 6;
    out[o] = cover;
    out[o + 1] = Math.max(0, H[p]) / 0.5;
    out[o + 2] = ease(-0.05, 0.95, away) * ease(0, 0.16, D[p]) + 0.22 * Math.exp(-(((x - 0.16) ** 2 + (y - 0.24) ** 2) / 0.14));
    out[o + 3] = (1 - s) ** 2.4;
    out[o + 4] = pane(-0.4, -0.7, 0.4, 0.14, 0.17) * 0.9 + pane(0.5, 0.78, 0.34, 0.05, 0.13) * 0.4 + ease(-0.2, -0.95, away) * 0.26;
    out[o + 5] = milk(x, y);
  }
  return (seen[id + N] = out);
}

const made = new Map();
const known = (shape) => (Object.hasOwn(FORMS, shape) ? shape : 'tablet');
/** big: for showing it larger than an icon; takes about five times as long. */
export function gel(shape, color, big = false) {
  const id = known(shape), N = big ? BIG : SMALL, c = /^#[0-9a-f]{6}$/i.test(color) ? color : '#7a5cff', key = id + c + N;
  if (made.has(key)) return made.get(key);
  const L = measure(id, N), cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d'), im = g.createImageData(N, N), rgb = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), top = Math.max(...rgb);
  const soak = rgb.map((v) => -Math.log(clamp(v * 0.93 + 0.02, 0.03, 0.985))); // what the candy keeps of the light, per colour
  const lit = rgb.map((v) => mix(v / top, 1, 0.3)); // the bright light that has been through it
  for (let p = 0; p < N * N; p++) {
    const o = p * 6, cover = L[o];
    if (!cover) continue;
    const thick = L[o + 1], glow = L[o + 2], rim = L[o + 3], mirror = L[o + 4], milk = L[o + 5];
    const deep = 0.3 + thick * 0.86 - glow * 0.45, clear = 0.05 + deep * 0.13;
    for (let k = 0; k < 3; k++) {
      let v = Math.exp(-soak[k] * mix(deep, clear, milk));
      v = mix(v, lit[k], glow * mix(0.72, 0.4, milk));
      v = mix(v, rgb[k] * 0.72, rim * mix(0.5, 0.42, milk) * (1 - glow)); // edges look through more of it
      v = mix(v, 1, clamp(rim * glow * 0.55 + mirror * 0.92));
      im.data[p * 4 + k] = v * 255;
    }
    im.data[p * 4 + 3] = 255 * cover * clamp(mix(0.74 + thick * 0.2, 0.5 + thick * 0.14, milk) + mirror * 0.4 + rim * 0.3);
  }
  g.putImageData(im, 0, 0);
  made.set(key, cv.toDataURL());
  return made.get(key);
}
/** True when it's drawn already, so asking for it costs nothing. */
export const ready = (shape, color, big = false) => made.has(known(shape) + (/^#[0-9a-f]{6}$/i.test(color) ? color : '#7a5cff') + (big ? BIG : SMALL));
