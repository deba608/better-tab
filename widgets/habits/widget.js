// Habits: what you want to do most days. Tick today's; the dots are the last seven days.
// They're the same habits as in planner mode (js/plan-store.js). Shared pieces come from js/widget-kit.js.
import { ymd, uid, esc, live, I, ico, act, lastDays, confetti } from '../../js/widget-kit.js';
import { plan } from '../../js/plan-store.js';
import { isDue, streak } from '../../js/planner-core.js';

export default {
  name: 'Habits',
  description: 'Small things to do most days, and how many days in a row.',
  icon: ico('<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.6 2.6 5-5.4"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({}),
  mount(body, w, api) {
    const S = w.size, wide = S.startsWith('4');
    let adding = false, all = api.sample || plan.get()?.habits || [];
    const v = live(body, w, api, () => {
      const today = ymd(), list = all.filter((h) => isDue(h, today) || h.done[today]), left = list.filter((h) => !h.done[today]).length;
      const rows = list.map((h) => { const n = streak(h); return `<button type="button" role="checkbox" aria-checked="${!!h.done[today]}" class="dw-r hb ${h.done[today] ? 'ok' : ''}" data-k="${h.id}" data-a="tick" data-id="${h.id}"><i>${I.check}</i><b>${esc(h.name)}</b>${wide ? `<span class="hb-week" aria-hidden="true">${lastDays(7).map((k) => `<u class="${h.done[k] ? 'on' : isDue(h, k) ? '' : 'no'}"></u>`).join('')}</span>` : ''}<span class="hb-n" title="Days in a row">${n || ''}</span></button>`; }).join('');
      const blank = adding || !all.length ? '<form class="hb-add" data-f="add"><input name="t" maxlength="80" autocomplete="off" placeholder="New habit" aria-label="New habit"></form>' : '';
      const count = list.length && S !== '2x2' ? `<small>${left ? `${left} to go` : 'All done'}</small>` : '';
      return `<div class="dw-top"><span class="dw-t">Habits${count}</span>${act('add', 'plus', 'Add a habit')}</div><div class="dw-list"><div class="dw-rows">${rows || (all.length ? '<p class="dw-m">Nothing today</p>' : '')}</div>${blank}</div>`;
    }, {
      tick: (b) => {
        if (api.sample) return false;
        const h = all.find((x) => x.id === b.dataset.id), day = ymd(), on = !h.done[day];
        plan.change((d) => { const x = d.habits.find((y) => y.id === h.id); if (x) { if (on) x.done[day] = 1; else delete x.done[day]; } });
        if (on && all.every((x) => !isDue(x, day) || x.done[day])) confetti(b.querySelector('i'));
        return false;
      },
      add: (t) => {
        if (typeof t === 'string') { const h = { id: uid(), name: t[0].toUpperCase() + t.slice(1), days: [0, 1, 2, 3, 4, 5, 6], done: {} }; plan.change((d) => { if (!d.habits.some((x) => x.id === h.id)) d.habits.push(structuredClone(h)); }); }
        adding = true;
        setTimeout(() => v.root.querySelector('.hb-add input')?.focus({ preventScroll: true }), 0);
      },
    });
    v.root.addEventListener('focusout', (e) => { if (e.target.closest('.hb-add') && !e.target.value.trim()) { adding = false; setTimeout(() => { if (v.root.isConnected && !v.root.contains(document.activeElement)) v.draw(); }, 0); } });
    v.root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.closest('.hb-add')) { e.target.value = ''; e.target.blur(); } });
    if (api.sample) return;
    const show = () => { if (!body.isConnected) return stop(); all = plan.get().habits; v.draw(); };
    const stop = plan.watch(show);
    plan.load().then(show);
  },
};
