// Next meeting: today's date, what's coming up and a Join button, from your calendar's private link and the events
// you add yourself (the same ones as in Planner).
// The link is shared with the other calendar widgets (calendar-link.js), so it's only pasted once.
import { esc, hhmm, clock, live, I, ico, pill, plural, ymd, addDays, swatches } from '../../js/widget-kit.js';
import { linkOf, readCalendar, onRead, openCalendar, calendarRow, LAST as CACHE } from '../../js/calendar-link.js';
import { readFeed, nextUp, ownerOf, callIn } from '../../js/calendar-feed.js';
import { plan } from '../../js/plan-store.js';
import { eventsOn, asCalendar } from '../../js/planner-core.js';
import { loadTodos } from '../../js/todo-store.js';
import { openItem } from '../../js/planner-item.js';
import * as store from '../../js/store.js';

const FRESH = 5 * 60000, MIN = 60000;
const ACCENTS = { blue: '#2f62f0', violet: '#7a48e8', green: '#14935f', orange: '#dd6320', pink: '#d93c72' };
const NEXT_TO = { blue: '#35c3f7', violet: '#f277cf', green: '#a9dc3f', orange: '#ffc531', pink: '#ff9b5c' }; // the second colour in the light of White and Glass
const LINES = { blue: '#2f62f0', violet: '#8f2be3', cyan: '#1fb6d9', orange: '#f0883a', green: '#2fb163' }; // beside the events, after the accent
const accentOf = (w) => (Object.hasOwn(ACCENTS, w.data.accent) ? w.data.accent : 'blue');
const CAM = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="6" width="12.5" height="12" rx="3"/><path d="M17 10.5l3.300-2.400a.450.450 0 0 1 .7.400v7a.450.450 0 0 1-.7.400L17 13.500z"/></svg>';
const REFRESH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.300"/></svg>';
const SOON = 'Your next meeting will appear here';
const cut = (s, n) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, '')}…` : s);
const time = (ms) => { const d = new Date(ms); return clock(hhmm(d.getHours() * 60 + d.getMinutes())); };
const span = (m) => { m = Math.max(1, Math.round(m)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const midnight = (ms) => new Date(ms).setHours(0, 0, 0, 0);
const dayOff = (ms) => Math.round((midnight(ms) - midnight(Date.now())) / 86400000);
const dayName = (ms) => { const n = dayOff(ms); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : new Date(ms).toLocaleDateString(undefined, n < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'short' }); };

/* One reading for every Next meeting widget and link on the page. */
const got = new Map();
const mark = (url) => { let h = 5381; for (const c of url) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); }; // tells links apart without keeping one
async function read(url, how) {
  const { text, at } = await readCalendar(url, how);
  if (got.get(url)?.at === at) return;
  const hit = { at, events: readFeed(text, { from: midnight(Date.now()), to: Date.now() + 14 * 86400000, owner: ownerOf(url) }) };
  got.set(url, hit);
  store.set({ [CACHE]: { mark: mark(url), ...hit } })?.catch?.(() => {});
}
async function saved(url) {
  if (!got.has(url)) { const c = (await store.get(CACHE))[CACHE]; if (c?.mark === mark(url) && Array.isArray(c.events) && !got.has(url)) got.set(url, c); }
  return got.get(url);
}

const forget = () => { store.remove(CACHE)?.catch?.(() => {}); };

/** The events added in BetterTab itself, for the next two weeks. One without a time comes last in its day. */
const ownEvents = (all) => (all?.events.length ? [...Array(14)].flatMap((_, i) => {
  const day = addDays(ymd(), i), src = eventsOn(all, day);
  return asCalendar(all, day).map((e, j) => ({ id: `${src[j].id}@${day}`, own: src[j].id, day, title: e.title, start: +e.start, end: +e.end, allDay: e.allDay, loc: e.loc, call: callIn(`${src[j].place} ${src[j].note}`), who: [], notes: src[j].note }));
}) : []);
const order = (e) => (e.allDay ? e.end - 1 : e.start);
/** "10:00 - 10:30 am", with am or pm once when both are the same. */
function hours(e) {
  if (e.allDay) return 'All day';
  const a = time(e.start), b = time(e.end), half = b.match(/\s[ap]m$/i)?.[0];
  return `${half && a.endsWith(half) ? a.slice(0, -half.length) : a} - ${b}`;
}

export default {
  name: 'Next meeting',
  description: 'Today’s date, what’s coming up, and a Join button for your next call.',
  icon: ico('<rect x="3.5" y="6.5" width="12" height="11" rx="3"/><path d="M15.5 10.5l5-3v9l-5-3"/>'),
  theme: {}, themes: [['own', 'Dark'], ['white', 'White'], ['glass', 'Glass']], size: '4x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({}),
  mount(body, w, api) {
    const S = w.size, d = w.data;
    const link = () => linkOf(w), accent = accentOf(w);
    const lines = [ACCENTS[accent], ...Object.keys(LINES).filter((c) => c !== accent).map((c) => LINES[c])];
    const card = (body.closest('.widget') || body).style;
    card.setProperty('--ac', ACCENTS[accent]); card.setProperty('--ac2', NEXT_TO[accent]);
    let failed = false, state = '', timer = 0, mine = null; // state of the Refresh button: '', busy, done or failed. mine: the events added here
    const again = () => `<button type="button" class="mt-ref ${state}" data-k="ref" data-a="refresh" aria-label="Refresh" title="Refresh">${state === 'done' ? I.check : REFRESH}</button>`;
    const add = `<button type="button" class="mt-round mt-add" data-k="add" data-a="add" aria-label="Add an event" title="Add an event">${I.plus}</button>`;
    const v = live(body, w, api, () => {
      const url = api.sample ? 'sample' : link(), feed = api.sample || (url && got.get(url)?.events), now = Date.now();
      const all = [...(feed || []), ...ownEvents(mine)].sort((a, b) => order(a) - order(b));
      const shown = d.all ? all : all.filter((e) => e.call || d.added?.includes(e.own)); // calls, and what was added with this widget's own button
      const l = nextUp(shown.filter((e) => !e.allDay), { all: true, now });
      const soonCall = l.find((e) => e.call && e.start - now <= 10 * MIN), m = S === '2x2' && soonCall ? soonCall : l[0]; // Small has room for one: a call about to start wins
      const today = shown.filter((e) => e.start < midnight(now) + 86400000 && e.end > midnight(now)).length;
      const mins = m ? (m.start - now) / MIN : Infinity, near = mins <= 10;
      const soon = !m ? '' : mins <= 0 ? (mins > -1 ? 'Now' : `Started ${Math.floor(-mins)} min ago`) : mins < 60 ? `In ${Math.ceil(mins)} min` : !dayOff(m.start) ? `In ${span(mins)}` : `${dayName(m.start)}, ${time(m.start)}`;
      const place = (e) => (/https?:/.test(e.loc) ? '' : e.loc);
      const go = (e, main) => { // main: the big button, for the first call in the list
        const near = e.start - now <= 10 * MIN;
        const url = e.call?.url || (place(e) ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place(e))}` : '');
        if (!url) return '';
        const [pic, text] = e.call ? [CAM, 'Join'] : [PIN, 'Directions'];
        const large = main && e.call;
        return `<a class="${main && !e.call && S === '2x2' ? 'mt-round' : 'mt-go'} ${large ? 'big' : ''} ${near && main ? 'now' : ''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${text}: ${esc(e.title)}" title="${text}">${large ? `${pic}${near ? 'Join now' : 'Join'}` : e.call ? text : pic}</a>`;
      };
      const date = new Date(now).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), week = new Date(now).toLocaleDateString(undefined, { weekday: 'long' });
      const count = url && !feed && !failed ? 'Loading…' : today ? plural(today, d.all ? 'event' : 'meeting') : d.all ? 'No events today' : 'No meetings today';
      if (S === '2x2') { // one panel: the next call, or the day when there is none
        return `<div class="mt-day">${m ? `<b class="mt-date">${esc(dayOff(m.start) ? dayName(m.start) : time(m.start))}</b><div class="mt-foot ${m.call ? 'call' : ''}"><p><b>${esc(cut(m.title, 34))}</b><span>${dayOff(m.start) ? time(m.start) : soon}</span></p>${go(m, true)}</div>`
          : `<b class="mt-date">${esc(date)}</b><div class="mt-foot"><p>${feed || !url ? `<b class="mt-soon">${SOON}</b>` : `<b>${esc(week)}</b><span>${failed ? 'Can’t reach calendar' : count}</span>`}</p>${url ? '' : `<button type="button" class="mt-round" data-a="connect" aria-label="Connect calendar" title="Connect calendar">${I.plus}</button>`}</div>`}</div>`;
      }
      const day = `<div class="mt-day"><b class="mt-date">${esc(date)}</b><div class="mt-foot"><p><b>${esc(week)}</b><span>${count}</span></p></div></div>`;
      let next = [...l, ...shown.filter((e) => e.allDay && e.end > now)].sort((a, b) => (b === m) - (a === m) || order(a) - order(b)).slice(0, S === '4x4' ? 5 : 3);
      const first2 = next.slice(0, 2), call = (S === '4x4' ? next : first2).find((e) => e.call);
      if (call && S !== '4x4') next = first2; // the button takes the third one's place
      const first = (x) => x.split(' ')[0];
      const people = (W) => (!W.length ? '' : W.length === 1 ? W[0] : W.length === 2 ? `${first(W[0])} and ${first(W[1])}` : `${first(W[0])}, ${first(W[1])} and ${W.length - 2} more`);
      const under = (e) => e === call && S !== '4x4'; // Wide and Tall: the button goes under the meeting, all the way across
      const row = (e, i) => {
        const when = S === '2x4' && !e.allDay ? `${dayOff(e.start) > 0 ? `${new Date(e.start).toLocaleDateString(undefined, { weekday: 'short' })}, ` : ''}${time(e.start)}` : `${!dayOff(e.start) || e.start < now ? '' : `${dayName(e.start)}, `}${dayOff(e.start) > 0 && S !== '4x4' && !e.allDay ? time(e.start) : hours(e)}`;
        const more = S === '4x4' && i === 0 ? [people(e.who), e.notes && cut(e.notes, 80)].filter(Boolean).join('. ') : '';
        const text = `<b>${esc(e.title)}</b><span>${esc(when)}</span>${more ? `<small>${esc(more)}</small>` : ''}`;
        return `<div class="mt-ev" data-k="${esc(e.id)}" style="--c:${lines[i % lines.length]}">${e.own ? `<button type="button" class="mt-t" data-a="open" data-id="${esc(e.own)}" data-day="${e.day}" title="Change">${text}</button>` : `<div class="mt-t" title="${esc([e.title, people(e.who)].filter(Boolean).join(', '))}">${text}</div>`}${under(e) ? '' : S === '4x4' || !call ? (e.call || i === 0 ? go(e, e === call) : '') : ''}</div>${under(e) ? go(e, true) : ''}`;
      };
      const empty = !url ? `<div class="mt-none"><p>${SOON}</p>${pill('connect', 'Connect calendar')}</div>`
        : failed && !feed ? `<div class="mt-none"><p>Couldn’t reach your calendar</p>${pill('connect', 'Check connection')}</div>`
          : `<div class="mt-none"><p>${feed ? SOON : 'Loading…'}</p></div>`;
      const head = state === 'failed' ? 'Couldn’t refresh' : m && mins < 60 ? soon : 'Upcoming';
      return `<div class="mt-all">${day}<div class="mt-list"><div class="mt-head"><span class="${m && near ? 'mt-hot' : ''}">${head}</span>${url ? again() : ''}</div>${next.length ? next.map(row).join('') : empty}${add}</div></div>`;
    }, {
      connect: () => { openCalendar(); return false; },
      add: () => { // a new event in BetterTab's own calendar, on the next full hour
        const at = new Date(Date.now() + 3600000), t = hhmm(at.getHours() * 60);
        Promise.all([plan.load(), loadTodos()]).then(() => {
          const had = new Set(plan.get().events.map((e) => e.id));
          const closed = () => { // it shows here even when it isn't a call
            const now = plan.get().events, added = now.filter((e) => !had.has(e.id)).map((e) => e.id);
            if (!added.length) return;
            d.added = [...(d.added || []).filter((id) => now.some((e) => e.id === id)), ...added];
            api.save(); own();
          };
          openItem({ kind: 'event', day: ymd(at), time: t, to: at.getHours() < 23 ? hhmm(at.getHours() * 60 + 60) : '' }, { closed });
        });
        return false;
      },
      open: (b) => { Promise.all([plan.load(), loadTodos()]).then(() => openItem({ kind: 'event', id: b.dataset.id }, { on: b.dataset.day })); return false; },
      refresh: () => {
        const url = link();
        if (!url || state === 'busy') return false;
        const end = (s) => { state = s; v.draw(); clearTimeout(timer); timer = setTimeout(() => { state = ''; v.draw(); }, s === 'done' ? 1500 : 3000); };
        state = 'busy'; v.draw();
        // at least one turn of the arrow, so it's clear something happened
        Promise.all([read(url, { force: true }), new Promise((r) => setTimeout(r, 600))]).then(() => { failed = false; end('done'); }, () => end('failed'));
        return false;
      },
    }, { every: 10 });
    if (api.sample) return;
    const own = () => { if (!v.root.isConnected && mine) return stop(); mine = plan.get(); v.draw(); };
    const stop = plan.watch(own);
    plan.load().then(() => { if (plan.get().events.length) own(); });
    const load = async () => {
      const url = link();
      if (!url) { forget(); return; }
      const hit = await saved(url);
      if (hit) v.draw();
      if (hit && Date.now() - hit.at < FRESH) return;
      try { await read(url); failed = false; } catch { failed = true; } // keeps showing what it last read
      if (v.root.isConnected) v.draw();
    };
    load();
    onRead(v.root, (url) => { if (url === link()) read(url).then(v.draw, () => {}); }); // read again by another widget
    const tick = setInterval(() => { if (!v.root.isConnected) clearInterval(tick); else if (!document.hidden) load(); }, MIN);
  },
  removed: forget, // what it read goes with it; another Next meeting widget just reads it again
  look: (w) => [{ label: 'Accent', custom: (box, changed) => box.append(swatches(ACCENTS[accentOf(w)], (c) => { w.data.accent = Object.keys(ACCENTS).find((k) => ACCENTS[k] === c); changed(); }, Object.values(ACCENTS))) }],
  calendar: true, // redrawn when the calendar link changes
  settings: (w) => [{ actions: [calendarRow()] }, { label: 'Show', choice: [[false, 'Only calls'], [true, 'Everything']], get: () => !!w.data.all, set: (v) => { w.data.all = v; } }],
};
