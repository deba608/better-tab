import { inertHtml } from '../../js/logic.js';
import { nextFrame } from '../../js/motion.js';
// GitHub contributions: the green squares.

const I = {
  gh: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="4" width="4" height="4" rx="1.2" opacity=".35"/><rect x="10" y="4" width="4" height="4" rx="1.2"/><rect x="17" y="4" width="4" height="4" rx="1.2" opacity=".6"/><rect x="3" y="10" width="4" height="4" rx="1.2"/><rect x="10" y="10" width="4" height="4" rx="1.2" opacity=".35"/><rect x="17" y="10" width="4" height="4" rx="1.2"/><rect x="3" y="16" width="4" height="4" rx="1.2" opacity=".6"/><rect x="10" y="16" width="4" height="4" rx="1.2"/><rect x="17" y="16" width="4" height="4" rx="1.2" opacity=".35"/></svg>',
};
// Read from github.com/users/<name>/contributions, the same public page the profile shows.
// Cached for 30 minutes per name so every new tab doesn't ask GitHub again.
const GH_TTL = 30 * 60 * 1000;
async function loadContrib(user, force = false) {
  const key = 'gh:' + user.toLowerCase();
  if (!force) {
    try { const hit = JSON.parse(localStorage.getItem(key)); if (hit && Date.now() - hit.at < GH_TTL) return hit; } catch { /* no cache */ }
  }
  const r = await fetch(`https://github.com/users/${encodeURIComponent(user)}/contributions`, { credentials: 'omit' });
  if (r.status === 404) throw new Error('No GitHub user with that name.');
  if (!r.ok) throw new Error('Couldn’t reach GitHub.');
  const doc = new DOMParser().parseFromString(inertHtml(await r.text()), 'text/html');
  const days = [...doc.querySelectorAll('[data-date][data-level]')]
    .map((td) => ({ date: td.getAttribute('data-date'), level: +td.getAttribute('data-level') || 0 }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!days.length) throw new Error('Couldn’t read that contribution graph.');
  const total = +((doc.querySelector('h2')?.textContent || '').replace(/[^\d]/g, '')) || 0;
  const data = { at: Date.now(), user, days, total };
  try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* full */ }
  return data;
}
function contribStreak(days) {
  let i = days.length - 1;
  if (i >= 0 && !days[i].level) i--; // today can still be empty
  let n = 0;
  for (; i >= 0 && days[i].level; i--) n++;
  return n;
}

