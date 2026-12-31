// Money: what came in and went out this month, where it went against your budgets, bills to come and savings.
// The same list as the Spendings widget (js/plan-store.js, `money`). Look: money.css.
import { esc, ymd, addDays, dateOf, uid, plural, calm, I, ico, confetti } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { money as store, adoptSpends } from './plan-store.js';
import { openMenu, openCalendar, CHEVRON } from './todo-pop.js';
import { openBox, closeItem, BIN } from './planner-item.js';
import { emojisFor, splitEmoji } from './planner-core.js';
import { LEFT, RIGHT } from './planner-calendar.js';
import { M } from './planner-menu.js';
import { CATS, CURRENCIES, catName, hereCurrency, money, amount, readMoney, guessCat, billsBetween, paidId, monthOf, monthBy, asSheet } from './money-core.js';

const EVERY = [['month', 'Every month'], ['week', 'Every week'], ['year', 'Every year'], ['', 'Just once']];
const SIDES = [['bud', 'Budgets'], ['bills', 'Bills'], ['save', 'Savings']];
const SAVE = ico('<path d="M12 4v11M7.500 11L12 15.500 16.500 11M5 19.500h14"/>'.replace(/(\.\d)00/g, '$1'));

/** P: what the planner shares with its pages (js/planner.js). env: copies(type), widget(type), save(). */
export function createMoney(P, env) {
  let month = ymd().slice(0, 7), only = '', chart = 'pace', side = 'bud', fresh = '';
  let ed = null; // what's being added or changed, in its own place on the page: { kind: 'entry' | 'bill' | 'goal', id: '' for a new one, .. }
  const data = () => store.get(), cur = () => data().cur || env.widget('spending').data.cur || hereCurrency();
  const m = (n) => esc(money(n, cur(), Math.abs(n) >= 1000 ? 0 : 2));
  const put = (list, x) => store.change((d) => { const i = d[list].findIndex((y) => y.id === x.id); if (i < 0) d[list].push(structuredClone(x)); else d[list][i] = structuredClone(x); });
  function drop(list, id, says) {
    const x = structuredClone(data()[list].find((y) => y.id === id));
    if (!x) return;
    store.change((d) => { d[list] = d[list].filter((y) => y.id !== id); });
    P.toast(says, () => put(list, x));
  }
  /** Paid, or not after all. A paid bill is an entry on the day it's ticked, or on its own day when that's past. */
  function pay(id, day, ok) {
    const b = data().bills.find((x) => x.id === id), e = paidId(b, day), when = day < ymd() ? day : ymd();
    store.change((d) => { d.list = d.list.filter((x) => x.id !== e); if (ok) d.list.push({ id: e, day: when, n: b.n, v: b.v, in: b.in, cat: b.cat }); });
  }

  /* ---------------- the page ---------------- */
  const LOOK = { food: ['🍜', '#ffb59f'], groceries: ['🥦', '#a5ecc8'], transport: ['🚕', '#ffe27a'], home: ['🏠', '#a9d4fb'], bills: ['⚡', '#ffd3a3'], subs: ['📺', '#cdbcf7'], shopping: ['🛍️', '#f5b8d0'], fun: ['🎬', '#d0f96c'], health: ['💊', '#8fdcd6'], travel: ['✈️', '#8f90d6'], learning: ['📚', '#d9b48f'], gifts: ['🎁', '#ef9aa8'], other: ['🧾', '#cfcfdf'], in: ['💰', '#a5ecc8'] };
  const lookOf = (c) => LOOK[c] || LOOK.other, bubble = (c) => `<i class="mn-e" style="--c:${lookOf(c)[1]}">${lookOf(c)[0]}</i>`;
  const SAVES = ['#cdbcf7', '#a9d4fb', '#ffe27a', '#a5ecc8', '#ffb59f', '#d0f96c'], VIEWS = [['pace', 'Pace'], ['days', 'Days'], ['six', '6 months']];
  const FOR = [[/\b(camera|lens)\b/i, '📷'], [/\b(laptop|macbook|computer|pc)\b/i, '💻'], [/\b(phone|iphone)\b/i, '📱'], [/\b(car|bike|scooter)\b/i, '🚗'], [/\b(house|flat|home|deposit)\b/i, '🏡'], [/\b(rainy|emergency|safety)\b/i, '☔'], [/\b(wedding|ring)\b/i, '💍']];
  const saveEmoji = (n) => FOR.find(([re]) => re.test(n))?.[1] || emojisFor(n)[0];
  const hint = (l, p) => `<div class="mn-hint"><div class="mn-ghost" aria-hidden="true">${l.map(([e, c]) => `<i class="mn-e" style="--c:${c}">${e}</i>`).join('')}</div><p class="pg-dim">${p}</p></div>`;
  const bar = (f, c = '', over = false) => `<i class="mn-bar${over ? ' mn-over' : ''}" style="--f:${Math.min(1, f).toFixed(3)}${c ? `;--c:${c}` : ''}"></i>`;
  const typed = (n) => (n ? n.toLocaleString(cur() === '₹' ? 'en-IN' : 'en-US', { maximumFractionDigits: 2 }) : '');
  /** The line that's open: its name, how much, and what else there is to say about it. */
  function editor() {
    const d = ed, goal = d.kind === 'goal', pill = (k, label, text) => `<button type="button" data-k="${k}" data-a="mpick" data-v="${k}" aria-haspopup="true" aria-label="${label}: ${esc(text)}">${esc(text)}${CHEVRON}</button>`;
    return `<form class="mn-ed" data-f="mok" data-blank data-k="ed${d.id}" style="--c:${goal ? '#cdbcf7' : lookOf(d.in ? 'in' : d.cat)[1]}">
      <div>${goal ? '' : `<i class="mn-e">${lookOf(d.in ? 'in' : d.cat)[0]}</i>`}<input name="t" maxlength="80" autocomplete="off" placeholder="${goal ? 'What for?' : d.kind === 'bill' ? (d.in ? 'Salary' : 'Rent') : 'What was it?'}" aria-label="Name" value="${esc(d.n)}"><label><u>${esc(cur().trim())}</u><input name="v" inputmode="decimal" maxlength="14" autocomplete="off" placeholder="0" aria-label="${goal ? 'How much it costs' : 'Amount'}" value="${typed(goal ? d.of : d.v)}"></label></div>
      <div class="mn-pills">${goal ? `<label>Saved so far <input name="have" inputmode="decimal" maxlength="14" autocomplete="off" placeholder="0" aria-label="Saved so far" value="${typed(d.have)}"></label>` : `<button type="button" data-k="in" data-a="mflip" title="Change">${d.kind === 'bill' ? (d.in ? 'To get' : 'To pay') : d.in ? 'Came in' : 'Spent'}</button>${pill('day', 'Date', dayName(d.day, ymd(), 'short'))}${d.kind === 'bill' ? pill('repeat', 'Repeats', EVERY.find(([k]) => k === d.repeat)[1]) : ''}${d.in ? '' : pill('cat', 'Category', catName(d.cat))}`}
      <span class="mn-end">${d.id ? `<button type="button" class="pl-ic" data-a="mdel" aria-label="Remove" title="Remove">${BIN}</button>` : ''}<button type="button" class="pl-ic" data-a="mno" aria-label="Cancel" title="Cancel">${I.x}</button><button class="pl-ic ok" aria-label="Save" title="Save">${I.check}</button></span></div></form>`;
  }
  const form = () => P.main().querySelector('.mn-ed');
  /** What's typed so far, into ed. */
  function keep() { const f = form(); if (!f || !ed) return; ed.n = f.elements.t.value.trim(); const v = amount(f.elements.v.value); if (ed.kind === 'goal') { ed.of = v; ed.have = amount(f.elements.have.value); } else ed.v = v; }
  /** Saves what's open. false when a name or an amount is missing. */
  function save() {
    const d = ed, id = d.id || uid(), day = d.day;
    if (!d.n || !(d.kind === 'goal' ? d.of : d.v)) return false;
    ed = null;
    if (d.kind === 'goal') put('goals', { id, n: d.n, of: d.of, have: d.have });
    else if (d.kind === 'bill') put('bills', { id, n: d.n, v: d.v, in: d.in, cat: d.in ? 'in' : d.cat === 'in' ? 'other' : d.cat, day, repeat: d.repeat });
    else put('list', { id, day, n: d.n, v: d.v, in: d.in, cat: d.in ? 'in' : d.cat === 'in' ? 'other' : d.cat });
    return true;
  }
  /** Opens a line where it is. Another one that was open is saved first, if there's enough to save. */
  function openLine(kind, x, more = {}) {
    if (ed) { keep(); save(); }
    if (kind !== 'entry') side = kind === 'bill' ? 'bills' : 'save';
    ed = { kind, id: '', n: '', v: 0, in: false, cat: 'other', day: ymd(), repeat: 'month', of: 0, have: 0, own: !!x, ...x, ...more };
    P.draw();
    const f = form(); f?.scrollIntoView({ block: 'nearest' }); f?.elements.t.focus({ preventScroll: true });
    return false;
  }
  /** The month so far as a line, against an even pace to the budget. */
  function pace(t, now, today) {
    let sum = 0;
    const to = now ? +today.slice(8) : month > today.slice(0, 7) ? 0 : t.size, line = t.days.slice(0, to).map((v) => (sum += v)), top = Math.max(1, t.pot, sum) * 1.06, x = (i) => ((i / t.size) * 1000).toFixed(1), y = (v) => (200 - (v / top) * 200).toFixed(1);
    const path = `M0 200${line.map((v, i) => `L${x(i + 1)} ${y(v)}`).join('')}`;
    return `<div class="mn-pace"><svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mnfill" x2="0" y2="1"><stop class="a"/><stop class="b" offset="1"/></linearGradient></defs>${to ? `<path class="fill" d="${path}V200z"/>` : ''}${t.pot ? `<path class="even" d="M0 200L1000 ${y(t.pot)}"/>` : ''}<path class="line" d="${path}"/></svg>
      ${to ? `<b class="mn-dot" style="left:${x(to) / 10}%;top:${y(sum) / 2}%"></b>` : ''}${t.pot ? `<small class="mn-even" style="top:${y(t.pot) / 2}%">Even pace to ${m(t.pot)}</small>` : ''}
      <div class="mn-hits" style="--n:${t.size}">${t.days.map((v, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`; return `<i class="${i >= to ? 'ahead' : ''}${i > t.size * 0.7 ? ' end' : ''}">${i < to ? `<span style="--y:${y(line[i]) / 2}%"><b>${m(line[i])}</b>${esc(dayName(d, today, 'long'))}${v ? `, ${m(v)} that day` : ''}</span>` : ''}${i % 7 === 0 ? `<small>${i + 1}</small>` : ''}</i>`; }).join('')}</div></div>`;
  }
  function view() {
    const all = data(), today = ymd(), now = month === today.slice(0, 7), t = monthOf(all, month, today), last = monthOf(all, monthBy(month, -1), today);
    const name = dateOf(`${month}-01`).toLocaleDateString(undefined, { month: 'long' });
    // The same stretch of last month, so the 5th is compared with the 5th.
    const upTo = now ? +today.slice(8) : 31, before = last.days.slice(0, upTo).reduce((a, b) => a + b, 0), than = before && t.out ? Math.round((t.out / before - 1) * 100) : null;
    const due = billsBetween(all, addDays(today, -20), addDays(today, 27)).filter((x, i, l) => (x.paid ? x.day >= addDays(today, -3) : x.day < today || l.findIndex((y) => y.b === x.b && !y.paid && y.day >= today) === i)).sort((a, b) => a.paid - b.paid || a.day.localeCompare(b.day)), far = all.bills.filter((b) => !due.some((x) => x.b.id === b.id));
    const next = due.find((x) => !x.paid && !x.b.in), have = all.goals.reduce((n, g) => n + g.have, 0), of = all.goals.reduce((n, g) => n + g.of, 0), to = m;
    const tile = (c, title, big, more, small, act) => `<button type="button" class="pg-tile" style="--c:${c}" ${act}><span>${title}</span><strong>${big}</strong>${more}<small>${small}</small></button>`;
    const fill = (f) => `<div class="pg-fill" style="--f:${Math.max(0, Math.min(1, f)).toFixed(3)}"></div>`;
    const tiles = `<div class="mn-tiles" data-k="tiles">
      ${tile('#d0f96c', t.pot && t.left < 0 ? 'Over budget' : 'Left to spend', t.pot ? to(Math.abs(t.left)) : '–', t.pot ? fill(t.left / t.pot) : '', !t.pot ? 'Set a budget' : now && t.left > 0 ? `${m(t.aday)} a day` : `of ${m(t.pot)}`, 'data-a="mside" data-v="bud"')}
      ${tile('#ffd3a3', 'Spent', to(t.out), '', than === null ? plural(t.list.filter((x) => !x.in).length, 'payment') : than === 0 ? 'Same as last month' : `${Math.abs(than)}% ${than < 0 ? 'less' : 'more'} than last month`, 'data-a="madds"')}
      ${tile('#a5ecc8', 'Came in', to(t.in), '', t.in ? (t.in >= t.out ? `${m(t.in - t.out)} more than you spent` : `${m(t.out - t.in)} less than you spent`) : 'Add your pay', 'data-a="madds" data-in="1"')}
      ${tile('#a9d4fb', 'Bills to come', to(t.due), '', next ? `${esc(next.b.n)}, ${esc(dayName(next.day, today, 'short').replace(/^(Today|Tomorrow|Yesterday)$/, (w) => w.toLowerCase()))}` : all.bills.length ? 'All paid' : 'Add your bills', 'data-a="mside" data-v="bills"')}
      ${tile('#cdbcf7', 'Saved', to(have), of ? fill(have / of) : '', of ? `of ${m(of)}` : 'Start a goal', 'data-a="mside" data-v="save"')}</div>`;

    // Rent day would flatten all the others, so a day far above the usual ends at the top.
    const spent = t.days.filter(Boolean).sort((a, b) => a - b), top = Math.max(1, Math.min(spent.at(-1) || 1, (spent[spent.length >> 1] || 1) * 4));
    const days = () => `<div class="mn-days" style="--n:${t.size}">${t.days.map((v, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`; return `<div class="${d === today ? 'now' : ''}${d > today ? ' ahead' : ''}" title="${esc(dayName(d, today, 'long'))}: ${m(v)}"><i style="--f:${Math.min(1, v / top).toFixed(3)}"></i><small>${i % 7 === 0 ? i + 1 : ''}</small></div>`; }).join('')}</div>`;
    const six = () => { const l = Array.from({ length: 6 }, (_, i) => monthBy(month > monthBy(today.slice(0, 7), -5) ? today.slice(0, 7) : month, i - 5)).map((k) => { let o = 0, n = 0; for (const x of all.list) if (x.day.startsWith(k)) { if (x.in) n += x.v; else o += x.v; } return { k, o, n }; }), high = Math.max(1, ...l.flatMap((x) => [x.o, x.n]));
      return `<div class="mn-six">${l.map((x) => `<button type="button" data-a="mto" data-v="${x.k}" aria-pressed="${x.k === month}" title="In ${m(x.n)}, out ${m(x.o)}"><span><i style="--f:${(x.n / high).toFixed(3)}"></i><i class="o" style="--f:${(x.o / high).toFixed(3)}"></i></span><small>${dateOf(`${x.k}-01`).toLocaleDateString(undefined, { month: 'short' })}</small></button>`).join('')}</div>`; };
    const even = t.pot && now ? (t.pot * +today.slice(8)) / t.size - t.out : 0;
    const say = chart === 'six' ? '<b>In and out</b><span class="mn-key"><i></i>Came in<i class="o"></i>Spent</span>' : chart === 'days' ? `<b>${m(t.out / Math.max(1, now ? +today.slice(8) : t.size))} a day</b><span>on average</span>` : !t.pot ? `<b>${m(t.out)} spent</b><button type="button" class="mn-link" data-a="mbud">Set a budget</button>` : now ? `<b>${m(Math.abs(even))} ${even < 0 ? 'ahead of' : 'under'} pace</b><span>${even < 0 ? 'Slow down a little' : 'Going well'}</span>` : `<b>${m(Math.abs(t.pot - t.out))} ${t.out > t.pot ? 'over' : 'under'} budget</b>`;
    const shown = t.list.filter((x) => !only || x.cat === only), groups = [...new Set(shown.map((x) => x.day))].sort().reverse();
    const row = (x) => (ed?.kind === 'entry' && ed.id === x.id ? editor() : `<button type="button" class="mn-row" data-k="${x.id}" data-a="mone" data-id="${x.id}">${bubble(x.in ? 'in' : x.cat)}<b>${esc(x.n)}<small>${esc(catName(x.cat))}</small></b><span class="${x.in ? 'in' : ''}">${x.in ? '+' : ''}${m(x.v)}</span></button>`);
    const list = groups.map((d) => { const l = shown.filter((x) => x.day === d).reverse(), sum = l.reduce((n, x) => n + (x.in ? 0 : x.v), 0); return `<div class="mn-day" data-k="${d}"><div><small>${esc(dayName(d, today, 'long'))}</small><small>${sum ? m(sum) : ''}</small></div>${l.map(row).join('')}</div>`; }).join('');
    const board = `<section class="pg-board mn-main" data-k="main"><header class="pg-top"><h1>${esc(name)}, <span>${month.slice(0, 4)}</span></h1><span class="pl-steps"><button type="button" class="pl-ic" data-a="mstep" data-n="-1" aria-label="Month before">${LEFT}</button><button type="button" class="pl-ic" data-a="mstep" data-n="1" aria-label="Month after">${RIGHT}</button></span>
        <span class="pg-acts"><span class="pg-seg" style="--n:3;--i:${VIEWS.findIndex(([k]) => k === chart)}" role="radiogroup" aria-label="Chart">${VIEWS.map(([k, n]) => `<button type="button" role="radio" data-a="mchart" data-v="${k}" aria-checked="${k === chart}">${n}</button>`).join('')}</span><button type="button" class="pl-ic" data-a="msheet" aria-label="Download as a spreadsheet" title="Download as a spreadsheet">${SAVE}</button></span></header>
      <div class="pg-card"><div class="mn-chart" data-k="${chart}"><div class="mn-say">${say}</div>${{ pace: () => pace(t, now, today), days, six }[chart]()}</div>
        <form class="pl-new mn-add" data-f="madd"><input name="t" maxlength="120" autocomplete="off" placeholder="chai 20, or salary +50000" aria-label="Add spending or income">${only ? `<button type="button" class="mn-only" data-a="mcat" data-v="">${esc(catName(only))}${I.x}</button>` : ''}</form>
        <div class="pg-scroll mn-list">${list || `<div class="pg-empty"><div class="mn-ghost" aria-hidden="true">${['food', 'transport', 'fun', 'groceries'].map(bubble).join('')}</div><b>${only ? 'Nothing here this month' : 'Nothing this month yet'}</b><p>${only ? 'Press it again to see everything.' : 'Type what you spent and it sorts itself. “Chai 20” goes to Eating out.'}</p></div>`}</div></div></section>`;

    const spentOf = (k) => t.cats[k] || 0, used = CATS.filter(([k]) => spentOf(k) || all.budgets[k] || k === fresh).sort(([a], [b]) => spentOf(b) - spentOf(a) || (all.budgets[b] || 0) - (all.budgets[a] || 0)), rest = CATS.filter(([k]) => !used.some(([u]) => u === k));
    const limit = (k, n, v) => `<form class="mn-lim" data-f="mlim" data-blank data-id="${k}" data-k="${k}${v || 0}"><input name="t" inputmode="decimal" maxlength="14" autocomplete="off" placeholder="${k === 'all' ? 'Set one' : 'Set'}" aria-label="${n} a month" value="${typed(v)}" data-commit></form>`;
    const budgets = () => `<div class="mn-pot" data-k="pot"><small>Budget for ${esc(name)}</small><div><button type="button" data-a="mcur" aria-haspopup="true" title="Currency" aria-label="Currency: ${esc(cur().trim())}">${esc(cur().trim())}</button>${limit('all', 'Everything', all.limit)}<span>${all.limit ? `<b class="${t.out > all.limit ? 'mn-over' : ''}">${m(Math.abs(all.limit - t.out))}</b>${t.out > all.limit ? 'over' : 'left'}` : ''}</span></div><div class="mn-split">${used.filter(([k]) => spentOf(k)).map(([k, n]) => `<i data-k="s${k}" style="--c:${lookOf(k)[1]};width:${((spentOf(k) / Math.max(all.limit, t.out)) * 100).toFixed(2)}%" title="${n}, ${Math.round((spentOf(k) / t.out) * 100)}% of what you spent"></i>`).join('')}</div></div>
      <div class="pg-scroll mn-cats">${used.map(([k, n]) => { const v = spentOf(k), of = all.budgets[k] || 0, over = of && v > of; return `<div class="mn-cat${only === k ? ' on' : ''}" data-k="${k}"><button type="button" data-a="mcat" data-v="${k}" aria-pressed="${only === k}" title="Show only ${n}">${bubble(k)}<b>${n}</b><em class="${over ? 'mn-over' : ''}">${m(v)}</em></button><span>of</span>${limit(k, n, of)}${bar(v / (of || Math.max(1, t.out)), lookOf(k)[1], over)}</div>`; }).join('')}
        ${rest.length ? `<div class="mn-more" data-k="more"><small>${used.length ? 'More budgets' : 'Set a budget for'}</small>${rest.map(([k, n]) => `<button type="button" data-k="${k}" data-a="mfresh" data-v="${k}">${lookOf(k)[0]} ${n}</button>`).join('')}</div>` : ''}</div>`;
    const bill = (b, day, paid) => { if (ed?.kind === 'bill' && ed.id === b.id && ed.at === day) return editor(); const late = day && day < today && !paid; return `<div class="mn-bill${paid ? ' done' : ''}${late ? ' overdue' : ''}" data-k="${b.id}${day || ''}"><button type="button" class="mn-row" data-a="mbill" data-id="${b.id}" data-day="${day}"><i class="mn-date" style="--c:${b.in ? '#a5ecc8' : lookOf(b.cat)[1]}">${day ? `<b>${+day.slice(8)}</b><small>${dateOf(day).toLocaleDateString(undefined, { month: 'short' })}</small>` : `<small>${{ '': 'Once', week: 'Week', month: 'Month', year: 'Year' }[b.repeat]}</small>`}</i><b>${esc(b.n)}<small>${day ? esc(dayName(day, today, 'short')) : EVERY.find(([k]) => k === b.repeat)[1]}</small></b><span class="${b.in ? 'in' : ''}">${b.in ? '+' : ''}${m(b.v)}</span></button>${day ? `<button type="button" class="pl-tick" role="checkbox" aria-checked="${paid}" aria-label="${b.in ? 'Received' : 'Paid'}: ${esc(b.n)}" title="${b.in ? 'Received' : 'Paid'}" data-a="mpay" data-id="${b.id}" data-day="${day}">${I.check}</button>` : ''}</div>`; };
    const line = (kind, text) => (ed?.kind === kind && !ed.id ? editor() : `<button type="button" class="mn-plus" data-k="plus" data-a="${kind === 'bill' ? 'mbill' : 'mgoal'}">${I.plus}${text}</button>`);
    const bills = () => {
      const soon = addDays(today, 7), parts = [['Late', due.filter((x) => !x.paid && x.day < today)], ['Next 7 days', due.filter((x) => !x.paid && x.day >= today && x.day < soon)], ['Later', due.filter((x) => !x.paid && x.day >= soon)], ['Paid', due.filter((x) => x.paid)]];
      const groups = parts.map(([n, l]) => { const sum = l.reduce((a, x) => a + (x.b.in ? 0 : x.b.v), 0); return l.length ? `<div class="mn-part${n === 'Late' ? ' overdue' : ''}" data-k="${n}"><p><small>${n}</small><small>${sum ? m(sum) : ''}</small></p>${l.map((x) => bill(x.b, x.day, x.paid)).join('')}</div>` : ''; }).join('');
      return `<div class="pg-scroll mn-in">${groups}${far.length ? `<div class="mn-part" data-k="far"><p><small>Another time</small></p>${far.map((b) => bill(b, '', false)).join('')}</div>` : ''}${all.bills.length || ed ? '' : hint([['🏠', '#a9d4fb'], ['📺', '#cdbcf7'], ['💰', '#a5ecc8']], 'Rent, subscriptions, salary. Tick one and it goes in the list.')}</div>${line('bill', 'Add a bill or your pay')}`;
    };
    const savings = () => `<div class="pg-scroll mn-in mn-goals">${all.goals.map((g, i) => (ed?.kind === 'goal' && ed.id === g.id ? editor() : `<div class="mn-goal${g.have >= g.of ? ' done' : ''}" data-k="${g.id}" style="--c:${SAVES[i % SAVES.length]};--f:${Math.min(1, g.have / g.of).toFixed(3)}"><button type="button" data-a="mgoal" data-id="${g.id}"><i>${splitEmoji(g.n)[0] || saveEmoji(g.n)}</i><span><b>${esc(splitEmoji(g.n)[1] || g.n)}</b><small>${m(g.have)} of ${m(g.of)}</small></span><em>${Math.floor((g.have / g.of) * 100)}%</em></button><form data-f="msave" data-id="${g.id}"><input name="t" inputmode="decimal" maxlength="14" autocomplete="off" placeholder="Put in" aria-label="Put in for ${esc(g.n)}"></form></div>`)).join('') || (ed ? '' : hint([['✈️', '#a9d4fb'], ['📷', '#ffe27a'], ['☔', '#cdbcf7']], 'A trip, a camera, a rainy day.'))}</div>${line('goal', 'Add something to save for')}`;
    const panel = `<section class="pg-board mn-panel" data-k="side"><header class="pg-top"><span class="pg-seg" style="--n:3;--i:${SIDES.findIndex(([k]) => k === side)}" role="radiogroup" aria-label="Show">${SIDES.map(([k, n]) => `<button type="button" role="radio" data-a="mside" data-v="${k}" aria-checked="${k === side}">${n}</button>`).join('')}</span></header><div class="pg-card" data-k="${side}">${{ bud: budgets, bills, save: savings }[side]()}</div></section>`;
    return `<div class="pg mn">${tiles}${board}${panel}</div>`;
  }

  /* ---------------- popups ---------------- */
  const pick = (k, label, text) => `<div class="pl-f"><span>${label}</span><button type="button" class="td-pick" data-p="${k}" aria-haspopup="true" aria-label="${label}: ${esc(text)}"><span>${esc(text)}</span>${CHEVRON}</button></div>`;
  /** A bill opened from Today or the Calendar. On this page things are changed where they are. */
  function openBill(b) {
    const d = { ...b };
    openBox('Bill', (form) => {
      const draw = () => {
        form.innerHTML = `<div class="pl-seg" role="radiogroup" aria-label="Kind">${[['', 'To pay'], ['1', 'To get']].map(([k, n]) => `<button type="button" role="radio" data-in="${k}" aria-checked="${d.in === !!k}">${n}</button>`).join('')}</div>
          <input class="pl-in pl-name" name="n" maxlength="80" autocomplete="off" aria-label="Name" value="${esc(d.n)}"><label class="pl-f"><span>Amount</span><input class="pl-in mn-n" name="v" inputmode="decimal" maxlength="14" autocomplete="off" aria-label="Amount" value="${esc(String(d.v))}"></label>
          ${d.in ? '' : pick('cat', 'Category', catName(d.cat))}${pick('day', 'Next on', dayName(d.day, ymd(), 'long'))}${pick('repeat', 'Repeats', EVERY.find(([k]) => k === d.repeat)[1])}
          <div class="pl-pop-foot"><button type="button" class="pl-btn ic" data-x="del" aria-label="Remove" title="Remove">${BIN}</button><span></span><button type="button" class="pl-btn" data-x="no">Cancel</button><button class="pl-btn main">Save</button></div>`;
      };
      const set = (k, v) => { d.n = form.elements.n.value; d.v = form.elements.v.value; d[k] = v; draw(); form.querySelector(`[data-p="${k}"]`)?.focus({ preventScroll: true }); };
      form.addEventListener('click', (e) => {
        const b = e.target.closest('button'), p = b?.dataset.p;
        if (!b) return;
        if ('in' in b.dataset) set('in', !!b.dataset.in);
        if (p === 'cat') openMenu(b, 'Category', CATS.map(([value, label]) => ({ value, label })), d.cat, (v) => set('cat', v));
        if (p === 'day') openCalendar(b, d.day, (v) => set('day', v), { clear: false });
        if (p === 'repeat') openMenu(b, 'Repeats', EVERY.map(([value, label]) => ({ value, label })), d.repeat, (v) => set('repeat', v));
        if (b.dataset.x === 'no') closeItem();
        if (b.dataset.x === 'del') { closeItem(); drop('bills', d.id, 'Removed'); }
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const n = form.elements.n.value.trim(), v = amount(form.elements.v.value);
        if (!n || !v) return form.elements[n ? 'v' : 'n'].focus();
        put('bills', { ...d, n, v, cat: d.in ? 'in' : d.cat === 'in' ? 'other' : d.cat });
        closeItem();
      });
      draw(); form.elements.n.focus();
    });
  }
  const at = (id) => data().bills.find((b) => b.id === id);
  return {
    view,
    on: {
      mone: (b) => openLine('entry', data().list.find((x) => x.id === b.dataset.id)),
      mbill: (b) => openLine('bill', b.dataset.id ? at(b.dataset.id) : null, { at: b.dataset.day || '' }),
      mgoal: (b) => openLine('goal', b.dataset.id ? data().goals.find((g) => g.id === b.dataset.id) : null),
      mchart: (b) => { chart = b.dataset.v; },
      madds: (b) => { const i = P.main().querySelector('.mn-add input'); if (b.dataset.in) i.value = '+'; i.focus({ preventScroll: true }); return false; },
      mside: (b) => { if (ed) { keep(); if (ed.kind !== 'entry') { save(); ed = null; } } side = b.dataset.v; },
      mbud: () => { side = 'bud'; P.draw(); P.main().querySelector('.mn-pot input').focus({ preventScroll: true }); return false; },
      mcur: (b) => { openMenu(b, 'Currency', CURRENCIES.map((value) => ({ value, label: value.trim() })), cur(), (v) => store.change((d) => { d.cur = v; })); return false; },
      mlim: (t, f) => { const k = f.dataset.id, v = amount(t); fresh = ''; store.change((d) => { if (k === 'all') d.limit = v; else if (v) d.budgets[k] = v; else delete d.budgets[k]; }); },
      mfresh: (b) => { fresh = b.dataset.v; P.draw(); P.main().querySelector(`.mn-lim[data-id="${fresh}"] input`).focus(); return false; },
      mflip: () => { keep(); ed.in = !ed.in; },
      mpick: (b) => {
        const k = b.dataset.v, set = (v) => { if (!ed) return; keep(); ed[k] = v; if (k === 'cat') ed.own = true; P.draw(); };
        if (k === 'day') openCalendar(b, ed.day, set, { clear: false });
        else openMenu(b, b.getAttribute('aria-label'), k === 'cat' ? CATS.map(([value, label]) => ({ value, label })) : EVERY.map(([value, label]) => ({ value, label })), ed[k], set);
        return false;
      },
      mno: () => { ed = null; },
      mdel: () => { const { kind, id } = ed; ed = null; drop({ entry: 'list', bill: 'bills', goal: 'goals' }[kind], id, 'Removed'); },
      mok: (t, f) => { keep(); if (!save()) { f.elements[ed.n ? 'v' : 't'].focus(); return false; } },
      mpay: (b) => { pay(b.dataset.id, b.dataset.day, b.getAttribute('aria-checked') !== 'true'); return false; },
      mstep: (b) => { month = monthBy(month, +b.dataset.n); only = ''; },
      mto: (b) => { month = b.dataset.v; only = ''; },
      mcat: (b) => { only = only === b.dataset.v ? '' : b.dataset.v; },
      madd: (t, f) => {
        const now = ymd(), x = readMoney(t, month === now.slice(0, 7) ? now : month < now.slice(0, 7) ? addDays(`${monthBy(month, 1)}-01`, -1) : `${month}-01`), i = f.elements.t;
        if (!x) { i.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 240); P.toast('Add an amount too, like chai 20'); setTimeout(() => { i.value = t; }, 0); return false; }
        const e = { id: uid(), ...x, cat: x.in ? 'in' : guessCat(x.n, data().list) };
        put('list', e);
        const row = document.querySelector(`.mn-list [data-id="${e.id}"]`);
        if (row && !calm()) row.animate([{ background: 'color-mix(in srgb, var(--p-lime) 75%, transparent)', translate: '0 -10px', opacity: 0 }, { background: 'color-mix(in srgb, var(--p-lime) 60%, transparent)', translate: '0', opacity: 1, offset: 0.35 }, { background: 'color-mix(in srgb, var(--p-lime) 0%, transparent)' }], { duration: 900, easing: 'cubic-bezier(.32, .72, 0, 1)' });
        return false;
      },
      msave: (t, f) => {
        const g = data().goals.find((x) => x.id === f.dataset.id), less = /^[-−]/.test(t), v = amount(t.replace(/^[-−+]/, ''));
        if (!g || !v) return false;
        const was = g.have, have = Math.max(0, was + (less ? -v : v));
        store.change((d) => { const x = d.goals.find((y) => y.id === g.id); if (x) x.have = have; });
        if (was < g.of && have >= g.of) confetti(f);
        return false;
      },
      msheet: () => {
        const l = data().list;
        if (!l.length) { P.toast('Nothing to download yet'); return false; }
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff', asSheet(l)], { type: 'text/csv' })), download: 'money.csv' });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        P.toast(`${plural(l.length, 'line')} saved to Downloads`);
        return false;
      },
    },
    /** Typing in the open line: its category follows its name, and Esc puts it away. */
    bind(main) {
      main.addEventListener('input', (e) => { if (!e.target.closest('.mn-ed') || !ed) return; keep(); if (e.target.name !== 't' || ed.own || ed.in || ed.kind === 'goal') return; const c = guessCat(e.target.value.trim(), data().list); if (c !== ed.cat) { ed.cat = c; P.draw(); } });
      main.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.closest('.mn-ed')) { e.preventDefault(); ed = null; P.draw(); } });
    },
    leave() { if (ed) { keep(); save(); ed = null; } fresh = ''; },
    /** Bills on these days, for Today and the Calendar: day → its bills. */
    between(a, b) {
      const out = new Map();
      if (data().bills.length) for (const x of billsBetween(data(), a, b)) out.set(x.day, [...(out.get(x.day) || []), { kind: 'bill', key: `b${x.b.id}`, id: x.b.id, title: x.b.n, day: x.day, time: '', to: '', done: x.paid, sum: `${x.b.in ? '+' : ''}${money(x.b.v, cur())}` }]);
      return out;
    },
    menuAt(t) {
      const one = t.closest('.mn-list [data-a="mone"]')?.dataset.id, cat = t.closest('.mn-cat')?.dataset.k, goal = t.closest('.mn-goal')?.dataset.k, b = t.closest('.mn-bill');
      if (one) { const x = data().list.find((y) => y.id === one), now = { ...x, id: uid(), day: ymd() }; return { items: [{ icon: M.edit, label: 'Change', run: () => openLine('entry', x) }, { icon: M.copy, label: 'Again today', run: () => put('list', now) }, null, { icon: M.bin, label: 'Remove', run: () => drop('list', one, 'Removed') }] }; }
      if (b) return this.billMenu(b.querySelector('[data-id]').dataset.id, b.querySelector('[data-id]').dataset.day, () => b.querySelector('.mn-row').click());
      if (goal) return { items: [{ icon: M.edit, label: 'Change', run: () => openLine('goal', data().goals.find((g) => g.id === goal)) }, { icon: M.plus, label: 'Put money in', run: () => P.main().querySelector(`.mn-goal[data-k="${goal}"] input`).focus() }, null, { icon: M.bin, label: 'Remove', run: () => drop('goals', goal, 'Removed') }] };
      if (cat) { const was = data().budgets[cat]; return { items: [{ icon: M.filter, label: only === cat ? 'Show everything' : 'Show only this', run: () => { only = only === cat ? '' : cat; P.draw(); } }, { icon: M.edit, label: was ? 'Change budget' : 'Set a budget', run: () => P.main().querySelector(`.mn-lim[data-id="${cat}"] input`).select() }, null, was && { icon: M.bin, label: 'Remove budget', run: () => { store.change((d) => { delete d.budgets[cat]; }); P.toast('Budget removed', () => store.change((d) => { d.budgets[cat] = was; })); } }] }; }
    },
    billMenu(id, day, change = () => openBill(at(id))) {
      const x = at(id), paid = day && data().list.some((y) => y.id === paidId(x, day));
      return { items: [day && { icon: paid ? M.undo : M.check, label: paid ? 'Not paid' : x.in ? 'Received' : 'Paid', run: () => pay(id, day, !paid) }, { icon: M.edit, label: 'Change', run: change }, null, { icon: M.bin, label: 'Remove', run: () => drop('bills', id, 'Removed') }] };
    },
    open: (id) => openBill(at(id)),
    /** Lists the Spendings widgets kept for themselves, before they shared this one. */
    async adopt() { const all = [...env.copies('spending').map(({ w }) => w), env.widget('spending')]; for (const w of new Set(all)) await adoptSpends(w.data, env.save); },
    find: (has) => [
      ...data().list.filter((x) => has(x.n)).reverse().slice(0, 12).map((x) => ({ kind: 'Money', title: `${x.n}, ${money(x.v, cur())}`, sub: dayName(x.day, ymd()), to: () => { month = x.day.slice(0, 7); only = ''; } })),
      ...data().bills.filter((x) => has(x.n)).map((x) => ({ kind: 'Bill', title: x.n, sub: money(x.v, cur()), to: () => {} })), ...data().goals.filter((x) => has(x.n)).map((x) => ({ kind: 'Saving', title: x.n, sub: `${money(x.have, cur())} of ${money(x.of, cur())}`, to: () => {} })),
    ],
  };
}
