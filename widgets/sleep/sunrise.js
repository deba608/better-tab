// The sun that gets as far out of bed as you slept. The Sleep widget and the planner's sleep cards draw it with this.
// sunrise(inside) gives the HTML, rise(el, night) moves the sun there, pullSun() lets you pull it. Look: widget.css.
import { clamp, calm } from '../../js/widget-kit.js';

export const LO = 3, HI = 11; // the hours you can log
const R = 92; // the sun, in what its face is drawn in
const mix = (a, b, f) => a + (b - a) * f, ease = (q) => q * q * (3 - 2 * q), held = (x) => clamp(x, 0, 1);

/** 0 to 1: how rested you are. Four hours short of your goal is as tired as it gets. */
const restOf = (h, goal) => held((h - goal + 4) / 4);
export const sleptAs = (h, goal) => (h < goal - 2 ? 'Rough night' : h < goal - 0.5 ? 'A bit short' : h <= goal + 1.5 && !(h >= 10 && h > goal + 0.5) ? 'Slept well' : h >= 10 ? 'Overslept' : 'Slept in');

/* ---------------- colours ----------------
   Mixed the way the eye sees them (oklab), so there's no grey between the night's and the morning's. */
const lab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
// [after a bad night, in between, after a good one]
const C = Object.fromEntries(Object.entries({
  'sr-s1': ['#1d2147', '#6a5a9c', '#58b4f5'], 'sr-s2': ['#5a4478', '#f0977f', '#bfe6ff'], 'sr-s3': ['#9a6285', '#ffc59b', '#ffe9c2'], // sky, from the top
  'sr-c1': ['#8a6c8c', '#ff8f6b', '#ffd257'], 'sr-c2': ['#c98f93', '#ffc08e', '#fff0b0'], // sun: edge, middle
  'sr-face': ['#3c2a48', '#6b2a24', '#7d4208'],
}).map(([k, v]) => [k, v.map(lab)]));
const colour = (l, q) => { const p = q * (l.length - 1), i = Math.min(l.length - 2, Math.floor(p)); return `oklab(${l[i].map((v, n) => mix(v, l[i + 1][n], p - i).toFixed(4)).join(' ')})`; };

/* ---------------- drawing ---------------- */
const STARS = [[9, 20, 2], [21, 52, 1.5], [33, 12, 2.5], [44, 38, 1.5], [57, 16, 1.5], [70, 46, 2], [82, 14, 2.5], [93, 40, 1.5]];
let n = 0;
/** inside: what's on top of it, the frosted glass in front (.sr-glass) and words in the sky. */
export function sunrise(inside, cls = '') {
  const id = `sr${++n}`;
  return `<div class="sr ${cls}" data-live data-grab><div class="sr-sky" data-keep="sky" aria-hidden="true">${STARS.map(([x, y, z], i) => `<i style="left:${x}%;top:${y}%;--z:${z}px;--i:${i}"></i>`).join('')}<div class="sr-halo"></div>
    <div class="sr-up"><div class="sr-ball"><svg viewBox="-92 -92 184 184"><clipPath id="${id}a"><path/></clipPath><clipPath id="${id}b"><path/></clipPath>
      <g class="sr-chk"><ellipse cx="-52" rx="12" ry="7.5"/><ellipse cx="52" rx="12" ry="7.5"/></g><g class="sr-eyes"><g><ellipse clip-path="url(#${id}a)"/><path/></g><g><ellipse clip-path="url(#${id}b)"/><path/></g></g><path class="sr-mouth"/></svg></div></div>
    <div class="sr-low"><div class="sr-soft"></div></div></div>${inside}</div>`;
}
/** The sun's own place, to pull at. Goes first inside sunrise(), so it stays the same one when words come and go. */
export const handle = (h, goal, told) => `<div class="sr-pull" data-nodrag role="slider" tabindex="0" aria-orientation="vertical" aria-label="Hours slept" aria-valuemin="${LO}" aria-valuemax="${HI}" aria-valuenow="${h}" aria-valuetext="${told ? `${+h.toFixed(2)} hours, ${sleptAs(h, goal)}` : 'Not logged yet'}" title="Pull the sun up or down"></div>`;

