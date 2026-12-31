// Money's rules, shared by the planner's Money page and the Spendings widget: reading "chai 20", categories, bills, sums. No DOM in here.
import { ymd, addDays, dateOf } from './widget-kit.js';
import { isOn } from './planner-core.js';

const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const goodId = (v) => typeof v === 'string' && /^[\w-]{1,80}$/.test(v);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+new Date(`${v}T12:00`));
const price = (v) => (Number.isFinite(v) && v > 0 && v <= 1e13 ? Math.round(v * 100) / 100 : 0);

export const CURRENCIES = ['₹', '$', '€', '£', '¥', '₩', 'A$', 'C$', 'R$', 'CHF ', 'AED ', 'S$', '₺', 'zł ', 'kr '];
export function hereCurrency() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const region = (globalThis.navigator?.language || '').split('-')[1];
  return /Kolkata|Calcutta/.test(tz) || region === 'IN' ? '₹' : region === 'GB' || tz === 'Europe/London' ? '£' : tz.startsWith('Europe/') ? '€' : tz === 'Asia/Tokyo' ? '¥' : '$';
}
export const money = (n, cur, digits = 2) => `${n < 0 ? '−' : ''}${cur}${Math.abs(n).toLocaleString(cur === '₹' ? 'en-IN' : undefined, { maximumFractionDigits: digits })}`;
/** An amount as people type it: "1,200", "₹1.5k". 0 when it isn't one. */
export function amount(text) {
  const m = String(text).replace(/[,\s]/g, '').match(/^\D*(\d+(?:\.\d+)?)(k?)$/i);
  return m ? price(+m[1] * (m[2] ? 1000 : 1)) : 0;
}

