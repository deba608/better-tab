// The planner's Focus page: a dial you turn to set the time, today's tasks to work on, sounds, and where your time went.
// It runs the Pomodoro widget's timer and keeps its data (widgets/pomodoro/widget.js). Look: pages.css.
import { M } from './planner-menu.js';
import { esc, ymd, addDays, clamp, clock, hhmm, plural, dragOver, calm, ripple, uid, I, ico } from './widget-kit.js';
import { sortTasks, dayName, newTask, addTask } from './todo-core.js';
import { todos, changeTodos } from './todo-store.js';
import { weekOf } from './planner-core.js';
import { pomoEnsure, pomoLeft, pomoToggle, pomoFinish, pomoMore, pomoGo } from '../widgets/pomodoro/widget.js';
import { sound } from './focus-sound.js';
import { LEFT, RIGHT } from './planner-calendar.js';

const PHASES = [['focus', 'Focus'], ['short', 'Break'], ['long', 'Long break']];
const SOUNDS = [
  ['rain', 'Rain', ico('<path d="M7 15.500a4 4 0 0 1 .3-8 5.2 5.2 0 0 1 9.9 1.300A3.4 3.4 0 0 1 17 15.5"/><path d="M9 14.500l-1 3M13 14.500l-1.6 5M16.5 17l-.8 2.5"/>')],
  ['waves', 'Waves', ico('<path d="M3.5 9c2.8-2.5 5.7 2.5 8.5 0s5.7 2.5 8.5 0M3.5 15c2.8-2.5 5.7 2.5 8.5 0s5.7 2.5 8.5 0"/>')],
  ['fire', 'Fire', ico('<path d="M12 3.500c.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.3 2.2-4.3.2 1.5.8 2.3 1.6 2.600C10.5 9 10.8 6 12 3.500z"/>')],
  ['deep', 'Deep noise', ico('<path d="M4 12h1.500M8 8.500v7M12 5v14M16 8.500v7M18.5 12H20"/>')],
];
const G = {
  skip: ico('<path d="M6.5 6.500l7.5 5.5-7.5 5.500zM17.5 6v12"/>'), again: ico('<path d="M5 11.500a7 7 0 1 1 1.8 5.200M5 6.500v5h5"/>'),
  full: ico('<path d="M9 4.500H6A1.5 1.5 0 0 0 4.5 6v3M15 4.500h3A1.5 1.5 0 0 1 19.5 6v3M9 19.500H6A1.5 1.5 0 0 1 4.5 18v-3M15 19.500h3a1.5 1.5 0 0 0 1.5-1.500v-3"/>'), small: ico('<path d="M4.5 9H8a1 1 0 0 0 1-1V4.500M19.5 9H16a1 1 0 0 1-1-1V4.500M4.5 15H8a1 1 0 0 1 1 1v3.500M19.5 15H16a1 1 0 0 0-1 1v3.5"/>'),
  set: ico('<path d="M4 8h9M17.5 8H20M4 16h2.500M11 16h9"/><circle cx="15.2" cy="8" r="2.2"/><circle cx="8.8" cy="16" r="2.2"/>'),
};
export const spent = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`);
/** The same with small units, for a big number. */
const large = (m) => `${m >= 60 ? `${Math.floor(m / 60)}<i>h</i> ` : ''}${m % 60 || m < 60 ? `${m % 60}<i>m</i>` : ''}`;
const R = 84, spot = (f, r = R) => { const a = f * 2 * Math.PI; return [(Math.sin(a) * r).toFixed(2), (-Math.cos(a) * r).toFixed(2)]; };

export function createFocus(P, env) {
  let full = false, back = null, week = 0, day = ymd(), root = null, taste = 0;
  const d = () => env.widget('pomodoro').data, KEY = { focus: 'focus', short: 'short', long: 'long' };
  const lenOf = (x, p) => x[KEY[p]] * 60, face = (x) => (Math.max(x.focus, x.short, x.long, x.run.left / 60) > 60 ? 120 : 60); // minutes once round
  const log = (k) => d().log?.[k] || [], on = (k) => log(k).reduce((n, [, m]) => n + m, 0), aim = () => (d().goal || 0) * 25; // sessions of 25 minutes, however long yours are
  const fresh = (x) => !x.run.running && x.run.left === lenOf(x, x.run.phase);

  /** What moves while it runs. */
  function now() {
    const x = d(), run = pomoEnsure(x), left = pomoLeft(x), f = clamp(left / 60 / face(x), 0, 0.99999), [kx, ky] = spot(f), end = new Date(run.running ? run.endsAt : Date.now() + left * 1000);
    return {
      time: `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`,
      arc: f > 0.0005 ? `M0 ${-R}A${R} ${R} 0 ${f > 0.5 ? 1 : 0} 1 ${kx} ${ky}` : `M0 ${-R}v.01`, knob: `translate(${kx} ${ky})`, lit: Math.round(f * 60),
      says: `${run.running ? 'Until' : 'Ends'} ${clock(hhmm(end.getHours() * 60 + end.getMinutes()))}`,
    };
  }
  /** Every second while the page is open. */
  function tick() {
    if (!root?.isConnected) return;
    const n = now(), put = (o, fn) => { const el = root.querySelector(`[data-o="${o}"]`); if (el) fn(el); };
    put('time', (el) => { if (el.textContent !== n.time) el.textContent = n.time; });
    put('says', (el) => { if (el.textContent !== n.says) el.textContent = n.says; });
    put('arc', (el) => el.setAttribute('d', n.arc)); put('knob', (el) => el.setAttribute('transform', n.knob));
    put('ticks', (el) => [...el.children].forEach((t, i) => t.classList.toggle('on', i <= n.lit)));
  }
  /** The sound goes with the timer. */
  const hear = () => { const x = d(); sound(x.sound && x.run?.running && x.run.phase === 'focus' ? x.sound : '', x.vol ?? 0.6); };
  function streak() {
    let n = 0, k = ymd();
    if (!log(k).length) k = addDays(k, -1);
    while (log(k).length) { n++; k = addDays(k, -1); }
    return n;
  }

  function dial() {
    const x = d(), run = pomoEnsure(x), n = now(), top = face(x), idle = fresh(x);
    const ticks = Array.from({ length: 60 }, (_, i) => `<path class="${i % 15 ? i % 5 ? '' : 'mid' : 'big'}${i <= n.lit ? ' on' : ''}" d="M0-101v${i % 5 ? 4 : 6.5}" transform="rotate(${i * 6})"/>`).join('');
    const nums = [0, 0.25, 0.5, 0.75].map((f) => { const [a, b] = spot(f, 113); return `<text x="${a}" y="${+b + 3.4}">${f * top}</text>`; }).join('');
    const go = run.running ? 'Pause' : idle ? 'Start' : 'Go on', next = run.phase !== 'focus' ? 'focus' : ((x.round || 0) + 1) % x.every === 0 ? 'a long break' : 'a break';
    const done = run.phase === 'long' ? x.every : (x.round || 0) % x.every;
    return `<section class="pg-board fo-hero${run.phase === 'focus' ? '' : ' rest'}${run.running ? ' going' : ''}${full ? ' full' : ''}" data-k="hero">
      <header class="pg-top"><h1>Focus</h1><div class="pg-seg" style="--n:3;--i:${PHASES.findIndex(([k]) => k === run.phase)}" role="radiogroup" aria-label="Session">${PHASES.map(([k, name]) => `<button type="button" role="radio" data-a="fophase" data-v="${k}" aria-checked="${k === run.phase}">${name}</button>`).join('')}</div>
        <span class="pg-acts"><button type="button" class="pl-ic" data-a="setup" data-v="pomodoro" aria-label="Timer settings" title="Timer settings">${G.set}</button><button type="button" class="pl-ic" data-a="fofull" aria-label="${full ? 'Back to the planner' : 'Fill the tab'}" title="${full ? 'Back to the planner' : 'Fill the tab'}">${full ? G.small : G.full}</button></span></header>
      <div class="pg-card fo-stage">
        <form class="fo-task" data-f="fotask" data-blank><input name="t" maxlength="60" autocomplete="off" spellcheck="false" value="${esc(x.task || '')}" placeholder="What are you working on?" aria-label="What are you working on?" data-commit></form>
        <div class="fo-dial${idle ? ' set' : ''}" ${idle ? 'data-nodrag' : ''}><svg viewBox="-122 -122 244 244" role="slider" tabindex="${idle ? 0 : -1}" aria-label="Minutes" aria-valuemin="1" aria-valuemax="${top}" aria-valuenow="${Math.round(pomoLeft(x) / 60)}">
            <g class="fo-ticks" data-o="ticks">${ticks}</g><g class="fo-nums">${nums}</g><circle r="${R}" class="fo-track"/><path class="fo-arc" data-o="arc" d="${n.arc}"/><g class="fo-knob" data-o="knob" transform="${n.knob}"><circle r="10.5"/><circle r="3.2" class="in"/></g></svg>
          <div class="fo-in">${run.phase !== 'focus' && run.running ? '<i class="fo-air"></i>' : ''}<b data-o="time" class="${n.time.length > 5 ? 'long' : ''}">${n.time}</b><span data-o="says">${n.says}</span>${run.phase !== 'focus' && run.running ? '<em class="fo-say"><u>Breathe in</u><u>Breathe out</u></em>' : `<em class="fo-dots" title="${done} of ${x.every} before a long break">${Array.from({ length: x.every }, (_, i) => `<u class="${i < done ? 'on' : ''}"></u>`).join('')}</em>`}</div></div>
        <div class="fo-keys"><button type="button" class="fo-k" data-a="${idle ? 'folen' : 'foreset'}" data-n="-5" aria-label="${idle ? 'Less time' : 'Start over'}" title="${idle ? 'Less time' : 'Start over'}">${idle ? I.minus : G.again}</button>
          <button type="button" class="fo-go" data-a="fogo">${run.running ? I.pause : I.play}<b>${go}</b></button>
          ${idle ? `<button type="button" class="fo-k" data-a="folen" data-n="5" aria-label="More time" title="More time">${I.plus}</button>` : `<button type="button" class="fo-k words" data-a="fomore" aria-label="Five more minutes" title="Five more minutes">+5</button><button type="button" class="fo-k" data-a="foskip" aria-label="${run.phase === 'focus' ? 'Finish now, then' : 'Skip to'} ${next}" title="${run.phase === 'focus' ? 'Finish now, then' : 'Skip to'} ${next}">${G.skip}</button>`}</div>
        <div class="fo-sounds" role="group" aria-label="Sound">${SOUNDS.map(([k, name, icon]) => `<button type="button" data-a="fosound" data-v="${k}" aria-pressed="${x.sound === k}" title="${name}" aria-label="${name}">${icon}${x.sound === k ? `<b>${name}</b>` : ''}</button>`).join('')}${x.sound ? `<input type="range" min="0" max="100" value="${Math.round((x.vol ?? 0.6) * 100)}" style="--p:${x.vol ?? 0.6}" data-vol aria-label="Volume" title="Volume">` : ''}</div>
      </div></section>`;
  }
  function side() {
    const x = d(), today = ymd(), mins = on(today), goal = aim(), run = streak(), n = log(today).length;
    const tiles = `<div class="fo-tiles"><button type="button" class="pg-tile" data-a="setup" data-v="pomodoro" title="Change your goal" style="--c:#d0f96c"><span>Today</span><strong>${large(mins)}</strong><div class="pg-fill" style="--f:${goal ? clamp(mins / goal, 0, 1).toFixed(3) : 0}"></div><small>${!goal ? plural(n, 'session') : mins >= goal ? 'Goal reached' : `${spent(goal - mins)} to your goal`}</small></button>
      <div class="pg-tile" style="--c:#ffd3a3"><span>In a row</span><strong>${run}<i>${run === 1 ? 'day' : 'days'}</i></strong><div class="fo-run">${Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((k) => `<i class="${log(k).length ? 'on' : ''}${k === today ? ' now' : ''}" title="${esc(dayName(k, today, 'long'))}"></i>`).join('')}</div><small>${n ? 'Today counts' : 'Focus today to keep it going'}</small></div></div>`;

    const now = x.task || '', list = sortTasks(todos().tasks.filter((t) => t.due && t.due <= today && (!t.done || ymd(new Date(t.done)) === today)), 'due').sort((a, b) => !!a.done - !!b.done), by = {};
    for (const [, m, t] of log(today)) if (t) by[t] = (by[t] || 0) + m;
    const row = (t) => { const key = t.text.slice(0, 60).trim(), m = by[key]; return `<div class="fo-row${t.done ? ' done' : ''}${key === now && !t.done ? ' on' : ''}" data-k="${t.id}">${P.tick({ kind: 'task', id: t.id, title: t.text, day: t.due, done: !!t.done })}<button type="button" data-a="workon" data-id="${t.id}" ${t.done ? 'disabled' : ''} title="${t.done ? '' : key === now ? 'Working on this' : 'Work on this'}"><b>${esc(t.text)}</b>${m ? `<span>${spent(m)}</span>` : ''}${t.done ? '' : `<i>${key === now ? 'Now' : I.play}</i>`}</button></div>`; };
    const tasks = `<section class="pg-card fo-tasks" data-k="tasks"><div class="pg-h"><b>Work on</b><span>${list.some((t) => !t.done) ? `${list.filter((t) => !t.done).length} to go` : list.length ? 'All done' : ''}</span></div><div class="pg-scroll">${list.map(row).join('') || '<p class="pg-dim">Nothing for today yet. Add what you want to get done.</p>'}</div><form class="pl-new" data-f="foadd"><input name="t" maxlength="400" autocomplete="off" placeholder="Add a task for today" aria-label="Add a task for today"></form></section>`;

    const days = weekOf(addDays(today, week * 7), P.first()), sums = days.map(on), sum = sums.reduce((a, b) => a + b, 0), high = Math.max(goal, 30, ...sums), pick = days.includes(day) ? day : days.includes(today) ? today : days[6], own = log(pick), lo = Math.floor(Math.min(360, ...own.map(([a]) => a)) / 120) * 120, hi = Math.ceil(Math.max(1320, ...own.map(([a, m]) => Math.min(1440, a + m))) / 120) * 120;
    const at = (m) => (((m - lo) / (hi - lo)) * 100).toFixed(2);
    const chart = `<section class="pg-card fo-week" data-k="week"><div class="pg-h"><b>${week ? esc(dayName(days[0], today, 'short')) : 'This week'}</b><strong>${spent(sum)}</strong><span class="pl-steps"><button type="button" class="pl-ic" data-a="foweek" data-n="-1" aria-label="Week before" ${week <= -26 ? 'disabled' : ''}>${LEFT}</button><button type="button" class="pl-ic" data-a="foweek" data-n="1" aria-label="Week after" ${week ? '' : 'disabled'}>${RIGHT}</button></span></div>
      <div class="fo-bars" style="--g:${goal ? (goal / high).toFixed(3) : 0}">${days.map((k, i) => `<button type="button" data-a="foday" data-day="${k}" class="${k === today ? 'now' : ''}${goal && sums[i] >= goal ? ' met' : ''}" aria-pressed="${k === pick}" ${k > today ? 'disabled' : ''} aria-label="${esc(dayName(k, today, 'long'))}, ${spent(sums[i])}"><span><i style="--f:${(sums[i] / high).toFixed(3)}"></i>${sums[i] ? `<em style="--f:${(sums[i] / high).toFixed(3)}">${spent(sums[i])}</em>` : ''}</span><small>${new Date(`${k}T12:00`).toLocaleDateString(undefined, { weekday: 'short' })}</small></button>`).join('')}</div>
      <div class="fo-line"><small>${esc(dayName(pick, today))}</small><div>${own.map(([a, m, t]) => `<i style="left:${at(a)}%;width:${Math.max(1.2, at(a + m) - at(a)).toFixed(2)}%" title="${esc(`${t || 'Focus'}, ${clock(hhmm(a))}, ${spent(m)}`)}"></i>`).join('')}</div><p><span>${clock(hhmm(lo))}</span><span>${clock(hhmm((lo + hi) / 2))}</span><span>${hi >= 1440 ? 'midnight' : clock(hhmm(hi))}</span></p></div></section>`;
    return `<div class="fo-side" data-k="side">${tiles}${tasks}${chart}</div>`;
  }

  const save = () => { env.save(); hear(); };
  /** Minutes for this kind of session. Only before it's started. */
  function setLen(mins) {
    const x = d(), run = x.run;
    if (!fresh(x)) return;
    x[KEY[run.phase]] = clamp(mins, 1, 120); run.left = lenOf(x, run.phase);
  }
  /** Fills the tab with the timer, growing out of whatever was pressed (a box on the page). Closing it goes back to the page it was opened from, `was`. */
  function open(was, box) { if (full) return; back = { page: was, box }; swap(true, () => { P.go('focus'); full = true; P.draw(); }, box); }
  function swap(grow, change, box) {
    if (!document.startViewTransition || calm() || document.hidden) return change();
    const x = box.left + box.width / 2, y = box.top + box.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), html = document.documentElement;
    html.classList.add('fo-swap', grow ? 'fo-grow' : 'fo-shrink');
    const t = document.startViewTransition(change), small = `circle(${box.height / 2}px at ${x}px ${y}px)`, big = `circle(${far}px at ${x}px ${y}px)`;
    t.ready.then(() => html.animate({ clipPath: grow ? [small, big] : [big, small] }, { duration: grow ? 620 : 440, easing: 'cubic-bezier(.5, 0, .1, 1)', fill: 'both', pseudoElement: `::view-transition-${grow ? 'new' : 'old'}(root)` })).catch(() => {});
    t.finished.finally(() => html.classList.remove('fo-swap', 'fo-grow', 'fo-shrink'));
  }
  function setFull(to) {
    if (full === to) return;
    if (!to) document.activeElement?.blur(); // Esc would put a square outline round the last button pressed
    if (!to && back) { const { page, box } = back; back = null; return swap(false, () => { full = false; if (page === 'focus') P.draw(); else P.go(page); }, box); }
    full = to; P.draw();
    const el = root?.querySelector('.fo-hero');
    if (el && !calm()) el.animate([{ opacity: 0, scale: to ? 0.97 : 1.03 }, {}], { duration: 380, easing: 'cubic-bezier(.32, .72, 0, 1)' });
  }
  const acts = {
    fogo: () => { pomoToggle(d()); save(); },
    foskip: () => { pomoFinish(d()); save(); },
    foreset: () => { const { run } = d(); run.running = false; run.extra = 0; run.left = lenOf(d(), run.phase); save(); },
    fomore: () => { pomoMore(d(), 300); env.save(); },
    folen: (b) => { const x = d(), s = x.run.phase === 'focus' ? 5 : 1, m = x[KEY[x.run.phase]], n = Math.sign(b.dataset.n); setLen(n > 0 ? (Math.floor(m / s) + 1) * s : Math.max(s, (Math.ceil(m / s) - 1) * s)); env.save(); },
    fophase: (b) => { pomoGo(d(), b.dataset.v); save(); },
    fofull: () => { setFull(!full); return false; },
    fosound: (b) => { const x = d(), v = b.dataset.v; x.sound = x.sound === v ? '' : v; env.save(); hear(); if (x.sound && !(x.run.running && x.run.phase === 'focus')) { sound(x.sound, x.vol ?? 0.6); clearTimeout(taste); taste = setTimeout(hear, 4000); } },
    fotask: (t) => { d().task = t; env.save(); },
    foadd: (t) => { const n = newTask({ id: uid(), text: t, due: ymd() }); changeTodos((x) => addTask(x, n)); return false; },
    foweek: (b) => { week = Math.min(0, week + +b.dataset.n); },
    foday: (b) => { day = b.dataset.day; },
  };
  return {
    menuAt(t) {
      const id = t.closest('.fo-row')?.dataset.k;
      if (id) { const x = P.taskMenu(id), go = t.closest('.fo-row').querySelector('[data-a="workon"]'); if (!go.disabled) x.items.unshift({ icon: M.play, label: t.closest('.on') ? 'Stop working on it' : 'Work on this', run: () => go.click() }); return x; }
      if (t.closest('.fo-stage, .fo-hero')) return this.timerMenu();
    },
    /** Also for the timer at the top right. */
    timerMenu() {
      const run = d().run, act = (k) => () => { acts[k](); P.draw(); };
      return { items: [{ icon: run.running ? M.pause : M.play, label: run.running ? 'Pause' : 'Start', run: act('fogo') }, { icon: M.next, label: run.phase === 'focus' ? 'Skip to the break' : 'Skip the break', run: act('foskip') }, { icon: M.plus, label: '5 more minutes', run: act('fomore') }, { icon: M.undo, label: 'Start over', run: act('foreset') }, null, { icon: M.set, label: 'Settings', run: () => P.setUp('pomodoro') }] };
    },
    view: () => `<div class="pg fo">${dial()}${side()}</div>`,
    tick, hear,
    /** Starts the timer (or goes on) and shows it all over the tab. from: the page that's open. box: where it was pressed. */
    begin(from, box) { if (!d().run?.running) { pomoToggle(d()); save(); } open(from, box); },
    leave() { full = false; back = null; },
    quiet: () => { full = false; back = null; sound(''); },
    /** The timer reached its end while the planner is open. */
    over(was) { P.draw(); hear(); if (was === 'focus' && aim() && on(ymd()) >= aim() && on(ymd()) - (log(ymd()).at(-1)?.[1] || 0) < aim()) ripple(root?.querySelector('.fo-tiles .pg-tile')); },
    after(main) { root = main; },
    bind(main) {
      root = main;
      dragOver(main, '.fo-dial.set svg', (x, y, done) => {
        const w = d(), top = face(w), a = (Math.atan2(x - 0.5, 0.5 - y) / (2 * Math.PI) + 1) % 1, step = w.run.phase === 'focus' ? 5 : 1, was = w[KEY[w.run.phase]];
        let m = Math.round((a * top) / step) * step;
        if (was > top * 0.7 && m < top * 0.25) m = top; else if (was < top * 0.3 && m > top * 0.75) m = step; // it stops at the top, both ways
        setLen(Math.max(step, m)); tick();
        if (done) { env.save(); P.draw(); }
      });
      main.addEventListener('input', (e) => { if (!('vol' in e.target.dataset)) return; const x = d(); x.vol = e.target.value / 100; e.target.style.setProperty('--p', x.vol); hear(); });
      main.addEventListener('change', (e) => { if ('vol' in e.target.dataset) env.save(); });
      main.addEventListener('keydown', (e) => {
        const n = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
        if (n && e.target.closest('.fo-dial.set')) { e.preventDefault(); const x = d(), s = x.run.phase === 'focus' ? 5 : 1; setLen(Math.max(s, x[KEY[x.run.phase]] + n * s)); env.save(); P.draw(); }
      });
      addEventListener('keydown', (e) => {
        if (!root?.querySelector('.fo') || root.closest('[hidden]') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.pl-scrim, dialog[open], .td-pop') || e.target.closest?.('input, textarea, [contenteditable]')) return;
        if (e.key === 'Escape' && full) { e.preventDefault(); setFull(false); return; }
        if (e.target.closest?.('button')) return;
        if (e.key === ' ') { e.preventDefault(); acts.fogo(); P.draw(); }
        if (e.key === 'f') setFull(!full);
      });
    },
    on: acts,
  };
}
