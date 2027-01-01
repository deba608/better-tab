// Next meeting: reading a calendar's private link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFeed, nextUp, callIn, plainNotes, ownerOf } from '../js/calendar-feed.js';

const ev = (...r) => ['BEGIN:VEVENT', ...r, 'END:VEVENT'];
const cal = (...events) => ['BEGIN:VCALENDAR', 'X-WR-CALNAME:me@x.com', ...events.flat(), 'END:VCALENDAR'].join('\r\n');
const at = (s) => Date.parse(s);
const read = (text, from = '2026-12-28T00:00:00Z', to = '2027-01-12T00:00:00Z') => readFeed(text, { from: at(from), to: at(to) });
const starts = (l) => l.map((e) => new Date(e.start).toISOString().slice(0, 16));

test('weekly meetings repeat, skip removed days and follow a moved one', () => {
  const l = read(cal(
    ev('UID:1', 'DTSTART;TZID=Asia/Kolkata:20261201T114500', 'DTEND;TZID=Asia/Kolkata:20261201T120000', 'RRULE:FREQ=WEEKLY;BYDAY=TU,TH', 'EXDATE;TZID=Asia/Kolkata:20261231T114500', 'SUMMARY:Standup'),
    ev('UID:1', 'RECURRENCE-ID;TZID=Asia/Kolkata:20261229T114500', 'DTSTART;TZID=Asia/Kolkata:20261229T170000', 'DTEND;TZID=Asia/Kolkata:20261229T171500', 'SUMMARY:Standup'),
  ));
  assert.deepEqual(starts(l), ['2026-12-29T11:30', '2027-01-05T06:15', '2027-01-07T06:15']);
});

test('repeats: every other week, the second Tuesday, the last Friday, a count, an end date', () => {
  const one = (rule, from, to, start = '20261201T100000Z') => starts(read(cal(ev('UID:1', `DTSTART:${start}`, `RRULE:${rule}`, 'SUMMARY:A')), from, to)).map((s) => s.slice(0, 10));
  assert.deepEqual(one('FREQ=WEEKLY;INTERVAL=2'), ['2026-12-29']);
  assert.deepEqual(one('FREQ=MONTHLY;BYDAY=2TU', '2026-12-28T00:00Z', '2027-03-01T00:00Z', '20261208T100000Z'), ['2027-01-12', '2027-02-09']);
  assert.deepEqual(one('FREQ=MONTHLY;BYDAY=-1FR', '2026-12-28T00:00Z', '2027-03-01T00:00Z', '20261127T100000Z'), ['2027-01-29', '2027-02-26']);
  assert.deepEqual(one('FREQ=DAILY;COUNT=30'), ['2026-12-28', '2026-12-29', '2026-12-30']);
  assert.deepEqual(one('FREQ=DAILY;UNTIL=20261229T235959Z'), ['2026-12-28', '2026-12-29']);
});

test('a meeting keeps its local time when the clocks change', () => {
  const l = read(cal(ev('UID:1', 'DTSTART;TZID=America/New_York:20270301T090000', 'RRULE:FREQ=WEEKLY', 'SUMMARY:A')), '2027-03-07T00:00Z', '2027-03-16T00:00Z');
  assert.deepEqual(starts(l), ['2027-03-08T14:00', '2027-03-15T13:00']);
});

test('people, call link and notes come out clean, and declined or all-day events are left out', () => {
  const l = read(cal(
    ev('UID:1', 'DTSTART:20261229T061800Z', 'DTEND:20261229T070000Z', 'SUMMARY:Launch\\, part 2', 'ATTENDEE;PARTSTAT=ACCEPTED:mailto:me@x.com', 'ATTENDEE;PARTSTAT=ACCEPTED;CN=Maya Rao:mailto:m@x.com', 'ATTENDEE;CN=kabir.shah@x.com:mai', ' lto:kabir.shah@x.com', 'ATTENDEE;CUTYPE=RESOURCE;CN=Room 4:mailto:r@x.com', 'DESCRIPTION:Pick the date.<br>Bring slides\\nJoin with Google Meet: https://meet.google.com/abc-defg-hij'),
    ev('UID:2', 'DTSTART:20261229T061200Z', 'SUMMARY:No thanks', 'ATTENDEE;PARTSTAT=DECLINED:mailto:me@x.com'),
    ev('UID:3', 'DTSTART;VALUE=DATE:20261229', 'SUMMARY:Holiday'),
    ev('UID:4', 'DTSTART:20261229T080000Z', 'SUMMARY:Off', 'STATUS:CANCELLED'),
  ));
  assert.equal(l.length, 1);
  assert.deepEqual([l[0].title, l[0].who, l[0].notes, l[0].call], ['Launch, part 2', ['Maya Rao', 'Kabir Shah'], 'Pick the date. Bring slides', { app: 'Meet', url: 'https://meet.google.com/abc-defg-hij' }]);
});

test('only real call links count', () => {
  assert.equal(callIn('see https://evil.example/meet.google.com/abc-defg-hij'), null);
  assert.equal(callIn('https://notzoom.us/j/1'), null);
  assert.equal(callIn('Zoom: https://us02web.zoom.us/j/123?pwd=a.')?.url, 'https://us02web.zoom.us/j/123?pwd=a');
  assert.equal(plainNotes('<b>Hi</b> &amp; bye'), 'Hi & bye');
  assert.equal(ownerOf('https://calendar.google.com/calendar/ical/me%40x.com/private-1/basic.ics'), 'me@x.com');
});

test('next up: calls only unless asked, and a call that is well under way gives way', () => {
  const e = (id, start, end, call) => ({ id, start, end, call, who: [] }), now = 100 * 60000;
  const l = [e('solo', now, now + 1e6), e('old', now - 20 * 60000, now + 1e6, {}), e('new', now + 5 * 60000, now + 2e6, {})];
  assert.deepEqual(nextUp(l, { now }).map((x) => x.id), ['new', 'old']);
  assert.equal(nextUp(l, { now, all: true }).length, 3);
});
