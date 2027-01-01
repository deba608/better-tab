// The planner's search: your planner, notes, apps and the web in one box, things to do before you type, and what you type can be added.
import { esc, ico, I } from './widget-kit.js';
import { openBox, closeItem } from './planner-item.js';
import { ENGINES } from './search.js';
import { listNotes, titleOf, snippetOf } from './notes.js';

export const FIND = ico('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>');
const G = {
  note: ico('<path d="M6 4h12a1.5 1.5 0 0 1 1.5 1.5v9L14.5 20H6a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 6 4zM14.5 20v-5.5h5M8 8.5h8M8 12h5"/>'),
  web: ico('<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.4 2.2 3.4 5 3.4 8s-1 5.8-3.4 8c-2.4-2.2-3.4-5-3.4-8s1-5.8 3.4-8z"/>'),
  task: ico('<circle cx="12" cy="12" r="8"/><path d="M8.6 12.2l2.4 2.4 4.5-5"/>'),
};
const SCOPES = [['', 'Everything'], ['plan', 'Planner'], ['apps', 'Apps'], ['web', 'Web']];
// What each kind of thing is headed by, the page whose icon it has, and its colour.
const KINDS = {
  Page: ['Go to', '', 'lilac'], Event: ['Events', 'calendar', 'sky'], Countdown: ['Countdowns', 'goals', 'sky'], Task: ['Tasks', 'task', 'mint'], Done: ['Done', 'task', 'grey'], Habit: ['Habits', 'habits', 'lime'], Goal: ['Goals', 'goals', 'peach'],
  Journal: ['Journal', 'journal', 'rose'], Content: ['Content', 'content', 'coral'], Script: ['Scripts', 'content', 'lilac'], Money: ['Money', 'money', 'mint'], Bill: ['Bills', 'money', 'yellow'], Saving: ['Savings', 'money', 'yellow'], Board: ['Vision board', 'board', 'peach'],
};
let scope = '';

/**
 * env: search(text) → [{ kind, title, sub, go }], pages() → [[id, name, icon]], quick() → [{ label, icon, c, go }] shown before typing,
 * apps() → [{ name, url, icon, go }], openNote(id), engine() → the id of the one Search uses, read(text) → { label, sub, go } for adding what's typed, or null
 */
