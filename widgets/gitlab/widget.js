// GitLab: merge requests, issues and to-dos. The list itself is drawn by js/list-kit.js, shared with Jira.
// Sign-in details stay in this browser under 'gitlab:auth' (left out of backups), shared by every GitLab widget.
import { listShell, runList, ago, dueText, getAuth, esc, showHttpHint, setAuth, memo, refreshEvery } from '../../js/list-kit.js';
import { isOtherScheme } from '../../js/logic.js';

const I = {
  gitlab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="5.5" r="2.2"/><circle cx="6" cy="18.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M6 7.7v8.6M18 16.3V10a3 3 0 0 0-3-3h-4.5"/><path d="M12.5 4.8L10.3 7l2.2 2.2"/></svg>',
};
async function gl(auth, path) {
  const res = await fetch(`${auth.host}/api/v4${path}`, { headers: { 'PRIVATE-TOKEN': auth.token } });
  if (!res.ok) {
    const e = new Error(res.status === 404 ? 'Not found. Check the project path.' : `GitLab said ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return res.json();
}
const glHost = (s) => {
  s = String(s || '').trim() || 'https://gitlab.com';
  if (isOtherScheme(s)) return null; // javascript:, chrome:, …
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try { const u = new URL(s); return u.origin; } catch { return null; }
};
// "group/project", or a project URL → "group/project"
const glProject = (s, host) => {
  s = String(s || '').trim();
  if (!s) return '';
  try { if (/^https?:/i.test(s)) s = new URL(s).pathname; } catch { /* keep */ }
  const prefix = host ? host.replace(/^https?:\/\//, '') + '/' : '';
  const path = s.replace(/^\/+|\/+$/g, '').replace(/\/-\/.*$/, '');
  return prefix && path.startsWith(prefix) ? path.slice(prefix.length) : path;
};
const GL_VIEWS = [
  ['review', 'To review'], ['mine', 'My MRs'], ['assigned', 'Assigned MRs'],
  ['issues', 'Issues'], ['todos', 'To-dos'], ['pipelines', 'Pipelines'],
];
const TODO_WHY = {
  review_requested: 'Review requested', assigned: 'Assigned', mentioned: 'Mentioned', directly_addressed: 'Mentioned',
  approval_required: 'Approval needed', build_failed: 'Pipeline failed', marked: 'To-do', unmergeable: 'Can’t merge', merge_train_removed: 'Removed from train',
};
async function glLoad(auth, d) {
  const me = auth.user.username;
  const proj = glProject(d.project, auth.host);
  const base = proj ? `/projects/${encodeURIComponent(proj)}` : '';
  const q = new URLSearchParams({ state: 'opened', order_by: 'updated_at', sort: 'desc', per_page: '30' });
  if (d.labels?.trim()) q.set('labels', d.labels.trim());
  const view = d.view || 'review';
  if (view === 'pipelines') {
    if (!proj) { const e = new Error('Pick a project in settings to see its pipelines.'); e.needsProject = true; throw e; }
    const p = new URLSearchParams({ per_page: '20', order_by: 'updated_at', sort: 'desc' });
    if (d.branch?.trim()) p.set('ref', d.branch.trim());
    if (d.mineOnly) p.set('username', me);
    return (await gl(auth, `${base}/pipelines?${p}`)).map((x) => ({ kind: 'pipeline', ...x }));
  }
  if (view === 'todos') {
    const t = new URLSearchParams({ state: 'pending', per_page: '30' });
    if (proj) {
      const pj = await gl(auth, base);
      t.set('project_id', String(pj.id));
    }
    return (await gl(auth, `/todos?${t}`)).map((x) => ({ kind: 'todo', ...x }));
  }
  if (view === 'issues') {
    if (!proj) q.set('scope', 'all');
    q.set('assignee_username', me);
    return (await gl(auth, `${base}/issues?${q}`)).map((x) => ({ kind: 'issue', ...x }));
  }
  if (!proj) q.set('scope', 'all');
  if (view === 'review') q.set('reviewer_username', me);
  if (view === 'mine') q.set('author_username', me);
  if (view === 'assigned') q.set('assignee_username', me);
  if (d.hideDrafts) q.set('wip', 'no');
  return (await gl(auth, `${base}/merge_requests?${q}`)).map((x) => ({ kind: 'mr', ...x }));
}
function glRows(items, d) {
  const show = (k) => d[k] !== false;
  const projOf = (ref) => String(ref || '').replace(/[!#].*$/, '').split('/').pop();
  return items.map((x) => {
    if (x.kind === 'pipeline') {
      const ok = { success: 'ok', failed: 'bad', running: 'run', pending: 'wait', canceled: 'off', skipped: 'off', manual: 'wait', created: 'wait' }[x.status] || 'off';
      return {
        url: x.web_url, title: x.ref, ref: `#${x.id}`, sub: show('showAuthor') && x.user?.name ? x.user.name : '',
        time: show('showTime') ? ago(x.updated_at || x.created_at) : '',
        mark: { cls: 'pipe ' + ok, title: x.status },
        badges: [{ text: x.status, cls: 'st-' + ok }],
      };
    }
    if (x.kind === 'todo') {
      const t = x.target || {};
      return {
        url: x.target_url, title: t.title || x.body || 'To-do', ref: t.iid ? `${x.target_type === 'MergeRequest' ? '!' : '#'}${t.iid}` : '',
        sub: [show('showProject') && x.project?.name, show('showAuthor') && x.author?.name].filter(Boolean).join(' · '),
        time: show('showTime') ? ago(x.created_at) : '',
        mark: { cls: x.target_type === 'MergeRequest' ? 'mr' : 'issue', title: x.target_type },
        badges: [{ text: TODO_WHY[x.action_name] || x.action_name, cls: x.action_name === 'build_failed' ? 'st-bad' : 'st-info' }],
      };
    }
    const labels = show('showLabels') && x.labels?.length ? [{ text: x.labels[0] + (x.labels.length > 1 ? ` +${x.labels.length - 1}` : ''), cls: 'label', title: x.labels.join(', ') }] : [];
    if (x.kind === 'issue') {
      const due = dueText(x.due_date);
      return {
        url: x.web_url, title: x.title, ref: `#${x.iid}`,
        sub: [show('showProject') && projOf(x.references?.full), show('showAuthor') && x.author?.name, x.milestone?.title].filter(Boolean).join(' · '),
        time: show('showTime') ? ago(x.updated_at) : '',
        mark: { cls: 'issue', title: 'Issue' },
        badges: [due && { text: due.text, cls: due.late ? 'st-bad' : due.soon ? 'st-warn' : '' }, ...labels],
      };
    }
    return {
      url: x.web_url, title: x.title, ref: `!${x.iid}`,
      sub: [show('showProject') && projOf(x.references?.full), show('showAuthor') && x.author?.name].filter(Boolean).join(' · '),
      time: show('showTime') ? ago(x.updated_at) : '',
      mark: { cls: 'mr' + (x.draft ? ' draft' : ''), title: x.draft ? 'Draft merge request' : 'Merge request' },
      badges: [
        x.draft && { text: 'Draft', cls: 'st-off' },
        x.has_conflicts && { text: 'Conflicts', cls: 'st-bad' },
        x.user_notes_count && { text: `💬 ${x.user_notes_count}`, cls: '', title: `${x.user_notes_count} comments` },
        ...labels,
      ],
    };
  });
}

