// Year: one dot for every day.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { ymd, dateOf, range, ico } from '../../js/widget-kit.js';

export default {
  name: 'Year',
  description: 'A light for every day of the year. They go out as the days pass.',
  icon: ico('<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({}),
  mount(body, w, api) {
    body.innerHTML = '<div class="dw"><div class="dw-year" role="img"></div></div>';
    const box = body.querySelector('.dw-year');
    let day = '', total = 365;
    const light = () => {
      const today = api.sample?.day || ymd(), y = +today.slice(0, 4);
      if (today === day) return;
      day = today;
      total = Math.round((new Date(y + 1, 0, 1) - new Date(y, 0, 1)) / 86400000);
      const n = Math.round((dateOf(today) - new Date(y, 0, 1)) / 86400000);
      box.innerHTML = range(total, (i) => `<i${i < n ? ' class="off"' : i === n ? ' class="now"' : ''}></i>`).join('');
      box.setAttribute('aria-label', `Day ${n + 1} of ${total}`);
    };
    // As many across as makes the lights biggest, spread so they reach every edge.
    const fit = () => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const best = range(70, (i) => i + 5).map((cols) => ({ cols, rows: Math.ceil(total / cols) })).map((g) => ({ ...g, size: Math.min(W / g.cols, H / g.rows) }))
        .reduce((a, b) => (b.size > a.size + 0.01 ? b : a));
      box.style.cssText = `--cols:${best.cols};--rows:${best.rows};--dot:${(best.size * 0.68).toFixed(2)}px`;
    };
    light(); fit();
    const watch = new ResizeObserver(() => (box.isConnected ? fit() : watch.disconnect()));
    watch.observe(box);
    const timer = setInterval(() => (box.isConnected ? light() : clearInterval(timer)), 30000);
  },
};
