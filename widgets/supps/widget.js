// Supplements: a little pill for each one. Tap it when you take it.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { esc, clamp, range, calm, minsOf, hhmm, clock, nowMins, dayOf, lastDays, ymd, addDays, live, I, ico, gloss, nothing, confetti, listRow, swatches, COLORS } from '../../js/widget-kit.js';

const face = (x, y, s, happy) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="rgba(20,20,30,.78)" stroke-width="1.5" stroke-linecap="round">${happy
  ? '<path d="M-5.6 0q1.6-2.4 3.2 0M2.4 0q1.6-2.4 3.2 0M-2.2 2.6q2.2 2.6 4.4 0"/>'
  : '<path d="M-4-.6v.2M4-.6v.2" stroke-width="2.4"/><path d="M-1.6 2.4q1.6 1.5 3.2 0"/>'}</g>`;
const shine = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>`;
const SHAPES = [['capsule', 'Capsule'], ['softgel', 'Softgel'], ['tablet', 'Tablet'], ['gummy', 'Gummy'], ['drops', 'Drops'], ['powder', 'Powder']];
/** A supplement with a little face. It smiles with its eyes closed once it's taken. */
export function pillOf(shape, color, happy = false) {
  const g = gloss(color), b = gloss(color, 'body');
  const art = {
    capsule: () => `<g transform="rotate(38 24 24)"><path d="M14 24V15a10 10 0 0 1 20 0v9z" fill="${gloss('#ffffff', 'body')}"/><path d="M14 23h20v10a10 10 0 0 1-20 0z" fill="${g}"/>${shine('M18 14.5v7')}</g>${face(20.5, 28.5, 0.82, happy)}`,
    softgel: () => `<ellipse cx="24" cy="25" rx="18" ry="13" transform="rotate(-18 24 25)" fill="${g}"/>${shine('M13 22q3.5-5.5 10-7')}${face(25, 27, 1, happy)}`,
    tablet: () => `<circle cx="24" cy="26" r="16" fill="${b}"/><circle cx="24" cy="23.5" r="16" fill="${g}"/><path d="M11 16.5q26-1 26 0" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" fill="none"/>${face(24, 25, 1.1, happy)}`,
    gummy: () => `<g fill="${g}"><circle cx="15" cy="11" r="5"/><circle cx="33" cy="11" r="5"/><circle cx="11" cy="29" r="4.5"/><circle cx="37" cy="29" r="4.5"/><circle cx="16" cy="40" r="5"/><circle cx="32" cy="40" r="5"/><ellipse cx="24" cy="33" rx="12" ry="11"/><circle cx="24" cy="18" r="11.5"/></g>${shine('M16.5 14q2-3.5 5.5-4')}${face(24, 18.5, 1, happy)}`,
    drops: () => `<path d="M24 4c6 9 13 15 13 24a13 13 0 0 1-26 0C11 19 18 13 24 4z" fill="${g}"/>${shine('M16 27q0-5 4-10')}${face(24.5, 29, 1.05, happy)}`,
    powder: () => `<path d="M9 16h30l-2.5 23a4 4 0 0 1-4 3.5h-17a4 4 0 0 1-4-3.5z" fill="${b}"/><rect x="7" y="7" width="34" height="10" rx="4" fill="${gloss('#ffffff', 'body')}"/>${shine('M14 21l1.2 12')}${face(24.5, 29, 1.1, happy)}`,
  }[shape] || plain;
  return `<svg class="su-pill" viewBox="0 0 48 48" aria-hidden="true">${art()}</svg>`;
  function plain() { return `<circle cx="24" cy="24" r="16" fill="${g}"/>${face(24, 25, 1, happy)}`; }
}

/** The shapes to pick from in Settings, drawn in the supplement's own colour. */
function shapes(s, set) {
  const box = document.createElement('div');
  box.className = 'su-shapes';
  box.setAttribute('role', 'radiogroup');
  box.setAttribute('aria-label', 'Shape');
  for (const [id, name] of SHAPES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = name;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', name);
    b.setAttribute('aria-checked', String(s.shape === id));
    b.innerHTML = pillOf(id, s.color);
    b.addEventListener('click', () => set(id));
    box.append(b);
  }
  return box;
}

