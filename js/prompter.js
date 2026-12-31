// Reading a script to a camera. Opened from the Scripts app and from a post. Look: .ct-prompt in content.css.
import { I, ico } from './widget-kit.js';

/** The script in big letters, moving by itself, for reading to a camera. */
export function prompter(text) {
  const el = document.createElement('div'); let speed = 3, run = true, y = 0, last = 0;
  el.className = 'ct-prompt'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Read aloud');
  el.innerHTML = `<div class="ct-words"><p></p></div><div class="ct-keys"><button type="button" data-r="-1" aria-label="Slower" title="Slower">${ico('<path d="M6 12h12"/>')}</button><button type="button" class="wide" data-r="0">Pause</button><button type="button" data-r="1" aria-label="Faster" title="Faster">${I.plus}</button><button type="button" class="wide" data-r="x">Close</button></div>`;
  el.querySelector('p').textContent = text;
  const words = el.firstChild, main = el.querySelector('[data-r="0"]'), back = document.activeElement;
  const step = (t) => { if (!el.isConnected) return; if (run && last) { y += (t - last) / 1000 * (12 + speed * 14); if (Math.abs(words.scrollTop - y) > 40) y = words.scrollTop; words.scrollTop = y; } last = t; requestAnimationFrame(step); };
  const hold = () => { run = !run; y = words.scrollTop; main.textContent = run ? 'Pause' : 'Go on'; }, pace2 = (n) => { speed = Math.min(12, Math.max(0, speed + n)); };
  const shut = () => { el.remove(); back?.focus?.({ preventScroll: true }); };
  el.addEventListener('click', (e) => { const r = e.target.closest('button')?.dataset.r; if (r === 'x') shut(); else if (r === '0') hold(); else if (r) pace2(+r); });
  el.addEventListener('keydown', (e) => { e.stopPropagation(); const k = { Escape: shut, ' ': hold, ArrowUp: () => pace2(1), ArrowDown: () => pace2(-1) }[e.key]; if (k) { e.preventDefault(); k(); } });
  words.addEventListener('wheel', () => { setTimeout(() => { y = words.scrollTop; }, 0); }, { passive: true });
  document.body.append(el); el.focus(); requestAnimationFrame(step);
}
