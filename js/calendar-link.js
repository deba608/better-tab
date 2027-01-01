// One calendar link for every widget: paste Google's secret iCal address once, and Events, Next meeting and any
// later calendar widget use it. Changing or removing it applies to all of them.
// It's entered in one popup, openCalendar(), from Settings, from a widget's Connect button and from a widget's settings.
// A widget that needs a calendar: set `calendar: true`, add calendarRow() to its settings, and use linkOf(w),
// readCalendar() and openCalendar(). Nothing else to set up.
import * as store from './store.js';

const KEY = 'cal:link'; // a secret address, so never in a backup (see exportBackup in app.js)
const FRESH = 5 * 60000;
export const LAST = 'meet:feed'; // what Next meeting last read, so a new tab shows it at once. Not in a backup either
let link = '';
const watchers = new Set();
const tell = (mine) => { for (const fn of watchers) fn(mine); };

/** The link a widget uses. One with its own is from before links were shared (see startLink). */
export const linkOf = (w) => w?.data?.url || link;
export async function setLink(url) {
  if (url) await store.set({ [KEY]: url }); else await store.remove(KEY);
  if (!url) { reads.clear(); await store.remove(LAST); } // nothing read from it is kept
  link = url;
  tell(true);
}
/** Is a calendar connected? */
export const hasLink = () => !!link;
/** fn(mine) after the link changed. mine: it was changed in this tab, not in another one. */
export const onLink = (fn) => { watchers.add(fn); };

/**
 * Read the saved link, before widgets are drawn. Links from when each widget had its own become the shared one.
 * A widget with a different calendar keeps it until its link is changed. True when a widget changed (save the state).
 */
export async function startLink(widgets) {
  link = (await store.get(KEY))[KEY] || '';
  const own = widgets.filter((w) => w.data?.url && ['agenda', 'meeting'].includes(w.type));
  if (!link && own.length) await store.set({ [KEY]: own[0].data.url }).then(() => { link = own[0].data.url; });
  const same = own.filter((w) => w.data.url === link);
  for (const w of same) delete w.data.url;
  store.onChange(async (changes) => {
    if (!(KEY in changes)) return;
    const now = (await store.get(KEY))[KEY] || '';
    if (now !== link) { link = now; tell(false); }
  });
  return same.length > 0;
}

/* ---------- reading: one download shared by all widgets ---------- */
const reads = new Map(), busy = new Map(), readers = new Map();
/** The calendar's text: { text, at }. Downloaded at most every 5 minutes unless forced. */
export function readCalendar(url, { force = false } = {}) {
  const hit = reads.get(url);
  if (!force && hit && Date.now() - hit.at < FRESH) return Promise.resolve(hit);
  if (busy.has(url)) return busy.get(url);
  const job = (async () => {
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(20000) });
    const text = r.ok ? await r.text() : '';
    if (!text.includes('BEGIN:VCALENDAR')) throw new Error('Calendar unavailable');
    const got = { text, at: Date.now() };
    reads.set(url, got);
    for (const [el, fn] of readers) { if (el.isConnected) fn(url); else readers.delete(el); }
    return got;
  })().finally(() => busy.delete(url));
  busy.set(url, job);
  return job;
}
export const forgetRead = (url) => { reads.delete(url); };
/** fn(url) whenever a calendar was downloaded again, for as long as el is on the page. */
export const onRead = (el, fn) => { readers.set(el, fn); };

