// Lake: a snow-capped mountain over still water, after Rahul's picture, in colours that stand apart from Lavender's page. By day the water
// glitters and small bushes stir on the bank; by night the same place under shooting stars. The greeting is at the left, on open sky.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#2a62b0', '#5480cc', '#8f9ade', '#c9aee0', '#fbd3d8'], cloud: ['#c3b3e4', '#e6d4f0', '#fffafc'],
    lit: ['#5a56a8', '#6d69b8', '#8a86cc', '#b3a8dc'], dark: ['#35307c', '#443f90', '#5650a2', '#6c66b2'], snow: ['#b3b4e6', '#d9d6f5', '#ffffff', '#ffe6ee'],
    far: ['#9b92d0', '#7a76be'], hill: ['#0d3d40', '#14524c', '#1f6a58', '#3a8763'], shore: ['#0b3338', '#124542', '#1f5d4e'],
    water: ['#93cfe0', '#48a3c8', '#2a7bb4', '#1f5c9a'], shine: '#f2ffee', glow: '#d6dcf8', lamp: '#ffffff', star: '#ffffff',
    bush: ['#0d3a33', '#15533f', '#25724a', '#479656', '#86bd66'], front: ['#08282b', '#0e3a36', '#174f40', '#27694a'],
  },
  night: {
    sky: ['#071a3a', '#142657', '#33327f', '#6a4fa8', '#c582bf'], cloud: ['#4a3f8c', '#6a58a8', '#9a7cc4'],
    lit: ['#2a2560', '#352e72', '#463c88', '#6250a0'], dark: ['#16133e', '#1d194c', '#28225e', '#352d70'], snow: ['#7f7fc4', '#b5b0e4', '#f6c4dc', '#ffe6f0'],
    far: ['#4f4090', '#3c3278'], hill: ['#070a20', '#0a1029', '#0f1935', '#152442'], shore: ['#060a1e', '#0a1128', '#101a36'],
    water: ['#3f7fa8', '#1f5a88', '#123c68', '#0b254a'], shine: '#e0f2ff', glow: '#8fb4e0', lamp: '#f2f6ff', star: '#f4f0ff',
    bush: ['#050a1c', '#081428', '#0c2236', '#123446', '#1f5058'], front: ['#04081a', '#071022', '#0b1a2e', '#10283c'],
  },
  draw(k) {
    const { W, H, C, light, noise, tone } = k, small = W < 420, clear = small ? W * 0.42 : Math.min(300, W * 0.54), room = W - clear, to = (f) => clear + f * room, s = Math.min(H / 165, 1.35);
    const hz = Math.round(H * 0.725), r = k.dice(31);

    k.sky(C.sky, [0.18, 0.36, 0.52, 0.66]);
    if (!light) k.glints(Array.from({ length: Math.round(W / 6) }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * hz * 0.8), p: r() * 6.28, v: 0.3 + r() * 1.1 })).filter((d) => d.x > clear || d.y < H * 0.28), C.star);
    // Shooting stars: [seconds between two, first one, x, y, how far, how steep, how long its tail is]. Some cross above the greeting.
    if (!light) {
      const all = [[6, 3.4, -0.06, 0.16, 0.42, 0.32, 88], [8, 6, 0.6, 0.2, 0.44, 0.24, 64], [9, 0.8, 0.04, 0.4, 0.26, 0.26, 40], [11, 8, -0.8, 0.05, 0.42, 0.1, 60], [13, 4.6, 0.66, 0.38, 0.32, 0.22, 36], [19, 14, -0.3, 0.03, 0.6, 0.2, 110]];
      k.live((t, dot, mix) => {
        for (const [every, from, x, y, far, steep, tail] of all) {
          const e = (t + every - from) % every, f = e / 1.9; if (f > 1.6) continue;
          const head = Math.min(1, f), way = far * W * 0.8, x0 = to(x), y0 = y * H, len = tail * s, fade = Math.min(1, f * 5) * Math.max(0, 1 - Math.max(0, f - 0.8) / 0.8);
          for (let i = 0; i < len; i++) { const a = head * way - i; if (a < 0) break; const u = a / way, v = (1 - i / len) ** 1.15 * fade, X = x0 + a, Y = y0 + way * steep * (u * 0.55 + u * u * 0.45); mix(X, Y, C.star, v); if (i < len * 0.5 && tail > 50) mix(X, Y + 1, C.star, v * 0.6); }
          if (f < 1) dot(x0 + head * way, y0 + way * steep * (head * 0.55 + head * head * 0.45), C.lamp);
        }
      });
    }
    // Very few clouds, thin ones.
    const span = Math.max(room + 260, 470) * s;
    k.billows(light ? [{ x: to(0.12), y: H * 0.36, w: 84 * s, h: 15 * s }, { x: to(0.9), y: H * 0.47, w: 62 * s, h: 11 * s }] : [{ x: to(0.8), y: H * 0.46, w: 70 * s, h: 9 * s }], C.cloud, { speed: 1.6, span, born: clear, seed: 9 });

    // The mountain: long hollow slopes, with ridges that run down from the top and the light from the left.
    const px = small ? to(0.62) : to(0.44), tall = hz - H * 0.215, wide = 88 * s, rim = 9 * s;
    const slope = (x) => { const d = Math.abs(x - px), a = Math.max(0, d - rim) / wide * (x < px ? 0.9 : 1); return tall * (0.93 * Math.exp(-a * 1.05) + 0.07 * Math.max(0, 1 - a / 4)) + (d < rim ? (noise(x / 3.2, 4) - 0.6) * 3 * s : (noise(x / 5, 8) - 0.5) * 1.8 * s); };
    const back = (x) => H * (0.05 + 0.055 * noise(x / 46 + 3, 2) + 0.02 * noise(x / 13, 6)) * (x > px ? 1 : 0.8);
    for (let x = 0; x < W; x++) { const h = back(x); for (let y = Math.round(hz - h); y < hz; y++) k.dot(x, y, tone(C.far, (y - hz + h) / h)); }
    for (let x = 0; x < W; x++) {
      const h = slope(x), y0 = Math.round(hz - h);
      for (let y = Math.max(0, y0); y < hz; y++) {
        const down = y - (hz - tall), fan = (x - px) / (down + 16 * s), ridge = noise(fan * 7 + 20, down / (30 * s)) * 0.65 + noise(fan * 17 + 40, down / (14 * s)) * 0.35;
        const turn = fan + (ridge - 0.5) * 1.15 + 0.12 + (noise(down / (13 * s), 33) - 0.5) * 0.4 * Math.min(1, down / tall * 1.6), cap = down < tall * (0.25 + 0.3 * (noise(fan * 9 + 7, 3) - 0.35) + 0.14 * (noise(fan * 24, 9) - 0.5)) ;
        const mist = Math.max(0, (y - hz + tall * 0.2) / (tall * 0.2)) * 0.35;
        if (cap) k.dot(x, y, tone(C.snow, turn > 0.16 ? 0.02 + ridge * 0.5 : 0.62 + (0.5 - turn) * 0.25));
        else k.dot(x, y, turn > 0.1 ? tone(C.dark, 0.05 + ridge * 0.75 + mist) : tone(C.lit, 0.1 + ridge * 0.65 + mist));
        if (mist) k.veil(x, y, C.far[0], mist * 0.8);
      }
    }
    const land = (x, h, w, side) => { const f = side < 0 ? (w - x) / w : (x - W + w) / w; return f <= 0 ? 0 : h * H * (f ** 1.25) * (0.8 + 0.35 * noise(x / 24, 21)) + noise(x / 3, 17) * 3 * s; }, HEADS = [[0.17, W * 0.24, -1], [0.17, W * 0.15, 1]];
    // The far bank: low woods that come and go, a dark headland at the left and one at the right, nearer to us.
    const woods = (x) => H * (0.022 + 0.03 * noise(x / 26, 14)) + noise(x / 2.6, 5) * 2.6 * s, foot = (x) => hz + 3 * s + (Math.sin(x / W * 7.5 + 1) * 1.9 + (noise(x / 21, 40) - 0.5) * 3) * s; // the bank winds a little
    const edge = Int16Array.from({ length: W + 1 }, (_, x) => Math.round(foot(x) + HEADS.reduce((n, a) => n + land(x, ...a), 0) * 0.3)); // where the water starts
    for (let x = 0; x < W; x++) { const y0 = Math.round(foot(x) - 3 * s - woods(x)); for (let y = y0; y <= edge[x]; y++) k.dot(x, y, tone(C.shore, 1 - (y - y0) / 7 + (noise(x / 3, y / 2) - 0.5) * 0.5)); }
    for (const [h, w, side] of HEADS) for (let x = 0; x < W; x++) { const g = land(x, h, w, side); if (g) for (let y = Math.round(hz + 2 - g); y <= edge[x]; y++) k.dot(x, y, tone(C.hill, 0.75 - (y - hz + g) / (H * 0.12) + (noise(x / 5, y / 3.4) - 0.5) * 0.8)); }
    // Lamps along the bank, in small groups. The water picks them up by itself.
    if (!light) for (const f of [-0.62, -0.58, 0.02, 0.05, 0.16, 0.18, 0.2, 0.225, 0.5, 0.53, 0.69, 0.705, 0.76, 0.93]) { const x = Math.round(to(f)), y = Math.round(foot(x) - 2 - r() * 2); k.glints([{ x, y, p: r() * 6, v: 0.3, dim: -0.97 }, { x, y: y - 1, p: r() * 6, v: 0.4, dim: 0.2 }], C.lamp); }

    // The water: what stands above it, upside down and broken up by ripples that get bigger towards us.
    k.live((t, dot, mix, buf) => {
      const shades = C.water, deep = H - hz;
      for (let y = hz; y < H; y++) {
        const d = y - hz, near = d / deep, z = 60 / (d + 3), tint = tone(shades, near), hold = 0.2 + near * 0.36;
        for (let x = 0; x < W; x += 2) {
          if (y <= edge[x]) continue;
          const a = (x - W * 0.6) / (d + 7), w = Math.sin(a * 5.2 + z * 4.1 + t * 1.5) + 0.8 * Math.sin(a * -8.3 + z * 7.3 + t * 2.1) + 0.6 * Math.sin(a * 2.1 - z * 11 + t * 1.1);
          const sy = Math.max(0, Math.min(hz - 1, Math.round(hz - d * 2.3 + w * (0.8 + near * 5)))), sx = Math.max(0, Math.min(W - 2, x + Math.round(w * (0.4 + near * 2.2))));
          const row = sy * W + sx, shine = w > 1.86 ? 0.75 : w > 1.35 ? 0.3 : 0;
          for (let i = 0; i < 2 && x + i < W; i++) { dot(x + i, y, buf[row + i]); mix(x + i, y, tint, hold); if (shine) mix(x + i, y, shine > 0.5 ? C.shine : C.glow, shine * (light ? 1 : 0.55) * (0.35 + near * 0.65)); }
        }
      }
    });

    // Our own bank: small bushes at the lower right and a few at the left, and a twig that hangs in from the right.
    const dome = (v) => Math.sqrt(1 - (1 - v) ** 2), bush = (x, w, h, seed, tones = C.bush, down = 1.04) => k.leaves({ x, y: H * down, w: w * s, h: h * s, shape: dome, tones, leaf: 2.7 * s, bend: 3.2 * s, seed, sun: 0.52, dark: 0.55 });
    bush(to(0.995), 74, 40, 71); bush(to(0.86), 50, 24, 72); bush(to(0.76), 34, 14, 73); if (!small) { bush(to(0.3), 40, 13, 74); bush(to(0.22), 26, 9, 75); }
    bush(to(0.93), 48, 15, 76, C.front, 1.05); bush(W * 0.0, 70, 25, 77, C.front, 1.05); bush(W * 0.07, 44, 12, 78, C.front, 1.05);
  },
};
