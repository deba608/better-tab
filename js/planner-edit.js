// Changing Today's widgets on the page itself: add from the list, remove, another size, and drag to move.
import { esc, calm, I, ico } from './widget-kit.js';
import { areaOf } from './planner-core.js';
import { openBox, closeItem } from './planner-item.js';

const TILES = ico('<path d="M5 19l.900-3.700L16.200 5a1.800 1.800 0 0 1 2.600 0l.2.200a1.800 1.800 0 0 1 0 2.600L8.700 18.100z"/><path d="M14.500 6.800l2.700 2.700"/>');
const SIZE = ico('<path d="M13.500 5H19v5.500M10.500 19H5v-5.500M19 5l-5.500 5.500M5 19l5.500-5.500"/>');
const EASE = 'cubic-bezier(.32, .72, 0, 1)';
const NAMES = { '1x1': 'Small', '2x1': 'Wide', '1x2': 'Tall', '2x2': 'Big', '4x1': 'One row', '4x2': 'Two rows' };

/** P: the planner's shared pieces. env: cards() in order, all() types there are, sizes(t), sizeOf(t), info(t) → its name and so on, main() → the page. */
export function createEdit(P, env) {
  let going = false;
  const slots = () => [...env.main().querySelectorAll('.pc')];

  /** Do something to them, then let every widget glide from where it was. */
  function glide(fn) {
    const was = new Map(slots().map((el) => [el.dataset.type, el.getBoundingClientRect()]));
    fn();
    if (calm()) return;
    for (const el of slots()) {
      const a = was.get(el.dataset.type), b = el.getBoundingClientRect();
      if (a && (Math.abs(a.left - b.left) > 1 || Math.abs(a.top - b.top) > 1) && !el.classList.contains('lifted')) el.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px` }, { translate: '0 0' }], { duration: 420, easing: EASE });
    }
  }
  /** The day gets wider or narrower, and the widgets move along. */
  function widen(fn) {
    const day = env.main().querySelector('.hq .pl-day'), a = day.offsetWidth;
    glide(fn);
    const b = day.offsetWidth;
    if (!calm()) day.animate([{ minWidth: `${a}px`, maxWidth: `${a}px`, zIndex: 2 }, { minWidth: `${b}px`, maxWidth: `${b}px`, zIndex: 2 }], { duration: 420, easing: EASE });
  }
  const put = (v) => glide(() => { P.set(v); P.draw(); });
  const resize = (t, z) => put({ size: { ...P.st().size, [t]: z } });
  function remove(t) {
    const el = env.main().querySelector(`.pc[data-type="${t}"]`), cards = env.cards(), gone = () => put({ cards: P.st().cards.filter((x) => x !== t) });
    if (calm() || !el) gone(); else el.animate([{}, { opacity: 0, scale: 0.86 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.then(gone);
    P.toast(`${env.info(t).name} taken off`, () => put({ cards }));
  }

  /** The list of everything there is. Pressing one puts it on Today or takes it off; it stays open for the next. */
  function choose() {
    openBox('Add widgets', (form) => {
      const draw = () => {
        const on = env.cards(), l = env.all(), one = (t) => { const w = env.info(t), is = on.includes(t); return `<button type="button" data-v="${t}" aria-pressed="${is}" title="${is ? 'Take it off' : 'Add it'}"><i>${w.icon}</i><span><b>${esc(w.name)}</b><small>${esc(w.says)}</small></span><em>${is ? I.check : I.plus}</em></button>`; };
        form.innerHTML = `<div class="gal-top"><h3>Add widgets</h3><button type="submit" class="pl-ic" aria-label="Close" title="Close">${I.x}</button></div><div class="gal-l">${l.map(one).join('')}</div>`;
      };
      draw();
      form.addEventListener('click', (e) => {
        const t = e.target.closest('[data-v]')?.dataset.v; if (!t) return;
        const at = form.querySelector('.gal-l').scrollTop, was = P.st().cards;
        put({ cards: was.includes(t) ? was.filter((x) => x !== t) : [...was, t] });
        draw(); form.querySelector('.gal-l').scrollTop = at; form.querySelector(`[data-v="${t}"]`).focus({ preventScroll: true });
        if (!was.includes(t)) env.main().querySelector(`.pc[data-type="${t}"]`)?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
      });
      form.addEventListener('submit', (e) => { e.preventDefault(); closeItem(); });
      form.querySelector('[data-v]').focus({ preventScroll: true, focusVisible: false });
    }, { cls: 'gal' });
  }

  /* Dragging one to another place. While they're being changed it starts at once; any other time it takes a few
     pixels of moving first, so a click is still a click. What has a drag of its own (sliders, tasks, words) keeps it. */
  const OWN = 'input, textarea, select, a[href], [contenteditable], [draggable="true"], [data-nodrag], [role="slider"], canvas';
  function press(e) {
    const el = e.target.closest('.pc');
    if (!el || e.button || e.defaultPrevented) return;
    if (going) { if (e.target.closest('.pc-over') && !e.target.closest('button')) { e.preventDefault(); startDrag(e, el); } return; }
    if (e.pointerType === 'touch' || e.target.closest(OWN)) return;
    const stop = () => { removeEventListener('pointermove', far, true); removeEventListener('pointerup', stop, true); removeEventListener('pointercancel', stop, true); };
    const far = (ev) => {
      if (!(ev.buttons & 1) || !el.isConnected) { stop(); return; }
      if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 7) return;
      stop(); getSelection()?.removeAllRanges();
      startDrag(e, el, ev);
      const no = (c) => { c.stopPropagation(); c.preventDefault(); }; // letting go isn't a click on what's under it
      addEventListener('click', no, true);
      addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', no, true), 0), { once: true });
    };
    addEventListener('pointermove', far, true); addEventListener('pointerup', stop, true); addEventListener('pointercancel', stop, true);
  }
  function startDrag(e, el, now) {
    const box = el.getBoundingClientRect(), dx = e.clientX - box.left, dy = e.clientY - box.top, board = el.closest('.hq');
    const order = env.cards(), me = el.dataset.type; let last = e, was = '', at = null;
    el.setPointerCapture(e.pointerId);
    el.classList.add('lifted');
    const place = (x, y) => { el.style.translate = 'none'; const b = el.getBoundingClientRect(); el.style.translate = `${x - dx - b.left}px ${y - dy - b.top}px`; };
    /** It goes to the row and column under its corner, wherever that is. What lay there makes room. */
    const move = (ev) => {
      last = ev; place(ev.clientX, ev.clientY);
      const grid = el.parentElement, g = grid.getBoundingClientRect(), gap = parseFloat(getComputedStyle(grid).columnGap) || 0, wide = (g.width + gap) / env.across(), high = parseFloat(getComputedStyle(grid).gridAutoRows) + gap;
      const to = [Math.max(1, Math.round((ev.clientY - dy - g.top) / high) + 1), Math.max(1, Math.round((ev.clientX - dx - g.left) / wide) + 1)];
      if (String(to) === was) return;
      was = String(to);
      glide(() => { at = env.lay(order, { t: me, at: to }); for (const s of slots()) s.style.gridArea = areaOf(at[order.indexOf(s.dataset.type)]); const more = grid.querySelector('.pc-more'); if (more) more.style.gridArea = areaOf(at.at(-1)); });
      place(ev.clientX, ev.clientY);
    };
    // Held near the top or bottom edge, the rest comes along.
    const roll = setInterval(() => { const r = board.getBoundingClientRect(), n = last.clientY < r.top + 40 ? -9 : last.clientY > r.bottom - 40 ? 9 : 0; if (n) { board.scrollTop += n; move(last); } }, 16);
    const end = () => {
      clearInterval(roll);
      el.removeEventListener('pointermove', move);
      el.classList.remove('lifted');
      const a = el.getBoundingClientRect(); el.style.translate = '';
      const b = el.getBoundingClientRect();
      if (!calm()) el.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px`, scale: 1.04 }, { translate: '0 0', scale: 1 }], { duration: 320, easing: EASE });
      if (at) { env.keepSpots(order, at); P.set({ cards: order.map((t, i) => [t, at[i]]).sort(([, x], [, y]) => x.r - y.r || x.c - y.c).map(([t]) => t) }); }
      P.draw();
    };
    if (now) move(now);
    el.addEventListener('pointermove', move);
    el.addEventListener('lostpointercapture', end, { once: true });
  }
  setTimeout(() => {
    env.main().addEventListener('pointerdown', press);
    // A click on nothing in particular ends the changing.
    const FULL = '.pc, .pc-more, button, a, input, textarea, .pl-row, .pl-scrim, .pl-pop, .pl-menu, .td-pop, .pl-toast, dialog';
    let empty = false;
    addEventListener('pointerdown', (e) => { empty = going && !e.button && !e.target.closest?.(FULL) && !document.querySelector('.pl-scrim, .pl-menu, .td-pop'); }, true);
    addEventListener('click', (e) => { if (empty && going && !e.target.closest?.(FULL)) { going = false; P.draw(); } empty = false; });
    addEventListener('keydown', (e) => { if (going && e.key === 'Escape' && !document.querySelector('.pl-scrim, .pl-menu')) { going = false; P.draw(); } });
  }, 0);

  return {
    going: () => going, stop: () => { going = false; }, resize, remove, widen, NAMES,
    button: () => `<button type="button" class="pl-tool pl-edit-b${going ? ' done' : ' round'}" data-a="${going ? 'wstop' : 'wstart'}" title="${going ? 'Done' : 'Edit widgets'}" aria-label="${going ? 'Done' : 'Edit widgets'}">${going ? 'Done' : TILES}</button>`,
    /** The same Done, for when the page is scrolled and the one at the top is out of sight. */
    done: () => (going ? '<button type="button" class="hq-done" data-k="done" data-a="wstop">Done</button>' : ''),
    /** What lies on a widget while they're being changed. */
    over(t) {
      if (!going) return '';
      const name = esc(env.info(t).name), l = env.sizes(t), next = l[(l.indexOf(env.sizeOf(t)) + 1) % l.length];
      return `<div class="pc-over"><button type="button" data-a="wdel" data-v="${t}" aria-label="Remove ${name}" title="Remove">${I.x}</button>${l.length > 1 ? `<button type="button" data-a="wsize" data-v="${t}" data-z="${next}" aria-label="${NAMES[next]}: ${name}" title="${NAMES[next]}">${SIZE}</button>` : ''}</div>`;
    },
    /** The place for one more, always the last. */
    more: (area) => `<button type="button" class="pc-more" data-a="wmore" data-k="more" style="grid-area:${area}"><i>${I.plus}</i><b>Add widget</b></button>`,
    on: {
      wstart: () => { going = true; P.draw(); return false; },
      wstop: () => { going = false; },
      wmore: () => { choose(); return false; },
      wdel: (b) => { remove(b.dataset.v); return false; },
      wsize: (b) => { resize(b.dataset.v, b.dataset.z); return false; },
    },
  };
}
