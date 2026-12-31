// Scripts: what you're writing, sorted into ideas and the ones you're writing. The same scripts as in the Scripts app (js/scripts.js).
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { esc, live, ico, act, list } from '../../js/widget-kit.js';
import { saying } from '../../js/content-core.js';
import { GROUPS, OPEN_GROUPS, inGroup, mainOf } from '../../js/scripts-core.js';
import { scripts, nameIt, loadScripts, watchScripts } from '../../js/scripts-store.js';
import { openScripts } from '../../js/scripts.js';

export default {
  name: 'Scripts',
  description: 'What you’ll say in your videos and posts, sorted into ideas and the ones you’re writing.',
  icon: ico('<rect x="4.500" y="3.500" width="15" height="17" rx="3"/><path d="M4.500 8.500h15M9 3.500l-2 5M14.500 3.500l-2 5M8.500 12.500h7M8.500 16h4.500"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ show: '' }),
  mount(body, w, api) {
    const S = w.size, d = w.data;
    const all = () => api.sample || scripts.get()?.list || [];
    const row = (s) => { const t = saying(mainOf(s).t); return `<button type="button" class="dw-r sw-r" data-k="${s.id}" data-a="open" data-id="${s.id}" title="${esc(`Open “${api.sample ? s.title : nameIt(s)}”`)}"><i style="--c:${s.c}"></i><b>${esc(api.sample ? s.title : nameIt(s))}</b>${S === '2x2' ? '' : `<span>${t.words ? t.time : ''}</span>`}</button>`; };
    const v = live(body, w, api, () => {
      const l = all(), show = GROUPS.some(([k]) => k === d.show) ? d.show : '', parts = (show ? GROUPS.filter(([k]) => k === show) : OPEN_GROUPS).map(([k, name]) => [k, name, inGroup(l, k)]);
      const top = (name) => `<div class="dw-top"><button type="button" class="dw-t" data-a="all">${name}</button>${act('add', 'plus', 'New script')}</div>`;
      const next = parts.flatMap(([, , x]) => x);
      const none = `<div class="dw-none"><p>${l.length ? 'Nothing here right now' : 'Write your first script'}</p></div>`;
      if (S === '4x2') { // how many of each at the left, the ones to work on at the right
        return `<div class="dw-two sw-two"><div>${top('Scripts')}<div class="dw-gap"></div><div class="sw-sum">${OPEN_GROUPS.map(([k, name]) => `<button type="button" data-a="group" data-v="${k}"><b>${inGroup(l, k).length}</b><span>${name}</span></button>`).join('')}</div></div><div>${next.length ? list(next.map(row).join('')) : none}</div></div>`;
      }
      if (S === '2x2') { return `${top('Scripts')}${next.length ? list(next.map(row).join('')) : none}`; }
      const rows = parts.filter(([, , x]) => x.length).map(([k, name, x]) => `<div class="sw-h" data-k="h${k}"><b>${name}</b><span>${x.length}</span></div>${x.map(row).join('')}`).join('');
      return `${top('Scripts')}${rows ? list(rows) : none}`;
    }, {
      open: (b) => { if (!api.sample) openScripts(b.dataset.id); return false; },
      group: (b) => { if (!api.sample) openScripts(null, { group: b.dataset.v }); return false; },
      all: () => { if (!api.sample) openScripts(); return false; },
      add: () => { if (!api.sample) openScripts(null, { create: true }); return false; },
    });
    if (api.sample) return;
    const stop = watchScripts(() => { if (body.isConnected) v.draw(); else stop(); });
    loadScripts().then(() => v.draw());
  },
  settings: (w) => [
    { label: 'Show', choice: [['', 'All'], ['draft', 'Ideas'], ['ready', 'Writing'], ['done', 'Done']], get: () => w.data.show || '', set: (v) => { w.data.show = v; } },
    { actions: [{ label: 'New script', run: () => { openScripts(null, { create: true }); } }, { label: 'Open Scripts', run: () => { openScripts(); } }] },
  ],
};
