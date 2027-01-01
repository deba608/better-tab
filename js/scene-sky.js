// Sky: white clouds sailing through a wide blue sky, haze low down. By night the same clouds in moonlight.
// The greeting is at the left (up to 550px of the page): clouds only take shape to the right of it.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: { sky: ['#1f4fae', '#3b74cf', '#7fa9e6', '#f5cfc0'], cloud: ['#e9b9bf', '#fbdcd0', '#fffaf0'], small: ['#e3c0d0', '#f3d9d8', '#fff0e6'], haze: ['#f3bfb4', '#f8d0bf', '#fde3cf'], bird: ['#23486f', '#4d7299', '#8fabc6', '#c9d8e8', '#ffffff', '#f2a63b'], star: '#ffffff', moon: '#ffffff', spot: '#ffffff', halo: '#ffffff' },
  night: { sky: ['#101c44', '#20336f', '#4a5199', '#b0719e'], cloud: ['#34508a', '#6a7fbe', '#efb4c0'], small: ['#34508a', '#5a6fae', '#a990c0'], haze: ['#4a5a9c', '#6a69a8', '#9c78ae'], bird: ['#0b1630', '#22375f', '#48659a', '#a9b8dc', '#eef0fb', '#ffc27a'], star: '#e2e9fb', moon: '#fff1cf', spot: '#eed6ae', halo: '#2a3f80' },
  draw(k) {
    const { W, H, C, light } = k, small = W < 420, clear = small ? W * 0.3 : Math.min(300, W * 0.55), room = W - clear;
    const s = Math.min(H / 160, 1.3, Math.max(0.6, room / 290)), to = (f) => clear + f * room;

    k.sky(C.sky, [0.34, 0.62, 0.84]);
    if (!light) {
      const r = k.dice(6), stars = Array.from({ length: Math.round(W / 6) }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * H * 0.8), p: r() * 6.28, v: 0.3 + r() * 1.1 })).filter((d) => d.x > clear || d.y < H * 0.28);
      k.glints(stars, C.star);
      const mx = small ? W * 0.5 : to(0.06), my = H * 0.2;
      k.disc(mx, my, 15 * s, C.halo); k.disc(mx, my, 9 * s, C.moon);
      for (const [x, y, r2] of [[-3, -2, 2], [3, 3, 2.4], [3.5, -4, 1.2]]) k.disc(mx + x * s, my + y * s, r2 * s, C.spot);
      k.meteor(C.star, { from: clear });
    }

    // Gulls: they come in over the top edge, right of the greeting, sweep down and leave at the right. Some are always about: three close by, a few far off.
    const near = clear + (small ? room * 0.35 : 26 * s), way = W - near + 60 * s;
    const gull = (dot, x, y, q, beat, tilt) => { // q is about half its body; beat goes from 1 (wings up) to -1
      const [tip, wing, back, shade, body, beak] = C.bird, c = Math.cos(tilt), n = Math.sin(tilt);
      const at = (a, b, col) => dot(x + (a * c - b * n) * q, y + (a * n + b * c) * q, col), step = 0.5 / q;
      const limb = (x0, y0, x1, y1, w0, w1, col) => { const len = Math.hypot(x1 - x0, y1 - y0); for (let i = 0; i <= len; i += step) { const f = i / (len || 1), w = w0 + (w1 - w0) * f; for (let j = -w; j <= w; j += step) at(x0 + (x1 - x0) * f + j, y0 + (y1 - y0) * f + Math.abs(j) * 0.12, col); } };
      const up = beat, late = beat - Math.max(-0.35, Math.min(0.35, (1 - Math.abs(beat)) * 0.35)); // the tips follow a little later
      limb(0.3, -0.1, 0.5, -0.5 - up * 0.85, 0.3, 0.24, wing); limb(0.5, -0.5 - up * 0.85, -0.05, -1.15 - up * 0.85 - late * 0.75, 0.24, 0.1, wing); limb(-0.05, -1.15 - up * 0.85 - late * 0.75, -0.4, -1.4 - up * 0.85 - late * 0.95, 0.12, 0.03, tip); // the wing behind
      for (let a = -1.35; a <= 1; a += step) { const w = a < -0.8 ? 0.1 + (-0.8 - a) * 0.16 : 0.2 * Math.sqrt(Math.max(0, 1 - ((a - 0.05) / 0.98) ** 2)) + 0.03; for (let b = -w; b <= w; b += step) at(a, b, b > w * 0.3 ? shade : body); }
      limb(0.9, -0.06, 1.05, -0.08, 0.15, 0.13, body); limb(1.2, -0.04, 1.4, 0.02, 0.04, 0.02, beak);
      limb(0.15, 0, 0.02, 0.4 - up * 1.05, 0.34, 0.27, back); limb(0.02, 0.4 - up * 1.05, -0.85, 0.85 - up * 1.05 - late * 1.0, 0.26, 0.12, back); limb(-0.85, 0.85 - up * 1.05 - late * 1.0, -1.35, 1.0 - up * 1.05 - late * 1.3, 0.13, 0.03, tip); // the near one
    };
    const flock = (list) => k.live((t, dot) => {
      for (const { q, late, every, speed, low, dx = 0, dy = 0, p } of list) {
        const f = ((t + late) % every) * speed * s / way; if (f > 1.15) continue;
        const height = (g) => H * (low - (low + 0.16) * Math.max(0, 1 - g / 0.42) ** 2 - 0.13 * Math.max(0, g - 0.5) ** 1.3), x = near + f * way + dx * s, y = height(f) + dy * s + Math.sin(t * 0.9 + p) * 1.6 * s;
        const calm = Math.sin(t * 0.8 + p) > 0.45, beat = calm ? 0.02 + Math.sin(t * 1.6 + p) * 0.08 : Math.sin(t * 6.5 + p) * 0.75 + 0.15; // a few beats, then it glides
        gull(dot, x, y, q * s, beat, Math.atan2(height(f + 0.02) - height(f), way * 0.02) * 0.4);
      }
    });
    const NEAR = [{ q: 8, late: 4, every: 19, speed: 21, low: 0.42, p: 0 }, { q: 6, late: 2.5, every: 19, speed: 21, low: 0.42, dy: -20, p: 2.1 }, { q: 5, late: 1.8, every: 19, speed: 21, low: 0.42, dy: 16, p: 4 }];
    const FAR = [0, 1, 2, 3].map((i) => ({ q: 2.7 - (i % 2) * 0.4, late: 6 - i * 0.9, every: 30, speed: 13, low: 0.56, dy: [0, -8, 6, -3][i], p: i * 1.7 }));

    // Haze along the foot, everywhere: thin and close to the sky's own colour.
    const far = Math.max(W * 1.4, 420);
    k.billows([0.04, 0.2, 0.37, 0.52, 0.7, 0.86].map((f, i) => ({ x: f * far, y: H * (i % 2 ? 0.99 : 0.93), w: (i % 2 ? 150 : 110) * s, h: (i % 2 ? 13 : 9) * s })), C.haze, { speed: 1.2, span: far, seed: 5, lit: 0.5 });

    // Small ones far away, then the big ones. Each row comes round again, so the sky is never empty.
    const span = (w, least) => Math.max(room + 90 + w, least);
    if (small) { k.billows([{ x: to(0.5), y: H * 0.36, w: 80, h: 24 }], C.cloud, { speed: 2.4, span: span(120, 260), born: clear, seed: 4 }); flock([{ ...NEAR[0], q: 4.2 }, { ...NEAR[1], q: 3.2 }]); return; }
    const one = span(80 * s, 330 * s);
    k.billows([{ x: to(0.1), y: H * 0.56, w: 46 * s, h: 11 * s }, { x: to(0.1) + one * 0.42, y: H * 0.5, w: 34 * s, h: 9 * s }, { x: to(0.1) + one * 0.72, y: H * 0.6, w: 56 * s, h: 13 * s }], C.small, { speed: 1.9, span: one, born: clear, seed: 9 });
    flock(FAR);
    const two = span(190 * s, 480 * s);
    k.billows([{ x: to(0.4), y: H * 0.84, w: 186 * s, h: 42 * s }, { x: to(0.4) + two * 0.52, y: H * 0.88, w: 120 * s, h: 34 * s }], C.cloud, { speed: 3, span: two, born: clear, seed: 12 });
    const three = span(200 * s, 520 * s);
    k.billows([{ x: to(0.84), y: H * 0.45, w: 160 * s, h: 48 * s }, { x: to(0.84) + three * 0.5, y: H * 0.36, w: 90 * s, h: 28 * s }], C.cloud, { speed: 4, span: three, born: clear, seed: 27 });
    flock(NEAR);
  },
};
