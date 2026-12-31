// Still glass: while modes switch, widgets show a blurred copy of the wallpaper instead of blurring what's
// behind them. Live glass is blurred again on every frame for every widget, so a full page of them
// stuttered. With this, a page full of widgets moves about as easily as a few.
import { reducedMotion } from './motion.js';

const K = 4; // the copy is a quarter of the window's size: it's blurred anyway
const made = new Map(); // key -> Promise of the picture; one or two for each mode

/** The blurred wallpaper as this window shows it, or null. `look`: { night, blur } as set on the page. */
export function frostOf(name, facts, look) {
  if (!facts) return Promise.resolve(null);
  const key = [name, innerWidth, innerHeight, look.night, look.blur].join('|');
  const pic = made.get(key) || draw(facts, look).catch(() => null);
  made.delete(key); made.set(key, pic); // the latest used go last
  if (made.size > 6) {
    const [oldest, old] = made.entries().next().value;
    made.delete(oldest);
    setTimeout(() => old.then((src) => src && URL.revokeObjectURL(src)), 5000); // may still be on its way out
  }
  return pic;
}
async function draw({ w, h, bg, fg }, { night, blur }) {
  const W = Math.ceil(innerWidth / K), H = Math.ceil(innerHeight / K);
  const flat = new OffscreenCanvas(W, H), g = flat.getContext('2d');
  const k = Math.max(W / w, H / h), dw = w * k, dh = h * k; // same crop as the page: cover, 50% 42%
  for (const pic of [bg, fg]) if (pic) g.drawImage(pic, (W - dw) * 0.5, (H - dh) * 0.42, dw, dh);
  const sky = g.createLinearGradient(0, 0, 0, H * 0.22); // .sky-shade
  sky.addColorStop(0, 'rgba(0,0,0,.18)'); sky.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (night) { g.fillStyle = 'rgba(2,8,10,.55)'; g.fillRect(0, 0, W, H); } // .night-shade
  const out = new OffscreenCanvas(W, H), o = out.getContext('2d');
  const r = Math.hypot(26, blur) / K; // .widget's own blur, on top of the wallpaper's
  o.filter = `blur(${r}px) saturate(150%)`;
  o.drawImage(flat, -r * 2, -r * 2, W + r * 4, H + r * 4); // past the edges first, so they don't fade out
  o.drawImage(flat, 0, 0);
  const src = URL.createObjectURL(await out.convertToBlob());
  const im = new Image(); im.src = src; await im.decode();
  return src;
}

/** Swap live glass for the still copy on every widget in the layer. */
export function freeze(layer, src) {
  if (!src || layer.classList.contains('hidden-widgets')) return;
  const all = [...layer.querySelectorAll('.widget:not(.iced)')].map((el) => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { el, glass: cs.backdropFilter !== 'none', color: cs.backgroundColor, image: cs.backgroundImage, x: r.left + el.clientLeft, y: r.top + el.clientTop };
  });
  for (const { el, glass, color, image, x, y } of all) {
    if (!glass) continue;
    const pic = document.createElement('i'), tint = document.createElement('i');
    pic.className = 'w-ice';
    pic.setAttribute('aria-hidden', 'true');
    Object.assign(pic.style, { backgroundImage: `url("${src}")`, backgroundSize: `${innerWidth}px ${innerHeight}px`, backgroundPosition: `${-x}px ${-y}px` });
    Object.assign(tint.style, { backgroundColor: color, backgroundImage: image }); // the widget's own colours again, over the picture
    pic.append(tint);
    el.append(pic);
    el.classList.add('iced');
  }
}
/** Back to live glass. The still copy fades over it, so the change isn't seen. */
export function thaw(layer) {
  for (const el of layer.querySelectorAll('.widget.iced')) {
    el.classList.remove('iced');
    const pic = el.querySelector(':scope > .w-ice');
    if (!pic) continue;
    if (reducedMotion()) { pic.remove(); continue; }
    pic.animate({ opacity: [1, 0] }, { duration: 220, fill: 'forwards' }).finished.catch(() => {}).then(() => pic.remove());
  }
}
