// Spendings: what you spent today and this week. The same list as the planner's Money page (js/plan-store.js).
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { ymd, uid, esc, lastDays, live, I, ico, big, cap, field, list, frame, numberRow } from '../../js/widget-kit.js';
import { money as all, adoptSpends } from '../../js/plan-store.js';
import { CURRENCIES, hereCurrency, money, readMoney, guessCat } from '../../js/money-core.js';

const shake = (el) => el?.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 240);

export default {
  name: 'Spendings',
  description: 'Type “chai 20” and it’s added to today.',
  icon: ico('<path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5zM9 8h6M9 11.5h6"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ cur: hereCurrency(), limit: 0 }),
  mount(body, w, api) {
    const d = w.data, S = w.size;
    let list0 = api.sample || all.get()?.list || [];
    const v = live(body, w, api, () => {
      const day = ymd(), cur = (!api.sample && all.get()?.cur) || d.cur, l = list0.filter((x) => x.day === day), sum = (k) => list0.reduce((n, x) => n + (x.day === k && !x.in ? x.v : 0), 0), today = sum(day), m = (n) => esc(money(n, cur)), left = d.limit - today;
      const week = lastDays(7).reduce((n, k) => n + sum(k), 0);
      const under = d.limit ? (left < 0 ? `<b class="bad">${m(-left)} over</b>` : `${m(left)} left`) : week ? `${m(week)} in 7 days` : 'Nothing yet';
      const main = big(money(today, cur)) + cap(under), add = field('add', 'chai 20');
      const rows = [...l].reverse().map((x) => `<div class="dw-r" data-k="${x.id}"><b>${esc(x.n)}</b><span>${x.in ? '+' : ''}${m(x.v)}</span><button type="button" class="dw-del" data-a="del" data-id="${x.id}" aria-label="Remove ${esc(x.n)}">${I.x}</button></div>`).join('');
      return frame(S, { title: 'Spent today', main: S === '2x2' ? main + add : main, side: list(rows) + add });
    }, {
      add: (text) => {
        const x = readMoney(text);
        if (!x) shake(v.root.querySelector('form'));
        if (!x || api.sample) return false;
        const e = { id: uid(), ...x };
        all.change((m) => { if (!m.cur) m.cur = d.cur; if (!m.list.some((y) => y.id === e.id)) m.list.push({ ...e, cat: e.in ? 'in' : guessCat(e.n, m.list) }); });
        return false;
      },
      del: (b) => { if (!api.sample) all.change((m) => { m.list = m.list.filter((x) => x.id !== b.dataset.id); }); return false; },
    }, { every: 0 });
    if (api.sample) return;
    const show = () => { if (!body.isConnected) return stop(); list0 = all.get().list; v.draw(); };
    const stop = all.watch(show);
    all.load().then(show).then(() => adoptSpends(d, api.save));
  },
  settings: (w) => [
    numberRow('Budget a day', w.data, 'limit', 'Shows what’s left. Empty for none'),
    { label: 'Currency', select: CURRENCIES.map((c) => [c, c.trim()]), get: () => all.get()?.cur || w.data.cur, set: (v) => { w.data.cur = v; all.change((m) => { m.cur = v; }); }, redraw: true },
  ],
};
