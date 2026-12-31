// Cafe: a little coffee shop on a street corner, seen from across the road: someone on a stool at the window and a cat in the door. Bright by day; by night
// its windows and lamps light the street in pale butter. The greeting is at the left (up to 550px of the page), in front of open sky.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#5c7fb5', '#6b8fc1', '#82a4cd', '#a3bfdc'], cloud: ['#86a7d0', '#a0bcdc', '#c4d6e8'], far: '#7b9cc8', far2: '#6a8bba', far3: '#587aac', pane: '#a9c3dd', road: ['#4d5c86', '#59698f'], walk: ['#cbbf9f', '#ddd0ac', '#fbeec0'], kerb: '#8f8f9c',
    brick: ['#dccda6', '#ebdfbb', '#f2e7c6', '#f8efd4'], wood: ['#222a55', '#34406e', '#4a5788', '#6d7aa8'], sign: '#34406e', neon: '#fff6d8', neon2: '#f6cf5e', tube: '#4a5788', awning: ['#fff6d8', '#f6cf5e', '#ebdcae', '#ddb041'],
    in: ['#f3cd66', '#f9dc86', '#fdeba8', '#fff6d0'], thing: ['#cfa04a', '#a97f3a'], glass: '#fffdf2', lantern: ['#c99a2e', '#edbf48', '#f9da7c', '#fff0b8'], leaf: ['#33604f', '#4b7c5d', '#6c9b6b', '#98bd7c'], pot: ['#8a7450', '#b39a6c'],
    hair: '#222038', skin: ['#c98f6c', '#e8b48c'], shirt: ['#7c8fb8', '#a3b4d4', '#c9d5e8'], jean: ['#222a55', '#34406e'], cat: '#222038', eye: '#f6cf5e', post: ['#222a55', '#4a5788'], bulb: '#fff6d8', beam: '#fdeba8', star: '#ffffff',
  },
  night: {
    sky: ['#0f1430', '#141b3d', '#1a2348', '#223059'], cloud: ['#1a2348', '#243056', '#2f3d68'], far: '#1c274f', far2: '#162044', far3: '#111938', pane: '#f2d67c', road: ['#0b1026', '#10162f'], walk: ['#1c264b', '#3a4568', '#8f8d80'], kerb: '#131a38',
    brick: ['#1d2850', '#243260', '#2a3a72', '#35467f'], wood: ['#0b1026', '#141c3e', '#22305f', '#46568a'], sign: '#111938', neon: '#fff3c4', neon2: '#ffe9a0', tube: '#2a3a72', awning: ['#c9c6a8', '#a99a5f', '#a3a18c', '#857a4c'],
    in: ['#dcc673', '#f2d67c', '#ffe9a0', '#fff3c4'], thing: ['#b59f5a', '#7d7350'], glass: '#fffbe6', lantern: ['#a8964f', '#e3cb78', '#ffe9a0', '#fff8dc'], leaf: ['#0f1c33', '#1a2f42', '#2f4c55', '#6d8468'], pot: ['#1a2348', '#46568a'],
    hair: '#090d1f', skin: ['#7d6a5e', '#d6b48e'], shirt: ['#131b3a', '#22305f', '#6b7596'], jean: ['#0b1026', '#141c3e'], cat: '#090d1f', eye: '#ffe9a0', post: ['#080c1e', '#2f3d68'], bulb: '#fff3c4', beam: '#ffe9a0', star: '#dfe6f7',
  },
  draw(k) {
    const { W, H, C, light, noise } = k, small = W < 420, clear = small ? W * 0.55 : Math.min(300, W * 0.55), room = W - clear, R = Math.round, { tone } = k;
    const z = Math.min(H / 160, 1.3), corner = clear + (small ? 0.24 : 0.29) * Math.min(room, 330 * z), f = 312 * z, cy = H * 0.9 - 59 * z;
    // Metres from the corner of the house: x along its front, z into the street beside it.
    const v = k.view({ eye: [-4, 1.55, -7.2], yaw: 0.45, f, cx: corner - 18 * z, cy }), wide = 17, dim = (c, by) => tone([c, C.wood[0]], by);

    // The sky, thin clouds and the town far off, pale behind the greeting.
    k.sky(C.sky, [0.18, 0.36, 0.54]);
    if (!light) { const r = k.dice(9); k.glints(Array.from({ length: R(W / 9) }, () => ({ x: R(r() * corner), y: R(r() * H * 0.42), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > clear || d.y < H * 0.24), C.star); }
    k.billows([[0.1, 0.2, 70], [0.36, 0.24, 60], [0.75, 0.17, 80]].map(([x, y, w]) => ({ x: x * W * 1.1, y: H * y, w: w * z, h: 9 * z })), C.cloud, { speed: 1.8, span: W * 1.1, seed: 15 });
    const r = k.dice(23), lights = [];
    for (const [tall, across, c, n] of [[30, 17, C.far, 0.25], [19, 22, C.far2, 0.45]]) for (let x = -5; x < corner;) { const w = across * z * (0.6 + r() * 0.8), top = cy - tall * z * (0.35 + r() * 0.65); k.rect(x, top, x + w, cy + 2, (a, y) => tone([c, C.sky[2]], (x < clear * 0.7 ? Math.max(n, 0.7) : n) + (1 - (x < clear * 0.7 ? Math.max(n, 0.7) : n)) * (Math.max(0, y - top) / (cy + 2 - top)) ** 1.5)); if (!light) for (let q = 0; q < 3; q++) if (r() < 0.4) lights.push({ x: R(x + 2 + r() * (w - 4)), y: R(top + 3 + r() * (cy - top - 4)), p: r() * 6.28, v: 0.3, dim: -0.8 }); x += w; }
    if (!light) k.glints(lights.filter((d) => d.x > clear * 0.8 && d.x < W), C.pane);

    // The street and the pavement around the corner, with the light of the shop on it.
    const glowAt = (x, d) => Math.max(0, 1 - Math.hypot(Math.max(0, 0.6 - x, x - 4.4) / 1.6, d / 2.6)) * 0.9 + Math.max(0, 1 - Math.hypot((x - 5.6) / 1.1, d / 2.4)) * 0.8;
    v.plane([-60, -0.14, -7], [100, 0, 0], [0, 0, 160], (a, b, x, y) => { const far = Math.min(1, Math.max(0, (b - 6) / 45)); return tone([C.road[0], C.road[1], C.far2, C.sky[2]], 0.1 + far ** 0.55 * 0.9); });
    v.block([-2.3, -0.14, -2.5], [wide + 6, 0, 30], (side, a, b) => {
      if (side !== 'top') return tone([C.kerb, C.road[0]], b < 0.03 ? 0.7 : 0.25);
      const x = a - 2.3, d = b - 2.5, seam = (a % 0.75 < 0.03 || b % 0.75 < 0.035) && d < 9 ? 0.18 : 0, under = d > -0.95 && x > -0.4 ? 0.2 : 0, shade = Math.max(0, 1 - Math.hypot(Math.max(0, -x), 0) / 0.5) * (d > 0 ? 0.3 : 0);
      return tone(C.walk, 0.42 + (noise(Math.floor(a / 0.75) * 5, Math.floor(b / 0.75) * 3) - 0.5) * 0.18 - seam - under - shade - (light ? 0 : 0.36) + (d < 0 ? glowAt(x, -d) * (light ? 0.45 : 0.9) : 0));
    });

    // The house. Brick above, dark wood around the windows; the side street gets the sun by day.
    const brick = (a, y, lit) => { const line = Math.floor(y / 0.13), off = (line % 2) * 0.15, joint = y % 0.13 < 0.025 || (a + off) % 0.3 < 0.025; return tone(C.brick, lit + (joint ? -0.3 : (noise(Math.floor((a + off) / 0.3) * 3.1, line * 2.7) - 0.5) * 0.45)); };
    const W0 = 0.55, W1 = 4.55, D0 = 5.15, D1 = 6.45, top = 2.2, foot = 0.95;
    const upper = [[0.9, 1.9], [3.1, 4.1], [5.3, 6.3], [7.5, 8.5], [9.7, 10.7], [11.9, 12.9]];
    v.plane([0, 0, 0], [wide, 0, 0], [0, 6, 0], (a, y, X, Y) => {
      if (y > 3.1) {
        const w = upper.findIndex(([p, q]) => a > p && a < q); if (w >= 0 && y > 3.55 && y < 5) { const [p, q] = upper[w], e = Math.min(a - p, q - a, y - 3.55); if (e < 0.08 || Math.abs(a - (p + q) / 2) < 0.035) return tone([C.wood[1], C.wood[3]], e < 0.03 ? 0.2 : 0.75); return w === 1 && !light ? tone(C.in, 0.3 + (y - 3.6) * 0.3) : light ? tone(C.sky, 0.15 + ((a * 0.7 + y) % 0.9) * 0.9) : tone([C.wood[0], C.wood[2]], (y - 3.5) * 0.5); }
        return brick(a, y, (light ? 0.55 : 0.42) - Math.max(0, 3.6 - y) * 0.3);
      }
      if (a > W0 && a < W1 && y > foot && y < top) return 0; if (a > D0 && a < D1 && y < top) return 0;
      if (a > 7.3 && a < 10.4 && y > foot && y < top) return 0;
      const plank = a % 0.24, shade = y > 1.35 && a < 5 ? (y - 1.35) * 0.3 : 0, near = Math.min(...[[W0, W1, foot], [D0, D1, 0], [7.3, 10.4, foot]].map(([p, q, g]) => Math.max(p - a, a - q, g - y, y - top)));
      if (near < 0.1) return tone([C.wood[0], C.wood[3]], near < 0.025 ? 0.35 : 0.72 - shade); return tone([C.wood[0], C.wood[1], C.wood[2]], (plank < 0.03 ? 0.05 : 0.42 + (plank < 0.06 ? 0.2 : 0)) - shade - Math.max(0, 0.35 - y) * 0.5 + 0.05 * noise(a * 9, y * 2));
    });
    v.plane([0, 0, 0], [0, 0, 7], [0, 6, 0], (a, y) => {
      if (a > 0.8 && a < 2.4 && y > foot && y < top) return 0;
      const near = Math.max(0.8 - a, a - 2.4, foot - y, y - top); if (near < 0.1) return tone([C.wood[0], C.wood[3]], near < 0.03 ? 0.4 : 0.85);
      if (y > 3.6 && y < 5 && ((a > 1.2 && a < 2) || (a > 3 && a < 3.8))) { const e = Math.min(Math.abs(a - 1.2), Math.abs(a - 2), Math.abs(a - 3), Math.abs(a - 3.8), y - 3.6); return e < 0.08 ? C.wood[2] : tone(C.sky, light ? 0.75 : 0.2); }
      if (y < 0.5) return tone(C.wood, 0.35 + (y > 0.45 ? 0.35 : 0)); return brick(a, y, (light ? 0.86 : 0.18) - Math.max(0, 0.8 - y) * 0.15);
    });
    // Inside there is a real room: floor, walls, shelves, lamps.
    const warm = (x, y, d) => 0.5 + 0.42 * Math.max(0, 1 - Math.hypot((x % 1.5) - 0.75, (y - 1.75) * 0.9, (d - 1.2) * 0.7) / 1.5) - (y < 0.4 ? 0.12 : 0);
    v.plane([0.08, 0, 2.6], [wide, 0, 0], [0, 2.4, 0], (a, y) => tone(C.in, warm(a, y, 2.4) - 0.1 - (y < 0.95 ? 0.2 : 0)));
    v.plane([0.08, 0.02, 0.02], [wide, 0, 0], [0, 0, 2.6], (a, b) => tone([C.thing[1], C.in[0], C.in[1]], 0.35 + b * 0.12)); v.plane([0.08, 2.38, 0.02], [wide, 0, 0], [0, 0, 2.6], (a, b) => tone(C.in, 0.35 + b * 0.1));
    v.plane([6.9, 0, 0.02], [0, 0, 2.6], [0, 2.4, 0], (a, y) => tone(C.in, 0.28 + 0.12 * a));
    const thing = (side, c = C.thing) => tone([c[1], c[0]], side === 'top' ? 1 : side === 'left' ? 0.75 : 0.25);
    const q = k.dice(5); for (const [a, b] of [[0.7, 2.6], [3, 4.9], [8, 10]]) for (const y of [1.25, 1.75]) { v.block([a, y, 2.3], [b, y + 0.05, 2.6], (e) => thing(e)); for (let x = a + 0.1; x < b - 0.15; x += 0.2 + q() * 0.2) { const h = 0.12 + q() * 0.17, c = q() < 0.3 ? [C.leaf[1], C.leaf[2]] : C.thing; v.block([x, y + 0.05, 2.36], [x + 0.12, y + 0.05 + h, 2.5], (e) => thing(e, c)); } }
    v.block([2.4, 0, 1.5], [6, 1.05, 2], (side, a, b) => tone([C.thing[1], C.thing[0], C.in[1]], side === 'top' ? 1 : (side === 'left' ? 0.45 : 0.25) - (a % 0.4 < 0.05 ? 0.15 : 0)));
    for (const x of [1.1, 2.5, 3.9, 8.4]) { v.block([x - 0.012, 2, 0.98], [x + 0.012, 2.4, 1.02], () => C.thing[1]); v.turned([x, 1.78, 1], [[0, 0.2], [0.1, 0.16], [0.2, 0.05]], (l, a, h) => (h < 0.12 ? C.glass : tone([C.thing[1], C.thing[0]], l))); }
    for (const x of [1.85, 3.2, 8.8]) v.block([x, foot, 0], [x + 0.07, top, 0.08], (e) => C.wood[e === 'left' ? 3 : 2]);
    for (const [x0, y0, x1] of [[W0 + 0.3, 1.2, 0.5], [3.4, 1.15, 0.4]]) for (const o of [0, 0.12]) for (let i = 0; i < 1; i += 0.02) { const [x, y] = v.p(x0 + o + i * x1, y0 + i * 0.85, 0); k.veil(x, y, C.glass, 0.4); } // a shine on the glass
    // The thick edges of the window and the door, and the bar outside.
    v.plane([W1, foot, 0], [0, 0, 0.25], [0, top - foot, 0], () => C.wood[2]); v.plane([D1, 0, 0], [0, 0, 0.25], [0, top, 0], () => C.wood[2]);
    v.block([W0 - 0.1, foot - 0.04, -0.34], [W1 + 0.1, foot + 0.04, 0.1], (side) => tone([C.wood[0], C.thing[1], C.thing[0], C.in[1]], side === 'top' ? 0.85 : side === 'left' ? 0.6 : 0.32));
    for (const x of [0.8, 2.5, 4.3]) v.block([x, 0.62, -0.26], [x + 0.06, foot - 0.04, 0], () => C.wood[0]);
    // The door stands open towards us.
    v.plane([D1, 0.02, 0], [0.34, 0, -0.62], [0, top - 0.06, 0], (a, y) => { const e = Math.min(a, 0.7 - a, y, top - 0.08 - y); return e < 0.08 || Math.abs(y - 0.95) < 0.04 ? tone([C.wood[1], C.wood[3]], e < 0.02 ? 0.3 : 0.9) : tone(C.in, 0.25 + 0.3 * y / top + (Math.abs(y - a * 1.6 - 1) < 0.12 ? 0.3 : 0)); });
    v.block([D0 - 0.1, 0, -0.35], [D1 + 0.1, 0.07, 0], (side) => tone(C.walk, side === 'top' ? 0.85 : 0.1));
    // Ledges, and the sign: a long box that stands out from the wall and runs around the corner.
    for (const [a, b] of upper) v.block([a - 0.08, 3.46, -0.12], [b + 0.08, 3.55, 0], (side) => tone(C.brick, side === 'top' ? 1 : side === 'left' ? 0.8 : 0.15));
    const s0 = 2.46, s1 = 3.1, out = -0.24; v.block([-0.1, s0, out], [wide, s1, 0], (side, a, y) => tone([C.wood[0], C.sign, C.wood[2], C.wood[3]], side === 'left' ? 0.62 : side === 'under' ? 0.05 : y > s1 - s0 - 0.05 ? 0.95 : y < 0.04 ? 0.6 : 0.36 - 0.05 * y));
    v.block([-0.16, s1, out - 0.07], [wide, s1 + 0.07, 0], (side) => C.wood[side === 'left' ? 3 : 2]); v.block([-0.1, s0, 0], [0, s1, 5], (side, a, y) => tone([C.sign, C.wood[3]], 0.55 + (y > s1 - s0 - 0.05 ? 0.3 : 0)));
    const lit = [], u = 0.082, ink = (x, y, c) => { const [a, b] = v.p(x, y, out - 0.02); lit.push([R(a), R(b), c]); };
    const ccx = 2.45, ccy = s0 + 0.35; for (let a = 0; a < 6.283; a += 0.04) { const y = -Math.sin(a) * 3.8 * u, x = Math.cos(a) * 4.6 * u; for (const d of [1, 0.9]) { if (y < 2 * u) ink(ccx + x * d, ccy + y * d, 0); ink(ccx + 5 * u + Math.cos(a) * 1.8 * u * d, ccy + Math.sin(a) * 1.7 * u * d, 0); } }
    for (let x = -4; x <= 4; x += 0.3) { ink(ccx + x * u, ccy + 2.2 * u, 0); ink(ccx + x * u, ccy + 1.8 * u, 0); } for (const e of [-1.7, 1.7]) for (let j = 0; j < 1.2; j += 0.3) ink(ccx + e * u, ccy + (1 - j) * u, 1); for (let a = 0.4; a < 2.75; a += 0.12) ink(ccx + Math.cos(a) * 1.7 * u, ccy - (0.6 + Math.sin(a) * 1.2) * u, 1);

    // The awning leans out over the window: its cloth, the scalloped edge, and the open end.
    const A0 = 0.3, A1 = 4.8, stripe = (a) => Math.floor((a - A0) / 0.375) % 2, cloth = (n, b) => tone(n ? [C.awning[3], C.awning[1]] : [C.awning[2], C.awning[0]], b);
    v.shape((a, b) => [A0 + (A1 - A0) * a, 2.46 - 0.4 * b - 0.03 * Math.sin(b * 3.1), -0.95 * b], 24, 5, (l, a, b) => cloth(stripe(A0 + a * (A1 - A0)), 1 - b * 0.45));
    v.plane([A0, 1.9, -0.95], [A1 - A0, 0, 0], [0, 0.17, 0], (a, y) => { const e = (a % 0.375) / 0.375 * 2 - 1; return y < 0.09 * (1 - Math.sqrt(1 - e * e)) + 0.005 ? 0 : cloth(stripe(A0 + a), 0.3); });
    v.shape((a, b) => [A0, 2.46 - 0.4 * a - 0.17 * b * a, -0.95 * a], 4, 3, () => cloth(1, 0.55));
    // Pots, and round shadows under what stands about.
    const pot = (x, d, w, h) => { v.pool([x + 0.12, 0, d - 0.02], w * 1.7, w * 1.3, C.wood[0], 0.45); v.turned([x, 0, d], [[0, w * 0.72], [h * 0.82, w], [h * 0.84, w * 1.12], [h, w * 1.12], [h, w * 0.9]], (l) => tone(C.pot, 1.25 - l * 0.2 - (1 - l) * 1.3)); };
    pot(0.12, -0.5, 0.2, 0.36);
    const shrub = (x, d, y, w, h, seed) => { const [a, b, e] = v.p(x, y, d), g = f / e; k.leaves({ x: a, y: b, w: w * g, h: h * g, shape: (n) => Math.sin(Math.PI * (0.1 + n * 0.78)) ** 0.7, tones: C.leaf, leaf: 2.3 * z, bend: 1.6 * z, seed, sun: 0.62, dark: 0.75 }); };
    // The lamp post on the corner of the pavement.
    const L = [-1.85, 1.5]; v.pool([L[0], 0, L[1]], 0.3, 0.25, C.wood[0], 0.4); const metal = (l) => tone([C.post[0], C.post[1]], (1 - l) * 0.2 + l * 0.9);
    v.turned([L[0], 0, L[1]], [[0, 0.13], [0.25, 0.12], [0.3, 0.06], [2.5, 0.045], [2.52, 0.14], [2.56, 0.14]], metal, 10); v.turned([L[0], 2.56, L[1]], [[0, 0.09], [0.3, 0.14]], () => C.bulb, 8); v.turned([L[0], 2.86, L[1]], [[0, 0.19], [0.12, 0.08], [0.2, 0.01]], metal, 10);
    const stool = [3.05, -0.72]; if (!small) { // a stool
      const [x, d] = stool; v.pool([x, 0, d], 0.4, 0.35, C.wood[0], 0.5); v.turned([x, 0.7, d], [[0, 0.17], [0.06, 0.19], [0.07, 0.01]], (l) => tone([C.wood[1], C.wood[3]], l * 1.1), 14);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.shape((n, m) => [x + a * (0.2 - m * 0.08) + n * 0.035, m * 0.7, d + b * (0.2 - m * 0.08)], 1, 6, () => C.wood[b < 0 ? 0 : 1]); v.block([x - 0.16, 0.26, d - 0.17], [x + 0.16, 0.29, d - 0.15], () => C.wood[0]);
    }
    if (!small) v.turned([3.62, foot + 0.04, -0.2], [[0, 0.05], [0.13, 0.075], [0.13, 0.06]], (l) => tone(C.lantern, l));

    shrub(0.12, -0.5, 0.32, 0.62, 0.72, 8);

    // The neon, the lanterns and the lamp.
    const near = new Map(); for (const [x, y] of lit) for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const d = Math.hypot(a, b); if (d < 4.5) { const at = (y + b) * W + x + a; near.set(at, [x + a, y + b, Math.max(near.get(at)?.[2] ?? 0, 0.34 * (1 - d / 4.8))]); } }
    const lamps = [4.88].map((x, i) => { const [a, b, d] = v.p(x, s0, -0.45); return { x: a, y: b, p: i * 1.8, s: f * 0.027 / d }; }), [lx, ly, ld] = v.p(L[0], 2.72, L[1]);
    const halo = (mix, x, y, far, share) => { for (let b = Math.floor(-far); b <= far; b++) for (let a = Math.floor(-far); a <= far; a++) { const d = Math.hypot(a, b) / far; if (d < 1) mix(x + a, y + b, C.beam, share * (1 - d) ** 1.5); } };
    k.live((t, dot, mix) => {
      const dip = !light && (t % 11 < 0.16 || (t % 11 > 0.34 && t % 11 < 0.42)); // the tube flickers now and then
      if (!light && !dip) for (const [x, y, n] of near.values()) mix(x, y, C.neon2, n);
      for (const [x, y, c] of lit) dot(x, y, dip ? C.tube : c ? C.neon2 : C.neon);
      for (const { x, y, p, s } of lamps) {
        const g = Math.sin(t * 1.1 + p) * 1.6 + Math.sin(t * 2.3 + p) * 0.5; for (let i = 0; i < 5 * s; i++) dot(x + g * i / (12 * s), y + i, C.wood[0]); if (!light) halo(mix, x + g, y + 12 * s, 22 * s, 0.42);
        for (let b = 0; b < 15 * s; b++) { const n = b / (15 * s), w = 5.8 * s * Math.sin(Math.PI * (0.14 + n * 0.72)) ** 0.6, cap = n < 0.12 || n > 0.88; for (let a = Math.ceil(-w); a <= w; a++) { const e = a / w; dot(x + g + a, y + 5 * s + b, cap ? C.wood[e < 0 ? 2 : 0] : tone(C.lantern, 0.95 - (e + 0.3) ** 2 * 0.75 - (R(b) % 3 === 0 ? 0.15 : 0))); } }
      }
      if (!light) halo(mix, lx, ly, 26 * z, 0.5);
    });
    if (small) return;

    // Someone at the window with a coffee, and the cat in the door.
    const [mx, , md] = v.p(stool[0], 0, stool[1]), s = f / md * 0.0295, seat = v.p(stool[0], 0.77, stool[1])[1], [cupX, cupY] = v.p(3.62, foot + 0.2, -0.2), [catX, catY, catD] = v.p(5.6, 0.07, -0.12);
    k.live((t, dot, mix) => {
      const box = (a, b, c, d, col) => { for (let y = R(b); y < R(d); y++) for (let x = R(a); x < R(c); x++) dot(x, y, col); }, blob = (x, y, p, q, col) => { for (let b = Math.ceil(-q); b <= q; b++) for (let a = Math.ceil(-p); a <= p; a++) if ((a / p) ** 2 + (b / q) ** 2 <= 1) dot(x + a, y + b, col); };
      const air = Math.sin(t * 1.5) * 0.7, nod = Math.sin(t * 0.45) > 0.75 ? 1 : 0, swing = Math.sin(t * 1.9) * 1.4;
      box(mx - 1 * s, seat - 4 * s, mx + 13 * s, seat + 1 * s, C.jean[1]); box(mx + 9 * s, seat - 1 * s, mx + 13 * s, seat + 13 * s, C.jean[1]); box(mx + 9 * s, seat + 13 * s, mx + 16 * s, seat + 16 * s, C.hair); // the near leg
      box(mx + 4 * s + swing, seat, mx + 8 * s + swing, seat + 14 * s, C.jean[0]); box(mx + 4 * s + swing, seat + 14 * s, mx + 11 * s + swing, seat + 17 * s, C.hair);
      for (let y = 0; y < 25 * s; y += 0.5) { const f = y / (25 * s), lean = (1 - f) * 3 * s, w = (6.6 + Math.sin(f * 3) * 1.6) * s; for (let x = -w; x <= w; x++) dot(mx + lean + x, seat - 25 * s + y - air * (1 - f), C.shirt[x > w * 0.55 ? 2 : x > -w * 0.4 ? 1 : 0]); }
      for (let i = 0; i < 13 * s; i++) box(mx + 5 * s + i, seat - 16 * s + i * 0.42 - air * 0.5, mx + 5 * s + i + 1, seat - 12 * s + i * 0.42 - air * 0.5, i > 10 * s ? C.skin[1] : C.shirt[2]);
      box(mx + 2 * s, seat - 28 * s - air, mx + 6 * s, seat - 24 * s - air, C.skin[0]); blob(mx + 4.6 * s, seat - 32 * s - air + nod, 5 * s, 5.6 * s, C.skin[1]); blob(mx + 3 * s, seat - 34 * s - air + nod, 5.6 * s, 5 * s, C.hair); box(mx - 1.6 * s, seat - 34 * s - air + nod, mx + 2.6 * s, seat - 29 * s - air + nod, C.hair);
      for (let i = 0; i < 6; i++) { const f = (i / 6 + t * 0.14) % 1, q = (1 + 2 * Math.sin(f * 3.1)) * s, x = cupX + Math.sin(f * 5 + t) * 2 * s, y = cupY - f * 17 * s; for (let b = Math.ceil(-q); b <= q; b++) for (let a = Math.ceil(-q); a <= q; a++) if (a * a + b * b <= q * q) mix(x + a, y + b, C.glass, 0.5 * (1 - f)); }
      // the cat, looking around
      const kx = catX, ky = catY, look = Math.sin(t * 0.37) > 0.3 ? 1 : 0, tail = Math.sin(t * 2.1) * 2.4;
      blob(kx, ky - 5 * s, 5 * s, 5.4 * s, C.cat); blob(kx - 1 * s + look, ky - 12 * s, 3.9 * s, 3.4 * s, C.cat); for (const e of [-1, 1]) for (let i = 0; i < 3.4 * s; i++) box(kx - 1 * s + look + e * 2.5 * s - (3 * s - i) * 0 - i * 0.35, ky - 17 * s + i, kx - 1 * s + look + e * 2.5 * s + 1 + i * 0.35, ky - 16 * s + i, C.cat);
      if (t % 5.3 > 0.2) { dot(kx - 2.4 * s + look, ky - 12.4 * s, C.eye); dot(kx + 0.6 * s + look, ky - 12.4 * s, C.eye); }
      for (let i = 0; i < 9 * s; i++) box(kx + 4 * s + i, ky - 2 * s - Math.sin(i / (9 * s) * 2.6) * (3 * s + tail), kx + 5 * s + i, ky - Math.sin(i / (9 * s) * 2.6) * (3 * s + tail), C.cat);
    });
  },
};
