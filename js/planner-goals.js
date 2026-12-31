// The planner's Goals page: the year's goals as cards with their steps and pace, what matters right now, and days to look forward to.
// The year's goals are in js/plan-store.js (`plan`), "Right now" is the Goals widget's list and "Coming up" the Countdown widget's. Look: pages.css.
import { esc, ymd, dateOf, uid, plural, clamp, calm, confetti, daysTo, I } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { openCalendar, CHEVRON } from './todo-pop.js';
import { plan } from './plan-store.js';
import { COLORS, colorsIn, splitEmoji, emojisFor, goalPart, goalPace, readGoal } from './planner-core.js';
import { openBox, closeItem, BIN, EMOJIS, segs } from './planner-item.js';
import { newDay } from '../widgets/goals/widget.js';
import { nextOf, readDay } from '../widgets/countdown/widget.js';
import { LEFT, RIGHT } from './planner-calendar.js';
import { M } from './planner-menu.js';

const TURN = [1, 4, 3, 5, 6, 2, 7, 8, 0, 9], AWAY = ['#a9d4fb', '#ffd3a3', '#cdbcf7', '#a5ecc8', '#ffe27a', '#ffb59f'];
const IDEAS = ['Read 12 books', 'Run 100 km', 'Learn a language', 'Save for a trip', 'Ship 4 projects', 'Post 50 videos'];
const OWN = [[/\b(flat|house|home|move)\b/i, '🏡'], [/\b(spanish|french|german|japanese|hindi|language)\b/i, '🗣️'], [/\b(videos?|youtube|reels?)\b/i, '🎥'], [/\b(posts?|followers|subscribers)\b/i, '📣'], [/\b(save|saving|money|invest\w*)\b/i, '💰'], [/\b(ship|projects?|launch|app)\b/i, '🚀'], [/\b(learn|course)\b/i, '🎓'], [/\b(weight|kg|marathon|km)\b/i, '🏅']], ELSE = ['🎯', '🌱', '🏆', '⭐', '🧭'];
const day = (d, o = { day: 'numeric', month: 'short' }) => dateOf(d).toLocaleDateString(undefined, o);
const edit = (id, fn) => plan.change((d) => { const g = d.year.find((x) => x.id === id); if (g) fn(g, d); });

const guess = (name, i) => { const [first] = emojisFor(name); return first !== '✨' && !/\bvideos?\b/i.test(name) ? first : OWN.find(([re]) => re.test(name))?.[1] || ELSE[i % ELSE.length]; };

