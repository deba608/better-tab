// The clock while modes switch. The old one fades away, and then the new one appears in its own place, size
// and colour: never both at once. A clock that stays where it is and as it is doesn't blink; if only its
// colour changes, the old colour fades off it.
import { reducedMotion } from './motion.js';

const LOOK = ['display', 'alignItems', 'gap', 'color', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'fontVariantNumeric', 'whiteSpace',
  'padding', 'textShadow', 'backgroundImage', 'backgroundClip', 'filter', 'maskImage'];
const SHAPE = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing'];
const parts = (time) => [time.querySelector('.date'), time.querySelector('.clock')];
const of = (s, keys) => keys.map((k) => s[k]).join();

/** The middle of the letters: the box around them has uneven padding. */
function middleOf(el) {
  const r = document.createRange();
  r.selectNodeContents(el);
  const b = r.getBoundingClientRect();
  return [b.left + b.width / 2, b.top + b.height / 2];
}

let ending = null;
/** Puts a copy of the clock over it, as it looks now, so the real one can change unseen. */
export function holdClock(time) {
  ending?.();
  const cs = getComputedStyle(time), box = document.createElement('div');
  box.className = 'clock-was';
  box.setAttribute('aria-hidden', 'true');
  box.style.zIndex = cs.zIndex;
  box.style.opacity = cs.opacity;
  const was = parts(time).map((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    const s = getComputedStyle(el), copy = document.createElement('div');
    for (const k of LOOK) copy.style[k] = s[k];
    copy.append(...[...el.childNodes].map((n) => n.cloneNode(true)));
    for (const n of copy.querySelectorAll('[id]')) n.removeAttribute('id');
    if (getComputedStyle(el, '::before').content !== 'none') { // the small clock's dot
      const dot = document.createElement('span');
      dot.className = 'wx-sep'; dot.style.marginRight = 0;
      copy.prepend(dot);
    }
    Object.assign(copy.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    box.append(copy);
    return { copy, middle: middleOf(el), look: of(s, LOOK), shape: of(s, SHAPE), text: el.textContent };
  });
  time.after(box);
  time.classList.add('clock-changing');
  return { time, box, was };
}

/** From the held copy to the clock as it is now. */
export function changeClock({ time, box, was }) {
  const moves = [];
  const end = () => {
    if (ending !== end) return;
    ending = null;
    moves.forEach((m) => m.cancel());
    box.remove();
  };
  ending = end;
  const go = (node, frames, more) => moves.push(node.animate(frames, { fill: 'both', easing: 'ease-out', ...more }));
  if (!reducedMotion()) {
    const now = parts(time).map((el, i) => {
      const a = was[i], s = getComputedStyle(el);
      if (!a || !el.getBoundingClientRect().width) return { el, a };
      const [x, y] = middleOf(el);
      return { el, a, stays: Math.hypot(x - a.middle[0], y - a.middle[1]) < 1 && a.text === el.textContent && a.shape === of(s, SHAPE), same: a.look === of(s, LOOK) };
    });
    const stays = now.every((n) => n.stays); // the date and the clock go together
    for (const { el, a, same } of now) {
      if (stays) { if (same) a.copy.remove(); else go(a.copy, { opacity: [1, 0] }, { duration: 260 }); continue; }
      if (a) go(a.copy, { opacity: [1, 0], translate: ['0 0', '0 -10px'] }, { duration: 110 });
      go(el, { opacity: [0, 1], translate: ['0 14px', '0 0'] }, { duration: 280, delay: 110 });
    }
  }
  time.classList.remove('clock-changing');
  Promise.all(moves.map((m) => m.finished)).catch(() => {}).then(end);
}
