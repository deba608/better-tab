// Sky: white clouds sailing through a wide blue sky, haze low down. By night the same clouds in moonlight.
// The greeting is at the left (up to 550px of the page): clouds only take shape to the right of it.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: { sky: ['#2b76bd', '#3d8bd0', '#589fdf', '#7fbbec'], cloud: ['#d3dff2', '#e6eef8', '#fafbfa'], small: ['#cfe0f5', '#dfeaf8', '#f1f6fb'], haze: ['#93d0fd', '#a6d6fc', '#b9defc'], bird: '#4f86b8', star: '#ffffff', moon: '#ffffff', spot: '#ffffff', halo: '#ffffff' },
  night: { sky: ['#0f1a38', '#16264b', '#1f3560', '#2b4775'], cloud: ['#34507c', '#48689a', '#6f8fbc'], small: ['#2f4a75', '#3e5c8b', '#5878a6'], haze: ['#2f4c7b', '#365583', '#3f608f'], bird: '#0f1a38', star: '#d6e2f7', moon: '#f3efd2', spot: '#dcd8b6', halo: '#22396a' },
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

    // Haze along the foot, everywhere: thin and close to the sky's own colour.
    const far = Math.max(W * 1.4, 420);
    k.billows([0.04, 0.2, 0.37, 0.52, 0.7, 0.86].map((f, i) => ({ x: f * far, y: H * (i % 2 ? 0.99 : 0.93), w: (i % 2 ? 150 : 110) * s, h: (i % 2 ? 13 : 9) * s })), C.haze, { speed: 1.2, span: far, seed: 5, lit: 0.5 });

    // Small ones far away, then the big ones. Each row comes round again, so the sky is never empty.
    const span = (w, least) => Math.max(room + 90 + w, least);
    if (small) { k.billows([{ x: to(0.5), y: H * 0.36, w: 80, h: 24 }], C.cloud, { speed: 2.4, span: span(120, 260), born: clear, seed: 4 }); return; }
    const one = span(80 * s, 330 * s);
    k.billows([{ x: to(0.1), y: H * 0.56, w: 46 * s, h: 11 * s }, { x: to(0.1) + one * 0.42, y: H * 0.5, w: 34 * s, h: 9 * s }, { x: to(0.1) + one * 0.72, y: H * 0.6, w: 56 * s, h: 13 * s }], C.small, { speed: 1.9, span: one, born: clear, seed: 9 });
    if (light) k.birds(C.bird, { from: clear, y: H * 0.42 });
    const two = span(190 * s, 480 * s);
    k.billows([{ x: to(0.4), y: H * 0.84, w: 186 * s, h: 42 * s }, { x: to(0.4) + two * 0.52, y: H * 0.88, w: 120 * s, h: 34 * s }], C.cloud, { speed: 3, span: two, born: clear, seed: 12 });
    const three = span(200 * s, 520 * s);
    k.billows([{ x: to(0.84), y: H * 0.45, w: 160 * s, h: 48 * s }, { x: to(0.84) + three * 0.5, y: H * 0.36, w: 90 * s, h: 28 * s }], C.cloud, { speed: 4, span: three, born: clear, seed: 27 });
  },
};
