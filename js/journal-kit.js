// What the Journal widget and the planner's Journal page share: the five faces, and saving what's written.
import { journal } from './plan-store.js';
import { MOODS } from './planner-core.js';

const MOUTHS = ['M8.3 16.4q3.7-3.6 7.4 0', 'M8.8 15.8q3.2-1.6 6.4 0', 'M8.8 15h6.4', 'M8.5 14.2q3.5 2.6 7 0', 'M8 13.6q4 5 8 0z'];
export const face = (m) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9.6v.3M15 9.6v.3" stroke-width="2.3"/><path d="${MOUTHS[m - 1]}"/></svg>`;
export const moods = (now) => `<div class="jm" role="radiogroup" aria-label="How was it?">${MOODS.map((name, i) => `<button type="button" role="radio" data-a="mood" data-m="${i + 1}" aria-checked="${now === i + 1}" aria-label="${name}" title="${name}">${face(i + 1)}</button>`).join('')}</div>`;

/** Change a day: { t } its words, { m } its face, 0 for none. An empty day isn't kept. */
export const writeDay = (day, patch) => editDay(day, (e) => Object.assign(e, patch));
/** fn(day): sets values, it runs twice (see plan-store.js). */
export const editDay = (day, fn) => journal.change((d) => {
  const e = { t: '', m: 0, ...d.days[day] };
  fn(e);
  if (!e.i?.length) delete e.i;
  if (e.t.trim() || e.m || e.i) d.days[day] = e; else delete d.days[day];
});
/** Saves what's written in root (a textarea, or what `sel` and `read` say) as it's written: soon after typing stops, and at once when it's left or the tab goes. */
export function startWriting(root, dayNow, sel = 'textarea', read = (n) => n.value) {
  let t = 0, todo = null;
  const flush = () => { clearTimeout(t); if (todo) { const [day, text] = todo; todo = null; writeDay(day, { t: text }); } };
  root.addEventListener('input', (e) => {
    if (!e.target.matches(sel)) return;
    todo = [e.target.dataset.day || dayNow(), read(e.target)];
    clearTimeout(t); t = setTimeout(flush, 500);
  });
  root.addEventListener('focusout', flush);
  const away = () => { flush(); if (!root.isConnected) { removeEventListener('pagehide', away); document.removeEventListener('visibilitychange', away); } };
  addEventListener('pagehide', away); document.addEventListener('visibilitychange', away);
  return flush;
}
