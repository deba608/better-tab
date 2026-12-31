// The moving pictures behind the greeting on the planner's Today page. A picture goes with a theme:
// to add one, write js/scene-<name>.js (js/scene-meadow.js shows how) and give it a line in SCENES.
// Everything is drawn with code in big pixels, a few times a second, on one small canvas. There are no image files.
import meadow from './scene-meadow.js';
import sky from './scene-sky.js';
import roses from './scene-roses.js';
import nook from './scene-nook.js';
import room from './scene-room.js';
import cafe from './scene-cafe.js';
import city from './scene-city.js';

/** theme id -> its picture */
const SCENES = { meadow, mist: sky, pink: roses, mocha: nook, lavender: room, cafe, aurora: city }; // mist is called Sky on the page

const FPS = 12;
export const hasScene = (tint) => Object.hasOwn(SCENES, tint);

/* ---------- small helpers ---------- */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ink = (hex) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; };
/** Numbers that look random but are the same every time, so a picture never changes between visits. */
function dice(seed) { let s = seed * 2654435761 >>> 0; return () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const spot = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Soft noise, 0 to 1. */
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
  return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b;
}
/** Two colours mixed, and a place in a list of colours: f counts through the list, 1.5 is halfway between the second and the third. The place on the page spreads the last bit of it, so no step ever shows. */
const blend = (a, b, f) => { const k = Math.round(f * 256), j = 256 - k; return (0xff000000 | ((a & 0xff00ff) * j + (b & 0xff00ff) * k >>> 8) & 0xff00ff | ((a & 0xff00) * j + (b & 0xff00) * k >>> 8) & 0xff00) >>> 0; };
function ramp(list, f, x, y) {
  const i = Math.min(list.length - 1, Math.floor(f)), a = list[i], b = list[Math.min(list.length - 1, i + 1)], e = f - i, d = x || y ? spot(x, y) : 0.5, one = (n) => Math.floor((a >> n & 255) + ((b >> n & 255) - (a >> n & 255)) * e + d);
  return (0xff000000 | one(16) << 16 | one(8) << 8 | one(0)) >>> 0;
}
/** Tufts of leaves in every size, kept as rows: [y, from, to, ...]. */
const TUFTS = (() => {
  const r = dice(7), all = [];
  for (let size = 1; size <= 7; size++) {
    all[size] = Array.from({ length: 7 }, () => {
      const rows = [], turn = r() * 6.28, tips = 5 + Math.floor(r() * 3), far = size + 1;
      // round, with a few points sticking out like the tips of leaves
      const inside = (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y * 1.2) <= size * (0.82 + 0.34 * Math.cos(a * tips + turn)) + 0.4; };
      for (let y = -far; y <= far; y++) for (let x = -far, from = null; x <= far + 1; x++) {
        const full = x <= far && inside(x, y);
        if (full && from === null) from = x; else if (!full && from !== null) { rows.push(y, from, x - 1); from = null; }
      }
      return Int8Array.from(rows);
    });
  }
  return all;
})();

/** Long leaves that lie slanted, like strokes of a brush: STROKES[size][k], k from flat to steep. */
const STROKES = Array.from({ length: 9 }, (_, size) => Array.from({ length: size ? 5 : 0 }, (_, k) => {
  const rows = [], a = 0.25 + k * 0.2, c = Math.cos(a), n = Math.sin(a), far = Math.ceil(size * 1.6);
  for (let y = -far; y <= far; y++) for (let x = -far, from = null; x <= far + 1; x++) {
    const u = (x * c - y * n) / (size * 1.55), v = (x * n + y * c) / (size * 0.42 + 0.35), full = x <= far && Math.abs(u) <= 1 && Math.abs(v) <= (1 - Math.abs(u) ** 1.7) + 0.02;
    if (full && from === null) from = x; else if (!full && from !== null) { rows.push(y, from, x - 1); from = null; }
  }
  return Int8Array.from(rows);
}));

/** Puffs of cloud in every size, as rows: round, with small bumps, and flatter below. */
const PUFFS = Array.from({ length: 23 }, (_, size) => Array.from({ length: size ? 4 : 0 }, (_, k) => {
  const rows = [];
  for (let y = -size - 1; y <= size; y++) {
    const half = (side) => { const a = Math.atan2(y, side), far = size * (0.86 + 0.26 * noise(a * 2.2 + 9, size * 3 + k)) + 0.3, v = y > 0 ? y * 1.35 : y; return Math.round(Math.sqrt(Math.max(0, far * far - v * v))); };
    if (Math.abs(y > 0 ? y * 1.35 : y) <= size * 0.98 + 0.3) rows.push(y, -half(-1), half(1));
  }
  return Int8Array.from(rows);
}));

