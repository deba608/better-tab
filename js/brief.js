// A script's brief: a place to paste ideas, notes, links and pictures. Links turn into bubbles you can press.
// Used in the Scripts app and in a post on the planner's Content page. Look: scripts.css. What's saved is plain text (js/scripts-core.js).
import { esc, I, ico } from './widget-kit.js';
import { pieces, linkToken, siteOf, MOST, MOST_PICS } from './scripts-core.js';
import { MARKS } from './brand-marks.js';
import { savePic, showPic } from './pics.js';

const LINK = ico('<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>');
const bubble = ({ url, label, raw }) => `<a class="br-link" contenteditable="false" draggable="false" href="${esc(url)}" data-raw="${esc(raw)}" title="${esc(url)}" target="_blank" rel="noopener noreferrer">${siteOf(url) ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${MARKS[siteOf(url)]}"/></svg>` : LINK}<span>${esc(label)}</span></a>`;
const drawn = (text) => pieces(text).map((p) => (p.url ? bubble(p) : esc(p.t).replace(/\n/g, '<br>'))).join('');
const BLOCK = /^(DIV|P|LI|UL|OL|H[1-6]|TR|TABLE|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|FIGURE|HR|DL|DT|DD)$/;

/** What's in the box, as it's saved. */
function read(root) {
  let out = '';
  const walk = (el) => { for (const n of el.childNodes) {
    if (n.nodeType === 3) out += n.data;
    else if (n.nodeName === 'BR') out += '\n';
    else if (n.dataset?.raw) out += n.dataset.raw;
    else if (n.nodeType === 1) { if (BLOCK.test(n.nodeName) && out && !out.endsWith('\n')) out += '\n'; walk(n); }
  } };
  walk(root);
  return out.replace(/\u00a0/g, ' ').replace(/\u200b/g, '').trimEnd();
}
/** Google wraps the links in its documents and mail. */
const unwrap = (u) => { try { const x = new URL(u); return /(^|\.)google\.[a-z.]+$/.test(x.hostname) && x.pathname === '/url' && x.searchParams.get('q') || u; } catch { return u; } };
/** A web page's or document's text, keeping where its links go, its lists and its lines. */
function fromPage(html) {
  let out = '';
  const line = (n = 1) => { out = out.replace(/[ \t]+$/, ''); while (out && !out.endsWith('\n'.repeat(n))) out += '\n'; };
  const walk = (el) => { for (const n of el.childNodes) {
    if (n.nodeType === 3) { const t = /^PRE$/.test(el.nodeName) ? n.data : n.data.replace(/\s+/g, ' '); out += /\s$/.test(out) || !out ? t.trimStart() : /(^|\s)https?:\S+$/.test(out) && /^\w/.test(t) ? ` ${t}` : t; continue; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|HEAD|TEMPLATE|SVG|TITLE)$/i.test(n.nodeName)) continue;
    const to = n.nodeName === 'A' && unwrap(n.getAttribute('href') || '');
    if (/^https?:\/\//i.test(to || '')) { out += linkToken(n.textContent, to); continue; }
    if (n.nodeName === 'BR') { out += '\n'; continue; }
    if (/^T[DH]$/.test(n.nodeName)) { walk(n); out += '  '; continue; }
    const block = BLOCK.test(n.nodeName), gap = /^H[1-6]$/.test(n.nodeName) ? 2 : 1;
    if (block) line(gap);
    if (n.nodeName === 'LI') out += '• ';
    walk(n);
    if (block) line();
  } };
  walk(new DOMParser().parseFromString(html, 'text/html').body);
  return out.replace(/\n{3,}/g, '\n\n').trim();
}
/** What was pasted or dropped, as text. A page is only read as a page when plain text would lose where a link goes. */
function textIn(data) {
  const html = data.getData('text/html'), plain = data.getData('text/plain').replace(/\r\n?/g, '\n');
  if (!html || !/<a\s/i.test(html)) return plain;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('a[href]')].some((a) => /^https?:/i.test(a.getAttribute('href')) && a.textContent.trim() && !plain.includes(a.getAttribute('href'))) ? fromPage(html) : plain;
}

/** change(text): after typing or pasting. pics(ids): its pictures changed. problem(words): something didn't work. */
export function createBrief({ change, pics, problem = () => {} }) {
  const el = document.createElement('div');
  el.className = 'br';
  el.innerHTML = '<div class="br-t" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Brief" data-nodrag spellcheck="true"></div><div class="br-pics"></div>';
  const box = el.firstChild, shelf = el.lastChild;
  let has = [], text = '';
  const empty = () => box.classList.toggle('br-empty', !box.textContent.trim() && !box.querySelector('a'));
  const told = () => { empty(); const t = read(box).slice(0, MOST); if (t !== text) { text = t; change(t); } };
  /** Puts text in where the cursor is, the way typing goes in, so undo works. The cursor ends up after it. */
  function put(t) {
    const all = pieces(t), i = all.findLastIndex((p) => p.url), tail = i < 0 ? '\n' : all.slice(i + 1).map((p) => p.t).join(''), last = !tail.includes('\n'); // ends on a line with a bubble
    const old = new Set(box.querySelectorAll('a'));
    document.execCommand('insertHTML', false, `${drawn(t)}${last && !/\s$/.test(tail) ? ' ' : ''}`);
    if (!last) return;
    const n = [...box.querySelectorAll('a')].filter((a) => !old.has(a)).at(-1)?.nextSibling; // Chrome leaves the cursor before the bubble
    if (n?.nodeType === 3) getSelection().collapse(n, Math.min(n.length, tail.length + (/\s$/.test(tail) ? 0 : 1)));
  }
  /** The link just typed, right before the cursor, becomes a bubble with a space after it. false when there's none. */
  function typed() {
    const s = getSelection(), n = s.anchorNode;
    if (!s.isCollapsed || n?.nodeType !== 3 || !box.contains(n)) return false;
    const before = n.data.slice(0, s.anchorOffset), from = before.search(/\S+$/), all = from < 0 ? [] : pieces(before.slice(from));
    if (!all.some((p) => p.url)) return false;
    s.setBaseAndExtent(n, from, n, before.length);
    put(before.slice(from));
    return true;
  }
  const paste = (t) => { if (!t) return; put(t); told(); };
  function shelve() {
    shelf.innerHTML = has.map((id) => `<div data-id="${id}"><button type="button" class="br-see" aria-label="Open picture"><img alt=""></button><button type="button" class="br-x" aria-label="Remove picture" title="Remove">${I.x}</button></div>`).join('');
    for (const d of shelf.children) showPic(d.querySelector('img'), d.dataset.id);
  }
  async function addPics(files) {
    try {
      const fresh = []; for (const f of files.slice(0, MOST_PICS - has.length)) fresh.push((await savePic(f, 1600)).id);
      if (!fresh.length) return problem(`A brief can have ${MOST_PICS} pictures`);
      has = [...has, ...fresh]; shelve(); pics(has);
    } catch { problem('That picture couldn’t be added'); }
  }
  function take(e, data) {
    const files = [...data.files].filter((f) => /^image\//.test(f.type));
    e.preventDefault(); e.stopPropagation();
    if (files.length && !data.getData('text/plain').trim()) addPics(files); else paste(textIn(data));
  }
  box.addEventListener('paste', (e) => take(e, e.clipboardData));
  el.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); });
  el.addEventListener('drop', (e) => {
    if (!e.dataTransfer) return;
    const at = document.caretRangeFromPoint(e.clientX, e.clientY);
    box.focus();
    if (at && box.contains(at.startContainer)) { getSelection().removeAllRanges(); getSelection().addRange(at); }
    take(e, e.dataTransfer);
  });
  box.addEventListener('beforeinput', (e) => { if (e.inputType.startsWith('format')) e.preventDefault(); }); // plain words only
  box.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    const made = (e.key === ' ' || e.key === 'Enter') && typed();
    if (made && e.key === ' ') { e.preventDefault(); told(); }
    if (e.key === 'Enter') { e.preventDefault(); document.execCommand('insertLineBreak'); told(); }
  });
  box.addEventListener('input', told);
  // Leaving it: links typed last become bubbles too.
  box.addEventListener('blur', () => { const n = pieces(read(box)).filter((p) => p.url).length; if (n !== box.querySelectorAll('a').length) box.innerHTML = drawn(read(box)); empty(); });
  // Copied out of here, a bubble is its link again.
  for (const kind of ['copy', 'cut']) box.addEventListener(kind, (e) => {
    const s = getSelection();
    if (s.isCollapsed) return;
    const part = document.createElement('div'); part.append(s.getRangeAt(0).cloneContents());
    e.preventDefault(); e.stopPropagation();
    e.clipboardData.setData('text/plain', pieces(read(part)).map((p) => (p.t ?? (p.raw.startsWith('[') ? `${p.label} ${p.url}` : p.raw))).join(''));
    e.clipboardData.setData('text/html', pieces(read(part)).map((p) => (p.url ? `<a href="${esc(p.url)}">${esc(p.label)}</a>` : esc(p.t).replace(/\n/g, '<br>'))).join(''));
    if (kind === 'cut') { document.execCommand('delete'); told(); }
  });
  el.addEventListener('click', (e) => {
    const link = e.target.closest('.br-link'), x = e.target.closest('.br-x'), see = e.target.closest('.br-see');
    if (link) { e.preventDefault(); window.open(link.href, '_blank', 'noopener'); }
    if (x) { has = has.filter((id) => id !== x.parentNode.dataset.id); shelve(); pics(has); }
    if (see) look(see.firstChild.src);
  });
  /** A picture, as big as there's room for. */
  function look(src) {
    const d = document.createElement('div'); d.className = 'br-look'; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Picture');
    d.append(Object.assign(new Image(), { src, alt: '' }));
    const back = document.activeElement, shut = () => { d.remove(); back?.focus?.({ preventScroll: true }); };
    d.addEventListener('click', shut);
    d.addEventListener('keydown', (e) => { e.stopPropagation(); if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); shut(); } });
    document.body.append(d); d.focus();
  }
  return {
    el,
    /** Shows a script's brief. What's being typed right now isn't touched, unless `fresh` (another script). */
    show(brief, ids, hint, fresh = false) {
      box.dataset.hint = hint;
      if (fresh || (brief !== text && (document.activeElement !== box || !document.hasFocus()))) { text = brief; box.innerHTML = drawn(brief); if (fresh) el.scrollTop = 0; }
      if (fresh || ids.join() !== has.join()) { has = [...ids]; shelve(); }
      empty();
    },
    focus: () => box.focus({ preventScroll: true }),
  };
}
