// Journal: a few lines about your day and how it felt.
// The same journal as in planner mode (js/plan-store.js). Shared pieces come from js/widget-kit.js.
import { ymd, addDays, live, ico } from '../../js/widget-kit.js';
import { dayName } from '../../js/todo-core.js';
import { journal } from '../../js/plan-store.js';
import { askFor } from '../../js/planner-core.js';
import { moods, writeDay, startWriting } from '../../js/journal-kit.js';

export default {
  name: 'Journal',
  description: 'A few lines about your day, and how it felt.',
  icon: ico('<path d="M6 3.5h10.5a2 2 0 0 1 2 2v15H7.5A2.5 2.5 0 0 1 5 18V4.5a1 1 0 0 1 1-1z"/><path d="M5 18a2.5 2.5 0 0 1 2.5-2.5h11M9 8h6"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  editFocus: 'textarea',
  create: () => ({}),
  mount(body, w, api) {
    const S = w.size;
    let day = ymd(), today = day;
    const entry = () => api.sample || journal.get()?.days[day] || { t: '', m: 0 };
    const arrow = (step, label, d, off) => `<button type="button" class="jw-go" data-a="go" data-n="${step}" aria-label="${label}" ${off ? 'disabled' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
    const v = live(body, w, api, () => {
      if (today !== ymd()) { if (day === today) day = ymd(); today = ymd(); } // left open past midnight
      const nav = S === '2x2' ? '' : `<span class="jw-nav">${arrow(-1, 'Day before', 'M14.5 6l-6 6 6 6')}${arrow(1, 'Day after', 'M9.5 6l6 6-6 6', day >= today)}</span>`;
      return `<div class="dw-top"><span class="dw-t">${day === today ? 'Journal' : dayName(day)}</span>${nav}</div>
        <textarea data-keep="${day}" data-k="${day}" data-nodrag maxlength="50000" placeholder="${askFor(day)}" aria-label="Journal"></textarea>${moods(entry().m)}`;
    }, {
      go: (b) => { day = addDays(day, +b.dataset.n); setTimeout(fill, 0); return true; },
      mood: (b) => { if (!api.sample) writeDay(day, { m: entry().m === +b.dataset.m ? 0 : +b.dataset.m }); return false; },
    });
    const box = () => v.root.querySelector('textarea');
    const fill = () => { const b = box(); if (b && b.value !== entry().t && document.activeElement !== b) b.value = entry().t; };
    fill();
    if (api.sample) return;
    startWriting(v.root, () => day);
    const show = () => { if (!body.isConnected) return stop(); v.draw(); fill(); };
    const stop = journal.watch(show);
    journal.load().then(show);
  },
};