/* ---------- the popup ---------- */
const STEPS = `
  <p class="cal-path" aria-label="Where to find it">
    <span>Settings</span><i>›</i><span>Settings for my calendars</span><i>›</i><span>Your calendar</span><i>›</i><span>Integrate calendar</span>
  </p>
  <ol class="wcn-steps cal-steps">
    <li><b>Open Google Calendar settings</b>
      <a class="cal-open" href="https://calendar.google.com/calendar/r/settings" target="_blank" rel="noopener">Open settings ↗</a></li>
    <li><b>Click your calendar in the left bar</b>
      <small>It’s under <em>Settings for my calendars</em>, usually with your name.</small></li>
    <li><b>Scroll down to “Integrate calendar”</b></li>
    <li><b>Copy “Secret address in iCal format”</b>
      <small>Use the <em>secret</em> one, not the “Public address”.</small></li>
    <li><b>Paste it here</b></li>
  </ol>
  <input class="w-input wcn-input" type="url" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" aria-label="Calendar address" autocomplete="off">
  <p class="wcn-hint" role="status">You only do this once. The link stays on this computer. Keep it private: anyone with it can see your events.</p>
  <details class="cal-other">
    <summary>Using Outlook or Apple Calendar?</summary>
    <p><b>Outlook:</b> Settings › Calendar › Shared calendars › <em>Publish a calendar</em>. Pick your calendar and “Can view all details”, press Publish, then copy the <em>ICS</em> link.</p>
    <p><b>Apple (iCloud):</b> in the Calendar app, click the share icon next to the calendar, turn on <em>Public Calendar</em> and copy the link.</p>
  </details>`;
const button = (cls, label) => `<button type="button" class="btn ${cls}">${label}</button>`;

/** The one place the calendar is connected, changed or disconnected. */
export function openCalendar() {
  if (document.querySelector('dialog.cal-pop')) return;
  const box = document.createElement('dialog');
  box.className = 'cal-pop';
  box.setAttribute('aria-label', 'Your calendar');
  const $ = (q) => box.querySelector(q), shut = () => box.close();

  function connected() {
    box.innerHTML = `<h3>Your calendar</h3><p class="cal-state" role="status">Checking…</p>
      <div class="wcn-actions">${button('danger-ghost cal-off', 'Disconnect')}<span></span>${button('ghost cal-new', 'Change link')}${button('primary cal-done', 'Done')}</div>`;
    const say = (t, bad) => { const p = $('.cal-state'); if (p) { p.textContent = t; p.classList.toggle('err', bad); } };
    readCalendar(link).then(() => say('Connected. All your calendar widgets use it.', false), () => say('Couldn’t reach your calendar. Check your internet, or change the link.', true));
    $('.cal-off').addEventListener('click', async () => { await setLink(''); shut(); });
    $('.cal-new').addEventListener('click', steps);
    $('.cal-done').addEventListener('click', shut);
    $('.cal-done').focus();
  }
  function steps() {
    box.innerHTML = `<h3>Connect your calendar</h3>${STEPS}<div class="wcn-actions"><span></span>${button('ghost cal-cancel', 'Cancel')}${button('primary cal-go', 'Connect')}</div>`;
    const input = $('input'), hint = $('.wcn-hint'), go = $('.cal-go');
    const wrong = (t) => { hint.textContent = t; hint.classList.add('err'); go.disabled = false; go.textContent = 'Connect'; };
    const submit = async () => {
      if (go.disabled) return;
      const url = input.value.trim().replace(/^webcal:/i, 'https:');
      if (!/^https:\/\//i.test(url)) { wrong('Paste the full address, starting with https://'); return; }
      go.disabled = true; go.textContent = 'Checking…';
      try { await readCalendar(url, { force: true }); } catch { wrong('That address didn’t work. Make sure it’s the secret iCal address, not the public one.'); return; }
      if (!box.isConnected) return; // closed while checking
      await setLink(url);
      shut();
    };
    go.addEventListener('click', submit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    $('.cal-cancel').addEventListener('click', shut);
    input.focus();
  }

  box.addEventListener('pointerdown', (e) => { if (e.target === box && !inside(box, e)) shut(); });
  box.addEventListener('close', () => box.remove());
  document.body.append(box);
  box.showModal();
  if (link) connected(); else steps();
}
/** A click on the popup's own edge counts as inside; one on the dimmed page doesn't. */
const inside = (el, e) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };

/** For a calendar widget's settings: a button that opens the popup. */
export const calendarRow = () => ({ label: link ? 'Calendar connection' : 'Connect calendar', run: openCalendar, keepClosed: true });
