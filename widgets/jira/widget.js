// Jira: your issues. The list itself is drawn by js/list-kit.js, shared with GitLab.
// Sign-in details stay in this browser under 'jira:auth' (left out of backups), shared by every Jira widget.
import { listShell, getAuth, runList, dueText, ago, esc, showHttpHint, setAuth, memo, refreshEvery } from '../../js/list-kit.js';
import { isOtherScheme } from '../../js/logic.js';

const I = {
  jira: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="3"/><path d="M9 4v16M3.5 9.5H9"/><path d="M12 9.5h5M12 13h5M12 16.5h3"/></svg>',
};
const JIRA_VIEWS = [
  ['mine', 'My issues'], ['sprint', 'My sprint'], ['team', 'Team sprint'],
  ['reported', 'Reported'], ['watching', 'Watching'], ['jql', 'Custom'],
];
async function jira(auth, path) {
  const res = await fetch(auth.site + path, {
    headers: { Authorization: 'Basic ' + btoa(`${auth.email}:${auth.token}`), Accept: 'application/json', 'X-Atlassian-Token': 'no-check' },
  });
  if (!res.ok) {
    let msg = `Jira said ${res.status}`;
    try { const j = await res.json(); msg = j.errorMessages?.[0] || msg; } catch { /* keep */ }
    const e = new Error(msg);
    e.status = res.status;
    throw e;
  }
  return res.json();
}
function jiraJql(d) {
  const view = d.view || 'mine';
  const base = {
    mine: 'assignee = currentUser()',
    sprint: 'assignee = currentUser() AND sprint in openSprints()',
    team: 'sprint in openSprints()',
    reported: 'reporter = currentUser()',
    watching: 'watcher = currentUser()',
    jql: (d.jql || '').trim() || 'assignee = currentUser()',
  }[view];
  // A custom query keeps its own ORDER BY; we add filters in front of it.
  let [where, order] = base.split(/\s+ORDER\s+BY\s+/i);
  const parts = [`(${where})`];
  const keys = String(d.projects || '').split(/[,\s]+/).map((k) => k.trim().toUpperCase()).filter((k) => /^[A-Z][A-Z0-9_]+$/.test(k));
  if (keys.length) parts.push(`project in (${keys.join(', ')})`);
  if (d.hideDone !== false) parts.push('statusCategory != Done');
  order = order || { updated: 'updated DESC', priority: 'priority DESC, updated DESC', due: 'duedate ASC, updated DESC' }[d.sort || 'updated'];
  return `${parts.join(' AND ')} ORDER BY ${order}`;
}
async function jiraLoad(auth, d) {
  const q = new URLSearchParams({
    jql: jiraJql(d), maxResults: '30',
    fields: 'summary,status,priority,issuetype,duedate,assignee,updated,project',
  });
  const r = await jira(auth, `/rest/api/3/search/jql?${q}`);
  return r.issues || [];
}
function jiraRows(issues, d, auth) {
  const show = (k) => d[k] !== false;
  const CAT = { new: ['To do', 'todo'], indeterminate: ['In progress', 'doing'], done: ['Done', 'done'] };
  const order = { new: 0, indeterminate: 1, done: 2 };
  let list = issues;
  if (d.group) list = [...issues].sort((a, b) => (order[a.fields.status?.statusCategory?.key] ?? 1) - (order[b.fields.status?.statusCategory?.key] ?? 1));
  return list.map((it) => {
    const f = it.fields || {};
    const cat = f.status?.statusCategory?.key || 'new';
    const type = (f.issuetype?.name || 'Task').toLowerCase();
    const typeCls = /bug/.test(type) ? 'bug' : /story/.test(type) ? 'story' : /epic/.test(type) ? 'epic' : /sub/.test(type) ? 'subtask' : 'task';
    const pr = (f.priority?.name || '').toLowerCase();
    const prCls = /highest|blocker|critical/.test(pr) ? 'p-top' : /high/.test(pr) ? 'p-high' : /lowest|trivial/.test(pr) ? 'p-min' : /low|minor/.test(pr) ? 'p-low' : 'p-mid';
    const due = show('showDue') ? dueText(f.duedate) : null;
    return {
      url: `${auth.site}/browse/${it.key}`,
      title: f.summary || it.key,
      ref: it.key,
      sub: [show('showAssignee') && (d.view === 'team' || d.view === 'watching' || d.view === 'reported' || d.view === 'jql') && (f.assignee?.displayName || 'Unassigned')].filter(Boolean).join(''),
      time: ago(f.updated),
      group: d.group ? CAT[cat]?.[0] : null,
      mark: { cls: 'jt ' + typeCls, title: f.issuetype?.name || 'Issue' },
      badges: [
        show('showPriority') && f.priority && { text: ' ', cls: 'prio ' + prCls, title: `Priority: ${f.priority.name}` },
        due && { text: due.text, cls: due.late ? 'st-bad' : due.soon ? 'st-warn' : '' },
        show('showStatus') && { text: f.status?.name, cls: 'lozenge ' + (CAT[cat]?.[1] || 'todo') },
      ],
    };
  });
}