export function createGoals(P, env) {
  let year = new Date().getFullYear(), fresh = '';
  const all = () => plan.get().year.filter((g) => g.y === year), get = (id) => plan.get().year.find((g) => g.id === id);
  const now = () => env.widget('goals').data, soon = () => env.widget('countdown').data;
  function look(g, i = 0) {
    const [own, name] = splitEmoji(g.t);
    return { e: g.e || own || guess(name, i), name: name || g.t, c: g.c || COLORS[TURN[i % TURN.length]][0] };
  }

  /* ---------------- the year's goals ---------------- */
  function says(g) {
    const t = ymd(), f = goalPart(g), by = g.by || '', left = by ? daysTo(by) : NaN, due = by ? (left < 0 ? `Was due ${day(by)}` : left === 0 ? 'Due today' : left < 15 ? `${plural(left, 'day')} left` : `By ${day(by)}`) : '';
    if (f >= 1) return ['Done', 'ok'];
    if (year !== +t.slice(0, 4) || (g.of === 1 && !g.steps?.length)) return [due, left < 0 ? 'late' : ''];
    const gap = Math.floor((goalPace(g) - f) * (g.of > 1 ? g.of : g.steps.length));
    if (left <= 0) return [due, 'late'];
    return gap >= 1 ? [`${g.of > 1 ? gap : plural(gap, 'step')} behind`, 'late'] : [`On track${due ? `, ${due[0].toLowerCase()}${due.slice(1)}` : ''}`, ''];
  }
  function card(g, i) {
    const { e, name, c } = look(g, i), f = goalPart(g), ok = f >= 1, [word, tone] = says(g), steps = g.steps || [], pace = year === +ymd().slice(0, 4) && !ok && (g.of > 1 || steps.length) ? goalPace(g) : 0;
    const shown = [...steps.filter((s) => !s.ok), ...steps.filter((s) => s.ok)].slice(0, 3), more = steps.length - shown.length;
    return `<article class="go-card${ok ? ' done' : ''}${fresh === g.id ? ' new' : ''}" data-k="${g.id}" style="--c:${c}">
      <button type="button" class="go-top" data-a="gopen" data-id="${g.id}" title="Change"><i>${esc(e)}</i><b>${esc(name)}</b></button>
      ${shown.length ? `<div class="go-steps">${shown.map((s) => `<button type="button" role="checkbox" data-k="${s.id}" aria-checked="${s.ok}" data-a="gstep" data-id="${g.id}" data-s="${s.id}"><i>${I.check}</i><span>${esc(s.t)}</span></button>`).join('')}${more > 0 ? `<small>${more} more</small>` : ''}</div>` : g.note ? `<p class="go-note">${esc(g.note)}</p>` : ''}
      <div class="go-foot"><div><strong>${g.of > 1 ? `${g.n}<i>/${g.of}</i>` : steps.length ? `${steps.filter((s) => s.ok).length}<i>/${steps.length}</i>` : ok ? 'Done' : ''}</strong><small class="${tone}">${esc(g.of === 1 && !steps.length && ok ? 'Well done' : word)}</small></div>
        ${g.of > 1 ? `<span><button type="button" class="he-b ic" data-a="gset" data-id="${g.id}" data-n="${g.n - 1}" aria-label="One less" title="One less" ${g.n ? '' : 'disabled'}>${I.minus}</button><button type="button" class="he-b ic" data-a="gset" data-id="${g.id}" data-n="${g.n + 1}" aria-label="One more" title="One more" ${ok ? 'disabled' : ''}>${ok ? I.check : I.plus}</button></span>` : `<button type="button" class="go-ok" role="checkbox" aria-checked="${ok}" data-a="gset" data-id="${g.id}" data-n="${ok ? 0 : 1}" aria-label="Done: ${esc(name)}" title="Done">${I.check}</button>`}</div>
      ${g.of > 1 || steps.length ? `<div class="go-bar" style="--f:${f.toFixed(3)};--p:${pace.toFixed(3)}">${pace > 0.02 && pace < 0.99 ? '<em title="Where an even pace would be today"></em>' : ''}</div>` : ''}</article>`;
  }
  /** The year as twelve months, filled up to today, with the goals that have a last day on theirs. */
  function months(list) {
    const t = ymd(), pins = {};
    list.forEach((g, i) => { if (g.by?.slice(0, 4) === String(year)) (pins[+g.by.slice(5, 7) - 1] ||= []).push([g, look(g, i)]); });
    return `<div class="go-months">${Array.from({ length: 12 }, (_, m) => {
      const k = `${year}-${String(m + 1).padStart(2, '0')}`, size = new Date(year, m + 1, 0).getDate(), f = k < t.slice(0, 7) ? 1 : k > t.slice(0, 7) ? 0 : +t.slice(8) / size;
      return `<div class="${k === t.slice(0, 7) ? 'now' : ''}"><span>${(pins[m] || []).slice(0, 3).map(([g, l]) => `<button type="button" data-a="gopen" data-id="${g.id}" style="--c:${l.c}" title="${esc(l.name)}, ${esc(day(g.by))}" aria-label="${esc(l.name)}, ${esc(day(g.by))}">${esc(l.e)}</button>`).join('')}</span><i style="--f:${f.toFixed(3)}"></i><small>${day(`${k}-01`, { month: 'short' })}</small></div>`;
    }).join('')}</div>`;
  }
  function board() {
    const list = all(), left = IDEAS.filter((t) => !list.some((g) => g.t.toLowerCase() === t.toLowerCase())), order = list.map((g, i) => [g, i]).sort(([a], [b]) => (goalPart(a) >= 1) - (goalPart(b) >= 1));
    return `<section class="pg-board go-board" data-k="board"><header class="pg-top"><h1>Goals, <span>${year}</span></h1><span class="pl-steps"><button type="button" class="pl-ic" data-a="year" data-n="-1" aria-label="Year before">${LEFT}</button><button type="button" class="pl-ic" data-a="year" data-n="1" aria-label="Year after">${RIGHT}</button></span><span class="pg-acts"><button type="button" class="cl-add" data-a="gopen">${I.plus}New goal</button></span></header>
      <div class="pg-card">${months(list)}<div class="pg-scroll go-in">${list.length ? `<div class="go-cards" data-k="cards">${order.map(([g, i]) => card(g, i)).join('')}</div>` : `<div class="pg-empty"><div class="mn-ghost" aria-hidden="true">${[['📚', '#ffd3a3'], ['🏃', '#a5ecc8'], ['✈️', '#a9d4fb'], ['🚀', '#cdbcf7']].map(([e, c]) => `<i class="mn-e" style="--c:${c}">${e}</i>`).join('')}</div><b>What do you want from ${year}?</b><p>Two or three goals you care about beat ten you forget.</p><div class="go-ideas">${left.map((t) => `<button type="button" data-a="gidea" data-v="${t}">${t}</button>`).join('')}</div></div>`}</div>
        <form class="pl-new go-new" data-f="goal"><input name="t" maxlength="120" autocomplete="off" placeholder="New goal, like read 12 books" aria-label="New goal for the year"></form></div></section>`;
  }

  function tiles() {
    const t = ymd(), list = all(), done = list.filter((g) => goalPart(g) >= 1).length, part = list.length ? list.reduce((n, g) => n + goalPart(g), 0) / list.length : 0;
    const y = +t.slice(0, 4), days = (new Date(year + 1, 0, 1, 12) - new Date(year, 0, 1, 12)) / 864e5, gone = year < y ? days : year > y ? 0 : Math.round((dateOf(t) - dateOf(`${year}-01-01`)) / 864e5) + 1, next = list.filter((g) => g.by >= t && goalPart(g) < 1).sort((a, b) => a.by.localeCompare(b.by))[0];
    const fill = (f) => `<div class="pg-fill" style="--f:${f.toFixed(3)}"></div>`, n = next && daysTo(next.by);
    return `<div class="ha-tiles go-tiles" data-k="tiles"><div class="pg-tile" style="--c:#d0f96c"><span>Done</span><strong>${done}<i>/${list.length}</i></strong><div class="ct-segs">${list.length <= 12 ? list.map((_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('') : ''}</div><small>${!list.length ? 'Add your first goal' : done === list.length ? 'Every one of them' : `${list.length - done} to go`}</small></div>
      <div class="pg-tile" style="--c:#cdbcf7"><span>On the way</span><strong>${Math.round(part * 100)}<i>%</i></strong>${fill(part)}<small>of all your goals</small></div>
      <div class="pg-tile" style="--c:#a9d4fb"><span>The year</span><strong>${year < y ? 0 : days - gone}<i> days left</i></strong>${fill(gone / days)}<small>${Math.round((gone / days) * 100)}% gone</small></div>
      ${next ? `<button type="button" class="pg-tile" style="--c:#ffd3a3" data-a="gopen" data-id="${next.id}"><span>Next up</span><strong>${n || 'Today'}${n ? `<i> ${n === 1 ? 'day' : 'days'}</i>` : ''}</strong><small>${esc(look(next).name)}</small></button>` : '<div class="pg-tile" style="--c:#ffd3a3"><span>Next up</span><strong>–</strong><small>Give a goal a last day</small></div>'}</div>`;
  }

  /* ---------------- right now, and coming up ---------------- */
  function rightNow() {
    const d = now(); d.list ||= []; if (newDay(d)) env.save();
    const l = d.list, left = l.filter((x) => !x.ok).length;
    return `<section class="pg-card go-now" data-k="now"><div class="pg-h"><b>Right now</b>${l.length ? `<span>${left ? `${left} to go` : 'All done'}</span>` : ''}</div><div class="pg-scroll">${l.map((x) => `<div class="go-row${x.ok ? ' done' : ''}" data-k="${x.id}"><button type="button" class="pl-tick" role="checkbox" aria-checked="${!!x.ok}" aria-label="Done: ${esc(x.t)}" data-a="ntick" data-id="${x.id}">${I.check}</button><form data-f="nset" data-id="${x.id}" data-blank><input name="t" value="${esc(x.t)}" maxlength="80" autocomplete="off" aria-label="Goal" data-commit></form><button type="button" class="pl-ic" data-a="ndel" data-id="${x.id}" aria-label="Remove ${esc(x.t)}" title="Remove">${I.x}</button></div>`).join('') || '<p class="pg-dim">The few things that matter most today.</p>'}</div>
      <form class="pl-new" data-f="nadd"><input name="t" maxlength="80" autocomplete="off" placeholder="Next goal" aria-label="New goal for now"></form></section>`;
  }
  function coming() {
    const t = ymd(), l = (soon().list || []).filter((e) => e.date).map((e) => ({ ...e, day: nextOf(e) })).filter((e) => e.day >= t).sort((a, b) => a.day.localeCompare(b.day));
    return `<section class="pg-card go-soon" data-k="soon"><div class="pg-h"><b>Coming up</b><button type="button" class="pl-ic" data-a="setup" data-v="countdown" aria-label="Change your days" title="Change your days"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 8h9M17.5 8H20M4 16h2.5M11 16h9"/><circle cx="15.2" cy="8" r="2.2"/><circle cx="8.8" cy="16" r="2.2"/></svg></button></div>
      <div class="pg-scroll go-away">${l.map((e, i) => { const n = daysTo(e.day), [own, name] = splitEmoji(e.name); return `<div class="${i ? '' : 'first'}" data-k="${esc(e.id)}" style="--c:${AWAY[i % AWAY.length]}"><strong>${n || '🎉'}${n ? `<small>${n === 1 ? 'day' : 'days'}</small>` : ''}</strong><span><b>${esc(name || e.name)}</b><small>${n ? esc(day(e.day, { weekday: 'long', day: 'numeric', month: 'long' })) : 'Today'}</small></span><i>${esc(own || emojisFor(/new year/i.test(name) ? 'party' : name)[0])}</i></div>`; }).join('') || '<p class="pg-dim">A trip, a birthday, a launch. See how many days are left.</p>'}</div>
      <form class="pl-new" data-f="dadd"><input name="t" maxlength="80" autocomplete="off" placeholder="Goa trip 23 Jan" aria-label="New day to look forward to"></form></section>`;
  }

  /* ---------------- one goal ---------------- */
  function open(id) {
    const saved = id && get(id), at = saved ? plan.get().year.filter((g) => g.y === saved.y).indexOf(saved) : all().length, [own, bare] = saved ? splitEmoji(saved.t) : ['', ''];
    const d = { t: bare, e: saved?.e || own, c: saved?.c || '', of: saved?.of || 1, n: saved?.n || 0, by: saved?.by || '', note: saved?.note || '', steps: structuredClone(saved?.steps || []) };
    let every = false, counted = !!saved; // typing "read 12 books" sets the count until it's set by hand
    openBox('Goal', (form) => {
      const l = () => look({ t: d.t || 'goal', e: d.e, c: d.c }, at), emo = (e) => `<button type="button" data-e="${e}" aria-pressed="${l().e === e}" aria-label="${e}">${e}</button>`;
      const keep = () => { for (const i of form.querySelectorAll('[name]')) { if (i.name === 't' || i.name === 'note') d[i.name] = i.value; if (i.name === 'of') d.of = clamp(Math.round(+i.value) || 1, 1, 99999); if (i.name === 'n') d.n = Math.max(0, Math.round(+i.value) || 0); if (i.dataset.s) { const s = d.steps.find((x) => x.id === i.dataset.s); if (s) s.t = i.value; } } };
      const draw = () => {
        const x = l();
        form.innerHTML = `<div class="it-top"><h3>${saved ? 'Change goal' : `New goal for ${year}`}</h3><button type="button" class="pl-btn ic" data-x="no" aria-label="Close" title="Close">${I.x}</button></div>
          <div class="it-colors" role="radiogroup" aria-label="Colour">${colorsIn(document.body.dataset.tint).map(([c, name]) => `<button type="button" role="radio" data-c="${c}" style="--c:${c}" aria-checked="${x.c === c}" aria-label="${name}" title="${name}"></button>`).join('')}</div>
          <div class="it-name"><button type="button" class="it-emo" data-x="emoji" aria-expanded="${every}" aria-label="Emoji" title="Emoji">${x.e}</button><input class="pl-in pl-name" name="t" maxlength="110" autocomplete="off" placeholder="Read 12 books" aria-label="Goal" value="${esc(d.t)}"></div>
          <div class="it-quick" role="group" aria-label="Quick emojis">${emojisFor(d.t).map(emo).join('')}</div><div class="it-all" ${every ? '' : 'hidden'}>${every ? segs(EMOJIS).map(emo).join('') : ''}</div>
          <div class="go-nums"><label class="pl-f"><span>Done so far</span><input class="pl-in" name="n" type="number" min="0" max="99999" value="${d.n}"></label><label class="pl-f"><span>Out of</span><input class="pl-in" name="of" type="number" min="1" max="99999" value="${d.of}"></label></div>
          <div class="pl-f"><span>Finish by</span><button type="button" class="td-pick" data-p="by" aria-haspopup="true"><span>${d.by ? esc(dayName(d.by, ymd(), 'long')) : `End of ${saved?.y || year}`}</span>${CHEVRON}</button></div>
          <div class="go-edit"><b>Steps</b>${d.steps.map((s) => `<div><input class="pl-in" name="s" data-s="${s.id}" maxlength="120" autocomplete="off" value="${esc(s.t)}" aria-label="Step"><button type="button" class="pl-btn ic" data-del="${s.id}" aria-label="Remove this step" title="Remove">${I.x}</button></div>`).join('')}<div><input class="pl-in" name="add" maxlength="120" autocomplete="off" placeholder="${d.steps.length ? 'Next step' : 'First step'}" aria-label="New step"></div></div>
          <textarea class="pl-in go-why" name="note" maxlength="600" rows="2" placeholder="Why it matters" aria-label="Why it matters">${esc(d.note)}</textarea>
          <div class="pl-pop-foot">${saved ? `<button type="button" class="pl-btn ic" data-x="del" aria-label="Delete" title="Delete">${BIN}</button>` : ''}<span></span><button type="button" class="pl-btn" data-x="no">Cancel</button><button class="pl-btn main">${saved ? 'Save' : 'Add'}</button></div>`;
      };
      const step = () => { const i = form.elements.add, t = i.value.trim(); if (!t) return false; keep(); d.steps.push({ id: uid(), t, ok: false }); return true; };
      form.addEventListener('click', (ev) => {
        const b = ev.target.closest('button'), s = b?.dataset;
        if (!b) return;
        if (s.x === 'no') return closeItem();
        if (s.x === 'del') { closeItem(); return remove(saved.id); }
        if (s.p) return openCalendar(b, d.by || ymd(), (v) => { keep(); d.by = v || ''; draw(); }, { clear: true });
        if (!s.c && !s.e && !s.del && s.x !== 'emoji') return;
        keep(); if (s.c) d.c = s.c; if (s.e) d.e = d.e === s.e ? '' : s.e; if (s.del) d.steps = d.steps.filter((x) => x.id !== s.del); if (s.x === 'emoji') every = !every;
        draw();
        if (s.e && !calm()) form.querySelector('.it-emo').animate([{ scale: .5, rotate: '-18deg' }, { scale: 1.25, rotate: '8deg', offset: .55 }, { scale: 1, rotate: '0deg' }], { duration: 420, easing: 'cubic-bezier(.3, .7, .3, 1)' });
      });
      form.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.name === 'add' && ev.target.value.trim()) { ev.preventDefault(); step(); draw(); form.elements.add.focus(); } });
      form.addEventListener('input', (ev) => {
        if (ev.target.name === 'of') counted = true;
        if (ev.target.name !== 't') return;
        keep(); if (!counted) { d.of = readGoal(d.t || 'x', year).of; form.elements.of.value = d.of; }
        form.querySelector('.it-emo').textContent = l().e; form.querySelector('.it-quick').innerHTML = emojisFor(d.t).map(emo).join('');
      });
      form.addEventListener('submit', (ev) => {
        ev.preventDefault(); if (!step()) keep();
        const t = d.t.trim();
        if (!t) return form.elements.t.focus();
        const v = { t: t[0].toUpperCase() + t.slice(1), of: d.of, n: Math.min(d.n, d.of), e: d.e, c: d.c, by: d.by, note: d.note.trim(), steps: d.steps.filter((s) => s.t.trim()) };
        closeItem();
        if (saved) edit(saved.id, (g) => Object.assign(g, structuredClone(v))); else add(v);
      });
      draw(); form.elements.t.focus();
    }, { cls: 'go-pop' });
  }
  function add(v) {
    const g = { id: uid(), y: year, n: 0, of: 1, ...(year === new Date().getFullYear() ? { s: ymd() } : {}), ...v };
    fresh = g.id;
    plan.change((d) => { if (!d.year.some((x) => x.id === g.id)) d.year.push(structuredClone(g)); });
    P.main().querySelector(`.go-card[data-k="${g.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    return false;
  }
  function remove(id) {
    const i = plan.get().year.findIndex((x) => x.id === id), g = structuredClone(plan.get().year[i]);
    plan.change((d) => { d.year = d.year.filter((x) => x.id !== id); });
    P.toast('Goal deleted', () => plan.change((d) => { if (!d.year.some((x) => x.id === id)) d.year.splice(i, 0, structuredClone(g)); }));
  }
  const cheer = (id, was) => { const g = get(id), el = P.main().querySelector(`.go-card[data-k="${id}"] .go-foot`); if (el && was < 1 && goalPart(g) >= 1) confetti(el); return false; };
  const n = (id) => now().list.find((x) => x.id === id);
  return {
    /** A right click on a goal, one for now, or a day to come. */
    menuAt(t) {
      const id = t.closest('.go-card')?.dataset.k || t.closest('[data-a="gopen"]')?.dataset.id, g = id && get(id), row = t.closest('.go-row'), away = t.closest('.go-away [data-k]');
      if (g) {
        const was = goalPart(g), set = (n) => { edit(id, (x) => { x.n = clamp(n, 0, x.of); if (x.steps?.length && x.of === 1) for (const s of x.steps) s.ok = !!x.n; }); cheer(id, was); }, { y: old, by = '' } = g, y = old + 1;
        return { colors: { now: look(g, all().indexOf(g)).c, pick: (c) => edit(id, (x) => { x.c = c; }) }, items: [
          { icon: M.edit, label: 'Change', run: () => open(id) }, was >= 1 ? { icon: M.undo, label: 'Not done yet', run: () => set(0) } : { icon: M.check, label: 'Done', run: () => set(g.of) },
          { icon: M.next, label: `Move to ${y}`, run: () => { edit(id, (x) => { x.y = y; x.by = ''; }); P.toast(`Moved to ${y}`, () => edit(id, (x) => { x.y = old; x.by = by; })); } }, null, { icon: M.bin, label: 'Remove', run: () => remove(id) }] };
      }
      if (row) { const x = n(row.dataset.k), hit = (a) => row.querySelector(`[data-a="${a}"]`).click(); return { items: [{ icon: x.ok ? M.undo : M.check, label: x.ok ? 'Not done yet' : 'Done', run: () => hit('ntick') }, { icon: M.edit, label: 'Change', run: () => row.querySelector('input').focus() }, null, { icon: M.bin, label: 'Remove', run: () => hit('ndel') }] }; }
      if (away) { const l = soon().list, i = l.findIndex((x) => x.id === away.dataset.k), x = l[i]; return x && { items: [{ icon: M.edit, label: 'Change', run: () => P.main().querySelector('.go-soon [data-a="setup"]').click() }, null, { icon: M.bin, label: 'Remove', run: () => { l.splice(i, 1); env.save(); P.draw(); P.toast('Removed', () => { soon().list.splice(i, 0, x); env.save(); P.draw(); }); } }] }; }
    },
    open, to: (y) => { year = y; }, view: () => `<div class="pg go">${tiles()}${board()}<div class="go-side" data-k="side">${rightNow()}${coming()}</div></div>`,
    on: {
      gopen: (b) => { open(b.dataset.id); return false; },
      year: (b) => { year += +b.dataset.n; },
      goal: (t) => { const g = readGoal(t, year); return add({ t: g.t, of: g.of }); },
      gidea: (b) => { const g = readGoal(b.dataset.v, year); return add({ t: g.t, of: g.of }); },
      gset: (b) => { const { id } = b.dataset, was = goalPart(get(id)), to = +b.dataset.n; edit(id, (g) => { g.n = clamp(to, 0, g.of); }); return cheer(id, was); },
      gstep: (b) => { const { id, s } = b.dataset, was = goalPart(get(id)), ok = b.getAttribute('aria-checked') !== 'true'; edit(id, (g) => { const x = g.steps?.find((y) => y.id === s); if (x) x.ok = ok; if (g.of === 1) g.n = g.steps.every((y) => y.ok) ? 1 : 0; }); return cheer(id, was); },
      ntick: (b) => { const x = n(b.dataset.id); x.ok = !x.ok; env.save(); if (x.ok && now().list.every((y) => y.ok)) confetti(b); },
      nset: (t, f) => { if (t) n(f.dataset.id).t = t; else now().list = now().list.filter((x) => x.id !== f.dataset.id); env.save(); },
      ndel: (b) => { const d = now(), i = d.list.findIndex((x) => x.id === b.dataset.id), x = d.list[i]; d.list.splice(i, 1); env.save(); P.toast('Goal deleted', () => { now().list.splice(i, 0, x); env.save(); P.draw(); }); },
      nadd: (t) => { now().list.push({ id: uid(), t: t[0].toUpperCase() + t.slice(1), ok: false }); env.save(); },
      dadd: (t, f) => {
        const x = readDay(t), i = f.elements.t;
        if (!x.date) { P.toast('Add a date too, like Goa trip 23 Jan'); if (!calm()) i.animate([{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 240); setTimeout(() => { i.value = t; }, 0); return false; }
        (soon().list ||= []).push({ id: uid(), ...x }); env.save();
      },
    },
  };
}
