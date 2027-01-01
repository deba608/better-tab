// Coffee: tap the mug for each one you drink, and the minus to take a wrong one off. Works for tea too.
// Shared pieces (drawing, rows, bars) come from js/widget-kit.js. Its look is in widget.css.
import { ymd, addDays, plural, dayOf, lastDays, live, ico, act, bars } from '../../js/widget-kit.js';

const DRINKS = {
  coffee: { name: 'Coffee', one: 'mug',
    art: `<path class="hd" d="M85 45h9a16 16 0 0 1 0 32H83"/><path class="bd" d="M16 31h72v39a24 24 0 0 1-24 24H40a24 24 0 0 1-24-24z"/><ellipse class="rm" cx="52" cy="31" rx="36" ry="8"/><ellipse class="in" cx="52" cy="32" rx="31" ry="5.4"/>` },
  tea: { name: 'Tea', one: 'cup',
    art: `<path class="hd" d="M88 45h7a11.5 11.5 0 0 1 0 23H82"/><ellipse class="sc" cx="52" cy="93" rx="46" ry="5"/><path class="bd" d="M10 36h84c0 32-15 55-42 55S10 68 10 36z"/><ellipse class="rm" cx="52" cy="36" rx="42" ry="8.5"/><ellipse class="in" cx="52" cy="37" rx="37" ry="5.8"/><path class="st" d="M22 38v16"/><rect class="tg" x="15.5" y="53" width="13" height="15" rx="2.5"/>` },
};
const drinkOf = (d) => (DRINKS[d.drink] ? d.drink : 'coffee');

export default {
  name: 'Coffee',
  description: 'Tap the mug for each one you drink. Works for tea too.',
  icon: ico('<path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5V6M12 3.5V6"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ drink: 'coffee', days: {} }),
  mount(body, w, api) {
    const d = w.data, S = w.size, k = drinkOf(d), it = DRINKS[k];
    body.closest('.widget')?.classList.toggle('dw-tea', k === 'tea');
    const v = live(body, w, api, () => {
      const count = (day) => d.days?.[day]?.[k] || 0, n = count(ymd());
      const mug = `<button type="button" class="dw-mug ${n ? 'hot' : ''}" data-a="drink" title="Add a ${it.one}" aria-label="Add a ${it.one}, ${n} today"><svg viewBox="0 0 112 100" aria-hidden="true"><g class="steam"><path d="M40 20c-5-6 5-9 0-16"/><path d="M53 20c-5-6 5-9 0-16"/><path d="M66 20c-5-6 5-9 0-16"/></g>${it.art}<text x="${k === 'tea' ? 54 : 52}" y="${k === 'tea' ? 74 : 77}" text-anchor="middle">${n}</text></svg></button>`;
      const top = (button) => `<div class="dw-top"><span class="dw-t">${it.name}</span>${button}</div>`, less = act('undo', 'minus', `Take one ${it.one} off`, 'dw-less').replace('<button', n ? '<button' : '<button disabled');
      if (S === '2x2') return top(less) + mug;
      const week = bars(count, (x) => plural(x, it.one)), foot = `<div class="dw-foot"><span class="dw-m">${plural(lastDays(7).reduce((a, q) => a + count(q), 0), it.one)} in 7 days</span></div>`;
      return S === '4x2' ? `${top(less)}<div class="dw-two">${mug}<div class="dw-side">${week}${foot}</div></div>` : `${top(less)}${mug}${week}${foot}`;
    }, {
      drink: () => {
        const o = dayOf(d);
        o[k] = (o[k] || 0) + 1;
        const m = v.root.querySelector('.dw-mug');
        m.animate([{ transform: 'none' }, { transform: 'translateY(-7%) rotate(-4deg)', offset: 0.35 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.3,.5,1)' });
      },
      undo: () => { const o = dayOf(d); o[k] = Math.max(0, (o[k] || 0) - 1); },
    }, { every: 0 });
  },
  settings: (w) => {
    const k = drinkOf(w.data), n = () => dayOf(w.data)[k] || 0;
    return [
      { label: 'Drink', choice: Object.entries(DRINKS).map(([id, x]) => [id, x.name]), get: () => k, set: (v) => { w.data.drink = v; }, redraw: true },
      { actions: [
        { label: 'Undo last one', disabled: () => !n(), run: () => { dayOf(w.data)[k] = n() - 1; } },
        { label: 'Start again', title: 'Back to 0 today', disabled: () => !n(), run: () => { dayOf(w.data)[k] = 0; } },
      ] },
    ];
  },
};

/** What the Add screen's preview shows. */
export const sample = () => ({ data: { days: Object.fromEntries([1, 3, 2, 2, 4, 1, 2].map((n, i) => [addDays(ymd(), i - 6), { coffee: n }])) } });
