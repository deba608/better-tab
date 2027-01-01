// Focus candle: a timer you watch burn down, or grow, fill and fly. The drawings are in shapes.js.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css, and the lit panel is .lit-in in widgets/shared.css.
import { ymd, dayOf, live, I, ico, pill, calm, clamp, clock, hhmm, ripple, swatches } from '../../js/widget-kit.js';
import { chime } from '../../js/chime.js';
import { SHAPES, GLOWS } from './shapes.js';

const shapeOf = (d) => (Object.hasOwn(SHAPES, d.shape) ? d.shape : 'candle');
const glowOf = (d) => (Object.hasOwn(GLOWS, d.glow) ? d.glow : SHAPES[shapeOf(d)][2]);

/** Draws one picture on a canvas. tall: how many squares from top to bottom. grid: the faint squares behind it. */
function paint(cv, shape, { f, on, t, tall, hot, grid = true }) {
  const w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height;
  if (!w || !h) return;
  const k = devicePixelRatio || 1, W = Math.round(w * k), H = Math.round(h * k);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), step = H / tall, cols = Math.floor(W / step) - (Math.floor(W / step) % 2 ? 0 : 1), left = (W - cols * step) / 2, mid = (cols - 1) / 2, size = step * 0.78, pad = (step - size) / 2;
  const cells = new Map();
  const put = (x, y, color, a) => { if (a > 0.01 && Math.abs(x) <= mid && y >= 0 && y < tall) cells.set(`${x},${y}`, [x, y, color, a]); };
  const [lx, ly, power] = SHAPES[shape][1]({ put, f, on, t, big: tall > 17, rows: tall });
  const dot = (x, y, color, a) => {
    g.globalAlpha = Math.min(1, a); g.fillStyle = color; g.beginPath();
    g.roundRect(left + (x + mid) * step + pad, (tall - 1 - y) * step + pad, size, size, size * 0.24); g.fill();
  };
  g.clearRect(0, 0, W, H);
  const reach = Math.min(tall, 22) * 0.42;
  if (grid) for (let y = 0; y < tall; y++) for (let x = -mid; x <= mid; x++) {
    if (cells.has(`${x},${y}`) && cells.get(`${x},${y}`)[3] > 0.5) continue;
    dot(x, y, '#fff', 0.055);
    const light = on ? power * 0.62 * Math.exp(-(((x - lx) ** 2 + (y - ly) ** 2) / reach ** 2) * 1.6) * (t % 4 === 3 ? 0.92 : 1) : 0; // nearer squares catch more light
    if (light > 0.02) dot(x, y, hot, light);
  }
  for (const c of cells.values()) dot(...c);
}

