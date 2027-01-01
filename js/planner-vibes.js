// A day's style in Content (called vibe in the code and in what's saved): funny, creative, tech… Yours are saved once and picked per day (`vibes` and `days` in `content`).
import { esc, uid, I } from './widget-kit.js';
import { content } from './plan-store.js';
import { openPop, closePop } from './todo-pop.js';
import { M } from './planner-menu.js';
import { colorsIn } from './planner-core.js';
import { nextVibe } from './content-core.js';

export const vibeOf = (day) => { const c = content.get(), id = c.days[day]; return id && c.vibes.find((v) => v.id === id); };
export const vibeStyle = (v) => `--c:${v.c}${v.c === '#7a7bb8' ? ';--t:#fff' : ''}`;
/** The day's vibe as a button that opens the picker; without one it says `empty`. */
export const vibeButton = (day, name, empty) => { const v = vibeOf(day); return `<button type="button" class="vibe${v ? '' : ' no'}" data-a="vibe" data-day="${day}"${v ? ` style="${vibeStyle(v)}"` : ''} aria-haspopup="true" aria-label="${v ? `Style: ${esc(v.name)}` : 'Pick a style'}, ${esc(name)}" title="${v ? esc(v.name) : 'Pick a style'}"><span>${v ? esc(v.name) : empty}</span></button>`; };

const set = (day, id) => content.change((d) => { if (id) d.days[day] = id; else delete d.days[day]; });

export function pickVibe(anchor, day, toast) {
  openPop(anchor, 'vibe', 'Style', (el) => {
    const list = () => {
      const { vibes, days } = content.get();
      el.innerHTML = `<div class="vb-list">${vibes.map((v) => `<div><button type="button" class="vibe" data-v="${v.id}" style="${vibeStyle(v)}" aria-pressed="${days[day] === v.id}"><span>${esc(v.name)}</span>${days[day] === v.id ? I.check : ''}</button><button type="button" class="vb-e" data-e="${v.id}" aria-label="Edit ${esc(v.name)}" title="Edit">${M.edit}</button></div>`).join('')}</div>
        <form><input maxlength="24" autocomplete="off" placeholder="New style" aria-label="New style"></form>${days[day] ? '<div class="td-pop-foot"><button type="button" data-v="">No style</button></div>' : ''}`;
    };
    const edit = (id) => {
      const v = content.get().vibes.find((x) => x.id === id);
      el.innerHTML = `<form data-id="${id}"><input maxlength="24" autocomplete="off" value="${esc(v.name)}" aria-label="Name"></form><div class="it-colors" role="radiogroup" aria-label="Colour">${colorsIn(document.body.dataset.tint).map(([c, n]) => `<button type="button" role="radio" data-c="${c}" style="--c:${c}" aria-checked="${v.c === c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
        <div class="td-pop-foot"><button type="button" class="vb-del" data-del aria-label="Delete ${esc(v.name)}" title="Delete">${M.bin}</button><button type="button" data-back>Done</button></div>`;
      el.querySelector('input').select();
    };
    /** Saves the name being changed. */
    const rename = () => { const f = el.querySelector('form[data-id]'), name = f?.querySelector('input').value.trim(); if (name) content.change((d) => { const v = d.vibes.find((x) => x.id === f.dataset.id); if (v) v.name = name; }); };
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target, name = f.querySelector('input').value.trim();
      if (f.dataset.id) { rename(); return list(); }
      if (!name) return;
      const { vibes } = content.get(), same = vibes.find((v) => v.name.toLowerCase() === name.toLowerCase()), v = same || { id: uid(), name, c: nextVibe(vibes) };
      closePop(true);
      content.change((d) => { if (!d.vibes.some((x) => x.id === v.id)) d.vibes.push({ ...v }); d.days[day] = v.id; });
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const { v, e: ed, c } = b.dataset, id = el.querySelector('form').dataset.id;
      if (v !== undefined) { closePop(true); set(day, v); }
      if (ed) edit(ed);
      if (c) { rename(); content.change((d) => { const x = d.vibes.find((y) => y.id === id); if (x) x.c = c; }); for (const x of b.parentNode.children) x.setAttribute('aria-checked', String(x === b)); }
      if ('back' in b.dataset) { rename(); list(); }
      if ('del' in b.dataset) {
        const { vibes, days } = structuredClone(content.get());
        content.change((d) => { d.vibes = d.vibes.filter((x) => x.id !== id); for (const k of Object.keys(d.days)) if (d.days[k] === id) delete d.days[k]; });
        list(); toast('Deleted', () => content.change((d) => { d.vibes = structuredClone(vibes); d.days = { ...days }; }));
      }
    });
    list();
    return () => el.querySelector('input').focus({ preventScroll: true });
  });
}
