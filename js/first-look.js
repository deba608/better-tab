// The first thing a new tab draws: the wallpaper, as it was when BetterTab was last open (keepLook in app.js).
// Runs as soon as the page has a body, before the rest has loaded. The page itself appears from behind it
// (showPage in app.js).
(() => {
  const cover = document.getElementById('cover');
  let look = null;
  try { look = JSON.parse(localStorage.getItem('firstLook')); } catch { /* storage blocked: it stays plain */ }
  if (look?.planner) { // the planner has its own look and way in
    cover.remove();
    for (const l of document.querySelectorAll('link[data-late]')) { l.media = 'all'; delete l.dataset.late; }
    return;
  }
  if (!look?.pic) return;
  cover.classList.toggle('night', !!look.night);
  cover.style.setProperty('--b', +look.blur || 0);
  for (const src of [look.pic, look.src]) { // a small copy at once, the real one over it when it's read
    if (!src) continue;
    const im = new Image();
    im.alt = '';
    im.src = src;
    cover.append(im);
    if (src === look.src) im.decode().catch(() => {});
  }
  if (look.fg) { const fg = new Image(); fg.src = look.fg; fg.decode().catch(() => {}); window.firstCutout = fg; } // read by the time the page needs it
})();
