// Reads a calendar's private .ics link for the Next meeting widget: what's on in the coming two weeks, with repeats
// worked out in the calendar's own time zone, the call's link, who's coming and the invite's notes. No DOM in here.
const DAY = 86400000, DOW = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

const CALLS = [
  ['Meet', /https:\/\/meet\.google\.com\/[a-z]{3,4}-[a-z]{3,4}-[a-z]{3,4}/i],
  ['Zoom', /https:\/\/(?:[\w-]+\.)*zoom\.(?:us|com)\/(?:j|w|my|s)\/[^\s"'<>\\)]+/i],
  ['Teams', /https:\/\/teams\.(?:microsoft|live)\.com\/(?:l\/meetup-join|meet)\/[^\s"'<>\\)]+/i],
  ['Webex', /https:\/\/[\w-]+\.webex\.com\/[^\s"'<>\\)]+/i],
];
/** The first call link in some text: { app, url }, or null. */
export function callIn(text) {
  for (const [app, re] of CALLS) { const m = String(text).match(re); if (m) return { app, url: m[0].replace(/&amp;/g, '&').replace(/[.,;]+$/, '') }; }
  return null;
}

/** An invite's notes as plain words: no tags, no links, none of the lines calls add on their own. Still text to escape. */
export function plainNotes(html) {
  const text = String(html || '').replace(/<(br|\/p|\/li|\/div)[^>]*>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, '’').replace(/&amp;/g, '&');
  return text.split(/-::~|_{8,}|\n\s*(?:Join with Google Meet|Join Zoom Meeting|Microsoft Teams|.{0,60}is inviting you to a scheduled Zoom)/i)[0]
    .split('\n').filter((l) => !/^\s*(join (with|zoom|the)|meeting id|passcode|one tap|dial by|or dial|learn more about meet)/i.test(l))
    .join(' ').replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 300);
}
const person = (name, mail) => {
  const n = String(name || '').trim();
  if (n && !n.includes('@')) return n;
  return (mail || n).split('@')[0].split(/[._+-]/).filter(Boolean).map((x) => x[0].toUpperCase() + x.slice(1)).join(' ');
};

/* ---------------- times ---------------- */
const zones = new Map();
/** A wall-clock time in a zone, as a moment. day: days since 1970. No zone: this computer's. */
function moment(day, mins, tz) {
  const utc = day * DAY + mins * 60000;
  if (tz === 'Z') return utc;
  const d = new Date(utc);
  if (tz) {
    try {
      if (!zones.has(tz)) zones.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
      const off = (ms) => { const p = Object.fromEntries(zones.get(tz).formatToParts(ms).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms; };
      const first = utc - off(utc);
      return utc - off(first); // asked twice, so days when the clocks change come out right
    } catch { /* a zone this browser doesn't know (Outlook has its own names): read it as local time */ }
  }
  return +new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes());
}
/** "DTSTART;TZID=Asia/Kolkata:20261229T114500" → { day, mins, tz, all } */
function when(row) {
  const i = row ? row.search(/:\d{8}/) : -1, m = i >= 0 && row.slice(i + 1).match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d*(Z?))?/);
  if (!m) return null;
  return { day: Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY, mins: m[4] ? m[4] * 60 + +m[5] : 0, tz: m[6] || row.slice(0, i).match(/TZID="?([^";:]+)/)?.[1] || '', all: !m[4] };
}
const at = (w) => moment(w.day, w.mins, w.tz);

/** Does a repeating event fall on this day? r: the rule's parts, s: the first day. */
function falls(r, s, day) {
  const k = +r.INTERVAL || 1, a = new Date(s * DAY), b = new Date(day * DAY), dow = b.getUTCDay(), date = b.getUTCDate();
  const by = r.BYDAY?.split(',').map((x) => ({ n: parseInt(x, 10) || 0, d: DOW.indexOf(x.slice(-2)) }));
  if (r.FREQ === 'DAILY') return (day - s) % k === 0 && (!by || by.some((x) => x.d === dow));
  if (r.FREQ === 'WEEKLY') return Math.floor((day - s + (a.getUTCDay() + 6) % 7) / 7) % k === 0 && (by ? by.some((x) => x.d === dow) : dow === a.getUTCDay());
  const months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(), last = new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 0)).getUTCDate();
  if (r.FREQ === 'YEARLY') { if (months % (12 * k)) return false; } else if (r.FREQ !== 'MONTHLY' || months % k) return false;
  if (r.BYMONTHDAY) return r.BYMONTHDAY.split(',').some((x) => (+x > 0 ? +x === date : last + 1 + +x === date));
  if (by) return by.some((x) => x.d === dow && (!x.n || (x.n > 0 ? Math.ceil(date / 7) === x.n : Math.ceil((last - date + 1) / 7) === -x.n)));
  return date === a.getUTCDate();
}

