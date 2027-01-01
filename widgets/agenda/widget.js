// Events: what is coming up in your calendar. The calendar link is shared by every calendar widget
// (js/calendar-link.js). Events added in planner mode show here too, with or without a calendar.
import { isSafeUrl } from '../../js/icons.js';
import { fmtTime as fmtClock } from '../../js/timefmt.js';
import { repeats, movedDays, startsOf } from '../../js/calendar-feed.js';
import { plan } from '../../js/plan-store.js';
import { asCalendar } from '../../js/planner-core.js';
import { linkOf, readCalendar, onRead, forgetRead, openCalendar, calendarRow } from '../../js/calendar-link.js';

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const I = {
  agenda: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M12 13v4M10 15h4"/></svg>',
};
function inZone(y, m, d, h, min, tz) {
  const guess = new Date(Date.UTC(y, m, d, h, min));
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(guess);
  const n = (t) => +parts.find((p) => p.type === t).value;
  let hour = n('hour');
  if (hour === 24) hour = 0;
  const shown = Date.UTC(n('year'), n('month') - 1, n('day'), hour, n('minute'));
  return new Date(guess.getTime() - (shown - guess.getTime()));
}
function parseWhen(meta, value) {
  const tz = (meta.match(/TZID=([^;:]+)/) || [])[1];
  const allDay = /VALUE=DATE/i.test(meta) || /^\d{8}$/.test(value);
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/);
  if (!m) return null;
  const y = +m[1], mo = +m[2] - 1, day = +m[3];
  if (allDay) return { date: new Date(y, mo, day), allDay: true };
  if (value.endsWith('Z')) return { date: new Date(Date.UTC(y, mo, day, +m[4], +m[5])), allDay: false };
  if (tz) { try { return { date: inZone(y, mo, day, +m[4], +m[5], tz), allDay: false }; } catch { /* fall through */ } }
  return { date: new Date(y, mo, day, +m[4] || 0, +m[5] || 0), allDay: false };
}
export function parseIcs(text, now = Date.now(), from = now - 14 * 86400000, to = now + 60 * 86400000) { // repeats are worked out from, to
  const lines = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const events = [];
  let cur = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = []; continue; }
    if (line === 'END:VEVENT') {
      if (cur) events.push(cur);
      cur = null;
      continue;
    }
    if (cur) cur.push(line);
  }
  const clean = (s) => s.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
  const moved = movedDays(events);
  return events.flatMap((rows) => {
    if (rows.some((r) => r.startsWith('RECURRENCE-ID')) && rows.includes('STATUS:CANCELLED')) return []; // one day of it was called off
    const field = (name) => rows.find((r) => r === name || r.startsWith(name + ';') || r.startsWith(name + ':'));
    const read = (name) => {
      const row = field(name);
      if (!row) return null;
      const i = row.indexOf(':');
      return { meta: row.slice(0, i), value: clean(row.slice(i + 1)) };
    };
    const start = read('DTSTART');
    const end = read('DTEND');
    const title = read('SUMMARY');
    if (!start || !title?.value) return [];
    const s = parseWhen(start.meta, start.value);
    const e = end ? parseWhen(end.meta, end.value) : null;
    if (!s) return [];
    const org = read('ORGANIZER');
    const who = (org?.meta.match(/CN="?([^";:]+)/) || [])[1] || '';
    const url = read('URL')?.value;
    const ev = { title: title.value, loc: read('LOCATION')?.value || '', who, url: isSafeUrl(url) ? url : '', start: s.date, end: e?.date || null, allDay: s.allDay };
    if (!repeats(rows)) return [ev];
    const len = e ? e.date - s.date : 0, days = Math.round(len / 86400000);
    return startsOf(rows, { from, to, len: len || (s.allDay ? 86400000 : 1), gone: moved.get(read('UID')?.value) }).map((ms) => {
      const day = new Date(ms); // whole days are counted as days, so a clock change doesn't cut one short
      return { ...ev, start: day, end: !e ? null : s.allDay ? new Date(day.getFullYear(), day.getMonth(), day.getDate() + days) : new Date(ms + len) };
    });
  });
}
let parsed = null; // the last calendar read, so several Events widgets don't each go through it
async function loadEvents(url, how) {
  const got = await readCalendar(url, how);
  if (parsed?.text !== got.text) parsed = { text: got.text, events: parseIcs(got.text) };
  return parsed.events;
}
function onDay(ev, day) {
  const from = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const to = new Date(from); to.setDate(to.getDate() + 1);
  const end = ev.end || new Date(ev.start.getTime() + (ev.allDay ? 86400000 : 0));
  return ev.start < to && end > from;
}

