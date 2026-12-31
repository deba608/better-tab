// Eye break: two eyes that watch your mouse and get sleepy when it's time for a rest.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { clamp, live, ico, cap, pill } from '../../js/widget-kit.js';

export default {
  name: 'Eye break',
  description: 'It watches your mouse and gets sleepy when your eyes need a rest.',
  icon: ico('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2'],
  create: () => ({ every: 20, last: Date.now() }),
  mount(body, w, api) {
    const d = w.data;
    let rest = 0;
    if (!d.last || Date.now() - d.last > 3 * 3600000) { d.last = Date.now(); api.save(); } // back after a while: your eyes have had their break
    const v = live(body, w, api, () => {
      const f = clamp((Date.now() - d.last) / (d.every * 60000), 0, 1), left = rest ? Math.max(0, Math.ceil((rest - Date.now()) / 1000)) : 0;
      if (rest && !left) { rest = 0; d.last = Date.now(); api.save(); return eyes(0, `Break in ${d.every} min`); }
      return eyes(left ? 1 : f >= 1 ? 0.7 : f > 0.6 ? (f - 0.6) * 1.2 : 0, left ? `Look far away, ${left}` : f >= 1 ? '' : `Break in ${Math.ceil((1 - f) * d.every)} min`);
    }, { rest: () => { rest = Date.now() + 20000; } }, { every: 1 });
    function eyes(lid, text) {
      return `<div class="dw-eyes" style="--lid:${lid.toFixed(2)}">${'<span><i data-live></i><s></s></span>'.repeat(2)}</div>${text ? cap(text) : pill('rest', 'Rest 20 seconds', 'aria-pressed="true"')}`;
    }
    const look = (e) => {
      if (!v.root.isConnected) return removeEventListener('pointermove', look);
      for (const s of v.root.querySelectorAll('.dw-eyes span')) {
        const r = s.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, n = Math.min(1, Math.hypot(x, y) / 160), a = Math.atan2(y, x);
        s.firstChild.style.translate = `${Math.cos(a) * n * 50}% ${Math.sin(a) * n * 50}%`;
      }
    };
    addEventListener('pointermove', look, { passive: true });
  },
  settings: (w) => [{ label: 'Break every', choice: [[20, '20 min'], [30, '30 min'], [45, '45 min']], get: () => w.data.every, set: (v) => { w.data.every = v; } }],
};

/** What the Add screen's preview shows. */
export const sample = () => ({ data: { last: Date.now() - 6 * 60000 } });
