// The planner's saved data for the page: one copy of each, shared by planner mode and the widgets that show it.
import * as store from './store.js';
import { note } from './quiet-errors.js';
import { cleanPlan, cleanJournal } from './planner-core.js';
import { cleanBoards } from './board-core.js';
import { cleanContent } from './content-core.js';
import { cleanMoney, guessCat } from './money-core.js';
import { cleanScripts } from './scripts-core.js';

function keep(key, clean) {
  let data = null, loading = null, waiting = 0, work = Promise.resolve();
  const watchers = new Set();
  const tell = (problem) => { for (const fn of [...watchers]) fn(problem); };
  const read = async () => clean((await store.get(key))[key]);
  const show = (fresh) => { const same = JSON.stringify(fresh) === JSON.stringify(data); data = fresh; if (!same) tell(); };
  store.onChange(async (changes) => {
    if (!changes[key] || !data || waiting) return;
    const fresh = await read();
    if (!waiting) show(fresh);
  });
  return {
    load: () => (loading ??= read().then((d) => (data = d))),
    get: () => data,
    /** fn(problem) after every change, here or in another tab. Returns a function that stops it. */
    watch(fn) { watchers.add(fn); return () => watchers.delete(fn); },
    /** Edits the data in place. It shows at once, then runs again on what's saved, one tab at a time: set values, never toggle. */
    change(fn) {
      if (data) { fn(data); tell(); }
      waiting++;
      let saved;
      const done = work.then(() => navigator.locks.request(`bettertab-${key}`, async () => {
        const fresh = await read();
        fn(fresh);
        await store.set({ [key]: fresh });
        saved = fresh;
      })).finally(() => { waiting--; if (saved && !waiting) show(clean(saved)); });
      work = done.catch((e) => { note(`${key} could not be saved`, e); tell('Couldn’t save that change'); });
      return work;
    },
  };
}
export const PLAN_KEY = 'plan', JOURNAL_KEY = 'journal', BOARDS_KEY = 'boards', CONTENT_KEY = 'content', MONEY_KEY = 'money', SCRIPTS_KEY = 'scripts';
export const plan = keep(PLAN_KEY, cleanPlan);
export const journal = keep(JOURNAL_KEY, cleanJournal);
export const boards = keep(BOARDS_KEY, cleanBoards); // their pictures are under pic:<id>
export const content = keep(CONTENT_KEY, cleanContent);
export const money = keep(MONEY_KEY, cleanMoney);
export const scripts = keep(SCRIPTS_KEY, cleanScripts); // read and changed through js/scripts-store.js
/**
 * Spendings widgets used to keep their own lists. Those move into `money`, so the widget and the planner's Money page show
 * the same. d: the widget's data. It's emptied, then done() is called, only once everything in it is really saved.
 */
export async function adoptSpends(d, done) {
  const old = Object.entries(d.days || {}).flatMap(([day, x]) => (x?.l || []).map((e) => ({ id: e.id, day, n: e.n, v: e.v, in: false })));
  if (!old.length) return;
  await money.load();
  await money.change((m) => {
    if (!m.cur && d.cur) m.cur = d.cur;
    const have = new Set(m.list.map((x) => x.id));
    for (const e of old) if (!have.has(e.id)) m.list.push({ ...e, cat: guessCat(String(e.n), m.list) });
  });
  const saved = new Set(((await store.get(MONEY_KEY))[MONEY_KEY]?.list || []).map((x) => x.id));
  if (old.some((e) => !saved.has(e.id) && e.v > 0)) return;
  d.days = {}; done();
}
