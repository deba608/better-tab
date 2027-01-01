// Content: posts, videos and articles on their way from idea to posted, as columns or on a month, each with its script,
// caption, steps and cover. Scripts and briefs are the Scripts app's (js/scripts-store.js). Saved in js/plan-store.js (`content`). Look: content.css.
import { esc, clock, ymd, addDays, dateOf, uid, calm, plural, I, ico, ripple } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { content } from './plan-store.js';
import { openMenu, openCalendar, openTimes, openPop, closePop, CHEVRON } from './todo-pop.js';
import { M } from './planner-menu.js';
import { openBox, closeItem, BIN } from './planner-item.js';
import { weekOf, colorsIn } from './planner-core.js';
import { LEFT, RIGHT } from './planner-calendar.js';
import { STAGES, PLACES, KINDS, STEPS, GOALS, LANES, laneOf, laneTo, dayIn, placeOf, isIdea, nextColor, newPost, stageTo, inStage, pace, board, saying, captionOf } from './content-core.js';
import { vibeOf, vibeStyle, vibeButton, pickVibe } from './planner-vibes.js';
import { MARKS } from './brand-marks.js';
import { savePic, showPic } from './pics.js';
import { createBrief } from './brief.js';
import { prompter } from './prompter.js';
import { openScripts, postsOpenWith } from './scripts.js';
import { ofPost, needScript, patchScript, setText } from './scripts-store.js';
import { scripts } from './plan-store.js';
import { mainOf, nameOf } from './scripts-core.js';

