// The planner's own two cards on Today: This week, to plan your seven days, and Brain dump, for whatever is on your mind.
// What's in the week are the same events and tasks as everywhere; what's in the brain dump is in `plan` (js/plan-store.js)
// until it becomes a task, a day in the week or a post idea. Look: today.css.
import { esc, ymd, addDays, dateOf, uid, clock, calm, I, ico } from './widget-kit.js';
import { addTask, newTask, removeTasks, dayName } from './todo-core.js';
import { todos, changeTodos } from './todo-store.js';
import { openCalendar } from './todo-pop.js';
import { plan } from './plan-store.js';
import { weekOf, readPlan } from './planner-core.js';
import { focusOf } from './planner-week.js';
import { LEFT, RIGHT } from './planner-calendar.js';
import { openMenuAt, M } from './planner-menu.js';

/** "today", "tomorrow", or the day's name, inside a sentence. */
const inLine = (d) => dayName(d).replace(/^(Today|Tomorrow|Yesterday)$/, (w) => w.toLowerCase());
const DOTS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="18" cy="12" r="1.900"/></svg>';
const TODAY = ico('<rect x="4" y="5.500" width="16" height="14.500" rx="4"/><path d="M8.500 3.500v4M15.500 3.500v4M8.800 13.800l2.300 2.300 4.200-4.400"/>');

/** The brain. It sleeps when there's nothing in it, smiles when there is, and gets a bit much from a dozen on. */
function brainOf(n) {
  const eyes = n === 0 ? '<path d="M66 83q6 5 12 0M102 83q6 5 12 0"/>'
    : n > 11 ? '<path d="M67 77l10 5-10 5M113 77l-10 5 10 5"/>'
      : '<g class="look"><ellipse cx="72" cy="82" rx="5.200" ry="6.600"/><ellipse cx="108" cy="82" rx="5.200" ry="6.600"/><circle class="w" cx="74" cy="79.500" r="1.900"/><circle class="w" cx="110" cy="79.500" r="1.900"/></g>';
  const mouth = n === 0 ? '<ellipse class="o" cx="90" cy="93" rx="3" ry="3.600"/>' : n > 11 ? '<path d="M81 96q4.500-5 9 0t9 0"/>' : '<path class="smile" d="M82 91q8 10 16 0z"/>';
  return `<svg class="dk-brain" viewBox="0 0 180 156" aria-hidden="true">
    <ellipse class="sh" cx="90" cy="149" rx="44" ry="4.500"/>
    <path class="limb" d="M74 122v17q0 5-7 5M106 122v17q0 5 7 5"/>
    <path class="limb arm l" d="M31 88Q17 92 14 ${n ? 74 : 104}"/><path class="limb arm r" d="M149 88Q163 92 166 ${n ? 74 : 104}"/>
    <g class="b"><path class="body" d="M90 24C82 11 62 11 55 23C40 20 28 32 32 46C19 52 17 70 28 79C22 93 32 107 46 106C51 120 70 125 82 117Q86 121 90 121Q94 121 98 117C110 125 129 120 134 106C148 107 158 93 152 79C163 70 161 52 148 46C152 32 140 20 125 23C118 11 98 11 90 24Z"/>
      <path class="hi" d="M40 41Q43 30 54 31M64 23Q70 18 77 21"/>
      <path class="fold" d="M90 24V58M90 44q-9 1-12-7M90 50q10 0 13-9M55 23q-3 12 8 16q11 4 6 14M32 46q10-2 14 7q3 9 13 6M125 23q3 12-8 16q-11 4-6 14M148 46q-10-2-14 7q-3 9-13 6M28 79q9 3 14-4M152 79q-9 3-14-4M46 106q-1-10 8-12M134 106q1-10-8-12"/>
      <ellipse class="blush" cx="59" cy="92" rx="7" ry="4.300"/><ellipse class="blush" cx="121" cy="92" rx="7" ry="4.300"/>
      <g class="face">${eyes}${mouth}</g></g>
    ${n === 0 ? '<g class="zz"><path d="M140 22h9l-9 11h9"/><path d="M157 6h7l-7 8.500h7"/></g>' : '<g class="spark"><path d="M20 30v10M15 35h10"/><path d="M164 20v8M160 24h8"/><circle cx="154" cy="8" r="2"/></g>'}</svg>`;
}

