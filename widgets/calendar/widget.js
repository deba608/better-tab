// Calendar: the month. Days with events added in planner mode have a dot too, like marked ones.
import { nextFrame } from '../../js/motion.js';
import { plan } from '../../js/plan-store.js';
import { eventsOn } from '../../js/planner-core.js';

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const I = {
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/></svg>',
};

export default {
  name: 'Calendar',
  description: 'This week or month, with reminders on the days you mark.',
  icon: I.cal,
  hideName: true, // the month says what it is
  theme: {}, // its own look ("Default"): frosted grey glass
  size: '2x2', // new ones start small
  sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ marks: {}, view: 'week' }),
  mount(body, w, api) {
    const d = w.data;
    d.marks = d.marks || {};
    // Older versions marked days in five colors; now a day is simply marked (a white dot).
    for (const k of Object.keys(d.marks)) d.marks[k] = true;
    const has = (key) => !api.sample && !!plan.get() && eventsOn(plan.get(), key).length > 0;
    let sel = new Date();          // the selected day (today to start)
    let cursor = new Date();       // the month shown in Monthly
    const gear = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></g></svg>';
    const remIcon = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="14" height="14" rx="2.5"/><path d="M13 21l2-4 5.5-5.5a1.6 1.6 0 0 0-2.3-2.3L12.7 14.7l-1.2 4.3z"/></g></svg>';
    body.innerHTML = `
        <div class="cal">
          <div class="cal-top">
            <div class="cal-tabs" role="tablist" aria-label="Calendar view"><button type="button" role="tab" data-v="week">Weekly</button><button type="button" role="tab" data-v="month">Monthly</button></div>
            <button type="button" class="cal-gear" aria-label="Calendar settings">${gear}</button>
          </div>
          <div class="cal-head"><button type="button" class="cal-arrow" data-step="-1" aria-label="Previous">‹</button><span class="cal-month"></span><button type="button" class="cal-arrow" data-step="1" aria-label="Next">›</button><span class="cal-num"></span></div>
          <div class="cal-days"></div>
          <div class="cal-foot">
            <button type="button" class="cal-rem">${remIcon}<span></span></button>
          </div>
        </div>`;
    const root = body.querySelector('.cal');
    const days = body.querySelector('.cal-days');
    const letters = () => (d.monday ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    const startOfWeek = (date) => { const x = new Date(date.getFullYear(), date.getMonth(), date.getDate()); x.setDate(x.getDate() - (d.monday ? (x.getDay() + 6) % 7 : x.getDay())); return x; };
    const view = () => (d.view === 'month' ? 'month' : 'week');

    function dayButton(date, out) {
      const key = dayKey(date);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cal-d' + (out ? ' out' : '') + (key === dayKey(new Date()) ? ' today' : '') + (key === dayKey(sel) ? ' sel' : '') + (d.marks[key] || has(key) ? ' marked' : '');
      b.innerHTML = '<span></span><i aria-hidden="true"></i>';
      b.firstChild.textContent = String(date.getDate());
      b.setAttribute('aria-label', date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + (d.marks[key] ? ', marked' : ''));
      b.setAttribute('aria-pressed', String(key === dayKey(sel)));
      // Click picks a day; clicking the picked day again marks or unmarks it.
      b.addEventListener('click', () => {
        if (key === dayKey(sel)) toggleMark(); else { sel = date; if (view() === 'month' && out) cursor = new Date(date.getFullYear(), date.getMonth(), 1); draw(); }
      });
      return b;
    }
    function toggleMark() {
      const key = dayKey(sel);
      if (d.marks[key]) delete d.marks[key]; else d.marks[key] = true;
      api.save();
      draw();
    }

    function draw() {
      root.dataset.view = view();
      body.querySelectorAll('.cal-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === view())));
      const shown = view() === 'month' ? cursor : sel;
      const monthEl = body.querySelector('.cal-month');
      const yr = shown.getFullYear() !== new Date().getFullYear() ? ` ${shown.getFullYear()}` : '';
      // Long names ("September") switch to the short form when they don't fit.
      fitMonth = () => {
        monthEl.textContent = shown.toLocaleDateString(undefined, { month: 'long' }) + yr;
        if (monthEl.scrollWidth > monthEl.clientWidth + 1) monthEl.textContent = shown.toLocaleDateString(undefined, { month: 'short' }) + yr;
      };
      requestAnimationFrame(fitMonth);
      body.querySelector('.cal-num').textContent = String(sel.getDate());
      days.innerHTML = letters().map((l) => `<span class="cal-l">${l}</span>`).join('');
      if (view() === 'week') {
        const s0 = startOfWeek(sel);
        for (let i = 0; i < 7; i++) { const x = new Date(s0); x.setDate(s0.getDate() + i); days.append(dayButton(x, false)); }
      } else {
        const y = cursor.getFullYear(), m = cursor.getMonth();
        const s0 = startOfWeek(new Date(y, m, 1));
        for (let i = 0; i < 42; i++) { const x = new Date(s0); x.setDate(s0.getDate() + i); days.append(dayButton(x, x.getMonth() !== m)); }
      }
      const marked = !!d.marks[dayKey(sel)];
      body.querySelector('.cal-rem span').textContent = marked ? 'Remove reminder' : 'Add reminder';
      body.querySelector('.cal-rem').classList.toggle('on', marked);
    }

    body.querySelectorAll('.cal-tabs button').forEach((b) => b.addEventListener('click', () => {
      d.view = b.dataset.v;
      if (d.view === 'month') cursor = new Date(sel.getFullYear(), sel.getMonth(), 1);
      api.save(); draw();
    }));
    body.querySelectorAll('.cal-arrow').forEach((b) => b.addEventListener('click', () => {
      const step = +b.dataset.step;
      if (view() === 'month') cursor = new Date(cursor.getFullYear(), cursor.getMonth() + step, 1);
      else sel = new Date(sel.getFullYear(), sel.getMonth(), sel.getDate() + 7 * step);
      draw();
    }));
    // Check again once the font has loaded and whenever the widget changes size.
    let fitMonth = () => {};
    document.fonts?.ready.then(() => fitMonth());
    new ResizeObserver(nextFrame(() => fitMonth())).observe(root);
    body.querySelector('.cal-gear').addEventListener('click', () => api.openSettings?.());
    body.querySelector('.cal-rem').addEventListener('click', toggleMark);
    draw();
    if (!api.sample) {
      const stop = plan.watch(() => { if (root.isConnected) draw(); else stop(); });
      plan.load().then(() => { if (root.isConnected) draw(); }).catch(() => {});
    }
  },
  settings: (w) => [
    { label: 'View', choice: [['week', 'Weekly'], ['month', 'Monthly']], get: () => (w.data.view === 'month' ? 'month' : 'week'), set: (v) => { w.data.view = v; } },
    { label: 'Week starts on', choice: [['sun', 'Sunday'], ['mon', 'Monday']], get: () => (w.data.monday ? 'mon' : 'sun'), set: (v) => { w.data.monday = v === 'mon'; } },
    { note: 'Click a day to pick it; click it again, or use Add reminder, to mark it with a dot.' },
    {
      actions: [{
        label: 'Clear marked days', disabled: () => !Object.keys(w.data.marks || {}).length,
        run: () => { w.data.marks = {}; },
      }],
    },
  ],
};
