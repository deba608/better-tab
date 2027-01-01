// The planner's own settings: how it looks, its pages and their order, what's on Today, reminders and backups.
import { esc, clamp, calm, ico, I, ymd } from './widget-kit.js';
import { WIDGET_TYPES } from './widgets.js';
import { plan } from './plan-store.js';
import { openMenu } from './todo-pop.js';
import { REMIND, TINTS, cleanPlanner } from './planner-core.js';

const GRIP = ico('<path d="M9 6.500v.01M15 6.500v.01M9 12v.01M15 12v.01M9 17.500v.01M15 17.500v.01"/>'.replace(/(\.\d)00/g, '$1'));
const SETS = ['water', 'sleep', 'supps', 'reading', 'pomodoro', 'candle', 'countdown', 'goals', 'dayring', 'spending'], TWICE = ['goals', 'water', 'pomodoro', 'sleep', 'supps', 'reading', 'dayring', 'countdown'];

/** env: the planner's. own: pages() → all pages that move, calendar() → its state, go(page), keys(), guide(), backup(), restore(file). */
export function createSettings(P, env, own) {
  let moving = null;
  const st = () => P.st();
  const seg = (a, now, opts) => `<div class="pl-seg" role="radiogroup">${opts.map(([v, n]) => `<button type="button" role="radio" data-a="${a}" data-v="${v}" aria-checked="${String(now) === String(v)}">${n}</button>`).join('')}</div>`;
  const row = (n, c, hint = '') => `<div class="pl-set"><span>${n}${hint ? `<small>${hint}</small>` : ''}</span>${c}</div>`;
  const flip = (a, v, on, name) => `<button type="button" class="pl-flip" role="switch" data-a="${a}" data-v="${v}" aria-checked="${on}" aria-label="${name}"><i></i></button>`;
  const say = (a, text, label) => `<button type="button" class="pl-btn" data-a="${a}" aria-label="${label}: ${esc(text)}">${esc(text)}</button>`;

  /** Several small switches side by side. */
  const picks = (a, off, list) => `<div class="se-picks">${list.map(([v, n]) => `<button type="button" role="switch" data-a="${a}" data-v="${v}" aria-checked="${!off.includes(v)}">${I.check}${n}</button>`).join('')}</div>`;
  const starts = () => [['today', 'Today'], ...own.pages().filter(([k]) => !st().hide.includes(k)).map(([k, n]) => [k, n]), ['last', 'Where I left off']];

  function view() {
    const s = st(), twice = TWICE.map((t) => [t, env.copies(t)]).filter(([, c]) => c.length > 1), mins = plan.get().remind;
    const line = (f, name, v, ph) => row(name, `<form data-f="${f}" data-blank><input name="t" maxlength="40" autocomplete="off" placeholder="${esc(ph)}" value="${esc(v)}" aria-label="${name}" data-commit></form>`);
    const look = `<section class="pg-card"><div class="pg-scroll">${row('Quick start', '<button type="button" class="pl-btn" data-a="sguide">Start</button>', 'A short look at what lives where')}<div class="pg-h"><b>You</b></div>
      ${line('name', 'Your name', s.name, 'Your name')}${line('say', 'Greeting', s.say, 'Good morning, evening…')}
      <div class="pg-h"><b>Look</b></div>${row('Light or dark', seg('theme', s.theme, [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto']]))}
      ${row('New theme every day', flip('sturn', '', s.turn, 'New theme every day'))}${row('Moving pictures', flip('spics', '', s.pics, 'Moving pictures'), 'Behind the greeting on Today')}${row('Days at the bottom of Today', flip('sbar', '', s.bar, 'Days at the bottom of Today'))}${row('Apps on the left', flip('sapps', '', s.apps, 'Apps on the left'))}
      <div class="pg-h"><b>Time</b></div>${row('Clock', seg('sclock', !!env.settings().clock24, [[false, '12-hour'], [true, '24-hour']]))}${row('Week starts', seg('first', s.first ?? 'auto', [['auto', 'Auto'], [1, 'Mon'], [0, 'Sun'], [6, 'Sat']]))}
      ${row('Remind me', say('sremind', REMIND.find(([m]) => m === mins)[1], 'Remind me'), 'Events you add here')}
      ${row('Calendar', say('connect', own.calendar() === 'off' ? 'Connect' : own.calendar() === 'bad' ? 'Can’t reach it' : 'Connected', 'Calendar'))}</div></section>`;
    const pages = `<section class="pg-card"><div class="pg-scroll"><div class="pg-h"><b>Pages</b></div><div class="pl-order">${own.pages().map(([k, n, icon]) => `<div class="pl-pg${s.hide.includes(k) ? ' off' : ''}" draggable="true" data-pg="${k}" data-k="${k}"><button type="button" class="pl-grip" data-a="sgrip" aria-label="Move ${n}, with the up and down arrows" title="Drag to move">${GRIP}</button>${icon}<b>${n}</b>${flip('hide', k, !s.hide.includes(k), n)}</div>`).join('')}</div>
      ${row('Open the planner on', say('sstart', (starts().find(([k]) => k === s.start) || ['', 'Today'])[1], 'Open the planner on'))}</div></section>`;
    const more = `<section class="pg-card"><div class="pg-scroll"><div class="pg-h"><b>Show on Today</b><button type="button" class="pl-btn" data-a="wedit">Edit widgets</button></div>${picks('sshow', s.off, [['posts', 'Posts to publish'], ['bills', 'Bills and pay'], ['counts', 'Countdowns'], ['late', 'Late tasks']])}
      <div class="pg-h"><b>Show at the top right</b></div>${picks('stool', s.tools, [['next', 'What’s next'], ['timer', 'Focus'], ['day', 'Today so far'], ['pics', 'Moving pictures'], ['theme', 'Light or dark'], ['tint', 'Themes']])}
      <div class="pg-h"><b>Widget settings</b></div><div class="se-picks">${SETS.map((t) => `<button type="button" data-a="setup" data-v="${t}">${WIDGET_TYPES[t].name}</button>`).join('')}</div>
      ${twice.length ? `<div class="pg-h"><b>Use the one from</b></div>${twice.map(([t, c]) => row(WIDGET_TYPES[t].name, `<button type="button" class="pl-btn" data-a="use" data-v="${t}">${esc(c.find((x) => x.w === env.widget(t))?.label || '')}</button>`)).join('')}` : ''}
      <div class="pg-h"><b>Keep it safe</b></div>${row('Backup', '<span class="pl-two"><button type="button" class="pl-btn" data-a="sback">Save a copy</button><button type="button" class="pl-btn" data-a="srest">Bring back</button></span>')}
      ${row('Keyboard shortcuts', '<button type="button" class="pl-btn" data-a="skeys">Show</button>')}${row('These settings', '<button type="button" class="pl-btn" data-a="sfresh">Start over</button>')}</div></section>`;
    return `<div class="pg se"><section class="pg-board se-top"><header class="pg-top"><h1>Settings</h1><div class="se-hues" role="radiogroup" aria-label="Theme"><span>${TINTS.find(([k]) => k === s.tint)[1]}</span>${TINTS.map(([k, n]) => `<button type="button" role="radio" data-a="stint" data-v="${k}" aria-checked="${s.tint === k}" aria-label="${n}" title="${n}" style="--dot:var(--hue-${k})"></button>`).join('')}</div></header></section>${look}${pages}${more}</div>`;
  }
  /** Puts page k in place of page `at`. */
  function place(k, at) {
    const l = own.pages().map(([x]) => x), to = l.indexOf(at);
    if (k === at || to < 0) return;
    l.splice(l.indexOf(k), 1); l.splice(to, 0, k);
    P.set({ order: l });
  }
  return {
    view,
    on: {
      spics: () => { P.set({ pics: !st().pics }); }, sbar: () => { P.set({ bar: !st().bar }); }, sapps: () => { P.set({ apps: !st().apps }); },
      stint: (b) => { P.set({ tint: b.dataset.v }); }, sturn: () => { P.set({ turn: !st().turn, turned: ymd() }); }, sclock: (b) => { env.clock24(b.dataset.v === 'true'); }, say: (t) => { P.set({ say: t }); },
      stool: (b) => { const l = st().tools, v = b.dataset.v; P.set({ tools: l.includes(v) ? l.filter((x) => x !== v) : [...l, v] }); },
      sstart: (b) => { openMenu(b, 'Open the planner on', starts().map(([value, label]) => ({ value, label })), st().start, (v) => { P.set({ start: v }); P.draw(); }); return false; },
      sfresh: () => { // your name, cards and everything you wrote stay
        const s = st(), was = {}, first = cleanPlanner({ v: 3 });
        for (const k of ['theme', 'tint', 'first', 'say', 'turn', 'start', 'tools', 'bar', 'pics', 'apps', 'order', 'off', 'hide']) { was[k] = s[k]; }
        P.set(Object.fromEntries(Object.keys(was).map((k) => [k, first[k]])));
        P.toast('Settings are as they started', () => { P.set(was); P.draw(); });
      },
      sshow: (b) => { const l = st().off, v = b.dataset.v; P.set({ off: l.includes(v) ? l.filter((x) => x !== v) : [...l, v] }); },
      sgrip: () => false, sguide: () => { own.guide(); return false; }, skeys: () => { own.keys(); return false; }, sback: () => { env.backup(); return false; },
      srest: () => { const f = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/json' }); f.onchange = () => { if (f.files[0]) env.restore(f.files[0]); }; f.click(); return false; },
      sremind: (b) => {
        openMenu(b, 'Remind me', REMIND.map(([m, label]) => ({ value: String(m), label })), String(plan.get().remind), async (v) => {
          const m = v === 'null' ? null : +v;
          if (m !== null) {
            let ok = false;
            try { ok = await chrome.permissions.request({ permissions: ['notifications'] }); } catch { /* not possible here */ }
            if (!ok) return P.toast('Your browser didn’t allow notifications');
          }
          plan.change((d) => { d.remind = m; });
        });
        return false;
      },
    },
    /** Dragging pages into another order, or moving one with the arrow keys. */
    bind(main) {
      main.addEventListener('dragstart', (e) => { const el = e.target.closest?.('[data-pg]'); if (!el) return; moving = el.dataset.pg; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); setTimeout(() => el.classList.add('ct-gone'), 0); });
      main.addEventListener('dragover', (e) => {
        const el = moving && e.target.closest?.('[data-pg]');
        if (moving && e.target.closest?.('.pl-order')) e.preventDefault();
        if (!el || el.dataset.pg === moving) return;
        // They make room as it passes; it's saved when it's let go.
        const list = el.parentNode, me = list.querySelector(`[data-pg="${moving}"]`), r = el.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
        if ((after ? el.nextSibling : el) === me || (after ? me.previousSibling : me.nextSibling) === el) return;
        const was = new Map([...list.children].map((x) => [x, x.offsetTop]));
        list.insertBefore(me, after ? el.nextSibling : el);
        if (!calm()) for (const [x, y] of was) if (x !== me && x.offsetTop !== y) x.animate([{ translate: `0 ${y - x.offsetTop}px` }, { translate: '0 0' }], { duration: 220, easing: 'cubic-bezier(.32, .72, 0, 1)' });
      });
      main.addEventListener('dragend', () => { if (!moving) return; moving = null; const l = [...main.querySelectorAll('[data-pg]')]; for (const x of l) x.classList.remove('ct-gone'); if (l.length) { P.set({ order: l.map((x) => x.dataset.pg) }); P.draw(); } });
      main.addEventListener('drop', (e) => { if (moving) e.preventDefault(); });
      main.addEventListener('keydown', (e) => {
        const by = { ArrowUp: -1, ArrowDown: 1 }[e.key], k = by && e.target.closest?.('.pl-grip')?.closest('[data-pg]').dataset.pg;
        if (!k) return;
        e.preventDefault();
        const l = own.pages().map(([x]) => x); place(k, l[clamp(l.indexOf(k) + by, 0, l.length - 1)]); P.draw();
        main.querySelector(`[data-pg="${k}"] .pl-grip`).focus();
      });
    },
    busy: () => !!moving,
  };
}