export default {
  name: 'GitLab',
  description: 'Merge requests waiting for your review, your own MRs, issues, to-dos and pipelines.',
  icon: I.gitlab,
  hideName: true,
  theme: {}, // its own look ("Default"): dark with an orange accent
  size: '4x2',
  sizes: ['2x4', '4x2', '4x4'],
  create: () => ({ view: 'review' }),
  mount(body, w, api) {
    const d = w.data;
    let go;
    const ui = listShell(body, {
      icon: I.gitlab,
      onRefresh: () => go?.(true),
    });
    ui.title((GL_VIEWS.find(([v]) => v === (d.view || 'review')) || GL_VIEWS[0])[1]);
    go = runList(body, w, api, ui, {
      authKey: 'gitlab:auth',
      load: async (auth, data) => {
        try { return await glLoad(auth, data); } catch (e) {
          if (e.needsProject) { ui.message(e.message, 'Settings', () => api.openSettings?.()); return []; }
          throw e;
        }
      },
      render: (items, _auth, fan) => {
        if (!items.length && (d.view === 'pipelines') && !glProject(d.project)) return;
        ui.rows(glRows(items, d), { fan, emptyText: {
          review: 'Nothing waiting for your review. 🎉', mine: 'You have no open merge requests.', assigned: 'No merge requests assigned to you.',
          issues: 'No open issues assigned to you.', todos: 'All caught up: no to-dos.', pipelines: 'No pipelines yet.',
        }[d.view || 'review'] });
      },
    });
  },
  connect: {
    title: 'Connect GitLab',
    render(box, w, { done, close }) {
      getAuth('gitlab:auth').then((auth) => {
        box.innerHTML = `
            <ol class="wcn-steps">
              <li>In GitLab, open <b>Preferences → Access tokens</b> and add a token with the <b>read_api</b> scope.</li>
              <li>Paste it below. For a company GitLab, change the address too.</li>
            </ol>
            <input class="w-input wcn-input tw-host" type="text" placeholder="https://gitlab.com" aria-label="GitLab address" spellcheck="false" autocapitalize="off">
            <input class="w-input wcn-input tw-token" type="password" placeholder="Personal access token" aria-label="Personal access token" autocomplete="off" style="margin-top:8px">
            <p class="wcn-hint">${auth ? `Connected as @${esc(auth.user.username)}. ` : ''}The token stays in this browser and isn’t included in backups.</p>
            <div class="wcn-actions">
              ${auth ? '<button type="button" class="btn danger-ghost wcn-off">Disconnect</button>' : ''}
              <span></span>
              <button type="button" class="btn ghost wcn-cancel">Cancel</button>
              <button type="button" class="btn primary wcn-go">${auth ? 'Save' : 'Connect'}</button>
            </div>`;
        const host = box.querySelector('.tw-host'), token = box.querySelector('.tw-token'), hint = box.querySelector('.wcn-hint'), go = box.querySelector('.wcn-go');
        host.value = auth?.host || 'https://gitlab.com';
        showHttpHint(host);
        setTimeout(() => token.focus(), 50);
        const submit = async () => {
          const h = glHost(host.value);
          const t = token.value.trim() || auth?.token;
          if (!h) { hint.textContent = 'That address doesn’t look right.'; hint.classList.add('err'); return; }
          if (!t) { hint.textContent = 'Paste your access token.'; hint.classList.add('err'); return; }
          go.disabled = true; go.textContent = 'Checking…';
          try {
            const user = await gl({ host: h, token: t }, '/user');
            await setAuth('gitlab:auth', { host: h, token: t, user: { username: user.username, name: user.name, id: user.id } });
            memo.clear();
            done();
          } catch (e) {
            go.disabled = false; go.textContent = auth ? 'Save' : 'Connect';
            hint.textContent = e.status === 401 ? 'GitLab didn’t accept that token. It needs the read_api scope.' : `Couldn’t reach GitLab: ${e.message}`;
            hint.classList.add('err');
          }
        };
        go.addEventListener('click', submit);
        token.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
        box.querySelector('.wcn-cancel').addEventListener('click', close);
        box.querySelector('.wcn-off')?.addEventListener('click', async () => { await setAuth('gitlab:auth', null); memo.clear(); done(); });
      });
    },
  },
  chips: (w) => [
    { label: 'Project', get: () => w.data.showProject !== false, set: (v) => { w.data.showProject = v; } },
    { label: 'Author', get: () => w.data.showAuthor !== false, set: (v) => { w.data.showAuthor = v; } },
    { label: 'Labels', get: () => w.data.showLabels !== false, set: (v) => { w.data.showLabels = v; } },
    { label: 'Time', get: () => w.data.showTime !== false, set: (v) => { w.data.showTime = v; } },
  ],
  settings: (w) => {
    const d = w.data, view = d.view || 'review';
    const mr = ['review', 'mine', 'assigned'].includes(view);
    return [
      { label: 'Show', choice: GL_VIEWS.slice(0, 3), redraw: true, get: () => (['review', 'mine', 'assigned'].includes(view) ? view : ''), set: (v) => { d.view = v; } },
      { label: 'Or', choice: GL_VIEWS.slice(3), redraw: true, get: () => (!mr ? view : ''), set: (v) => { d.view = v; } },
      {
        label: 'Project', text: true, placeholder: view === 'pipelines' ? 'group/project (needed)' : 'All projects',
        hint: 'A path like team/app, or paste the project’s link', get: () => d.project, set: (v) => { d.project = v; },
      },
      ...(view === 'pipelines' ? [
        { label: 'Branch', text: true, placeholder: 'All branches', get: () => d.branch, set: (v) => { d.branch = v; } },
        { label: 'Only pipelines I started', get: () => !!d.mineOnly, set: (v) => { d.mineOnly = v; } },
      ] : []),
      ...(view !== 'pipelines' && view !== 'todos' ? [{ label: 'Labels', text: true, placeholder: 'Any label', hint: 'Comma-separated, e.g. bug,frontend', get: () => d.labels, set: (v) => { d.labels = v; } }] : []),
      ...(mr ? [{ label: 'Hide drafts', get: () => !!d.hideDrafts, set: (v) => { d.hideDrafts = v; } }] : []),
      refreshEvery(w),
      {
        actions: [
          { label: 'Refresh now', run: () => { memo.delete(w.id); w._force = true; } },
          { label: 'Open GitLab', run: async () => { const a = await getAuth('gitlab:auth'); open(a?.host || 'https://gitlab.com', '_blank', 'noopener'); } },
        ],
      },
    ];
  },
};