export default {
  name: 'Supplements',
  description: 'A little pill for each one, in its own colour. Tap it when you take it.',
  icon: ico('<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-40 12 12)"/><path d="M9.7 9.3l4.6 5.4"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ list: [], days: {} }),
  mount(body, w, api) {
    const d = w.data, S = w.size;
    const has = (s, k = ymd()) => d.days?.[k]?.t?.[s.id], all = (k) => d.list.length > 0 && d.list.every((s) => has(s, k));
    // Days in a row. Counted up as each day ends, so a new supplement doesn't undo the days before it.
    const run = () => {
      const last = addDays(ymd(), -1), kept = addDays(ymd(), -40);
      let day = d.run ? addDays(d.run.day, 1) : Object.keys(d.days || {}).sort()[0] || ymd(), n = d.run?.n || 0;
      if (day < kept) { day = kept; n = 0; }
      for (; day <= last; day = addDays(day, 1)) n = all(day) ? n + 1 : 0;
      d.run = { day: last, n };
      return n + (all(ymd()) ? 1 : 0);
    };
    const line = (list) => { // the day, from 6 am to midnight
      const x = (m) => clamp((m - 360) / 1080, 0, 1) * 100, by = {};
      for (const s of list) (by[s.time] ||= []).push(s);
      return `<div class="su-line" aria-hidden="true">${range(73, (i) => `<i class="${i % 12 ? '' : 'h'}" style="left:${((i / 72) * 100).toFixed(2)}%"></i>`).join('')}${Object.entries(by).map(([t, ss]) => `<span style="left:${x(minsOf(t)).toFixed(2)}%">${ss.map((s) => `<b class="${has(s) ? 'on' : ''}" style="--c:${esc(s.color)}"></b>`).join('')}</span>`).join('')}<em style="left:${x(nowMins()).toFixed(2)}%"></em></div>`;
    };
    const stock = (s) => (d.stock === false || !Number.isFinite(s.left) ? '' : `<small class="${s.left < 7 ? 'low' : ''}">${s.left < 7 ? `Only ${s.left} left` : `${s.left} left`}</small>`);
    live(body, w, api, () => {
      const list = [...d.list].sort((a, b) => a.time.localeCompare(b.time));
      if (!list.length) return nothing('No supplements yet', 'Add one');
      const left = list.filter((s) => !has(s)), next = left[0], n = run();
      const shown = S === '2x2' ? [...left, ...list.filter((s) => has(s))].slice(0, 4) : list;
      const title = S !== '2x2' ? 'Supplements' : next ? `${left.length} left` : 'All taken';
      const more = S === '2x2' ? '' : `${S === '2x4' ? '' : `<span>${next ? `${left.length} to go` : 'All taken today'}</span>`}<button type="button" class="su-add" data-a="edit" title="Add or change" aria-label="Add or change supplements">${I.plus}</button>`;
      return `<div class="su-head">${S === '2x4' ? '' : pillOf('capsule', '#6f63e8', !next)}<b>${title}</b>${more}</div>
        <div class="su-tiles">${shown.map((s) => `<button type="button" class="su-i" data-k="${s.id}" data-a="take" data-id="${s.id}" aria-pressed="${!!has(s)}" style="--c:${esc(s.color)}" title="${esc(s.name)}, ${clock(s.time)}">${pillOf(s.shape, s.color, !!has(s))}<i class="su-ok">${I.check}</i><span class="su-t">${clock(has(s) || s.time)}</span><b>${esc(s.name)}</b>${stock(s)}${S === '4x4' && d.week !== false ? `<span class="su-week">${lastDays(7).map((k) => `<i class="${has(s, k) ? 'on' : ''}"></i>`).join('')}</span>` : ''}</button>`).join('')}</div>
        ${S !== '2x2' && d.line !== false ? line(list) : ''}
        ${S === '4x4' || S === '2x4' ? `<div class="su-foot"><span>${next ? `Next: <b>${esc(next.name)}</b>${S === '4x4' ? ` at ${clock(next.time)}` : ''}` : 'That’s all for today'}</span>${n > 1 ? `<span>${n} days in a row</span>` : ''}</div>` : ''}`;
    }, {
      edit: () => { api.openSettings?.(); return false; },
      take(b) {
        const t = dayOf(d).t ||= {}, s = d.list.find((x) => x.id === b.dataset.id), count = Number.isFinite(s.left);
        if (t[s.id]) { delete t[s.id]; if (count) s.left++; return; }
        t[s.id] = hhmm(nowMins());
        if (count) s.left = Math.max(0, s.left - 1);
        if (!calm()) b.querySelector('.su-pill').animate([{ transform: 'none' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
        if (all(ymd())) confetti(b, d.list.map((x) => x.color));
      },
    }, { every: 60 });
    if (S !== '4x2') return;
    // wide shows about four: start at the next one, and let an ordinary mouse wheel move the row
    const box = body.querySelector('.su-tiles'), next = box?.querySelector('[aria-pressed="false"]');
    const first = box?.firstElementChild, from = next?.previousElementSibling;
    if (from) new ResizeObserver((_, o) => { if (box.scrollWidth > box.clientWidth && box.clientWidth) { box.scrollLeft = from.offsetLeft - first.offsetLeft; o.disconnect(); } }).observe(box);
    body.firstChild.addEventListener('wheel', (e) => { const l = e.target.closest('.su-tiles'); if (l && Math.abs(e.deltaY) > Math.abs(e.deltaX) && l.scrollWidth > l.clientWidth) { e.preventDefault(); l.scrollLeft += e.deltaY; } }, { passive: false });
  },
  // Appearance: what to show
  chips: (w) => [['line', 'Day line'], ['stock', 'Left'], ['week', 'Week dots']].map(([k, label]) => ({ label, get: () => w.data[k] !== false, set: (v) => { w.data[k] = v; } })),
  settings: (w) => [
    listRow(w, 'Your supplements', 'list', {
      hint: 'Vitamin D',
      read: (name) => { const i = w.data.list.length; return { name, color: COLORS[i % COLORS.length], shape: SHAPES[i % SHAPES.length][0], time: '09:00' }; },
      line: (s) => clock(s.time),
      fields: [['time', 'Time', 'time'], ['left', 'How many left', 'number'], ['shape', 'Shape', shapes], ['color', 'Colour', (s, set) => swatches(s.color, set)]],
      max: 12, long: 40,
    }),
  ],
};
