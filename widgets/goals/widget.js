// Goals: what you want to get done.
// Shared pieces come from js/widget-kit.js. Its look is in widget.css.
import { ymd, uid, esc, live, I, ico, act, ripple } from '../../js/widget-kit.js';

/** The first new tab of the day: finished goals go, or start again. Says whether it changed anything. */
export function newDay(d) {
  if (d.day === ymd()) return false;
  if (d.morning === 'clear') d.list = d.list.filter((x) => !x.ok);
  if (d.morning === 'again') for (const x of d.list) x.ok = false;
  d.day = ymd();
  return true;
}

export default {
  name: 'Goals',
  description: 'What you want to get done. Add as many as you like.',
  icon: ico('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>'),
  theme: {}, size: '2x2', sizes: ['2x2', '2x4', '4x2', '4x4'],
  create: () => ({ list: [], morning: 'clear', day: ymd() }),
  mount(body, w, api) {
    const d = w.data, S = w.size;
    let adding = false;
    d.list ||= [];
    if (newDay(d)) api.save();
    d.list.sort((a, b) => !!a.ok - !!b.ok); // finished ones start at the bottom, but don't jump there when ticked
    const v = live(body, w, api, () => {
      const left = d.list.filter((x) => !x.ok).length;
      const rows = d.list.map((x) => `<div class="dw-r dw-goal ${x.ok ? 'ok' : ''}" data-k="${x.id}"><button type="button" role="checkbox" aria-checked="${!!x.ok}" aria-label="Done" data-a="done" data-id="${x.id}"><i>${I.check}</i></button><form data-f="set" data-id="${x.id}" data-blank><input data-commit name="t" value="${esc(x.t)}" maxlength="80" autocomplete="off" aria-label="Goal"></form><button type="button" class="dw-del" data-a="del" data-id="${x.id}" aria-label="Remove ${esc(x.t)}">${I.x}</button></div>`).join('');
      const blank = adding || !d.list.length ? `<div class="dw-r dw-goal dw-new"><button type="button" tabindex="-1" aria-hidden="true"><i></i></button><form data-f="add"><input name="t" maxlength="80" autocomplete="off" placeholder="${d.list.length ? 'Next goal' : 'Your first goal'}" aria-label="New goal"></form></div>` : '';
      const count = d.list.length && !S.startsWith('2x2') ? `<small>${left ? `${left} to go` : 'All done'}</small>` : '';
      return `<div class="dw-top"><span class="dw-t">Goals${count}</span>${act('add', 'plus', 'Add a goal')}</div><div class="dw-list"><div class="dw-rows">${rows}</div>${blank}</div>`;
    }, {
      done: (b) => { const x = d.list.find((g) => g.id === b.dataset.id); x.ok = !x.ok; if (x.ok && d.list.every((g) => g.ok)) ripple(b, ['#fff', '#fff']); },
      del: (b) => { d.list = d.list.filter((g) => g.id !== b.dataset.id); },
      set: (text, f) => { if (!text) d.list = d.list.filter((g) => g.id !== f.dataset.id); else d.list.find((g) => g.id === f.dataset.id).t = text; },
      add: (x) => {
        if (typeof x === 'string') { d.list.push({ id: uid(), t: x, ok: false }); adding = true; } else adding = true;
        setTimeout(() => { const box = v.root.querySelector('.dw-list'); box.scrollTop = box.scrollHeight; v.root.querySelector('.dw-new input')?.focus({ preventScroll: true }); }, 0);
      },
    });
    // Leaving the new line keeps what was typed, and puts the line away when it's empty.
    v.root.addEventListener('focusout', (e) => {
      if (!e.target.closest('.dw-new') || !v.root.isConnected) return;
      const t = e.target.value.trim();
      e.target.value = '';
      if (t) { d.list.push({ id: uid(), t, ok: false }); api.save(); }
      adding = false;
      setTimeout(() => { if (v.root.isConnected && !v.root.querySelector('.dw-new input:focus')) v.draw(); }, 0);
    });
    v.root.addEventListener('keydown', (e) => {
      if (e.target.matches('.dw-new input') && (e.key === 'Escape' || (e.key === 'Enter' && !e.target.value.trim()))) { e.target.value = ''; e.target.blur(); }
      else if (e.key === 'Enter' && e.target.matches('.dw-goal input[data-commit]')) setTimeout(() => e.target.blur(), 0);
    });
  },
  settings: (w) => [
    { label: 'Finished goals, next day', choice: [['clear', 'Clear'], ['again', 'Untick'], ['keep', 'Keep']], get: () => w.data.morning || 'clear', set: (v) => { w.data.morning = v; } },
  ],
};