export const CATS = [
  ['food', 'Eating out', /\b(chai|tea|coffee|lunch|dinner|breakfast|brunch|snacks?|pizza|burger|biryani|dosa|momos?|juice|restaurant|cafe|swiggy|zomato|uber ?eats|doordash|deliveroo|starbucks|mcdonald'?s|kfc|dominos?)\b/i],
  ['groceries', 'Groceries', /\b(grocer\w*|milk|bread|eggs|vegetables?|veggies|fruits?|rice|atta|supermarket|blinkit|zepto|instamart|bigbasket|dmart|tesco|aldi|lidl|walmart|costco)\b/i],
  ['transport', 'Getting around', /\b(auto|bus|metro|train|taxi|cab|uber|ola|rapido|lyft|petrol|diesel|fuel|gas|parking|toll|rickshaw)\b/i],
  ['home', 'Home', /\b(rent|mortgage|maid|furniture|repairs?|plumber|cleaning|society|maintenance)\b/i],
  ['bills', 'Bills', /\b(electricity|power|water bill|wi-?fi|internet|broadband|phone|mobile|recharge|insurance|emi|loan|tax|airtel|jio)\b/i],
  ['subs', 'Subscriptions', /\b(netflix|spotify|prime|hotstar|youtube|disney|icloud|google one|adobe|figma|notion|chatgpt|claude|subscription|github|canva)\b/i],
  ['shopping', 'Shopping', /\b(clothes|shoes|shirt|jeans|amazon|flipkart|myntra|ikea|headphones|laptop|gadgets?|zara|h&m)\b/i],
  ['fun', 'Fun', /\b(movies?|cinema|games?|concert|party|drinks|beer|bar|steam|playstation|tickets?|bowling)\b/i],
  ['health', 'Health', /\b(gym|doctor|dentist|medicines?|pharmacy|hospital|haircut|salon|protein|yoga)\b/i],
  ['travel', 'Travel', /\b(flights?|hotel|airbnb|trip|visa|luggage|hostel)\b/i],
  ['learning', 'Learning', /\b(books?|course|class|tuition|udemy|school|college|fees)\b/i],
  ['gifts', 'Gifts', /\b(gifts?|birthday|donation|charity|flowers)\b/i],
  ['other', 'Everything else', null],
];
export const catName = (id) => (id === 'in' ? 'Income' : CATS.find(([k]) => k === id)?.[1] || 'Everything else');
/** Where something belongs: where the same thing went last time, else by its name. */
export function guessCat(name, list = []) {
  const n = name.toLowerCase(), last = list.findLast((x) => !x.in && x.n.toLowerCase() === n);
  return last?.cat || CATS.find(([, , re]) => re?.test(name))?.[0] || 'other';
}
/** "chai 20", "20 chai", "salary +50000", "bus 40 yesterday" → { n, v, in, day }, or null without a price. */
export function readMoney(text, today = ymd()) {
  let day = today, t = text.replace(/\s+/g, ' ').trim().replace(/\byesterday\b/i, () => { day = addDays(today, -1); return ''; }).replace(/\btoday\b/i, '').replace(/\s+/g, ' ').trim();
  const num = '([+]?)\\s?(?:[₹$€£¥]|rs\\.?\\s?)?(\\d[\\d,]*(?:\\.\\d+)?)(k?)', m = t.match(new RegExp(`(?:^|\\s)${num}$`, 'i')) || t.match(new RegExp(`^${num}(?=\\s)`, 'i')), v = m && amount(m[2] + m[3]);
  if (!v) return null;
  const n = t.replace(m[0], ' ').replace(/\s+/g, ' ').trim() || (m[1] ? 'Income' : 'Something');
  return { n: (n[0].toUpperCase() + n.slice(1)).slice(0, 80), v, in: !!m[1] || /^(salary|refund|cashback|bonus|interest|dividend|payday|freelance)\b/i.test(n), day };
}

export function cleanMoney(v) {
  const m = obj(v) ? v : {}, seen = new Set(), once = (x) => obj(x) && goodId(x.id) && !seen.has(x.id) && seen.add(x.id);
  const cat = (x) => (x.in ? 'in' : CATS.some(([k]) => k === x.cat) ? x.cat : 'other'), arr = (l) => (Array.isArray(l) ? l : []);
  return {
    cur: CURRENCIES.includes(m.cur) ? m.cur : '', limit: price(m.limit),
    budgets: Object.fromEntries(Object.entries(obj(m.budgets) ? m.budgets : {}).filter(([k, n]) => CATS.some(([c]) => c === k) && price(n)).map(([k, n]) => [k, price(n)])),
    list: arr(m.list).filter((x) => once(x) && isDay(x.day) && price(x.v)).slice(-30000).map((x) => ({ id: x.id, day: x.day, n: str(x.n, 80) || 'Something', v: price(x.v), in: !!x.in, cat: cat(x) })),
    bills: arr(m.bills).filter((x) => once(x) && isDay(x.day) && price(x.v) && str(x.n, 80)).slice(0, 300).map((x) => ({ id: x.id, n: str(x.n, 80), v: price(x.v), in: !!x.in, cat: cat(x), day: x.day, repeat: ['', 'week', 'month', 'year'].includes(x.repeat) ? x.repeat : 'month' })),
    goals: arr(m.goals).filter((x) => once(x) && str(x.n, 80) && price(x.of)).slice(0, 100).map((x) => ({ id: x.id, n: str(x.n, 80), of: price(x.of), have: price(x.have) })),
  };
}
/** A bill that's paid is an entry with this id, so deleting the entry un-pays it. */
export const paidId = (bill, day) => `${bill.id}_${day}`.slice(-80);
/** Bills falling on the days from a to b, soonest first: { b, day, paid }. */
export function billsBetween(m, a, b) {
  const paid = new Set(m.list.map((x) => x.id)), out = [];
  for (let d = a; d <= b; d = addDays(d, 1)) for (const x of m.bills) if (isOn(x, d)) out.push({ b: x, day: d, paid: paid.has(paidId(x, d)) });
  return out;
}
/** A month in numbers. month: 'YYYY-MM'. */
export function monthOf(m, month, today = ymd()) {
  const d = dateOf(`${month}-01`), size = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), list = m.list.filter((x) => x.day.startsWith(month)), days = Array(size).fill(0), cats = {};
  let out = 0, inn = 0;
  for (const x of list) if (x.in) inn += x.v; else { out += x.v; days[+x.day.slice(8) - 1] += x.v; cats[x.cat] = (cats[x.cat] || 0) + x.v; }
  const end = `${month}-${size}`, now = today.slice(0, 7) === month, due = now ? billsBetween(m, `${month}-01`, end).filter((x) => !x.paid && !x.b.in).reduce((n, x) => n + x.b.v, 0) : 0;
  // What can still be spent each day: the budget less what's gone, bills still to come and, with no budget set, income so far.
  const pot = m.limit || inn, left = pot - out - due, togo = now ? size - +today.slice(8) + 1 : 0;
  return { list, out, in: inn, days, cats, size, due, pot, left, togo, aday: togo && pot ? Math.max(0, left) / togo : 0 };
}
export const monthBy = (month, n) => { const d = dateOf(`${month}-01`); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)).slice(0, 7); };
/** Everything as a sheet for Excel or Numbers. A text that starts like a formula is kept as text. */
export function asSheet(list) {
  const cell = (t) => { const s = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  return ['Date,Name,Category,Amount', ...[...list].sort((a, b) => a.day.localeCompare(b.day)).map((x) => [x.day, cell(x.n), cell(catName(x.cat)), x.in ? x.v : -x.v].join(','))].join('\r\n');
}
