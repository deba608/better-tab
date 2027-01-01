// Dragging a script up or down in the Scripts app's list (js/scripts.js). The others move out of its way as it goes.
// The list is headings (.sc-h, data-g: the group) with that group's scripts (.sc-item, data-id) below each.
import { calm } from './widget-kit.js';
import { measure, play } from './motion.js';

const HOLD = 180, FAR = 5; // ms held still, or px moved with a mouse, before it's picked up

/** can(): may the list be reordered now. start(): just before one is picked up. drop(groups, moved): { group: [ids] } as they lie now. Returns { on(): is one held }. */
export function dragList(box, { can, start, drop }) {
  let el = null, held = false, timer = 0, grab = 0, y = 0, x0 = 0, y0 = 0, raf = 0, last = 0, from = null, pid = 0;
  const top = () => el.offsetTop - box.offsetTop - box.scrollTop; // where it lies in the list, wherever it's held
  const rest = () => [...box.children].filter((c) => c !== el);

  function pick() {
    clearTimeout(timer);
    const id = el.dataset.id;
    start(); // may draw the list again
    el = [...box.querySelectorAll('.sc-item')].find((c) => c.dataset.id === id);
    if (!el) return clear();
    held = true; from = el.nextSibling;
    grab = y0 - box.getBoundingClientRect().top - top();
    box.classList.add('dragging'); el.classList.add('held');
    document.documentElement.style.cursor = 'grabbing';
    try { box.setPointerCapture(pid); } catch { /* already let go */ }
    raf = requestAnimationFrame(tick);
  }
  /** Follows the pointer, scrolls near the ends and trades places with what it's passed the middle of. */
  function tick(now) {
    const ms = Math.min(60, now - (last || now)); last = now;
    const r = box.getBoundingClientRect(), at = y - r.top, h = el.offsetHeight, edge = 38;
    const pull = at < edge ? at - edge : at > r.height - edge ? at - r.height + edge : 0;
    if (pull) box.scrollTop += Math.max(-1, Math.min(1, pull / 34)) * ms * 0.9;
    const want = Math.max(0, Math.min(r.height - h, at - grab)), mid = want + h / 2 + box.scrollTop + box.offsetTop;
    const others = rest(), next = others.find((c, i) => i > 0 && c.offsetTop + c.offsetHeight / 2 > mid) || null; // i > 0: never above the first heading
    if (next !== el.nextElementSibling) {
      const seen = measure(others), scroll = box.scrollTop;
      box.insertBefore(el, next);
      box.scrollTop = scroll;
      play(seen, others, { duration: 320, enter: false });
    }
    el.style.translate = `0 ${want - top()}px`;
    raf = requestAnimationFrame(tick);
  }
  function clear() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    box.classList.remove('dragging'); document.documentElement.style.cursor = '';
    el = null; held = false; from = null; last = 0;
  }
  function end(keep) {
    if (!held) return clear();
    const it = el, a = it.getBoundingClientRect().top;
    if (!keep) { const seen = measure(rest()), l = rest(); box.insertBefore(it, from); play(seen, l, { duration: 320, enter: false }); }
    it.style.translate = '';
    const by = a - it.getBoundingClientRect().top;
    if (!calm() && Math.abs(by) > 1) it.animate([{ translate: `0 ${by}px` }, { translate: '0 0' }], { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    it.classList.remove('held');
    const groups = {}; let g = '';
    for (const c of box.children) { if (c.dataset.g) groups[g = c.dataset.g] = []; else if (c.dataset.id) groups[g].push(c.dataset.id); }
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); }; // letting go isn't a click
    addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 0);
    const moved = it.dataset.id;
    clear();
    drop(keep ? groups : null, moved);
  }

  box.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.sc-item');
    if (!b || e.button || !e.isPrimary || held || !can()) return;
    el = b; pid = e.pointerId; x0 = e.clientX; y = y0 = e.clientY;
    clearTimeout(timer); timer = setTimeout(pick, HOLD);
  });
  addEventListener('pointermove', (e) => {
    if (!el || e.pointerId !== pid) return;
    y = e.clientY;
    if (held || Math.hypot(e.clientX - x0, y - y0) < FAR) return;
    if (e.pointerType === 'mouse') pick(); else clear(); // a finger that moves at once is scrolling
  });
  addEventListener('pointerup', (e) => { if (el && e.pointerId === pid) end(true); });
  addEventListener('pointercancel', (e) => { if (el && e.pointerId === pid) end(false); });
  addEventListener('blur', () => { if (el) end(false); });
  box.addEventListener('touchmove', (e) => { if (held) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', (e) => { if (held) { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') end(false); } }, true);
  return { on: () => held };
}
