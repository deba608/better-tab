// Gmail accounts: every Gmail account signed in on this browser, in Gmail's own order (/u/0, /u/1,
// …). Click one to open its inbox.
//
// Found through Gmail's inbox feed (mail.google.com/mail/u/N/feed/atom), read with the browser's
// own Gmail sign-in: it says which email is signed in at each number. BetterTab asks /u/0, /u/1,
// … until a number isn't signed in. No password or token is involved, and the list is kept only
// on this computer ('gacc:list', left out of backups).
import * as store from './store.js';
import { note } from './quiet-errors.js';

export const CACHE = 'gacc:list';
const CHECKED = 'gacc:at';  // when the list was last checked, shared by every open tab
const MAX = 10;             // Google allows at most 10 signed-in accounts
const GAP = 2;              // numbers in a row with nobody signed in before we stop looking
const EVERY = 60 * 1000;    // check at most once a minute (opening many tabs is still one check)
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

// In the extension, the background script asks Gmail (js/background.js): a page asking would make
// the browser pop up a Username / Password box for the first number nobody is signed in to.
// Outside the extension (a local preview) there's no background script, so the page asks itself.
// Answers: { index, email } signed in · null nobody here · { error } Gmail couldn't be reached.
async function readSlot(u) {
  if (globalThis.chrome?.runtime?.id && chrome.runtime.sendMessage) {
    try { return await chrome.runtime.sendMessage({ type: 'gmail-slot', u }); } catch { return { error: true }; }
  }
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    // Don't follow a redirect to Google's sign-in page. That is what pops the account
    // chooser in the Chrome menu. A signed-in inbox answers here on its own.
    const r = await fetch(`https://mail.google.com/mail/u/${u}/feed/atom`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: ctrl.signal });
    if (r.type === 'opaqueredirect' || !r.ok) return null;
    const xml = await r.text();
    // <title>Gmail - Inbox for name@gmail.com</title>
    const email = ((xml.match(/<title>([^<]*)<\/title>/) || [])[1]?.match(EMAIL) || xml.match(EMAIL) || [])[0];
    return email ? { index: u, email } : null;
  } catch {
    return { error: true };
  } finally {
    clearTimeout(t);
  }
}

/**
 * [{ index, email }] in /u/N order. Looks past a number that doesn't answer (an expired sign-in,
 * an account without Gmail), and stops after GAP empty numbers in a row. Throws when Gmail
 * couldn't be reached, so the last good list is kept instead of being wiped.
 */
export async function fetchGoogleAccounts() {
  const list = [];
  let empty = 0;
  for (let u = 0; u < MAX && empty < GAP; u++) {
    const acc = await readSlot(u);
    if (acc?.error) throw new Error('Gmail couldn’t be reached');
    // Nobody here (or Gmail sent back an account we already have: past the last one).
    if (!acc?.email || list.some((a) => a.email.toLowerCase() === acc.email.toLowerCase())) { empty++; continue; }
    empty = 0;
    list.push({ index: acc.index, email: acc.email });
  }
  await store.set({ [CACHE]: list, [CHECKED]: Date.now() });
  return list;
}

/**
 * The account list. fresh: false gives the saved list straight away. Otherwise it's checked,
 * at most once a minute across all tabs, unless force (the Refresh button).
 */
let inFlight = null;
export async function loadGoogleAccounts({ fresh = true, force = false } = {}) {
  const got = await store.get([CACHE, CHECKED]);
  const cached = got[CACHE] || [];
  if (!fresh) return cached;
  if (!force && Date.now() - (got[CHECKED] || 0) < EVERY) return cached; // checked a moment ago
  inFlight ??= fetchGoogleAccounts().finally(() => { inFlight = null; });
  try { return await inFlight; } catch (e) { note('Gmail accounts not readable right now', e); return cached; }
}
