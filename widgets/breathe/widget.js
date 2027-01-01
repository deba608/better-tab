// Breathe: a circle to breathe with.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { live, ico, pill, row } from '../../js/widget-kit.js';

const BREATHS = { calm: ['Calm', [5, 0, 5, 0]], box: ['Focus', [4, 4, 4, 4]], sleep: ['Sleep', [4, 7, 8, 0]] }; // in, hold, out, hold

export default {
  name: 'Breathe',
  description: 'A circle that grows and shrinks. Breathe with it for a minute.',
  icon: ico('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ way: 'calm' }),
  mount(body, w, api) {
    const d = w.data, S = w.size, SAY = ['In', 'Hold', 'Out', 'Hold'], way = () => (BREATHS[d.way] ? d.way : 'calm');
    let began = 0, raf = 0;
    const v = live(body, w, api, () => {
      const orb = `<button type="button" class="dw-orb" data-a="go" aria-label="${began ? 'Stop' : 'Start breathing'}"><i data-live></i><b>${began ? 'In' : 'Breathe'}</b></button>`;
      const ways = Object.entries(BREATHS).map(([k, [name, beats]]) => ({ k, name, beats: beats.filter(Boolean).join(', '), on: `data-w="${k}" aria-pressed="${way() === k}"` }));
      if (S === '2x2') return orb;
      return S === '4x2' ? `<div class="dw-two">${orb}<div class="dw-side">${ways.map((x) => row(x.name, x.beats, x.k, 'way', x.on)).join('')}</div></div>`
        : `${orb}<div class="dw-pills">${ways.map((x) => pill('way', x.name, x.on)).join('')}</div>`;
    }, {
      way: (b) => { d.way = b.dataset.w; stop(); },
      go: () => { if (began) stop(); else { began = performance.now(); raf = requestAnimationFrame(step); } },
    }, { every: 0 });
    const circle = () => v.root.querySelector('.dw-orb i');
    function stop() { began = 0; cancelAnimationFrame(raf); circle().style.scale = ''; }
    function step(t) {
      if (!v.root.isConnected || !began) return;
      const beats = BREATHS[way()][1], one = beats.reduce((a, b) => a + b), s = Math.max(0, t - began) / 1000;
      if (s >= 60 && s % one < 0.2) { stop(); v.draw(); return; } // a minute, to the end of a breath
      let at = s % one, i = 0;
      while (at >= beats[i]) { at -= beats[i]; i++; }
      const e = (1 - Math.cos((Math.PI * at) / beats[i])) / 2, say = v.root.querySelector('.dw-orb b');
      circle().style.scale = 0.5 + 0.5 * [e, 1, 1 - e, 0][i];
      if (say.textContent !== SAY[i]) say.textContent = SAY[i];
      raf = requestAnimationFrame(step);
    }
  },
  settings: (w) => [{ label: 'Rhythm', choice: Object.entries(BREATHS).map(([k, [name]]) => [k, name]), hint: 'Calm 5, 5 · Focus 4, 4, 4, 4 · Sleep 4, 7, 8', get: () => w.data.way, set: (v) => { w.data.way = v; } }],
};
