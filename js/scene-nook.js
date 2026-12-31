// Nook: an open book and a cup of coffee on a round table by the window, a stove burning at the edge, and an old maple outside.
// The room is dark and the light comes in from outside; by night it comes from the fire. The greeting is at the left (up to 550px
// of the page), in front of the widest pane, where only faint trees stand.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#565a42', '#666847', '#7a784f', '#928b5c', '#aa9e6a', '#c0b07a'], pines: ['#8a865b', '#696e4c', '#4e573e'], land: ['#8b7a42', '#a58d4a', '#c2a457'], trunk: ['#2c1912', '#402419', '#5b3523'],
    maple: ['#7c2f16', '#a8461a', '#cf6420', '#ea8a30', '#f8b555'], fall: ['#ea8a30', '#cf6420', '#f8b555'],
    frame: ['#1a0e0a', '#29160f', '#3b2116', '#5a3522', '#a8713f'], wall: ['#170d0a', '#20120d', '#2a1811'], table: ['#3d2015', '#552e1c', '#713f26', '#8f5532', '#b87543', '#dc9d5f'], rim: ['#22110b', '#34190f'],
    page: ['#b8935f', '#dcc08a', '#f0ddae', '#fdf1cf'], ink: '#a07f55', cover: ['#4a1712', '#70261b', '#94392a'], cup: ['#4f1a10', '#7d2c1a', '#a94326', '#dc7a4c'], coffee: ['#24110a', '#5a3019'], saucer: ['#64241a', '#b0522f'],
    iron: ['#0f0d0d', '#1a1717', '#282323', '#3d3532', '#5f5048'], fire: ['#b8330f', '#ec6418', '#fca52c', '#ffe486'], hole: '#1f0a05', glow: '#ff9a3f', steam: '#fff4e2', star: '#ffffff', moon: '#ffffff', halo: '#ffffff', spot: '#ffffff',
  },
  night: {
    sky: ['#10111d', '#151726', '#1b1e30', '#24263a', '#2f2f44', '#3b394d'], pines: ['#232638', '#1a1d2b', '#131520'], land: ['#17161c', '#1d1b20', '#262126'], trunk: ['#0b0809', '#140e0e', '#221714'],
    maple: ['#22120f', '#351a13', '#4d2618', '#69361f', '#8a4c29'], fall: ['#8a4c29', '#69361f', '#a8622f'],
    frame: ['#080505', '#100a08', '#1a100c', '#2b1a11', '#5e3a20'], wall: ['#0b0706', '#120b09', '#1b100c'], table: ['#1c0f0a', '#2a1710', '#3c2115', '#56301b', '#7f4a26', '#b87034'], rim: ['#0e0705', '#180c08'],
    page: ['#8a6236', '#b88a50', '#dcb070', '#f2d08c'], ink: '#83592f', cover: ['#250b08', '#40140e', '#5e2116'], cup: ['#27100b', '#451b11', '#6e2c19', '#b85c30'], coffee: ['#140905', '#371c0d'], saucer: ['#331109', '#743419'],
    iron: ['#060506', '#0e0c0d', '#181415', '#2a2020', '#54382a'], fire: ['#b8330f', '#f06a1a', '#ffac33', '#ffe88c'], hole: '#1f0905', glow: '#ff8f35', steam: '#f0dcc4', star: '#e8dccf', moon: '#f4e4c4', halo: '#24263a', spot: '#dfc9a4',
  },
  draw(k) {
    const { W, H, C, light, noise } = k, small = W < 420, clear = small ? W * 0.55 : Math.min(300, W * 0.55), room = W - clear;
    const s = Math.min(H / 160, 1.3), to = (f) => clear + f * Math.min(room, 330 * s), R = Math.round, { rect, tone } = k;
    // Metres: the window wall is at z = 0 and comes a little towards us at the right; the table and the stove stand in front of it (z below 0).
    const cx = small ? W * 0.95 : clear + 222 * s + Math.max(0, room - 330 * s) * 0.6, f = 330 * s, v = k.view({ eye: [0, 1.25, -3], yaw: 0.18, f, cx, cy: H * 0.25, sun: [-0.45, 0.75, 0.5] });
    const sill = R(H * 0.82), end = Math.min(W, R(v.p(0.2, 1, 0)[0])); // the window ends at `end`

    // Outside, paler the further away.
    k.fade((x, y) => y / (sill * 0.86), C.sky, 0, 0, end, sill);
    if (!light) {
      const r = k.dice(3); k.glints(Array.from({ length: R(W / 12) }, () => ({ x: R(r() * end), y: R(r() * H * 0.36), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > clear || d.y < H * 0.28), C.star);
      const mx = small ? W * 0.45 : clear + 22 * s, my = H * 0.24; k.disc(mx, my, 8 * s, C.moon); for (const [x, y, q] of [[-3, -1, 2], [3, 3, 2.2]]) k.disc(mx + x * s, my + y * s, q * s, C.spot);
    }
    const fir = (v) => (0.05 + 0.95 * v ** 0.85) * (0.88 + 0.16 * Math.sin(v * 26));
    const row = (base, tall, wide, seed, c, from = -5) => { const r = k.dice(seed); for (let x = from; x < end + 10; x += wide * (0.55 + r() * 0.7)) { const h = tall * (0.5 + r() * 0.6), w = wide * (0.7 + r() * 0.5); for (let y = 0; y < h; y++) { const half = fir(y / h) * w / 2 + (noise(y / 2, x) - 0.5) * 2; for (let i = -half; i <= half; i++) if (x + i < end) k.dot(x + i, base - h + y, c); } } rect(Math.max(0, from), base - 1, end, sill, (x, y) => tone([c, C.pines[1]], (y - base) / 14)); };
    row(H * 0.52, H * 0.17, 13 * s, 5, C.pines[0]); row(H * 0.57, H * 0.24, 21 * s, 9, C.pines[1]);
    if (!small) row(H * 0.62, H * 0.36, 34 * s, 14, C.pines[2], to(0.52));
    rect(clear, H * 0.585, end, sill + 2, (x, y) => C.land[noise(x / 24, y / 2) > 0.55 ? 2 : noise(x / 17, y / 2 + 5) > 0.45 ? 1 : 0]);

    // The maple stands close, so only its trunk and lower branches are seen.
    const limb = (x, y, a, len, w0, w1, curl) => { for (let i = 0; i < len; i += 0.4) { const f = i / len, q = (w0 + (w1 - w0) * f) / 2; x += Math.cos(a) * 0.4; y += Math.sin(a) * 0.4; a += curl * 0.4 / len; for (let j = -q; j <= q; j += 0.5) { const g = j / q + (noise(j * 0.7, y / 5) - 0.5) * 0.7; if (y < sill) k.dot(x + j, y - Math.cos(a) * j * 0.4, C.trunk[g > 0.45 ? 2 : g > -0.3 ? 1 : 0]); } } };
    const tx = small ? W * 0.62 : v.p(-0.26, 1, 0)[0];
    for (const d of [-1, 1]) limb(tx + d * 5 * s, H * 0.64, -1.57 - d * 0.5, 12 * s, 7 * s, 4 * s, d * 0.6);
    limb(tx, H * 0.64, -1.62, 74 * s, 15 * s, 9 * s, 0.25); limb(tx - 1 * s, H * 0.38, -2.4, 76 * s, 7 * s, 2 * s, 0.7); limb(tx + 3 * s, H * 0.33, -0.75, 84 * s, 7 * s, 2 * s, -0.55); limb(tx - 20 * s, H * 0.27, -2.9, 40 * s, 3.4 * s, 1, -0.5); limb(tx + 30 * s, H * 0.2, -0.2, 46 * s, 3.4 * s, 1, 0.5);
    k.foliage({
      inside: (x, y) => Math.min(H * (0.13 + 0.26 * noise(x / (30 * s), 3) + 0.07 * noise(x / (8 * s), 8) - 0.1 * Math.min(1, Math.abs(x - tx - 6) / (room * 0.5))) - y, (noise(x / (12 * s), y / (9 * s) + 20) - 0.27) * 60),
      tone: (x, y) => 0.18 + noise(x / (15 * s), y / (8 * s)) * 0.62 + (light ? 0.18 : 0.1) * (1 - y / (H * 0.4)), tones: C.maple, leaf: 3.7 * s, bend: 2.6 * s, seed: 17, box: [clear, -6, end, H * 0.46],
    });
    k.falling(C.fall, { n: small ? 3 : 7, box: [R(clear), 0, end, sill], big: 2, seed: 8, speed: 7 });

    // The wall with the window in it, and the deep sill. It's dark in here; light falls in from outside, or from the fire.
    const low = 0.62, W1 = 0.2, posts = small ? [-0.95] : [-1.46, -0.66], fireAt = v.p(0.72, 0.9, -0.55), fire = (x, y, far = 190) => Math.max(0, 1 - Math.hypot(x - fireAt[0], (y - fireAt[1]) * 1.1) / (far * s)) ** 1.5, warm = light ? 0.35 : 1;
    const frame = (lit) => tone(C.frame, lit);
    v.plane([-14, 0, 0], [20, 0, 0], [0, 3, 0], (a, y, X, Y) => (a - 14 < W1 && y > low && y < 2.5 ? 0 : tone([C.wall[0], C.wall[1], C.wall[2], C.frame[3]], 0.42 - Math.max(0, low - y) * 0.5 + (a > 14.2 && a % 0.22 < 0.015 ? -0.3 : 0) + fire(X, Y) * 0.6 * warm)));
    v.plane([-14, 0, -2.6], [20, 0, 0], [0, 0, 2.6], () => C.wall[0]);
    v.block([-14, low - 0.07, -0.2], [W1 + 0.12, low, 0.12], (side, a, b, X, Y) => {
      const x = a - 14, cast = posts.concat(W1).some((p) => Math.abs(x - p + (0.32 - b) * 0.5 - 0.03) < 0.045); // the bars throw their shadow over it
      return side === 'top' ? tone(C.table, (light ? (cast ? 0.3 : 0.72) : 0.3) + (noise(x * 3, b * 40) - 0.5) * 0.22 + fire(X, Y) * 0.4 * warm) : tone(C.frame, 0.42 + fire(X, Y) * 0.4 * warm);
    });
    v.plane([W1, low, 0], [0, 0, 0.12], [0, 1.7, 0], () => frame(light ? 0.5 : 0.35)); for (const p of posts) v.block([p, low, 0.02], [p + 0.06, 2.6, 0.1], (side) => frame(side === 'left' ? 0.8 : side === 'right' ? 0.7 : 0.3)); if (!small) v.block([posts[0], 1.36, 0.03], [W1, 1.4, 0.09], (side) => frame(side === 'under' ? 0.1 : 0.3));

    // The stove, half out of the picture: a round belly of iron on a stone, its pipe going up.
    const X0 = 0.36, F = -0.62, glow = [], iron = (l, x, y, more = 0) => tone(C.iron, 0.08 + l * 0.62 + more + fire(x, y, 120) * 0.25 * warm);
    if (!small) {
      v.block([X0 - 0.12, 0, F - 0.12], [2, 0.42, 0], (side, a, b, X, Y) => tone([C.wall[0], C.wall[2], C.frame[3], C.table[2]], (side === 'top' ? 0.7 : 0.35) + (noise(a * 5, b * 7) - 0.5) * 0.2 + fire(X, Y) * 0.4 * warm));
      v.shape((a, b) => [0.86 + Math.sin((a - 0.5) * 3.14) * 0.5, 0.46 + b * 0.8, F + 0.42 - Math.max(0, Math.cos((a - 0.5) * 3.14)) ** 0.5 * 0.42], 24, 4, (l, a, b, x, y) => iron(l, x, y));
      v.shape((a, b) => { const g = Math.cos(b * 1.4) ** 0.8 * 1.1; return [0.86 + Math.sin((a - 0.5) * 3.14) * 0.5 * g, 1.26 + b * 0.2, F + 0.42 - Math.max(0, Math.cos((a - 0.5) * 3.14)) ** 0.5 * 0.45 * g]; }, 24, 6, (l, a, b, x, y) => iron(l, x, y, b < 0.12 ? 0.3 : 0.05));
      v.turned([0.86, 1.4, F + 0.42], [[0, 0.13], [0.1, 0.1], [0.12, 0.1], [1, 0.1]], (l, a, h, x, y) => iron(l, x, y), 16);
      v.block([0.56, 0.6, F - 0.03], [1.3, 1.12, F], (side, a, y, X, Y) => { const g = Math.abs(a - 0.36) / 0.32, top = 0.44 + 0.04 - g * g * 0.07; if (side === 'front' && a > 0.05 && a < 0.67 && y > 0.06 && y < top) { glow.push([X, Y, (a - 0.05) / 0.62, (y - 0.06) / 0.4]); return C.hole; } return iron(side === 'front' ? 0.55 : side === 'top' ? 1 : 0.75, X, Y, Math.abs(y - top) < 0.02 ? 0.35 : 0); });
    }

    // The round table. The light from the window lies across it, cut up by the bars.
    const T = small ? [-0.4, 0.66, -1] : [-0.16, 0.66, -1.02], rad = 0.66, wood = (l) => tone(C.table, l);
    v.plane([T[0] - rad, T[1], T[2] - rad], [rad * 2, 0, 0], [0, 0, rad * 2], (a, b, X, Y) => {
      const x = a - rad, d = b - rad, e = Math.hypot(x, d); if (e > rad) return 0; const slant = x + d * 0.55, g = noise(a * 2.2, b * 26) * 0.6 + noise(a * 5, b * 60) * 0.4, seam = Math.abs((b + 0.03) % 0.22 - 0.11) < 0.004;
      const sun = [[-0.62, -0.3], [-0.2, 0.2], [0.3, 0.6]].reduce((m, [p, q]) => Math.max(m, Math.min(1, Math.max(0, Math.min(slant - p, q - slant) * 22 + 0.5))), 0) * Math.min(1, Math.max(0, d + 0.62) * 3);
      return tone([C.rim[1], ...C.table], 0.24 + (g - 0.5) * 0.3 + (light ? sun * 0.36 : sun * 0.05) + fire(X, Y, 230) * (light ? 0.22 : 0.75) - (seam ? 0.2 : 0) + (e > rad - 0.02 ? 0.18 : 0));
    });
    v.turned([T[0], T[1] - 0.05, T[2]], [[0, rad - 0.015], [0.025, rad], [0.05, rad]], (l, a, h, x, y) => tone([C.rim[0], C.table[1], C.table[3]], 0.15 + l * 0.35 + fire(x, y, 230) * 0.6 * warm), 60);
    if (small) return;

    // The coffee, on its saucer.
    const Q = [0.27, T[1], -0.86], china = (list) => (l, a, h, x, y) => tone(list, (light ? 0.12 + l * 0.85 : 0.05 + l * 0.35) + fire(x, y, 150) * 0.6 * warm);
    v.pool([Q[0] + 0.05, Q[1] + 0.001, Q[2] - 0.03], 0.17, 0.12, C.rim[0], 0.75); v.turned(Q, [[0.004, 0.05], [0.008, 0.08], [0.022, 0.125]], china(C.saucer), 26);
    v.shape((a, b) => { const A = a * 6.2832, B = b * 6.2832, q = 0.038 + 0.009 * Math.cos(B); return [Q[0] - 0.078 - Math.cos(A) * q * 0.9, Q[1] + 0.066 + Math.sin(A) * q, Q[2] - 0.01 + Math.sin(B) * 0.009]; }, 16, 6, (l, a, b, x, y) => china(C.cup)(l, 0, 0, x, y));
    v.turned(Q, [[0.012, 0.045], [0.03, 0.06], [0.07, 0.074], [0.118, 0.08]], china(C.cup), 26); v.turned(Q, [[0.118, 0.08], [0.121, 0.077], [0.117, 0.072]], () => C.cup[3], 26); v.plane([Q[0] - 0.074, Q[1] + 0.108, Q[2] - 0.074], [0.148, 0, 0], [0, 0, 0.148], (a, b) => { const e = Math.hypot(a - 0.074, b - 0.074); return e > 0.074 ? 0 : tone(C.coffee, 0.3 + (a + b > 0.17 ? 0.5 : 0)); });
    const [ux, uy] = v.p(Q[0], Q[1] + 0.13, Q[2]);

    // The book lies a little turned. Its pages are two sheets bent over its back: u runs across (-1 to 1, 0 at the fold), n from the far edge to the near one.
    const turn = 0.2, half = 0.33, deep = 0.4, B = [-0.24, T[1], -1.06], put = (a, y, d) => [B[0] + a * Math.cos(turn) + d * Math.sin(turn), B[1] + y, B[2] - a * Math.sin(turn) + d * Math.cos(turn)];
    const bulge = (u) => 0.03 + Math.sin(Math.min(1, Math.abs(u)) ** 0.6 * Math.PI * 0.95) * 0.048, page = (u, n, more = 0) => put(u * half, bulge(u) + more, (0.5 - n) * deep);
    const lit = (l, x, y) => (light ? 0.1 + l * 0.98 : 0.05 + l * 0.45 + fire(x, y, 260) * 0.75);
    const paper = (u, n, l) => { const side = Math.sign(u), a = Math.abs(u), at = n * 11 - 0.9, i = Math.floor(at), words = a > 0.14 && a < 0.87 && i >= 0 && i < 9 && at - i < 0.4 && !(i === 8 && (side < 0 ? a < 0.5 : a > 0.55)) && noise(u * 26 + i * 7.3, i * 3.1 + side) > 0.32, c = tone(C.page, l - (a < 0.1 ? (0.1 - a) * 5 : 0)); return words ? tone([c, C.ink], 0.75) : c; };
    v.pool([B[0] + 0.05, B[1] + 0.001, B[2] - 0.03], half * 1.35, deep * 0.78, C.rim[0], 0.85);
    v.shape((a, b) => put((a * 2 - 1) * half * 1.05, 0.012, (b - 0.5) * deep * 1.07), 2, 2, (l, a, b, x, y) => tone(C.cover, 0.45 + fire(x, y) * 0.4 * warm)); v.shape((a, b) => put((a * 2 - 1) * half * 1.05, b * 0.012, -0.535 * deep), 2, 1, () => C.cover[0]);
    const edge = (l, b) => tone(C.page, (light ? 0.25 : 0.1) + (R(b * 7) % 2 ? 0.16 : 0));
    v.shape((a, b) => { const u = a * 2 - 1; return put(u * half, 0.012 + (bulge(u) - 0.012) * b, -0.5 * deep); }, 40, 2, (l, a, b) => edge(l, b)); v.shape((a, b) => put(-half, 0.012 + (bulge(-1) - 0.012) * b, (a - 0.5) * deep), 2, 1, (l, a, b) => edge(l, b)); v.shape((a, b) => put(half, 0.012 + (bulge(1) - 0.012) * b, (a - 0.5) * deep), 2, 1, (l, a, b) => edge(l, b));
    v.shape((a, b) => page(a * 2 - 1, b), 64, 4, (l, a, b, x, y) => paper(a * 2 - 1, b, lit(l, x, y)));

    // What moves: the fire and its light, the steam, and a page that turns now and then.
    k.live((t, dot, mix) => {
      for (const [x, y, a, b] of glow) { const m = 1 - Math.abs(a - 0.5) * 1.5, tall = 0.12 + 0.75 * Math.max(0, m) * (0.4 + 0.8 * noise(a * 7 + t * 0.4, t * 2)), n = b / tall + (noise(a * 11, b * 6 - t * 3.4) - 0.5) * 0.45; if (n < 1) dot(x, y, tone([C.fire[3], C.fire[2], C.fire[1], C.fire[0]], n * 1.1)); else if (b < 0.1) dot(x, y, C.fire[0]); }
      const far = (light ? 60 : 95) * s * (0.88 + 0.12 * noise(t * 2.2, 4)), [gx, gy] = [fireAt[0] + 8 * s, fireAt[1]]; for (let y = Math.max(0, R(gy - far)); y < Math.min(H, gy + far); y++) for (let x = Math.max(0, R(gx - far)); x < W; x++) { const d = Math.hypot(x - gx, y - gy) / far; if (d < 1) mix(x, y, C.glow, (light ? 0.2 : 0.3) * (1 - d) ** 1.3); }
      for (let i = 0; i < 9; i++) { const n = (i / 9 + t * 0.11) % 1, x = ux + Math.sin(n * 5 + t * 0.8 + (i % 2) * 2) * 4 * s * (0.4 + n) + n * 7 * s, y = uy - n * 42 * s, q = (1.8 + 4 * Math.sin(n * 3.1)) * s; for (let b = Math.ceil(-q); b <= q; b++) for (let a = Math.ceil(-q); a <= q; a++) if (a * a + b * b <= q * q) mix(x + a, y + b, C.steam, 0.24 * (1 - n)); }
      const every = 13, at = (t + every - 4) % every, m = Math.min(1, at / 1.7), going = m < 1, a = going ? m * m * (3 - 2 * m) * Math.PI : 0, flap = going ? 0 : Math.max(0, Math.sin(t * 1.7) + Math.sin(t * 2.9) * 0.6) * 0.5; if (!going && flap < 0.05) return;
      for (let q = going ? 0.02 : 0.55; q <= 1; q += 0.0085 / s) for (let n = going ? 0 : 0.35; n <= 1; n += 0.014 / s) {
        const late = going ? Math.sin(a) * 0.5 * q * q : 0, u = going ? q * Math.cos(Math.max(0, a - late)) : q, lift = going ? Math.sin(a) * q * half * 0.9 : flap * ((q - 0.55) / 0.45) ** 2 * ((n - 0.35) / 0.65) ** 2 * 0.05, [x, y] = v.p(...page(u, n, lift));
        dot(x, y, paper(going && a > 1.4 ? -q : q, n, lit(going ? 0.86 - Math.sin(a) * 0.2 : 0.9, x, y)));
      }
    });
  },
};