export default {
  name: 'GitHub contributions',
  description: 'Your contribution graph, total for the year and current streak.',
  icon: I.gh,
  hideName: true,
  theme: {}, // its own look ("Default"): white
  size: '4x2',
  sizes: ['4x2'],
  create: () => ({}),
  mount(body, w, api) {
    const d = w.data;
    if (!d.user) {
      body.innerHTML = `<div class="gh-setup"><span class="gh-logo">${I.gh}</span><p>Your contribution graph, right on your new tab.</p><button type="button">Connect GitHub</button></div>`;
      body.querySelector('button').addEventListener('click', () => api.connect?.());
      return;
    }
    body.innerHTML = `<div class="gh"><div class="gh-head"><b class="gh-total">–</b><span>contributions in the last year</span></div><div class="gh-grid" aria-hidden="true"></div><div class="gh-foot"><a class="gh-user" target="_blank" rel="noreferrer"></a><span class="gh-streak"><b>–</b> day streak</span></div></div>`;
    const grid = body.querySelector('.gh-grid'), user = body.querySelector('.gh-user');
    user.textContent = '@' + d.user;
    user.href = `https://github.com/${encodeURIComponent(d.user)}`;
    body.querySelector('.gh-foot').hidden = d.showUser === false && d.showStreak === false;
    user.hidden = d.showUser === false;
    body.querySelector('.gh-streak').hidden = d.showStreak === false;
    let data = null;
    // As many weeks as fit across, newest on the right; one column per week, Sunday at the top.
    function draw() {
      if (!data) return;
      const h = grid.clientHeight, wd = grid.clientWidth;
      if (!h || !wd) return;
      const gap = Math.max(2, Math.round(h * 0.035));
      const cell = (h - gap * 6) / 7;
      const weeks = Math.max(1, Math.floor((wd + gap) / (cell + gap)));
      const last = data.days[data.days.length - 1];
      const lastDow = new Date(last.date + 'T00:00').getDay();
      const n = (weeks - 1) * 7 + lastDow + 1;
      const shown = data.days.slice(-n);
      grid.style.setProperty('--cell', cell + 'px');
      grid.style.setProperty('--gap', gap + 'px');
      grid.style.gridTemplateColumns = `repeat(${weeks}, var(--cell))`;
      grid.innerHTML = shown.map((x) => `<i class="l${Math.min(4, x.level)}" title="${x.date}"></i>`).join('');
    }
    function paint() {
      body.querySelector('.gh-total').textContent = data.total.toLocaleString();
      body.querySelector('.gh-streak b').textContent = contribStreak(data.days);
      draw();
    }
    new ResizeObserver(nextFrame(draw)).observe(grid);
    const force = !!w._force; delete w._force;
    (api.sample ? Promise.resolve(api.sample) : loadContrib(d.user, force)).then((got) => { if (body.isConnected) { data = got; paint(); } })
      .catch((e) => {
        if (!body.isConnected) return;
        body.innerHTML = `<div class="gh-setup"><p></p><button type="button">Check username</button></div>`;
        body.querySelector('p').textContent = e.message;
        body.querySelector('button').addEventListener('click', () => api.connect?.());
      });
  },
  connect: {
    title: 'Connect GitHub',
    render(box, w, { done, close }) {
      const d = w.data;
      box.innerHTML = `
          <ol class="wcn-steps">
            <li>Type your GitHub username, the name after <b>github.com/</b>.</li>
            <li>Press Show. No sign-in needed: it reads your public contribution graph.</li>
          </ol>
          <input class="w-input wcn-input" type="text" placeholder="username" aria-label="GitHub username" spellcheck="false" autocapitalize="off">
          <p class="wcn-hint">Private contributions count only if “Private contributions” is turned on in your GitHub profile settings.</p>
          <div class="wcn-actions">
            ${d.user ? '<button type="button" class="btn danger-ghost wcn-off">Disconnect</button>' : ''}
            <span></span>
            <button type="button" class="btn ghost wcn-cancel">Cancel</button>
            <button type="button" class="btn primary wcn-go">Show</button>
          </div>`;
      const input = box.querySelector('input'), hint = box.querySelector('.wcn-hint'), go = box.querySelector('.wcn-go');
      input.value = d.user || '';
      setTimeout(() => input.focus(), 50);
      const submit = async () => {
        const name = input.value.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//i, '').split(/[/?#]/)[0];
        if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(name)) { hint.textContent = 'That doesn’t look like a GitHub username.'; hint.classList.add('err'); return; }
        go.disabled = true; go.textContent = 'Checking…';
        try { await loadContrib(name, true); } catch (e) {
          go.disabled = false; go.textContent = 'Show';
          hint.textContent = e.message; hint.classList.add('err');
          return;
        }
        d.user = name;
        done();
      };
      go.addEventListener('click', submit);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
      box.querySelector('.wcn-cancel').addEventListener('click', close);
      box.querySelector('.wcn-off')?.addEventListener('click', () => { delete d.user; done(); });
    },
  },
  chips: (w) => [
    { label: 'Username', get: () => w.data.showUser !== false, set: (v) => { w.data.showUser = v; } },
    { label: 'Streak', get: () => w.data.showStreak !== false, set: (v) => { w.data.showStreak = v; } },
  ],
  settings: (w) => [
    {
      actions: [
        { label: 'Refresh now', disabled: () => !w.data.user, run: () => { w._force = true; } },
        { label: 'Open profile', disabled: () => !w.data.user, run: () => { open(`https://github.com/${encodeURIComponent(w.data.user)}`, '_blank', 'noopener'); } },
      ],
    },
  ],
};
