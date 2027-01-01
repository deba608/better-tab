// Blossom: an old cherry tree in flower against a blue sky, after Rahul's moving picture. The tree stands still, its flowers stir a
// little, and petals come tumbling down: tiny ones far off and now and then a big one close by. By night the same tree in moonlight.
// The greeting is at the left (up to 550px of the page), in front of open sky; the trunk rises just beside it.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#3f7cc4', '#5594d6', '#7ab4e8', '#9dd2f7', '#b4e3fc'], cloud: ['#a9d6f6', '#c3e4fa', '#e2f3fd'], star: '#ffffff', moon: '#ffffff', spot: '#ffffff', glow: '#ffffff',
    trunk: ['#1a0a12', '#2a1017', '#47201f', '#693126', '#8c4a30', '#d38a4c'], edge: '#4c4fae', plum: ['#3a1a3e', '#562844', '#74374a', '#924c52', '#b87062'], far: ['#2f2f74', '#403c8a', '#5551a4', '#7873c0'], pale: ['#5a68bd', '#7484d0', '#94a5e2'],
    petal: ['#a92c6c', '#d4417f', '#ee6598', '#f884af', '#fda5c5', '#ffc6da', '#ffe9f1'], back: ['#a05aa8', '#c26fb4', '#dd8dc2', '#eda9d0', '#f7c5df', '#fcdeed', '#fff0f8'], heart: ['#b8204c', '#e0405c'], stamen: '#ffd98a',
  },
  night: {
    sky: ['#0f1236', '#171c48', '#23295f', '#343b7a', '#474f93'], cloud: ['#2b3169', '#363d7b', '#454d90'], star: '#e6e4fa', moon: '#fbf1e2', spot: '#e6d6c8', glow: '#a9b0f0',
    trunk: ['#0a0612', '#110a19', '#1d111d', '#2e1c27', '#48303d', '#7a5669'], edge: '#3a3f92', plum: ['#140d26', '#211433', '#33203f', '#4a3150', '#6d4d6c'], far: ['#12123a', '#191a4a', '#23255c', '#343774'], pale: ['#23285f', '#2d3370', '#3b4285'],
    petal: ['#561c54', '#842f68', '#aa477d', '#c66292', '#dc82aa', '#eda6c4', '#fbd3e2'], back: ['#3d265f', '#553473', '#6f4788', '#8b5f9e', '#a67bb3', '#c19dca', '#dcc3e0'], heart: ['#6a1640', '#96284e'], stamen: '#f0c98e',
  },
  draw(k) {
    const { W, H, C, light, noise, tone } = k, small = W < 420, clear = small ? W * 0.5 : Math.min(300, W * 0.55), R = Math.round;
    // Places are counted on a sheet of 540 by 270 that stands at the right; the trunk goes on from it, down and out of the picture.
    const q = H / 270, x0 = small ? W * 0.42 : W - 540 * q, X = (x) => x0 + x * q, Y = (y) => y * q;

    // The sky: deepest at the upper left, behind the greeting, and light behind the flowers.
    k.fade((x, y) => 0.06 + 0.3 * y / H + 0.64 / (1 + Math.exp(-(x - X(60)) / (46 * q))), C.sky);
    if (!light) {
      const r = k.dice(8); k.glints(Array.from({ length: R(W / 9) }, () => ({ x: R(r() * (W - 1)), y: R(r() * H * 0.6), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > clear * 1.1 || d.y < H * 0.26), C.star);
      const mx = X(0), my = Y(50); for (let b = -40; b <= 40; b++) for (let a = -40; a <= 40; a++) { const d = Math.hypot(a, b) / (40 * q * 1.5); if (d < 1) k.veil(mx + a, my + b, C.glow, 0.34 * (1 - d) ** 1.6); }
      k.disc(mx, my, 14 * q, C.moon); for (const [x, y, n] of [[-5, -2, 3.2], [5, 5, 3.6]]) k.disc(mx + x * q, my + y * q, n * q, C.spot);
    }
    k.billows([[0.02, 0.33, 60], [0.3, 0.9, 110], [0.62, 0.62, 90], [0.85, 0.2, 110]].map(([x, y, w]) => ({ x: X(x * 540), y: H * y, w: w * q * 1.3, h: 13 * q * 1.3 })), C.cloud, { speed: 0.7, span: 620 * q, born: clear, seed: 5, lit: 0.6 });

    /** A branch along points [x, y, thickness]. Its bark is patched with shadow, more so on the side away from the light, which comes from the upper left. */
    const branch = (pts, tones, { seed = 1, dark = 0, edge = 0, rough = 1 } = {}) => {
      const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; let gone = 0, last = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * q * 3);
        for (let j = 0; j < n; j++) {
          const e = j / n, on = (m, f) => 0.5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f ** 3);
          const x = on(0, e), y = on(1, e), dx = on(0, e + 0.02) - x, dy = on(1, e + 0.02) - y, l = Math.hypot(dx, dy) || 1, ux = -dy / l, uy = dx / l, flip = ux * -0.5 + uy * -0.85 > 0 ? 1 : -1; if (last) gone += Math.hypot(x - last[0], y - last[1]); last = [x, y];
          const half = Math.max(0.55 / q, on(2, e) / 2 * (0.94 + 0.16 * noise(gone / 13, seed))), step = 0.4 / q;
          for (let w = -half; w <= half; w += step) {
            const t = w / half; // -1 is the side in shadow, 1 the side in the light
            const sun = 0.5 + 0.42 * t - 0.34 * t * t * (t < 0 ? 1 : 0.2), scale = 7 + half * 0.16, patch = noise(gone / scale + w / 26, w / (scale * 1.9) + seed * 9) * 0.62 + noise(gone / (scale * 0.42), w / (scale * 0.8) + seed * 5) * 0.38;
            let v = sun - dark + (patch - 0.5) * 1.5 * rough; if (half * q > 5 && t > 0.84 && patch > 0.45) v += 0.35;
            if (half > 30) v -= Math.min(0.42, Math.max(0, (52 - x) / 110)); // darker and calmer where the greeting ends in front of the trunk
            const c2 = Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)));
            k.dot(X(x + ux * w * flip), Y(y + uy * w * flip), edge && t < -0.92 + 0.4 * (patch - 0.4) ? edge : tones[c2]);
          }
        }
      }
    };

    // Flowers: five petals with a notch around a red heart, seen at a slant that's different for each. Few drawings, used again and again.
    const made = new Map();
    const flower = (size, kind, shade, tones) => {
      const id = [size, kind, shade, tones === C.back].join(); if (made.has(id)) return made.get(id);
      const r = k.dice(kind * 7 + 3), n = Math.ceil(size * 2.5) | 1, turn = r() * 6.28, lean = r() * 3.14, flat = [0.95, 0.86, 0.7, 0.92, 0.48, 0.8][kind % 6], c = Math.cos(lean), s = Math.sin(lean), pick = (v) => tones[Math.max(0, Math.min(6, R(v - shade)))];
      const img = k.picture(n, n, (dot) => {
        for (let y = -(n >> 1); y <= n >> 1; y++) for (let x = -(n >> 1); x <= n >> 1; x++) {
          const a = x * c + y * s, b = (-x * s + y * c) / flat, d = Math.hypot(a, b) / size, g = Math.atan2(b, a) - turn, i = Math.floor(g / 1.2566 + 0.5), e = (g / 1.2566 + 0.5 - i - 0.5) * 2; // e runs from -1 to 1 over one petal
          const far = 0.62 + 0.42 * Math.sqrt(Math.max(0, 1 - Math.abs(e) ** 2.6)) - (Math.abs(e) < 0.16 ? 0.13 * (1 - Math.abs(e) / 0.16) : 0); if (d > far) continue;
          if (d < 0.17) { dot(x, y, C.heart[d < 0.09 ? 0 : 1]); continue; }
          const facing = Math.cos(turn + i * 1.2566 + lean + 2.3); // petals towards the light are paler
          let v = 3.6 + facing * 1 + (d - 0.55) * 1.8 - (Math.abs(e) > 0.8 && d > 0.25 ? 2.3 : 0) - (d < 0.34 ? 1.5 : 0); if (d > far - 0.9 / size) v = facing > 0.2 ? 5.2 : 1.7; dot(x, y, pick(v));
        }
        for (let i = 0; i < 5 && size > 5; i++) { const g = turn + (i + 0.5) * 1.2566, a = Math.cos(g) * size * 0.32, b = Math.sin(g) * size * 0.32 * flat; dot(a * c - b * s, a * s + b * c, C.stamen); }
      });
      made.set(id, img); return img;
    };
    /** A bunch of flowers in an oval, the ones at the lower right in shade. */
    const bunch = ([x, y, rx, ry, n, size], i, tones = C.petal, moves = true) => {
      const r = k.dice(i * 13 + 5), list = []; n = Math.max(2, R(n * 0.47));
      for (let j = 0; j < n; j++) { const a = j * 2.4 + r(), d = Math.sqrt((j + 0.5) / n), dx = Math.cos(a) * d * 1.08 + (r() - 0.5) * 0.4, dy = Math.sin(a) * d * 1.08 + (r() - 0.5) * 0.4, shade = Math.max(-1, Math.min(2, R(0.35 + (dx + dy) * 0.75 + (r() - 0.5) * 1.6))); list.push({ x: X(x + dx * rx), y: Y(y + dy * ry), u: 0.45 + r() * 0.2, p: i * 1.7 + r() * 0.8, img: flower(Math.max(3, R(size * q * (1.1 + r() * 0.4))), Math.floor(r() * 12), shade, tones), shade }); }
      list.sort((a, b) => b.shade - a.shade); const seen = list.filter((o) => o.x < W + 10); if (seen.length) k.swaying(seen, { bend: moves ? 2.4 * q : 0.8 * q });
    };

    // Far away: pale branches and flowers in the haze of the sky.
    branch([[560, 0, 13], [505, 42, 12], [445, 70, 10], [395, 92, 6]], C.pale, { seed: 3, rough: 0.5 }); branch([[452, -6, 7], [440, 34, 7], [418, 78, 5]], C.pale, { seed: 4, rough: 0.5 });
    [[300, 14, 46, 30, 22, 9], [492, 14, 46, 22, 17, 8.5], [207, 70, 34, 18, 15, 7.5]].forEach((b, i) => bunch(b, i + 1, C.back, false));
    // Behind the trunk: thin ones at the left, and the big limb that crosses to the lower right.
    branch([[100, -8, 9], [62, 48, 10], [31, 92, 12], [4, 160, 14]], C.plum, { seed: 6 }); branch([[36, -6, 6], [41, 40, 6], [36, 82, 5]], C.plum, { seed: 7, dark: 0.1 });
    branch([[-60, -40, 40], [40, 2, 44], [120, 14, 50], [200, 26, 50], [262, 44, 46], [330, 78, 40]], C.far, { seed: 8, rough: 0.55 }); branch([[318, 70, 40], [376, 112, 36], [430, 156, 33], [486, 190, 30], [560, 222, 28]], C.plum, { seed: 9, edge: C.far[2] });
    branch([[128, 92, 17], [165, 126, 18], [204, 151, 17], [246, 164, 14], [292, 165, 12], [318, 156, 7]], C.plum, { seed: 10, edge: C.far[1] }); branch([[165, 108, 10], [205, 119, 9], [252, 134, 7], [294, 156, 5]], C.plum, { seed: 11, dark: 0.12 });
    branch([[184, 152, 11], [210, 184, 11], [236, 222, 10], [262, 278, 10]], C.plum, { seed: 12, edge: C.far[1] }); branch([[380, 205, 5], [402, 228, 8], [442, 251, 9], [500, 280, 10]], C.plum, { seed: 13, edge: C.far[1] });
    branch([[8, 240, 6], [56, 230, 5], [100, 232, 4.6], [142, 236, 4], [172, 224, 3], [198, 208, 2.4]], C.plum, { seed: 14 }); branch([[138, 235, 3], [170, 243, 2]], C.plum, { seed: 15 }); branch([[92, 231, 2], [104, 217, 2]], C.plum, { seed: 15 }); branch([[20, 238, 4], [44, 250, 3], [66, 266, 2]], C.plum, { seed: 16 }); branch([[236, 222, 4], [262, 248, 3.4], [286, 240, 2.4]], C.plum, { seed: 17 });
    [[288, 100, 20, 13, 9, 8], [236, 190, 32, 20, 16, 9], [212, 248, 46, 26, 30, 10], [318, 254, 50, 26, 32, 10.5]].forEach((b, i) => bunch(b, i + 5));

    // The trunk and the branches in front, dark, with the light on their upper side.
    branch([[70, 176, 28], [146, 133, 25], [200, 101, 21], [252, 76, 18], [304, 50, 15], [346, 18, 13], [378, -12, 12]], C.trunk, { seed: 22, edge: C.edge, dark: 0.12 });
    branch([[-150, 372, 116], [-70, 276, 108], [2, 198, 98], [60, 132, 90], [112, 76, 84], [168, 24, 80], [230, -34, 76]], C.trunk, { seed: 21, edge: C.edge, dark: 0.2 });
    branch([[92, -8, 9], [89, 40, 9], [78, 84, 10]], C.trunk, { seed: 23, dark: 0.12 });
    branch([[206, 103, 14], [258, 112, 13], [320, 113, 12], [382, 117, 12], [432, 118, 10], [484, 109, 8], [556, 84, 6]], C.trunk, { seed: 24, dark: 0.26 }); branch([[392, 117, 11], [450, 132, 12], [500, 148, 12], [560, 162, 11]], C.trunk, { seed: 25, dark: 0.26 });
    for (const [i, t] of [[[282, 118, 6], [300, 135, 5], [326, 150, 3]], [[440, 116, 4], [453, 94, 3.6], [478, 74, 2.6]], [[466, 138, 5], [482, 158, 4], [490, 176, 3]], [[384, 222, 3], [372, 206, 2.4], [366, 190, 2]]].entries()) branch(t, C.trunk, { seed: 30 + i, dark: 0.25 });
    // The flowers nearest to us.
    [[396, 38, 50, 44, 42, 12], [498, 70, 42, 32, 26, 11.5], [517, 126, 18, 15, 7, 11], [352, 140, 36, 30, 26, 12], [350, 188, 46, 34, 34, 12.5], [411, 186, 9, 9, 2, 11], [376, 235, 13, 8, 2, 12], [500, 204, 52, 40, 44, 12.5], [444, 264, 44, 14, 16, 11.5], [108, 204, 13, 9, 3, 10], [116, 219, 8, 5, 2, 9], [76, 254, 28, 15, 9, 10]].forEach((b, i) => bunch(b, i + 12));

    // Petals on the way down: each turns over as it falls, so it's now broad, now thin.
    const from = small ? clear : clear + 8, wide = W - from, rows = [[12, 1.5, 17, 0], [7, 3.4, 21, 1], [4, 5.6, 27, 2]], r = k.dice(41), all = rows.flatMap(([n, size, fall, near]) => Array.from({ length: small ? Math.ceil(n / 2) : n }, () => ({ x: r(), y: r(), size: size * (0.8 + r() * 0.4) * q / 0.62, fall: fall * (0.8 + r() * 0.4) * q / 0.62, p: r() * 6.28, spin: 1.2 + r() * 1.6, near })));
    k.live((t, dot, mix) => {
      const petal = (x, y, size, turn, open, near) => { // turn: which way it points; open: how much of its face we see
        const c = Math.cos(turn), s = Math.sin(turn), w = Math.max(0.16, Math.abs(open)) * 0.56, n = Math.ceil(size + 1);
        if (size < 1.9) { dot(x, y, C.petal[4]); if (Math.abs(open) > 0.4) dot(x + (c > 0 ? 1 : -1), y, C.petal[3]); return; }
        for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) {
          const u = (a * c + b * s) / size, v = (-a * s + b * c) / (size * w), h = Math.sqrt(Math.max(0, 1 - ((u + 0.05) / 1.02) ** 2)) * (1 - 0.34 * Math.max(0, -u)); if (Math.abs(u) > 1 || Math.abs(v) > h || (u > 0.8 && Math.abs(v) < (u - 0.8) * 1.6)) continue; // pointed at one end, a notch at the other
          const rim = Math.abs(v) > h - 1.1 / (size * w), col = tone(C.petal, (open > 0 ? 0.68 : 0.52) + u * 0.12 - v * 0.05 - (rim ? 0.16 : 0)); if (near) mix(x + a, y + b, col, 0.93); else dot(x + a, y + b, col);
        }
      };
      for (const o of all) { const y = ((o.y * 1.2 * H + t * o.fall) % (H * 1.2)) - H * 0.1, x = from + ((o.x * wide + t * 3.2 * (1 + o.near * 0.5)) % wide) + Math.sin(t * 0.9 + o.p) * 5 * q; if (x > from - 2) petal(R(x), R(y), o.size, o.p + t * 0.7 * o.spin, Math.sin(t * o.spin + o.p), 0); }
      // a big one, close to us, every few seconds
      const every = 6.5, m = Math.floor((t + 4) / every), f = ((t + 4) % every) / 2.6; if (f < 1.05 && !small) { const g = noise(m * 7.7, 3), size = 25 * q; petal(from + size * 1.6 + g * (wide - size * 4) + f * 26 * q, -size + f * (H + size * 2), size, 1.1 + g * 3 + f * 2.4, Math.cos(f * 5.2 + g * 4), 1); }
    });
  },
};