/** A bar for each night: [{ h, now, title, day }], day: the letter under it. */
export const week = (l) => `<div class="sr-week">${l.map(({ h, now, title, day }) => `<i class="${now ? 'now' : ''}" title="${title}"><u style="--f:${h ? clamp((h - 2.5) / 7, 0.12, 1).toFixed(3) : 0}"></u>${day ? `<small>${day}</small>` : ''}</i>`).join('')}</div>`;

const suns = new WeakMap();
/** s.q: how rested, s.x: how far past the goal, s.z: asleep because nothing's logged yet, lid: 0 to 1 while it blinks. */
function paint(el, s, lid = 0) {
  const { q, x, z } = s, e = ease(q), put = (k, v) => el.style.setProperty(`--${k}`, v), f = (v) => v.toFixed(2);
  for (const k in C) put(k, colour(C[k], q));
  put('sr-y', (mix(0.28, -0.86, e) - x * 0.1).toFixed(4));
  put('sr-q', q.toFixed(3));
const night = q < 0.42;
  // Kept in its style, not in classes: drawing the card again leaves that alone, so nothing flashes.
  put('sr-night', night ? 1 : 0); put('sr-ink', night ? '#fff' : q < 0.74 ? '#4a1d28' : '#17395a'); put('sr-top', q < 0.74 ? '#fff' : '#123a5c'); // the words on the glass, and in the sky
  put('sr-t', performance.now() - s.born > 300 ? 1 : 0); put('sr-cur', s.held ? 'grabbing' : ''); put('sr-ring', s.hand ? '0' : '');

  const ey = -R * mix(0.52, 0.12, e), rx = mix(10, 7.5, q), ry = rx * 1.3, heavy = mix(0.62, 0, held(q * 1.25)), shut = Math.max(heavy * 0.95, lid), y = mix(-ry - 1, ry * 0.95, shut), tilt = mix(3.4, 0, q);
  const svg = s.svg ||= el.querySelector('.sr-ball svg'), eyes = s.eyes ||= [...svg.querySelectorAll('.sr-eyes > g')], lids = s.lids ||= [...svg.querySelectorAll('clipPath path')];
  eyes.forEach((g, i) => {
    const m = i ? 1 : -1, t = m * tilt, [ball, line] = g.children;
    g.setAttribute('transform', `translate(${f(m * R * 0.32)} ${f(ey)})`);
    ball.setAttribute('rx', f(rx)); ball.setAttribute('ry', f(ry));
    lids[i].setAttribute('d', `M-20 ${f(y - t * 1.5)}L20 ${f(y + t * 1.5)}V30H-20z`);
    if (s.pose) { ball.style.opacity = 0; line.style.opacity = 1; line.setAttribute('stroke-width', 5.6); line.setAttribute('d', s.pose === 'glad' ? 'M-12 3Q0 -11 12 3' : 'M-12 -2Q0 9 12 -2'); return; }
    ball.style.opacity = 1; line.style.opacity = held(Math.max(heavy, lid) * 5); line.setAttribute('stroke-width', 5);
    line.setAttribute('d', `M-13.5 ${f(y - t)}L13.5 ${f(y + t)}`);
  });
  const mouth = s.mouth ||= svg.querySelector('.sr-mouth'), up = mix(mix(-6, 13, q), 5, z) + x * 5, w = 11 + x * 2;
  mouth.setAttribute('d', `M${-w} ${f(ey + 26)}Q0 ${f(ey + 26 + up)} ${w} ${f(ey + 26)}${x > 0.5 ? 'z' : ''}`);
  mouth.style.fill = x > 0.5 ? 'currentColor' : 'none';
  const cheeks = s.cheeks ||= svg.querySelector('.sr-chk');
  cheeks.setAttribute('transform', `translate(0 ${f(ey + 20)})`); cheeks.style.opacity = (Math.max(held(q * 1.4 - 0.5), z * 0.6) * 0.35).toFixed(3);
}

/** Its eyes: happy arcs after a good night, closed while it waits for you. Changed behind a blink. */
const poseOf = (s) => (s.ask ? 'asleep' : s.q > 0.97 ? 'glad' : '');

