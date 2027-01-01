// Notes: your newest notes from the Notes app (js/notes.js).
import { nextFrame } from '../../js/motion.js';
import { openNotes, listNotes, titleOf, snippetOf, when, NOTES_LOGO } from '../../js/notes.js';

// Notes widgets redraw when notes change (here or in another tab).
const notesWidgets = new Set();

export default {
  name: 'Notes',
  description: 'Your starred and latest notes from the Notes app. Click one to open it.',
  icon: `<img src="${NOTES_LOGO}" alt="">`,
  hideName: true, // it has its own heading with the Notes logo
  theme: {}, // its own look ("Default"): warm paper
  size: '2x2', // new ones start small
  sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ show: 'all' }),
  mount(body, w, api) {
    const d = w.data;
    const star = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/></svg>';
    body.innerHTML = `
        <div class="nw">
          <div class="nw-head">
            <button type="button" class="nw-title">Notes</button>
            <span class="nw-count"></span>
            <button type="button" class="nw-new" aria-label="New note" title="New note"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 5v14M5 12h14"/></svg></button>
          </div>
          <ul class="nw-list"></ul>
          <div class="nw-empty" hidden></div>
        </div>`;
    const list = body.querySelector('.nw-list');
    const empty = body.querySelector('.nw-empty');
    body.querySelector('.nw-title').addEventListener('click', () => openNotes());
    body.querySelector('.nw-new').addEventListener('click', () => openNotes(null, { create: true }));
    let first = true;
    async function draw() {
      if (!body.isConnected && !first) { notesWidgets.delete(draw); return; }
      const all = api.sample || await listNotes();
      const notes = d.show === 'starred' ? all.filter((n) => n.star) : all;
      body.querySelector('.nw-count').textContent = all.length ? String(all.length) : '';
      empty.hidden = notes.length > 0;
      empty.textContent = d.show === 'starred' && all.length ? 'No starred notes yet. Star one in Notes.' : 'No notes yet. Press + to write one.';
      list.replaceChildren(...notes.slice(0, 12).map((n, i) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'nw-note' + (n.star ? ' starred' : '');
        b.innerHTML = `<span class="nw-row"><b></b>${n.star ? `<i class="nw-star" aria-label="Starred">${star}</i>` : ''}<time></time></span><span class="nw-snip"></span>`;
        b.querySelector('b').textContent = titleOf(n);
        b.querySelector('time').textContent = when(n.at);
        b.querySelector('.nw-snip').textContent = snippetOf(n) || '';
        b.title = `Open “${titleOf(n)}”`;
        b.addEventListener('click', () => openNotes(n.id));
        if (first) b.style.animationDelay = `${i * 45}ms`;
        li.append(b);
        return li;
      }));
      list.classList.toggle('fan', first);
      first = false;
      requestAnimationFrame(trim);
    }
    // Only whole notes: hide any that would be cut off at the bottom.
    function trim() {
      const max = list.clientHeight + 1;
      for (const li of list.children) { li.hidden = false; }
      for (const li of list.children) { if (li.offsetTop + li.offsetHeight > max) li.hidden = true; }
    }
    new ResizeObserver(nextFrame(trim)).observe(list);
    body.querySelector('.nw').classList.toggle('no-snip', d.snippets === false);
    body.querySelector('.nw').classList.toggle('no-time', d.times === false);
    notesWidgets.add(draw);
    draw();
  },
  chips: (w) => [
    { label: 'Preview', title: 'A line of each note under its title', get: () => w.data.snippets !== false, set: (v) => { w.data.snippets = v; } },
    { label: 'Time', title: 'When each note was last changed', get: () => w.data.times !== false, set: (v) => { w.data.times = v; } },
  ],
  settings: (w) => [
    { label: 'Show', choice: [['all', 'Recent'], ['starred', 'Starred']], hint: 'Starred notes are always first', get: () => w.data.show || 'all', set: (v) => { w.data.show = v; } },
    { note: 'Click a note to open it in Notes. Star notes there with ☆ (or ⌘D).' },
    { actions: [{ label: 'New note', run: () => { openNotes(null, { create: true }); } }, { label: 'Open Notes', run: () => { openNotes(); } }] },
  ],
};
