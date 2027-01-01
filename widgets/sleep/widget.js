// Sleep: a sun that gets as far out of bed as you slept. Pull it up to log your night.
// The sun itself is in sunrise.js, which the planner's sleep cards use too. Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { minsOf, hhmm, clock, dayOf, lastDays, ymd, dateOf, live, ico, numberRow, timeRow } from '../../js/widget-kit.js';
import { sunrise, handle, rise, pullSun, sleptAs, week } from './sunrise.js';

const short = (n) => String(+n.toFixed(2)); // 7.50 → 7.5

export default {
  name: 'Sleep',
  description: 'A sun that gets as far out of bed as you slept. Pull it up to log your night.',
  icon: ico('<path d="M3 18h18M6.500 18a5.500 5.500 0 0 1 11 0M12 5v3M4.900 10.900l1.600 1.600M19.100 10.900l-1.600 1.600"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ wake: '07:00', goal: 8, days: {} }),
  mount(body, w, api) {
    const d = w.data, S = w.size, h = () => dayOf(d).h ?? null;
    const shine = () => rise(v.root.querySelector('.sr'), { h: h(), goal: d.goal });
    const v = live(body, w, api, () => {
      queueMicrotask(shine);
      const x = h(), told = x != null, say = told && sleptAs(x, d.goal), times = told && `${clock(hhmm(minsOf(d.wake) - x * 60))} to ${clock(d.wake)}`;
      const num = told ? `<p class="sl-n${short(x).length > 4 ? ' sl-long' : ''}">${short(x)}<small>h</small></p>` : '', ask = '<div class="sl-ask"><p class="sl-say">Pull up the sun</p><p class="sl-sub">to log last night</p></div>';
      const words = `<div><p class="sl-say">${say}</p><p class="sl-sub">${times}</p></div>`;
      const nights = week(lastDays(7).map((k) => { const n = d.days[k]?.h; return { h: n, now: k === ymd(), title: n ? `${short(n)} h` : 'Nothing logged', day: S !== '4x2' && dateOf(k).toLocaleDateString(undefined, { weekday: 'narrow' }) }; }));
      const on = S === '2x2' ? (told ? `${num}<p class="sl-say">${say}</p>` : ask) : S === '4x2' ? `${told ? words : ask}${nights}` : `${told ? `<div class="sl-row">${num}${words}</div>` : ask}${nights}`;
      return sunrise(`${handle(x ?? d.goal, d.goal, told)}${S === '4x2' && told ? num.replace('sl-n', 'sl-n sr-top') : ''}<div class="sr-glass sl-glass">${on}</div>`);
    }, {}, { every: 0 });
    shine();
    pullSun(v.root, h, () => d.goal, (x, done) => { dayOf(d).h = x; v.draw(); if (done) api.save(); });
  },
  settings: (w) => [timeRow('Wake-up time', w.data, 'wake'), numberRow('Goal, in hours', w.data, 'goal', undefined, { min: 4, max: 11, step: 0.5 })],
};