export default {
  name: 'Focus candle',
  description: 'A focus timer you can watch: a candle, hourglass, plant, moon or rocket.',
  icon: ico('<rect x="8.5" y="11" width="7" height="9.5" rx="1.5"/><path d="M12 3c2 2.3 2.3 3.6 0 5-2.3-1.4-2-2.7 0-5z"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ mins: 25, end: 0, left: 0, sound: true, shape: 'candle' }),
  mount(body, w, api) {
    const d = w.data, S = w.size, el = body.closest('.widget');
    let t = 0;
    const secs = () => (d.end ? Math.max(0, Math.ceil((d.end - Date.now()) / 1000)) : d.left || d.mins * 60);
    const v = live(body, w, api, () => {
      const now = Date.now();
      if (d.end && now >= d.end) { // the time is up, maybe while no new tab was open
        const day = dayOf(d, ymd(new Date(d.end))), just = now - d.end < 5000;
        day.n = (day.n || 0) + 1;
        d.end = d.left = 0;
        api.save();
        if (just) { if (d.sound) { try { chime(); } catch { /* no sound here */ } } setTimeout(() => ripple(v.root.querySelector('.cd-px'), GLOWS[glowOf(d)].slice(2, 4)), 0); }
      }
      const s = secs(), on = d.end > 0, n = dayOf(d).n || 0, [, g1, g2, g3, g4, card, card2] = GLOWS[glowOf(d)];
      for (const [k, x] of [['--card', card], ['--card2', card2]]) el?.style.setProperty(k, x);
      const label = on ? 'Focus' : d.left ? 'Paused' : n ? `${n} done today` : 'Focus', end = new Date(d.end);
      const time = `<div class="cd-time">${S === '2x2' ? '' : `<span>${label}</span>`}<b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b></div>`;
      const go = `<button type="button" class="ring-btn" data-a="go" aria-label="${on ? 'Pause' : 'Start'}" title="${on ? 'Pause' : 'Start'}">${I[on ? 'pause' : 'play']}</button>`;
      const pick = on ? `<p class="cd-end">Until ${clock(hhmm(end.getHours() * 60 + end.getMinutes()))}</p>` : `<div class="dw-pills cd-pick">${[15, 25, 50].map((m) => pill('mins', m, `data-m="${m}" aria-label="${m} minutes" aria-pressed="${d.mins === m}"`)).join('')}</div>`;
      const panel = (more = '') => `<div class="lit-in cd-in" style="--g1:${g1};--g2:${g2};--g3:${g3};--g4:${g4};--lit:${on ? 1 : 0.36}"><canvas class="cd-px" data-keep="px" aria-hidden="true"></canvas>${more}</div>`;
      if (S === '2x2') return panel(`<div class="cd-now">${time}${go}</div>`);
      return `${panel()}<div class="cd-side">${time}${pick}${go}</div>`;
    }, {
      go: () => { if (d.end) { d.left = Math.max(1, Math.ceil((d.end - Date.now()) / 1000)); d.end = 0; } else { d.end = Date.now() + (d.left || d.mins * 60) * 1000; d.left = 0; } setTimeout(show, 0); },
      mins: (b) => { d.mins = +b.dataset.m; d.left = 0; setTimeout(show, 0); },
    }, { every: 0.5 });
    const cv = v.root.querySelector('.cd-px');
    const show = () => paint(cv, shapeOf(d), { f: clamp(secs() / (d.mins * 60), 0, 1), on: d.end > 0, t, tall: S === '2x2' ? 15 : 21, hot: GLOWS[glowOf(d)][2] });
    const ro = new ResizeObserver(show);
    ro.observe(cv);
    let seen = false, was = false;
    const timer = setInterval(() => { // five pictures a second while it runs, none while the tab is hidden
      if (!cv.isConnected) { if (seen) { clearInterval(timer); ro.disconnect(); } return; }
      seen = true;
      const on = d.end > 0;
      if (document.hidden || (!on && !was)) return;
      was = on;
      if (!calm()) t++;
      show();
    }, 200);
  },
  settings: (w) => [
    { label: 'Show', custom: (box, changed, redraw) => {
      box.replaceChildren();
      box.classList.add('cd-shapes');
      for (const [id, [name, , glow]] of Object.entries(SHAPES)) {
        const b = document.createElement('button'), cv = document.createElement('canvas');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(shapeOf(w.data) === id));
        b.append(cv, name);
        b.addEventListener('click', () => { w.data.shape = id; delete w.data.glow; changed(); redraw(); }); // each one brings its own light
        box.append(b);
        cv.width = cv.height = 52;
        requestAnimationFrame(() => paint(cv, id, { f: { plant: 0.05, moon: 0.45, rocket: 0.7 }[id] ?? 0.7, on: true, t: 0, tall: 15, hot: GLOWS[glow][2], grid: false }));
      }
    } },
    { label: 'Light', custom: (box, changed) => {
      const ids = Object.keys(GLOWS);
      const pick = swatches(GLOWS[glowOf(w.data)][2], (c) => { w.data.glow = ids.find((id) => GLOWS[id][2] === c); changed(); }, ids.map((id) => GLOWS[id][2]));
      [...pick.children].forEach((b, i) => b.setAttribute('aria-label', GLOWS[ids[i]][0]));
      box.append(pick);
    } },
    { label: 'Runs for', stepper: { min: 5, max: 180, step: 5, unit: 'min' }, get: () => w.data.mins, set: (v) => { w.data.mins = v; w.data.left = w.data.end = 0; } },
    { label: 'Sound at the end', get: () => !!w.data.sound, set: (v) => { w.data.sound = v; } },
  ],
};