const OWN = {
  blog: ico('<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M8 9.5h8M8 14h5"/>'), mail: ico('<rect x="4" y="6" width="16" height="12" rx="2.5"/><path d="M5 8l7 5 7-5"/>'),
  podcast: ico('<rect x="9" y="4" width="6" height="10" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500V20"/>'),
};
const SHRINK = ico('<path d="M12 3.5v6M9 7l3 3 3-3M12 20.500v-6M9 17l3-3 3 3"/>'), GROW = ico('<path d="M12 10V4M9 6.500l3-3 3 3M12 14v6M9 17.500l3 3 3-3"/>');
const PEN = ico('<path d="M5 19l1-4.200L16.200 4.600a1.700 1.700 0 0 1 2.400 0l.8.8a1.700 1.700 0 0 1 0 2.400L9.200 18z"/><path d="M14.500 6.300l3.200 3.200M13 19.500h6.500"/>');
const COPY = ico('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.500a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1"/>'), PIC = ico('<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l4.5-4 3 2.5 3-3L20 16"/>');
export const mark = (k) => (MARKS[k] ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${MARKS[k]}"/></svg>` : OWN[k] || '');
export const marks = (p, n = 9) => (p.on.length ? `<span class="ct-on">${p.on.slice(0, n).map(mark).join('')}</span>` : '');
/** Every post has a colour of its own, the same in every stage. */
const paint = (p) => `--c:${p.c}${p.c === '#7a7bb8' ? ';--t:#fff' : ''}`; // the dark one has white words
const dots = (p) => `<div class="it-colors" role="radiogroup" aria-label="Colour">${colorsIn(document.body.dataset.tint).map(([c, n]) => `<button type="button" role="radio" data-c="${c}" style="--c:${c}" aria-checked="${p.c === c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>`;
const post = (id) => content.get().list.find((p) => p.id === id);
const patch = (id, v) => content.change((d) => { const p = d.list.find((x) => x.id === id); if (p) Object.assign(p, structuredClone(v)); });

/** P: what the planner shares with its pages (js/planner.js). */
export function createContent(P) {
  let only = '', at = ymd(), dragging = null, sizing = null, writing = ''; // writing: the day in the month an idea is being written on
  const seen = () => content.get().list.filter((p) => !only || p.on.includes(only));
  const inMonth = () => P.st().posts === 'month', inWeek = () => P.st().posts === 'week';
  const cover = (p) => (p.pic ? `<img alt="" data-keep="${p.pic}" data-k="pic" data-pic="${p.pic}">` : '');

  function card(p) {
    const ok = p.steps.filter((s) => s.ok).length, late = p.day && p.day < ymd() && p.stage !== 'posted', when = p.stage === 'posted' ? p.posted : p.day;
    return `<div class="ct-card ${p.stage}" style="${paint(p)}" draggable="true" data-k="${p.id}" data-id="${p.id}"><button type="button" class="ct-open" data-a="post" data-id="${p.id}">${cover(p)}<b>${esc(p.title)}</b>
      ${p.steps.length && p.stage !== 'posted' ? `<i class="ct-bar" style="--f:${ok / p.steps.length}" title="${ok} of ${p.steps.length} steps"></i>` : ''}
      ${isIdea(p) && !when ? '' : `<small>${isIdea(p) ? '' : marks(p)}<span class="${late ? 'late' : ''}">${when ? `${esc(dayName(when, ymd(), 'short'))}${p.time && p.stage !== 'posted' ? `, ${esc(clock(p.time))}` : ''}` : esc(KINDS.find(([k]) => k === p.kind)[1])}</span></small>`}</button>
      ${p.stage === 'ready' ? `<button type="button" class="ct-done" data-a="done" data-id="${p.id}">${I.check}Posted</button>` : ''}</div>`;
  }
  const columns = () => `<div class="ct-cols">${STAGES.map(([k, name]) => {
    const list = inStage(seen(), k);
    return `<section class="ct-col" data-stage="${k}" data-k="${k}"><div class="ct-h${list.length ? '' : ' none'}"><b>${list.length}</b><span>/ ${name}</span></div><div class="ct-list">${list.slice(0, 200).map(card).join('') || `<p class="pl-dim">${{ idea: 'Write down everything. Pick later.', write: 'Hooks, scripts and captions.', make: 'Filming, shooting and editing.', ready: 'Done, waiting for its day.', posted: 'What’s out there.' }[k]}</p>`}</div>
      ${k === 'posted' ? '' : `<form class="pl-new" data-f="post" data-stage="${k}"><input name="t" maxlength="${k === 'idea' ? 500 : 200}" autocomplete="off" placeholder="${k === 'idea' ? 'New idea' : 'Add'}" aria-label="Add to ${name}"></form>`}</section>`;
  }).join('')}</div>`;

  function month() {
    const start = `${at.slice(0, 7)}-01`, d = dateOf(start), last = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)), days = [];
    for (let x = weekOf(start, P.first())[0]; x <= last || days.length % 7; x = addDays(x, 1)) days.push(x);
    const by = new Map(), loose = seen().filter((p) => !p.day && p.stage !== 'posted');
    for (const p of seen()) { const x = dayIn(p); if (x) by.set(x, [...(by.get(x) || []), p]); }
    const chip = (p) => `<button type="button" class="ct-chip ${p.stage}${isIdea(p) ? ' plain' : ''}" style="${paint(p)}" draggable="true" data-k="${p.id}" data-a="post" data-id="${p.id}" title="${esc(p.title)}">${isIdea(p) ? '' : p.stage === 'posted' ? I.check : mark(p.on[0]) || '<i></i>'}<b>${esc(p.title)}</b></button>`;
    /** A day. A press anywhere on it writes an idea there; an idea on its own fills it. */
    const tile = (x, l) => {
      const name = esc(dayName(x, ymd(), 'long')), full = l.length === 1 && isIdea(l[0]);
      return `<div class="ct-day${x === ymd() ? ' now' : ''}${x < ymd() ? ' past' : ''}${x.slice(0, 7) === at.slice(0, 7) ? '' : ' out'}${full ? ' full' : l.length ? '' : ' free'}" ${full ? `style="${paint(l[0])}"` : ''} data-a="write" data-k="${x}" data-on="${x}" data-day="${x}"><div class="ct-nv"><button type="button" class="ct-n" data-a="write" data-day="${x}" aria-label="Write an idea for ${name}">${+x.slice(8)}</button>${vibeButton(x, name, 'Style')}</div>${l.map(chip).join('')}${writing === x ? `<div class="ct-write" data-keep="write" data-k="write" data-a="none" style="${paint({ c: nextColor(content.get().list) })}"><textarea maxlength="500" placeholder="Write your idea" aria-label="Idea for ${name}"></textarea></div>` : ''}</div>`;
    };
    return `<div class="ct-month"><section class="ct-cal" style="--rows:${days.length / 7}"><div class="ct-wd">${days.slice(0, 7).map((x) => `<span>${dateOf(x).toLocaleDateString(undefined, { weekday: 'short' })}</span>`).join('')}</div>
      <div class="ct-days">${days.map((x) => tile(x, (by.get(x) || []).sort((a, b) => (a.stage === 'posted') - (b.stage === 'posted') || (a.time || '99').localeCompare(b.time || '99')))).join('')}</div></section>
      <section class="ct-col ct-loose" data-on=""><div class="ct-h${loose.length ? '' : ' none'}"><b>${loose.length}</b><span>/ No date yet</span></div><div class="ct-list">${STAGES.flatMap(([k]) => inStage(loose, k)).map(card).join('') || '<p class="pl-dim">Everything has a day. Drag one here to take its day off.</p>'}</div>
        <form class="pl-new" data-f="post" data-stage="idea"><input name="t" maxlength="500" autocomplete="off" placeholder="New idea" aria-label="New idea"></form></section></div>`;
  }

  /** The week: for each day its vibe, what's for it, and what went out. Below, what has no day yet. */
  function week() {
    const days = weekOf(at, P.first()), today = ymd(), all = seen(), loose = all.filter((p) => !p.day && p.stage !== 'posted'), of = (lane, x) => all.filter((p) => laneOf(p) === lane && dayIn(p) === x).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const item = (p, lane) => `<div class="ct-card wk-c ${p.stage} in-${lane}" style="${paint(p)}" draggable="true" data-k="${p.id}" data-id="${p.id}"><button type="button" class="ct-open" data-a="post" data-id="${p.id}">${lane === 'idea' ? cover(p) : ''}<b>${lane === 'posted' ? I.check : ''}${esc(p.title)}</b>
      ${lane === 'idea' && p.steps.length ? `<i class="ct-bar" style="--f:${p.steps.filter((s) => s.ok).length / p.steps.length}"></i>` : ''}</button>${lane === 'posted' ? '' : `<div class="wk-f">${isIdea(p) ? '' : marks(p, 3)}${p.time ? `<span>${esc(clock(p.time))}</span>` : ''}<button type="button" class="ct-done" data-a="done" data-id="${p.id}">${I.check}Posted</button></div>`}</div>`;
    const cls = (x) => `${x === today ? ' now' : ''}${vibeOf(x) ? ' has' : ''}`, tint = (x) => { const v = vibeOf(x); return v ? ` style="${vibeStyle(v)}"` : ''; };
    const head = (x) => `<div class="wk-head${cls(x)}"${tint(x)} data-k="${x}"><button type="button" class="cl-day${x === today ? ' now' : ''}" data-a="postday" data-day="${x}" title="New post on ${esc(dayName(x, today, 'long'))}"><b>${+x.slice(8)}</b><small>/ ${esc(dateOf(x).toLocaleDateString(undefined, { weekday: 'short' }))}</small></button>${vibeButton(x, dayName(x, today, 'long'), 'Pick')}</div>`;
    const lane = ([k, name]) => {
      const cells = days.map((x) => [x, of(k, x)]), n = cells.reduce((s, [, l]) => s + l.length, 0);
      return `<div class="wk-side ${k}" data-k="${k}"><b>${n}</b><span>${name}</span></div>${cells.map(([x, l]) => `<div class="wk-cell ${k}${cls(x)}${x < today ? ' past' : ''}"${tint(x)} data-k="${k}${x}" data-lane="${k}" data-on="${x}"><div class="wk-l">${l.map((p) => item(p, k)).join('')}</div>${k === 'posted' ? '' : `<form class="pl-new" data-f="post" data-stage="idea" data-day="${x}"><input name="t" maxlength="500" autocomplete="off" placeholder="Add idea" aria-label="Add an idea for ${esc(dayName(x, today, 'long'))}"></form>`}</div>`).join('')}`;
    };
    return `<div class="wk"><div class="wk-heads"><span>Style</span>${days.map(head).join('')}</div><div class="wk-body"><div class="wk-grid">${LANES.map(lane).join('')}</div></div></div>
      <div class="wk-loose ct-loose" data-on=""><b>No day yet</b><div>${STAGES.flatMap(([k]) => inStage(loose, k)).slice(0, 80).map((p) => `<button type="button" class="ct-chip ${p.stage}" style="${paint(p)}" draggable="true" data-k="${p.id}" data-a="post" data-id="${p.id}" title="${esc(p.title)}"><i></i><b>${esc(p.title)}</b></button>`).join('') || '<span>Drop a post here to take its day off</span>'}</div></div>`;
  }

  /** The boxes on top: the way to the scripts, three goals, and what goes out next. */
  function boxes(c) {
    const g = board(c, ymd(), P.first()), next = c.list.filter((p) => p.stage !== 'posted' && !isIdea(p) && p.day >= ymd()).sort((a, b) => (a.day + (a.time || '99')).localeCompare(b.day + (b.time || '99')))[0];
    const goal = (cls, name, n, of, note) => `<button type="button" class="ct-box ${cls}${n >= of ? ' met' : ''}" data-a="aim" data-k="${cls}" title="Change your goals"><span>${name}${n >= of ? I.check : ''}</span><strong><b data-n="${n}">${n}</b><i>/${of}</i></strong>
      <em class="ct-segs" style="--f:${Math.min(1, n / of)}">${of <= 15 ? Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') : ''}</em><small>${note}</small></button>`;
    return `<section class="ct-boxes" aria-label="Scripts and goals">
      <button type="button" class="ct-box scripts" data-a="scripts" data-k="scripts"><b>Scripts</b><small>Write your scripts here</small>${PEN}</button>
      ${goal('posts', 'Posted this week', g.now, c.aim, !g.togo ? (g.run > 1 ? `Goal reached ${g.run} weeks in a row` : 'Goal reached') : g.left === 1 ? `${g.togo} to go, last day` : g.aDay > 1 ? `${g.togo} to go, ${g.aDay} a day` : `${g.togo} to go, ${g.left} days left`)}
      ${goal('stock', 'Ready to post', g.ready, c.stock, !g.ready ? 'Nothing in stock' : g.lasts ? `Lasts ${plural(g.lasts, 'day')}` : 'Lasts today')}
      ${goal('ideas', 'New ideas this week', g.ideas, c.ideas, g.ideas >= c.ideas ? 'Goal reached' : `${c.ideas - g.ideas} more to find`)}
      <button type="button" class="ct-box next" data-k="next" ${next ? `data-a="post" data-id="${next.id}"` : 'data-a="newpost"'}><span>Next post</span><b>${next ? esc(next.title) : 'Nothing planned'}</b><small>${next ? `<span>${esc(dayName(next.day, ymd(), 'short'))}${next.time ? `, ${esc(clock(next.time))}` : ''}</span>${marks(next, 3)}` : 'Pick a day for a post'}</small></button></section>`;
  }
  /** Setting the goals; they show at once. */
  function goals(near) {
    openBox('Your goals', (form) => {
      const c = content.get(), part = (n, min, max) => (n - min) / (max - min);
      form.innerHTML = `<div class="it-top"><h3>Your goals</h3><button type="button" class="pl-btn ic" data-x aria-label="Close" title="Close">${I.x}</button></div>${GOALS.map(([k, name, min, max]) => `<label class="it-range"><span>${name}</span><b>${c[k]}</b><input type="range" name="${k}" min="${min}" max="${max}" step="1" value="${c[k]}" style="--p:${part(c[k], min, max)}"></label>`).join('')}`;
      form.addEventListener('input', ({ target: i }) => { i.style.setProperty('--p', part(+i.value, +i.min, +i.max)); i.previousElementSibling.textContent = i.value; });
      form.addEventListener('change', ({ target: i }) => content.change((d) => { d[i.name] = +i.value; }));
      form.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) closeItem(); });
      form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
      form.querySelector('input').focus({ preventScroll: true });
    }, { near, cls: 'ct-goals' });
  }
  function fresh(day) { open(add('New post', { day, stage: 'write' }).id); const i = document.querySelector('.ct-title'); i?.focus(); i?.select(); }

  function add(title, v = {}) {
    const p = newPost({ title, ...(only ? { on: [only] } : {}), ...v }, content.get().list, content.get().last);
    content.change((d) => { if (!d.list.some((x) => x.id === p.id)) d.list.push(structuredClone(p)); });
    return p;
  }
  /** on: the day it went out, if that isn't today. */
  function move(id, stage, on = '') {
    const p = post(id);
    if (!p || p.stage === stage) return;
    const { stage: s, posted, day } = p, aim = content.get().aim, was = pace(content.get(), ymd(), P.first()).now;
    patch(id, on ? laneTo(p, 'posted', on) : stageTo(p, stage));
    if (stage === 'posted') {
      const script = ofPost(id), had = script?.stage, mark = (k) => { if (script && had !== 'done') patchScript(script.id, (x) => { x.stage = k; }, false); };
      mark('done'); // what's posted has been said
      P.toast('Posted', () => { patch(id, { stage: s, posted, day }); mark(had); });
      const box = P.main().querySelector('.ct-box.posts');
      if (was < aim && pace(content.get(), ymd(), P.first()).now >= aim && box) ripple(box);
    }
  }
  /** Posted: its card flies over to the posted ones. */
  function done(id) {
    const at = () => [...P.main().querySelectorAll('.ct-card')].find((x) => x.dataset.id === id), was = at(), a = was?.getBoundingClientRect(), ghost = was?.cloneNode(true);
    move(id, 'posted', inWeek() ? post(id)?.day : '');
    const to = at(); if (inWeek()) to?.scrollIntoView({ block: 'nearest' });
    const b = to?.getBoundingClientRect();
    if (!a || !b || calm()) return;
    for (const x of ghost.querySelectorAll('.ct-done, .ct-bar, .wk-f')) x.remove(); ghost.classList.add('ct-fly');
    ghost.style.cssText += `;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${b.height}px`;
    P.main().parentNode.append(ghost); to.style.visibility = 'hidden';
    ghost.animate([{}, { translate: `${(b.left - a.left) / 2}px ${(b.top - a.top) / 2 - 46}px`, rotate: '4deg', offset: 0.5 }, { translate: `${b.left - a.left}px ${b.top - a.top}px` }], { duration: 620, easing: 'cubic-bezier(.45, .05, .2, 1)' })
      .finished.finally(() => { ghost.remove(); const x = at(); if (x) x.style.visibility = ''; });
  }
  function remove(id) {
    const i = content.get().list.findIndex((p) => p.id === id), p = structuredClone(content.get().list[i]);
    content.change((d) => { d.list = d.list.filter((x) => x.id !== id); });
    P.toast(ofPost(id) ? 'Post deleted, its script is still in Scripts' : 'Deleted', () => content.change((d) => { if (!d.list.some((x) => x.id === id)) d.list.splice(i, 0, structuredClone(p)); }));
  }

  /** Writing a script for an idea makes it a post that's being written. */
  function toScript(id) {
    if (!ofPost(id)) patch(id, { stage: 'write' });
    const sid = needScript(post(id)); closeItem(); openScripts(sid);
  }
  /* ---------------- one idea: only its words, a colour and a day ---------------- */
  function idea(id, from) {
    let t = 0;
    const flush = () => { clearTimeout(t); const i = document.querySelector('.ct-idea textarea'), v = i?.value.replace(/\s+/g, ' ').trim(); if (v && post(id) && v !== post(id).title) patch(id, { title: v }); };
    openBox('Idea', (form) => {
      form.innerHTML = `<textarea class="ct-title" maxlength="500" rows="3" placeholder="Your idea" aria-label="Idea"></textarea><div data-o="more"></div>
        <div class="pl-pop-foot"><button type="button" class="pl-btn ic" data-x="del" aria-label="Delete" title="Delete">${BIN}</button><span></span><button type="button" class="pl-btn" data-x="script">${PEN}${ofPost(id) ? 'Open script' : 'Write a script'}</button><button class="pl-btn main">Done</button></div>`;
      const words = form.querySelector('textarea'), side = () => { const p = post(id); if (!p) return; words.style.cssText = paint(p); form.querySelector('[data-o]').innerHTML = `${dots(p)}<div class="pl-f"><span>Day</span><button type="button" class="td-pick" data-p="day" aria-haspopup="true"><span>${p.day ? esc(dayName(p.day, ymd(), 'long')) : 'No day'}</span>${CHEVRON}</button></div>`; };
      words.value = post(id).title;
      words.addEventListener('input', () => { clearTimeout(t); t = setTimeout(flush, 500); });
      words.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); closeItem(); } });
      form.addEventListener('click', (e) => {
        const b = e.target.closest('button'), { x, c, p } = b?.dataset || {};
        if (c) { patch(id, { c }); side(); }
        if (p) openCalendar(b, post(id).day, (day) => { patch(id, { day }); side(); });
        if (x === 'del') { closeItem(); remove(id); }
        if (x === 'script') { flush(); toScript(id); }
      });
      form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
      side(); words.focus({ preventScroll: true }); words.setSelectionRange(words.value.length, words.value.length);
    }, { near: from?.getBoundingClientRect(), cls: 'ct-idea', closed: flush });
  }
  /** What was written on a day in the month is an idea now. */
  function wrote(i, keep = true) {
    if (!writing) return;
    const day = writing, text = i.value.replace(/\s+/g, ' ').trim(); writing = '';
    if (keep && text) add(text, { stage: 'idea', day });
    P.draw();
  }

  /* ---------------- one post, saved as you type ---------------- */
  function open(id, from = null) {
    if (!post(id)) return;
    if (isIdea(post(id))) { idea(id, from); return; }
    let t = 0, cleared = null; const later = {}; // cleared: the steps just removed, to bring back
    const script = () => ofPost(id), words = () => later.script ?? (script() ? mainOf(script()).t : '');
    const flush = () => { clearTimeout(t); if (!Object.keys(later).length) return; const { script: text, brief: notes, ...v } = later; for (const k of Object.keys(later)) delete later[k]; if ('title' in v && !v.title.trim()) delete v.title; if (Object.keys(v).length) patch(id, v);
      if (text !== undefined && (text || script())) { const sid = needScript(post(id)); setText(sid, mainOf(script()).id, text); }
      if (notes !== undefined && (notes || script())) patchScript(needScript(post(id)), (x) => { x.brief = notes; }); };
    const now = () => ({ ...post(id), ...later });
    const brief = createBrief({ change: (text) => { later.brief = text; clearTimeout(t); t = setTimeout(flush, 500); }, pics: (l) => patchScript(needScript(post(id)), (x) => { x.pics = [...l]; }), problem: (text) => P.toast(text) });
    const showBrief = (fresh = false) => brief.show(later.brief ?? script()?.brief ?? '', script()?.pics || [], 'Paste your brief and ideas here', fresh);
    openBox('Post', (form) => {
      const area = (k, name, hint, rows, max) => `<textarea class="pl-in" name="${k}" rows="${rows}" maxlength="${max}" placeholder="${hint}" aria-label="${name}"></textarea>`;
      form.innerHTML = `<div class="ct-l"><input class="pl-in ct-title" name="title" maxlength="200" autocomplete="off" placeholder="Title" aria-label="Title">
          <label class="ct-sec"><span>Hook</span><input class="pl-in" name="hook" maxlength="300" autocomplete="off" placeholder="The first line. Why should they stop?"></label>
          <div class="ct-sec"><div><span>Script</span><em data-o="say"></em><button type="button" class="pl-btn" data-x="version" aria-haspopup="true"></button><button type="button" class="pl-btn" data-x="read">Read aloud</button><button type="button" class="pl-btn" data-x="scripts">Open in Scripts</button></div>${area('script', 'Script', 'What you’ll say or write', 9, 60000)}</div>
          <div class="ct-sec"><div><span>Caption</span><em data-o="cap"></em><button type="button" class="pl-btn ic" data-x="copy" aria-label="Copy caption and hashtags" title="Copy caption and hashtags">${COPY}</button></div>${area('caption', 'Caption', 'Goes with the post', 4, 10000)}</div>
          <div class="ct-sec"><div><span>Hashtags</span><em></em><button type="button" class="pl-btn" data-x="sets">Saved</button></div><input class="pl-in" name="tags" maxlength="2000" autocomplete="off" placeholder="#yourtopic #another" aria-label="Hashtags"></div></div>
        <div class="ct-r" data-o="side"></div>`;
      const p0 = post(id);
      for (const i of form.querySelectorAll('.ct-l [name]')) i.value = i.name === 'script' ? words() : p0[i.name];
      const pick = (k, label, text) => `<div class="pl-f"><span>${label}</span><button type="button" class="td-pick" data-p="${k}" aria-haspopup="true" aria-label="${label}: ${esc(text)}"><span>${esc(text)}</span>${CHEVRON}</button></div>`;
      const says = () => {
        const p = now(), s = saying(words()), v = script(), c = captionOf(p), o = (k) => form.querySelector(`[data-o="${k}"]`);
        o('say').textContent = s.words ? `${plural(s.words, 'word')}, about ${s.time}` : '';
        o('cap').textContent = c.used ? (c.room ? `${c.used} of ${c.room} on ${c.name}` : `${c.used}`) : ''; o('cap').classList.toggle('late', !!c.room && c.used > c.room);
        form.querySelector('[data-x="read"]').hidden = !words().trim();
        const b = form.querySelector('[data-x="version"]'); b.hidden = !v || v.v.length < 2; if (!b.hidden) b.innerHTML = `${esc(nameOf(mainOf(v)))}${CHEVRON}`;
      };
      function side() {
        const p = now(), to = p.on.map(placeOf).filter((x) => x[3]);
        form.querySelector('.ct-r').innerHTML = `${dots(p)}
          <div class="pl-f"><span>Platform</span><button type="button" class="td-pick ct-where${p.on.length ? '' : ' unset'}" data-p="on" aria-haspopup="true" aria-label="Platform: ${p.on.map((k) => placeOf(k)[1]).join(', ') || 'None'}"><span>${p.on.length ? `${p.on.slice(0, 5).map(mark).join('')}${p.on.length === 1 ? placeOf(p.on[0])[1] : ''}` : 'None'}</span>${CHEVRON}</button></div>
          ${pick('kind', 'Type', KINDS.find(([k]) => k === p.kind)[1])}${pick('day', 'Post date', p.day ? dayName(p.day, ymd(), 'long') : 'No date')}${p.day ? pick('time', 'Time', p.time ? clock(p.time) : 'No time') : ''}
          <div class="ct-sec"><div><span>Steps</span><em>${p.steps.length ? `${p.steps.filter((s) => s.ok).length} of ${p.steps.length}` : ''}</em>${p.steps.length ? `<button type="button" class="pl-btn ic" data-x="nosteps" aria-label="Remove all steps" title="Remove all steps">${BIN}</button>` : `${cleared ? `<button type="button" class="pl-btn ic" data-x="backsteps" aria-label="Bring the steps back" title="Bring the steps back">${I.undo}</button>` : ''}<button type="button" class="pl-btn" data-x="steps">Add usual steps</button>`}</div>
            <div class="ct-steps">${p.steps.map((s) => `<div class="ct-step${s.ok ? ' done' : ''}"><button type="button" class="pl-tick" role="checkbox" aria-checked="${s.ok}" data-t="${s.id}" aria-label="Done: ${esc(s.t)}">${I.check}</button><span>${esc(s.t)}</span><button type="button" class="ct-x" data-d="${s.id}" aria-label="Remove step" title="Remove">${BIN}</button></div>`).join('')}</div>
            <input class="pl-in" data-step maxlength="200" autocomplete="off" placeholder="Add a step" aria-label="Add a step"></div>
          <button type="button" class="ct-cover${p.pic ? ' has' : ''}" data-x="cover" aria-label="${p.pic ? 'Change cover' : 'Add a cover'}">${p.pic ? '<img alt="">' : `${PIC}<span>Cover or thumbnail</span>`}</button>
          <div class="ct-sec ct-brief"><span>Brief</span></div>
          <div class="pl-pop-foot"><button type="button" class="pl-btn ic" data-x="del" aria-label="Delete" title="Delete">${BIN}</button><span></span>${to.length ? `<button type="button" class="pl-btn" data-x="go">${to.length === 1 ? `Open ${to[0][1]}` : 'Open…'}</button>` : ''}<button class="pl-btn main">Done</button></div>`;
        form.querySelector('.ct-brief').append(brief.el); showBrief();
        if (p.pic) showPic(form.querySelector('.ct-cover img'), p.pic);
        says();
        const hold = () => { if (form.isConnected && document.activeElement === document.body) form.focus({ preventScroll: true }); };
        hold(); setTimeout(hold, 0); // what had it was drawn again
      }
      const save = (v) => { flush(); patch(id, v); side(); };
      /** New posts start with what was picked here. */
      const again = (v) => content.change((d) => { d.last = { ...d.last, ...structuredClone(v) }; });
      /** A press picks one platform; the tick beside it adds it to the others. */
      const places = (b) => openPop(b, 'places', 'Platform', (el) => {
        const draw = () => { const { on } = now(); el.innerHTML = PLACES.map(([k, n]) => `<div${on.includes(k) ? ' class="on"' : ''}><button type="button" data-w="${k}" aria-pressed="${on.includes(k)}">${mark(k)}<span>${n}</span></button><button type="button" class="pp-t" data-more="${k}" aria-pressed="${on.includes(k)}" aria-label="${on.includes(k) ? 'Not on' : 'Also on'} ${n}" title="${on.includes(k) ? 'Remove' : 'Also post here'}">${I.check}</button></div>`).join(''); };
        const put = (on) => { save({ on }); again({ on }); };
        el.addEventListener('click', (e) => {
          const { w, more } = e.target.closest('button')?.dataset || {}, { on } = now();
          if (w) { closePop(true); put([w]); }
          if (more) { put(on.includes(more) ? on.filter((k) => k !== more) : [...on, more]); draw(); el.querySelector(`[data-more="${more}"]`).focus({ preventScroll: true }); }
        });
        draw(); return () => (el.querySelector('.on button') || el.querySelector('button')).focus({ preventScroll: true });
      });
      const caption = async () => { const { text } = captionOf(now()); if (text) { try { await navigator.clipboard.writeText(text); return true; } catch { /* not allowed */ } } return false; };
      const flash = (b) => { b.classList.add('ok'); b.innerHTML = I.check; setTimeout(() => { if (b.isConnected) { b.classList.remove('ok'); b.innerHTML = COPY; } }, 1200); };
      const setCover = async (file) => { if (!file) return; try { const { id: pic } = await savePic(file, 900); save({ pic }); } catch { P.toast('That picture couldn’t be added'); } };
      const X = {
        read: () => prompter(words()),
        version: (b) => { flush(); const v = script(); openMenu(b, 'Version', [...v.v].sort((a, c) => a.n - c.n).map((x) => ({ value: x.id, label: nameOf(x) })), mainOf(v).id, (k) => { patchScript(v.id, (x) => { x.use = k; }, false); form.elements.script.value = words(); says(); }); },
        scripts: () => { flush(); const sid = needScript(post(id)); closeItem(); openScripts(sid); },
        del: () => { closeItem(); remove(id); }, nosteps: () => { cleared = structuredClone(now().steps); save({ steps: [] }); }, backsteps: () => { const l = cleared; cleared = null; save({ steps: l }); },
        steps: () => save({ steps: STEPS[now().kind].map((s) => ({ id: uid(), t: s, ok: false })) }),
        copy: async (b) => { if (await caption()) flash(b); },
        go: async (b) => { const to = now().on.map(placeOf).filter((x) => x[3]), run = (k) => window.open(placeOf(k)[3], '_blank', 'noopener'); await caption(); if (to.length === 1) run(to[0][0]); else openMenu(b, 'Open', to.map(([value, label]) => ({ value, label })), '', run); },
        cover: (b) => {
          const choose = () => { const f = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' }); f.onchange = () => setCover(f.files[0]); f.click(); };
          if (now().pic) openMenu(b, 'Cover', [{ value: 'new', label: 'Change picture' }, { value: 'no', label: 'Remove picture' }], '', (v) => (v === 'no' ? save({ pic: '' }) : choose())); else choose();
        },
        sets: (b) => {
          const { sets } = content.get(), tags = now().tags.trim(), own = tags && !sets.some((s) => s.tags === tags);
          if (!sets.length && !own) return P.toast('Type some hashtags, then save them here');
          openMenu(b, 'Hashtags', [...sets.map((s) => ({ value: s.id, label: s.name })), ...(own ? [{ value: '+', label: 'Save these' }] : []), ...(sets.some((s) => s.tags === tags) ? [{ value: '-', label: 'Forget these' }] : [])], '', (v) => {
            if (v === '+') { const s = { id: uid(), name: tags.split(/\s+/).slice(0, 3).join(' ').slice(0, 60), tags }; content.change((d) => { if (!d.sets.some((x) => x.id === s.id)) d.sets.push({ ...s }); }); return; }
            if (v === '-') { content.change((d) => { d.sets = d.sets.filter((s) => s.tags !== tags); }); return; }
            const i = form.elements.tags, s = sets.find((x) => x.id === v); i.value = [...new Set(`${i.value} ${s.tags}`.trim().split(/\s+/))].join(' '); save({ tags: i.value });
          });
        },
      };
      form.addEventListener('input', (e) => { const n = e.target.name; if (!n) return; later[n] = e.target.value; says(); clearTimeout(t); t = setTimeout(flush, 500); });
      form.addEventListener('click', (e) => {
        const b = e.target.closest('button'), p = now();
        if (!b) return;
        const { t: tk, d, x, p: pk, c } = b.dataset;
        if (c) save({ c });
        if (tk) { const ok = !p.steps.find((y) => y.id === tk).ok; save({ steps: p.steps.map((y) => (y.id === tk ? { ...y, ok } : y)) }); }
        if (d) save({ steps: p.steps.filter((y) => y.id !== d) });
        if (pk === 'on') places(b);
        if (pk === 'kind') openMenu(b, 'Type', KINDS.map(([value, label]) => ({ value, label })), p.kind, (v) => { save({ kind: v }); again({ kind: v }); });
        if (pk === 'day') openCalendar(b, p.day, (v) => save({ day: v, ...(v ? {} : { time: '' }) }));
        if (pk === 'time') openTimes(b, p.time, (v) => save({ time: v }));
        if (x) X[x](b);
      });
      form.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
        e.preventDefault();
        const text = e.target.value.trim();
        if ('step' in e.target.dataset && text) { save({ steps: [...now().steps, { id: uid(), t: text, ok: false }] }); form.querySelector('[data-step]').focus(); }
      });
      form.addEventListener('paste', (e) => { const f = [...e.clipboardData.files].find((x) => /^image\//.test(x.type)); if (f) { e.preventDefault(); setCover(f); } });
      form.addEventListener('dragover', (e) => { if ([...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
      form.addEventListener('drop', (e) => { const f = [...e.dataTransfer.files].find((x) => /^image\//.test(x.type)); if (f) { e.preventDefault(); e.stopPropagation(); setCover(f); } });
      form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
      side(); showBrief(true);
      form.tabIndex = -1; form.focus({ preventScroll: true }); // so Escape closes it
    }, { cls: 'ct-edit', closed: flush });
  }

  scripts.watch(() => P.draw());
  postsOpenWith(open);
  return {
    open,
    /** A right click on a post, here or on another page. */
    menuOf(id) {
      const p = post(id), at = STAGES.findIndex(([k]) => k === p.stage), next = STAGES[at + 1], back = STAGES[at - 1];
      return { colors: { now: p.c, pick: (c) => patch(id, { c }) }, items: [
        { icon: M.edit, label: 'Open', run: () => open(id) }, isIdea(p) && { icon: PEN, label: ofPost(id) ? 'Open script' : 'Write a script', run: () => toScript(id) }, next && { icon: next[0] === 'posted' ? M.check : M.next, label: next[0] === 'posted' ? 'Posted' : `Move to ${next[1]}`, run: () => (next[0] === 'posted' ? done(id) : move(id, next[0])) }, back && { icon: M.undo, label: `Back to ${back[1]}`, run: () => move(id, back[0]) },
        p.day && p.stage !== 'posted' && p.day !== ymd() && { icon: M.next, label: 'Move to today', run: () => patch(id, { day: ymd() }) }, p.day && p.stage !== 'posted' && { icon: M.day, label: 'Take the date off', run: () => patch(id, { day: '', time: '' }) }, { icon: M.copy, label: 'Duplicate', run: () => { const { id: _, c, day, time, posted, ...v } = structuredClone(p); add(p.title, { ...v, stage: p.stage === 'posted' ? 'idea' : p.stage, steps: v.steps.map((s) => ({ ...s, id: uid() })) }); } }, null, { icon: M.bin, label: 'Remove', run: () => remove(id) }] };
    },
    menuAt(t) { const id = t.closest('.ct-card, .ct-chip')?.dataset.id; return id && this.menuOf(id); },
    view() {
      const c = content.get(), used = PLACES.filter(([k]) => c.list.some((p) => p.on.includes(k)));
      if (only && !used.some(([k]) => k === only)) only = '';
      const seg = `<div class="cl-views ct-views" style="--i:${inMonth() ? 2 : inWeek() ? 1 : 0}" role="radiogroup" aria-label="Show as">${[['stages', 'Stages'], ['week', 'Week'], ['month', 'Month']].map(([k, n]) => `<button type="button" role="radio" data-a="posts" data-v="${k}" aria-checked="${(P.st().posts || 'stages') === k}">${n}</button>`).join('')}</div>`;
      const filter = `<div class="ct-filter" role="group" aria-label="Only">${used.length > 1 ? used.map(([k, n]) => `<button type="button" data-a="only" data-v="${k}" aria-pressed="${only === k}" aria-label="Only ${n}" title="Only ${n}">${mark(k)}</button>`).join('') : ''}</div>`;
      const dated = inMonth() || inWeek(), small = P.st().postsSmall && !dated, size = dated ? '' : `<button type="button" class="pl-ic ct-size" data-a="psize" aria-pressed="${small}" aria-label="${small ? 'Expand' : 'Minimize'}" title="${small ? 'Expand' : 'Minimize'}">${small ? GROW : SHRINK}</button>`;
      const d = dateOf(at), name = dated ? `${esc(d.toLocaleDateString(undefined, { month: 'long' }))}, <span>${d.getFullYear()}</span>` : 'Content';
      return `${boxes(c)}<section class="ct-board${small ? ' small' : ''}${sizing ? ' sizing' : ''}"><header class="ct-top"><div class="pl-title"><h1>${name}</h1>${dated ? `<span class="pl-steps"><button type="button" class="pl-ic" data-a="pstep" data-n="-1" aria-label="${inWeek() ? 'Week' : 'Month'} before">${LEFT}</button><button type="button" class="pl-ic" data-a="pstep" data-n="1" aria-label="${inWeek() ? 'Week' : 'Month'} after">${RIGHT}</button></span>${inWeek() && !weekOf(at, P.first()).includes(ymd()) ? '<button type="button" class="pl-btn" data-a="pnow">Today</button>' : ''}` : ''}</div>${filter}${size}${seg}<button type="button" class="cl-add" data-a="newpost">${I.plus}New post</button></header>
        <div class="cl-panel ct-panel" data-k="${P.st().posts || 'stages'}">${inMonth() ? month() : inWeek() ? week() : columns()}</div></section>`;
    },
    after(main) { for (const i of main.querySelectorAll('img[data-pic]:not([src])')) showPic(i, i.dataset.pic); },
    on: {
      post: (b) => { open(b.dataset.id, b); return false; },
      write: (b) => { writing = b.dataset.day; P.draw(); P.main().querySelector('.ct-write textarea')?.focus(); return false; },
      posts: (b) => { at = ymd(); P.set({ posts: b.dataset.v }); }, pnow: () => { at = ymd(); },
      vibe: (b) => { pickVibe(b, b.dataset.day, P.toast); return false; },
      pstep: (b) => { if (inWeek()) { at = addDays(at, 7 * b.dataset.n); return; } const d = dateOf(at); at = ymd(new Date(d.getFullYear(), d.getMonth() + +b.dataset.n, 1)); },
      only: (b) => { only = only === b.dataset.v ? '' : b.dataset.v; },
      aim: (b) => { goals(b.getBoundingClientRect()); return false; },
      postday: (b) => { fresh(b.dataset.day); return false; },
      ctick: (b) => { const p = post(b.dataset.id); if (p) { if (p.stage === 'posted') patch(p.id, stageTo(p, 'ready')); else move(p.id, 'posted'); } return false; },
      done: (b) => { done(b.dataset.id); return false; },
      scripts: () => { openScripts(null, {}); return false; },
      // Small: only as tall as its cards, up to about two of them. While the height changes the columns fill it, so the cards and boxes go along.
      psize: () => {
        const el = P.main().querySelector('.ct-board'), a = el.offsetHeight;
        sizing?.cancel();
        P.set({ postsSmall: !P.st().postsSmall }); P.draw();
        const b = el.offsetHeight;
        if (calm() || a === b) return false;
        el.classList.add('sizing');
        const run = sizing = el.animate([{ height: `${a}px` }, { height: `${b}px` }], { duration: 540, easing: 'cubic-bezier(.45, .05, .25, 1)', fill: 'forwards' }); // held till the class is off, or it's full height for a moment
        run.finished.catch(() => {}).finally(() => { if (sizing === run) { sizing = null; el.classList.remove('sizing'); run.cancel(); } });
        return false;
      },
      newpost: () => { fresh(''); return false; },
    },
    add: (t, f) => { add(t, { stage: f.dataset.stage, day: f.dataset.day || '' }); return false; },
    /** A new idea, from Today's brain dump. Returns what takes it back. */
    idea: (t) => { const p = add(t, { stage: 'idea' }); return () => content.change((d) => { d.list = d.list.filter((x) => x.id !== p.id); }); },
    /** Dragging a post to another stage, or another day. */
    bind(main) {
      main.addEventListener('focusout', (e) => { if (e.target.matches('.ct-write textarea')) wrote(e.target); });
      main.addEventListener('keydown', (e) => { if (!e.target.matches('.ct-write textarea') || !['Enter', 'Escape'].includes(e.key) || e.isComposing) return; e.preventDefault(); e.stopPropagation(); wrote(e.target, e.key === 'Enter'); });
      const spot = (e) => e.target.closest?.('.ct-day[data-on], .wk-cell, .ct-loose, .ct-cols [data-stage]');
      const off = () => { for (const x of main.querySelectorAll('.ct-over')) x.classList.remove('ct-over'); };
      main.addEventListener('dragstart', (e) => { const el = e.target.closest?.('.ct-card, .ct-chip'); if (!el) return; dragging = el.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('application/x-post', dragging); /* not text, or the add boxes would take it */ setTimeout(() => { el.classList.add('ct-gone'); main.classList.add('ct-moving'); }, 0); });
      main.addEventListener('dragover', (e) => { if (!dragging) return; const el = spot(e); if (el && !el.classList.contains('ct-over')) { off(); el.classList.add('ct-over'); } if (el) e.preventDefault(); else off(); });
      main.addEventListener('drop', (e) => {
        const el = dragging && spot(e), id = dragging;
        if (!el) return;
        e.preventDefault(); off(); dragging = null; main.classList.remove('ct-moving');
        const { lane } = el.dataset, was = structuredClone(post(id));
        if (lane === 'posted' && was.stage !== 'posted') move(id, 'posted', el.dataset.on);
        else if (lane) patch(id, laneTo(was, lane, el.dataset.on));
        else if ('on' in el.dataset) patch(id, { day: el.dataset.on, ...(el.dataset.on ? {} : { time: '' }) }); else move(id, el.dataset.stage);
        const to = main.querySelector(`[data-id="${id}"]`); to?.classList.remove('ct-gone');
        if (to && !calm()) to.animate([{ opacity: 0.2, translate: '0 -8px' }, {}], { duration: 320, easing: 'cubic-bezier(.32, .72, 0, 1)' });
      });
      main.addEventListener('dragend', () => { dragging = null; off(); main.classList.remove('ct-moving'); for (const x of main.querySelectorAll('.ct-gone')) x.classList.remove('ct-gone'); });
    },
    /** What's planned for a day, for Today and the Calendar. */
    onDay: (day) => content.get().list.filter((p) => p.day === day).map((p) => ({ kind: 'post', key: `p${p.id}`, id: p.id, title: p.title, day: p.day, time: p.time, to: '', c: p.c, done: p.stage === 'posted', move: p.stage !== 'posted', tag: true, idea: p.stage === 'idea' })),
    setDay: (id, day, time) => patch(id, { day, ...(day ? {} : { time: '' }), ...(time ? { time } : {}) }),
    pics: () => content.get().list.map((p) => p.pic),
    find: (has) => content.get().list.filter((p) => has(p.title, p.hook, p.caption, p.tags)).map((p) => ({ kind: 'Content', title: p.title, sub: STAGES.find(([k]) => k === p.stage)[1], id: p.id })),
  };
}