export default {
  name: 'Jira',
  description: 'Your issues, your sprint or the team’s sprint, with status, priority and due dates.',
  icon: I.jira,
  hideName: true,
  theme: {}, // its own look ("Default"): white with Jira blue
  size: '4x2',
  sizes: ['2x4', '4x2', '4x4'],
  create: () => ({ view: 'mine', hideDone: true }),
  mount(body, w, api) {
    const d = w.data;
    let go;
    const ui = listShell(body, {
      icon: I.jira,
      onRefresh: () => go?.(true),
      createLabel: 'Create issue',
      onCreate: async () => { const a = await getAuth('jira:auth'); if (a) open(`${a.site}/secure/CreateIssue!default.jspa`, '_blank', 'noopener'); else api.connect?.(); },
    });
    ui.title((JIRA_VIEWS.find(([v]) => v === (d.view || 'mine')) || JIRA_VIEWS[0])[1]);
    go = runList(body, w, api, ui, {
      authKey: 'jira:auth',
      load: jiraLoad,
      render: (items, auth, fan) => ui.rows(jiraRows(items, d, auth), { fan, emptyText: d.hideDone !== false ? 'Nothing open here. 🎉' : 'No issues found.' }),
    });
  },
  connect: {
    title: 'Connect Jira',
    render(box, w, { done, close }) {
      getAuth('jira:auth').then((auth) => {
        box.innerHTML = `
            <ol class="wcn-steps">
              <li>Your Jira address, like <b>your-team.atlassian.net</b>.</li>
              <li>The email you sign in to Jira with.</li>
              <li>An API token from <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noopener">id.atlassian.com → Security → API tokens</a>.</li>
            </ol>
            <input class="w-input wcn-input tw-site" type="text" placeholder="your-team.atlassian.net" aria-label="Jira address" spellcheck="false" autocapitalize="off">
            <input class="w-input wcn-input tw-email" type="email" placeholder="you@company.com" aria-label="Email" style="margin-top:8px">
            <input class="w-input wcn-input tw-token" type="password" placeholder="API token" aria-label="API token" autocomplete="off" style="margin-top:8px">
            <p class="wcn-hint">${auth ? `Connected as ${esc(auth.me.displayName)}. ` : ''}The token stays in this browser and isn’t included in backups.</p>
            <div class="wcn-actions">
              ${auth ? '<button type="button" class="btn danger-ghost wcn-off">Disconnect</button>' : ''}
              <span></span>
              <button type="button" class="btn ghost wcn-cancel">Cancel</button>
              <button type="button" class="btn primary wcn-go">${auth ? 'Save' : 'Connect'}</button>
            </div>`;
        const site = box.querySelector('.tw-site'), email = box.querySelector('.tw-email'), token = box.querySelector('.tw-token');
        const hint = box.querySelector('.wcn-hint'), go = box.querySelector('.wcn-go');
        site.value = auth?.site?.replace(/^https:\/\//, '') || '';
        showHttpHint(site);
        email.value = auth?.email || '';
        setTimeout(() => (auth ? token : site).focus(), 50);
        const submit = async () => {
          let s = site.value.trim();
          const otherScheme = isOtherScheme(s); // javascript:, chrome:, …
          if (s && !/^https?:\/\//i.test(s)) s = 'https://' + s;
          let origin = null;
          if (!otherScheme) try { origin = new URL(s).origin; } catch { /* below */ }
          const e = email.value.trim(), t = token.value.trim() || auth?.token;
          const fail = (m) => { hint.textContent = m; hint.classList.add('err'); };
          if (!origin) return fail('Add your Jira address.');
          if (!e.includes('@')) return fail('Add the email you use for Jira.');
          if (!t) return fail('Paste your API token.');
          go.disabled = true; go.textContent = 'Checking…';
          try {
            const me = await jira({ site: origin, email: e, token: t }, '/rest/api/3/myself');
            await setAuth('jira:auth', { site: origin, email: e, token: t, me: { accountId: me.accountId, displayName: me.displayName } });
            memo.clear();
            done();
          } catch (err) {
            go.disabled = false; go.textContent = auth ? 'Save' : 'Connect';
            fail(err.status === 401 ? 'Jira didn’t accept that email and token.' : `Couldn’t reach Jira: ${err.message}`);
          }
        };
        go.addEventListener('click', submit);
        token.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submit(); });
        box.querySelector('.wcn-cancel').addEventListener('click', close);
        box.querySelector('.wcn-off')?.addEventListener('click', async () => { await setAuth('jira:auth', null); memo.clear(); done(); });
      });
    },
  },
  chips: (w) => [
    { label: 'Status', get: () => w.data.showStatus !== false, set: (v) => { w.data.showStatus = v; } },
    { label: 'Priority', get: () => w.data.showPriority !== false, set: (v) => { w.data.showPriority = v; } },
    { label: 'Due date', get: () => w.data.showDue !== false, set: (v) => { w.data.showDue = v; } },
    { label: 'Assignee', title: 'Who has it (useful in the team’s sprint)', get: () => w.data.showAssignee !== false, set: (v) => { w.data.showAssignee = v; } },
  ],
  settings: (w) => {
    const d = w.data, view = d.view || 'mine';
    return [
      { label: 'Show', choice: JIRA_VIEWS.slice(0, 3), redraw: true, get: () => (JIRA_VIEWS.slice(0, 3).some(([v]) => v === view) ? view : ''), set: (v) => { d.view = v; } },
      { label: 'Or', choice: JIRA_VIEWS.slice(3), redraw: true, get: () => (JIRA_VIEWS.slice(3).some(([v]) => v === view) ? view : ''), set: (v) => { d.view = v; } },
      ...(view === 'jql' ? [{ label: 'JQL', text: true, placeholder: 'project = APP AND labels = ui', hint: 'Any Jira search. Leave out ORDER BY to use Sort below.', get: () => d.jql, set: (v) => { d.jql = v; } }] : []),
      { label: 'Projects', text: true, placeholder: 'All projects', hint: 'Project keys, comma-separated, e.g. APP, WEB', get: () => d.projects, set: (v) => { d.projects = v; } },
      { label: 'Sort', choice: [['updated', 'Updated'], ['priority', 'Priority'], ['due', 'Due']], get: () => d.sort || 'updated', set: (v) => { d.sort = v; } },
      { label: 'Hide done issues', get: () => d.hideDone !== false, set: (v) => { d.hideDone = v; } },
      { label: 'Group by status', hint: 'To do, In progress, Done', get: () => !!d.group, set: (v) => { d.group = v; } },
      refreshEvery(w),
      {
        actions: [
          { label: 'Refresh now', run: () => { memo.delete(w.id); w._force = true; } },
          { label: 'Open Jira', run: async () => { const a = await getAuth('jira:auth'); if (a) open(`${a.site}/jira/your-work`, '_blank', 'noopener'); } },
        ],
      },
    ];
  },
};
