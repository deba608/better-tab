// Scripts: what you'll say or write, for videos and posts. A built-in app that opens over the new tab, like Notes.
// Each script has versions and a brief of its own. Its widget (widgets/scripts/) and the planner's Content page use the
// same data (js/scripts-store.js). Rules: scripts-core.js. The brief: brief.js. Look: scripts.css.
import { esc, clock, plural, ymd, calm, I, ico } from './widget-kit.js';
import { dayName } from './todo-core.js';
import { openMenu, closePop, CHEVRON } from './todo-pop.js';
import { measure, play } from './motion.js';
import { fmtTime } from './timefmt.js';
import { saying } from './content-core.js';
import { createBrief } from './brief.js';
import { prompter } from './prompter.js';
import { dragList } from './scripts-drag.js';
import { GROUPS, OPEN_GROUPS, MOST, MOST_VERSIONS, inGroup, isBlank, mainOf, nameOf, briefText } from './scripts-core.js';
import { scripts, scriptOf, postOf, nameIt, loadScripts, watchScripts, patchScript, addScript, setText, rename, addVersion, removeScript, removeVersion, makePost, markPosted, orderScripts } from './scripts-store.js';

export const SCRIPTS_ICON = new URL('../assets/scripts-icon.svg', import.meta.url).href;
const BIN = ico('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'), COPY = ico('<rect x="8.5" y="8.5" width="11" height="11" rx="2.500"/><path d="M15.500 5.500a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1"/>');
const SAY = ico('<rect x="4" y="5" width="16" height="11" rx="2.500"/><path d="M8 9h8M8 12h5M9 20h6"/>'), BRIEF = ico('<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M14.500 5v14"/>'), GROW = ico('<path d="M13.500 5H19v5.500M19 5l-6 6M10.500 19H5v-5.500M5 19l6-6"/>'), SHRINK = ico('<path d="M19 10.500h-5.500V5M13.500 10.500L19.500 4.500M5 13.500h5.500V19M10.500 13.500L4.500 19.500"/>'), FIND = ico('<circle cx="11" cy="11" r="6"/><path d="M15.500 15.500L20 20"/>');
/** Dark words on a script's colour, but white ones on the violet. */
export const paint = (s) => `--c:${s.c}${s.c === '#7a7bb8' ? ';--t:#fff' : ''}`;

let panel = null, brief = null, drag = null, id = '', at = '', only = '', q = '', timer = 0, later = null, undo = null, toastT = 0, wide = false, unfolded = false, openPost = null;
/** The planner says how to open a post. Only while it's on: that's where posts are. */
export function postsOpenWith(fn) { openPost = fn; }
const $ = (s) => panel.querySelector(s), cur = () => id && scriptOf(id);
const version = (s) => s.v.find((x) => x.id === at) || mainOf(s);
const canOpen = () => openPost && document.body.classList.contains('planner');
const isOpen = () => !!panel && !panel.hidden;

/* ---------------- saving, half a second after the last key ---------------- */
function flush() {
  clearTimeout(timer);
  const l = later; later = null;
  if (!l || !scriptOf(l.id)) return;
  if ('title' in l) rename(l.id, l.title);
  if ('t' in l) setText(l.id, l.at, l.t);
  if ('brief' in l) patchScript(l.id, (s) => { s.brief = l.brief; });
}
function edit(v) { later = { ...later, id, at: version(cur()).id, ...v }; clearTimeout(timer); timer = setTimeout(flush, 450); }
const tidy = (but = '') => { const l = scripts.get().list.filter((s) => s.id !== but && isBlank(s)).map((s) => s.id); if (l.length) scripts.change((d) => { d.list = d.list.filter((s) => !l.includes(s.id) || !isBlank(s)); }); };

