// Pixel pets. Each one is drawn from the letters below: one letter is one pixel, and the outline is added around it.
// What they do on their own is in `tricks`, how they play with the ball in `ball`, what they say in `says`.
import { clamp, ico } from '../../js/widget-kit.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// k eye, m mouth, n nose, p pink, the rest are each pet's own colours. The last `legs` rows have a second step.
const PETS = {
  dog: {
    kind: 'Dog', name: 'Biscuit', treat: 'bone', walk: 1, head: [13.5, 0], tricks: ['roll', 'zoom', 'sit', 'stretch', 'dance'], ball: 'fetch', says: ['Woof!', 'Wag wag', 'Again!'],
    c: { o: '#e79a4b', w: '#fff3df', d: '#8a4f2b', r: '#e2463f', y: '#ffd23f', n: '#3a2418', k: '#2a1a14', p: '#ff9d9d', m: '#3a2418' }, line: '#4b2a1a',
    art: ['..........oooooooo..', '........ddooowwooodd', '........ddooowwooodd', '........ddokowwokodd', '........ddokowwokodd', 'w.......ddpwwnnwwpdd', 'oo.......owwwmwwwo..', '.oo..ooooorrrrrrr...', '..oooooooooowyww....', '..ooooooooooowww....', '..ooooooooooowwo....', '..ooo.......ooo.....'],
    a: ['..oo.oo...oo.oo.....', '..ww.ww...ww.ww.....'], b: ['...ooo.....ooo......', '..ww.ww...ww.ww.....'],
    tail: [['w...', 'oo..', '.oo.'], ['..w.', '.oo.', '.oo.']], tailAt: [0, 5],
  },
  cat: {
    kind: 'Cat', name: 'Miso', treat: 'fish', walk: 1, head: [13, 0], tricks: ['sit', 'stretch', 'roll', 'nap', 'look'], ball: 'bat', says: ['Purr', 'Mew', 'Prrr'],
    c: { g: '#8f97a8', s: '#626a7c', w: '#f7f5f1', p: '#ffa9b4', n: '#e8788a', k: '#23262e', m: '#4a505e' }, line: '#343946',
    art: ['.........g.......g..', '.........gg.....gg..', '.........gpgsgsgpg..', '.........gggsgsggg..', '.........ggkgggkgg..', '.........ggkgggkgg..', '.........gpwwnwwpg..', '..........gwmwmwg...', '..gggsggsgggwwwg....', '..gggsggsgggwww.....', '..gggsggsgggwwg.....', '...gggggg.ggwgg.....'],
    a: ['..gg.gg...gg.gg.....', '..ww.ww...ww.ww.....'], b: ['...ggg.....ggg......', '..ww.ww...ww.ww.....'],
    tail: [['gg..', 'gg..', '.g..', '.gg.', '..g.'], ['....', '.gg.', '.g..', '.gg.', '..g.']], tailAt: [0, 4],
  },
  alien: {
    kind: 'Alien', name: 'Zip', treat: 'star', walk: 1, hop: true, head: [9.5, 3], tricks: ['float', 'dance', 'look', 'float'], ball: 'bat', says: ['Beep!', 'Boop', 'Bzzt'],
    c: { a: '#7be06a', b: '#c9f7a8', y: '#ffe25a', k: '#14202b', w: '#ffffff', p: '#ff9fc6', m: '#1f5a2c', v: '#8f6bff' }, line: '#1f5a2c',
    art: ['.....y........y.....', '......a......a......', '......a......a......', '.....aaaaaaaaaa.....', '....aaaaaaaaaaaa....', '....akkkaaaakkka....', '....akwkaaaakwka....', '....akkkaaaakkka....', '....apaaammaaapa....', '.....aaaaaaaaaa.....', '......avvvvvva......', '....aaavvyyvvaaa....', '......avvvvvva......'],
    a: ['......aaa..aaa......'], b: ['.......aa..aa.......'],
  },
  pig: {
    kind: 'Guinea pig', name: 'Peanut', treat: 'carrot', walk: 0.8, low: true, head: [13, 1], tricks: ['popcorn', 'sit', 'nap', 'zoom'], ball: 'bat', says: ['Wheek!', 'Squeak', 'Nom?'],
    c: { o: '#d98a45', w: '#fff6e9', d: '#6e4430', p: '#ffb0a8', n: '#e8858a', k: '#20140f', m: '#6e4430' }, line: '#4a2c1e',
    art: ['....dddddwwwooo.....', '..dddddddwwwoooo....', '.ddddddddwwppoooo...', '.dddddddwwwppoooooo.', 'ddddddddwwwpoookooo.', 'ddddddddwwwoookkooon', 'ddddddddwwwwoooopwwn', 'dddddddwwwwwwooowwm.', '.ddddddwwwwwwwwwww..', '..ddddwwwwwwwwwww...'],
    a: ['...pp.pp...pp.pp....'], b: ['....pp......pp......'],
  },
};
const KINDS = Object.entries(PETS).map(([id, p]) => [id, p.kind, p.name]);
const ITEMS = {
  bone: { c: { w: '#fffaf0' }, line: '#8a7a66', art: ['w.....w', 'wwwwwww', 'w.....w'] },
  fish: { c: { b: '#58b4f0', k: '#15324a' }, line: '#1f5580', art: ['b..bbb.', 'bbbbbkb', 'b..bbb.'] },
  star: { c: { y: '#ffe25a' }, line: '#a37a12', art: ['..y..', 'yyyyy', '.yyy.', '.y.y.'] },
  carrot: { c: { o: '#ff8a34', g: '#58b84a' }, line: '#8a3f12', art: ['...g.g', 'oooog.', '.ooog.'] },
  heart: { c: { r: '#ff4f6d' }, line: '#8f1d38', art: ['r.r', 'rrr', '.r.'] },
  note: { c: { v: '#7a5cff' }, line: '#33247a', art: ['.vvvv', '.v..v', 'vv.vv'] },
  bang: { c: { y: '#ffd23f' }, line: '#7a5406', art: ['y', 'y', '.', 'y'] },
  spark: { c: { y: '#fff3b0' }, line: '#c79a2e', art: ['.y.', 'yyy', '.y.'] },
  ball: { c: { r: '#ff5a4d', w: '#fff6ea' }, line: '#7d1f1b', art: ['.rr.', 'rwrr', 'wwww', '.rr.'] },
  toss: { c: { r: '#ff5a4d' }, line: '#7d1f1b', art: ['..rrr..', '.rrrrr.', 'rr.rrrr', 'r.rrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..'] }, // the ball on its button
  // visitors, two pictures each
  fly1: { c: { b: '#6db8ff', c: '#bfe0ff', k: '#23304a' }, line: '#2c5688', art: ['bb.bb', 'bckcb', '.bkb.'] },
  fly2: { c: { b: '#6db8ff', c: '#bfe0ff', k: '#23304a' }, line: '#2c5688', art: ['.b.b.', '.ckc.', '..k..'] },
  ufo1: { c: { b: '#9fe8ff', g: '#c3c8d8', y: '#ffe25a', r: '#ff6f87' }, line: '#4a4f73', art: ['..bbb..', '.ggggg.', 'gyggrgg'] },
  ufo2: { c: { b: '#9fe8ff', g: '#c3c8d8', y: '#ffe25a', r: '#ff6f87' }, line: '#4a4f73', art: ['..bbb..', '.ggggg.', 'grggygg'] },
};
/** Things to wear, sitting on the pet's head. up: how far down over the head they come. */
const WEAR = {
  bow: { name: 'Bow', up: 1, c: { r: '#ff6f9c', d: '#d8406f' }, line: '#7c1f42', art: ['rr.rr', 'rrdrr', 'rr.rr'] },
  flower: { name: 'Flower', up: 1, c: { p: '#ffffff', y: '#ffc531' }, line: '#8a7aa0', art: ['.p.', 'pyp', '.p.'] },
  party: { name: 'Party hat', up: 1, c: { y: '#ffe25a', b: '#4f8cff', w: '#ffffff' }, line: '#1f3f86', art: ['..y..', '..b..', '.bwb.', '.wbb.', 'bbbwb'] },
  beanie: { name: 'Beanie', up: 2, c: { w: '#fff6ea', t: '#1fb39a', d: '#17907c' }, line: '#0f5548', art: ['...w...', '..ttt..', '.tdtdt.', 'wwwwwww'] },
  crown: { name: 'Crown', up: 1, c: { y: '#ffd23f', r: '#ff5a6e' }, line: '#8a5f0a', art: ['y.y.y', 'yyyyy', 'yryry'] },
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cache = new Map();
/** Letters to a small picture with a one-pixel outline. */
function sprite(key, rows, c, line, { shut = false } = {}) {
  key += shut ? '-' : '';
  if (cache.has(key)) return cache.get(key);
  const w = Math.max(...rows.map((r) => r.length)) + 2, h = rows.length + 2, cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), at = (x, y) => rows[y - 1]?.[x - 1] || '.', eye = (x, y) => 'ky'.includes(at(x, y)) && (at(x, y) === 'k' || at(x - 1, y) === 'k') || (at(x, y) === 'w' && at(x - 1, y) === 'k' && at(x + 1, y) === 'k');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let ch = at(x, y), col = null;
    if (shut && ch !== '.' && eye(x, y)) { // closed: only the lowest row of the eye stays, as a line
      col = eye(x, y + 1) ? c[[...rows[y - 1]].slice(0, x - 1).reverse().find((q) => q !== '.' && !'kwy'.includes(q)) || at(x - 1, y - 1)] : c.k;
    } else if (ch !== '.') col = c[ch];
    else if (at(x - 1, y) !== '.' || at(x + 1, y) !== '.' || at(x, y - 1) !== '.' || at(x, y + 1) !== '.') col = line;
    if (col) im.data.set([...rgb(col), 255], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0);
  cache.set(key, cv);
  return cv;
}
const lay = (rows, bit, [x0, y0]) => { const out = rows.map((r) => [...r.padEnd(20, '.')]); bit.forEach((r, y) => [...r].forEach((ch, x) => { if (out[y0 + y]) out[y0 + y][x0 + x] = ch; })); return out.map((r) => r.join('')); };
/** One pet, as a picture. step: which legs, wag: which tail, lie: legs tucked in. */
function picture(id, { step = 0, wag = 0, shut = false, lie = false, blush = false } = {}) {
  const p = PETS[id]; let rows = p.art;
  if (p.tail) rows = lay(rows, p.tail[wag], p.tailAt);
  if (!lie) rows = [...rows, ...(step ? p.b : p.a)];
  return sprite(`${id}${step}${wag}${lie}${blush}`, rows, blush ? { ...p.c, p: '#ff6f8b' } : p.c, p.line, { shut });
}
const item = (id) => sprite('i' + id, ITEMS[id].art, ITEMS[id].c, ITEMS[id].line);
const hat = (id) => sprite('h' + id, WEAR[id].art, WEAR[id].c, WEAR[id].line);

