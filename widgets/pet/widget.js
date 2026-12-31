// Pixel pets. Each one is drawn from the letters below: one letter is one pixel, and the outline is added around it.
import { clamp, ico } from '../../js/widget-kit.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// k eye, m mouth, n nose, p pink, the rest are each pet's own colours. The last `legs` rows have a second step.
const PETS = {
  dog: {
    kind: 'Dog', name: 'Biscuit', treat: 'bone', walk: 1,
    c: { o: '#e79a4b', w: '#fff3df', d: '#8a4f2b', r: '#e2463f', y: '#ffd23f', n: '#3a2418', k: '#2a1a14', p: '#ff9d9d', m: '#3a2418' }, line: '#4b2a1a',
    art: ['..........oooooooo..', '........ddooowwooodd', '........ddooowwooodd', '........ddokowwokodd', '........ddokowwokodd', 'w.......ddpwwnnwwpdd', 'oo.......owwwmwwwo..', '.oo..ooooorrrrrrr...', '..oooooooooowyww....', '..ooooooooooowww....', '..ooooooooooowwo....', '..ooo.......ooo.....'],
    a: ['..oo.oo...oo.oo.....', '..ww.ww...ww.ww.....'], b: ['...ooo.....ooo......', '..ww.ww...ww.ww.....'],
    tail: [['w...', 'oo..', '.oo.'], ['..w.', '.oo.', '.oo.']], tailAt: [0, 5],
  },
  cat: {
    kind: 'Cat', name: 'Miso', treat: 'fish', walk: 1,
    c: { g: '#8f97a8', s: '#626a7c', w: '#f7f5f1', p: '#ffa9b4', n: '#e8788a', k: '#23262e', m: '#4a505e' }, line: '#343946',
    art: ['.........g.......g..', '.........gg.....gg..', '.........gpgsgsgpg..', '.........gggsgsggg..', '.........ggkgggkgg..', '.........ggkgggkgg..', '.........gpwwnwwpg..', '..........gwmwmwg...', '..gggsggsgggwwwg....', '..gggsggsgggwww.....', '..gggsggsgggwwg.....', '...gggggg.ggwgg.....'],
    a: ['..gg.gg...gg.gg.....', '..ww.ww...ww.ww.....'], b: ['...ggg.....ggg......', '..ww.ww...ww.ww.....'],
    tail: [['gg..', 'gg..', '.g..', '.gg.', '..g.'], ['....', '.gg.', '.g..', '.gg.', '..g.']], tailAt: [0, 4],
  },
  alien: {
    kind: 'Alien', name: 'Zip', treat: 'star', walk: 1, hop: true,
    c: { a: '#7be06a', b: '#c9f7a8', y: '#ffe25a', k: '#14202b', w: '#ffffff', p: '#ff9fc6', m: '#1f5a2c', v: '#8f6bff' }, line: '#1f5a2c',
    art: ['.....y........y.....', '......a......a......', '......a......a......', '.....aaaaaaaaaa.....', '....aaaaaaaaaaaa....', '....akkkaaaakkka....', '....akwkaaaakwka....', '....akkkaaaakkka....', '....apaaammaaapa....', '.....aaaaaaaaaa.....', '......avvvvvva......', '....aaavvyyvvaaa....', '......avvvvvva......'],
    a: ['......aaa..aaa......'], b: ['.......aa..aa.......'],
  },
  pig: {
    kind: 'Guinea pig', name: 'Peanut', treat: 'carrot', walk: 0.8, low: true,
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
function picture(id, { step = 0, wag = 0, shut = false, lie = false } = {}) {
  const p = PETS[id]; let rows = p.art;
  if (p.tail) rows = lay(rows, p.tail[wag], p.tailAt);
  if (!lie) rows = [...rows, ...(step ? p.b : p.a)];
  return sprite(`${id}${step}${wag}${lie}`, rows, p.c, p.line, { shut });
}
const item = (id) => sprite('i' + id, ITEMS[id].art, ITEMS[id].c, ITEMS[id].line);

const night = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
/** The round button's treat, drawn from the same pixels. */
const treatIcon = (id) => { const t = ITEMS[id], W = Math.max(...t.art.map((r) => r.length)), o = Math.max(W, t.art.length), dy = (o - t.art.length) / 2; return `<svg viewBox="-1 -1 ${o + 2} ${o + 2}" shape-rendering="crispEdges" aria-hidden="true">${t.art.map((r, y) => [...r].map((c, x) => (c === '.' ? '' : `<rect x="${x + (o - W) / 2}" y="${y + dy}" width="1.02" height="1.02" fill="currentColor"/>`)).join('')).join('')}</svg>`; };

export default {
  name: 'Pixel pet', description: 'A dog, cat, alien or guinea pig that lives on your new tab. Tap to pet it, or give it a treat.',
  icon: ico('<path d="M8 13.500h8v5H8zM5 9.500h2.500v3H5zM16.500 9.500H19v3h-2.500zM8.500 5H11v3H8.500zM13 5h2.500v3H13z"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ who: ['dog'], names: {} }),
  mount(body, w, api) {
    const d = w.data, who = KINDS.map(([id]) => id).filter((id) => d.who?.includes(id)); if (!who.length) who.push('dog');
    const nameOf = (id) => d.names?.[id] || PETS[id].name, one = who.length === 1;
    const el = body.closest('.widget'); el?.classList.toggle('in-space', one && who[0] === 'alien');
    body.innerHTML = `<div class="dw"><canvas class="pet-px" aria-hidden="true"></canvas><div class="pet-sky" data-grab></div><div class="pet-floor" data-nodrag></div><div class="dw-top"><span class="dw-t"></span><button type="button" class="dw-act" data-treat aria-label="Give a treat" title="Give a treat">${treatIcon(PETS[who[0]].treat)}</button></div></div>`;
    const root = body.firstChild, cv = root.querySelector('canvas'), g = cv.getContext('2d'), say = root.querySelector('.dw-t');
    const title = one ? nameOf(who[0]) : `${who.length} pets`;
    let W = 0, H = 0, sayT = 0; const fx = [], treats = [];
    say.textContent = title;
    const tell = (t) => { say.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { say.textContent = title; }, 2200); };
    const list = who.map((id, i) => ({ id, p: PETS[id], x: -1, i, dir: i % 2 ? -1 : 1, to: null, wait: 10 + i * 13, t: i * 7, hop: 0, happy: 0, awake: 0 }));
    // Only the pets can be clicked: each has its own button, which walks along with it. Above them is for moving the widget.
    for (const a of list) {
      a.hit = document.createElement('button');
      a.hit.type = 'button'; a.hit.className = 'pet-hit'; a.hit.setAttribute('aria-label', `Pet ${nameOf(a.id)}`);
      a.hit.addEventListener('click', () => pat(a));
      root.append(a.hit);
    }
    const still = calm() || api.sample;
    const size = () => {
      const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return false;
      const px = Math.max(1, Math.round(Math.min(ch / (one ? 34 : 30), cw / (one ? 34 : who.length * 20 + 2)) * devicePixelRatio) / devicePixelRatio), nw = Math.ceil(cw / px), nh = Math.ceil(ch / px);
      if (nw !== W || nh !== H) { W = nw; H = nh; root.style.setProperty('--sky-h', `${((H - 21) / H) * 100}%`); cv.width = W; cv.height = H; for (const a of list) a.x = a.x < 0 ? ((a.i + 0.5) / list.length) * W : clamp(a.x, 11, W - 11); }
      return true;
    };
    const asleep = (a) => night() && a.awake <= 0;
    const step = () => {
      for (const a of list) {
        a.t++; a.hop = Math.max(0, a.hop - 1); a.happy = Math.max(0, a.happy - 1); a.awake = Math.max(0, a.awake - 1);
        if (asleep(a)) { if (a.t % 34 === 0) fx.push({ z: true, x: a.x + 9 * a.dir, y: H - 18, life: 26 }); a.to = null; continue; }
        const t = treats.filter((q) => q.y >= H - 6).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
        if (t) { const side = Math.sign(t.x - a.x) || 1; a.to = clamp(t.x - side * 9, 11, W - 11); a.wait = 0; a.dir = side; if (Math.abs(a.x - a.to) < 2) { treats.splice(treats.indexOf(t), 1); a.happy = 26; a.hop = 8; a.to = null; a.wait = 20; love(a); tell('Yum!'); } }
        if (a.wait > 0) { a.wait--; continue; }
        if (a.to == null) { for (let n = 0; n < 8; n++) { a.to = clamp(a.x + (Math.random() - 0.5) * W * 1.1, 11, Math.max(11, W - 11)); if (list.every((b) => b === a || Math.abs((b.to ?? b.x) - a.to) > 19)) break; } /* a spot nobody else is in */ if (Math.abs(a.to - a.x) < 5) { a.to = null; a.wait = 22; continue; } a.dir = Math.sign(a.to - a.x); }
        const v = a.p.walk * (t ? 1.7 : 0.7);
        if (Math.abs(a.to - a.x) <= v) { a.x = a.to; a.to = null; a.wait = 24 + Math.random() * 60; } else a.x += Math.sign(a.to - a.x) * v;
      }
      for (const t of treats) t.y = Math.min(H - 5, t.y + 2);
      for (const f of fx) { f.life--; f.y -= 0.45; } for (let i = fx.length; i--;) if (fx[i].life <= 0) fx.splice(i, 1);
    };
    const love = (a) => { for (const n of [-6, 0, 6]) fx.push({ x: a.x + n, y: H - 21 - Math.abs(n) * -0.4, life: 18 + Math.abs(n) }); };
    const draw = () => {
      g.clearRect(0, 0, W, H);
      for (const a of [...list].sort((p, q) => (p.hop > 0) - (q.hop > 0))) {
        const zz = asleep(a), moving = a.to != null && !a.wait && !zz, shut = zz || a.happy > 6 || (a.t % 46) < 2, s = picture(a.id, { step: moving ? (a.t >> 2) % 2 : 0, wag: a.p.tail && !zz && (a.happy || !moving) ? (a.t >> (a.happy ? 1 : 3)) % 2 : 0, shut, lie: zz });
        const hop = a.hop ? Math.round(Math.sin((a.hop / 8) * Math.PI) * 5) : a.p.hop && moving ? (a.t >> 2) % 2 : 0, breath = zz && a.t % 24 < 12 ? 1 : 0, x = Math.round(a.x - s.width / 2), y = H - 3 - s.height - hop + 1;
        a.hit.style.cssText = `left:${(x / W) * 100}%;top:${(y / H) * 100}%;width:${(s.width / W) * 100}%;height:${(s.height / H) * 100}%`;
        g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x + 4 + (hop ? 1 : 0), H - 3, s.width - 8 - (hop ? 2 : 0), 1);
        g.save(); if (a.dir < 0) { g.translate(x + s.width, 0); g.scale(-1, 1); g.drawImage(s, 0, y + breath); } else g.drawImage(s, x, y + breath); g.restore();
      }
      for (const t of treats) { const s = item(t.id); g.drawImage(s, Math.round(t.x - s.width / 2), Math.round(t.y - s.height / 2)); }
      for (const f of fx) { g.globalAlpha = Math.min(1, f.life / 8); if (f.z) { g.fillStyle = getComputedStyle(root).color; const x = Math.round(f.x), y = Math.round(f.y); g.fillRect(x, y, 4, 1); g.fillRect(x + 2, y + 1, 1, 1); g.fillRect(x + 1, y + 2, 1, 1); g.fillRect(x, y + 3, 4, 1); } else { const s = item('heart'); g.drawImage(s, Math.round(f.x - 2), Math.round(f.y)); } g.globalAlpha = 1; }
    };
    const wakeUp = (a) => { if (night() && a.awake <= 0) tell('Waking up'); a.awake = 200; };
    const pat = (a) => {
      wakeUp(a); a.hop = 8; a.happy = 18; a.to = null; a.wait = 20; love(a); if (!one) tell(nameOf(a.id)); if (still) { draw(); fx.length = 0; }
    };
    root.querySelector('[data-treat]').addEventListener('click', () => {
      list.forEach(wakeUp);
      if (still) { const a = list[0]; a.happy = 10; love(a); draw(); fx.length = 0; a.happy = 0; return; }
      if (treats.length < 4) treats.push({ id: PETS[who[treats.length % who.length]].treat, x: 8 + Math.random() * Math.max(1, W - 16), y: 4 });
    });
    const ro = new ResizeObserver(() => { if (size()) draw(); }); ro.observe(cv);
    let seen = false;
    const timer = setInterval(() => { // about 11 pictures a second, and none while the tab is hidden
      if (!root.isConnected) { if (seen) { clearInterval(timer); ro.disconnect(); } return; }
      seen = true; el?.classList.toggle('night', night());
      if (still || document.hidden || !W) return;
      step(); draw();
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
    ...KINDS.filter(([id]) => w.data.who.includes(id)).map(([id, kind, name]) => ({ label: w.data.who.length > 1 ? `${kind}’s name` : 'Name', text: true, max: 14, placeholder: name, get: () => w.data.names?.[id] || name, set: (v) => { (w.data.names ||= {})[id] = v; } })),
  ],
};
