// Day ring: your day as a circle, drag on it to block time.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { uid, esc, clamp, minsOf, hhmm, nowMins, clock, live, dragOver, ico, field, row, list, listRow } from '../../js/widget-kit.js';

const span = (m) => { m = Math.max(0, Math.round(m)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
/** "Gym 5-6pm" → its name, start and end. Without times it gets the next free-looking hour. */
function readBlock(text) {
  const T = '(\\d{1,2})(?:[:.](\\d\\d))?\\s*(am|pm)?', m = text.match(new RegExp(`(?:^|\\s)(?:from\\s+)?${T}\\s*(?:-|–|to|until)\\s*${T}\\s*$`, 'i'));
  const from = hhmm(Math.ceil(nowMins() / 60) * 60), none = { name: text, from, to: hhmm(minsOf(from) + 60) };
  if (!m || +m[1] > 24 || +m[4] > 24) return none;
  const at = (h, min, ap) => ((+h % (ap ? 12 : 24)) + (ap?.toLowerCase() === 'pm' ? 12 : 0)) * 60 + (+min || 0);
  const late = !m[3] && !m[6] && +m[1] < 7 && +m[4] <= 12 ? 'pm' : undefined; // "gym 5-6" is in the evening
  const b = at(m[4], m[5], m[6] || late);
  let a = at(m[1], m[2], m[3] || m[6] || late);
  if (!m[3] && m[6] && a >= b) a = (a + 720) % 1440; // "9-1pm" starts in the morning
  const name = text.slice(0, m.index).trim() || 'New';
  return { name: name[0].toUpperCase() + name.slice(1, 40), from: hhmm(a), to: hhmm(b) };
}

export default {
  name: 'Day ring',
  description: 'Your day as one ring. Drag along it to block out time.',
  icon: ico('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v4"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ list: [] }),
  mount(body, w, api) {
    const d = w.data, S = w.size, r = 90;
    let sel = null, naming = null, drag = null;
    d.list ||= [];
    const at = (m) => { const a = ((m - 720) / 720) * Math.PI; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)]; }; // noon at the top
    const len = (b) => ((minsOf(b.to) - minsOf(b.from)) + 1440) % 1440 || 1440;
    const has = (b, m) => ((m - minsOf(b.from)) + 1440) % 1440 < len(b);
    const arc = (from, n) => { const [x, y] = at(from + 19), [X, Y] = at(from + Math.max(20, n - 19)); return `M${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 ${n - 38 > 720 ? 1 : 0} 1 ${X.toFixed(2)} ${Y.toFixed(2)}`; };
    const v = live(body, w, api, () => {
      const now = api.sample ? 700 : nowMins(), cur = d.list.findLast((b) => has(b, now)), s = d.list.find((b) => b.id === sel), [hx, hy] = at(now);
      const after = d.list.filter((b) => b !== cur).map((b) => ({ b, in: ((minsOf(b.from) - now) + 1440) % 1440 })).sort((a, b) => a.in - b.in);
      const left = cur ? len(cur) - (((now - minsOf(cur.from)) + 1440) % 1440) : after[0]?.in ?? 1440;
      const mid = drag?.n >= 15 ? `<b>${span(drag.n)}</b><span>${clock(hhmm(drag.from))} to ${clock(hhmm(drag.from + drag.n))}</span>`
        : naming ? field('name', 'Name it')
          : s ? `<b>${esc(s.name)}</b><span>${clock(s.from)} to ${clock(s.to)}</span><button type="button" class="dw-link" data-a="del">Remove</button>`
            : !d.list.length ? '<b>Your day</b><span>Drag the ring</span>'
              : `<b>${esc(cur?.name || 'Free')}</b><span>${span(left)}${cur ? ' left' : ''}</span>`;
      const ring = `<div class="dw-ring"><svg data-nodrag viewBox="0 0 200 200" role="img" aria-label="Your day"><circle class="base" cx="100" cy="100" r="${r}"/>${d.list.map((b) => `<path class="${b === cur ? 'now' : ''} ${b.id === sel ? 'sel' : ''}" d="${arc(minsOf(b.from), len(b))}"/>`).join('')}${drag?.n >= 15 ? `<path class="now" d="${arc(drag.from, drag.n)}"/>` : ''}<circle class="hand" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="5"/></svg><div class="dw-mid">${mid}</div></div>`;
      if (S !== '4x2') return ring;
      return `<div class="dw-two">${ring}<div class="dw-side">${after.length ? list(after.map(({ b }) => row(b.name, clock(b.from), b.id)).join('')) : '<div class="dw-none"><p>Drag along the ring to block out time</p></div>'}</div></div>`;
    }, {
      name: (text) => { const b = d.list.find((x) => x.id === naming); if (b) b.name = text; naming = null; },
      del: () => { d.list = d.list.filter((b) => b.id !== sel); sel = null; },
    });
    v.root.addEventListener('focusout', (e) => { // left without pressing Enter
      const t = e.target.closest('.dw-mid form') && e.target.value.trim();
      if (!naming || t === null || t === undefined || !e.target.closest('.dw-mid form')) return;
      const b = d.list.find((x) => x.id === naming);
      if (b && t) { b.name = t; api.save(); }
      naming = null;
      setTimeout(() => { if (v.root.isConnected) v.draw(); }, 0);
    });
    const mins = (x, y) => Math.round((((Math.atan2(x - 0.5, 0.5 - y) / Math.PI) * 720 + 720 + 1440) % 1440) / 15) * 15;
    dragOver(v.root, '.dw-ring svg', (x, y, end) => {
      const m = mins(x, y);
      if (!drag) drag = { a: m, prev: m, turn: 0, from: m, n: 0 };
      let step = m - drag.prev; if (step > 720) step -= 1440; if (step < -720) step += 1440;
      drag.turn = clamp(drag.turn + step, -1200, 1200);
      drag.prev = m;
      drag.from = (drag.turn < 0 ? drag.a + drag.turn + 1440 : drag.a) % 1440;
      drag.n = Math.abs(drag.turn);
      if (end) {
        const g = drag;
        drag = null;
        if (g.n >= 15) {
          naming = uid(); sel = null;
          d.list.push({ id: naming, name: 'New', from: hhmm(g.from), to: hhmm(g.from + g.n) });
          api.save(); v.draw();
          v.root.querySelector('.dw-mid input')?.focus();
          return;
        }
        const hit = d.list.findLast((b) => has(b, g.a));
        sel = hit && hit.id !== sel ? hit.id : null;
      }
      v.draw();
    });
  },
  settings: (w) => [listRow(w, 'Your day', 'list', {
    hint: 'Gym 5:30-6:30pm', read: readBlock, max: 24,
    line: (b) => `${clock(b.from)} to ${clock(b.to)}`,
    fields: [['from', 'From', 'time'], ['to', 'To', 'time']],
  })],
};