/** How hard it blows at x: slow gusts that travel from left to right. 0 to about 1. */
const gust = (x, t) => clamp(0.42 + 0.34 * Math.sin(t * 0.9 - x * 0.013) + 0.24 * Math.sin(t * 1.7 - x * 0.021 + 1.7), 0, 1);

/* ---------- what a picture is made with ---------- */
/** Runs a picture's `draw` once and keeps what it asks for as layers. Sizes are in big pixels. */
function build(scene, W, H, light) {
  const layers = [], sheet = () => new Uint32Array(W * H), C = Object.fromEntries(Object.entries(light ? scene.day : scene.night).map(([k, v]) => [k, Array.isArray(v) ? v.map(ink) : ink(v)]));
  /** The layer that stays still and is drawn on now; things that move start a new one. */
  const still = () => { const l = layers.at(-1); if (l?.still) return l; const n = { still: sheet(), top: H }; layers.push(n); return n; };
  const kit = {
    W, H, C, light, noise, dice,
    /** The sky: colours that run into each other from the top down, without a line anywhere. `ends` is where one gives way to the next. */
    sky(colours, ends) {
      const l = still(); l.top = 0;
      const at = colours.map((_, i) => (i === 0 ? ends[0] * 0.35 : i === colours.length - 1 ? ends[i - 1] + (1 - ends[i - 1]) * 0.6 : (ends[i - 1] + ends[i]) / 2));
      for (let y = 0; y < H; y++) for (let v = y / H, i = Math.max(0, at.findLastIndex((e) => v >= e)), f = i + clamp((v - at[i]) / ((at[i + 1] ?? 2) - at[i]), 0, 1), x = 0; x < W; x++) l.still[y * W + x] = ramp(colours, f, x, y);
    },
    /** Colours that run into each other: value(x, y) from 0 (the first) to 1 (the last). */
    fade(value, colours, x0 = 0, y0 = 0, x1 = W, y1 = H) {
      for (let y = Math.max(0, Math.round(y0)); y < y1; y++) for (let x = Math.max(0, Math.round(x0)); x < x1; x++) kit.dot(x, y, ramp(colours, clamp(value(x, y), 0, 1) * (colours.length - 1), x, y));
    },
    /** A colour from a list, f from 0 (the first) to 1 (the last), with everything in between. */
    tone(colours, f) { return ramp(colours, clamp(f, 0, 1) * (colours.length - 1), 0, 0); },
    /** Lets a colour lie thinly over what's drawn there on this layer: shadows and light. */
    veil(x, y, c, share) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const l = still(), a = l.still[y * W + x]; if (a) l.still[y * W + x] = blend(a, c, clamp(share, 0, 1)); },
    /** Looks at things in three dimensions, in metres: x to the right, y up, z away from us. `eye` is where we stand, `yaw` how far we look to the right,
        `f` how big things are, and cx, cy the place on the picture straight ahead (cy is the horizon). Near things cover far ones by themselves. */
    view({ eye, yaw = 0, f, cx, cy, sun = [-0.5, 0.7, -0.5], on }) {
      const [W, H, dot] = on ?? [kit.W, kit.H, kit.dot]; // `on` draws it on a small picture instead: [width, height, dot]
      const near = new Float32Array(W * H), S = Math.sin(yaw), K = Math.cos(yaw), sl = Math.hypot(...sun), sn = sun.map((v) => v / sl);
      const p = (x, y, z) => { const a = x - eye[0], b = y - eye[1], c = z - eye[2], d = a * S + c * K; return [cx + f * (a * K - c * S) / d, cy - f * b / d, d]; };
      const put = (x, y, q, c) => { const i = y * W + x; if (c && q >= near[i]) { near[i] = q; dot(x, y, c); } };
      const box = (pts) => { const bad = pts.some((q) => q[2] < 0.1), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return bad ? [0, 0, W - 1, H - 1] : [Math.max(0, Math.floor(Math.min(...xs))), Math.max(0, Math.floor(Math.min(...ys))), Math.min(W - 1, Math.ceil(Math.max(...xs))), Math.min(H - 1, Math.ceil(Math.max(...ys)))]; };
      const v = {
        p, scale: (x, y, z) => f / p(x, y, z)[2],
        /** A flat piece from corner o along a and b (at right angles). paint(u, v, x, y) gets metres along each, and gives 0 for a hole. */
        plane(o, a, b, paint) {
          const la = Math.hypot(...a), lb = Math.hypot(...b), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], w = [eye[0] - o[0], eye[1] - o[1], eye[2] - o[2]], top = -(n[0] * w[0] + n[1] * w[1] + n[2] * w[2]);
          const c = (i, j) => p(o[0] + a[0] * i + b[0] * j, o[1] + a[1] * i + b[1] * j, o[2] + a[2] * i + b[2] * j), [x0, y0, x1, y1] = box([c(0, 0), c(1, 0), c(0, 1), c(1, 1)]);
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const g = (x - cx) / f, r = [S + K * g, (cy - y) / f, K - S * g], t = top / (n[0] * r[0] + n[1] * r[1] + n[2] * r[2]); if (!(t > 0.05) || 1 / t < near[y * W + x]) continue;
            const q = [w[0] + r[0] * t, w[1] + r[1] * t, w[2] + r[2] * t], i = (q[0] * a[0] + q[1] * a[1] + q[2] * a[2]) / la, j = (q[0] * b[0] + q[1] * b[1] + q[2] * b[2]) / lb;
            if (i >= 0 && j >= 0 && i <= la && j <= lb) put(x, y, 1 / t, paint(i, j, x, y));
          }
        },
        /** A block between two corners. paint(side, u, v) with side 'top', 'left', 'right', 'front' (towards us) or 'back'; v runs up (or away, on top). */
        block([x0, y0, z0], [x1, y1, z1], paint) {
          const dx = [x1 - x0, 0, 0], dy = [0, y1 - y0, 0], dz = [0, 0, z1 - z0], side = (name, o, a, b) => v.plane(o, a, b, (i, j, x, y) => paint(name, i, j, x, y));
          if (eye[1] > y1) side('top', [x0, y1, z0], dx, dz); else if (eye[1] < y0) side('under', [x0, y0, z0], dx, dz);
          if (eye[0] < x0) side('left', [x0, y0, z0], dz, dy); else if (eye[0] > x1) side('right', [x1, y0, z0], dz, dy);
          if (eye[2] < z0) side('front', [x0, y0, z0], dx, dy); else if (eye[2] > z1) side('back', [x0, y0, z1], dx, dy);
        },
        /** Anything bent: at(u, v) gives a place, u and v from 0 to 1, in nu by nv pieces. paint(light, u, v) gets how much light falls on it (0 to 1). */
        shape(at, nu, nv, paint) {
          const g = []; let side = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
            const u = i / nu, w = j / nv, a = at(u, w), e = 0.01, c = clamp(w, 0.03, 0.97), o = at(u, c), m = at(u + (u > 0.5 ? -e : e), c), n = at(u, c + (w > 0.5 ? -e : e)), fu = u > 0.5 ? -1 : 1, fv = w > 0.5 ? -1 : 1;
            const A = [(m[0] - o[0]) * fu, (m[1] - o[1]) * fu, (m[2] - o[2]) * fu], B = [(n[0] - o[0]) * fv, (n[1] - o[1]) * fv, (n[2] - o[2]) * fv];
            let N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const l = Math.hypot(...N) || 1, d = [eye[0] - a[0], eye[1] - a[1], eye[2] - a[2]], face = (N[0] * d[0] + N[1] * d[1] + N[2] * d[2]) / l / Math.hypot(...d); side += face;
            const s = p(...a); g.push([s[0], s[1], 1 / s[2], (N[0] * sn[0] + N[1] * sn[1] + N[2] * sn[2]) / l, u, w, face]);
          }
          // The light falls on the side we see. Where it's seen almost along the surface, that's the same side as everywhere else.
          for (const q of g) q[3] = 0.5 + 0.5 * q[3] * (Math.abs(q[6]) < 0.35 ? Math.sign(side) || 1 : Math.sign(q[6]) || 1);
          const tri = (a, b, c) => {
            const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) < 1e-6 || a[2] < 0 || b[2] < 0 || c[2] < 0) return;
            const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.01)), x1 = Math.min(W - 1, Math.max(a[0], b[0], c[0]) + 0.01), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.01)), y1 = Math.min(H - 1, Math.max(a[1], b[1], c[1]) + 0.01);
            for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
              const i = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area, j = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area, h = 1 - i - j; if (i < -0.02 || j < -0.02 || h < -0.02) continue;
              const q = a[2] * i + b[2] * j + c[2] * h; if (q < near[y * W + x]) continue;
              const mix = (n) => a[n] * i + b[n] * j + c[n] * h; put(x, y, q, paint(clamp(mix(3), 0, 1), mix(4), mix(5), x, y));
            }
          };
          for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = g[j * (nu + 1) + i], b = g[j * (nu + 1) + i + 1], c = g[(j + 1) * (nu + 1) + i], d = g[(j + 1) * (nu + 1) + i + 1]; tri(a, b, c); tri(b, d, c); }
        },
        /** Something turned, like a cup: rings is a list of [height, radius] from the foot up. paint(light, angle, height share). */
        turned([x, y, z], rings, paint, round = 22) { v.shape((u, w) => { const q = clamp(w, 0, 1) * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(q)), e = q - i, h = rings[i][0] * (1 - e) + rings[i + 1][0] * e, r = rings[i][1] * (1 - e) + rings[i + 1][1] * e; return [x + Math.cos(u * 6.2832) * r, y + h, z + Math.sin(u * 6.2832) * r]; }, round, Math.max(6, (rings.length - 1) * 3), paint); },
        /** A soft round shadow or a pool of light on the floor at height y. */
        pool([x, y, z], rx, rz, c, share) { const n = v.scale(x, y, z) * Math.max(rx, rz); if (!(n > 0)) return; const [sx, sy] = p(x, y, z); for (let b = Math.floor(-n); b <= n; b++) { const Y = Math.round(sy + b); if (Y < 0 || Y >= H) continue; for (let a = Math.floor(-n * 1.3); a <= n * 1.3; a++) { const X = Math.round(sx + a); if (X < 0 || X >= W) continue; const g = (X - cx) / f, dy = (cy - Y) / f; if (!dy) continue; const t = (y - eye[1]) / dy; if (t <= 0 || near[Y * W + X] > 1.02 / t) continue; const px = eye[0] + (S + K * g) * t - x, pz = eye[2] + (K - S * g) * t - z, d = (px / rx) ** 2 + (pz / rz) ** 2; if (d < 1) kit.veil(X, Y, c, share * (1 - d) ** 0.7); } } },
      };
      return v;
    },
    dot(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) { const l = still(); l.still[y * W + x] = c; l.top = Math.min(l.top, y); } },
    disc(cx, cy, r, c) { for (let y = Math.ceil(-r); y <= r; y++) for (let x = Math.ceil(-r); x <= r; x++) if (x * x + y * y <= r * r) kit.dot(cx + x, cy + y, c); },
    /** A box from x0, y0 up to x1, y1, and an oval. The colour can be a function of the place, also from the oval's middle. */
    rect(x0, y0, x1, y1, c) { for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) kit.dot(x, y, typeof c === 'function' ? c(x, y) : c); },
    oval(cx, cy, rx, ry, c) { for (let y = Math.ceil(-ry); y <= ry; y++) for (let x = Math.ceil(-rx); x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) kit.dot(cx + x, cy + y, typeof c === 'function' ? c(x, y) : c); },
    /** Ground under the line `top(x)`. `paint(x, depth, y)` gives the colour. */
    ground(top, paint) {
      const l = still();
      for (let x = 0; x < W; x++) { const from = Math.max(0, Math.round(top(x))); l.top = Math.min(l.top, from); for (let y = from; y < H; y++) l.still[y * W + x] = paint(x, y - from, y); }
    },
    /** Clouds that drift. Each is a list of puffs [x, y, r, tone], the back ones first; tones go from shade to light. `speed` is big pixels a second. */
    clouds(list, tones, speed) {
      const wide = Math.round(W * 1.25), tile = new Uint32Array(wide * H);
      const puff = (cx, cy, r, c) => { for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.ceil(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) tile[y * wide + (x % wide + wide) % wide] = c; };
      for (const puffs of list) for (const [x, y, r, tone] of puffs) puff(x, y, r, tones[clamp(Math.round(tone), 0, tones.length - 1)]);
      layers.push({ tile, wide, speed });
    },
    /** Living clouds: they drift to the right and never stop billowing. `list` is clouds { x, y, w, h }, y at the foot.
        They come back round after `span` pixels. With `born`, a cloud grows out of nothing while it passes that x, so nothing is left of it.
        tones go from shade to light; `lit` (0 to 1) is how much of a cloud is light. */
    billows(list, tones, { speed = 2, span = W * 1.5, born = null, seed = 1, lit = 0.6, size = 1 } = {}) {
      const r = dice(seed), out = [];
      for (const { x, y, w, h } of list) {
        const n = r() * 90, big = clamp(h * 0.26, 1.5, 11 * size), top = (u) => h * Math.min(1, clamp(u, 0, 1) * 5, clamp(1 - u, 0, 1) * 5) ** 0.6 * (0.3 + 0.9 * clamp((noise(u * w / h * 1.1 + n, 3) - 0.2) * 1.5, 0, 1)), wavy = (u) => (noise(u * w / 17 + n, 11) - 0.5) * 0.5;
        const put = (px, up, rad, tone) => out.push({ x: x + px, y: y - up, r: rad, c: tones[clamp(tone, 0, tones.length - 1)], p: r() * 6.28, k: Math.floor(r() * 4), late: r() * 26 });
        // rows of puffs from f0 to f1 of the height; `wave` lets the lower edge run up and down
        const row = (f0, f1, k, tone, gap, wave = 0) => { for (let u = 0.02; u < 1; u += big * gap / w * (0.8 + r() * 0.5)) { const t = top(u), a = clamp(f0 + wavy(u) * wave, 0, 0.9); for (let up = t * a; up <= t * f1 + 0.1; up += big * gap * 1.1) put((u - 0.5) * w + (r() - 0.5) * big, up + (r() - 0.5) * big * 0.4, big * k * (0.65 + r() * 0.5), tone); } };
        row(0, 0.95, 0.95, 0, 0.8); // the body, in shade
        row(1 - lit, 0.98, 0.8, 1, 0.72, 1); // lighter further up
        row(1 - lit * 0.7, 1.02, 0.72, 2, 0.68, 1.3);
        for (let i = 0; i < w / big * 0.9; i++) { // lobes inside it, each lit from the upper right
          const u = 0.16 + r() * 0.68, up = top(u) * (0.25 + r() * 0.55), px = (u - 0.5) * w, rad = big * (0.45 + r() * 0.4), tone = up > top(u) * (1 - lit * 0.6) ? 2 : 1;
          put(px, up, rad, tone - 1); put(px + rad * 0.35, up + rad * 0.4, rad * 0.85, tone);
        }
        for (let i = 0; i < w / 11; i++) { const side = r() < 0.5 ? -1 : 1; put(side * w * (0.42 + r() * 0.24), (r() * 0.6 - 0.14) * h, big * (0.12 + r() * 0.26), r() < 0.5 ? 0 : 1); } // scraps
      }
      layers.push({ puffs: out, speed, span, born });
    },
    /** A few far birds that cross now and then: every `every` seconds. */
    birds(c, { every = 38, n = 5, y = H * 0.3, from = 0, seed = 2 } = {}) { const r = dice(seed); layers.push({ birds: Array.from({ length: n }, (_, i) => ({ x: -i * 7 - r() * 4, y: y + (i % 2 ? i * 2.2 : -i * 1.6), p: r() * 6.28 })), c, every, from }); },
    /** A shooting star, every `every` seconds. */
    meteor(c, { every = 24, from = 0 } = {}) { layers.push({ meteor: c, every, from }); },
    /** Something with leaves. `shape(v)` is half its width (0 to 1) at v, 0 at the top and 1 at the foot.
        tones go from dark to light; `rim` is the colour of the shaded left edge; `bend` is how far the top leans in the wind. */
    leaves({ x, y, w, h, shape, tones, rim, leaf = 3, bend = 3, seed = 1, sun = 0.5, dark = 0 }) {
      const r = dice(seed), out = [];
      const put = (px, v, size) => {
        const half = shape(v) * w / 2, nx = half ? px / half : 0;
        const lit = sun + nx * 0.3 - (v - 0.45) * dark + (noise((x + px) / (leaf * 2.6) + seed, (v * h) / (leaf * 2.2)) - 0.5) * 1.05;
        const tone = clamp(Math.floor(lit * tones.length), 0, tones.length - 1), edge = rim && nx < -0.8 + noise(v * h / 5, seed) * 0.26;
        if (x + px > W + 9 || x + px < -9) return; // never seen
        out.push({ x: x + px, y: y - (1 - v) * h, u: 1 - v, k: (1 - v) ** 1.4, p: r() * 6.28, s: TUFTS[clamp(Math.round(size), 1, 7)][Math.floor(r() * 7)], c: edge ? rim : tones[tone], b: edge ? rim : tones[Math.max(0, tone - 1)], o: v + r() * 0.16 - (edge ? -0.3 : tone * 0.035) });
      };
      const step = leaf * 0.86;
      for (let d = 0; d <= h; d += step) {
        const v = d / h, half = shape(v) * w / 2, size = leaf * (0.55 + 0.5 * Math.min(1, half / (leaf * 2.4)));
        for (let px = -half + r() * step; px < half; px += step * (1 + r() * 0.5)) put(px, clamp(v + (r() - 0.5) * 0.04, 0, 1), size * (0.8 + r() * 0.4));
        put(-half, v, size * 0.8); put(half, v, size * 0.8);
      }
      out.sort((a, b) => b.o - a.o);
      layers.push({ leaves: out, bend, x });
    },
    /** A small picture made once: paint(dot) draws it with dot(x, y, colour), 0,0 in the middle. */
    picture(w, h, draw) { const px = new Uint32Array(w * h), cx = w >> 1, cy = h >> 1; draw((x, y, c) => { x = Math.round(x) + cx; y = Math.round(y) + cy; if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; }); return { px, w, h, cx, cy }; },
    /** Small pictures that sway: { x, y, u, img }. u (0 to 1) is how far up the plant one is, so it moves along with the leaves there. */
    swaying(list, { bend = 3 } = {}) { layers.push({ swaying: list.map((o, i) => ({ p: i * 2.4, ...o })), bend }); },
    /** Vines that hang down and swing: { x, y, len, c, leaf }. c is a list of colours from top to tip. */
    vines(list) { layers.push({ vines: list.map((v, i) => ({ p: i * 1.9, thick: 1, ...v })) }); },
    /** Petals or leaves that come down on the wind, inside `box` [x0, y0, x1, y1]. */
    falling(colours, { n = 12, box = [0, 0, W, H], seed = 4, speed = 7, big = 1 } = {}) { const r = dice(seed); layers.push({ falling: Array.from({ length: n }, () => ({ x: r(), y: r(), v: 0.7 + r() * 0.7, p: r() * 6.28, c: colours[Math.floor(r() * colours.length)], b: r() < 0.5 ? big : 1 })), box, speed }); },
    /** Anything else that moves: draw(t, dot, mix) runs for every frame. mix(x, y, colour, share) lets what's behind show through. */
    live(draw) { layers.push({ live: draw }); },
    /** Leaves painted over any area: inside(x, y) says where (above 0; near 0 is the edge), tone(x, y) how light (0 to 1). They all stir, the edge the most. */
    foliage({ inside, tone, tones, leaf = 4, bend = 2, seed = 1, box = [0, 0, W, H], shade = true }) {
      const r = dice(seed), out = [], step = leaf * 0.8;
      for (let y = box[1] - leaf; y < box[3] + leaf; y += step) for (let x = box[0] - leaf; x < box[2] + leaf; x += step * 1.25) {
        const px = x + (r() - 0.5) * step * 1.6, py = y + (r() - 0.5) * step * 1.6, deep = inside(px, py), a = r(), b = r(), p = r() * 6.28; if (deep <= 0) continue;
        const i = clamp(Math.floor((tone(px, py) + (a - 0.5) * 0.24) * tones.length), 0, tones.length - 1), size = clamp(Math.round(leaf * (0.75 + b * 0.5)), 1, 8);
        out.push({ x: px, y: py, u: 0.5, k: 0.35 + 0.65 * Math.max(0, 1 - deep / 26), p, s: STROKES[size][Math.floor(a * 4.99)], c: tones[i], b: shade ? tones[Math.max(0, i - 1)] : tones[i], o: b * 0.6 - i * 0.12 });
      }
      out.sort((a, b) => b.o - a.o);
      layers.push({ leaves: out, bend, x: (box[0] + box[2]) / 2 });
    },
    /** Blades of grass along the line `top(x)`. */
    grass(top, colours, { every = 5, high = 3, seed = 3, from = 0, to = W } = {}) {
      const r = dice(seed), blades = [];
      for (let x = from; x < to; x += 1 + r() * every * 2) blades.push({ x: Math.round(x), y: Math.round(top(x)), h: 1 + Math.round(r() * high), c: colours[Math.floor(r() * colours.length)], p: r() * 6.28 });
      layers.push({ blades });
    },
    /** Points that come and go, like stars: { x, y, p, v, dim }. p and v are when and how often; a higher dim (-1 to 1) keeps them dark longer. */
    glints(list, c) { layers.push({ glints: list, c }); },
  };
  scene.draw(kit);
  return { layers, W, H };
}

