// Quick copy: the things you type again and again, one tap away.
import { esc, uid, live, ico } from '../../js/widget-kit.js';

const MAX = 8;
const PEN = ico('<path d="M4.5 19.500l1-4L16.2 4.800a1.8 1.8 0 0 1 2.5 0l.5.5a1.8 1.8 0 0 1 0 2.500L8.5 18.500z"/>');
const BIN = ico('<path d="M4.5 7h15M9.5 7V5.200c0-.7.5-1.2 1.200-1.200h2.600c.7 0 1.200.5 1.2 1.200V7M6.5 7l.8 11.200c.1 1 .8 1.8 1.8 1.800h5.800c1 0 1.700-.8 1.800-1.800L17.5 7"/>');
const TICK = ico('<path d="M5 12.500l4.5 4.500L19 7.5"/>');
const NEXT = ico('<path d="M5 12h14M13 6l6 6-6 6"/>');

export default {
  name: 'Quick copy',
  description: 'Your email, address or anything you type often. Tap one and it’s copied.',
  icon: ico('<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.5a2 2 0 0 0-2-2H6A2.5 2.5 0 0 0 3.5 6v7.500a2 2 0 0 0 2 2"/>'),
  theme: {}, size: '4x2', sizes: ['2x2', '4x2', '4x4'],
  create: () => ({ list: [] }),
  mount(body, w, api) {
    const d = w.data, small = w.size === '2x2';
    let hit = null, bad = null, timer = 0;
    let name = ''; // typed for a new one that still needs what it copies
    let editing = null; // the id of the one being changed
    d.list ||= [];

    const row = (x) => {
      const n = esc(x.name), id = `data-id="${esc(x.id)}"`;
      if (editing === x.id) {
        return `<form class="cp cp-edit" data-k="${esc(x.id)}" data-f="save" data-blank data-nodrag>
          <div class="cp-b"><input name="n" maxlength="40" autocomplete="off" spellcheck="false" value="${n}" placeholder="Name" aria-label="Name"><input name="t" maxlength="400" autocomplete="off" spellcheck="false" value="${esc(x.v)}" placeholder="What to copy" aria-label="What to copy"></div>
          <button type="button" class="cp-rm" data-a="remove" ${id} title="Remove" aria-label="Remove ${n}">${BIN}</button><button type="submit" class="cp-go" title="Save" aria-label="Save">${TICK}</button></form>`;
      }
      const ok = hit === x.id, no = bad === x.id;
      return `<div class="cp ${ok ? 'ok' : no ? 'no' : ''}" data-k="${esc(x.id)}">
        <button type="button" class="cp-b" data-a="${x.v ? 'copy' : 'edit'}" ${id} title="${esc(x.v)}" aria-label="${ok ? 'Copied' : x.v ? 'Copy' : 'Edit'} ${n}"><span>${n}</span><b>${esc(x.v) || 'Nothing to copy yet'}</b><em>${ok ? TICK : no ? 'Couldn’t copy' : ''}</em></button>
        <button type="button" class="cp-pen" data-a="edit" ${id} title="Edit or remove" aria-label="Edit or remove ${n}">${PEN}</button></div>`;
    };
    const none = () => `<div class="cp-none"><b>${small ? 'Type it once.' : 'Type it once,<br>copy it forever.'}</b><p>${name ? (small ? 'Now what to copy.' : 'Now type or paste what to copy.') : small ? 'Start with a name.' : 'Start with a name, then add what to copy.'}</p></div>`;
    const adder = () => (d.list.length < MAX
      ? `<form class="cp-new ${name ? 'on' : ''}" data-f="add"><span>${esc(name)}</span><input name="t" maxlength="${name ? 400 : 40}" autocomplete="off" placeholder="${name ? 'What to copy' : small ? 'Add a name' : 'Add a name, like Phone'}" aria-label="${name ? `What ${esc(name)} copies` : 'Name of something to copy'}"><button type="submit" class="cp-go" title="${name ? 'Save' : 'Next'}" aria-label="${name ? 'Save' : 'Next'}">${name ? TICK : NEXT}</button></form>`
      : `<p class="cp-full">${small ? 'Full. Remove one first.' : `That’s all ${MAX}. Remove one to add another.`}</p>`);

    const v = live(body, w, api, () => (d.list.length ? `<div class="dw-list cp-list"><div class="cps">${d.list.map(row).join('')}</div></div>` : none()) + adder(), {
      add: (text) => { // the name first, then what it copies
        if (!name) { name = text; return; }
        if (d.list.length < MAX) d.list.push({ id: uid(), name, v: text });
        name = '';
        setTimeout(() => { const box = v.root.querySelector('.cp-list'); if (box) box.scrollTop = box.scrollHeight; }, 0);
      },
      copy: (b) => {
        const x = d.list.find((q) => q.id === b.dataset.id); if (!x) return false;
        const done = (ok) => { hit = ok ? x.id : null; bad = ok ? null : x.id; clearTimeout(timer); timer = setTimeout(() => { hit = bad = null; v.draw(); }, 1500); v.draw(); };
        navigator.clipboard.writeText(x.v).then(() => done(true), () => done(false));
        return false;
      },
      edit: (b) => {
        editing = b.dataset.id; v.draw();
        const f = v.root.querySelector('.cp-edit'), i = f?.elements.t;
        f?.scrollIntoView({ block: 'nearest' });
        i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); // ready to type or backspace
        document.addEventListener('click', away, true);
        return false;
      },
      save: (text, f) => { keep(f); },
      remove: (b) => { d.list = d.list.filter((q) => q.id !== b.dataset.id); close(); },
    }, { every: 0 });

    function close() { editing = null; document.removeEventListener('click', away, true); }
    function keep(f) { // an emptied box keeps what it had
      const x = d.list.find((q) => q.id === editing);
      if (x) { x.name = f.elements.n.value.trim() || x.name; x.v = f.elements.t.value.trim() || x.v; }
      close();
    }
    function away(e) { // clicking anywhere else saves the change
      const f = v.root.querySelector('.cp-edit');
      if (!f || !v.root.isConnected) return close();
      if (f.contains(e.target)) return;
      keep(f); api.save(); v.draw();
    }
    v.root.addEventListener('click', (e) => { if (e.target.closest('.cp-new .cp-go')) v.root.querySelector('.cp-new input')?.focus(); }); // on to the next box
    v.root.addEventListener('keydown', (e) => {
      const i = e.target;
      if (e.key === 'Escape' && i.closest('.cp-edit')) { e.preventDefault(); e.stopPropagation(); close(); v.draw(); return; }
      if (!i.matches('.cp-new input')) return;
      if (e.key === 'Escape') { e.stopPropagation(); i.value = name = ''; v.draw(); i.blur(); }
      if (e.key === 'Backspace' && name && !i.value) { e.preventDefault(); const was = name; name = ''; v.draw(); i.value = was; } // back to the name
    });
  },
};