/* An event here is its lines: ['UID:…', 'DTSTART;TZID=…:…', …]. The Events widget uses these three too. */
const field = (c, n) => c.find((r) => r.startsWith(`${n}:`) || r.startsWith(`${n};`));
/** Is this the event that repeats? Not one changed day of it, which stands on its own. */
export const repeats = (c) => !!field(c, 'RRULE') && !field(c, 'RECURRENCE-ID');
/** Days of repeating events that were changed or cancelled, by event: the usual one isn't there that day. */
export function movedDays(found) {
  const moved = new Map();
  for (const c of found) { const w = when(field(c, 'RECURRENCE-ID')); if (w) { const id = (field(c, 'UID') || '').slice(4).trim(); moved.set(id, (moved.get(id) || new Set()).add(at(w))); } }
  return moved;
}
/** When a repeating event starts between two moments. len: how long it lasts; gone: its days from movedDays(). */
export function startsOf(c, { from, to, len = 0, gone = [] }) {
  const out = [], s = when(field(c, 'DTSTART')), rule = field(c, 'RRULE');
  if (!s) return out;
  const r = Object.fromEntries(rule.slice(rule.indexOf(':') + 1).split(';').map((x) => x.split('=')));
  const until = r.UNTIL && when(`UNTIL:${r.UNTIL}`), end = !until ? Infinity : until.all ? moment(until.day, 1439, s.tz) : at({ ...until, tz: until.tz || s.tz });
  const skip = new Set(gone);
  for (const x of c.filter((q) => q.startsWith('EXDATE'))) for (const v of x.slice(x.indexOf(':') + 1).split(',')) { const w = when(`${x.slice(0, x.indexOf(':'))}:${v}`); if (w) skip.add(at(w)); }
  const last = Math.ceil(to / DAY) + 1;
  let left = +r.COUNT || Infinity; // counted from the first one, so those are walked from the start
  for (let day = left < Infinity ? s.day : Math.max(s.day, Math.floor((from - len) / DAY) - 1); day <= last && left > 0; day++) {
    if (!falls(r, s.day, day)) continue;
    left--;
    const start = moment(day, s.mins, s.tz);
    if (start > end) break;
    if (!skip.has(start) && start < to && start + len > from) out.push(start);
  }
  return out;
}

/* ---------------- the feed ---------------- */
/**
 * Timed events between two moments, soonest first: { id, title, start, end, loc, call, who, notes }.
 * owner: the calendar's own address, when known. They aren't listed in `who`, and what they declined is left out.
 */
export function readFeed(text, { from = Date.now(), to = from + 14 * DAY, owner = '' } = {}) {
  const rows = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), found = [], out = [];
  owner = (owner || rows.find((r) => /^X-WR-CALNAME:\S+@\S+$/.test(r))?.slice(13) || '').trim().toLowerCase();
  let cur = null, deep = 0;
  for (const r of rows) {
    if (r === 'BEGIN:VEVENT') { cur = []; deep = 0; } else if (r === 'END:VEVENT') { if (cur) found.push(cur); cur = null; } else if (cur) { if (r.startsWith('BEGIN:')) deep++; else if (r.startsWith('END:')) deep--; else if (!deep) cur.push(r); }
  }
  const plain = (c, n) => { const r = field(c, n); return r ? r.slice(r.indexOf(':') + 1).replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim() : ''; };
  const moved = movedDays(found);
  for (const c of found) {
    const s = when(field(c, 'DTSTART')), e = when(field(c, 'DTEND')), title = plain(c, 'SUMMARY');
    if (!s || s.all || /CANCELLED/.test(field(c, 'STATUS') || '')) continue;
    const guests = c.filter((r) => /^ATTENDEE/.test(r) && !/CUTYPE=(ROOM|RESOURCE)/.test(r)).map((r) => ({ name: r.match(/CN="?([^";:]+)/)?.[1], mail: (r.match(/mailto:(\S+)/i)?.[1] || '').toLowerCase(), no: /PARTSTAT=DECLINED/.test(r) }));
    const me = guests.find((p) => owner && p.mail === owner);
    if (me?.no) continue;
    const who = guests.filter((p) => p !== me && !p.no).map((p) => person(p.name, p.mail)).filter(Boolean).slice(0, 30);
    const uid = (field(c, 'UID') || '').slice(4).trim(), len = Math.max(0, e ? at(e) - at(s) : 0) || 30 * 60000;
    const base = { title: (title || 'Busy').slice(0, 120), loc: plain(c, 'LOCATION').replace(/\s+/g, ' ').slice(0, 160), call: callIn(c.join(' ').replace(/\\([,;])/g, '$1')), who: me || who.length > 1 ? who : [], notes: plainNotes(plain(c, 'DESCRIPTION')) };
    const put = (start) => { if (start < to && start + len > from) out.push({ id: `${uid}@${start}`, start, end: start + len, ...base }); };
    if (repeats(c)) startsOf(c, { from, to, len, gone: moved.get(uid) }).forEach(put); else put(at(s));
  }
  return out.sort((a, b) => a.start - b.start);
}

/** The address in a Google private link: …/ical/<address>/private-…/basic.ics */
export const ownerOf = (url) => { try { return decodeURIComponent(url.match(/\/ical\/([^/]+)\//)?.[1] || ''); } catch { return ''; } };

/** What the widget shows, soonest first. One that began over 10 minutes ago gives way to one about to start. */
export function nextUp(events, { all = false, now = Date.now() } = {}) {
  const l = events.filter((e) => e.end > now && (all || e.call || e.who.length));
  if (l[1] && now - l[0].start > 600000 && l[1].start - now <= 600000) l.push(l.shift());
  return l;
}
