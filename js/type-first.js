// Settings → Search → Type in → Search bar: a new tab starts with the cursor in BetterTab's search bar.
//
// Chrome puts the cursor in the address bar when it opens a new tab, and a page can't take it back
// with focus(). It leaves the cursor to the page only when the page was opened as an ordinary one, so
// the new tab opens itself once more, as newtab.html?type, and app.js then focuses the search bar.
//
// Runs in <head>, before anything is drawn, so the switch isn't seen. It can't wait for chrome.storage,
// so app.js keeps a copy of the setting in localStorage (syncTypeFirst).
(() => {
  if (location.search === '?type') {
    // app.js looks for this. Until it's ready, letters typed are kept here and handed to the search bar.
    const kept = document.documentElement.dataset;
    kept.typeFirst = '';
    addEventListener('keydown', function keep(e) {
      if (!('typeFirst' in kept)) { removeEventListener('keydown', keep, true); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Backspace') kept.typeFirst = kept.typeFirst.slice(0, -1);
      else if (e.key.length === 1) kept.typeFirst += e.key;
      else return;
      e.preventDefault();
    }, true);
    history.replaceState(null, '', location.pathname); // links to #notes and #todo stay on this page
    return;
  }
  const opened = performance.getEntriesByType('navigation')[0]?.type === 'navigate'; // not a reload or Back
  let on = false;
  try { on = localStorage.getItem('typeFirst') === '1'; } catch { /* storage blocked: off */ }
  if (on && opened && !location.hash && !location.search) location.replace(`${location.pathname}?type`);
})();