function run(el, s) {
  if (s.on) return;
  s.on = true; let was = 0;
  const step = (now) => {
    if (!el.isConnected) { s.on = false; clearTimeout(s.nap); return; }
    const dt = Math.min(0.05, was ? (now - was) / 1000 : 0.016); was = now;
    const k = 1 - Math.exp(-dt * 11);
    let moving = false;
    for (const [a, to] of [['q', s.toQ], ['x', s.toX], ['z', s.ask ? 1 : 0]]) { const d = to - s[a]; if (Math.abs(d) < 0.002) s[a] = to; else { s[a] += d * k; moving = true; } }
    if (poseOf(s) !== s.pose && !s.blink) s.blink = now;
    let lid = 0;
    if (s.blink) {
      const f = (now - s.blink) / mix(760, 190, s.q); // a tired one can hardly lift them again
      lid = Math.max(0, 1 - Math.abs(f - 0.4) / 0.4);
      if (f > 0.4) s.pose = poseOf(s);
      if (f >= 1) s.blink = 0;
    }
    paint(el, s, lid);
    if (moving || s.blink) requestAnimationFrame(step); else { s.on = false; nap(el, s); }
  };
  requestAnimationFrame(step);
}
/** Blinks now and then, for as long as it's there. */
function nap(el, s) {
  clearTimeout(s.nap);
  s.nap = setTimeout(() => { if (el.isConnected && !document.hidden) { if (!s.pose) s.blink = performance.now(); run(el, s); } else if (el.isConnected) nap(el, s); }, 2600 + Math.random() * 3200);
}

/** el: a .sr. h: hours slept, or null when nothing's logged. A new one is in its place at once: it only moves when the hours change. */
export function rise(el, { h, goal }) {
  if (!el) return;
  const ask = h == null, toQ = ask ? 0.34 : restOf(h, goal), toX = ask ? 0 : held((h - goal) / 3);
  let s = suns.get(el);
  if (!s) {
    s = { q: toQ, x: toX, z: ask ? 1 : 0, ask, born: performance.now() }; s.pose = poseOf(s);
    suns.set(el, s);
  }
  Object.assign(s, { ask, toQ, toX });
  if (calm()) { Object.assign(s, { q: toQ, x: toX, z: ask ? 1 : 0 }); s.pose = poseOf(s); paint(el, s); return; }
  if (!s.on) paint(el, s);
  clearTimeout(s.nap); run(el, s);
}

/**
 * Lets you pull the sun in root, or move it with the arrow keys. get(): the hours now, null when not logged.
 * set(hours, done): while pulling, and with done when it's let go. within: only suns in this, when there are more.
 */
export function pullSun(root, get, goal, set, within = '') {
  const snap = (h) => clamp(Math.round(h * 4) / 4, LO, HI);
  root.addEventListener('pointerdown', (e) => {
    const at = e.target.closest?.(`${within} .sr-pull`), el = at?.closest('.sr');
    if (!at || e.button) return;
    const s = suns.get(el) || {}; s.hand = s.held = true; if (s.svg) paint(el, s); // by hand: no focus ring
    e.preventDefault(); at.focus({ preventScroll: true });
    // Asleep it lies low, so that's where the hours start.
    const from = get(at) ?? goal(at) - 2.7, per = (HI - LO) / (el.getBoundingClientRect().height * 0.62);
    let now = null;
    const go = (ev) => { if (ev.pointerId !== e.pointerId) return; const h = snap(from - (ev.clientY - e.clientY) * per); if (now == null ? Math.abs(ev.clientY - e.clientY) < 3 : h === now) return; now = h; set(h, false, at); };
    const up = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', go); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      s.held = false; if (s.svg) paint(el, s);
      if (now != null) set(now, true, at);
    };
    addEventListener('pointermove', go); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  root.addEventListener('keydown', (e) => {
    const by = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25 }[e.key], at = e.target.closest?.(`${within} .sr-pull`);
    if (!by || !at) return;
    e.preventDefault(); e.stopPropagation();
    const el = at.closest('.sr'), s = suns.get(el); if (s) { s.hand = false; paint(el, s); }
    const h = get(at); set(snap(h == null ? goal(at) : h + by), true, at);
  });
}
