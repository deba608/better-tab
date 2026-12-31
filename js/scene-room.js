// Room: the corner of a bedroom with a wide window over the city, seen a little from above; curtains and a plant move in the draught. By night the city lights and the lamp are on.
// The greeting is at the left (up to 550px of the page), in front of the open sky, where the city is only faint.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#514c9b', '#625cab', '#7c74bf', '#a497d4'], cloud: ['#7a73bd', '#958dcf', '#b9b1e2'], far: '#8279c0', far2: '#6d65b0', near: ['#454090', '#564fa2', '#8078c0'], pane: ['#c6c3ea', '#aeacdc', '#625f9f'], rail: '#565391',
    wall: ['#8683c2', '#9592cd', '#a6a3d8', '#bbb7e4'], frame: ['#5f5593', '#7a6fae', '#a79ad6', '#d9cff2'], curtain: ['#8274b8', '#9587c8', '#ab9dd8', '#c7bbe8'], sheer: '#ece6fa',
    quilt: ['#a596d2', '#bfb2e2', '#d9cff0', '#f3eefc'], sheet: ['#b9addd', '#dcd3f1', '#faf7ff'], wood: ['#5b4d86', '#75659f', '#9483b9', '#b7a7d3'], floor: ['#75699f', '#877ab0', '#9a8dc1'], pot: ['#6d5b93', '#9280b5'],
    leaf: ['#4f6a72', '#64857f', '#82a38d', '#a6c1a0'], stem: '#5a5f78', lamp: ['#cbbfe6', '#e9e1f8', '#fffdf6'], glow: '#efe6ff', art: ['#efe8fb', '#8a7fc0', '#f3c6d6'], star: '#ffffff', moon: '#ffffff', halo: '#ffffff', spot: '#ffffff',
  },
  night: {
    sky: ['#16122f', '#211b47', '#2f2763', '#463a86'], cloud: ['#241e4c', '#2e2659', '#3c326f'], far: '#2b2459', far2: '#1f1a43', near: ['#130f29', '#1a1636', '#241f47'], pane: ['#f3ecd0', '#c9bff0', '#8f86d8'], rail: '#0f0c22',
    wall: ['#231d45', '#2c2552', '#3b3065', '#5a4579'], frame: ['#110d25', '#1c1738', '#2f2753', '#4b3f78'], curtain: ['#211b44', '#2e2657', '#41356f', '#5f529a'], sheer: '#8d82cf',
    quilt: ['#2b2453', '#40366f', '#5b4f94', '#a99ad8'], sheet: ['#383062', '#5c4d86', '#c9b9e6'], wood: ['#141030', '#231c49', '#352b66', '#5d5199'], floor: ['#181333', '#201a40', '#2b234f'], pot: ['#231c49', '#41367a'],
    leaf: ['#17213a', '#23344a', '#35506a', '#5f7a8c'], stem: '#1c2036', lamp: ['#c9bfd8', '#e6ddd6', '#fbf5e0'], glow: '#b8adf0', art: ['#4a3f77', '#2a2350', '#7f6ff0'], star: '#e6defa', moon: '#f4ecd8', halo: '#322a63', spot: '#d9cfc4',
  },
  draw(k) {
    const { W, H, C, light, noise, tone } = k, small = W < 420, clear = small ? W * 0.62 : Math.min(300, W * 0.55), room = W - clear, R = Math.round;
    const z = Math.min(H / 160, 1.3), f = 300 * z, cy = H * 0.33, corner = small ? W * 0.8 : Math.min(W - 112 * z, clear + 0.62 * Math.min(room, 420 * z) + Math.max(0, room - 420 * z) * 0.75);
    // Metres from the corner behind the bed: the window wall runs to the left (x below 0), the other wall comes towards us (z below 0).
    const v = k.view({ eye: [-4.4, 1.5, -4.4], yaw: 0.38, f, cx: corner - 129 * z, cy, sun: light ? [-0.55, 0.75, 0.25] : [0.35, 0.8, 0.45] });
    const sill = 0.55, W1 = -0.75, post = -3.6, lampAt = [-0.27, 0.86, -0.3], [lx, ly] = v.p(...lampAt), gone = v.p(W1, sill, 0)[0];
    const lamp = (x, y, far = 120) => (light ? 0 : Math.max(0, 1 - Math.hypot(x - lx, (y - ly) * 0.95) / (far * z)) ** 1.4); // how much light of the lamp gets there

    // Outside: the sky, a cloud or two, and the city below us. Only the part right of the greeting has any detail.
    k.sky(C.sky, [0.2, 0.42, 0.64]);
    if (!light) {
      const r = k.dice(4); k.glints(Array.from({ length: R(W / 10) }, () => ({ x: R(r() * gone), y: R(r() * H * 0.36), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > clear || d.y < H * 0.24), C.star);
      const mx = v.p(post, 0, 0)[0] + 15 * z, my = H * 0.33; k.disc(mx, my, 8 * z, C.moon); for (const [x, y, q] of [[-3, -1, 2], [3, 3, 2.2]]) k.disc(mx + x * z, my + y * z, q * z, C.spot);
    }
    k.billows([[0.08, 0.17, 60], [0.42, 0.2, 54], [0.78, 0.15, 60]].map(([x, y, w]) => ({ x: x * W * 1.2, y: H * y, w: w * z, h: 6.5 * z })), C.cloud, { speed: 1.6, span: W * 1.2, seed: 7, lit: 0.6 });
    const r = k.dice(3), low = H * 0.92, lights = []; for (let x = -4; x < gone;) { const w = (12 + r() * 16) * z, top = H * (0.52 + r() * 0.12); k.rect(x, top, x + w, low, (a, y) => tone([C.far2, C.far, C.sky[3]], 0.55 + (y - top) / (H * 0.4))); x += w; }
    const block = (x, w, top, side) => { // one house: a lit front, a darker side, windows in rows
      k.rect(x, top, x + w, low, (a, y) => tone(C.near, 0.62 - (y - top) / H * 0.75)); k.rect(x + w, top + 1, x + w + side, low, (a, y) => tone(C.near, 0.15 - (y - top) / H * 0.3)); k.rect(x, top, x + w, top + 1, C.near[2]);
      for (let y = top + 4 * z; y < low; y += 5 * z) for (let a = x + 2 * z; a < x + w - 2 * z; a += 4.4 * z) { const p = r(); if (p > 0.5) continue; k.rect(a, y, a + 2 * z, y + 2.2 * z, C.pane[p < 0.24 ? 0 : p < 0.38 ? 1 : 2]); if (!light && p < 0.05) lights.push({ x: R(a), y: R(y), p: r() * 6.28, v: 0.25 + r() * 0.4, dim: -0.2 }); }
    };
    const c0 = v.p(post, 0, 0)[0], span = gone - c0; if (!small) for (const [a, w, top, side] of [[-0.02, 24, 0.5, 5], [0.5, 18, 0.42, 4], [0.2, 25, 0.27, 7], [0.42, 20, 0.52, 5], [0.72, 28, 0.36, 7]]) block(c0 + a * span, w * z, H * top, side * z);
    if (!light) k.glints(lights, C.near[0]);

    const calm = (x) => (light ? 0.42 : 0.3) * Math.min(1, Math.max(0, (post - 0.1 - x) / 0.5)); // plainer behind the greeting
    // The walls. The window is a hole in the left one, deep enough to see its thickness.
    const inHole = (x, y) => y > sill && y < 2.45 && x < W1;
    v.plane([-12, 0, 0], [12, 0, 0], [0, 3, 0], (a, y, X, Y) => { const x = a - 12; return inHole(x, y) ? 0 : tone(C.wall, (light ? 0.42 - Math.max(0, 0.6 - y) * 0.35 + (x > W1 ? 0.12 : 0) : 0.1) + lamp(X, Y) * 0.9); });
    v.plane([-12, sill, 0], [12 + W1, 0, 0], [0, 0, 0.16], (a, b) => tone(C.frame, (light ? 0.95 - b : 0.75) - calm(a - 12))); v.plane([W1, sill, 0], [0, 0, 0.16], [0, 1.9, 0], () => tone(C.frame, 0.5));
    v.block([-12, sill - 0.05, -0.1], [W1 + 0.06, sill, 0.02], (side, a) => tone(C.frame, (side === 'top' ? 1 : 0.62) - calm(a - 12)));
    for (const x of [post, W1 - 0.06]) v.block([x, sill, 0.05], [x + 0.06, 2.6, 0.12], (side) => tone(C.frame, side === 'left' ? 0.9 : 0.35)); v.block([-12, 2.4, 0.05], [W1, 2.5, 0.12], () => C.frame[1]);
    v.plane([0, 0, 0], [0, 0, -4.4], [0, 3, 0], (a, y, X, Y) => tone(C.wall, (light ? 0.98 - Math.max(0, 0.9 - a) * 0.3 - Math.max(0, 0.5 - y) * 0.4 : 0.22) + lamp(X, Y) * 0.85));
    for (const [o, d] of [[[-12, 0, -0.015], [12, 0, 0]], [[-0.015, 0, 0], [0, 0, -4.4]]]) v.plane(o, d, [0, 0.1, 0], (a, y) => tone(C.frame, y > 0.085 ? 0.95 : 0.7));
    // The floor, with the light of the window lying across it.
    v.plane([-12, 0, -4.3], [12, 0, 0], [0, 0, 4.3], (a, b, X, Y) => { const x = a - 12, d = 4.3 - b, sun = light && d > 0.25 && d < 1.7 && (x + d * 0.5 + 0.1) < W1 && Math.abs(x + d * 0.5 - post) > 0.06 ? 0.42 : 0, n = Math.floor(b / 0.16); return tone(C.floor, 0.3 + sun + (noise(n * 7.3, a * 0.6) - 0.5) * 0.35 - (b % 0.16 < 0.014 ? 0.25 : 0) + lamp(X, Y) * 0.5); });

    // The curtains: a long one, and a thin one that the draught takes along.
    const curtain = (x0, x1, folds, thin) => k.live((t, dot, mix) => {
      const [ax, , ad] = v.p(x0, 0, -0.14), [bx, , bd] = v.p(x1, 0, -0.14), y0 = (d) => cy - f * 1.0 / d, y1 = (d) => cy + f * 1.42 / d;
      for (let x = R(ax - (thin ? 26 : 9) * z); x <= bx; x++) {
        const g = Math.max(0, Math.min(1, (x - ax) / (bx - ax))), d = 1 / ((1 - g) / ad + g / bd), top = y0(d), foot = y1(d);
        for (let y = Math.max(0, R(top)); y < Math.min(H, foot); y++) { const n = (y - top) / (foot - top), blow = (0.5 + 0.5 * Math.sin(t * 0.9 - n * 1.6)) * n ** 1.8, from = ax - blow * (thin ? 25 : 8) * z; if (x < from) continue; const u = (x - from) / (bx - from), fold = Math.sin(u * folds * 6.283 + Math.sin(n * 2 + t * 0.6) * 0.5 + blow) * 0.5 + 0.5; if (thin) mix(x, y, C.sheer, (0.14 + 0.32 * fold ** 2) * Math.min(1, u * 9)); else dot(x, y, tone(C.curtain, 0.12 + fold ** 1.4 * 0.75 + (light ? 0.12 * (1 - u) : lamp(x, y, 90) * 0.5))); }
      }
    });
    if (!small) curtain(-2.05, -1.35, 3, true); curtain(-1.4, -0.55, 4.5, false);
    v.shape((u, w) => [-12 + 11.7 * u, 2.5 + Math.cos(w * 6.28) * 0.025, -0.14 + Math.sin(w * 6.28) * 0.025], 2, 6, (l) => tone(C.frame, 0.4 + l * 0.6));

    // The small table in the corner, and the lamp.
    const wood = (side, x, y, more = 0) => tone(C.wood, (side === 'top' ? 0.95 : side === 'left' ? (light ? 0.62 : 0.3) : light ? 0.28 : 0.15) + more + lamp(x, y, 80) * 0.5);
    v.block([-0.52, 0, -0.5], [-0.03, 0.52, -0.08], (side, a, b, x, y) => wood(side, x, y, side !== 'top' && (Math.abs(b - 0.3) < 0.012 || Math.abs(b - 0.48) < 0.01) ? -0.2 : 0));
    v.turned([lampAt[0], 0.52, lampAt[2]], [[0, 0.09], [0.03, 0.08], [0.05, 0.02], [0.24, 0.02]], (l) => tone(C.wood, 0.4 + l * 0.6), 12);
    v.turned([lampAt[0], 0.72, lampAt[2]], [[0, 0.19], [0.27, 0.12]], (l, a, h) => (light ? tone(C.lamp, l * 1.05) : tone(C.lamp, 0.6 + 0.4 * Math.sin(h * 3.1))), 20);

    if (!small) {
      // The bed, its foot towards the window side and its head at the wall.
      const Z0 = -2.15, Z1 = -0.62, X0 = -2.15, wide = Z1 - Z0, dim = (l, x, y) => (light ? l : l * 0.45 + lamp(x, y, 135) * 0.75);
      v.pool([(X0 - 0.2) / 2, 0.001, (Z0 + Z1) / 2], 1.5, 1.05, C.wood[0], 0.6);
      v.block([-0.09, 0, Z0 - 0.06], [-0.01, 0.98, Z1 + 0.06], (side, a, b, x, y) => wood(side, x, y, side === 'top' ? (light ? -0.13 : -0.45) : side === 'left' && b > 0.9 ? 0.2 : 0)); v.block([X0, 0.1, Z0], [-0.09, 0.26, Z1], (side, a, b, x, y) => wood(side, x, y)); for (const d of [Z0 + 0.02, Z1 - 0.1]) v.block([X0 + 0.03, 0, d], [X0 + 0.11, 0.1, d + 0.08], () => C.wood[0]);
      const sheet = (l, x, y) => tone(C.sheet, dim(l, x, y) * 1.1 - 0.05), soft = (q) => Math.sign(q) * Math.abs(q) ** 0.55;
      v.block([X0 + 0.02, 0.26, Z0 + 0.02], [-0.09, 0.42, Z1 - 0.02], (side, a, b, x, y) => sheet(side === 'top' ? 0.85 : 0.35, x, y));
      for (const [px, pz, lean] of [[-0.36, Z1 - 0.38, 0.36], [-0.38, Z0 + 0.38, 0.42]]) v.shape((a, b) => { const A = a * 6.2832, B = (b - 0.5) * 3.04, h = Math.cos(B), q = soft(Math.cos(A)) * h ** 0.5 * 0.23, e = soft(Math.sin(A)) * h ** 0.5 * 0.34, y = Math.sin(B) * 0.1 * (1 + 0.12 * noise(a * 9, b * 6)); return [px + q * Math.cos(lean) - y * Math.sin(lean) * 0.5, 0.64 + q * Math.sin(lean) + y, pz + e]; }, 28, 12, (l, a, b, x, y) => tone(C.quilt, 0.22 + dim(l, x, y) * 0.75));
      // The quilt hangs over the foot and both sides: how far down it hangs comes from how far it reaches past the edge.
      const over = (p, edge) => { const e = p - edge; return e < 0 ? [p, 0] : [edge + 0.06 * (1 - Math.exp(-e * 14)), e ** 1.25 * 1.15]; };
      v.shape((a, b) => {
        const lx0 = 1.36 - a * 1.88, sz = (b - 0.5) * (wide + 0.76), [ex, dx] = over(-lx0 + 0.0, 0.0), [ez, dz] = over(Math.abs(sz), wide / 2), wave = noise(a * 7 + b * 2, b * 6 - a * 2), hang = Math.max(dx, dz) * 0.9 + Math.min(dx, dz) * 0.4, ripple = Math.sin((dz > dx ? a * 34 : b * 30) + noise(a * 4, b * 4) * 5) * 0.035 * Math.min(1, hang * 6);
        return [X0 - ex - (dx > 0 ? ripple : 0), Math.max(0.07 + 0.05 * wave, 0.53 + wave * 0.085 + 0.05 * noise(a * 16, b * 13) + (a < 0.1 ? 0.05 * Math.sin(a * 31) : 0) - hang), (Z0 + Z1) / 2 + Math.sign(sz) * (ez + (dz > 0 ? ripple : 0))];
      }, 64, 56, (l, a, b, x, y) => tone(C.quilt, (light ? l ** 1.6 * 0.95 : dim(l ** 1.25, x, y) * 1.1) * (a < 0.1 ? 1.12 : 1)));
      // A plant by the window.
      const P = [-2.95, 0, -0.42]; v.pool([P[0], 0.001, P[2]], 0.36, 0.3, C.wood[0], 0.55); v.turned(P, [[0, 0.12], [0.26, 0.17], [0.27, 0.19], [0.32, 0.19], [0.32, 0.15]], (l) => tone(C.pot, light ? l * 1.2 : l * 0.7), 18);
      const [px, , pd] = v.p(...P), g = f / pd, at = (y) => v.p(P[0], y, P[2])[1]; k.rect(px - 1, at(0.9), px + 1, at(0.3), C.stem);
      for (const [dx, y, w, h, seed] of [[-0.1, 0.44, 0.34, 0.28, 2], [0.1, 0.52, 0.38, 0.3, 3], [-0.05, 0.7, 0.36, 0.3, 4], [0.05, 0.86, 0.26, 0.24, 5]]) k.leaves({ x: px + dx * g, y: at(y), w: w * g, h: h * g, shape: (n) => Math.sin(Math.PI * (0.06 + n * 0.88)) ** 0.8, tones: C.leaf, leaf: 2.7 * z, bend: (y + 0.2) * 1.6 * z, seed, sun: light ? 0.55 : 0.4, dark: 0.7 });
    }
    if (!light) k.live((t, dot, mix) => { const far = (30 + Math.sin(t * 1.3) * 0.8) * z; for (let b = Math.floor(-far); b <= far; b++) for (let a = Math.floor(-far); a <= far; a++) { const d = Math.hypot(a, b) / far; if (d < 1) mix(lx + a, ly + b, C.glow, 0.34 * (1 - d) ** 1.4); } });
  },
};