/* ---------------- drawing ---------------- */
const seg = (cls, name, items, on, a) => `<div class="${cls}" role="radiogroup" aria-label="${name}">${items.map(([k, n]) => `<button type="button" role="radio" data-a="${a}" data-v="${k}" aria-checked="${k === on}">${n}</button>`).join('')}</div>`;
function build() {
  panel = document.createElement('div');
  panel.className = 'notes-overlay sc';
  panel.hidden = true;
  panel.innerHTML = `<div class="nt-scrim" data-a="close"></div>
    <section class="sc-panel" role="dialog" aria-modal="true" aria-label="Scripts">
      <aside class="sc-side"><header><h2>Scripts</h2><button type="button" class="sc-new" data-a="new">${I.plus}New</button></header>
        <div class="sc-groups"></div>
        <label class="sc-find">${FIND}<input type="search" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Search" aria-label="Search scripts"></label>
        <div class="sc-list" role="listbox" aria-label="Your scripts"></div>
        <div class="sc-old" hidden><button type="button" class="sc-fold" data-a="fold" aria-expanded="false">Done<span></span>${CHEVRON}</button><div><div class="sc-olds" role="listbox" aria-label="Done"></div></div></div></aside>
      <main class="sc-main">
        <header class="sc-bar"><div class="sc-stage"></div><button type="button" class="sc-posted" data-a="posted">${I.check}Posted</button><span></span>
          <button type="button" class="sc-ic" data-a="say" aria-label="Read aloud" title="Read aloud">${SAY}</button><button type="button" class="sc-ic" data-a="copy" aria-label="Copy script" title="Copy script">${COPY}</button><button type="button" class="sc-ic" data-a="del" aria-label="Delete script" title="Delete script">${BIN}</button><button type="button" class="sc-ic" data-a="brief" aria-label="Brief" title="Brief">${BRIEF}</button><button type="button" class="sc-ic" data-a="close" aria-label="Close" title="Close">${I.x}</button></header>
        <input class="sc-title" type="text" maxlength="200" autocomplete="off" placeholder="Title" aria-label="Title">
        <div class="sc-meta"></div><div class="sc-vers" role="tablist" aria-label="Versions"></div>
        <textarea class="sc-text" maxlength="${MOST}" placeholder="Start with the hook" aria-label="Script"></textarea>
      </main>
      <aside class="sc-brief"><header><h3>Brief</h3><button type="button" class="sc-ic" data-a="wide"></button></header></aside>
      <div class="sc-none"><p>What will you say?</p><button type="button" class="sc-new" data-a="new">${I.plus}New script</button></div>
      <div class="sc-toast" role="status" hidden><span></span><button type="button" data-a="undo">Undo</button></div>
    </section>`;
  brief = createBrief({ change: (t) => { edit({ brief: t }); list(); }, pics: (l) => patchScript(id, (s) => { s.pics = [...l]; }), problem: (t) => toast(t) });
  $('.sc-brief').append(brief.el);
  document.body.append(panel);
  panel.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) on[b.dataset.a]?.(b); });
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the planner's keys are for its own page
    if (e.key === 'Escape') { e.preventDefault(); if (q && e.target.closest('.sc-find')) { q = e.target.value = ''; list(); } else if (wide) widen(false); else close(); return; }
    if (e.key === 'Enter' && e.target.matches('.sc-title')) { e.preventDefault(); $('.sc-text').focus(); }
    const l = e.target.closest('.sc-list, .sc-old') && [...panel.querySelectorAll('.sc-item')].filter((x) => unfolded || !x.closest('.sc-old')), step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (l && step) { e.preventDefault(); if (e.altKey && e.target.closest('.sc-list')) shift(e.target.dataset.id, step); else l[l.indexOf(e.target) + step]?.focus(); }
    if (e.key === 'Tab') { // stays in the app
      const all = [...panel.querySelectorAll('button, input, textarea, [contenteditable="true"]')].filter((x) => x.offsetWidth && !x.disabled), end = e.shiftKey ? all[0] : all.at(-1);
      if (e.target === end) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); }
    }
  });
  drag = dragList($('.sc-list'), {
    can: () => !q && scripts.get().list.length > 1,
    start: () => { flush(); closePop(); list(); },
    drop: (groups) => { $('.sc-list').was = ' '; if (groups) orderScripts(groups); draw(); },
  });
  $('.sc-title').addEventListener('input', (e) => { edit({ title: e.target.value }); list(); });
  $('.sc-text').addEventListener('input', (e) => { edit({ t: e.target.value }); meta(); list(); });
  $('.sc-find input').addEventListener('input', (e) => { q = e.target.value.trim(); list(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  watchScripts((bad) => { if (bad) toast(bad); if (isOpen()) draw(); });
}
/** A script with what's being typed right now in it. */
const now = (s) => (later?.id === s.id ? { ...s, title: later.title ?? s.title, brief: later.brief ?? s.brief, v: s.v.map((x) => (x.id === later.at && 't' in later ? { ...x, t: later.t } : x)) } : s);
const label = (s) => { const n = now(s); return later?.id === s.id && later.title?.trim() ? later.title : nameIt(n); };

function item(s) {
  const n = now(s), w = saying(mainOf(n).t), p = postOf(s);
  const facts = [w.words ? w.time : n.brief.trim() || n.pics.length ? 'Brief only' : 'Empty', s.v.length > 1 && plural(s.v.length, 'version'), p?.stage === 'posted' ? 'Posted' : p?.day && dayName(p.day, ymd(), 'short')].filter(Boolean);
  return `<button type="button" class="sc-item" role="option" data-a="open" data-id="${s.id}" aria-selected="${s.id === id}" style="${paint(s)}"><i></i><b>${esc(label(s))}</b><small>${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</small></button>`;
}
/** Option and an arrow: one place up or down, without a mouse. */
function shift(sid, step) {
  if (q || !scriptOf(sid)) return;
  flush();
  const k = scriptOf(sid).stage, ids = inGroup(scripts.get().list, k).map((s) => s.id), i = ids.indexOf(sid), j = i + step;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  orderScripts({ [k]: ids });
  $('.sc-list').querySelector(`[data-id="${sid}"]`)?.scrollIntoView({ block: 'nearest' });
}
/** A done one: just its name. */
const doneItem = (s) => `<button type="button" class="sc-item" role="option" data-a="open" data-id="${s.id}" aria-selected="${s.id === id}">${esc(label(s))}</button>`;
function list() {
  if (drag.on()) return; // drawn when it's let go
  const all = scripts.get().list, words = q.toLowerCase().split(/\s+/).filter(Boolean), many = all.length > 7;
  $('.sc-find').hidden = !many && !q;
  $('.sc-groups').innerHTML = seg('sc-seg', 'Show', [['', 'All'], ...GROUPS.map(([k, name]) => [k, name])], only, 'only');
  const seen = all.filter((s) => { const t = [label(s), briefText(s.brief), ...s.v.map((v) => v.t)].join(' ').toLowerCase(); return words.every((w) => t.includes(w)); });
  const old = inGroup(all, 'done'), fold = !q && !only && old.length > 0, parts = GROUPS.filter(([k]) => (only ? k === only : k !== 'done' || q)).map(([k, name]) => [k, name, inGroup(seen, k)]).filter(([, , l]) => l.length);
  const html = parts.map(([k, name, l]) => `<div class="sc-h" data-g="${k}">${name}<span>${l.length}</span></div>${l.map(item).join('')}`).join('') || `<p class="sc-dim">${q ? 'Nothing found' : { draft: 'No ideas yet', ready: 'Nothing here yet', done: 'Nothing done yet' }[only] || (old.length ? 'Nothing you’re working on' : 'No scripts yet')}</p>`;
  const olds = fold ? old.map(doneItem).join('') : '', o = $('.sc-old');
  o.hidden = !fold; o.classList.toggle('open', unfolded);
  $('.sc-fold').setAttribute('aria-expanded', String(unfolded)); $('.sc-fold span').textContent = old.length;
  if ($('.sc-olds').was !== olds) { const on2 = $('.sc-olds').contains(document.activeElement) && document.activeElement.dataset.id; $('.sc-olds').innerHTML = $('.sc-olds').was = olds; if (on2) $(`.sc-olds [data-id="${on2}"]`)?.focus({ preventScroll: true }); }
  const box = $('.sc-list');
  if (box.was === html) return;
  const had = box.contains(document.activeElement) && document.activeElement.dataset.id, items = () => [...box.querySelectorAll('.sc-item')], key = (el) => el.dataset.id, before = box.was ? measure(items(), key) : null;
  box.innerHTML = box.was = html;
  if (had) items().find((x) => x.dataset.id === had)?.focus({ preventScroll: true });
  if (before) play(before, items(), { key, duration: 420, enter: false });
}
function meta() {
  const s = now(cur()), t = version(s), w = saying(t.t), p = postOf(s), d = new Date(t.at), today = ymd(d) === ymd();
  const said = [w.words ? `${plural(w.words, 'word')}, about ${w.time}` : 'Nothing written yet', t.at ? `Edited ${today ? fmtTime(d) : dayName(ymd(d), ymd(), 'short').replace(/^Y/, 'y')}` : ''].filter(Boolean);
  const post = p ? `<${canOpen() ? 'button type="button" data-a="post"' : 'span'} class="sc-post"><i></i>${p.stage === 'posted' ? (s.stage === 'done' ? 'In Content' : 'Posted') : p.day ? `Post date ${esc(dayName(p.day, ymd(), 'short'))}${p.time ? `, ${esc(clock(p.time))}` : ''}` : 'In Content'}</${canOpen() ? 'button' : 'span'}>` : '<button type="button" class="sc-post none" data-a="topost" title="Plan it on the Content page">Add to Content</button>';
  const html = `${said.map((x) => `<span>${esc(x)}</span>`).join('')}${post}`;
  if ($('.sc-meta').was !== html) $('.sc-meta').innerHTML = $('.sc-meta').was = html;
  for (const a of ['say', 'copy']) $(`[data-a="${a}"]`).disabled = !t.t.trim();
}
function versions() {
  const s = cur(), v = version(s), main = mainOf(s), many = s.v.length > 1;
  if ($('.sc-vers input')) return; // being renamed
  const tab = (x) => { const sel = x === v; return `<button type="button" role="tab" data-a="ver" data-id="${x.id}" aria-selected="${sel}"${sel ? ' aria-haspopup="true"' : ''} title="${sel ? 'Rename, use or delete' : esc(nameOf(x))}">${many && x === main ? `<u title="The one in use">${I.check}</u>` : ''}<span>${esc(nameOf(x))}</span>${sel ? CHEVRON : ''}</button>`; };
  const html = `${[...s.v].sort((a, b) => a.n - b.n).map(tab).join('')}<button type="button" class="sc-add" data-a="addver" aria-haspopup="true" ${s.v.length >= MOST_VERSIONS ? 'disabled' : ''}>${I.plus}New version</button>`;
  if ($('.sc-vers').was !== html) { $('.sc-vers').innerHTML = $('.sc-vers').was = html; $('.sc-vers [aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
}
let shownAs = '';
/** The brief over the whole script, or back beside it. */
function widen(v, glide = true) {
  const el = $('.sc-brief'), a = el.getBoundingClientRect(), was = wide;
  wide = v;
  panel.classList.toggle('wide', v);
  const b = $('[data-a="wide"]'), name = v ? 'Make smaller' : 'Make bigger';
  b.innerHTML = v ? SHRINK : GROW; b.title = name; b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(v));
  if (was === v || !glide || calm()) return;
  const c = el.getBoundingClientRect(), s = getComputedStyle(el), px = (n) => parseFloat(n) || 0;
  el.animate([{ marginLeft: `${px(s.marginLeft) + a.left - c.left}px`, marginTop: `${px(s.marginTop) + a.top - c.top}px`, height: `${a.height}px`, zIndex: 1 }, { marginLeft: s.marginLeft, marginTop: s.marginTop, height: `${c.height}px`, zIndex: 1 }], { duration: 420, easing: 'cubic-bezier(.32, .72, 0, 1)' });
}
function draw() {
  if (id && !scriptOf(id)) id = '';
  if (!id && scripts.get().list.length) { id = (only ? [only] : OPEN_GROUPS.map(([k]) => k)).flatMap((k) => inGroup(scripts.get().list, k))[0]?.id || ''; at = ''; }
  const s = cur(), as = s ? `${id} ${version(s).id}` : '', fresh = as !== shownAs, other = fresh && as.split(' ')[0] !== shownAs.split(' ')[0];
  panel.classList.toggle('none', !s);
  panel.classList.toggle('nobrief', !scripts.get().brief);
  if (wide && !scripts.get().brief) widen(false, false);
  $('[data-a="brief"]').setAttribute('aria-pressed', String(scripts.get().brief));
  list();
  if (!s) { shownAs = ''; return; }
  const n = now(s), title = $('.sc-title'), text = $('.sc-text'), t = version(n).t, set = (el, v) => { if (el.value === v || (!fresh && later && document.activeElement === el)) return; const i = el.selectionStart; el.value = v; if (document.activeElement === el) el.setSelectionRange(i, i); };
  $('.sc-main').style.cssText = $('.sc-brief').style.cssText = paint(s);
  set(title, later?.id === id && 'title' in later ? later.title : postOf(s)?.title || s.title); set(text, t);
  const stage = seg('sc-seg', 'Stage', OPEN_GROUPS.map(([k, , one]) => [k, one]), s.stage, 'stage'), out = s.stage === 'done';
  const pb = $('.sc-posted'); pb.setAttribute('aria-pressed', String(out)); pb.title = out ? 'Move it back to Writing' : 'Posted it? It goes to Done';
  if ($('.sc-stage').was !== stage) $('.sc-stage').innerHTML = $('.sc-stage').was = stage;
  meta(); versions();
  brief.show(n.brief, n.pics, 'Paste your brief and ideas here', other);
  if (fresh) { text.scrollTop = 0; if (shownAs && !calm()) for (const el of [text, ...(other ? [title, $('.sc-meta')] : [])]) el.animate([{ opacity: 0, translate: '0 6px' }, {}], { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }
  shownAs = as;
}
function toast(text, back = null) {
  const el = $('.sc-toast');
  undo = back;
  el.firstChild.textContent = text; el.lastChild.hidden = !back; el.hidden = false;
  if (!calm()) el.animate([{ opacity: 0, translate: '-50% 10px' }, {}], { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; undo = null; }, 6000);
}
/** The tab's name becomes a box to type in. */
function nameTab(v) {
  const b = $(`.sc-vers [data-id="${v.id}"]`), i = document.createElement('input'), sid = id;
  Object.assign(i, { value: v.name, maxLength: 40, placeholder: nameOf(v), autocomplete: 'off' });
  i.setAttribute('aria-label', 'Name of this version');
  b.replaceWith(i); i.focus(); i.select();
  let done = false;
  const end = (keep) => { if (done) return; done = true; i.remove(); $('.sc-vers').was = ''; if (keep) { const name = i.value.trim(); patchScript(sid, (s) => { const x = s.v.find((y) => y.id === v.id); if (x) x.name = name; }, false); } if (cur()) versions(); };
  i.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(e.key === 'Enter'); $('.sc-text').focus(); } });
  i.addEventListener('blur', () => end(true));
}
function go(to, version = '') { flush(); closePop(); tidy(to); id = to; at = version; draw(); }
function make() { flush(); widen(false, false); q = $('.sc-find input').value = ''; if (only === 'done') only = ''; const stage = only || 'draft'; go(addScript({ stage })); $('.sc-title').focus(); }

const on = {
  close, new: make,
  open: (b) => { if (b.dataset.id !== id) go(b.dataset.id); },
  only: (b) => { flush(); only = b.dataset.v; if (only && cur() && cur().stage !== only) { const f = inGroup(scripts.get().list, only)[0]; if (f) return go(f.id); } list(); },
  fold: () => { unfolded = !unfolded; list(); },
  posted: () => { flush(); const out = cur().stage === 'done', sid = id; if (only) only = ''; const back = markPosted(id, out ? 'ready' : 'done'); toast(out ? 'Back in Writing' : 'Moved to Done', () => { back(); go(sid); }); },
  stage: (b) => { flush(); if (only && b.dataset.v !== only) only = ''; const k = b.dataset.v; if (cur().stage === 'done') { markPosted(id, k); return; } patchScript(id, (s) => { s.stage = k; }); },
  ver: (b) => {
    const s = cur(), v = s.v.find((x) => x.id === b.dataset.id);
    if (v !== version(s)) { flush(); at = v.id; draw(); return; }
    const many = s.v.length > 1;
    openMenu(b, 'Version', [{ value: 'name', label: 'Rename' }, ...(many && mainOf(s) !== v ? [{ value: 'use', label: 'Use this version' }] : []), ...(many ? [{ value: 'del', label: 'Delete' }] : [])], '', (k) => {
      if (k === 'name') nameTab(v);
      if (k === 'use') patchScript(id, (x) => { x.use = v.id; }, false);
      if (k === 'del') { flush(); at = ''; toast(`${nameOf(v)} deleted`, removeVersion(id, v.id)); }
    });
  },
  addver: (b) => {
    flush();
    const s = cur(), v = version(s), start = (from) => { at = addVersion(id, from); draw(); $('.sc-text').focus(); };
    if (!v.t.trim()) return toast('This version is still empty');
    openMenu(b, 'New version', [{ value: 'copy', label: `Copy of ${nameOf(v)}` }, { value: 'empty', label: 'Empty' }], '', (k) => start(k === 'copy' ? v.id : ''));
  },
  say: () => { flush(); prompter(version(cur()).t); },
  copy: async (b) => { flush(); try { await navigator.clipboard.writeText(version(cur()).t); b.innerHTML = I.check; setTimeout(() => { b.innerHTML = COPY; }, 1200); } catch { toast('It couldn’t be copied'); } },
  del: () => { flush(); const s = cur(); if (isBlank(s)) { id = ''; tidy(); return; } const back = removeScript(s.id); toast('Deleted', () => { back(); go(s.id); }); },
  wide: () => { widen(!wide); brief.focus(); },
  brief: () => { const v = !scripts.get().brief; scripts.change((d) => { d.brief = v; }); if (v) brief.focus(); },
  topost: () => { flush(); makePost(id); toast('It’s on the Content page now'); },
  post: () => { const p = postOf(cur()); flush(); close(); openPost(p.id); },
  undo: () => { const back = undo; $('.sc-toast').hidden = true; undo = null; back?.(); },
};

/** Opens Scripts. show: a script's id, or { group: 'draft' | 'ready' | 'done' } or { create: true }. */
export async function openScripts(show = null, { group = '', create = false } = {}) {
  await loadScripts();
  if (!panel) build();
  const was = isOpen();
  flush();
  if (!was) { widen(false, false); unfolded = false; if (!show && !group && cur()?.stage === 'done') id = ''; }
  only = show ? '' : group; q = $('.sc-find input').value = '';
  if (show && scriptOf(show)) { if (id !== show) { id = show; at = ''; } } else if (group && cur()?.stage !== group) { id = inGroup(scripts.get().list, group)[0]?.id || ''; at = ''; }
  tidy(id);
  if (create) make(); else draw();
  if (was) return;
  panel.hidden = false;
  $('.sc-list').scrollTop = 0; $('.sc-item[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  requestAnimationFrame(() => panel.classList.add('in'));
  if (!calm()) panel.querySelectorAll('.sc-list > *').forEach((el, i) => el.animate([{ opacity: 0, translate: '-12px 0' }, {}], { duration: 380, delay: 90 + Math.min(i, 12) * 30, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }));
  setTimeout(() => { if (cur()) $(create || !label(cur()) ? '.sc-title' : '.sc-text').focus({ preventScroll: true }); else $('.sc-none button').focus({ preventScroll: true }); }, 80);
}
export function close() {
  if (!isOpen()) return;
  flush(); closePop(); tidy();
  panel.classList.remove('in');
  setTimeout(() => { if (!panel.classList.contains('in')) panel.hidden = true; }, 260);
}
