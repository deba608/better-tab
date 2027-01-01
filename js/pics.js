// Pictures people add to the planner: made small enough to keep, each saved by itself under `pic:<id>`.
import * as store from './store.js';
import { uid } from './widget-kit.js';

const cache = new Map();
const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
/** Saves a picture, at most `edge` pixels: { id, ar: width / height, clear: see-through corners, like a sticker }. Moving ones stay as they are. */
export async function savePic(blob, edge = 1600) {
  const src = URL.createObjectURL(blob);
  try {
    const img = await load(src), W = img.naturalWidth || 600, H = img.naturalHeight || 600, k = Math.min(1, edge / Math.max(W, H));
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    g.drawImage(img, 0, 0, c.width, c.height);
    const clear = blob.type !== 'image/jpeg' && [1, c.width - 2].every((x) => g.getImageData(Math.max(0, x), Math.min(1, c.height - 1), 1, 1).data[3] < 20);
    let url = c.toDataURL('image/webp', 0.86);
    if (blob.type === 'image/gif' && blob.size < 2.5e6) url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
    const id = `${Date.now().toString(36)}-${uid()}`;
    await store.set({ [`pic:${id}`]: url });
    cache.set(id, Promise.resolve(url));
    return { id, ar: W / H, clear };
  } finally { URL.revokeObjectURL(src); }
}
/** Puts a saved picture in an <img>. false when it isn't there. */
export async function showPic(img, id) {
  if (!cache.has(id)) cache.set(id, store.get(`pic:${id}`).then((r) => r[`pic:${id}`] || ''));
  const src = await cache.get(id);
  if (!/^data:image\//.test(src)) { cache.delete(id); return false; }
  img.src = src;
  return true;
}
/** Removes pictures nothing uses any more. Only yesterday's and older, so undo and another tab still have theirs. */
export async function tidyPics(used) {
  const all = Object.keys(await store.getAll()).filter((k) => k.startsWith('pic:'));
  const old = all.filter((k) => !used.has(k.slice(4)) && Date.now() - parseInt(k.slice(4).split('-')[0], 36) > 864e5);
  if (old.length) await store.remove(old);
}
/** What's pasted or dropped: { files: its pictures, url: a picture on a web page, text }. */
export function picsIn(data) {
  const files = [...data.files].filter((f) => /^image\//.test(f.type));
  const html = data.getData('text/html'), text = data.getData('text/plain').trim(), uri = data.getData('text/uri-list').split('\n')[0].trim();
  const src = html && new DOMParser().parseFromString(html, 'text/html').querySelector('img[src]')?.getAttribute('src');
  return { files, text, url: [src, uri, text].find((u) => /^(https?:\/\/\S+|data:image\/\S+)$/.test(u || '') && (u === src || /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(u))) };
}