/** Draws one moment. The still sky and clouds are only put together again when a cloud has moved a pixel. */
function paint(pic, buf, t) {
  const { layers, W, H } = pic, last = layers.findLastIndex((l) => l.tile), key = layers.map((l) => (l.tile ? Math.floor(t * l.speed) : '')).join();
  const over = (src, top) => { for (let i = top * W, n = W * H; i < n; i++) if (src[i]) buf[i] = src[i]; };
  const lay = (l) => {
    if (l.still) { over(l.still, l.top); return; }
    if (l.tile) {
      const by = Math.floor(t * l.speed) % l.wide;
      for (let y = 0; y < H; y++) for (let x = 0, a = y * W, s = l.wide - by; x < W; x++, a++) { const c = l.tile[y * l.wide + (s + x) % l.wide]; if (c) buf[a] = c; }
      return;
    }
    if (l.glints) { for (const g of l.glints) if (Math.sin(t * g.v + g.p) > (g.dim ?? -0.55)) buf[g.y * W + g.x] = l.c; return; }
    if (l.live) {
      l.live(t, (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; }, (x, y, c, share) => {
        x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
        const at = y * W + x, a = buf[at], k = Math.round(share * 256), j = 256 - k;
        buf[at] = (0xff000000 | ((a & 0xff00ff) * j + (c & 0xff00ff) * k >>> 8) & 0xff00ff | ((a & 0xff00) * j + (c & 0xff00) * k >>> 8) & 0xff00) >>> 0;
      });
      return;
    }
    if (l.swaying) {
      for (const o of l.swaying) {
        const g = gust(o.x, t - (1 - o.u) * 0.3), { px, w, h, cx, cy } = o.img;
        const x0 = Math.round(o.x + l.bend * o.u ** 1.4 * (g * 1.5 - 0.35) + Math.sin(t * 1.6 + o.p) * 0.6) - cx, y0 = Math.round(o.y + Math.cos(t * 1.3 + o.p) * 0.5) - cy;
        for (let y = Math.max(0, -y0); y < h && y0 + y < H; y++) for (let x = Math.max(0, -x0); x < w && x0 + x < W; x++) { const c = px[y * w + x]; if (c) buf[(y0 + y) * W + x0 + x] = c; }
      }
      return;
    }
    if (l.vines) {
      const dot = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = c; };
      for (const v of l.vines) for (let i = 0; i < v.len; i++) {
        const f = i / v.len, g = gust(v.x, t - f * 0.5), x = Math.round(v.x + (g * 9 - 2.5) * f ** 1.6 * v.len / 70 + Math.sin(t * 1.4 + v.p - f * 2) * 1.6 * f + Math.sin(i * 0.13 + v.p) * 1.2), y = Math.round(v.y) + i, c = v.c[Math.min(v.c.length - 1, Math.floor(f * v.c.length))];
        dot(x, y, c); if (v.thick > 1 && f < 0.6) dot(x + 1, y, c);
        const k = (i + Math.round(v.p * 3)) % 11; if (i > 5 && k < 3) { const side = Math.floor(i / 11) % 2 ? 1 : -1; dot(x + side * (k + 1), y, v.leaf ?? c); dot(x + side * (k + 1), y + 1, v.leaf ?? c); if (k === 1) dot(x + side * 3, y, v.leaf ?? c); }
      }
      return;
    }
    if (l.falling) {
      const [x0, y0, x1, y1] = l.box, w = x1 - x0, h = y1 - y0;
      for (const f of l.falling) {
        const down = f.y * h + t * l.speed * f.v, y = Math.floor(y0 + down % h), x = Math.floor(x0 + ((f.x * w + t * l.speed * 0.9 * f.v + Math.sin(t * 1.5 + f.p) * 5 + spot(Math.floor(down / h), 3) * w) % w + w) % w), turn = Math.sin(t * 3 + f.p);
        for (let i = 0; i <= f.b; i++) for (let j = 0; j <= (f.b > 1 ? 1 : 0); j++) { const px = x + i, py = y + (turn > 0 ? j : (i + j) >> 1); if (px < x1 && py < y1 && px >= 0 && px < W && py >= 0 && py < H) buf[py * W + px] = f.c; }
      }
      return;
    }
    if (l.puffs) {
      const by = Math.floor(t * l.speed), start = (l.born ?? 0) - 90;
      for (const f of l.puffs) {
        let x = ((f.x + by - start) % l.span + l.span) % l.span + start;
        const grown = l.born === null ? 1 : clamp((x - l.born - f.late) / 46, 0, 1); if (!grown) continue;
        const g = gust(x, t), size = Math.round(f.r * grown * (1 + 0.1 * Math.sin(t * 0.9 + f.p))); if (size < 1) continue;
        x = Math.round(x + Math.sin(t * 0.7 + f.p) * (0.5 + g)); const y = Math.round(f.y + Math.cos(t * 0.8 + f.p * 1.6) * (0.4 + g * 0.6)), s = PUFFS[Math.min(size, 22)][f.k];
        for (let i = 0; i < s.length; i += 3) { const yy = y + s[i], from = Math.max(0, x + s[i + 1]), to = Math.min(W - 1, x + s[i + 2]); if (yy >= 0 && yy < H && to >= from) buf.fill(f.c, yy * W + from, yy * W + to + 1); }
      }
      return;
    }
    if (l.birds) {
      const dot = (x, y) => { if (x >= l.from && x < W && y >= 0 && y < H) buf[y * W + x] = l.c; }, far = l.from + ((t + l.every * 0.8) % l.every) * 17;
      for (const b of l.birds) { const x = Math.round(far + b.x), y = Math.round(b.y + Math.sin(t * 0.8 + b.p) * 2), up = Math.round(Math.sin(t * 7 + b.p) * 1.2); dot(x, y); dot(x - 1, y - (up > 0 ? 1 : 0)); dot(x + 1, y - (up > 0 ? 1 : 0)); dot(x - 2, y - up); dot(x + 2, y - up); }
      return;
    }
    if (l.meteor) {
      const at = (t + l.every * 0.7) % l.every, n = Math.floor(t / l.every); if (at > 0.8) return;
      const x0 = l.from + spot(n, 5) * (W - l.from) * 0.7, y0 = spot(n, 8) * H * 0.2;
      for (let i = 0; i < 16; i++) { const d = at * 95 - i, x = Math.round(x0 + d), y = Math.round(y0 + d * 0.42); if (d > 0 && (i < 9 || i % 2) && x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = l.meteor; }
      return;
    }
    if (l.blades) {
      for (const b of l.blades) {
        const lean = gust(b.x, t) * 1.7 + Math.sin(t * 2.6 + b.p) * 0.45;
        for (let i = 0; i < b.h; i++) { const x = b.x + Math.round(lean * (i + 0.5) / 2), y = b.y - i - 1; if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = b.c; }
      }
      return;
    }
    const head = gust(l.x, t), foot = gust(l.x, t - 0.3), nod = 0.16 * Math.sin(t * 1.9 + l.x) - 0.35;
    for (const f of l.leaves) {
      const g = foot + (head - foot) * f.u, sway = l.bend * f.k * (g * 1.5 + nod), shake = 0.25 + g * 0.5;
      const x = Math.round(f.x + sway + Math.sin(t * 2.7 + f.p) * shake), y = Math.round(f.y + Math.cos(t * 2.1 + f.p * 1.7) * shake * 0.8), s = f.s;
      // twice: its shadow, a step down and to the left, then the tuft itself
      for (let d = 1; d >= 0; d--) for (let i = 0; i < s.length; i += 3) {
        const yy = y + s[i] + d; if (yy < 0 || yy >= H) continue;
        const from = Math.max(0, x + s[i + 1] - d), to = Math.min(W - 1, x + s[i + 2] - d), c = d ? f.b : f.c;
        for (let a = yy * W + from, n = yy * W + to; a <= n; a++) buf[a] = c;
      }
    }
  };
  if (pic.key !== key) { layers.slice(0, last + 1).forEach(lay); pic.back = buf.slice(); pic.key = key; } else buf.set(pic.back);
  for (let i = last + 1; i < layers.length; i++) lay(layers[i]);
}

