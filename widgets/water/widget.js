// Water: a glass for each one of your goal. The next one fills when you drink, and a full one can be pressed to take it back.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css. The planner draws the same glasses (js/planner-cards.js).
import { clamp, dayOf, uid, live, calm, I, ico, cap, ripple, numberRow } from '../../js/widget-kit.js';

const BLUES = ['#2f9fe8', '#8fd3ff', '#ffffff', '#1267b8'];
const SHAPE = 'M6.4 2h35.2a4.4 4.4 0 0 1 4.38 4.83l-4.6 50.6A5 5 0 0 1 36.4 62H11.6a5 5 0 0 1-4.98-4.57L2.02 6.83A4.4 4.4 0 0 1 6.4 2z';
const INSIDE = 'M7.1 5h33.8a1.9 1.9 0 0 1 1.89 2.07L38.8 50.9A3.4 3.4 0 0 1 35.4 54H12.6a3.4 3.4 0 0 1-3.4-3.1L5.21 7.07A1.9 1.9 0 0 1 7.1 5z';
const TOP = 9, FLOOR = 56; // where the surface is in a full glass, and below its floor

/** What's been drunk today, in ml. */
export const drunk = (d) => (dayOf(d).log || []).reduce((a, b) => a + b, 0);
/** "1,250" or "800". */
export const amount = (ml) => Math.round(ml).toLocaleString();
/** Pressing glass i: an empty one is filled, with those before it; an earlier full one takes the water back to it; the last full one is emptied. The log stays a list of what was poured. */
export function pressGlass(d, i) {
  const log = dayOf(d).log ||= [], ml = drunk(d);
  if (ml < (i + 1) * d.ml) { log.push((i + 1) * d.ml - ml); return; }
  const to = (i + 1) * d.ml === ml ? i * d.ml : (i + 1) * d.ml;
  for (let off = ml - to; off > 0 && log.length;) { const last = log.pop(); if (last > off) log.push(last - off); off -= last; }
}

/** How many side by side, so that k glasses are as big as they can be in a space of w by h. Full rows look best, so gaps in the last one count against it. */
function across(k, w, h) {
  let best = 1, size = 0;
  for (let c = 1; c <= k; c++) { const s = Math.min(w / c, (h / Math.ceil(k / c)) * 0.8) * (1 - ((Math.ceil(k / c) * c - k) / c) * 0.3); if (s > size + 0.01) { size = s; best = c; } }
  return best;
}
const colours = (id) => `<defs><clipPath id="${id}c"><path d="${INSIDE}"/></clipPath>
  <linearGradient id="${id}w" x2="0" y2="1"><stop class="wg-c1"/><stop class="wg-c2" offset="1"/></linearGradient>
  <linearGradient id="${id}h" x2="0" y2="1"><stop class="wg-h1"/><stop class="wg-h2" offset=".22"/><stop class="wg-h3" offset="1"/></linearGradient>
  <radialGradient id="${id}s"><stop class="wg-s"/><stop class="wg-s" offset="1" style="stop-opacity:0"/></radialGradient></defs>`;

