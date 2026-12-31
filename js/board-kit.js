// What the vision board and the journal's page both use: how pictures, notes, words and stickers on them look, and their buttons.
import { esc, ico } from './widget-kit.js';
import { SHAPES } from './board-core.js';

export const G = {
  photo: ico('<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="9" cy="10" r="1.5"/><path d="M5 17l4.5-4 3 2.5 3-3L20 16"/>'),
  note: ico('<path d="M5 6.500A1.5 1.5 0 0 1 6.5 5h11A1.5 1.5 0 0 1 19 6.500V14l-5 5H6.500A1.5 1.5 0 0 1 5 17.500z"/><path d="M19 14h-3.500a1.5 1.5 0 0 0-1.5 1.500V19"/>'),
  text: ico('<path d="M5.5 7V5h13v2M12 5v14M9.5 19h5"/>'),
  sticker: ico('<path d="M12 4a8 8 0 1 0 8 8c-4.5 0-8-3.5-8-8z"/><path d="M12 4c3.5.5 7.5 4.5 8 8"/>'),
  link: ico('<path d="M5 18C6 10 11 7 18.5 7.500M14.5 4l4 3.5-3.5 4"/>'),
  copy: ico('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.500a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1"/>'),
  front: ico('<path d="M12 19V6M6.5 11L12 5.5 17.5 11"/>'), frame: ico('<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 7h8v7H8z"/>'),
  font: ico('<path d="M4 17l4.5-11h1L14 17M5.8 13h6.4"/><path d="M20 11.500V17M20 14.300a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0z"/>'),
  fit: ico('<rect x="4" y="5" width="16" height="14" rx="3"/><rect x="9" y="9.5" width="6" height="5" rx="1"/>'), full: ico('<path d="M14 4.500h5.500V10M19 5l-5.500 5.500M10 19.500H4.500V14M5 19l5.500-5.500"/>'), small: ico('<path d="M19.5 10H14V4.500M14.500 9.500L20 4M4.500 14H10v5.500M9.500 14.500L4 20"/>'),
  more: ico('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="2.6"/>'), minus: ico('<path d="M6 12h12"/>'),
  turn: ico('<path d="M18.5 9A7.3 7.3 0 1 0 19.3 13M18.8 4.500V9h-4.5"/>'), dash: ico('<path d="M4 12h3.500M10.2 12h3.500M16.5 12H20"/>'), solid: ico('<path d="M4 12h16"/>'),
  end: ico('<path d="M4 12h15M14 7l5 5-5 5"/>'), none: ico('<path d="M4 12h16"/>'), both: ico('<path d="M5 12h14M9.5 7.500L5 12l4.5 4.500M14.5 7.500L19 12l-4.5 4.5"/>'),
};
export const COLOR = { white: '#ffffff', dark: '#23252b', yellow: '#ffd95e', mint: '#a9e5c4', sky: '#a5d4ff', lilac: '#cdbcff', peach: '#ffc2a1', lime: '#d0f96c', lavender: '#8f90d6', coral: '#ffab94' };
export const SHAPE = {
  tape: '<svg viewBox="0 0 120 34"><path d="M3 3l3 4-3 4 3 4-3 4 3 4-3 4 3 4h108l3-4-3-4 3-4-3-4 3-4-3-4 3-4z" fill="currentColor" opacity=".78"/></svg>',
  ring: '<svg viewBox="0 0 120 70"><path d="M70 7C36 1 6 14 6 36s34 30 62 27 47-15 46-31S84 6 44 11" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
  line: '<svg viewBox="0 0 120 26"><path d="M4 13c26-7 78-10 112-5-34 0-70 4-88 11" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 60 60"><path d="M30 5l7.3 15.7 17.2 2-12.7 11.8 3.3 17L30 43 14.9 51.500l3.3-17L5.5 22.700l17.2-2z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>',
  spark: '<svg viewBox="0 0 70 60"><path d="M28 5c2 16 7 22 23 25-16 3-21 9-23 25-2-16-7-22-23-25 16-3 21-9 23-25zM57 4c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9z" fill="currentColor"/></svg>',
  check: '<svg viewBox="0 0 60 60"><path d="M9 32c6 5 10 10 13 18C28 32 38 18 53 9" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
export const EMOJI = ['❤️', '⭐', '✨', '🔥', '☀️', '🌙', '🌈', '🌊', '🏔️', '🏝️', '🌿', '🌸', '🍀', '✈️', '🚗', '🏡', '🗺️', '📷', '🎧', '🎨', '📚', '💻', '🎯', '🏆', '💪', '🧘', '🏃', '🚴', '☕', '🍜', '💰', '💡', '🎉', '👑', '🐶', '🦋'];

/** The insides of a thing, by its kind. Words go in .vb-t, a picture's src comes later (js/pics.js). */
export const INNER = {
  photo: (x) => `<img alt="${esc(x.text)}" draggable="false" style="aspect-ratio:${x.ar}"><p class="vb-t" data-hint="Caption"></p>`,
  note: () => '<p class="vb-t" data-hint="Write something"></p>', text: () => '<p class="vb-t" data-hint="Text"></p>',
  sticker: (x) => (SHAPES.includes(x.s) ? SHAPE[x.s] : `<span class="vb-emoji">${esc(x.s)}</span>`),
};
/** Puts a thing in its place: x and y are its middle. */
export function put(n, x) {
  n.style.transform = `translate(${x.x}px, ${x.y}px) translate(-50%, -50%) rotate(${x.r}deg)`;
  n.style.zIndex = x.z;
  if (x.kind === 'text') { n.style.width = ''; n.style.fontSize = `${x.size}px`; } else n.style.width = `${x.w}px`;
  if (x.kind === 'note') n.style.minHeight = `${x.h}px`;
  if (x.kind === 'sticker') n.style.fontSize = `${x.w * 0.8}px`;
}

export const kindClass = (x) => `vb-i vb-${x.kind}${x.frame ? ` f-${x.frame}` : ''}${x.font === 'hand' ? ' hand' : ''}${x.kind === 'sticker' && SHAPES.includes(x.s) ? ' shape' : ''}`;
export const btn = (a, icon, name, more = '') => `<button type="button" data-b="${a}" title="${name}" aria-label="${name}" ${more}>${icon}</button>`;
export const dots = (list, now) => `<span class="vb-dots">${list.map((c) => `<button type="button" data-b="color" data-v="${c}" style="--c:${COLOR[c]}" aria-label="${c[0].toUpperCase() + c.slice(1)}" title="${c[0].toUpperCase() + c.slice(1)}" aria-pressed="${c === now}"></button>`).join('')}</span>`;
/** The sheet of stickers. */
export const stickers = (more = '') => `<div class="vb-shapes">${SHAPES.map((s) => `<button type="button" data-s="${s}" aria-label="${s}">${SHAPE[s]}</button>`).join('')}</div><div class="vb-emojis">${EMOJI.map((s) => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div><form><input name="t" maxlength="16" autocomplete="off" placeholder="Any other emoji" aria-label="Any other emoji"></form>${more}`;
