// Roses: a rose bush at the right, in round masses of leaves, an old crooked branch with vines, and soft light in between.
// By night the same garden by moonlight. The greeting is at the left (up to 550px of the page), so that side stays plain sky.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#a44669', '#b45673', '#c66b80', '#d98690', '#eba4a1', '#f8c2b4', '#ffd8c6'], far: ['#c0708c', '#cf8599', '#dd9ba6', '#ebb3b3'],
    beam: ['#472640', '#5b2f49', '#743a50', '#97475a', '#c45f66'], vine: ['#5d3a5c', '#6f4260', '#94505f', '#c46c66', '#e8946f', '#f6c06f', '#fbe08d'], vineLeaf: ['#5d3a5c', '#a2566a', '#f0a873'],
    lilac: ['#8d5f9c', '#a273a9', '#bb8ab6', '#d6a5c2', '#efc4cf'], bush: ['#3f2440', '#54304b', '#6d3d53', '#8a4e5c', '#ad6a6c', '#dc9c92'],
    rose: ['#8e2747', '#b93d5f', '#dc5f7c', '#f0869a', '#fbaeb7', '#ffd5d3'], sepal: ['#3a2140', '#5d3650'], speck: ['#fff1ea', '#ffe0da'], star: '#ffffff', moon: '#ffffff', halo: '#ffffff', spot: '#ffffff',
  },
  night: {
    sky: ['#1b1030', '#27173c', '#352049', '#462c59', '#5a3b69', '#6e4a78'], far: ['#33204a', '#3e2955', '#4a3361', '#573e6d'],
    beam: ['#150c1f', '#1e1129', '#2a1833', '#3a213d', '#52304c'], vine: ['#2a1a38', '#33203f', '#44294a', '#5c3857', '#7b4d66', '#9f6f78', '#c99c8c'], vineLeaf: ['#2a1a38', '#4d2f50', '#8d5e70'],
    lilac: ['#2c1d44', '#372550', '#44305e', '#533c6c', '#66507d'], bush: ['#160d20', '#1f122b', '#2b1a37', '#3a2444', '#4e3354', '#6e4b6a'],
    rose: ['#4c1538', '#74264d', '#9e4065', '#c4637f', '#df8c9d', '#f3bcc0'], sepal: ['#140b1d', '#2b1937'], speck: ['#f0d9e2', '#c9a5bd'], star: '#eadcf2', moon: '#f6e6da', halo: '#3f2a58', spot: '#e2cbc4',
  },
  draw(k) {
    const { W, H, C, light, noise, tone } = k, small = W < 420, clear = small ? W * 0.62 : Math.min(300, W * 0.55), room = W - clear, R = Math.round;
    const s = Math.min(H / 160, 1.3), to = (f) => (small ? clear + f * room : W - (1 - f) * Math.min(room, 330 * s)); // counted from the right, where the roses are

    // The light: brightest low down, right beside the greeting, and fading away from there.
    const mx = small ? W * 0.42 : to(0.16), my = H * 0.42, gx = small ? W * 0.6 : to(0.3), gy = light ? H * 0.68 : my;
    k.fade((x, y) => { const d = Math.hypot((x - gx) * (x < gx ? 0.8 : 0.7), (y - gy) * 1.1) / (150 * s); return 0.98 * Math.exp(-d * d * 1.5) + 0.12 * y / H; }, C.sky);
    if (!light) {
      const r = k.dice(8); k.glints(Array.from({ length: R(W / 14) }, () => ({ x: Math.floor(r() * W), y: Math.floor(H * r() * 0.5), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > clear || d.y < H * 0.24), C.star);
      k.disc(mx, my, 8.5 * s, C.moon); for (const [x, y, q] of [[-3, -1, 2], [3, 3, 2.3]]) k.disc(mx + x * s, my + y * s, q * s, C.spot);
    }

    /** Leaves in round masses, each lit from the upper left like a ball: list is [x, y, radius, how near]. */
    const masses = (list, tones, { leaf, bend, seed, add = 0, rough = 7, deep: strong = 0.52 }) => {
      const balls = list.map(([f, y, q, near = 0]) => ({ x: to(f), y: H * y, q: q * H, z: near * H }));
      const at = (x, y) => { let best = -1e9, n = null, deep = -99; for (const b of balls) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); deep = Math.max(deep, b.q - d); if (d >= b.q) continue; const h = Math.sqrt(b.q * b.q - d * d), z = b.z + h; if (z > best) { best = z; n = [dx / b.q, dy / b.q, h / b.q]; } } return { deep, n }; };
      const inside = (x, y) => at(x, y).deep + (noise(x / (9 * s), y / (9 * s) + seed) - 0.5) * rough * 2 * s;
      k.foliage({ inside, tone: (x, y) => { const { n } = at(x, y), l = n ? -n[0] * 0.55 - n[1] * 0.62 + n[2] * 0.3 : 0.5; return 0.3 + add + l * strong + (noise((x + y * 1.5) / (16 * s) + seed, (y - x * 0.45) / (6 * s)) - 0.5) * 0.5; }, tones, leaf: leaf * s, bend: bend * s, seed, box: [Math.max(0, R(Math.min(...balls.map((b) => b.x - b.q)) - 12)), 0, W, H] });
    };
    // Far away the leaves are pale, nearer lilac, and close to us dark.
    if (!small) {
      masses([[0.14, 1.09, 0.17], [0.27, 1.05, 0.2], [0.4, 1.0, 0.24], [0.52, 0.72, 0.24], [0.6, 0.45, 0.22]], C.far, { leaf: 3.2, bend: 0.8, seed: 3, add: 0.12 });
      masses([[0.44, 1.06, 0.2], [0.53, 0.94, 0.22, 0.05], [0.6, 0.7, 0.23, 0.05], [0.66, 0.42, 0.24], [0.63, 0.2, 0.17]], C.lilac, { leaf: 4.2, bend: 1.4, seed: 5, add: 0.08 });
    }

    // An old branch, crooked and thicker towards us, with a stump and some bark on it.
    const v = k.view({ eye: [0, 0, -500], f: 500, cx: 0, cy: 0, sun: [-0.35, light ? -0.35 : 0.7, -0.6] });
    const bow = small ? [[0.2, -0.1, 90, 4], [0.45, 0.09, 40, 6], [0.72, 0.06, 0, 8], [1.1, 0.2, -40, 11]].map(([x, y, d, q]) => [x * W, y * H, d, q]) : [[-0.42, -0.12, 150, 4], [-0.2, 0.055, 110, 6], [0.02, 0.035, 60, 7.5], [0.2, 0.15, 20, 9], [0.42, 0.12, -20, 11.5], [0.62, 0.26, -50, 14], [0.86, 0.3, -70, 16]].map(([x, y, d, q]) => [to(x), y * H, d * s, q * s]);
    const along = (u) => { const q = Math.min(0.9999, Math.max(0, u)) * (bow.length - 1), i = Math.floor(q), e = q - i, P = (j) => bow[Math.max(0, Math.min(bow.length - 1, j))], a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return b.map((n, j) => 0.5 * (2 * n + (c[j] - a[j]) * e + (2 * a[j] - 5 * n + 4 * c[j] - d[j]) * e * e + (3 * n - a[j] - 3 * c[j] + d[j]) * e ** 3)); };
    const tube = (path, nu, paint, bump = 0) => v.shape((u, w) => { const a = path(u), b = path(u + 0.004), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, g = w * 6.2832, q = a[3] * (1 + bump * (noise(u * 26, Math.cos(g) * 1.3 + 4) - 0.5)), S = 1 + a[2] / 500, X = a[0] - dy / l * Math.cos(g) * q, Y = a[1] + dx / l * Math.cos(g) * q; return [X * S, -Y * S, a[2] + Math.sin(g) * q]; }, nu, 14, paint);
    const bark = (l, u, w) => tone(C.beam, l ** 1.5 * 1.05 - 0.1 + (noise(u * 30, w * 16) - 0.5) * 0.4);
    tube(along, small ? 40 : 90, bark, 0.5);
    if (!small) { const [bx, by, bd] = along(0.44); tube((u) => [bx - 22 * s * u - 6 * s * Math.sin(u * 3), by - 26 * s * u, bd - 6 * s, (5.5 - 2.6 * u) * s], 14, bark, 0.4); const [ex, ey, ed] = along(0.6); tube((u) => [ex + 13 * s * u, ey + 17 * s * u + 4 * s * u * u, ed - 8 * s, (4.6 - 2.4 * u) * s], 10, bark, 0.4); }
    // Vines wind around it and hang from it, no two alike.
    const wind = (from, till, times, p) => tube((n) => { const u = from + (till - from) * n, a = along(u), g = n * times * 6.2832 + p; return [a[0] + Math.sin(g) * 1.5 * s, a[1] + Math.cos(g) * (a[3] + 1 * s), a[2] + Math.sin(g) * (a[3] + 1.5 * s), 1.25 * s]; }, 60, (l) => tone([C.vine[0], C.vine[1], C.vine[2]], l));
    if (small) wind(0.35, 0.62, 2.2, 1); else { wind(0.3, 0.47, 2.6, 0.4); wind(0.56, 0.75, 3.1, 2); }
    const hang = small ? [[0.4, 24], [0.55, 40]] : [[0.31, 19], [0.4, 58], [0.425, 34], [0.55, 26], [0.6, 76], [0.625, 45]];
    k.vines(hang.map(([u, len], i) => { const [x, y, , q] = along(u); return { x, y: y + q * 0.7, len: R(len * s), c: C.vine, leaf: len > 30 ? C.vineLeaf[i % 2 ? 2 : 1] : C.vineLeaf[0], thick: len > 40 ? 2 : 1 }; }));

    // The rose bush: round masses, the nearest at the lower right.
    masses(small ? [[0.95, 0.2, 0.3], [0.8, 0.55, 0.26, 0.05], [1.05, 0.7, 0.34, 0.1], [0.75, 0.98, 0.26, 0.15]] : [[0.98, 0.08, 0.36], [0.78, 0.13, 0.25, 0.04], [0.75, 0.42, 0.21, 0.1], [0.94, 0.42, 0.27, 0.12], [0.71, 0.72, 0.22, 0.16], [0.88, 0.74, 0.26, 0.24], [1.04, 0.74, 0.25, 0.26], [0.62, 0.98, 0.2, 0.26], [0.79, 1.02, 0.25, 0.36], [0.99, 1.04, 0.28, 0.4]], C.bush, { leaf: 5.2, bend: 2.2, seed: 11, add: -0.06, rough: 9, deep: 0.8 });

    /** One rose, q big pixels across the middle, that looks towards (tx, ty): three rings of petals that open up around a bud. */
    const rose = (q, tx, ty, p) => { const n = Math.ceil(q * 3.4) | 1; return k.picture(n, n, (dot) => {
      const mid = n >> 1, face = [tx, ty, -1], fl = Math.hypot(...face), F = face.map((a) => a / fl), U0 = [1, 0, F[0] / -F[2] * 1], ul = Math.hypot(...U0), U = U0.map((a) => a / ul), V = [F[1] * U[2] - F[2] * U[1], F[2] * U[0] - F[0] * U[2], F[0] * U[1] - F[1] * U[0]];
      const eye = k.view({ eye: [0, 0, -9], f: 9 * q, cx: mid, cy: mid, sun: [-0.55, 0.75, -0.55], on: [n, n, (x, y, c) => dot(x - mid, y - mid, c)] });
      const put = (a, b, h) => [0, 1, 2].map((i) => U[i] * a + V[i] * b + F[i] * h);
      for (const g of [p + 0.5, p + 2.7, p + 4.4]) eye.shape((a, b) => { const l = 0.7 + b * 0.75, w = Math.sin(Math.min(1, b * 1.02) * 3.05) * 0.24 * (a * 2 - 1); return put(Math.cos(g) * l - Math.sin(g) * w, Math.sin(g) * l + Math.cos(g) * w, -0.55 - Math.abs(w) * 0.6); }, 4, 6, (l) => tone(C.bush, 0.15 + l * 0.5));
      for (const [count, r0, r1, h0, h1, wide, from, dark] of [[5, 0.25, 1.12, -0.6, 0.02, 1.5, 0, 0], [5, 0.2, 0.84, -0.5, 0.3, 1.45, 0.6, 0.05], [4, 0.14, 0.56, -0.4, 0.48, 1.7, 0.2, 0.12], [3, 0.08, 0.3, -0.2, 0.56, 2.3, 0.9, 0.2]]) for (let i = 0; i < count; i++) {
        const g = p + from + i * 6.2832 / count; eye.shape((a, b) => { const e = a * 2 - 1, up = b * (1 - 0.2 * Math.abs(e) ** 3), th = g + e * wide / 2, rr = r0 + (r1 - r0) * up ** 0.8 + (up > 0.8 ? (up - 0.8) * 0.4 : 0) + i * 0.015; return put(Math.cos(th) * rr, Math.sin(th) * rr, h0 + (h1 - h0) * Math.sin(Math.min(1, up * 1.08) * 1.57)); }, 10, 7, (l, a, b) => tone(C.rose, 0.02 + l * 0.6 + b ** 2.2 * 0.32 - (1 - b) * 0.25 - dark));
      }
      eye.shape((a, b) => { const th = a * 6.2832 + p, rr = 0.2 * Math.sqrt(b); return put(Math.cos(th) * rr, Math.sin(th) * rr, 0.42 - b * 0.1); }, 12, 3, (l, a, b) => tone(C.rose, (a + b * 1.3) % 1 < 0.4 ? 0.12 : 0.42));
    }); };
    const list = small ? [[0.86, 0.34, 8, -0.4, 0.3], [1.0, 0.6, 10, -0.2, 0.4], [0.8, 0.84, 9, -0.5, 0.2]]
      : [[0.735, 0.32, 7.5, -0.7, 0.35], [0.8, 0.41, 10.5, -0.35, 0.5], [0.955, 0.35, 8.5, 0.1, 0.55], [0.9, 0.61, 13, -0.3, 0.45], [0.985, 0.7, 9.5, 0.25, 0.3], [0.665, 0.665, 8, -0.8, 0.3], [0.745, 0.79, 13.5, -0.55, 0.45], [0.6, 0.9, 9, -0.6, 0.6], [0.89, 0.92, 15, -0.15, 0.6]];
    k.swaying(list.map(([a, y, q, tx, ty], i) => ({ x: to(a), y: H * y, u: 0.5, img: rose(q * s, tx, ty, i * 1.3) })), { bend: 2.2 * s });
    // A few petals on the air.
    k.falling([C.rose[3], C.rose[4], C.speck[0]], { n: small ? 4 : 9, box: [R(small ? clear : clear - 6), R(H * 0.2), W, H], big: 2, seed: 6, speed: 5 });
  },
};
