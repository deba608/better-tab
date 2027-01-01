// Nook: an open book and a cup of coffee on a round table by the window, a brick fireplace with a cat asleep in front of it, and an old maple outside.
// The room is dark and the light comes in from outside; by night it comes from the fire. The greeting is at the left (up to 550px
// of the page), in front of the widest pane, where only faint trees stand.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    brick: ['#2a1610', '#4a2a1d', '#63392a', '#7d4c37', '#9a6549'], stone: ['#2c211c', '#4a3a31', '#67534a', '#8a7365'], mantel: ['#24130c', '#3b2014', '#5c3420', '#8a5532'], log: ['#1a0d08', '#33190f', '#5a2d18', '#d9541a'], cat: ['#8d8790', '#b4aeb4', '#d6d1d2', '#efebe8', '#ffffff'], nose: '#93858a', shut: '#5a5058', pad: ['#22312c', '#33483f', '#4a6455', '#66826c'], flame: ['#a82a0c', '#e2560f', '#fb8f1e', '#ffc648', '#fff0b0'],
    sky: ['#565a42', '#666847', '#7a784f', '#928b5c', '#aa9e6a', '#c0b07a'], pines: ['#8a865b', '#696e4c', '#4e573e'], land: ['#8b7a42', '#a58d4a', '#c2a457'], trunk: ['#2c1912', '#402419', '#5b3523'],
    maple: ['#7c2f16', '#a8461a', '#cf6420', '#ea8a30', '#f8b555'], fall: ['#ea8a30', '#cf6420', '#f8b555'],
    frame: ['#1a0e0a', '#29160f', '#3b2116', '#5a3522', '#a8713f'], wall: ['#170d0a', '#20120d', '#2a1811'], table: ['#3d2015', '#552e1c', '#713f26', '#8f5532', '#b87543', '#dc9d5f'], rim: ['#22110b', '#34190f'],
    page: ['#b8935f', '#dcc08a', '#f0ddae', '#fdf1cf'], ink: '#a07f55', cover: ['#4a1712', '#70261b', '#94392a'], cup: ['#4f1a10', '#7d2c1a', '#a94326', '#dc7a4c'], coffee: ['#24110a', '#5a3019'], saucer: ['#64241a', '#b0522f'],
    hole: '#1f0a05', glow: '#ff9a3f', steam: '#fff4e2', star: '#ffffff', moon: '#ffffff', halo: '#ffffff', spot: '#ffffff',
  },
  night: {
    brick: ['#140a08', '#28150f', '#3a2017', '#533020', '#7c4a2e'], stone: ['#120d0c', '#231a17', '#392a23', '#5c4334'], mantel: ['#100806', '#1f110b', '#372014', '#633a20'], log: ['#0d0605', '#1f0e09', '#421e10', '#d44e16'], cat: ['#51474e', '#857a7e', '#b9aca8', '#e2d6cc', '#fff8ee'], nose: '#7d6d6e', shut: '#40353b', pad: ['#0e1614', '#19251f', '#2b3a30', '#4a5a44'], flame: ['#a82a0c', '#e4580f', '#fd931f', '#ffca4c', '#fff2b8'],
    sky: ['#10111d', '#151726', '#1b1e30', '#24263a', '#2f2f44', '#3b394d'], pines: ['#232638', '#1a1d2b', '#131520'], land: ['#17161c', '#1d1b20', '#262126'], trunk: ['#0b0809', '#140e0e', '#221714'],
    maple: ['#22120f', '#351a13', '#4d2618', '#69361f', '#8a4c29'], fall: ['#8a4c29', '#69361f', '#a8622f'],
    frame: ['#080505', '#100a08', '#1a100c', '#2b1a11', '#5e3a20'], wall: ['#0b0706', '#120b09', '#1b100c'], table: ['#1c0f0a', '#2a1710', '#3c2115', '#56301b', '#7f4a26', '#b87034'], rim: ['#0e0705', '#180c08'],
    page: ['#8a6236', '#b88a50', '#dcb070', '#f2d08c'], ink: '#83592f', cover: ['#250b08', '#40140e', '#5e2116'], cup: ['#27100b', '#451b11', '#6e2c19', '#b85c30'], coffee: ['#140905', '#371c0d'], saucer: ['#331109', '#743419'],
    hole: '#1f0905', glow: '#ff8f35', steam: '#f0dcc4', star: '#e8dccf', moon: '#f4e4c4', halo: '#24263a', spot: '#dfc9a4',
  },
  draw(k) {
    const { W, H, C, light, noise, tone, dice } = k, small = W < 420, clear = small ? W * 0.55 : Math.min(300, W * 0.55), s = Math.min(H / 165, 1.3), room = W - clear, R = Math.round;
    // Metres. We stand a little above the table and look to the right, so everything runs towards the fire: the window wall is at z = 0, the fireplace
    // stands out from it, and the table is in front (z below 0). cx is where we look.
    const cx = small ? W + 44 * s : clear + 194 * s + Math.max(0, room - 296 * s) * 0.5, v = k.view({ eye: [0, 1.45, -3.1], yaw: 0.3, f: 330 * s, cx, cy: H * 0.12, sun: [-0.45, 0.75, 0.5] });
    const W1 = 0.5, low = 0.62, posts = [-0.76, -0.2], end = Math.min(W, R(v.p(W1, 1, 0)[0]) + 2), sill = R(v.p(-2.6, low, 0)[1]) + 4, px = (x, y = 1, z = 0) => v.p(x, y, z);
    const FX = 1.28, FZ = -0.35, fireAt = small ? [W * 3, 0] : px(FX, 0.66, FZ), fire = (x, y, far = 170) => Math.max(0, 1 - Math.hypot(x - fireAt[0], y - fireAt[1]) / (far * s)) ** 1.5, warm = light ? 0.4 : 1;

    // Outside, paler the further away. Nothing starts or stops there: at the left the meadow sinks into the mist behind the greeting.
    const far = H * 0.6; k.fade((x, y) => y / (far * 1.12), C.sky, 0, 0, end, sill);
    if (!light) {
      const r = dice(3); k.glints(Array.from({ length: R(W / 12) }, () => ({ x: R(r() * end), y: R(r() * H * 0.34), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > clear || d.y < H * 0.28), C.star);
      const mx = small ? W * 0.45 : clear + 30 * s, my = H * 0.29; k.disc(mx, my, 8 * s, C.moon); for (const [x, y, q] of [[-3, -1, 2], [3, 3, 2.2]]) k.disc(mx + x * s, my + y * s, q * s, C.spot);
    }
    const fir = (v) => (0.05 + 0.95 * v ** 0.85) * (0.88 + 0.16 * Math.sin(v * 26));
    const row = (base, tall, wide, seed, c, from = -5) => { const r = k.dice(seed); for (let x = from; x < end + 10; x += wide * (0.55 + r() * 0.7)) { const h = tall * (0.5 + r() * 0.6), w = wide * (0.7 + r() * 0.5); for (let y = 0; y < h; y++) { const half = fir(y / h) * w / 2 + (noise(y / 2, x) - 0.5) * 2; for (let i = -half; i <= half; i++) if (x + i < end) k.dot(x + i, base - h + y, c); } } };
    const lie = (x) => far + (noise(x / 60, 31) - 0.5) * 7 * s - 3 * s * Math.sin(x / W * 4), near = (x) => Math.min(1, Math.max(0, (x - clear + 70 * s) / (100 * s))) ** 1.5;
    row(far + 3 * s, H * 0.2, 14 * s, 5, C.pines[0]); row(far + 5 * s, H * 0.27, 22 * s, 9, C.pines[1]);
    for (let x = 0; x < end; x++) for (let y = R(lie(x)); y < sill; y++) { const d = (y - lie(x)) / (H * 0.2), g = tone(C.land, 0.35 + d * 0.45 + (noise(x / 26, y / 3.4) - 0.5) * 0.5); k.dot(x, y, tone([C.pines[1], g], near(x) * Math.min(1, 0.45 + d * 4))); }

    // The maple: a trunk that opens into roots and boughs, and a crown made of round clumps, each light above and dark below.
    const tx = small ? W * 0.7 : px(0.2)[0], ty = lie(tx) + 13 * s, m = s * (small ? 1 : 1.02);
    const limb = (x, y, a, len, w0, w1, curl) => { for (let i = 0; i < len; i += 0.35) { const f = i / len, q = (w0 + (w1 - w0) * f ** 0.8) / 2; x += Math.cos(a) * 0.35; y += Math.sin(a) * 0.35; a += (curl + Math.sin(f * 9 + len) * 0.5) * 0.35 / len; for (let j = -q; j <= q; j += 0.4) { const g = j / (q || 1) * Math.sign(Math.sin(a) || -1) + (noise(j * 0.8 + 9, y / 6) - 0.5) * 0.8; if (x + j * Math.abs(Math.sin(a)) < end) k.dot(x + j * Math.abs(Math.sin(a)), y + j * Math.abs(Math.cos(a)), C.trunk[g > 0.4 ? 2 : g > -0.3 ? 1 : 0]); } } };
    for (let i = -34; i <= 34; i++) for (let j = -3; j <= 4; j++) if ((i / 34) ** 2 + (j / 4) ** 2 < 1 && tx + i * m < end) k.veil(tx + i * m, ty + j * m, C.trunk[0], 0.42 * (1 - (i / 34) ** 2)); // its shade
    limb(tx, ty + 1 * m, -1.7, 40 * m, 10 * m, 6.5 * m, 0.35); for (const [d, l, w] of [[-1, 11, 5], [1, 12, 5], [-0.4, 7, 5]]) limb(tx + d * 1.5 * m, ty - 6 * m, 1.57 - d * 0.75, l * m, w * m, 1, -d * 0.8);
    limb(tx - 2 * m, ty - 32 * m, -2.35, 40 * m, 5 * m, 1.4, 0.5); limb(tx, ty - 36 * m, -1.0, 40 * m, 5 * m, 1.4, -0.4); limb(tx - 1 * m, ty - 36 * m, -1.65, 34 * m, 4.5 * m, 1.2, 0.2); limb(tx - 17 * m, ty - 45 * m, -2.9, 22 * m, 2.6 * m, 1, 0.5); limb(tx + 12 * m, ty - 48 * m, -0.3, 20 * m, 2.6 * m, 1, -0.4);
    const clumps = [[-40, -52, 15, 10], [-27, -66, 20, 14], [-7, -80, 24, 15], [16, -72, 21, 14], [33, -57, 17, 12], [-14, -56, 15, 9], [12, -54, 14, 8], [-34, -84, 15, 10], [34, -82, 16, 11], [4, -98, 22, 12]].map(([x, y, a, b]) => [tx + x * m, ty + y * m, a * m, b * m]);
    const deepest = (x, y) => clumps.reduce((best, c, i) => { const d = 1 - Math.hypot((x - c[0]) / c[2], (y - c[1]) / c[3]) + (noise(x / (5 * m), y / (4 * m) + i * 9) - 0.5) * 0.35; return d > best[0] ? [d, c] : best; }, [-9, clumps[0]]);
    k.foliage({
      inside: (x, y) => (noise(x / (7 * m), y / (5 * m) + 40) < 0.2 ? 0 : deepest(x, y)[0] * 26),
      tone: (x, y) => { const [, c] = deepest(x, y); return 0.46 - (y - c[1]) / c[3] * 0.32 - (x - c[0]) / c[2] * 0.16 + (noise(x / (6 * m), y / (4 * m)) - 0.5) * 0.3 + (light ? 0.06 : -0.02); },
      tones: C.maple, leaf: 2.6 * m, bend: 2.4 * m, seed: 17, box: [Math.max(0, tx - 62 * m), Math.max(-6, ty - 116 * m), Math.min(end + 4, tx + 58 * m), ty - 38 * m],
    });
    const r2 = dice(41); for (let i = 0; i < 46; i++) { const a = (r2() + r2() - 1) * 52 * m, x = tx + a, y = ty + (r2() * 12 - 4) * m; if (x < end && y > lie(x)) { k.dot(x, y, C.fall[i % 3]); if (i % 2) k.dot(x + 1, y, C.fall[i % 3]); } } // leaves on the grass
    k.falling(C.fall, { n: small ? 3 : 6, box: [R(tx - 60 * m), R(ty - 60 * m), end, R(ty + 6 * m)], big: 2, seed: 8, speed: 6 });

    // The wall with the window in it, and the deep sill. It's dark in here; light falls in from outside, or from the fire.
    const frame = (lit, X, Y) => tone(C.frame, lit + fire(X, Y) * 0.35 * warm);
    v.plane([-14, 0, 0], [24, 0, 0], [0, 3, 0], (a, y, X, Y) => { const x = a - 14; if (x < W1 && y > low && y < 2.5) return 0; const board = Math.abs((x + 0.02) % 0.24) < 0.012 && x > W1 + 0.1; return tone([C.wall[0], C.wall[1], C.wall[2], C.frame[3]], (y < low ? 0.12 + y * 0.35 : 0.42) - (board ? 0.2 : 0) + (noise(x * 9, y * 1.5) - 0.5) * 0.1 + fire(X, Y) * 0.6 * warm); });
    v.plane([-14, 0, -2.9], [24, 0, 0], [0, 0, 2.9], (a, b, X, Y) => tone([C.wall[0], C.wall[2], C.table[1]], 0.18 + (Math.abs(b % 0.3) < 0.02 ? -0.12 : 0) + fire(X, Y) * 0.6 * warm));
    v.block([-14, low - 0.08, -0.2], [W1 + 0.08, low, 0.12], (side, a, b, X, Y) => {
      const x = a - 14, near = posts.concat(W1).reduce((n, p) => Math.min(n, Math.abs(x - p - 0.03 + (0.32 - b) * 0.45)), 9), cast = Math.min(1, Math.max(0, (0.06 - near) * 30)); // the bars throw a soft shadow over it
      return side === 'top' ? tone([C.frame[1], C.frame[2], C.frame[3], C.table[3]], (light ? 0.72 - cast * 0.4 : 0.34) + (noise(x * 2.4, b * 26) - 0.5) * 0.14 + fire(X, Y) * 0.4 * warm) : frame(0.3, X, Y);
    });
    v.plane([W1, low, 0], [0, 0, 0.12], [0, 1.9, 0], (a, b, X, Y) => frame(light ? 0.55 : 0.35, X, Y)); for (const p of posts) v.block([p, low, 0.02], [p + 0.055, 2.6, 0.09], (side, a, b, X, Y) => frame(side === 'left' ? 0.75 : side === 'right' ? 0.65 : 0.34, X, Y));
    v.block([-14, 1.5, 0.03], [W1, 1.545, 0.08], (side, a, b, X, Y) => frame(0.34, X, Y));
    v.block([W1, low - 0.08, -0.035], [W1 + 0.075, 2.6, 0], (side, a, b, X, Y) => frame(side === 'left' ? 0.72 : 0.44, X, Y)); // its frame, on the wall
    if (small) return;

    // The fireplace: bricks around an arch, a beam across, and a stone slab in front of it.
    const X0 = 0.64, X1 = 1.92, base = 0.36, bottom = 0.42, open = 0.39, arch = (x) => { const g = (x - FX) / open; return Math.abs(g) > 1 ? 0 : 0.84 + 0.2 * Math.sqrt(1 - g * g); };
    const bricks = (a, y, X, Y, more) => { const n = Math.floor(y / 0.085), b = a / 0.21 + (n % 2) * 0.5, i = Math.floor(b), gap = (b - i) * 0.21 < 0.013 || y - n * 0.085 < 0.012, own = noise(i * 3.7 + 5, n * 5.3); return tone(C.brick, more + (gap ? -0.2 : (own - 0.5) * 0.3) + (noise(a * 30, y * 40) - 0.5) * 0.08 + fire(X, Y, 130) * 0.34 * warm); };
    v.block([X0 - 0.14, 0, -0.95], [X1 + 0.14, base, 0], (side, a, b, X, Y) => { const joint = side === 'top' ? Math.abs((a + (b > 0.3 ? 0.2 : 0)) % 0.52) < 0.012 || Math.abs(b - 0.3) < 0.012 : false; return tone(C.stone, (side === 'top' ? 0.42 : side === 'left' ? 0.3 : 0.16) - (joint ? 0.2 : 0) + (noise(a * 9, b * 12) - 0.5) * 0.16 + fire(X, Y, 120) * (side === 'top' ? 0.55 : 0.2) * warm); });
    v.block([X0, base, FZ], [X1, 3, 0], (side, a, y, X, Y) => {
      if (side !== 'front') return bricks(a, y, X, Y, light ? 0.5 : 0.3);
      const x = a + X0, top = arch(x) - base, h = y; if (h > bottom - base && h < top) return 0;
      const g = (x - FX) / open, up = (h + base - 0.84) / 0.2, ring = h + base > 0.84 ? Math.hypot(g, up * 1) : Math.abs(g); // a row of bricks stands around the arch
      if (h + base > 0.84 ? Math.hypot(x - FX, (h + base - 0.84) * 2) < open + 0.13 && ring >= 1 : false) { const t = Math.atan2(h + base - 0.84, x - FX) * 4.4; return tone(C.brick, 0.62 - (t - Math.floor(t) < 0.14 ? 0.4 : 0) + fire(X, Y, 130) * 0.4 * warm); }
      if (h + base <= 0.84 && ring < 1.34 + (Math.floor((0.84 - h - base) / 0.085) % 2 ? 0.1 : 0)) return tone(C.brick, 0.62 - ((0.84 - h - base) % 0.085 < 0.012 ? 0.3 : 0) + fire(X, Y, 130) * 0.4 * warm); // and goes on down both sides
      return bricks(a, y, X, Y, light ? 0.38 : 0.3);
    });
    const inside = (x, y, X, Y, d) => tone([C.hole, C.brick[0], C.brick[2], C.glow], 0.18 + Math.max(0, 0.85 - y * 1.1) * d + (noise(x * 9, y * 14) - 0.5) * 0.12);
    v.plane([FX - open, bottom, FZ + 0.3], [open * 2, 0, 0], [0, 0.66, 0], (a, y, X, Y) => inside(a, y, X, Y, 0.55)); v.plane([FX - open, bottom, FZ], [0, 0, 0.3], [0, 0.66, 0], (a, y, X, Y) => inside(a, y, X, Y, 0.45)); v.plane([FX + open, bottom, FZ], [0, 0, 0.3], [0, 0.66, 0], (a, y, X, Y) => inside(a, y, X, Y, 0.75));
    v.plane([FX - open, bottom, FZ], [open * 2, 0, 0], [0, 0, 0.3], (a, b, X, Y) => tone([C.stone[0], C.log[2], C.log[3]], 0.1 + (1 - Math.abs(a / open - 1)) * 0.7 + (noise(a * 40, b * 30) - 0.5) * 0.5));
    v.plane([FX - open - 0.02, bottom + 0.64, FZ + 0.02], [open * 2 + 0.04, 0, 0], [0, 0, 0.28], () => C.hole);
    const log = (p, q, w) => { const d = q.map((e, i) => e - p[i]); v.shape((a, b) => { const A = a * 6.2832; return [p[0] + d[0] * b - Math.sin(A) * w * 0.25 * Math.sign(d[1]), p[1] + d[1] * b + Math.sin(A) * w, p[2] + d[2] * b + Math.cos(A) * w]; }, 12, 5, (l, a, b, X, Y) => tone(C.log, 0.12 + l * 0.42 + (noise(b * 16, a * 9) > 0.66 ? 0.5 : 0))); v.shape((a, b) => { const A = a * 6.2832; return [p[0] - 0.003, p[1] + Math.sin(A) * w * b, p[2] + Math.cos(A) * w * b]; }, 12, 2, (l, a, b) => tone([C.log[2], C.log[1]], b)); };
    log([FX - 0.27, bottom + 0.05, FZ + 0.19], [FX + 0.27, bottom + 0.06, FZ + 0.2], 0.048); log([FX - 0.24, bottom + 0.04, FZ + 0.08], [FX + 0.25, bottom + 0.05, FZ + 0.1], 0.042); log([FX - 0.17, bottom + 0.1, FZ + 0.08], [FX + 0.2, bottom + 0.15, FZ + 0.2], 0.036);
    const flames = []; v.plane([FX - open, bottom, FZ + 0.13], [open * 2, 0, 0], [0, 0.62, 0], (a, y, X, Y) => { const q = px(FX, bottom, FZ); if (Y <= px(FX + (a - open), bottom, FZ)[1]) flames.push([X, Y, a - open, y]); return 0; });
    v.block([X0 - 0.1, 1.2, FZ - 0.13], [X1 + 0.1, 1.3, 0], (side, a, b, X, Y) => tone(C.mantel, (side === 'top' ? 0.85 : side === 'left' ? 0.62 : side === 'under' ? 0.1 : 0.42) + (noise(a * 2.5, b * 40) - 0.5) * 0.26 + fire(X, Y, 130) * 0.3 * warm + (side === 'front' && b > 0.085 ? 0.3 : 0)));

    // The round table. The light from the window lies across it.
    const T = [-0.13, 0.66, -0.97], rad = 0.6, wood = (l) => tone([C.rim[1], ...C.table], l);
    v.plane([T[0] - rad, T[1], T[2] - rad], [rad * 2, 0, 0], [0, 0, rad * 2], (a, b, X, Y) => {
      const x = a - rad, d = b - rad, e = Math.hypot(x, d); if (e > rad) return 0; const slant = x + d * 0.5, g = noise(a * 2.2, b * 24) * 0.6 + noise(a * 5, b * 50) * 0.4, seam = Math.abs((b + 0.03) % 0.24 - 0.12) < 0.004;
      const sun = [[-0.55, -0.12], [0, 0.5]].reduce((n, [p, q]) => Math.max(n, Math.min(1, Math.max(0, Math.min(slant - p, q - slant) * 14 + 0.5))), 0) * Math.min(1, Math.max(0, d + 0.62) * 2.4);
      return wood(0.27 + (g - 0.5) * 0.26 + (light ? sun * 0.3 : sun * 0.05) + fire(X, Y, 230) * (light ? 0.26 : 0.8) - (seam ? 0.16 : 0) + (e > rad - 0.018 ? 0.16 : 0));
    });
    v.turned([T[0], T[1] - 0.05, T[2]], [[0, rad - 0.015], [0.025, rad], [0.05, rad]], (l, a, h, x, y) => tone([C.rim[0], C.table[1], C.table[3]], 0.15 + l * 0.35 + fire(x, y, 230) * 0.6 * warm), 72);

    // The coffee, on its saucer.
    const Q = [0.25, T[1], -0.86], china = (list) => (l, a, h, x, y) => tone(list, (light ? 0.12 + l * 0.85 : 0.05 + l * 0.35) + fire(x, y, 170) * 0.6 * warm);
    v.pool([Q[0] - 0.05, Q[1] + 0.001, Q[2] - 0.03], 0.16, 0.11, C.rim[0], 0.7); v.turned(Q, [[0.004, 0.05], [0.008, 0.08], [0.02, 0.112]], china(C.saucer), 30);
    v.shape((a, b) => { const A = a * 6.2832, B = b * 6.2832, q = 0.034 + 0.008 * Math.cos(B); return [Q[0] - 0.07 - Math.cos(A) * q * 0.9, Q[1] + 0.062 + Math.sin(A) * q, Q[2] - 0.02 + Math.sin(B) * 0.009]; }, 16, 6, (l, a, b, x, y) => china(C.cup)(l, 0, 0, x, y));
    v.turned(Q, [[0.01, 0.042], [0.03, 0.057], [0.068, 0.07], [0.11, 0.074]], china(C.cup), 30); v.turned(Q, [[0.11, 0.074], [0.113, 0.071], [0.11, 0.066]], () => C.cup[3], 30); v.plane([Q[0] - 0.068, Q[1] + 0.1, Q[2] - 0.068], [0.136, 0, 0], [0, 0, 0.136], (a, b) => { const e = Math.hypot(a - 0.068, b - 0.068); return e > 0.068 ? 0 : tone(C.coffee, 0.3 + (a + b > 0.155 ? 0.5 : 0)); });
    const [ux, uy] = px(Q[0], Q[1] + 0.12, Q[2]);

    // The book lies a little turned. Its pages are two sheets bent over its back: u runs across (-1 to 1, 0 at the fold), n from the far edge to the near one.
    const turn = 0.44, half = 0.265, deep = 0.31, B = [-0.19, T[1], -0.93], put = (a, y, d) => [B[0] + a * Math.cos(turn) + d * Math.sin(turn), B[1] + y, B[2] - a * Math.sin(turn) + d * Math.cos(turn)];
    const bulge = (u) => 0.028 + Math.sin(Math.min(1, Math.abs(u)) ** 0.6 * Math.PI * 0.95) * 0.044, page = (u, n, more = 0) => put(u * half, bulge(u) + more, (0.5 - n) * deep);
    const lit = (l, x, y) => (light ? 0.1 + l * 0.98 : 0.05 + l * 0.45 + fire(x, y, 260) * 0.75);
    const paper = (u, n, l) => { const side = Math.sign(u), a = Math.abs(u), at = n * 11 - 0.9, i = Math.floor(at), words = a > 0.14 && a < 0.87 && i >= 0 && i < 9 && at - i < 0.4 && !(i === 8 && (side < 0 ? a < 0.5 : a > 0.55)) && noise(u * 26 + i * 7.3, i * 3.1 + side) > 0.32, c = tone(C.page, l - (a < 0.1 ? (0.1 - a) * 5 : 0)); return words ? tone([c, C.ink], 0.75) : c; };
    v.pool([B[0] + 0.05, B[1] + 0.001, B[2] - 0.03], half * 1.35, deep * 0.78, C.rim[0], 0.85);
    v.shape((a, b) => put((a * 2 - 1) * half * 1.05, 0.012, (b - 0.5) * deep * 1.07), 2, 2, (l, a, b, x, y) => tone(C.cover, 0.45 + fire(x, y) * 0.4 * warm)); v.shape((a, b) => put((a * 2 - 1) * half * 1.05, b * 0.012, -0.535 * deep), 2, 1, () => C.cover[0]);
    const edge = (l, b) => tone(C.page, (light ? 0.25 : 0.1) + (R(b * 7) % 2 ? 0.16 : 0));
    v.shape((a, b) => { const u = a * 2 - 1; return put(u * half, 0.012 + (bulge(u) - 0.012) * b, -0.5 * deep); }, 40, 2, (l, a, b) => edge(l, b)); v.shape((a, b) => put(-half, 0.012 + (bulge(-1) - 0.012) * b, (a - 0.5) * deep), 2, 1, (l, a, b) => edge(l, b)); v.shape((a, b) => put(half, 0.012 + (bulge(1) - 0.012) * b, (a - 0.5) * deep), 2, 1, (l, a, b) => edge(l, b));
    v.shape((a, b) => page(a * 2 - 1, b), 64, 4, (l, a, b, x, y) => paper(a * 2 - 1, b, lit(l, x, y)));

    // The cat: a white Persian, curled up on a cushion before the fire. Long fur, a round flat face, small ears and a tail like a plume. Two pictures, a breath apart.
    const lies = FX - 0.08 + Math.min(0.4, Math.max(0, room - 296 * s) * 0.5 / (125 * s)), bed = px(lies, base, -0.66), z = v.scale(lies, base, -0.66) / 104, cats = [0, 1].map((full) => k.picture(R(76 * z), R(56 * z), (dot) => {
      // A tuft of fur: an oval with a ragged edge. `flow` is which way its hairs lie, lift how light it is.
      const puff = (cx, cy, rx, ry, { lift = 0, rag = 0.1, flow = 1.2, seed = 1, edge = 0.2 } = {}) => {
        const q = Math.max(rx, ry) * 1.3 * z, c = Math.cos(flow), n = Math.sin(flow);
        for (let y = -q; y <= q; y++) for (let x = -q; x <= q; x++) {
          const u = x / z, w = y / z, e = Math.atan2(w / ry, u / rx), d = Math.hypot(u / rx, w / ry) + (noise(e * rx * 0.42 + 20, seed * 7) - 0.5) * rag * 2; if (d > 1) continue;
          const hair = noise((u * n - w * c) * 0.75 + 30, (u * c + w * n) * 0.2 + seed * 5) - 0.5, l = 0.7 + lift - w / ry * 0.24 + u / rx * 0.05 + hair * 0.26 - (d > 0.84 ? edge * (0.4 + 0.6 * Math.max(0, w / ry + 0.4)) : 0);
          dot(cx * z + x, cy * z + y, tone(C.cat, l));
        }
      };
      for (const [oy, ry, l] of [[19, 6.4, 0.42], [17, 5, 0.8]]) for (let y = -ry * z; y <= ry * z; y++) for (let x = -33 * z; x <= 33 * z; x++) { const e = Math.hypot(x / z / (33 - (6.4 - ry) * 2), y / z / ry); if (e <= 1) dot(x, oy * z + y, tone(C.pad, l - y / z / ry * 0.18 - (e > 0.88 ? 0.12 : 0))); }
      const up = full * 1.1;
      puff(4, 4 - up * 0.6, 24, 13.5 + up, { seed: 2, flow: 0.5, rag: 0.09, lift: -0.08 }); puff(15, 7 - up * 0.3, 13, 10.5, { seed: 5, flow: 1.9, lift: 0, edge: 0.46, rag: 0.12 }); // its back, and the hind leg
      for (let i = 0; i <= 22; i++) { const f = i / 22, e = -0.15 + f * 2.15; puff(3 + Math.cos(e) * 24, 9.5 + Math.sin(e) * 6.6, 4.4 + Math.sin(f * 2.8) * 2, 3.4 + Math.sin(f * 2.8) * 1.4, { seed: 9 + i, flow: e + 1.57, lift: 0.08, edge: i % 5 === 0 ? 0.26 : 0.1, rag: 0.2 }); } // the tail, round to the front
      puff(-14, 12, 12.5, 6.5, { seed: 12, flow: 1.57, lift: 0.02, rag: 0.18, edge: 0.3 }); puff(-19, 15.5, 4.6, 2.7, { seed: 14, lift: 0.12, edge: 0.34, rag: 0.04 }); puff(-10.5, 15.8, 4.6, 2.7, { seed: 15, lift: 0.12, edge: 0.34, rag: 0.04 }); // its ruff, and two paws
      for (const side of [-1, 1]) for (let i = -2; i <= 5.5; i += 0.3) for (let j = -(3.4 - i * 0.56); j <= 3.4 - i * 0.56; j += 0.3) dot((-15 + side * (8 + i * 0.28) + j) * z, (-3.2 - i) * z, tone(C.cat, Math.abs(j) < 1.6 - i * 0.3 ? 0.3 : side > 0 && j > 1.8 - i * 0.5 ? 0.5 : 0.92)); // small ears, far apart
      puff(-14, 4.8, 13.4, 10.8, { seed: 20, flow: 1.4, lift: -0.3, rag: 0.09, edge: 0 }); puff(-15, 4.5, 12.2, 9.8, { seed: 21, flow: 1.4, lift: 0.1, rag: 0.09, edge: 0.3 }); puff(-20.5, 8.4, 5.6, 4.6, { seed: 23, flow: 2.2, lift: 0.13, rag: 0.14, edge: 0.06 }); puff(-9.5, 8.4, 5.6, 4.6, { seed: 24, flow: 0.9, lift: 0.13, rag: 0.14, edge: 0.06 }); puff(-15, 8, 4.4, 2.9, { seed: 25, lift: 0.18, rag: 0.03, edge: 0 }); // the head and its cheeks
      for (const e of [-20.2, -9.8]) for (let i = -2.3; i <= 2.3; i += 0.25) dot((e + i) * z, (3.4 + (1 - (i / 2.3) ** 2) * 2.3) * z, C.shut); // eyes shut
      for (let i = -1.1; i <= 1.1; i += 0.3) dot((-15 + i) * z, 6.6 * z, C.nose); dot(-15 * z, 7.5 * z, C.nose); for (const m of [-1, 1]) for (let i = 0; i <= 2.4; i += 0.3) dot((-15 + m * i) * z, (8.3 + Math.sin(i / 2.4 * 3.14) * 0.9) * z, C.nose); // a short nose and a small mouth
    }));

    // What moves: the fire and its light, the cat's breath, the steam, and a page that turns now and then.
    const TONGUES = [[-0.2, 0.2, 0.075, 0], [-0.09, 0.36, 0.1, 1.9], [0.03, 0.47, 0.115, 3.1], [0.14, 0.33, 0.095, 4.4], [0.23, 0.19, 0.07, 5.6]], sparks = Array.from({ length: 6 }, (_, i) => i);
    const shine = [], reach = (light ? 70 : 105) * s, gx = fireAt[0], gy = fireAt[1] + 8 * s; // the light on everything around: [x, y, how much], worked out once
    for (let y = Math.max(0, R(gy - reach)); y < Math.min(H, gy + reach); y++) for (let x = Math.max(0, R(gx - reach)); x < Math.min(W, gx + reach); x++) { const q = (light ? 0.15 : 0.24) * Math.max(0, 1 - Math.hypot(x - gx, y - gy) / reach) ** 1.3; if (q > 0.012) shine.push(x, y, q); }
    k.live((t, dot, mix) => {
      const now = TONGUES.map(([x, h, w, p]) => [x + Math.sin(t * 1.3 + p) * 0.012, h * (0.72 + 0.5 * noise(t * 2.1 + p * 7, p)), w * (0.9 + 0.2 * Math.sin(t * 2.3 + p)), p]);
      const most = Math.max(...now.map((n) => n[1]));
      for (const [X, Y, x, y0] of flames) {
        const y = y0 - 0.045; let hot = 0; if (y < 0) { if (noise(x * 34, y0 * 30 + t * 0.5) > 0.6 && Math.abs(x) < 0.27) mix(X, Y, C.flame[1], 0.5 + 0.3 * Math.sin(t * 3 + x * 20)); continue; }
        const lick = y > most ? 0 : (noise(x * 16 + 3, y * 12 - t * 3.6) - 0.5) * 0.09 * (0.3 + y * 4);
        if (y < most) for (const [cx, h, w, p] of now) { const f = y / h; if (f >= 1 || Math.abs(x - cx) > w * 1.3 + 0.1) continue; const wide = w * (f < 0.22 ? 0.72 + f * 1.27 : (1 - (f - 0.22) / 0.78) ** 0.75), lean = Math.sin(t * 2.4 + p - y * 9) * 0.05 * f, e = wide < 0.011 ? 0 : 1 - Math.abs(x - cx - lean + lick) / wide; if (e > 0) hot = Math.max(hot, e * (1.15 - f * 0.75)); }
        if (hot > 0.04) dot(X, Y, C.flame[hot > 0.74 ? 4 : hot > 0.52 ? 3 : hot > 0.32 ? 2 : hot > 0.15 ? 1 : 0]); else if (y < 0.4) mix(X, Y, C.flame[1], 0.16 * (1 - y / 0.4));
      }
      for (const i of sparks) { const n = (t * 0.42 + i * 0.37) % 1, x = Math.sin(i * 5 + Math.floor(t * 0.42 + i * 0.37) * 2.3) * 0.17 + Math.sin(n * 7 + i) * 0.03, y = bottom + 0.2 + n * 0.4; if (y < arch(FX + x) - 0.03) { const [X, Y] = px(FX + x, y, FZ + 0.1); mix(X, Y, C.flame[3], 1 - n); } }
      const flick = 0.86 + 0.28 * noise(t * 2.2, 4); for (let i = 0; i < shine.length; i += 3) mix(shine[i], shine[i + 1], C.glow, shine[i + 2] * flick);
      const cat = cats[Math.sin(t * 1.5) > 0 ? 1 : 0], x0 = R(bed[0]) - cat.cx, y0 = R(bed[1] - 18 * z) - cat.cy; for (let y = 0; y < cat.h; y++) for (let x = 0; x < cat.w; x++) { const c = cat.px[y * cat.w + x]; if (c) dot(x0 + x, y0 + y, c); }
      for (let i = 0; i < 9; i++) { const n = (i / 9 + t * 0.11) % 1, x = ux + Math.sin(n * 5 + t * 0.8 + (i % 2) * 2) * 3.4 * s * (0.4 + n) + n * 3 * s, y = uy - n * 34 * s, q = (1.4 + 3 * Math.sin(n * 3.1)) * s; for (let b = Math.ceil(-q); b <= q; b++) for (let a = Math.ceil(-q); a <= q; a++) if (a * a + b * b <= q * q) mix(x + a, y + b, C.steam, 0.2 * (1 - n)); }
      const every = 13, at = (t + every - 4) % every, m = Math.min(1, at / 1.7), going = m < 1, a = going ? m * m * (3 - 2 * m) * Math.PI : 0, flap = going ? 0 : Math.max(0, Math.sin(t * 1.7) + Math.sin(t * 2.9) * 0.6) * 0.5; if (!going && flap < 0.05) return;
      for (let q = going ? 0.02 : 0.55; q <= 1; q += 0.0085 / s) for (let n = going ? 0 : 0.35; n <= 1; n += 0.014 / s) {
        const late = going ? Math.sin(a) * 0.5 * q * q : 0, u = going ? q * Math.cos(Math.max(0, a - late)) : q, lift = going ? Math.sin(a) * q * half * 0.9 : flap * ((q - 0.55) / 0.45) ** 2 * ((n - 0.35) / 0.65) ** 2 * 0.05, [x, y] = v.p(...page(u, n, lift));
        dot(x, y, paper(going && a > 1.4 ? -q : q, n, lit(going ? 0.86 - Math.sin(a) * 0.2 : 0.9, x, y)));
      }
    });
  },
};
