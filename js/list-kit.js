// What the GitLab and Jira widgets share: a list with a header, tabs and refresh, and saved sign-ins.
import * as store from './store.js';

const I = {
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
};

export const getAuth = async (k) => (await store.get(k))[k] || null;
export const setAuth = (k, v) => (v ? store.set({ [k]: v }) : store.remove(k));
export const memo = new Map(); // widget id -> { at, items, key } so a redraw is instant
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function ago(iso) {
  const t = Date.parse(iso);
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return `${Math.max(1, m)}m`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h`;
  const d = Math.round(h / 24);
  return d < 45 ? `${d}d` : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
export function dueText(day) {
  if (!day) return null;
  // Whole days between today and the due day (by calendar date, not hours).
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const days = Math.round((new Date(day + 'T00:00') - t) / 86400000);
  const text = days < 0 ? `${-days}d overdue` : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${new Date(day + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
  return { text, late: days < 0, soon: days >= 0 && days <= 2 };
}
/**
 * The list both widgets draw: a header (icon, title, count, refresh, optional +), then rows.
 * row: { url, title, ref, sub, time, mark: {cls, title}, badges: [{text, cls}], group }
 */
export function listShell(body, { icon, onRefresh, onCreate, createLabel }) {
  body.innerHTML = `
    <div class="tw">
      <div class="tw-head">
        <span class="tw-icon">${icon}</span><b class="tw-title"></b><span class="tw-count"></span>
        ${onCreate ? `<button type="button" class="tw-btn tw-new" aria-label="${esc(createLabel)}" title="${esc(createLabel)}">${I.plus}</button>` : ''}
        <button type="button" class="tw-btn tw-refresh" aria-label="Refresh" title="Refresh">${I.refresh}</button>
      </div>
      <ul class="tw-list"></ul>
      <div class="tw-msg" hidden></div>
    </div>`;
  const $ = (s) => body.querySelector(s);
  $('.tw-refresh').addEventListener('click', () => { $('.tw-refresh').classList.add('spin'); onRefresh(); });
  $('.tw-new')?.addEventListener('click', onCreate);
  return {
    title: (t) => { $('.tw-title').textContent = t; },
    busy: (on) => { $('.tw-refresh').classList.toggle('spin', on); },
    message(text, action, onAction) {
      $('.tw-list').hidden = true;
      const m = $('.tw-msg');
      m.hidden = false;
      m.innerHTML = `<p></p>${action ? '<button type="button"></button>' : ''}`;
      m.querySelector('p').textContent = text;
      if (action) { const b = m.querySelector('button'); b.textContent = action; b.addEventListener('click', onAction); }
      $('.tw-count').textContent = '';
    },
    rows(rows, { emptyText, fan }) {
      $('.tw-msg').hidden = true;
      const list = $('.tw-list');
      list.hidden = false;
      $('.tw-count').textContent = rows.length ? String(rows.length) : '';
      if (!rows.length) { this.message(emptyText); return; }
      let last = null;
      list.replaceChildren(...rows.flatMap((r, i) => {
        const out = [];
        if (r.group && r.group !== last) {
          const h = document.createElement('li');
          h.className = 'tw-group';
          h.textContent = r.group;
          out.push(h);
          last = r.group;
        }
        const li = document.createElement('li');
        li.innerHTML = `<a class="tw-row" target="_blank" rel="noopener">
          <i class="tw-mark ${esc(r.mark?.cls || '')}" title="${esc(r.mark?.title || '')}"></i>
          <span class="tw-main"><span class="tw-top"><b></b></span><span class="tw-meta"><span class="tw-sub"></span></span></span>
          <span class="tw-side"></span></a>`;
        const a = li.querySelector('a');
        a.href = r.url;
        a.title = r.title;
        li.querySelector('b').textContent = r.title;
        const sub = [r.ref, r.sub].filter(Boolean).join(' · ');
        li.querySelector('.tw-sub').textContent = sub;
        const side = li.querySelector('.tw-side');
        const meta = li.querySelector('.tw-meta');
        for (const bd of r.badges || []) {
          if (!bd?.text) continue;
          const s = document.createElement('span');
          s.className = 'tw-badge ' + (bd.cls || '');
          s.textContent = bd.text;
          if (bd.title) s.title = bd.title;
          meta.append(s); // badges sit on the second line, so the title gets the full width
        }
        if (r.time) { const t = document.createElement('time'); t.textContent = r.time; side.append(t); }
        if (fan) a.style.animationDelay = `${Math.min(i, 10) * 35}ms`;
        a.classList.toggle('fan', !!fan);
        out.push(li);
        return out;
      }));
    },
  };
}
// Shared machinery: load (cached), refresh on a timer, redraw when sign-in changes.
export function runList(body, w, api, ui, { authKey, load, render }) {
  if (api.sample) { render(api.sample, { site: '' }, false); return null; }
  const d = w.data;
  let first = true;
  async function go(force = false) {
    const auth = await getAuth(authKey);
    if (!body.isConnected && !first) return;
    if (!auth) return ui.message('Not connected yet.', 'Connect', () => api.connect?.());
    const key = JSON.stringify(d);
    const hit = memo.get(w.id);
    if (hit && hit.key === key) { render(hit.items, auth, false); if (!force && Date.now() - hit.at < 60000) return; }
    ui.busy(true);
    try {
      const items = await load(auth, d);
      memo.set(w.id, { at: Date.now(), items, key });
      if (body.isConnected || first) render(items, auth, !hit);
    } catch (e) {
      if (body.isConnected || first) {
        if (e.status === 401 || e.status === 403) ui.message('The sign-in was refused. The token may have expired.', 'Reconnect', () => api.connect?.());
        else ui.message(e.message || 'Couldn’t load right now.', 'Try again', () => go(true));
      }
    } finally {
      ui.busy(false);
      first = false;
    }
  }
  const every = Math.max(5, d.every || 15) * 60000;
  const timer = setInterval(() => { if (!body.isConnected) return clearInterval(timer); go(true); }, every);
  const force = !!w._force; delete w._force;
  go(force);
  return go;
}
export const refreshEvery = (w) => ({ label: 'Refresh every', choice: [['5', '5m'], ['15', '15m'], ['30', '30m']], get: () => String(w.data.every || 15), set: (v) => { w.data.every = +v; } });
export function showHttpHint(input) {
  const hint = document.createElement('p');
  hint.className = 'wcn-hint';
  hint.textContent = 'This address uses HTTP. Your token travels unencrypted over the network.';
  input.after(hint);
  const update = () => {
    let url;
    try { url = new URL(input.value.trim()); } catch { /* incomplete address */ }
    hint.hidden = url?.protocol !== 'http:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  };
  input.addEventListener('input', update);
  update();
}