/** env: saveAsk(list) → saves what was read, idea(text) → makes a post idea, hidden() → pages that are hidden, sel() → the day that's open. */
export function createToday(P, env) {
  let back = 0, adding = '', editing = '';
  const thoughts = () => plan.get().dump, thought = (id) => thoughts().find((x) => x.id === id), first = P.first;

  /* ---------------- this week ---------------- */
  const chip = (it, day) => `<button type="button" class="dk-i ${it.kind}${it.done ? ' done' : ''}" data-k="${esc(it.key)}" data-a="open" data-item="${esc(it.key)}" data-day="${day}" ${it.move ? 'draggable="true"' : ''} style="--c:${it.kind === 'task' ? '#dcdce8' : it.c || P.lineOf(it)}" title="${esc(it.title)}${it.time ? `, ${esc(clock(it.time))}` : ''}">${it.kind === 'task' ? '<i></i>' : ''}<span>${esc(it.title)}</span>${it.time ? `<small>${esc(clock(it.time))}</small>` : ''}</button>`;
  function week(size) {
    const t = ymd(), days = weekOf(addDays(t, back * 7), first()), map = P.index(days[0], days[6]), f = (d, o) => dateOf(d).toLocaleDateString(undefined, o), sel = env.sel();
    const loose = size === '4x2' ? todos().tasks.filter((x) => !x.due && !x.done).slice(0, 24) : null;
    const name = back === 0 ? 'This week' : back === 1 ? 'Next week' : back === -1 ? 'Last week' : `${f(days[0], { day: 'numeric', month: 'short' })} to ${f(days[6], { day: 'numeric', month: 'short' })}`;
    return `<header><b>${name}</b><form class="dk-aim" data-f="dkaim" data-blank data-k="aim${days[0]}"><input name="t" maxlength="140" autocomplete="off" placeholder="What matters most?" aria-label="What matters most ${name.toLowerCase()}" value="${esc(focusOf(days[0], first()))}" data-commit></form><span class="pl-steps"><button type="button" class="pc-b" data-a="dkweek" data-n="-1" aria-label="Week before" title="Week before">${LEFT}</button><button type="button" class="pc-b" data-a="dkweek" data-n="1" aria-label="Week after" title="Week after">${RIGHT}</button></span></header>
      <div class="dk-days">${days.map((d) => { const l = map.get(d), left = l.filter((x) => !x.done).length; return `<div class="dk-day${d === t ? ' now' : ''}${d < t ? ' gone' : ''}${d === sel ? ' sel' : ''}" data-k="${d}" data-drop="${d}" data-on="${d}">
        <button type="button" class="dk-h" data-a="sel" data-day="${d}" aria-label="${esc(dayName(d, t, 'long'))}, ${left || 'nothing'} planned"><small>${esc(f(d, { weekday: 'short' }))}</small><b>${+d.slice(8)}</b></button>
        <form class="dk-new" data-f="dkadd" data-day="${d}" ${adding === d ? '' : 'hidden'}><input name="t" maxlength="200" autocomplete="off" placeholder="Gym at 8" aria-label="Add to ${esc(dayName(d, t, 'long'))}"></form>
        <div class="dk-l">${[...l.filter((x) => !x.done), ...l.filter((x) => x.done)].map((it) => chip(it, d)).join('')}</div><button type="button" class="dk-add" data-a="dkopen" data-day="${d}" aria-label="Add to ${esc(dayName(d, t, 'long'))}" title="Add">${I.plus}</button></div>`; }).join('')}</div>
      ${loose ? `<div class="dk-loose" data-drop=""><small>No day yet</small><div>${loose.map((x) => chip({ kind: 'task', key: `t${x.id}`, title: x.text, move: true }, '')).join('') || '<em>Drag something here to decide later</em>'}</div></div>` : ''}`;
  }

  /* ---------------- brain dump ---------------- */
  function brain() {
    const l = [...thoughts()].reverse(), n = l.length;
    return `<div class="dk-top">${brainOf(n)}<div><b>Brain dump</b><small>${n ? n === 1 ? 'One thing on your mind' : `${n} things on your mind` : 'Nothing on your mind'}</small></div></div>
      <div class="dk-side"><form class="pc-f" data-f="dkdump"><input name="t" maxlength="300" autocomplete="off" placeholder="What’s on your mind?" aria-label="What’s on your mind?"></form>
      <div class="dk-list">${l.map((x) => (editing === x.id ? `<form class="dk-t" data-k="f${x.id}" data-f="dkset" data-id="${x.id}" data-blank><input name="t" maxlength="300" autocomplete="off" value="${esc(x.t)}" data-commit aria-label="Change it"></form>`
      : `<div class="dk-t" data-k="${x.id}" data-thought="${x.id}" draggable="true"><button type="button" class="t" data-a="dkedit" data-id="${x.id}" title="Change">${esc(x.t)}</button><button type="button" class="pc-b" data-a="dkday" data-id="${x.id}" aria-label="Do it today" title="Do it today">${TODAY}</button><button type="button" class="pc-b" data-a="dkmore" data-id="${x.id}" aria-label="More" title="More" aria-haspopup="true">${DOTS}</button></div>`)).join('')}</div></div>`;
  }
  /** What was typed for a day. "At 7" is that day's 7, though it may have passed today; "tomorrow" and the like win. */
  const readFor = (t, day) => readPlan(t, { lists: todos().lists, now: dateOf(ymd()) }).map((p) => ({ ...p, day: !p.day || (p.day === ymd() && !/\b(today|tonight)\b/i.test(t)) ? day : p.day }));
  const keepAll = (l) => plan.change((d) => { d.dump = structuredClone(l); });
  /** Takes one out. Returns what puts it back. */
  function take(id) { const was = structuredClone(thoughts()), x = thought(id); plan.change((d) => { d.dump = d.dump.filter((y) => y.id !== id); }); return () => { if (!thought(id)) keepAll([...thoughts(), x].sort((a, b) => was.findIndex((y) => y.id === a.id) - was.findIndex((y) => y.id === b.id))); }; }
  /** A thought becomes a task on a day, or one without a day. What it says about a time counts. */
  function put(id, day) {
    const x = thought(id); if (!x) return;
    const [p] = day ? readPlan(x.t, { lists: todos().lists }) : [], back2 = take(id), task = newTask({ id: uid(), text: p?.kind === 'task' ? p.title : x.t, due: day || '' });
    if (p?.kind === 'event') { const [e] = env.saveAsk([{ ...p, day }]); P.toast(`Planned for ${inLine(day)}`, () => { plan.change((d) => { d.events = d.events.filter((y) => y.id !== e.id); }); back2(); }); return; }
    changeTodos((d) => { if (!d.tasks.some((y) => y.id === task.id)) addTask(d, structuredClone(task)); });
    P.toast(day ? `Planned for ${inLine(day)}` : 'Added to your tasks', () => { changeTodos((d) => removeTasks(d, [task.id])); back2(); });
  }
  function menu(id, e) {
    const x = thought(id), t = ymd(), near = P.main().querySelector(`[data-thought="${id}"]`);
    return { items: [{ icon: TODAY, label: 'Do it today', run: () => put(id, t) }, { icon: M.next, label: 'Do it tomorrow', run: () => put(id, addDays(t, 1)) }, { icon: M.day, label: 'Pick a day', run: () => openCalendar(near || e.target, '', (d) => { if (d) put(id, d); }, { clear: false }) }, { icon: M.check, label: 'Task without a day', run: () => put(id, '') },
      !env.hidden().includes('content') && { icon: ico('<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M10.300 9.300v5.400l4.500-2.700z"/>'), label: 'Post idea', run: () => { const undo = take(id), gone = env.idea(x.t); P.toast('Added to your post ideas', () => { gone(); undo(); }); } }, null,
      { icon: M.edit, label: 'Change', run: () => { editing = id; P.draw(); grab('.dk-list form input'); } }, { icon: M.bin, label: 'Remove', run: () => P.toast('Removed', take(id)) }] };
  }
  const grab = (sel) => { const i = P.main().querySelector(sel); i?.focus({ preventScroll: true }); i?.setSelectionRange(i.value.length, i.value.length); };
  /** The brain takes it in. */
  function gulp() {
    const b = P.main().querySelector('.dk-brain .b'); if (!b || calm()) return;
    b.animate([{ transform: 'none' }, { transform: 'scale(1.07, .93)' }, { transform: 'scale(.95, 1.06) translateY(-5px)' }, { transform: 'scale(1.02, .98)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  }

  return {
    week, brain, menu, put,
    has: (id) => !!thought(id),
    /** Pressing an empty part of a day adds to it. */
    click(e) {
      const day = e.target.closest('.dk-day');
      if (day && !e.target.closest('button, form')) { adding = day.dataset.on; P.draw(); grab(`.dk-new[data-day="${adding}"] input`); }
    },
    bind(main) {
      main.addEventListener('focusout', (e) => { const f = e.target.closest?.('.dk-new'); if (f && adding === f.dataset.day && !e.target.value.trim()) setTimeout(() => { if (adding === f.dataset.day && !f.contains(document.activeElement)) { adding = ''; P.draw(); } }, 120); });
      main.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (e.target.closest?.('.dk-new')) { e.preventDefault(); e.stopPropagation(); e.target.value = ''; adding = ''; P.draw(); }
        if (e.target.closest?.('.dk-list form')) { e.preventDefault(); e.stopPropagation(); editing = ''; P.draw(); }
      });
    },
    leave() { back = 0; adding = ''; editing = ''; },
    on: {
      dkweek: (b) => { back += +b.dataset.n; adding = ''; },
      dkopen: (b) => { adding = b.dataset.day; P.draw(); grab(`.dk-new[data-day="${adding}"] input`); return false; },
      dkadd: (t, f) => { const { day } = f.dataset; env.saveAsk(readFor(t, day)); },
      dkaim: (t) => { const k = addDays(weekOf(addDays(ymd(), back * 7), first())[0], -7); plan.change((d) => { d.weeks[k] = { good: '', ...d.weeks[k], next: t }; }); return false; },
      dkdump: (t) => { const x = { id: uid(), t }; plan.change((d) => { if (!d.dump.some((y) => y.id === x.id)) d.dump.push({ ...x }); }); gulp(); return false; },
      dkedit: (b) => { editing = b.dataset.id; P.draw(); grab('.dk-list form input'); return false; },
      dkset: (t, f) => { const { id } = f.dataset; if (editing !== id) return false; editing = ''; plan.change((d) => { if (!t) d.dump = d.dump.filter((x) => x.id !== id); else { const x = d.dump.find((y) => y.id === id); if (x) x.t = t; } }); return undefined; },
      dkday: (b) => { put(b.dataset.id, ymd()); return false; },
      dkmore: (b) => { const r = b.getBoundingClientRect(); openMenuAt({ preventDefault() {}, clientX: r.left, clientY: r.bottom + 4, target: b }, menu(b.dataset.id, { target: b })); return false; },
    },
  };
}
