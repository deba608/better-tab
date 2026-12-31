// City: roofs and towers at dusk with lights in the windows, after Rahul's picture, in the colours of Aurora. A train passes over the
// viaduct, and lights, screens and the small lamps on the roofs come and go. The greeting is at the left, in front of the open sky.
export default {
  px: 2, // the same as every other picture, so they all look alike
  day: {
    sky: ['#1d5c70', '#25707d', '#358a8c', '#54a899', '#7cc8a9'], haze: ['#5aa89c', '#478f8f', '#69b6a3'], hazy: '#2f7680', ink: ['#0e3a48', '#134754', '#1a5561', '#246570'], plum: ['#31416e', '#3f5181', '#50659a'], blue: ['#2b5c86', '#36709a', '#4a88ae', '#75adc4'],
    glass: ['#14505a', '#1b616a', '#28777c', '#4a9c96'], roof: ['#2c3c63', '#384a74', '#4a5f8c'], black: ['#0b2f3c', '#103946', '#174652'], lit: ['#a9dd9a', '#d3f3b0', '#f4ffdc', '#7fc3a0'], screen: ['#8f8cf0', '#b9b8ff'], green: '#3f9a82', panel: ['#a8e6cb', '#d2f6e0'], beacon: '#ffb59a', star: '#ffffff',
  },
  night: {
    sky: ['#10152f', '#13243f', '#164150', '#1b6160', '#25856d'], haze: ['#1c5558', '#17434c', '#22665f'], hazy: '#12353f', ink: ['#070d18', '#0b1522', '#10202e', '#1a3140'], plum: ['#17183a', '#20224a', '#2c2f5e'], blue: ['#15233f', '#1c2f52', '#284067', '#41608a'],
    glass: ['#08202b', '#0d2b36', '#143a45', '#2b5f66'], roof: ['#14152f', '#1c1e3f', '#2a2d55'], black: ['#04080f', '#080f18', '#101b26'], lit: ['#86b96c', '#bfe88f', '#eaffc4', '#4f8a6a'], screen: ['#7f78f0', '#aeabff'], green: '#1f6e5c', panel: ['#7fc9ab', '#b4ecd0'], beacon: '#ff9d86', star: '#cfeee4',
  },
  draw(k) {
    const { W, H, C, light, noise, tone } = k, R = Math.round, q = H / 235, X = (x) => W - (540 - x) * q, Y = (y) => (y - 35) * q, left = X(0);
    // Places are counted on a sheet of 540 by 270; it stands at the right, and only low roofs go on from it under the greeting.
    const poly = (pts, c) => {
      const p = pts.map(([x, y]) => [X(x), Y(y)]), y0 = Math.max(0, R(Math.min(...p.map((a) => a[1])))), y1 = Math.min(H, R(Math.max(...p.map((a) => a[1]))));
      for (let y = y0; y < y1; y++) { const cut = []; p.forEach(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length], m = y + 0.5; if ((ay <= m) !== (by <= m)) cut.push(ax + (m - ay) / (by - ay) * (bx - ax)); }); cut.sort((a, b) => a - b); for (let i = 0; i + 1 < cut.length; i += 2) for (let x = Math.max(0, R(cut[i])); x < Math.min(W, R(cut[i + 1])); x++) k.dot(x, y, typeof c === 'function' ? c((x - W) / q + 540, y / q + 35) : c); }
    };
    const rect = (x0, y0, x1, y1, c) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c), line = (x0, y0, x1, y1, c, w = 1) => { const n = Math.hypot(x1 - x0, y1 - y0) * q * 1.5; for (let i = 0; i <= n; i++) for (let j = 0; j < w; j++) k.dot(X(x0 + (x1 - x0) * i / n) + j, Y(y0 + (y1 - y0) * i / n), c); };
    const lift = (list, y0, y1, a = 0.75, b = 0.3) => (x, y) => tone(list, a + (b - a) * (y - y0) / (y1 - y0)); // a wall that gets darker towards the street
    const blink = []; const lamp = (x, y) => blink.push([X(x), Y(y)]);

    k.sky(C.sky, [0.2, 0.4, 0.58, 0.74]);
    if (!light) { const r = k.dice(6); k.glints(Array.from({ length: R(W / 11) }, () => ({ x: R(r() * (W - 1)), y: R(r() * H * 0.4), p: r() * 6.28, v: 0.3 + r() })).filter((d) => d.x > left || d.y < H * 0.24), C.star); }

    // Far away, in the haze.
    const r = k.dice(12), haze = (x0, y0, x1, y1, n = 0) => rect(x0, y0, x1, y1, (x, y) => tone([C.haze[n], C.haze[2]], (y - y0) / 40));
    for (let x = -4 - R(left / q); x < 12;) { const w = 9 + r() * 20; { const y0 = 194 + r() * 8; rect(x, y0, x + w, 240, (a, b) => tone([C.sky[4], C.sky[3], C.haze[2]], 0.45 + (b - y0) / 80)); }; x += w; }
    for (const [a, b, c, n] of [[0, 191, 5, 1], [9, 188, 33, 0], [12, 186, 21, 0], [37, 194, 50, 1], [104, 191, 108, 1], [110, 192, 124, 1], [113, 190, 121, 1], [107, 206, 112, 1], [144, 201, 166, 0], [175, 202, 184, 0], [188, 202, 204, 0], [262, 187, 274, 1], [296, 182, 306, 0], [434, 194, 446, 1], [438, 188, 452, 0], [519, 196, 538, 0], [121, 200, 146, 2], [160, 204, 300, 2]]) haze(a, b, c, 240, n);
    for (let y = 196; y < 203; y += 3) rect(111, y, 119, y + 1, C.lit[0]); for (let x = 0; x < 3; x++) rect(435 + x * 3, 196, 437 + x * 3, 199, C.lit[0]);
    rect(149, 195, 157, 200, (x, y) => C.panel[y < 197.5 ? 1 : 0]); rect(150, 200, 151, 203, C.hazy); rect(155, 200, 156, 203, C.hazy);
    line(179.5, 192, 179.5, 203, C.hazy); line(179.5, 196, 177, 203, C.hazy); line(179.5, 196, 182, 203, C.hazy); lamp(179.5, 191);
    rect(213, 188, 222, 192, C.ink[2]); rect(210, 192, 227, 206, lift(C.ink, 190, 206, 1, 0.6)); rect(227, 193, 231, 206, C.ink[1]); for (const y of [194, 199]) for (const x of [211, 220]) rect(x, y, x + 6, y + 3, C.ink[0]);
    rect(231, 200, 241, 206, C.ink[1]); rect(254, 194, 263, 198, C.ink[1]); rect(249, 197, 273, 206, C.ink[2]);
    const windows = (x0, y0, cols, rows, dx, dy, w, h, lit, dark) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const at = lit.find(([a, b]) => a === i && b === j); rect(x0 + i * dx, y0 + j * dy, x0 + i * dx + w, y0 + j * dy + h, at ? (x, y) => C.lit[y > y0 + j * dy + h * 0.55 ? (at[2] ?? 1) : (at[2] ?? 1) - 1] : dark); } };
    rect(276, 156, 287, 160, C.ink[1]); rect(288, 157, 293, 160, C.ink[1]); poly([[272, 171], [274, 160], [278, 158], [278, 206], [272, 206]], C.ink[1]); rect(278, 159, 297, 206, lift(C.blue, 159, 206, 0.6, 0.25)); windows(279, 163, 5, 5, 3.6, 8, 3, 4, [[1, 1], [2, 1], [0, 3], [1, 3]], C.blue[0]); lamp(278, 158); lamp(296, 158); lamp(272, 171);

    // The viaduct, and the train on it every half minute.
    const deck = (x0, x1) => { rect(x0, 213, x1, 215, C.blue[2]); rect(x0, 215, x1, 225, lift(C.ink, 215, 225, 0.95, 0.35)); rect(x0, 224, x1, 226, C.ink[0]); }; deck(110, 540);
    for (let x = 208; x < 236; x += 14) rect(x, 226, x + 4, 270, C.ink[0]); rect(199, 226, 272, 270, C.ink[1]); rect(212, 226, 226, 245, C.ink[2]); rect(211, 235, 223, 243, (x, y) => C.panel[R(y) % 3 ? 0 : 1]);
    k.live((t, dot) => {
      const at = ((t + 24) % 30) * 62 - 330; if (at > 460) return;
      for (let i = R(X(Math.max(100, at + 100))); i < Math.min(W, X(at + 420)); i++) { const a = (i - W) / q + 540 - at - 100, e = a % 52, p = (e - 2) % 9.6; for (let y = R(Y(204)); y < Y(213); y++) { const b = y / q + 35 - 204; dot(i, y, e < 1.4 ? C.ink[0] : b > 2.6 && b < 7.4 && p > 1.6 && e < 50 ? C.lit[b < 3.8 ? 2 : b > 5 && p < 6 ? 0 : 1] : b < 1.2 ? C.ink[3] : C.ink[1]); } }
    });

    // At the left: a tall house, a shorter one beside it, and the low roofs around them.
    rect(51, 129, 66, 134, C.ink[1]); poly([[66, 129], [73, 134], [66, 134]], C.ink[3]); rect(47, 133, 73, 206, lift(C.ink, 133, 206, 0.75, 0.35)); rect(73, 134, 78, 206, lift(C.plum, 134, 206, 0.6, 0)); line(74.5, 134, 74.5, 206, C.ink[3]);
    for (let y = 138; y < 200; y += 10) rect(48, y, 71, y + 5, C.plum[0]); windows(50, 139.5, 4, 7, 5, 10, 4, 3.4, [[2, 0, 1], [1, 1, 1], [2, 2, 1], [3, 2, 1], [1, 4, 1]], C.black[0]);
    rect(81, 170, 95, 176, C.ink[1]); rect(82, 168, 88, 170, C.ink[3]); rect(75, 175, 98, 206, lift(C.ink, 175, 206, 0.65, 0.3)); rect(98, 176, 105, 214, lift(C.plum, 176, 214, 0.6, 0.1)); windows(78, 179, 2, 3, 12, 8, 6, 3.4, [[0, 1, 1], [1, 1, 1], [1, 2, 1]], C.plum[0]);
    // Low roofs that go on to the left, under the greeting.
    for (let x = -10 - R(left / q); x < 4;) { const w = 34 + r() * 34, y = 226 + r() * 12; rect(x, y, x + w, 270, (a, b) => (b < y + 1.4 ? C.haze[1] : tone([C.hazy, C.ink[2]], (b - y) / 40 + (a > x + w * 0.76 ? 0.3 : 0)))); x += w; }
    rect(6, 201, 24, 238, lift(C.ink, 201, 238, 0.8, 0.3)); rect(24, 201, 40, 238, lift(C.plum, 201, 238, 0.35, 0)); for (let x = 7; x < 31; x += 2.8) line(x, 198, x, 201, C.ink[2]); line(7, 198, 31, 198, C.ink[2]);
    rect(40, 202, 55, 230, lift(C.ink, 202, 230, 0.6, 0.2)); windows(43, 206, 2, 3, 4, 7, 2.4, 4, [[0, 0, 2], [1, 0, 1], [0, 2, 2]], C.black[0]); rect(55, 203, 96, 222, (x) => tone(C.plum, x % 6 < 1 ? 0 : 0.25)); rect(41, 194, 69, 203, C.ink[1]);
    rect(119, 202, 133, 210, C.ink[1]); rect(111, 207, 133, 246, lift(C.ink, 207, 246, 0.6, 0.1)); rect(133, 208, 140, 250, lift(C.plum, 208, 250, 0.5, 0)); windows(117, 212, 4, 3, 4, 7, 2.8, 4.4, [[0, 0, 2], [1, 0, 2], [2, 1, 2]], C.black[0]);
    // the big roof with the shaft in it
    for (let x = 61; x < 125; x += 2.8) line(x, 215, x, 223, x > 98 && x < 106 ? C.panel[0] : C.plum[2]); line(61, 215, 125, 215, C.plum[2]); rect(46, 222, 125, 231, lift(C.blue, 222, 231, 0.3, 0.1));
    poly([[39, 229], [99, 229], [72, 257], [12, 257]], lift(C.blue, 229, 257, 0.42, 0.55)); poly([[43, 234], [88, 234], [69, 253], [29, 253]], lift(C.black, 234, 253, 0.2, 0.9)); poly([[43, 234], [43, 240], [30, 252], [26, 252]], C.blue[2]); line(39, 229, 12, 257, C.blue[2]);
    rect(12, 257, 72, 271, (x) => tone(C.blue, x % 15 < 1 ? 0 : 0.2)); poly([[99, 229], [131, 229], [131, 271], [71, 271], [71, 257]], (x, y) => tone(C.blue, (R(x) === 97 || R(x) === 125 || R(y) === 257 ? 0.35 : 0.52) - (y - 229) * 0.004)); line(98, 229, 131, 229, C.blue[3]); line(99, 229, 72, 257, C.blue[3]); rect(103, 233, 109, 239, C.plum[2]); rect(104, 234, 107, 238, C.black[1]); rect(103, 256, 105, 259, C.ink[0]); rect(121, 256, 123, 259, C.ink[0]);
    poly([[0, 245], [20, 237], [20, 251], [0, 259]], C.plum[0]); poly([[0, 259], [12, 254], [12, 271], [0, 271]], C.ink[1]);
    // the house with the stairs on its wall
    for (let x = 139; x < 164; x += 3) line(x, 215, x, 222, C.plum[1]); rect(149, 212, 173, 222, C.plum[0]); rect(173, 212, 180, 222, C.plum[1]); rect(131, 245, 138, 271, C.black[1]); rect(138, 221, 187, 271, (x, y) => tone(C.blue, y < 222.4 ? 0.5 : 0.16 - (y - 221) * 0.002)); rect(187, 221, 199, 271, lift(C.plum, 221, 271, 0.7, 0.2));
    for (const y of [227, 239, 251]) { rect(189, y, 191.4, y + 5, C.lit[y === 227 ? 0 : 3]); rect(192.6, y, 195, y + 5, y === 227 ? C.lit[1] : C.plum[0]); }
    for (let i = 0; i < 4; i++) { const y = 236 + i * 12; rect(148, y - 6, 154, y, C.plum[1]); rect(149.5, y - 5, 152.5, y - 2, C.black[0]); rect(173, y, 179, y + 6, C.plum[1]); rect(174.5, y + 1, 177.5, y + 4, C.black[0]); poly([[146, y], [158, y], [170, y + 6], [179, y + 6], [179, y + 10], [167, y + 10], [155, y + 4], [146, y + 4]], C.glass[2]); poly([[160, y + 13], [168, y + 8.6], [171, y + 9.4], [163, y + 14]], C.glass[1]); }

    // The glass tower: a narrow side and a wide front, in bands of windows.
    const lights = k.dice(5), cell = Array.from({ length: 40 }, () => lights()), on = [[2, 1, 0, 2, 1], [0, 2, 1, 0, 1], [1, 3, 3, 3, 3], [1, 2, 2, 1, 0], [3, 3, 3, 3, 3], [3, 1, 3, 3, 3], [1, 1, 3, 3, 3]];
    rect(329.6, 64, 330.8, 70, C.ink[2]); rect(326.6, 66, 327.6, 70, C.ink[2]); poly([[314, 74], [316, 67], [320, 67], [320, 76], [314, 76]], C.ink[1]); rect(320, 68, 336, 78, lift(C.blue, 66, 80, 0.35, 0.15)); rect(338, 75, 341, 79, C.ink[1]);
    poly([[303, 89], [310, 74], [310, 271], [303, 271]], (x, y) => { const v = (y - 74 - (310 - x) * 2.0 * Math.max(0, 1 - (y - 74) / 150)) % 20, e = (x - 303) % 2.4; return v > 12 ? C.lit[e < 1 ? 3 : 0] : v > 11 ? C.blue[2] : tone(C.ink, 0.6); });
    poly([[310, 74], [347, 78], [347, 271], [310, 271]], (x, y) => { const a = x - 311, b = y - 74 - a * 0.1, n = Math.floor(b / 20), v = b - n * 20, i = Math.min(4, Math.max(0, Math.floor(a / 7.2))), e = a - i * 7.2; if (a < 0.4 || b < 1.4) return C.blue[3]; if (v < 12) return tone(C.blue, (e < 0.9 ? 0.02 : v > 7 && v < 8 && n % 2 ? 0.06 : 0.22) - b * 0.0006); if (v < 13.2 || v > 18.8 || e < 1) return C.blue[2]; const c = on[n % 7][i]; return c === 3 ? C.blue[1] : c === 2 && v % 2.8 < 1.2 && e > 1.6 && e < 6 ? C.lit[2] : c === 0 && v < 16 ? C.blue[1] : C.lit[c === 1 && cell[n * 5 + i] < 0.5 ? 0 : 1]; });
    lamp(310, 73); lamp(346, 77); lamp(303, 88);
    // The house with the flat roof in front of the viaduct, and the roof before it.
    rect(263, 202, 303, 246, lift(C.ink, 202, 246, 0.85, 0.35)); rect(263, 202, 303, 204, C.ink[3]); windows(271, 210, 6, 3, 4.2, 14, 3.2, 6, [[0, 0, 1], [1, 0, 1], [4, 0, 1], [3, 1, 1]], C.black[0]);

    // The dark glass house, and the office block with its corner to us.
    poly([[301, 190], [323, 169], [345, 166], [345, 271], [301, 271]], (x, y) => { const g = (x - 301) % 7 < 0.9 || (y - 190 + (x - 301) * 0.12) % 13 < 0.9; return tone(C.glass, (x < 309 ? 0.12 : 0.34) - (g ? 0.16 : 0) - (y - 190) * 0.002); }); line(301, 190, 323, 169, C.glass[3]); rect(326, 194, 336, 206, C.green); rect(325, 224, 336, 237, C.green);
    poly([[347, 142], [352, 137], [359, 137], [359, 158], [347, 158]], C.glass[1]); poly([[359, 131], [368, 123], [368, 152], [359, 156]], C.black[1]); rect(368, 123, 390, 136, C.glass[1]); poly([[374, 128], [377, 126], [390, 126], [390, 135], [374, 135]], C.glass[0]); line(377, 126, 390, 126, C.blue[2]); line(362, 124, 367, 120, C.ink[3]); line(367, 120, 382, 120.6, C.ink[3]); line(382, 120.6, 382, 124, C.ink[3]); line(362, 124, 362, 128, C.ink[3]);
    rect(367, 134, 395, 152, (x) => (x > 369 && x < 388 && R(x * q) % 2 ? C.black[0] : tone(C.glass, 0.15))); line(367, 134, 395, 136, C.blue[1]); poly([[396, 147], [405, 144], [418, 145], [418, 154], [396, 154]], C.glass[2]); rect(405, 145, 418, 154, C.glass[1]);
    // its walls: `top` and `low` are the slanted lines of each row of windows
    const rows = [[184, 173, 199, 195], [219, 218, 234, 240], [255, 264, 270, 285]], room = (u, v, n, side) => { const j = Math.floor(u), e = u - j; if (e < 0.08) return C.blue[2]; if ((side ? [1, 0, 1] : [0, 1, 0, 1, 1])[0] === 9) return 0; if (!side && j === 1) return C.plum[0]; if (side && j === 1) return e > 0.35 ? C.plum[0] : C.ink[1]; if (v < 0.42 && (v * 9 + e * 2.2) % 2.6 < 0.9 && n === 0) return C.lit[2]; if (v < 0.1) return C.lit[2]; return e > 0.86 || e < 0.16 ? C.lit[3] : n && v > 0.35 && v < 0.62 && e > 0.5 ? C.plum[1] : v > 0.86 ? C.plum[1] : C.lit[v < 0.5 ? 1 : 0]; };
    poly([[335, 167], [367, 150], [367, 271], [335, 271]], (x, y) => { const f = (x - 335) / 32; for (let n = 0; n < 3; n++) { const [a, b, c, d] = rows[n], t = a + (b - a) * f, l = c + (d - c) * f; if (y > t && y < l) return room(f * 3, (y - t) / (l - t), n, true); if (Math.abs(y - t) < 0.8 || Math.abs(y - l) < 0.8) return C.blue[2]; } return tone(C.black, 0.62 - ((x - 335) % 5 < 0.8 ? 0.4 : 0) + (y < 152 + (367 - x) * 0.53 ? 0.4 : 0)); });
    poly([[367, 150], [398, 152], [398, 271], [367, 271]], (x, y) => { const f = (x - 367) / 31; for (const [n, t, l] of [[0, 173, 195], [1, 218, 240], [2, 264, 285]]) { if (y > t && y < l) return f > 0.36 && f < 0.68 ? C.plum[0] : room(f < 0.36 ? f * 2.7 : 2 + (f - 0.68) * 3, (y - t) / (l - t), n, false); if (Math.abs(y - t) < 0.8 || Math.abs(y - l) < 0.8) return C.blue[2]; } return x < 368.5 ? C.black[2] : tone(C.black, (R(y) === 206 || R(x) === 382 ? 0 : 0.32) + (y < 152.5 ? 0.5 : 0)); }); rect(385, 157, 390, 162, C.blue[1]); rect(384, 162, 388, 170, C.black[0]);
    poly([[398, 152], [426, 154], [426, 271], [398, 271]], (x, y) => tone(C.black, y < 154.5 ? 0.9 : R(y) === 175 || R(y) === 196 || R(x) === 413 ? 0 : 0.36)); rect(408, 151, 410.4, 250, C.blue[1]); rect(408, 248, 416, 250, C.blue[1]); rect(426, 159, 430, 161, C.ink[2]); rect(428.4, 160, 430.4, 217, C.ink[1]);
    // At the right: the house with the cut-off corner, and the glass one before it.
    poly([[455, 157], [475, 151], [475, 176], [455, 176]], C.ink[2]); rect(475, 151, 493, 176, lift(C.plum, 151, 176, 0.7, 0.4)); rect(457, 159, 463, 165, C.black[1]); rect(477, 167, 491, 171, C.black[2]); for (let x = 448; x < 468; x += 2.8) line(x, 170 - (x - 448) * 0.12, x, 178, C.plum[2]); line(448, 170, 467, 167.6, C.plum[2]);
    poly([[448, 178], [476, 174], [476, 218], [448, 218]], (x, y) => tone(C.ink, (y < 180 ? 0.9 : 0.6) - (x % 6 < 0.9 ? 0.25 : 0))); poly([[476, 173], [501, 174], [518, 191], [518, 218], [476, 218]], (x, y) => tone(C.plum, (y < 174.6 || (x > 501 && y < 175.6 + (x - 501)) ? 1 : 0.42) - (x % 7 < 0.9 ? 0.2 : 0))); rect(450, 193, 464, 205, C.black[1]); rect(483, 193, 514, 206, (x) => (x % 5 < 0.9 ? C.ink[2] : C.black[1])); rect(518, 204, 541, 222, C.ink[1]);
    poly([[415, 216], [452, 216.5], [484, 221], [484, 271], [415, 271]], (x, y) => { const a = (x - 415) % 18, l = 239 + (x - 415) * 0.13; return tone(C.glass, a < 1 || Math.abs(y - l) < 0.7 || Math.abs(y - l - 24) < 0.7 ? 0.05 : a > 16.6 && y > 224 && y < 236 ? 0.8 : 0.38 - (y - 216) * 0.002); }); rect(484, 219, 541, 271, (x, y) => ((x > 486 && x < 519) || x > 523) && y > 249 ? C.black[1] : tone(C.blue, (x - 484) % 19 < 1 || Math.abs(y - 247.5) < 1 ? 0.4 : 0.04)); poly([[415, 215], [452, 215], [541, 217], [541, 220], [484, 220.6], [452, 217], [415, 217]], C.blue[2]); line(415, 217, 415, 271, C.glass[3]);
    // In front: a roof with its hatch, and the dark box on it.
    poly([[184, 271], [211, 247], [229, 243], [328, 243], [390, 271]], C.roof[2]); poly([[192, 271], [214, 250], [230, 246], [325, 246], [377, 271]], (x, y) => tone(C.roof, 0.42 - ((x + (y - 246) * 1.6) % 34 < 1 ? 0.35 : 0) - (y - 246) * 0.006)); poly([[293, 250], [315, 250], [324, 256], [297, 256]], (x, y) => C.roof[R(y) % 2 ? 0 : 1]); poly([[206, 259], [220, 259], [214, 266], [200, 266]], C.black[1]);
    rect(224, 222, 284, 261, C.black[1]); line(225, 220.6, 283, 220.6, C.plum[1]); for (const x of [228, 242, 256, 270]) for (const y of [227, 242]) rect(x, y, x + 11, y + 12, C.black[0]); rect(273, 228, 279, 231, C.blue[1]); poly([[224, 261], [284, 261], [290, 271], [219, 271]], C.glass[0]);

    // What comes and goes: windows, screens, and the lamps on the roofs.
    const box = (dot, x0, y0, x1, y1, c) => { for (let y = R(Y(y0)); y < R(Y(y1)); y++) for (let x = Math.max(0, R(X(x0))); x < Math.min(W, R(X(x1))); x++) dot(x, y, c); };
    const change = [[50, 169.5, 4, 3.4, 0, 0.13], [60, 189.5, 4, 3.4, 2, 0.1], [90, 179, 6, 3.4, 4, 0.12], [286.2, 179, 3, 4, 1, 0.15], [320, 128, 5.6, 5, 3, 0.11], [334, 129.4, 5.6, 5, 5, 0.09], [275.2, 224, 3.2, 6, 2.6, 0.14]];
    k.live((t, dot, mix) => {
      for (const [x, y, w, h, p, v] of change) if (Math.sin(t * v + p) > 0.3) box(dot, x, y, x + w, y + h, C.lit[1]);
      for (const [x, y, p] of [[360, 189, 0], [369, 189, 1.4], [389, 188, 3], [371, 230, 4.2]]) { box(dot, x, y, x + 6.4, y + 4.8, C.screen[0]); if (Math.sin(t * 0.8 + p) > -0.2) box(dot, x + 2.6, y + 0.8, x + 5, y + 2.6, C.screen[1]); }
      if (Math.sin(t * 1.9) > -0.2) for (const [x, y] of blink) { dot(x, y, C.beacon); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) mix(x + a, y + b, C.beacon, light ? 0.2 : 0.35); }
    });
  },
};
