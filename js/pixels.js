// Pictures made of little squares, for the widgets drawn that way (Water and Sleep). One canvas lies behind the whole
// widget, so every square in it sits on the same grid. The widget puts <canvas class="px" data-keep="px"> first in its
// HTML and says what to draw. Focus candle has its own painter, with its own light.
import { calm, clamp } from './widget-kit.js';

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** A colour along a row of colours, f from 0 to 1. */
export function ramp(stops, f) {
  const at = clamp(f, 0, 0.9999) * (stops.length - 1), i = Math.floor(at), a = rgb(stops[i]), b = rgb(stops[i + 1]);
  return `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * (at - i))).join(' ')})`;
}

/**
 * root: the widget's .dw. rows(): how many squares from top to bottom. scene(pen): draws one picture and returns
 * true while something still has to settle, so the next picture follows right away.
 * The pen: cols and rows, t (goes up by 1 five times a second), still (no movement wanted), put(x, y, color, alpha)
 * with x and y from the top left, and spot(selector or element): where that is, in squares.
 * Gives back a function that draws again now.
 */
export function pixels(root, rows, scene) {
  let t = 0, seen = false, soon = 0;
  const canvas = () => root.querySelector('.px');
  const show = () => {
    const cv = canvas(), w = cv?.clientWidth, h = cv?.clientHeight;
    if (!w || !h) return;
    const k = devicePixelRatio || 1, W = Math.round(w * k), H = Math.round(h * k);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const n = Math.max(4, Math.round(rows(w, h))), cols = Math.max(4, Math.round(W / (H / n))), sx = W / cols, sy = H / n, size = Math.min(sx, sy) * 0.8;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, W, H);
    const more = scene({
      cols, rows: n, t, still: calm(),
      put(x, y, color, a = 1) {
        if (a < 0.01 || x < 0 || y < 0 || x >= cols || y >= n) return;
        g.globalAlpha = Math.min(1, a); g.fillStyle = color; g.beginPath();
        g.roundRect(x * sx + (sx - size) / 2, y * sy + (sy - size) / 2, size, size, size * 0.24); g.fill();
      },
      spot(what) { // by layout, not by what's on screen: a widget being picked up is scaled
        let e = typeof what === 'string' ? root.querySelector(what) : what, x = 0, y = 0;
        const wide = e.offsetWidth, tall = e.offsetHeight;
        for (; e && e !== root; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
        return { x: (x / w) * cols, y: (y / h) * n, w: (wide / w) * cols, h: (tall / h) * n };
      },
    });
    if (more && !soon) soon = requestAnimationFrame(() => { soon = 0; show(); });
  };
  const ro = new ResizeObserver(show);
  ro.observe(root);
  const timer = setInterval(() => { // five pictures a second, none while nobody can see it
    if (!root.isConnected) { if (seen) { clearInterval(timer); ro.disconnect(); } return; }
    seen = true;
    if (document.hidden || calm() || !root.checkVisibility({ visibilityProperty: true })) return;
    t++;
    show();
  }, 200);
  return show;
}
