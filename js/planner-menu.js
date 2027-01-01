// The planner's right-click menu. Each page says what's under the pointer (its menuAt); this shows it.
import { ico, I } from './widget-kit.js';
import { closePop } from './todo-pop.js';
import { colorsIn } from './planner-core.js';

/** Icons for its lines. */
export const M = {
  edit: ico('<path d="M5 19l.9-3.7L16.2 5a1.8 1.8 0 0 1 2.6 0l.2.2a1.8 1.8 0 0 1 0 2.600L8.7 18.100z"/><path d="M14.5 6.800l2.7 2.7"/>'),
  bin: ico('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'), check: I.check, minus: I.minus, plus: I.plus, x: I.x, play: I.play, pause: I.pause, undo: I.undo,
  next: ico('<path d="M5 12h13M13 7l5 5-5 5"/>'), up: ico('<path d="M12 19V6M7 11l5-5 5 5"/>'), down: ico('<path d="M12 5v13M7 13l5 5 5-5"/>'),
  copy: ico('<rect x="8.5" y="8.5" width="11" height="11" rx="3"/><path d="M15.5 5.500a2 2 0 0 0-2-1.500H7a3 3 0 0 0-3 3v6.500a2 2 0 0 0 1.5 2"/>'),
  hide: ico('<path d="M4 4l16 16M10 6.300A9.6 9.6 0 0 1 12 6c5.5 0 8.5 6 8.5 6a14 14 0 0 1-2.6 3.300M6.3 7.800A13.6 13.6 0 0 0 3.5 12s3 6 8.5 6a8.6 8.6 0 0 0 3.7-.8"/>'),
  set: ico('<path d="M4 8h9M17.5 8H20M4 16h2.500M11 16h9"/><circle cx="15.2" cy="8" r="2.2"/><circle cx="8.8" cy="16" r="2.2"/>'),
  moon: ico('<path d="M19.5 14.200A8 8 0 0 1 9.8 4.500a8 8 0 1 0 9.7 9.700z"/>'), sun: ico('<circle cx="12" cy="12" r="3.8"/><path d="M12 3.500v2M12 18.500v2M3.5 12h2M18.5 12h2M6 6l1.4 1.400M16.6 16.600L18 18M6 18l1.4-1.400M16.6 7.400L18 6"/>'),
  hue: ico('<circle cx="12" cy="12" r="8"/><path d="M12 4v16M12 8.500l6-1.500M12 13h8M12 17l4.5 1.5"/>'), find: ico('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>'), day: ico('<rect x="4" y="5.5" width="16" height="14.5" rx="4"/><path d="M4 10.500h16M8.5 3.500v4M15.5 3.500v4"/>'),
  wide: ico('<path d="M4 12h16M7.5 8.500L4 12l3.5 3.500M16.5 8.500L20 12l-3.5 3.5"/>'), filter: ico('<path d="M4.5 7h15M7.5 12h9M10.5 17h3"/>'),
};

let box = null, from = null;
export function closeMenuAt(back = false) {
  if (!box) return;
  const el = box; box = null;
  el.classList.remove('in'); setTimeout(() => el.remove(), 140);
  if (back && from?.isConnected) from.focus({ preventScroll: true });
}
/**
 * colors: { now, pick(colour) } for a row of dots on top. items: [{ icon, label, run, on (ticked), swatch (a colour or gradient instead of the icon) } | null for a line]
 */
export function openMenuAt(e, { colors = null, items }) {
  e.preventDefault(); closeMenuAt(); closePop();
  from = document.activeElement;
  const el = document.createElement('div'), row = (role) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', role); return b; };
  el.className = 'pl-menu'; el.setAttribute('role', 'menu');
  if (colors) {
    const dots = document.createElement('div'); dots.className = 'pl-menu-dots';
    for (const [c, name] of colorsIn(document.body.dataset.tint)) {
      const b = row('menuitemradio'); b.setAttribute('aria-checked', String(c === colors.now)); b.setAttribute('aria-label', name); b.title = name; b.setAttribute('style', `--c:${c}`);
      b.addEventListener('click', () => { closeMenuAt(true); colors.pick(c); }); dots.append(b);
    }
    el.append(dots);
  }
  let last = null;
  for (const it of items) {
    if (it === null) { if (last) el.append(document.createElement('hr')); last = null; continue; }
    if (!it) continue;
    const b = row(it.on === undefined ? 'menuitem' : 'menuitemradio');
    if (it.on !== undefined) b.setAttribute('aria-checked', String(it.on));
    if (it.swatch) { const i = document.createElement('i'); i.style.background = it.swatch; b.append(i); } else b.innerHTML = it.icon;
    b.append(Object.assign(document.createElement('span'), { textContent: it.label }));
    if (it.on) b.insertAdjacentHTML('beforeend', I.check);
    b.addEventListener('click', () => { closeMenuAt(true); it.run(); });
    el.append(b); last = b;
  }
  if (el.lastChild?.nodeName === 'HR') el.lastChild.remove();
  document.body.append(el); box = el;
  const w = el.offsetWidth, h = el.offsetHeight, r = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : (({ left, bottom }) => ({ x: left, y: bottom }))(e.target.getBoundingClientRect());
  const x = r.x + w + 8 > innerWidth ? r.x - w : r.x, y = r.y + h + 8 > innerHeight ? Math.max(8, r.y - h) : r.y;
  Object.assign(el.style, { left: `${Math.max(8, x)}px`, top: `${y}px`, transformOrigin: `${x < r.x ? 'right' : 'left'} ${y < r.y ? 'bottom' : 'top'}` });
  el.addEventListener('contextmenu', (ev) => ev.preventDefault());
  el.addEventListener('keydown', (ev) => {
    ev.stopPropagation();
    if (ev.key === 'Escape' || ev.key === 'Tab') { ev.preventDefault(); return closeMenuAt(true); }
    const all = [...el.querySelectorAll('button')], step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[ev.key];
    if (step) { ev.preventDefault(); all[(all.indexOf(document.activeElement) + step + all.length) % all.length].focus(); }
  });
  (el.querySelector('.pl-menu > button') || el.querySelector('button')).focus({ preventScroll: true, focusVisible: false });
  requestAnimationFrame(() => el.classList.add('in'));
}
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { if (box && !box.contains(e.target)) closeMenuAt(); }, true);
  addEventListener('blur', () => closeMenuAt()); addEventListener('resize', () => closeMenuAt());
  addEventListener('wheel', (e) => { if (box && !box.contains(e.target)) closeMenuAt(); }, { passive: true, capture: true });
}
