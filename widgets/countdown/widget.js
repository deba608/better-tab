// Countdown: days until something.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { ymd, dateOf, uid, plural, daysTo, live, ico, act, big, cap, pill, row, list, frame, listRow, openItem } from '../../js/widget-kit.js';
import { parseTask } from '../../js/todo-core.js';

/** The next time a day comes round. One that has passed and doesn't repeat stays in the past. */
export function nextOf(e) {
  if (!e.date || e.rep !== 'y') return e.date || '';
  const y = new Date().getFullYear(), on = (n) => ymd(dateOf(`${n}${e.date.slice(4)}`));
  return on(y) < ymd() ? on(y + 1) : on(y);
}
/** "Goa trip 23 Jan" → its name and date. Birthdays come back every year, and so does anything typed with "every year". */
export function readDay(text) {
  const t = parseTask(text), year = t.text?.match(/^(.*?),?\s+(20\d\d)$/);
  const name = (year && t.due ? year[1] : t.text || text).trim() || text;
  return {
    name: name[0].toUpperCase() + name.slice(1, 40),
    date: t.due ? (year ? `${year[2]}${t.due.slice(4)}` : t.due) : '',
    rep: t.repeat === 'year' || /birthday|anniversary/i.test(text) ? 'y' : '',
  };
}
const daysLeft = (e) => { const n = e.date ? daysTo(nextOf(e)) : NaN; return Number.isNaN(n) ? 'No date' : n < 0 ? 'Passed' : n ? plural(n, 'day') : 'Today'; };

export default {
  name: 'Countdown',
  description: 'Days left until what you’re waiting for.',
  icon: ico('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ list: [{ id: uid(), name: 'New Year', date: `${new Date().getFullYear() + 1}-01-01`, rep: 'y' }], first: '' }),
  mount(body, w, api) {
    const d = w.data, S = w.size;
    live(body, w, api, () => {
      const next = (d.list || []).filter((e) => e.date).map((e) => ({ ...e, day: nextOf(e) })).filter((e) => e.day >= ymd()).sort((a, b) => a.day.localeCompare(b.day));
      const e = next.find((x) => x.id === d.first) || next[0], rest = next.filter((x) => x !== e);
      const add = act('edit', 'plus', 'Add a day', 'dw-quiet');
      if (!e) return `<div class="dw-none"><p>What are you waiting for?</p>${pill('edit', 'Add a day', 'aria-pressed="true"')}</div>`;
      const n = daysTo(e.day);
      return frame(S, {
        title: e.name, button: add,
        main: `${n ? big(n, n === 1 ? 'day' : 'days') : big('Today')}${cap(dateOf(e.day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }))}`,
        side: rest.length ? list(rest.map((x) => row(x.name, daysLeft(x), x.id)).join('')) : S === '2x2' ? '' : `<div class="dw-none"><p>Nothing else yet</p>${pill('edit', 'Add a day')}</div>`,
      });
    }, { edit: () => { openItem(w, ''); api.openSettings?.(); return false; } });
  },
  settings: (w) => {
    const l = (w.data.list ||= []);
    return [
      listRow(w, 'Your days', 'list', {
        hint: 'Goa trip 23 Jan', read: readDay, need: 'date',
        line: (e) => daysLeft(e),
        fields: [['date', 'Date', 'date'], ['rep', 'Repeats', [['', 'Once'], ['y', 'Every year']]]],
      }),
      ...(l.length > 1 ? [{ label: 'Show big', select: [['', 'The next one'], ...l.map((e) => [e.id, e.name])], get: () => (l.some((e) => e.id === w.data.first) ? w.data.first : ''), set: (v) => { w.data.first = v; }, redraw: true }] : []),
    ];
  },
};
