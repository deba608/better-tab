// Water: a tumbler that fills up as you drink. The water rocks when some is poured.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { clamp, dayOf, uid, live, calm, I, ico, big, cap, pill, confetti, numberRow } from '../../js/widget-kit.js';

const FULL = 30, DRY = 125; // where the surface is in a full glass, and the inside of its floor
const OUT = 'M13 14L21.6 128Q23 142.5 60 142.5T98.4 128L107 14', IN = 'M16.4 14L24.6 119Q25.6 129 60 129T95.4 119L103.6 14'; // the outside and the inside
const wide = (y) => 43.6 - ((y - 14) / 105) * 8.2; // half the inside, at that height

/** The glass. y: where the surface is. id: its colours are its own, so another one going away can't take them along. */
const tumbler = (id, y, empty) => `<svg viewBox="0 0 120 152" aria-hidden="true"><defs>
  <clipPath id="${id}c"><path d="${IN}V-20H16.4z"/></clipPath>
  <linearGradient id="${id}w" gradientUnits="userSpaceOnUse" x2="0" y2="100"><stop class="wa-c1"/><stop class="wa-c2" offset=".45"/><stop class="wa-c3" offset="1"/></linearGradient>
  <linearGradient id="${id}t" x2="1" y2=".25"><stop class="wa-t1"/><stop class="wa-t2" offset="1"/></linearGradient>
  <linearGradient id="${id}e" gradientUnits="userSpaceOnUse" x1="17" x2="103"><stop class="wa-e"/><stop class="wa-e0" offset=".2"/><stop class="wa-e0" offset=".76"/><stop class="wa-e" offset="1"/></linearGradient>
  <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="13" x2="107"><stop class="wa-g1"/><stop class="wa-g2" offset=".09"/><stop class="wa-g3" offset=".3"/><stop class="wa-g3" offset=".72"/><stop class="wa-g2" offset=".92"/><stop class="wa-g1" offset="1"/></linearGradient>
  <linearGradient id="${id}s" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="${id}l"><stop stop-color="#d6f6ff" stop-opacity=".5"/><stop offset="1" stop-color="#9fe2ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}f"><stop class="wa-f"/><stop class="wa-f" offset=".45" style="stop-opacity:.2"/><stop class="wa-f" offset="1" style="stop-opacity:0"/></radialGradient></defs>
  <ellipse cx="64" cy="143" rx="54" ry="8" fill="url(#${id}f)"/>
  <path d="${OUT}z" fill="url(#${id}g)"/>
  <ellipse cx="60" cy="14" rx="43.8" ry="5.6" class="wa-mouth"/>
  <g clip-path="url(#${id}c)"><g class="wa-lvl" style="transform:translateY(${y.toFixed(1)}px)"><g class="wa-rock"><g class="wa-idle${empty ? ' none' : ''}">
    <path d="M-20 0H140V160H-20z" fill="url(#${id}w)"/><path d="M-20 0H140V160H-20z" fill="url(#${id}e)"/>
    <ellipse cx="60" cy="0" class="wa-top" style="rx:${wide(y).toFixed(1)}px" ry="6.4" fill="url(#${id}t)"/></g></g></g>
    <ellipse cx="66" cy="122" rx="34" ry="15" fill="url(#${id}l)" class="wa-lit${empty ? ' none' : ''}"/></g>
  <path d="M25.4 124.5Q29 130.5 60 130.5T94.6 124.5" class="wa-floor"/><path d="M36 138.6Q46 140 60 140T84 138.6" class="wa-foot"/>
  <path d="M24 27Q26 25.5 28.6 27.6L34 105Q33.5 109 31 107z" fill="url(#${id}s)"/><path d="M95.5 30L90 101" class="wa-thin"/>
  <path d="M13 14L21.6 128Q23 142.5 60 142.5T98.4 128L107 14" class="wa-side"/>
  <ellipse cx="60" cy="14" rx="47" ry="7.5" class="wa-rim out"/><ellipse cx="60" cy="14" rx="45.4" ry="6.5" class="wa-rim"/></svg>`;

export default {
  name: 'Water',
  description: 'Fill the glass as you drink.',
  icon: ico('<path d="M6 3.5h12l-1.4 15.3a2 2 0 0 1-2 1.7H9.4a2 2 0 0 1-2-1.7z"/><path d="M6.8 11c2-1.2 3.5 1 5.2 0s3.2 1 5.2 0"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ goal: 8, ml: 250, bottle: 500, days: {} }), // a glass and a bottle, in ml
  mount(body, w, api) {
    const d = w.data, S = w.size, id = 'g' + uid();
    const log = () => dayOf(d).log ||= [], ml = () => log().reduce((a, b) => a + b, 0), goal = () => d.goal * d.ml;
    const l = (x) => `${+(x / 1000).toFixed(2)} L`, level = () => DRY - clamp(ml() / goal(), 0, 1) * (DRY - FULL);
    const v = live(body, w, api, () => {
      const n = +(ml() / d.ml).toFixed(1), none = !ml();
      const glass = `<button type="button" class="wa-glass" data-a="glass" aria-label="Add a glass of water" title="Add a glass">${tumbler(id, none ? DRY + 12 : level(), none)}</button>`;
      if (S === '2x2') return `<div class="wa-num"><b class="n${Math.min(4, String(n).length)}">${n}</b><span>of ${d.goal}</span></div>${glass}`;
      const now = `<div class="wa-now">${big(n, `of ${d.goal}${S === '2x4' ? '' : ' glasses'}`)}${cap(ml() >= goal() ? 'Goal reached' : `${l(ml())} of ${l(goal())}`)}
        <div class="wa-bt">${pill('glass', `${I.plus}Glass`, 'aria-label="Add a glass"')}${pill('bottle', `${I.plus}Bottle`, 'aria-label="Add a bottle"')}<button type="button" class="wa-undo" data-a="undo" title="Undo" aria-label="Undo" ${log().length ? '' : 'disabled'}>${I.undo}</button></div></div>`;
      return `${S === '4x2' ? '' : '<div class="dw-top"><span class="dw-t">Water</span></div>'}<div class="wa-main">${glass}${now}</div>`;
    }, { glass: () => pour(d.ml), bottle: () => pour(d.bottle), undo() { log().pop(); rock(0.5); } }, { every: 0 });
    function rock(k = 1) {
      if (calm()) return;
      v.root.querySelector('.wa-rock').animate([0, -5, 4, -2.8, 1.8, -0.9, 0].map((a) => ({ transform: `rotate(${a * k}deg)`, easing: 'ease-in-out' })), { duration: 2100 });
    }
    function pour(n) {
      const was = ml(); log().push(n);
      rock();
      if (was < goal() && ml() >= goal()) confetti(v.root.querySelector('.wa-glass'), ['#2f9fe8', '#8fd3ff', '#ffffff', '#1267b8']);
    }
  },
  settings: (w) => [
    numberRow('Glasses a day', w.data, 'goal', undefined, { min: 1, max: 20 }),
    numberRow('One glass, in ml', w.data, 'ml', undefined, { min: 50, max: 1000, step: 10 }),
    numberRow('One bottle, in ml', w.data, 'bottle', undefined, { min: 100, max: 3000, step: 50 }),
    { actions: [{ label: 'Undo last drink', disabled: () => !dayOf(w.data).log?.length, run: () => { dayOf(w.data).log?.pop(); } }] },
  ],
};