const night = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
/** A round button's picture, drawn from the same pixels. */
const pixelIcon = (id) => { const t = ITEMS[id], W = Math.max(...t.art.map((r) => r.length)), o = Math.max(W, t.art.length), dy = (o - t.art.length) / 2; return `<svg viewBox="-1 -1 ${o + 2} ${o + 2}" shape-rendering="crispEdges" aria-hidden="true">${t.art.map((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<rect x="${x + (o - W) / 2}" y="${y + dy}" width="1.02" height="1.02" fill="currentColor"/>`)).join('')).join('')}</svg>`; };

export default {
  name: 'Pixel pet', description: 'A dog, cat, alien or guinea pig that lives on your new tab. Pet it, feed it, throw a ball or dress it up.',
  icon: ico('<path d="M8 13.500h8v5H8zM5 9.500h2.500v3H5zM16.5 9.500H19v3h-2.500zM8.5 5H11v3H8.500zM13 5h2.500v3H13z"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ who: ['dog'], names: {} }),
  mount(body, w, api) {
    const d = w.data, who = KINDS.map(([id]) => id).filter((id) => d.who?.includes(id)); if (!who.length) who.push('dog');
    const nameOf = (id) => d.names?.[id] || PETS[id].name, one = who.length === 1, space = one && who[0] === 'alien', wear = WEAR[d.wear] && d.wear;
    const el = body.closest('.widget'); el?.classList.toggle('in-space', space);
    const still = calm() || api.sample;
    body.innerHTML = `<div class="dw"><canvas class="pet-px" aria-hidden="true"></canvas><div class="pet-sky" data-grab></div><div class="pet-floor" data-nodrag></div><div class="dw-top"><span class="dw-t"></span><span class="pet-btns">${calm() ? '' : `<button type="button" class="dw-act" data-ball aria-label="Throw the ball" title="Throw the ball">${pixelIcon('toss')}</button>`}<button type="button" class="dw-act" data-treat aria-label="Give a treat" title="Give a treat">${pixelIcon(PETS[who[0]].treat)}</button></span></div></div>`;
    const root = body.firstChild, cv = root.querySelector('canvas'), g = cv.getContext('2d'), say = root.querySelector('.dw-t');
    const title = one ? nameOf(who[0]) : `${who.length} pets`;
    const pick = (l) => l[Math.floor(Math.random() * l.length)], any = (from, to) => from + Math.random() * (to - from);
    let W = 0, H = 0, sayT = 0, now = 0, ball = null, guest = null, guestIn = any(110, 300); // now: how many pictures so far, about 11 a second
    const fx = [], treats = [], ptr = { on: false, x: 0, y: 0, rest: 0 };
    say.textContent = title;
    const tell = (t) => { say.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { say.textContent = title; }, 2200); };
    // act: the trick it's doing, { k: which, t: how long still }. hop, chew, happy: how long still.
    const list = who.map((id, i) => ({ id, p: PETS[id], x: -1, i, dir: i % 2 ? -1 : 1, to: null, wait: 26 + i * 13, t: 10 + i * 7, hop: 0, high: 5, land: 0, happy: 0, chew: 0, awake: 0, act: null, pats: 0, lastPat: -99, rub: 0 }));
    // Only the pets can be clicked: each has its own button, which walks along with it. Above them is for moving the widget.
    for (const a of list) {
      a.hit = document.createElement('button');
      a.hit.type = 'button'; a.hit.className = 'pet-hit'; a.hit.setAttribute('aria-label', `Pet ${nameOf(a.id)}`);
      a.hit.addEventListener('click', () => pat(a));
      a.hit.addEventListener('pointermove', (e) => rub(a, e));
      root.append(a.hit);
    }
    const size = () => {
      const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return false;
      const px = Math.max(1, Math.round(Math.min(ch / (one ? 34 : 30), cw / (one ? 34 : who.length * 20 + 2)) * devicePixelRatio) / devicePixelRatio), nw = Math.ceil(cw / px), nh = Math.ceil(ch / px);
      if (nw !== W || nh !== H) { W = nw; H = nh; root.style.setProperty('--sky-h', `${((H - 21) / H) * 100}%`); cv.width = W; cv.height = H; for (const a of list) a.x = a.x < 0 ? ((a.i + 0.5) / list.length) * W : inside(a.x); }
      return true;
    };
    const inside = (x) => clamp(x, 11, Math.max(11, W - 11));
    const asleep = (a) => (night() && a.awake <= 0) || a.act?.k === 'nap';
    const free = (a) => !asleep(a) && !a.act && !a.chew && ball?.by !== a && ball?.for !== a;

    /* ---- what floats around: hearts, notes, crumbs, dust ---- */
    const puff = (s, x, y, more) => { if (fx.length < 60) fx.push({ s, x, y, vx: 0, vy: -0.45, life: 20, ...more }); };
    const dot = (c, x, y, more) => puff(null, x, y, { c, ...more });
    const love = (a, n = 3) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 6; puff('heart', a.x + o, H - 21 + Math.abs(o) * 0.4, { life: 18 + Math.abs(o), vx: o * 0.02 }); } };
    const jump = (a, high = 5) => { a.hop = 8; a.high = high; };

    /* ---- tricks they do on their own ---- */
    const LONG = { roll: 34, zoom: 46, sit: 60, stretch: 16, dance: 40, nap: 110, look: 20, float: 60, popcorn: 26, cuddle: 90 };
    const start = (a, k, more) => { a.act = { k, t: LONG[k], ...more }; a.to = null; a.wait = 0; };
    const trick = (a) => {
      const c = a.act; c.t--;
      if (c.k === 'zoom') { // the zoomies: up and down as fast as it can
        if (a.to == null) { a.to = inside(a.x > W / 2 ? 0 : W); a.dir = Math.sign(a.to - a.x) || 1; }
        if (now % 2) dot('rgba(255,255,255,.75)', a.x - a.dir * 9, H - 4, { life: 6, vy: -0.3 });
        if (go(a, 2.6)) a.to = null;
      }
      if (c.k === 'dance') { if (c.t % 5 === 0) a.dir *= -1; if (c.t % 10 === 0) jump(a, 3); if (c.t % 20 === 0) { puff('note', a.x + a.dir * 8, H - 22, { vx: a.dir * 0.25 }); } }
      if (c.k === 'popcorn' && !a.hop && c.t > 6) { jump(a, any(4, 8)); if (Math.random() < 0.5) a.dir *= -1; }
      if (c.k === 'float' && c.t % 9 === 0) puff('spark', a.x + any(-9, 9), H - 5, { vy: 0.1, life: 9 });
      if (c.k === 'look') { if (c.t === 18) puff('bang', a.x, top(a) - 5, { vy: -0.1, life: 14 }); if (c.t === 10) a.dir *= -1; }
      if (c.k === 'cuddle') {
        const b = c.with;
        if (b.act && b.act.with !== a) { a.act = null; return; }
        if (!c.near) { const side = Math.sign(a.x - b.x) || 1; a.to = inside(b.x + side * 17); a.dir = -side; b.dir = side; if (go(a, 1)) { c.near = true; b.happy = a.happy = 60; } else if (c.t < 40) c.t = 40; } else if (c.t % 14 === 0) puff('heart', (a.x + b.x) / 2, H - 19, { life: 22 });
      }
      if (c.t <= 0) { if (c.k === 'roll' || c.k === 'dance') { jump(a, 3); love(a, 1); } if (c.with) c.with.act = null; a.act = null; a.to = null; a.wait = any(16, 40); }
    };
    /** One step towards a.to. True once it's there. */
    const go = (a, v) => { if (Math.abs(a.to - a.x) <= v) { a.x = a.to; return true; } a.x += Math.sign(a.to - a.x) * v; return false; };
    const stop = (a) => { if (a.act?.with) a.act.with.act = null; a.act = null; };

    /* ---- the ball: a dog brings it back, the others bat it about ---- */
    const play = (a) => {
      if (ball.by === a) { // carrying it back
        a.to ??= inside(ball.from); a.dir = Math.sign(a.to - a.x) || a.dir; // petting it on the way makes it forget where to
        if (go(a, a.p.walk * 1.3)) { ball.by = null; ball.vx = a.dir * 0.6; ball.vy = -1; end(a); }
        return;
      }
      const side = Math.sign(ball.x - a.x) || a.dir; a.dir = side; a.to = inside(ball.x - side * 8);
      go(a, a.p.walk * 2);
      if (Math.abs(ball.x - a.x) > 12 || ball.y < H - 13) return;
      if (a.p.ball === 'fetch') { ball.by = a; a.to = inside(ptr.on ? ptr.x : ball.from); if (Math.abs(a.to - a.x) < 6) a.to = inside(a.x > W / 2 ? 11 : W - 11); a.dir = Math.sign(a.to - a.x) || a.dir; return; }
      ball.vx = side * any(0.8, 2); ball.vy = -any(2.4, 3.6); ball.hits++; jump(a, 3); puff('spark', ball.x, ball.y, { life: 6 });
      if (ball.hits > 3) end(a);
    };
    const end = (a) => { ball.for = null; ball.life = 46; a.happy = 24; a.to = null; a.wait = 24; jump(a); love(a); tell(pick(['Yay!', 'Again?', 'Got it!'])); };
    const moveBall = () => {
      if (!ball) return;
      if (ball.by) { ball.x = ball.by.x + ball.by.dir * 9; ball.y = H - (ball.by.p.low ? 8 : 11); return; }
      ball.vy += 0.45; ball.x += ball.vx; ball.y += ball.vy;
      if (ball.y > H - 5) { ball.y = H - 5; ball.vy = Math.abs(ball.vy) > 1 ? -ball.vy * 0.62 : 0; ball.vx *= 0.86; }
      if (ball.x < 4 || ball.x > W - 4) { ball.x = clamp(ball.x, 4, W - 4); ball.vx *= -0.8; }
      if (++ball.age > 360 && ball.for) { ball.for = null; ball.life = 10; }
      if (!ball.for && --ball.life <= 0) ball = null;
    };

    /* ---- a visitor: a butterfly by day, a firefly at night, a little ship in space. It rests on somebody's head ---- */
    const visit = () => {
      if (!guest) { if (--guestIn <= 0) { const left = Math.random() < 0.5; guest = { x: left ? -4 : W + 4, y: H * 0.3, on: pick(list), t: 0, rest: 0 }; } return; }
      const v = guest, a = v.on; v.t++;
      if (v.rest > 0) { v.x = headX(a); v.y = top(a) - 2; if (--v.rest === 0 || a.hop || (a.to != null && a.act)) { v.rest = -1; } return; }
      const out = v.rest < 0, tx = out ? (v.x > W / 2 ? W + 12 : -12) : headX(a), ty = out ? H * 0.1 : top(a) - 2, far = Math.hypot(tx - v.x, ty - v.y);
      v.x += clamp((tx - v.x) * 0.08, -0.9, 0.9) + Math.sin(v.t / 3) * 0.35; v.y += clamp((ty - v.y) * 0.08, -0.7, 0.7) + Math.cos(v.t / 2.3) * 0.6;
      if (!out && free(a) && far > 9 && a.to == null) a.dir = Math.sign(v.x - a.x) || a.dir; // watches it come
      if (!out && far < 2.2 && !a.hop && a.to == null) { v.rest = 56; if (!asleep(a)) { a.wait = Math.max(a.wait, 60); a.happy = 14; } puff('heart', v.x + 5, v.y - 3, { life: 16 }); }
      if (out ? v.x < -8 || v.x > W + 8 : v.t > 420) { if (out) { guest = null; guestIn = any(500, 1100); } else v.rest = -1; }
    };
    const headX = (a) => a.x + (a.p.head[0] - 9.5) * a.dir;
    const top = (a) => a.top ?? H - 20;

    const step = () => {
      now++; ptr.rest++;
      for (const a of list) {
        a.t++; a.happy = Math.max(0, a.happy - 1); a.awake = Math.max(0, a.awake - 1); a.land = Math.max(0, a.land - 1); a.rub = Math.max(0, a.rub - 5);
        if (a.hop && !--a.hop) a.land = 2;
        if (asleep(a)) {
          if (a.t % 34 === 0) puff(null, a.x + 9 * a.dir, H - 18, { z: true, life: 26 });
          if (a.act) trick(a); else a.to = null;
          continue;
        }
        if (a.chew) { a.chew--; if (a.chew % 3 === 0) dot(a.crumb, a.x + a.dir * any(8, 11), H - 7, { life: 7, vy: 0.5, vx: any(-0.4, 0.4) }); if (!a.chew) { a.happy = 26; a.wait = 24; jump(a); love(a); tell('Yum!'); } continue; }
        const t = ball?.by === a ? null : treats.filter((q) => q.y >= H - 6 && (!q.for || q.for === a)).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
        if (t) { // food first
          stop(a); t.for = a; const side = Math.sign(t.x - a.x) || 1; a.to = inside(t.x - side * 9); a.wait = 0; a.dir = side;
          if (go(a, a.p.walk * 1.7)) { a.crumb = Object.values(ITEMS[t.id].c)[0]; treats.splice(treats.indexOf(t), 1); a.to = null; a.chew = 14; }
          continue;
        }
        if (ball && (ball.for === a || ball.by === a)) { play(a); continue; }
        if (a.act) { trick(a); continue; }
        if (a.happy > 2 && a.to == null) continue; // enjoying it
        // The pointer stays over the widget: the nearest pet comes to see, the others look
        if (ptr.on && ptr.rest > 5 && ptr.rest < 160) {
          const first = list.filter(free).sort((p, q) => Math.abs(p.x - ptr.x) - Math.abs(q.x - ptr.x))[0], to = inside(ptr.x);
          a.wait = Math.max(a.wait, 14);
          if (a === first && Math.abs(to - a.x) > 6) { if (a.to == null) a.dir = Math.sign(to - a.x); a.to = to; if (go(a, a.p.walk * 1.1)) a.to = null; continue; }
          a.to = null; if (Math.abs(ptr.x - a.x) > 4) a.dir = Math.sign(ptr.x - a.x);
          a.keen = 4; continue;
        }
        if (a.wait > 0) { a.wait--; continue; }
        if (a.to == null) {
          if (guest?.on === a && guest.rest >= 0) { a.wait = 12; continue; } // sitting still for the visitor
          if (Math.random() < 0.5) {
            const mate = list.find((b) => b !== a && free(b) && b.to == null);
            if (mate && Math.random() < 0.3) { start(a, 'cuddle', { with: mate }); mate.act = { k: 'held', t: 999, with: a }; } else start(a, pick(a.p.tricks));
            continue;
          }
          for (let n = 0; n < 8; n++) { a.to = clamp(a.x + (Math.random() - 0.5) * W * 1.1, 11, Math.max(11, W - 11)); if (list.every((b) => b === a || Math.abs((b.to ?? b.x) - a.to) > 19)) break; } // a spot nobody else is in
          if (Math.abs(a.to - a.x) < 5) { a.to = null; a.wait = 22; continue; }
          a.dir = Math.sign(a.to - a.x);
        }
        if (go(a, a.p.walk * 0.7)) { a.to = null; a.wait = any(24, 80); }
      }
      moveBall(); visit();
      for (const t of treats) t.y = Math.min(H - 5, t.y + 2);
      for (const f of fx) { f.life--; f.x += f.vx; f.y += f.vy; } for (let i = fx.length; i--;) if (fx[i].life <= 0) fx.splice(i, 1);
    };

    /* ---- drawing ---- */
    const spot = (n, of) => ((Math.sin(n * 127.1) * 43758.5) % 1 + 1) % 1 * of; // always the same places for flowers and stars
    const scenery = () => {
      const dark = night() || space, sky = H * 0.78;
      if (dark) for (let i = 0; i < W / 4; i++) { g.fillStyle = `rgba(255,255,255,${(now + i * 9) % 60 < 5 ? 1 : 0.28})`; g.fillRect(Math.floor(spot(i + 1, W)), Math.floor(spot(i + 40, sky - 6)), 1, 1); }
      else { // two clouds going by
        g.fillStyle = 'rgba(255,255,255,.75)';
        for (const i of [0, 1]) { const x = Math.floor((spot(i + 7, W) + (still ? 0 : now * 0.03) * (1 + i * 0.4)) % (W + 14)) - 12, y = Math.floor(H * (0.27 + i * 0.13)); g.fillRect(x, y, 10, 2); g.fillRect(x + 2, y - 1, 5, 1); }
      }
      if (space) return;
      for (let i = 0; i < W / 9; i++) { // grass and flowers
        const x = Math.floor(spot(i + 3, W)), y = Math.floor(sky + 1 + spot(i + 21, H - sky - 3));
        g.fillStyle = dark ? 'rgba(255,255,255,.14)' : 'rgba(60,120,50,.35)'; g.fillRect(x, y, 1, 1); g.fillRect(x + 2, y, 1, 1); g.fillRect(x + 1, y - 1, 1, 2);
        if (i % 2) { g.fillStyle = dark ? '#8d9cc4' : i % 4 === 1 ? '#fff' : '#ffb3cb'; g.fillRect(x + 1, y - 2, 1, 1); }
      }
    };
    const own = () => el?.classList.contains('theme-own');
    const drawPet = (a) => {
      const zz = asleep(a), c = a.act?.k, moving = a.to != null && !a.wait && !zz && !a.chew, held = c === 'held' || (c === 'cuddle' && a.act.near), lie = zz || c === 'sit' || held, fast = a.happy || a.keen;
      if (a.keen) a.keen--;
      const s = picture(a.id, { step: moving ? (a.t >> (c === 'zoom' || ball?.for === a ? 1 : 2)) % 2 : c === 'roll' ? (a.t >> 1) % 2 : 0, wag: a.p.tail && !zz && (fast || !moving) ? (a.t >> (fast ? 1 : 3)) % 2 : 0, shut: zz || a.happy > 6 || held || c === 'roll' || c === 'stretch' || (a.t % 46) < 2 || (a.t % 138) === 5, lie, blush: a.happy > 0 || held || c === 'roll' });
      const hop = a.hop ? Math.round(Math.sin((a.hop / 8) * Math.PI) * a.high) : c === 'float' ? Math.round(5 * Math.sin(Math.min(1, a.act.t / 10, (LONG.float - a.act.t) / 10) * Math.PI / 2) + Math.sin(a.t / 4)) : a.p.hop && moving ? (a.t >> 2) % 2 : 0;
      // squashed when landing or chewing, long and low when stretching, up and down when breathing
      const low = c === 'stretch' ? Math.min(3, a.act.t >> 1, (LONG.stretch - a.act.t) >> 1) : a.land ? 1 : a.chew ? (a.t >> 1) % 2 : zz && a.t % 24 < 12 ? 1 : a.hop > 6 ? 1 : 0, wide = c === 'stretch' ? low : a.land ? 1 : 0;
      const w2 = s.width + wide * 2, h2 = s.height - low, x = Math.round(a.x - w2 / 2), y = H - 2 - h2 - Math.max(0, hop), lean = c === 'dance' ? (a.t >> 2) % 2 : 0;
      a.top = y + a.p.head[1] - (wear ? WEAR[wear].art.length - 1 : 0);
      a.hit.style.cssText = `left:${(x / W) * 100}%;top:${(y / H) * 100}%;width:${(w2 / W) * 100}%;height:${(h2 / H) * 100}%`;
      const air = hop > 0 ? 1 : 0;
      g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x + 4 + air, H - 3, w2 - 8 - air * 2, 1);
      g.save(); g.translate(x + (a.dir < 0 ? w2 : 0), y - lean); g.scale(a.dir < 0 ? -1 : 1, 1);
      if (c === 'roll') { g.translate(0, h2); g.scale(1, -1); } // on its back, legs in the air
      g.drawImage(s, 0, 0, w2, h2);
      if (wear) { const h = hat(wear), k = WEAR[wear]; g.drawImage(h, Math.round(a.p.head[0] + 1.5 - h.width / 2 + wide), a.p.head[1] + 1 - h.height + k.up + 1); }
      g.restore();
    };
    const drawFx = (f) => {
      g.globalAlpha = Math.min(1, f.life / 8); const x = Math.round(f.x), y = Math.round(f.y);
      if (f.z) { g.fillStyle = ink; g.fillRect(x, y, 4, 1); g.fillRect(x + 2, y + 1, 1, 1); g.fillRect(x + 1, y + 2, 1, 1); g.fillRect(x, y + 3, 4, 1); } else if (f.c) { g.fillStyle = f.c; g.fillRect(x, y, 1, 1); } else { const s = item(f.s); g.drawImage(s, x - (s.width >> 1), y); }
      g.globalAlpha = 1;
    };
    /** Asleep at night, it dreams of its treat now and then. */
    const dream = (a) => {
      const k = (a.t + a.i * 60) % 170; if (!asleep(a) || a.act || k > 46) return;
      const s = item(a.p.treat), x = Math.round(clamp(a.x - a.dir * 6, 8, W - 8)), y = H - 28;
      g.globalAlpha = Math.min(1, k / 8, (46 - k) / 8); g.fillStyle = 'rgba(255,255,255,.92)';
      g.fillRect(x - 6, y - 3, 13, 7); g.fillRect(x - 5, y - 4, 11, 9); g.fillRect(x + a.dir * 2, y + 6, 2, 2); g.fillRect(x + a.dir * 4, y + 9, 1, 1);
      g.drawImage(s, x - (s.width >> 1), y - (s.height >> 1)); g.globalAlpha = 1;
    };
    const drawGuest = () => {
      if (!guest) return; const x = Math.round(guest.x), y = Math.round(guest.y);
      if (night() && !space) { g.fillStyle = `rgba(255,236,120,${0.18 + 0.12 * Math.sin(now / 4)})`; g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = '#fff2a0'; g.fillRect(x, y, 1, 1); return; }
      const s = item(space ? ((now >> 2) % 2 ? 'ufo1' : 'ufo2') : (now >> (guest.rest > 0 ? 3 : 1)) % 2 ? 'fly1' : 'fly2'); g.drawImage(s, x - (s.width >> 1), y - s.height + 2);
    };
    let ink = '#fff';
    const draw = () => {
      ink = getComputedStyle(root).color;
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); if (own()) scenery();
      for (const a of [...list].sort((p, q) => (p.hop > 0) - (q.hop > 0))) { drawPet(a); dream(a); }
      for (const t of treats) { const s = item(t.id); g.drawImage(s, Math.round(t.x - s.width / 2), Math.round(t.y - s.height / 2)); }
      if (ball) { const s = item('ball'); g.globalAlpha = ball.for || ball.by ? 1 : Math.min(1, ball.life / 10); g.drawImage(s, Math.round(ball.x - s.width / 2), Math.round(ball.y - s.height / 2)); g.globalAlpha = 1; }
      drawGuest(); fx.forEach(drawFx);
    };

    /* ---- what you can do ---- */
    const wakeUp = (a) => { if (a.act?.k === 'nap') stop(a); if (night() && a.awake <= 0) tell('Yawn'); a.awake = 200; };
    const pat = (a) => {
      const was = asleep(a); wakeUp(a); stop(a); a.to = null; a.wait = 20; a.happy = 18; a.pats = now - a.lastPat < 14 ? a.pats + 1 : 1; a.lastPat = now;
      if (still) { love(a); draw(); fx.length = 0; if (!one) tell(nameOf(a.id)); return; }
      if (a.chew) return;
      if (a.pats % 5 === 0) { love(a, 5); start(a, a.p.tricks.includes('roll') ? 'roll' : 'dance'); tell('So happy'); return; } // petted a lot
      jump(a); love(a); if (!was) tell(one ? pick(a.p.says) : nameOf(a.id));
    };
    /** Stroking: the pointer going back and forth over a pet. */
    const rub = (a, e) => {
      if (still || asleep(a)) return;
      a.rub += Math.min(20, Math.abs(e.movementX) + Math.abs(e.movementY));
      if (a.rub < 130 || a.chew || a.hop || ball?.for === a || ball?.by === a) return;
      a.rub = 60; if (a.happy < 8) { if (a.act) stop(a); a.to = null; a.happy = 20; a.wait = 24; puff('heart', a.x + any(-7, 7), top(a) - 3); if (a.lastRub === undefined || now - a.lastRub > 40) tell(a.p.says[0]); a.lastRub = now; }
    };
    root.querySelector('[data-treat]').addEventListener('click', () => {
      list.forEach(wakeUp);
      if (still) { const a = list[0]; a.happy = 10; love(a); draw(); fx.length = 0; a.happy = 0; return; }
      if (treats.length < 4) treats.push({ id: PETS[who[treats.length % who.length]].treat, x: any(8, Math.max(9, W - 8)), y: 4 });
    });
    root.querySelector('[data-ball]')?.addEventListener('click', () => {
      if (still || ball?.by || !W) return;
      list.forEach(wakeUp);
      const from = Math.random() < 0.5 ? 5 : W - 5, a = list.filter((q) => !q.chew).sort((p, q) => Math.abs(q.x - from) - Math.abs(p.x - from))[0]; if (!a) return;
      stop(a); a.wait = 0; puff('bang', a.x, top(a) - 5, { vy: -0.1, life: 12 });
      ball = { x: from, y: 6, vx: (from < W / 2 ? 1 : -1) * any(0.6, 0.6 + W / 45), vy: 0, for: a, by: null, from, hits: 0, age: 0, life: 0 };
    });
    root.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * W; if (Math.abs(x - ptr.x) > 1.5) ptr.rest = Math.min(ptr.rest, 6); if (!ptr.on) ptr.rest = 0; ptr.on = true; ptr.x = x; });
    root.addEventListener('pointerleave', () => { ptr.on = false; });

    const ro = new ResizeObserver(() => { if (size()) draw(); }); ro.observe(cv);
    let seen = false;
    const timer = setInterval(() => { // about 11 pictures a second, and none while the tab is hidden
      if (!root.isConnected) { if (seen) { clearInterval(timer); ro.disconnect(); } return; }
      seen = true; el?.classList.toggle('night', night());
      if (still || document.hidden || !W) return;
      step(); draw();
      if (now === 6 && !night()) for (const a of list) { jump(a, 4); puff('heart', a.x, top(a) - 4); } // hello
    }, 90);
    el?.classList.toggle('night', night());
  },
  settings: (w) => [
    { label: 'Pets', hint: 'Pick one, or a few', custom: (box, changed, redraw) => {
      box.replaceChildren();
      box.classList.add('pet-pick');
      for (const [id, kind] of KINDS) {
        const b = document.createElement('button'), on = w.data.who.includes(id), pic = document.createElement('img');
        b.type = 'button'; b.setAttribute('aria-pressed', String(on)); pic.src = picture(id).toDataURL(); pic.alt = ''; b.append(pic, kind);
        b.addEventListener('click', () => { const l = on ? w.data.who.filter((x) => x !== id) : [...w.data.who, id]; if (!l.length) return; w.data.who = l; changed(); redraw(); });
        box.append(b);
      }
    } },
    { label: 'Wearing', custom: (box, changed, redraw) => {
      box.replaceChildren();
      box.classList.add('pet-wear');
      for (const id of ['', ...Object.keys(WEAR)]) {
        const b = document.createElement('button'), name = id ? WEAR[id].name : 'Nothing';
        b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String((w.data.wear || '') === id));
        if (id) { const pic = document.createElement('img'); pic.src = hat(id).toDataURL(); pic.width = hat(id).width * 3; pic.alt = ''; b.append(pic); }
        b.addEventListener('click', () => { w.data.wear = id; changed(); redraw(); });
        box.append(b);
      }
    } },
    ...KINDS.filter(([id]) => w.data.who.includes(id)).map(([id, kind, name]) => ({ label: w.data.who.length > 1 ? `${kind}’s name` : 'Name', text: true, max: 14, placeholder: name, get: () => w.data.names?.[id] || name, set: (v) => { (w.data.names ||= {})[id] = v; } })),
  ],
};
