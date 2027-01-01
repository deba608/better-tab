// Reading: your book, the pages you read today, and how far you are.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { esc, clamp, calm, plural, dayOf, lastDays, ymd, addDays, dateOf, live, ico, act, big, cap, bars, nothing, ripple, numberRow, swatches, COLORS } from '../../js/widget-kit.js';

const ART = [ // a little planet, hills, the sea
  '<circle cx="50" cy="114" r="46" fill="#fff" opacity=".2"/><circle cx="50" cy="114" r="33" fill="#fff" opacity=".16"/><circle cx="69" cy="54" r="7" fill="#ffd978"/><g fill="#fff"><circle cx="31" cy="51" r="1.3"/><circle cx="26" cy="66" r="1"/><circle cx="79" cy="68" r="1.1"/><circle cx="44" cy="46" r=".9"/></g><path d="M50 68V57M50 59.5q-6.5 0-6.5-5.5 6.5 0 6.5 5.5zM50 62q6.5 0 6.5-5.5-6.5 0-6.5 5.5z" fill="#fff" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  '<circle cx="64" cy="57" r="10" fill="#ffd978"/><path d="M0 84L34 56l22 22 14-11 30 21v12H0z" fill="#fff" opacity=".2"/><path d="M0 92q26-18 52-5t48-7v20H0z" fill="#fff" opacity=".24"/>',
  '<circle cx="50" cy="66" r="16" fill="#ffd978"/><path d="M0 70q12.5-7 25 0t25 0 25 0 25 0v30H0z" fill="#fff" opacity=".3"/><path d="M0 82q12.5-7 25 0t25 0 25 0 25 0v18H0z" fill="#fff" opacity=".3"/>',
];
const cover = (d) => `<div class="rd-book" title="${esc(d.book)}" style="--b:${esc(d.color)}"><div class="rd-cover"><svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice">${ART[[...d.book].reduce((n, c) => n + c.charCodeAt(0), 0) % 3]}</svg><b>${esc(d.book)}</b></div></div>`;

export default {
  name: 'Reading',
  description: 'Your book, the pages you read today, and how far you are.',
  icon: ico('<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ book: '', pages: 0, at: 0, goal: 20, color: '#2d6a9f', days: {} }),
  mount(body, w, api) {
    const d = w.data, S = w.size;
    let held = false;
    const v = live(body, w, api, () => {
      if (!d.book) return nothing('What are you reading?', 'Add a book');
      const p = dayOf(d).p || 0, left = d.pages ? d.pages - d.at : Infinity, week = lastDays(7).map((k) => d.days[k]?.p || 0), pace = week.reduce((a, b) => a + b, 0) / 7;
      const end = left <= 0 ? 'Finished' : pace >= 1 && d.pages ? `Done by ${dateOf(addDays(ymd(), Math.ceil(left / pace))).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : '';
      const plus = act('more', 'plus', 'One more page, hold to go faster'), top = `<div class="dw-top"><span class="dw-t">Reading</span>${plus}</div>`;
      const far = `<div class="rd-far"><i><u style="width:${d.pages ? clamp((d.at / d.pages) * 100, 0, 100) : 0}%"></u></i><p class="dw-m"><span>${left <= 0 ? 'Finished' : `Page ${d.at}${d.pages ? ` of ${d.pages}` : ''}`}</span>${S === '4x4' && left > 0 ? `<span>${end}</span>` : ''}</p></div>`;
      const chart = bars((k) => d.days[k]?.p || 0, (n) => plural(n, 'page'), d.goal);
      if (S === '2x2') return `<div class="dw-top">${cover(d)}${plus}</div><div class="dw-gap"></div>${big(p, `of ${d.goal}`)}${cap('pages today')}`;
      if (S === '4x2') return `<div class="rd-main">${cover(d)}<div class="rd-col">${top}<div class="dw-gap"></div>${big(p, `of ${d.goal} pages`)}${far}</div></div>`;
      if (S === '2x4') return `<div class="dw-top">${cover(d)}${plus}</div><div class="dw-gap"></div>${big(p, `of ${d.goal}`)}${cap('pages today')}${far}${chart}`;
      return `<div class="rd-main">${cover(d)}<div class="rd-col">${top}<div class="dw-gap"></div>${big(p, `of ${d.goal} pages`)}${far}</div></div>${chart}`;
    }, {
      more: () => { if (held) return false; add(1); flip(); },
      edit: () => { api.openSettings?.(); return false; },
    }, { every: 0 });
    function add(n) {
      const t = dayOf(d), was = t.p || 0; t.p = Math.max(0, was + n); d.at = clamp(d.at + (t.p - was), 0, d.pages || 9999);
      if (was < d.goal && t.p >= d.goal) ripple(v.root.querySelector('.dw-n'), [d.color, d.color]);
    }
    function flip() { // the cover opens a little
      if (!calm()) v.root.querySelector('.rd-cover')?.animate([{ transform: 'none' }, { transform: 'perspective(400px) rotateY(-26deg)' }, { transform: 'none' }], { duration: 460, easing: 'ease-in-out' });
    }
    v.root.addEventListener('pointerdown', (e) => { // hold to count faster and faster
      if (!e.target.closest('[data-a="more"]')) return;
      held = false;
      let gap = 160, t = setTimeout(function go() { held = true; add(1); v.draw(); gap = Math.max(30, gap * 0.88); t = setTimeout(go, gap); }, 380);
      const stop = () => { clearTimeout(t); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); if (held) { api.save(); setTimeout(() => { held = false; }, 0); } };
      addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
    });
  },
  settings: (w) => {
    const d = w.data;
    return [
      { label: 'Book', text: true, max: 80, placeholder: 'The Little Prince', get: () => d.book, set: (v) => { d.book = v || d.book; } },
      { label: 'Cover', custom: (box, changed) => box.append(swatches(d.color, (c) => { d.color = c; changed(); }, ['#2d6a9f', ...COLORS.filter((c) => c !== '#3f82f6')])) },
      numberRow('Pages in it', d, 'pages', undefined, { max: 9999 }),
      numberRow('Page you’re on', d, 'at', undefined, { max: 9999, none: '0' }),
      numberRow('Pages read today', dayOf(d), 'p', undefined, { max: 9999, none: '0' }),
      numberRow('Goal, pages a day', d, 'goal', undefined, { min: 1, max: 500 }),
    ];
  },
};
