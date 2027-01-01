// Top right in planner mode, on every page: what's next, the focus timer, how far today is, dark or light, themes and search.
import { esc, clock, minsOf, hhmm, nowMins, morph, plural, I, ico, calm } from './widget-kit.js';
import { pomoToggle, pomoFinish, pomoLeft, pomoEnsure } from '../widgets/pomodoro/widget.js';
import { FIND } from './planner-find.js';
import { TINTS } from './planner-core.js';

const SUN = ico('<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>'), MOON = ico('<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>');
const SCENE = ico('<rect x="3.5" y="5" width="17" height="14" rx="3.5"/><circle cx="8.700" cy="9.800" r="1.500"/><path d="M4 16.500l4.500-3.800 3 2.500 4-4.200 4.700 4.700"/>'), NO_SCENE = ico('<path d="M8.500 5H17a3.500 3.500 0 0 1 3.500 3.500v7M17.500 19H7a3.500 3.500 0 0 1-3.500-3.500v-8M4 16.500l4.500-3.800 3 2.500 1.500-1.500M4 4l16 16"/>');
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8a.9.9 0 0 0 1.4.8l9.6-6.4a.9.9 0 0 0 0-1.5L9.4 4.8A.9.9 0 0 0 8 5.6z"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.4"/><rect x="13.5" y="5" width="4" height="14" rx="1.4"/></svg>';
const away = (m) => (m < 1 ? 'now' : m < 60 ? `in ${Math.ceil(m)} min` : m < 180 ? `in ${Math.floor(m / 60)} h${Math.ceil(m % 60) && m % 60 >= 1 ? ` ${Math.floor(m % 60)} min` : ''}` : '');

/**
 * env: today() and tomorrow() → what's on then, late() → tasks that should be done by now, habits() → [{ id, name, done }], call(item) → its call or null,
 * timer() → the Pomodoro's data, save(), act(name, button): the planner's own buttons, dark(), theme(): is it dark, and the other one, tint(), setTint(name): the theme, begin(box): starts the timer and opens it from there, find(): opens search, hidden() → what's hidden here, toast(text)
 */
