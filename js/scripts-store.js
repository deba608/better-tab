// Scripts and the posts they belong to, as saved: used by the Scripts app, its widget and the planner's Content page.
import * as store from './store.js';
import { uid } from './widget-kit.js';
import { note } from './quiet-errors.js';
import { scripts, content, SCRIPTS_KEY } from './plan-store.js';
import { nextColor, newPost, stageTo } from './content-core.js';
import { scriptForPost, toAdopt, adopt, isAdopted, titleOf, nextNumber, mainOf, topOf, putInOrder } from './scripts-core.js';

export const scriptOf = (id) => scripts.get().list.find((s) => s.id === id);
export const ofPost = (postId) => scripts.get().list.find((s) => s.post === postId);
export const postOf = (s) => (s.post && content.get().list.find((p) => p.id === s.post)) || null;
export const nameIt = (s) => titleOf(s, postOf(s));

/**
 * Posts used to keep their script and links themselves. Those move here, and leave the post only once they're really
 * saved. Also after restoring an old backup.
 */
async function moveIn() {
  const old = toAdopt(content.get().list);
  if (!old.length) return;
  await scripts.change((d) => adopt(d, old));
  const saved = (await store.get(SCRIPTS_KEY))[SCRIPTS_KEY] || { list: [] }, safe = old.filter((p) => isAdopted(saved, p));
  await content.change((d) => { for (const p of d.list) { const o = safe.find((x) => x.id === p.id); if (o && p.script === o.script) p.script = ''; if (o && p.links === o.links) p.links = ''; } });
}
let loading = null;
export const loadScripts = () => (loading ??= Promise.all([scripts.load(), content.load()]).then(() => { moveIn().catch((e) => note('scripts in posts not moved', e)); }));
/** fn() after every change to scripts or posts. Returns a function that stops it. */
export function watchScripts(fn) { const a = scripts.watch(fn), b = content.watch(fn); return () => { a(); b(); }; }

/** Changes one script; fn sets values, since it runs twice (js/plan-store.js). touch: it's worked on now. */
export function patchScript(id, fn, touch = true) {
  const at = Date.now();
  return scripts.change((d) => { const s = d.list.find((x) => x.id === id); if (!s) return; const was = s.stage; fn(s); if (s.stage !== was) s.o = topOf(d.list, s.stage, id); if (touch) s.at = at; });
}
export function addScript(v = {}) {
  const at = Date.now(), s = { id: uid() + uid(), title: '', stage: 'draft', c: nextColor(scripts.get().list), post: '', use: '', at, brief: '', pics: [], v: [{ id: 'v1', n: 1, name: '', t: '', at }], ...v };
  scripts.change((d) => { if (!d.list.some((x) => x.id === s.id)) d.list.push({ ...structuredClone(s), o: topOf(d.list, s.stage) }); });
  return s.id;
}
/** The order after dragging: { group: [ids] }. */
export const orderScripts = (groups) => scripts.change((d) => putInOrder(d.list, groups));
/** A post's script, made when it hasn't got one. Its id. */
export function needScript(post) {
  const s = ofPost(post.id);
  if (s) return s.id;
  const fresh = scriptForPost(post);
  scripts.change((d) => { if (!d.list.some((x) => x.post === post.id)) d.list.push({ ...structuredClone(fresh), o: topOf(d.list, fresh.stage) }); });
  return ofPost(post.id).id;
}
export const setText = (id, version, t) => patchScript(id, (s) => { const v = s.v.find((x) => x.id === version); if (v) { v.t = t; v.at = Date.now(); } });
/** The name of a script with a post is the post's. */
export function rename(id, title) {
  const s = scriptOf(id), p = s && postOf(s);
  if (p && title.trim()) content.change((d) => { const x = d.list.find((y) => y.id === p.id); if (x) x.title = title; });
  return patchScript(id, (x) => { x.title = title; });
}
/** A new version, with the words of the one given or empty. Its id. */
export function addVersion(id, from = '') {
  const s = scriptOf(id), v = { id: uid() + uid(), n: nextNumber(s), name: '', t: s.v.find((x) => x.id === from)?.t || '', at: Date.now() };
  patchScript(id, (d) => { if (!d.v.some((x) => x.id === v.id)) d.v.push({ ...v }); });
  return v.id;
}
/** Takes something out and returns what puts it back. */
export function removeScript(id) {
  const s = structuredClone(scriptOf(id));
  scripts.change((d) => { d.list = d.list.filter((x) => x.id !== id); });
  return () => scripts.change((d) => { if (!d.list.some((x) => x.id === id || (s.post && x.post === s.post))) d.list.push(structuredClone(s)); });
}
export function removeVersion(id, version) {
  const s = scriptOf(id), i = s.v.findIndex((x) => x.id === version), v = { ...s.v[i] }, used = s.use === version;
  patchScript(id, (d) => { if (d.v.length > 1) d.v = d.v.filter((x) => x.id !== version); if (d.use === version) d.use = ''; }, false);
  return () => patchScript(id, (d) => { if (!d.v.some((x) => x.id === version)) d.v.splice(i, 0, { ...v }); if (used) d.use = version; }, false);
}
/** Posted: it's done with, and so is its post. Or back to a group again, with its post ready to post. Returns what undoes it. */
export function markPosted(id, to = 'done') {
  const s = scriptOf(id), { stage, o = 0 } = s, p = postOf(s), goes = p && (to === 'done') !== (p.stage === 'posted');
  const setPost = (v) => { if (goes) content.change((d) => { const x = d.list.find((y) => y.id === p.id); if (x) Object.assign(x, v); }); }, was = p && { stage: p.stage, posted: p.posted };
  patchScript(id, (x) => { x.stage = to; }, false);
  setPost(p && stageTo(p, to === 'done' ? 'posted' : 'ready'));
  return () => { patchScript(id, (x) => { x.stage = stage; }, false); patchScript(id, (x) => { x.o = o; }, false); setPost(was); };
}
/** Makes a post for a script that has none. */
export function makePost(id) {
  const s = scriptOf(id), p = newPost({ title: titleOf(s), stage: { ready: 'write', done: 'ready' }[s.stage] || 'idea', c: s.c }, content.get().list, content.get().last);
  content.change((d) => { if (!d.list.some((x) => x.id === p.id)) d.list.push(structuredClone(p)); });
  patchScript(id, (x) => { x.post = p.id; }, false);
  return p.id;
}
export const scriptPics = () => (scripts.get()?.list || []).flatMap((s) => s.pics);
export { scripts, mainOf };