export default {
  // (kept as "agenda" so existing widgets carry over)
  name: 'Events',
  description: 'This week at a glance and the day’s events, from your calendar.',
  icon: I.agenda,
  theme: {}, // its own look ("Default"): warm paper
  size: '2x2', // new ones start small
  sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({}),
  mount(body, w, api) {
    const d = w.data;
    const today = new Date();
        let sel = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const link = linkOf(w);
    let events = api.sample || null, mine = null; // mine: the planner's own
    const itemsOn = (day) => [...(events || []).filter((ev) => onDay(ev, day)), ...(mine ? asCalendar(mine, dayKey(day)) : [])];
    // the week (Monday first) around the chosen day
    const weekOf = (x) => {
      const mon = new Date(x); mon.setDate(x.getDate() - ((x.getDay() + 6) % 7));
      return [...Array(7)].map((_, i) => { const y = new Date(mon); y.setDate(mon.getDate() + i); return y; });
    };
    body.innerHTML = '<div class="ev"><div class="ev-week"><div class="ev-month"></div><div class="ev-days" role="tablist" aria-label="This week"></div></div><div class="ev-list"></div></div>';
    const month = body.querySelector('.ev-month'), daysEl = body.querySelector('.ev-days'), list = body.querySelector('.ev-list');

    function drawWeek() {
      const week = weekOf(sel);
      month.textContent = sel.toLocaleDateString(undefined, { month: 'long' });
      daysEl.innerHTML = '';
      for (const day of week) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        const isToday = dayKey(day) === dayKey(today), isSel = dayKey(day) === dayKey(sel);
        b.className = 'ev-day' + (isToday ? ' today' : '') + (isSel ? ' sel' : '') + (day < today && !isToday ? ' past' : '');
        b.setAttribute('aria-selected', String(isSel));
        b.innerHTML = '<span class="ev-wd"></span><span class="ev-num"></span><i class="ev-dot"></i>';
        b.querySelector('.ev-wd').textContent = day.toLocaleDateString(undefined, { weekday: 'narrow' });
        b.querySelector('.ev-num').textContent = day.getDate();
        b.querySelector('.ev-dot').hidden = !itemsOn(day).length;
        b.setAttribute('aria-label', day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }));
        b.addEventListener('click', () => { sel = day; drawWeek(); drawList(); });
        daysEl.append(b);
      }
    }

    const hue = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    const fmtTime = (x) => fmtClock(x, { minutes: 'auto' });

    function drawList() {
      list.innerHTML = '';
      if (!link && !api.sample && !mine?.events.length) {
        // Not connected yet: the setup sits in the middle of the widget.
        list.innerHTML = '<div class="ev-setup"><p>See your week and the day’s events here.</p><button type="button" class="ev-connect">Connect to calendar</button></div>';
        list.querySelector('button').addEventListener('click', openCalendar);
        return;
      }
      if (!events && link) { list.innerHTML = '<div class="ev-note">Loading events…</div>'; return; }
      const items = itemsOn(sel).sort((a, b) => (b.allDay - a.allDay) || a.start - b.start);
      if (!items.length) {
        const n = document.createElement('div');
        n.className = 'ev-note';
        n.textContent = dayKey(sel) === dayKey(today) ? 'Nothing else today' : `Nothing on ${sel.toLocaleDateString(undefined, { weekday: 'long' })}`;
        list.append(n);
        return;
      }
      const now = Date.now();
      for (const ev of items) {
        const a = document.createElement('a');
        a.className = 'ev-row';
        if (!ev.own) a.href = ev.url || 'https://calendar.google.com/calendar/u/0/r/day';
        a.target = '_blank';
        a.rel = 'noreferrer';
        const who = ev.who || ev.loc;
        const end = ev.end || new Date(ev.start.getTime() + 3600000);
        const live = !ev.allDay && ev.start <= now && end > now;
        const soon = !ev.allDay && ev.start > now && ev.start - now < 30 * 60000;
        a.innerHTML = `<span class="ev-av"><span></span>${live || soon ? `<i class="${live ? 'live' : 'soon'}"></i>` : ''}</span><span class="ev-main"><b></b><small></small></span><svg class="ev-chev" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/></svg>`;
        a.querySelector('.ev-av').style.setProperty('--h', hue(who || ev.title));
        a.querySelector('.ev-av span').textContent = (who || ev.title).trim().charAt(0).toUpperCase();
        a.querySelector('b').textContent = ev.title;
        a.querySelector('small').textContent = [ev.allDay ? 'All day' : fmtTime(ev.start), d.places === false ? '' : who].filter(Boolean).join(' • ');
        if (live) a.title = 'Happening now';
        list.append(a);
      }
    }

    drawWeek();
    drawList();
    if (!api.sample) {
      const own = () => { if (!body.isConnected && mine) return stop(); mine = plan.get(); drawWeek(); drawList(); };
      const stop = plan.watch(own);
      plan.load().then(() => { if (plan.get().events.length) own(); });
    }
    if (link && !api.sample) {
      const show = (got) => {
        if (!body.isConnected || got === events) return;
        events = got;
        drawWeek(); drawList();
      };
      onRead(body, (url) => { if (url === link) loadEvents(link).then(show, () => {}); }); // e.g. Refresh in Next meeting
      loadEvents(link).then(show).catch(() => {
        if (!body.isConnected || mine?.events.length) return;
        list.innerHTML = '<div class="ev-setup"><p>Couldn’t reach your calendar.</p><button type="button" class="ev-connect">Check connection</button></div>';
        list.querySelector('button').addEventListener('click', openCalendar);
      });
    }
  },
  calendar: true, // redrawn when the calendar link changes
  chips: (w) => [
    { label: 'Who / where', title: 'The organiser or place under each event', get: () => w.data.places !== false, set: (v) => { w.data.places = v; } },
  ],
  settings: (w) => [
    { actions: [calendarRow()] },
    {
      actions: [
        { label: 'Refresh now', disabled: () => !linkOf(w), run: () => { forgetRead(linkOf(w)); } },
        { label: 'Open Calendar', run: () => { open('https://calendar.google.com/calendar/u/0/r/week', '_blank', 'noopener'); } },
      ],
    },
  ],
};
