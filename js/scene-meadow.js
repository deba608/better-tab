// Meadow: firs on a sunny hill, dark bushes in front, big clouds. By night the same place under a moon.
// The greeting is at the left (up to 550px of the page), so everything tall stands to the right of it.
export default {
  px: 2, // how big one drawn pixel is on the page
  day: {
    sky: ['#7fabbd', '#89b3c2', '#96bac3', '#a5c3c4'], cloud: ['#bccac6', '#cdd8c8', '#dfe7cd', '#eef2d5'],
    hill: '#93ad4f', hill2: '#869d49', hillLit: '#a3ba5b', field: '#46705a', field2: '#3f6652', near: '#42664a', near2: '#3a5b40', near3: '#4c7350',
    fir: ['#5f7039', '#71853f', '#829849', '#93ab53'], firRim: '#5f8788',
    egg: ['#1f3527', '#2d4f3d', '#3b6347', '#527850'], bush: ['#1f3428', '#294737', '#335844', '#41694c'], front: ['#15241d', '#1b2d24', '#23392e', '#2c463a'],
    blade: ['#93ad4f', '#a3ba5b'], bladeNear: ['#4c7350', '#55805a'], star: '#ffffff', moon: '#ffffff',
  },
  night: {
    sky: ['#14233a', '#1a2e45', '#22394e', '#2d4856'], cloud: ['#30475c', '#3b5468', '#4b6677', '#647f8a'],
    hill: '#355040', hill2: '#2e4739', hillLit: '#416049', field: '#203731', field2: '#1c312c', near: '#1f3429', near2: '#1a2d24', near3: '#253d30',
    fir: ['#22362d', '#2a4236', '#345040', '#40604a'], firRim: '#2c4850',
    egg: ['#101c18', '#172820', '#1f352a', '#2b4738'], bush: ['#101c18', '#16261f', '#1c3027', '#243c30'], front: ['#0b1412', '#0f1b17', '#14231d', '#192b24'],
    blade: ['#355040', '#416049'], bladeNear: ['#253d30', '#2c4838'], star: '#c9dcd8', moon: '#eef0d8', spot: '#d9dcc0', halo: '#22394e', fly: '#e8e58a',
  },
  draw(k) {
    const { W, H, C, light, noise } = k, small = W < 420, clear = small ? W * 0.6 : Math.min(282, W * 0.56), room = W - clear;
    const s = Math.min(H / 130, 1.5, Math.max(0.75, room / 240)), at = (f) => f * W, to = (f) => clear + f * room; // `at`: across all of it, `to`: across the part beside the greeting
    const fir = (v) => (v < 0.9 ? 0.05 + 0.95 * (v / 0.9) ** 0.82 : 1 - (v - 0.9) * 2.4) * (0.93 + 0.12 * Math.sin(v * 24));
    const egg = (v) => (v < 0.62 ? 0.08 + 0.92 * Math.sin(v / 0.62 * 1.5708) ** 0.85 : 1 - ((v - 0.62) / 0.38) ** 2 * 0.5);
    const dome = (v) => Math.sqrt(1 - (1 - v) ** 2);

    k.sky(C.sky, [0.3, 0.5, 0.64]);
    if (!light) {
      const r = k.dice(5), stars = Array.from({ length: Math.round(W / 9) }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * H * 0.55), p: r() * 6.28, v: 0.3 + r() * 0.9 })).filter((d) => d.x > clear || d.y < H * 0.28); // not among the words
      k.glints(stars, C.star);
      const mx = small ? at(0.5) : to(0.03), my = H * 0.19;
      k.disc(mx, my, 13 * s, C.halo); k.disc(mx, my, 8 * s, C.moon);
      for (const [x, y, r2] of [[-3, -2, 1.8], [2.5, 2.5, 2.2], [3, -4, 1.1]]) k.disc(mx + x * s, my + y * s, r2 * s, C.spot);
    }
    // Clouds: a tall one that leans over the hill, and low ones along the horizon. Each is a few round lobes
    // [x, y, r], the back ones first, with small puffs around their edge that are lit from the upper right.
    const cloud = (x, y, lobes, seed, best = 3) => {
      const r = k.dice(seed), out = [];
      for (const [lx, ly, lr] of lobes) {
        const cx = x + lx * s, cy = y + ly * s, R = lr * s;
        out.push([cx, cy, R, best - 1.4]);
        for (let a = 2.6; a > -4.2; a -= 0.42 + r() * 0.2) { // from the lower left, over the top, to the lower right
          const facing = Math.cos(a + 0.9), size = R * (0.3 + r() * 0.16);
          out.push([cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82, size, best - 1.5 + facing * 1.6]);
        }
        out.push([cx + R * 0.24, cy - R * 0.3, R * 0.6, best], [cx + R * 0.5, cy - R * 0.02, R * 0.34, best], [cx - R * 0.16, cy - R * 0.42, R * 0.36, best - 1], [cx - R * 0.34, cy + R * 0.28, R * 0.42, best - 2]);
      }
      return out;
    };
    const low = H * 0.7;
    k.clouds([cloud(to(0.84), low, [[-46, 0, 7], [-30, -3, 9], [30, -2, 9], [-14, -8, 12], [14, -6, 11], [2, 0, 9]], 12, 2)], C.cloud, 0.25);
    if (!small) k.clouds([
      cloud(to(0.27), low, [[24, -66, 11], [2, -54, 12], [36, -52, 13], [18, -46, 14], [-22, -40, 10], [44, -32, 13], [-4, -32, 14], [22, -26, 15], [-30, -16, 12], [58, -12, 11], [-52, -2, 9], [36, -8, 14], [-10, -10, 14], [80, 0, 8], [12, -2, 12], [-30, 2, 10], [62, 2, 9]], 21),
      cloud(at(1.06), low, [[6, -28, 11], [-10, -16, 12], [20, -14, 12], [-28, -2, 10], [4, -4, 13], [34, 0, 9]], 33)], C.cloud, 0.45);

    // The sunny hill, with firs on it.
    const top = (x) => H * (0.70 + 0.035 * Math.sin(x / W * 5.2 + 0.6)) + (noise(x / 5, 1) - 0.5) * 1.6;
    k.ground(top, (x, d) => (d < 2 ? C.hillLit : d > 9 * s + noise(x / 22, 4) * 9 * s ? C.hill2 : C.hill));
    k.grass(top, C.blade, { every: 3, high: 2 });
    const firs = small ? [[0.3, 34, 19, 2], [0.62, 52, 30, 14], [0.95, 40, 23, 26]] : [[0.02, 28, 16, 2], [0.095, 48, 27, 5], [0.525, 38, 22, 11], [0.625, 72, 41, 14], [0.715, 34, 19, 17], [0.825, 50, 28, 20], [0.89, 30, 17, 23], [0.985, 58, 33, 26]];
    for (const [f, h, w, seed] of firs) k.leaves({ x: to(f), y: top(to(f)) + 3 * s, w: w * s, h: h * s, shape: fir, tones: C.fir, rim: C.firRim, leaf: 3.1 * s, bend: h * 0.075 * s, seed, sun: 0.62, dark: 0.35 });

    // The field in shade.
    const mid = (x) => H * (0.83 + 0.022 * Math.sin(x / W * 7 + 2)) + (noise(x / 4, 7) - 0.5) * 1.4;
    k.ground(mid, (x, d, y) => (noise(x / 30, y / 3.2) > 0.56 ? C.field2 : C.field));
    const near = (x) => H * (0.915 - 0.02 * Math.sin(x / W * 6)) + (noise(x / 4, 12) - 0.5) * 1.6;
    k.ground(near, (x, d, y) => { const n = noise(x / 26, y / 2.6 + 9); return n > 0.64 ? C.near2 : n < 0.3 ? C.near3 : C.near; });
    k.grass(near, C.bladeNear, { every: 3, high: 3, seed: 8 });

    const bush = (f, w, h, seed, tones = C.bush, down = 0.94) => k.leaves({ x: at(f), y: H * down, w: w * s, h: h * s, shape: dome, tones, leaf: 3.4 * s, bend: 1.6 * s, seed, sun: 0.52, dark: 0.6 });
    const tree = (f, w, h, seed, down) => k.leaves({ x: to(f), y: H * down, w: w * s, h: h * s, shape: egg, tones: C.egg, leaf: 3.6 * s, bend: h * 0.065 * s, seed, sun: 0.56, dark: 0.75 });
    const b = (f) => to(f) / W; if (!small) { bush(b(0.16), 58, 28, 41); bush(b(0.27), 46, 21, 42); bush(b(0.06), 40, 18, 43); } bush(0.985, 52, 26, 44);
    tree(0.78, 34, 60, 52, 0.96); if (!small) { tree(0.54, 28, 48, 51, 0.95); tree(0.86, 22, 34, 53, 0.97); tree(0.35, 18, 30, 54, 0.95); }
    if (!light) { const r = k.dice(17); k.glints(Array.from({ length: Math.round(W / 40) }, () => ({ x: Math.floor(r() * W), y: Math.floor(H * (0.78 + r() * 0.18)), p: r() * 6.28, v: 0.5 + r() * 0.7, dim: 0.35 })), C.fly); } // fireflies
    // Closest to you, almost black.
    bush(0.01, 90, 40, 61, C.front, 1.08); bush(0.085, 80, 29, 62, C.front, 1.08); bush(0.16, 60, 19, 63, C.front, 1.08);
    bush(0.995, 60, 24, 64, C.front, 1.08); bush(0.94, 44, 14, 65, C.front, 1.08);
  },
};
