// What the page needs to know about a wallpaper, worked out ahead of time and away from the page's own work:
// its five colours, and a small copy of the picture and its cut-out. Reading these from the full picture
// while modes switch froze the page for a moment.
import { pictureColors } from './palette.js';

const known = new Map(); // key -> Promise<{ w, h, bg, fg, colors } | null>
const SMALL = 480; // px across
const blobOf = (src) => (src instanceof Blob ? src : fetch(src).then((r) => r.blob()));
const small = (pic) => createImageBitmap(pic, { resizeWidth: Math.min(SMALL, pic.width), resizeQuality: 'medium' });

/** bg and fg: a path or a Blob; fg can be missing. Null when the picture can't be read. */
export function wallFacts(key, bg, fg) {
  if (!known.has(key)) known.set(key, read(key, bg, fg).catch(() => null));
  return known.get(key);
}
async function read(key, bg, fg) {
  const full = await createImageBitmap(await blobOf(bg));
  const facts = { w: full.width, h: full.height, colors: await colorsOf(key, bg), bg: await small(full), fg: null };
  full.close();
  if (fg) { const f = await createImageBitmap(await blobOf(fg)); facts.fg = await small(f); f.close(); }
  return facts;
}
/** The colours read before, or null. */
export function keptColors(key) {
  try { const kept = JSON.parse(localStorage.getItem('wallColors:' + key)); return kept?.length === 5 ? kept : null; } catch { return null; }
}
// Read from an <img>, like the page always has: other ways give slightly different colours, and a clock colour
// that was picked must stay the same. That's slow, so it's done once for each wallpaper and kept.
async function colorsOf(key, bg) {
  const id = 'wallColors:' + key, kept = keptColors(key);
  if (kept) return kept;
  const own = bg instanceof Blob, im = new Image();
  im.src = own ? URL.createObjectURL(bg) : bg;
  try {
    await im.decode();
    const colors = pictureColors(im);
    try { localStorage.setItem(id, JSON.stringify(colors)); } catch { /* full: read again next time */ }
    return colors;
  } finally { if (own) URL.revokeObjectURL(im.src); }
}