export function createTools(el, env) {
  let open = false;
  el.innerHTML = '<div class="pl-tools"></div>';
  const row = el.firstChild;

  function nextUp() {
    const now = nowMins(), timed = (l) => l.filter((it) => it.time && !it.done);
    const it = timed(env.today()).find((x) => x.live || minsOf(x.time) >= now);
    if (it) return { it, when: it.live ? `${Math.max(1, Math.ceil((it.to ? minsOf(it.to) : minsOf(it.time) + 60) - now))} min left` : away(minsOf(it.time) - now) || `at ${clock(it.time)}`, soon: it.live || minsOf(it.time) - now <= 10 };
    const t = timed(env.tomorrow())[0];
    return t ? { it: t, when: `tomorrow, ${clock(t.time)}`, soon: false } : null;
  }
  const tasks = () => [...env.late(), ...env.today().filter((it) => it.kind === 'task')];
  const themeName = () => TINTS.find(([k]) => k === env.tint())[1];
  function view() {
    const n = nextUp(), run = pomoEnsure(env.timer()), left = pomoLeft(env.timer()), going = run.running, idle = !going && run.phase === 'focus' && left === env.timer().focus * 60;
    const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, what = run.phase === 'focus' ? 'focus' : 'break';
    const t = tasks(), h = env.habits(), all = t.length + h.length, done = [...t, ...h].filter((x) => x.done).length;
    const call = n?.soon && env.call(n.it), said = n && `<i style="--c:${env.color(n.it)}"></i><b>${esc(n.it.title)}</b><span>${esc(n.when)}</span>`;
    const tick = (a, x, name) => `<div class="pl-row${x.done ? ' done' : ''}" data-k="${a}${x.id}"><button type="button" class="pl-tick" role="checkbox" aria-checked="${!!x.done}" aria-label="Done: ${esc(name)}" data-a="${a}" data-id="${x.id}" data-day="${env.day()}">${I.check}</button><span class="pl-row-t"><b>${esc(name)}</b></span></div>`;
    const part = (name, list) => (list.length ? `<small>${name}</small>${list.join('')}` : '');
    const off = env.hidden(), x = env.timer(), total = x[run.phase] * 60 + (run.extra || 0);
    return `${!n || off.includes('next') ? '' : call ? `<a class="pl-tool pl-next soon" href="${esc(call.url)}" target="_blank" rel="noopener noreferrer" title="Join">${said}<em>Join</em></a>` : `<button type="button" class="pl-tool pl-next${n.soon ? ' soon' : ''}" data-a="open" data-item="${esc(n.it.key)}" data-day="${n.it.on}">${said}</button>`}
      ${off.includes('timer') && !going ? '' : going || !idle ? `<span class="pl-tool pl-timer${going ? ' on' : ''}${run.phase === 'focus' ? '' : ' rest'}" style="--f:${(left / Math.max(left, total)).toFixed(4)}"><button type="button" data-t="timer" title="${going ? 'Pause' : 'Go on'}" aria-label="${going ? 'Pause' : 'Go on'}"><svg class="pl-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/><circle cx="12" cy="12" r="10.5" pathLength="100"/></svg>${going ? PAUSE : PLAY}</button><button type="button" data-t="big" title="Show the timer" aria-label="Show the timer, ${time} left"><b class="num">${time}</b></button></span>`
        : `<button type="button" class="pl-tool round" data-t="timer" title="Start ${what}" aria-label="Start ${what}">${PLAY}</button>`}
      ${off.includes('day') ? '' : `<button type="button" class="pl-tool${all ? '' : ' round'}" data-t="day" aria-expanded="${open}" title="Today so far" aria-label="Today so far: ${done} of ${all} done"><svg class="pl-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5" pathLength="100" stroke-dasharray="${all ? (done / all) * 100 : 0} 100"/></svg>${all ? `<b class="num">${done}/${all}</b>` : ''}</button>`}
      ${off.includes('pics') ? '' : `<button type="button" class="pl-tool round" data-t="pics"${env.pics.has() ? '' : ' disabled'} aria-pressed="${env.pics.on()}" title="${!env.pics.has() ? 'No moving picture here' : env.pics.on() ? 'Turn the moving picture off' : 'Turn the moving picture on'}" aria-label="Moving picture">${env.pics.on() ? SCENE : NO_SCENE}</button>`}
      ${off.includes('theme') ? '' : `<button type="button" class="pl-tool pl-theme" data-t="theme" role="switch" aria-checked="${env.dark()}" aria-label="Dark" title="${env.dark() ? 'Light' : 'Dark'}"><span>${MOON}<b>Dark</b></span><span>${SUN}<b>Light</b></span></button>`}
      ${off.includes('tint') ? '' : `<button type="button" class="pl-tool round pl-hue" data-t="tint" aria-label="Next theme. Now ${themeName()}"><i class="pl-now"></i></button>`}
      <button type="button" class="pl-tool round" data-t="find" title="Search" aria-label="Search">${FIND}</button>
      ${open ? `<div class="pl-panel" role="dialog" aria-label="Today so far"><h3>${!all ? 'Nothing to tick off' : done === all ? 'All done' : `${plural(all - done, 'thing')} left`}</h3><div>${part('To do', t.map((x) => tick('tick', x, x.title)))}${part('Habits', h.map((x) => tick('htick', x, x.name)))}</div></div>` : ''}`;
  }
  function draw() {
    const t = document.createElement('template');
    t.innerHTML = `<div class="pl-tools">${view()}</div>`;
    morph(row, t.content.firstChild);
  }
  /** Pauses the timer, or starts it and shows it all over the tab, growing out of its button. */
  function focus() {
    if (pomoEnsure(env.timer()).running) { pomoToggle(env.timer()); env.save(); env.timerChanged(); draw(); return; }
    const at = row.querySelector('[data-t="timer"]') || row.querySelector('[data-t="find"]');
    shut(); env.begin(at.getBoundingClientRect());
  }
  const shut = () => { if (open) { open = false; draw(); } };
  row.addEventListener('click', (e) => {
    const b = e.target.closest('[data-t], [data-a]');
    if (!b) return;
    if (b.dataset.a) { env.act(b.dataset.a, b); draw(); return; }
    if (b.dataset.t === 'timer') { focus(); return; }
    if (b.dataset.t === 'big') { env.begin(b.closest('.pl-tool').getBoundingClientRect()); return; }
    if (b.dataset.t === 'pics') { env.pics.turn(); return; }
    if (b.dataset.t === 'theme') { env.theme(); return; }
    if (b.dataset.t === 'tint') { shut(); env.setTint(TINTS[(TINTS.findIndex(([k]) => k === env.tint()) + 1) % TINTS.length][0]); return; } // each press is the next theme
    if (b.dataset.t === 'day') open = !open;
    if (b.dataset.t === 'find') { shut(); env.find(); return; }
    draw();
    if (open && b.dataset.t === 'day' && !calm()) row.querySelector('.pl-panel').animate([{ opacity: 0, transform: 'translateY(-8px) scale(.97)' }, {}], { duration: 260, easing: 'cubic-bezier(.32, .72, 0, 1)' });
  });
  document.addEventListener('pointerdown', (e) => { if (open && !row.contains(e.target)) shut(); }, true);
  addEventListener('keydown', (e) => { if (open && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);

  return {
    draw, focus, shut,
    /** Every second while the planner is open. */
    tick() {
      const d = env.timer(), run = pomoEnsure(d);
      if (!run.running) return;
      if (pomoLeft(d) <= 0) { const was = run.phase; pomoFinish(d); env.save(); env.timerChanged(); env.timerOver(was); env.toast(was === 'focus' ? 'Focus done. Time for a break.' : 'Break over'); }
      draw();
    },
  };
}
