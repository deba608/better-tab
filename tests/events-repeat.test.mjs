// Events widget: repeating events show on each of their days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { repeats, movedDays, startsOf } from '../js/calendar-feed.js';

// the Events widget needs a page, so only its calendar part is run here
const src = readFileSync(new URL('../widgets/agenda/widget.js', import.meta.url), 'utf8');
const part = src.slice(src.indexOf('function inZone'), src.indexOf('let parsed = null')).replace('export function', 'function');
const parseIcs = runInNewContext(`${part}; parseIcs`, { repeats, movedDays, startsOf, isSafeUrl: () => false, Date, Intl });
const ev = (...r) => ['BEGIN:VEVENT', ...r, 'END:VEVENT'];
const read = (...events) => parseIcs(['BEGIN:VCALENDAR', ...events.flat(), 'END:VCALENDAR'].join('\r\n'), Date.parse('2026-12-29T06:00Z'));
const starts = (l) => Array.from(l, (e) => e.start.toISOString().slice(0, 16)).sort();
const Z = 'TZID=Asia/Kolkata';

test('a repeating event shows on later dates, without removed, moved or cancelled days', () => {
  const l = read(
    ev('UID:1', `DTSTART;${Z}:20261201T114500`, `DTEND;${Z}:20261201T120000`, 'RRULE:FREQ=WEEKLY;UNTIL=20270125T235959Z', `EXDATE;${Z}:20270105T114500`, 'SUMMARY:Standup', 'ORGANIZER;CN=Maya:mailto:m@x.com'),
    ev('UID:1', `RECURRENCE-ID;${Z}:20261229T114500`, `DTSTART;${Z}:20261229T170000`, 'SUMMARY:Standup'),
    ev('UID:1', `RECURRENCE-ID;${Z}:20270112T114500`, `DTSTART;${Z}:20270112T114500`, 'SUMMARY:Standup', 'STATUS:CANCELLED'),
  );
  assert.deepEqual(starts(l), ['2026-12-15T06:15', '2026-12-22T06:15', '2026-12-29T11:30', '2027-01-19T06:15']);
  assert.ok(l.filter((e) => e.end).every((e) => e.end - e.start === 15 * 60000 && e.who === 'Maya'));
});

test('single and all-day events still show, and a yearly all-day event repeats', () => {
  const l = read(
    ev('UID:1', 'DTSTART:20250601T100000Z', 'SUMMARY:Long ago'),
    ev('UID:2', 'DTSTART;VALUE=DATE:20200103', 'DTEND;VALUE=DATE:20200104', 'RRULE:FREQ=YEARLY', 'SUMMARY:Birthday'),
  );
  assert.equal(l.length, 2);
  const b = l.find((e) => e.title === 'Birthday');
  assert.equal(b.allDay, true);
  assert.deepEqual([b.start.getFullYear(), b.start.getMonth(), b.start.getDate(), b.end.getDate()], [2027, 0, 3, 4]);
});