/** The glasses. id: whose they are, for their colours. w, h: the shape of the space they're in. */
export function glasses(d, id, w, h, act = 'cup') {
  const k = clamp(Math.ceil(d.goal || 1), 1, 40), n = drunk(d) / d.ml, c = across(k, w, h);
  return `<div class="wg" style="--cn:${c};--rn:${Math.ceil(k / c)}"><div>${Array.from({ length: k }, (_, i) => {
    const f = clamp(n - i, 0, 1), say = f < 1 ? 'Fill this glass' : n === i + 1 ? 'Empty this glass' : `Go back to ${i + 1} ${i ? 'glasses' : 'glass'}`;
    return `<button type="button" class="wg-b${f ? ' on' : ''}" data-a="${act}" data-n="${i}" aria-label="Glass ${i + 1}: ${say.toLowerCase()}" title="${say}"><svg viewBox="0 0 48 66" aria-hidden="true">${i ? '' : colours(id)}
      <path class="wg-lip" d="${SHAPE}"/><path d="${SHAPE}" fill="url(#${id}h)"/>
      <g class="wg-g"><ellipse cx="24" cy="63" rx="25" ry="7" fill="url(#${id}s)"/><path class="wg-rim" d="${SHAPE}"/><path class="wg-in" d="${INSIDE}"/>
        <g clip-path="url(#${id}c)"><g class="wg-w" style="transform:translateY(${(FLOOR - f * (FLOOR - TOP)).toFixed(1)}px)"><g class="wg-r"><path d="M-12 0H60V70H-12z" fill="url(#${id}w)"/><ellipse class="wg-top" cx="24" cy="0" rx="20" ry="2.2"/></g><g class="wg-o"><circle cx="14" cy="13" r="2.6"/><circle cx="18.5" cy="8" r="1.3"/><circle cx="18" cy="18" r="1.1"/></g></g><path class="wg-dim" d="M37 0H48V60H32.5z"/></g></g></svg></button>`;
  }).join('')}</div></div>`;
}
/** The water in the glasses that got some rocks, and its bubbles rise. was: how much there was before, in ml. */
export function slosh(root, d, was) {
  if (calm() || !root) return;
  const from = Math.floor(was / d.ml), to = Math.ceil(drunk(d) / d.ml), at = root.querySelectorAll('.wg-b');
  for (let i = from; i < Math.min(to, at.length); i++) {
    const delay = (i - from) * 90;
    at[i].querySelector('.wg-r').animate([0, -9, 7, -4.5, 2.5, 0].map((a) => ({ transform: `rotate(${a}deg)`, easing: 'ease-in-out' })), { duration: 1500, delay });
    at[i].querySelector('.wg-o').animate([{ transform: 'translateY(26px)', opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'none', opacity: 1 }], { duration: 1300, delay, fill: 'backwards', easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
}

const BOTTLE = ico('<path d="M10 3.5h4v3l1.6 2.3a3 3 0 0 1 .5 1.7V19a1.5 1.5 0 0 1-1.5 1.5H9.4A1.5 1.5 0 0 1 7.9 19v-8.5a3 3 0 0 1 .5-1.7L10 6.5zM8 13h8"/>');
const SPACE = { '2x2': [80, 36], '4x2': [104, 78], '2x4': [78, 100], '4x4': [188, 118] };

export default {
  name: 'Water',
  description: 'Fill a glass each time you drink.',
  icon: ico('<path d="M6 3.5h12l-1.4 15.3a2 2 0 0 1-2 1.7H9.4a2 2 0 0 1-2-1.7z"/><path d="M6.8 11c2-1.2 3.5 1 5.2 0s3.2 1 5.2 0"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ goal: 8, ml: 250, bottle: 500, days: {} }), // a glass and a bottle, in ml
  mount(body, w, api) {
    const d = w.data, S = w.size, id = 'g' + uid(), goal = () => d.goal * d.ml;
    let was = 0;
    const v = live(body, w, api, () => {
      const ml = drunk(d), text = amount(ml), n = +(ml / d.ml).toFixed(1);
      return `${glasses(d, id, ...SPACE[S])}<div class="wa-foot"><div class="wa-now">${cap(ml < goal() ? 'Today' : S === '2x2' ? 'Done' : 'Goal reached')}<b class="n${Math.min(6, text.length)}">${text}<i>ml</i></b>${S === '2x2' ? '' : `<span>${n} of ${d.goal} glasses</span>`}</div>
        <div class="wa-bt"><button type="button" class="wa-add soft" data-a="back" aria-label="Remove the last one" title="Remove the last one" ${dayOf(d).log?.length ? '' : 'disabled'}>${I.undo}</button><button type="button" class="wa-add soft" data-a="bottle" aria-label="Add a bottle, ${d.bottle} ml" title="Add a bottle">${BOTTLE}</button><button type="button" class="wa-add" data-a="glass" aria-label="Add a glass" title="Add a glass">${I.plus}</button></div></div>`;
    }, { glass: () => change(() => dayOf(d).log.push(d.ml)), bottle: () => change(() => dayOf(d).log.push(d.bottle)), back: () => change(() => dayOf(d).log.pop()), cup: (b) => change(() => pressGlass(d, +b.dataset.n)) }, { every: 0 });
    function change(fn) {
      dayOf(d).log ||= []; was = drunk(d); fn();
      const before = was;
      requestAnimationFrame(() => slosh(v.root, d, before));
      if (was < goal() && drunk(d) >= goal()) ripple(v.root.querySelector('.wa-add:last-child'), BLUES);
    }
  },
  settings: (w) => [
    numberRow('Glasses a day', w.data, 'goal', undefined, { min: 1, max: 20 }),
    numberRow('One glass, in ml', w.data, 'ml', undefined, { min: 50, max: 1000, step: 10 }),
    numberRow('One bottle, in ml', w.data, 'bottle', undefined, { min: 100, max: 3000, step: 50 }),
    { actions: [{ label: 'Undo last drink', disabled: () => !dayOf(w.data).log?.length, run: () => { dayOf(w.data).log?.pop(); } }] },
  ],
};