export function openFind(env) {
  scope = '';
  openBox('Search', (form) => {
    let list = [], at = 0, notes = [];
    const pages = env.pages(), icon = (k) => G[k] || pages.find(([id]) => id === k)?.[2] || FIND, apps = env.apps();
    form.innerHTML = `<label class="fd-in">${FIND}<input name="t" maxlength="200" autocomplete="off" spellcheck="false" placeholder="Search or add anything" aria-label="Search or add anything" role="combobox" aria-expanded="true" aria-controls="fdList"><button type="button" class="pl-btn ic" data-x hidden aria-label="Clear" title="Clear">${I.x}</button></label>
      <div class="fd-tabs" role="radiogroup" aria-label="Search in">${SCOPES.map(([k, n]) => `<button type="button" role="radio" data-s="${k}">${n}</button>`).join('')}</div><div class="fd-list" id="fdList" role="listbox"></div>`;
    const input = form.elements.t, out = form.querySelector('.fd-list');
    const words = () => input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    /** The words that were typed stand out. */
    const mark = (t) => { const w = words().map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); return w.length ? t.split(new RegExp(`(${w.join('|')})`, 'ig')).map((p, i) => (i % 2 ? `<mark>${esc(p)}</mark>` : esc(p))).join('') : esc(t); };
    const web = (id, q) => { const e = ENGINES.find((x) => x.id === id); return { icon: G.web, c: 'grey', title: `${/claude|chatgpt|gemini|perplexity/.test(id) ? 'Ask' : 'Search'} ${e.name}`, sub: q, go: () => { if (e.copy) navigator.clipboard?.writeText(q).catch(() => {}); window.open(e.url(encodeURIComponent(q)), '_blank', 'noopener'); } }; };
    /** [{ name, rows, tiles }]: what's shown, in groups. */
    function groups() {
      const text = input.value.trim(), w = words(), has = (t) => w.every((x) => t.toLowerCase().includes(x));
      const app = (a) => ({ img: a.icon, title: a.name, go: a.go }), found = apps.filter((a) => has(`${a.name} ${a.url}`)).sort((a, b) => b.name.toLowerCase().startsWith(w[0] || '') - a.name.toLowerCase().startsWith(w[0] || ''));
      if (scope === 'apps') return [{ name: '', rows: (text ? found : apps).map(app), cls: 'grid' }];
      if (scope === 'web') return text ? [{ name: '', rows: [...new Set([env.engine(), ...ENGINES.map((e) => e.id)])].map((id) => web(id, text)) }] : [];
      if (!text) return [{ name: '', rows: env.quick(), cls: 'quick' }, { name: 'Go to', rows: pages.map(([, n, i, go]) => ({ icon: i, title: n, go })), cls: 'chips' }];
      const by = new Map(), max = scope ? 12 : 4;
      for (const x of env.search(text)) { const l = by.get(x.kind) || []; by.set(x.kind, l); if (l.length < max) { const [, k, c] = KINDS[x.kind] || ['', '', 'grey']; l.push({ icon: x.kind === 'Page' ? pages.find(([, n]) => n === x.title)?.[2] || icon('calendar') : icon(k), c, title: x.title, sub: x.sub, go: x.go }); } }
      const l = [...by].map(([k, rows]) => ({ name: KINDS[k]?.[0] || k, rows })), n = notes.filter((x) => has(`${x.title} ${x.body}`)).slice(0, max);
      if (n.length) l.push({ name: 'Notes', rows: n.map((x) => ({ icon: G.note, c: 'yellow', title: titleOf(x), sub: snippetOf(x).slice(0, 60), go: () => env.openNote(x.id) })) });
      if (scope) return l;
      if (found.length) l.splice(by.has('Page') ? 1 : 0, 0, { name: 'Apps', rows: found.slice(0, 5).map(app), cls: 'grid' });
      const add = env.read(text);
      return [...l, { name: 'Or', rows: [...(add ? [{ icon: I.plus, c: 'lime', ...add }] : []), web(env.engine(), text)] }];
    }
    const pick = (n) => { at = n; [...out.querySelectorAll('[data-n]')].forEach((b, i) => { b.setAttribute('aria-selected', String(i === at)); if (i === at) { b.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', b.id); } }); };
    function show() {
      const g = groups(), text = input.value.trim(); list = g.flatMap((x) => x.rows);
      let n = 0;
      out.innerHTML = g.filter((x) => x.rows.length).map((x) => `<section class="${x.cls || ''}">${x.name ? `<small>${x.name}</small>` : ''}<div>${x.rows.map((r) => { const i = n++; return `<button type="button" role="option" tabindex="-1" id="fd${i}" data-n="${i}" ${r.c ? `style="--c:var(--p-${r.c})"` : ''}>${r.img ? `<img src="${esc(r.img)}" alt="" draggable="false">` : `<i>${r.icon}</i>`}<b>${mark(r.title)}</b>${r.sub ? `<span>${mark(r.sub)}</span>` : ''}</button>`; }).join('')}</div></section>`).join('')
        || `<p>${scope === 'web' ? 'Type what you’re looking for.' : scope === 'apps' ? 'No app with that name.' : 'Nothing found.'}</p>`;
      form.querySelector('[data-x]').hidden = !input.value;
      for (const b of form.querySelectorAll('[data-s]')) b.setAttribute('aria-checked', String(b.dataset.s === scope));
      pick(text && list.length ? 0 : -1); out.scrollTop = 0;
    }
    const go = (x) => { if (!x) return; closeItem(); x.go(); };
    input.addEventListener('input', show);
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); const i = SCOPES.findIndex(([k]) => k === scope); scope = SCOPES[(i + (e.shiftKey ? SCOPES.length - 1 : 1)) % SCOPES.length][0]; show(); return; }
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step || !list.length) return;
      e.preventDefault(); pick(at < 0 && step < 0 ? list.length - 1 : (at + step + list.length) % list.length);
    });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.n) return go(list[b.dataset.n]);
      if ('x' in b.dataset) input.value = ''; if ('s' in b.dataset) scope = b.dataset.s;
      show(); input.focus({ preventScroll: true });
    });
    out.addEventListener('pointermove', (e) => { const n = e.target.closest('[data-n]')?.dataset.n; if (n && +n !== at) { at = +n; for (const b of out.querySelectorAll('[data-n]')) b.setAttribute('aria-selected', String(+b.dataset.n === at)); } });
    form.addEventListener('submit', (e) => { e.preventDefault(); go(list[at]); });
    show(); setTimeout(() => input.focus({ preventScroll: true }), 40);
    listNotes().then((l) => { notes = l; if (input.value) show(); }, () => {});
  }, { cls: 'pl-find' });
}