/* ---------- on the page ---------- */
let kept = null;
let on = null; // what's on the page now
let timer = 0, seen = true, begin = 0; // a picture starts from the same moment each time you come back, with the clouds clear of the greeting
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const now = () => performance.now() / 1000;
function frame() { if (!on?.pic) return; paint(on.pic, on.buf, now() - begin); on.ctx.putImageData(on.image, 0, 0); }
/** Runs only while the picture can be seen. */
function run() {
  clearInterval(timer); timer = 0;
  if (!on?.pic) return;
  if (seen || !on.drawn) { frame(); on.drawn = true; }
  if (seen && !document.hidden && !calm.matches) timer = setInterval(frame, 1000 / FPS);
}
function size() {
  if (!on) return;
  const scene = SCENES[on.tint], { clientWidth: w, clientHeight: h } = on.box, W = Math.ceil(w / scene.px), H = Math.ceil(h / scene.px);
  if (!W || !H) { clearInterval(timer); on.pic = null; on.made = ''; return; }
  const made = `${on.tint} ${on.light} ${W} ${H}`; if (made === on.made) return;
  on.made = made; on.drawn = false; on.canvas.width = W; on.canvas.height = H;
  on.canvas.style.width = `${W * scene.px}px`; on.canvas.style.height = `${H * scene.px}px`;
  on.image = on.ctx.createImageData(W, H); on.buf = new Uint32Array(on.image.data.buffer);
  if (kept?.made !== made) kept = { made, pic: build(scene, W, H, on.light) }; // the last one is kept, so coming back to it takes no time
  on.pic = kept.pic; on.pic.key = null;
  run();
}
function stop() { clearInterval(timer); timer = 0; on?.sees.disconnect(); on?.near.disconnect(); on?.canvas.remove(); on = null; }

/** Shows the theme's picture in `box`, or takes it away: showScene(null). Calling it again with the same things costs nothing. */
export function showScene(box, tint, light = true) {
  if (!box || !hasScene(tint)) { if (on) stop(); return; }
  if (on && (on.box !== box || !box.contains(on.canvas))) stop();
  if (!on) {
    begin = now();
    const canvas = document.createElement('canvas'); canvas.className = 'scene-c'; canvas.setAttribute('aria-hidden', 'true'); box.append(canvas);
    let wait = 0;
    on = { box, canvas, ctx: canvas.getContext('2d'), sees: new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(size, 120); }) };
    // scrolled away: nothing is drawn until it's back
    seen = true; on.near = new IntersectionObserver((l) => { if (seen !== l.at(-1).isIntersecting) { seen = !seen; run(); } }); on.near.observe(box);
    on.sees.observe(box);
  }
  on.tint = tint; on.light = light; size();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) begin = now(); run(); });
calm.addEventListener('change', run);
