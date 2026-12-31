// Widgets you download, like add-ons.
//
// widgets/list.json says which widgets are a download. Their files live in GitHub, in the same place as
// everyone else's (widgets/<id>/), but are left out of the release zip (.gitattributes). "Download" saves
// them into widgets/<id>/ of the BetterTab folder on this computer, and from then on they load like any
// other file of the extension. Chrome never runs code straight from the internet, so the files have to be
// there first, and saving them needs your permission for the folder once (the same one Update now uses).
//
// Until its files are here, a downloadable widget is a stand-in with a Download button. So one that's
// already on someone's page keeps its place and everything saved in it.
//
// In a copy of the code (a git clone) the files are already in widgets/<id>/. Then Download only switches
// the widget on, and nothing in the folder is written, replaced or deleted. Files that were downloaded
// have downloaded.json beside them, and only those are ever updated or deleted.
import * as store from './store.js';
import { note } from './quiet-errors.js';
import { compareVersions, currentVersion, REPO } from './updates.js';
import { canUpdateInPlace, folderToUpdate, withUpdateLock, writeFiles, discard } from './updater.js';
import list from '../widgets/list.json' with { type: 'json' };

const SOURCE = `https://raw.githubusercontent.com/${REPO}/main/widgets/`;
const HERE = new URL('../widgets/', import.meta.url).href;
const KEY = 'wg:on'; // id -> its entry in the list: the downloadable widgets switched on in this browser
const MARK = 'downloaded.json';

let types = null; // WIDGET_TYPES in widgets.js
let press = () => {}; // what the Download button on a stand-in does (app.js)
let latest = null; // the list from GitHub, once it has been read

const SIZES = ['2x2', '2x4', '4x2', '4x4'];
/** An entry of the list we're willing to use, or null. */
export function cleanEntry(id, m) {
  if (!/^[a-z][a-z0-9-]{0,30}$/.test(id) || !m || typeof m !== 'object') return null;
  const files = Array.isArray(m.files) ? m.files.filter((f) => /^[a-z0-9][\w-]*\.(js|css|json|svg|png|webp|jpg|woff2|mp3)$/i.test(f) && f !== MARK) : [];
  if (!files.includes('widget.js') || files.length !== m.files.length || files.length > 40 || !(+m.version > 0)) return null;
  const sizes = (Array.isArray(m.sizes) ? m.sizes : []).filter((s) => SIZES.includes(s));
  if (!sizes.length) sizes.push('2x2');
  return {
    name: String(m.name || id).slice(0, 40), description: String(m.description || '').slice(0, 160), group: String(m.group || '').slice(0, 40),
    size: sizes.includes(m.size) ? m.size : sizes[0], sizes, version: +m.version, needs: String(m.needs || '0'), files,
  };
}
// A widget that comes with BetterTab can never be replaced by a download of the same name.
const cleanList = (all) => Object.fromEntries(Object.entries(all || {}).map(([id, m]) => [id, cleanEntry(id, m)]).filter(([id, m]) => m && (!types?.[id] || types[id].download)));
let own = {}; // the list this version came with

/* ---------------- stand-ins ---------------- */
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/></svg>';
const standIn = (id, m, error = '') => ({
  ...m, icon: ICON, download: true, away: true, create: () => ({}),
  mount(body) {
    body.innerHTML = '<div class="wg-away"><b></b><p hidden></p><button type="button">Download</button></div>';
    body.querySelector('b').textContent = m.name;
    const p = body.querySelector('p'), b = body.querySelector('button');
    if (error) { p.hidden = false; p.textContent = 'Its code has an error.'; p.title = error; b.hidden = true; }
    b.addEventListener('click', () => press(id, b));
  },
});

/** Called once by widgets.js: puts a stand-in in for every downloadable widget. */
export function useTypes(all) {
  types = all;
  own = cleanList(list);
  for (const [id, m] of Object.entries(own)) types[id] = standIn(id, m);
}
export const onPress = (fn) => { press = fn; };
/** Its files are here and it works. */
export const isHere = (id) => !!types[id]?.download && !types[id].away;

/* ---------------- loading ---------------- */
const readHere = (path) => fetch(HERE + path, { cache: 'no-store' }).then((r) => (r.ok ? r : null)).catch(() => null);

function addStyles(id) {
  if (document.querySelector(`link[data-widget="${id}"]`)) return null;
  const el = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${HERE}${id}/widget.css` });
  el.dataset.widget = id;
  return new Promise((done) => {
    el.onload = el.onerror = done;
    setTimeout(done, 1500);
    document.head.append(el);
  });
}
async function load(id, m) {
  try {
    const [mod] = await Promise.all([import(`${HERE}${id}/widget.js`), m.files.includes('widget.css') && addStyles(id)]);
    types[id] = { ...mod.default, sample: mod.sample, download: true };
  } catch (e) {
    // No files: offer the download again. Files with a mistake in them: say so.
    const broken = !!(await readHere(`${id}/widget.js`));
    if (broken) console.error(`widgets/${id}/widget.js`, e);
    types[id] = standIn(id, m, broken ? String(e?.message || e) : '');
  }
}
const readOn = async () => cleanList((await store.get(KEY))[KEY]);

/**
 * Reads the downloaded widgets' files. Runs before anything is drawn.
 * used: the types on the pages. One of those whose files are here is switched on by itself.
 */
export async function loadWidgets(used = []) {
  const on = await readOn();
  const found = [...new Set(used)].filter((id) => Object.hasOwn(own, id) && !on[id]);
  await Promise.all(found.map(async (id) => { if (await readHere(`${id}/widget.js`)) on[id] = own[id]; }));
  if (found.some((id) => on[id])) await store.set({ [KEY]: on });
  for (const id of Object.keys(types)) if (isHere(id) && !on[id]) types[id] = standIn(id, own[id] || types[id]); // deleted in another tab
  await Promise.all(Object.entries(on).filter(([id]) => !isHere(id)).map(([id, m]) => load(id, m)));
}

/* ---------------- the list ---------------- */
/** Every downloadable widget: this version's list, plus anything newer in GitHub. */
export async function catalog() {
  if (!latest) {
    try {
      const r = await fetch(`${SOURCE}list.json`, { credentials: 'omit', cache: 'no-cache', signal: AbortSignal.timeout(5000) });
      if (r.ok) latest = cleanList(await r.json());
    } catch (e) { note('widget list not read', e); }
  }
  const all = { ...own };
  for (const [id, m] of Object.entries(latest || {})) if (!all[id] || m.version >= all[id].version) all[id] = m;
  return all;
}
export const ownList = () => ({ ...own });
export const previewOf = (id) => (own[id] ? `${HERE}previews/${id}.webp` : `${SOURCE}previews/${id}.webp`);
/** { downloaded, update }: was it downloaded (so Delete removes files), and is a newer one out? */
export async function stateOf(id, m) {
  const mark = isHere(id) ? await readHere(`${id}/${MARK}`).then((r) => r?.json()).catch(() => null) : null;
  return { downloaded: !!mark, update: !!mark && m.version > (+mark.version || 0) };
}

/* ---------------- download, update, delete ---------------- */
async function fetchFiles(id, m) {
  const got = await Promise.all(m.files.map(async (f) => {
    const r = await fetch(`${SOURCE}${id}/${f}`, { credentials: 'omit', cache: 'no-cache' }).catch(() => null);
    if (!r) throw new Error(`Couldn’t reach GitHub to download ${m.name}. Check your connection and try again.`);
    if (!r.ok) throw new Error(`Couldn’t download ${m.name} from GitHub (${r.status}). Try again later.`);
    return [`widgets/${id}/${f}`, new Uint8Array(await r.arrayBuffer())];
  }));
  // Last, so half a download never counts as one.
  return [...got, [`widgets/${id}/${MARK}`, new TextEncoder().encode(JSON.stringify({ version: m.version }))]];
}
async function needFolder(beforePick) {
  if (!canUpdateInPlace()) throw new Error('This browser can’t save files into the BetterTab folder. It works in Chrome and Edge.');
  return folderToUpdate(beforePick);
}
async function switchOn(id, m) {
  await store.set({ [KEY]: { ...(await readOn()), [id]: m } });
  await load(id, m);
  if (!isHere(id)) throw new Error(`${m.name} was saved but didn’t start. Reload BetterTab on the extensions page and try again.`);
}

/** Downloads a widget, or replaces it with a newer one (update). Must start from a click: the browser asks for the folder. */
export async function getWidget(id, { update = false, beforePick, onStep = () => {} } = {}) {
  let m = (await Promise.race([catalog(), new Promise((r) => setTimeout(r, 1500, own))]))[id] || own[id];
  if (!m) throw new Error('That widget isn’t there any more.');
  if (!update && (await readHere(`${id}/widget.js`))) return switchOn(id, own[id] || m); // the files are here already
  const dir = await needFolder(beforePick);
  onStep('Downloading…');
  m = (await catalog())[id] || m;
  if (compareVersions(m.needs, await currentVersion()) > 0) throw new Error(`${m.name} needs BetterTab ${m.needs}. Update BetterTab first.`);
  const files = new Map(await fetchFiles(id, m));
  await withUpdateLock(async () => {
    try { await writeFiles(dir, files); } catch (e) {
      if (!update) await discard(await dir.getDirectoryHandle('widgets'), id).catch(() => {});
      note('widget not saved', e);
      throw new Error(`Couldn’t save ${m.name} into your BetterTab folder. Try again.`);
    }
  });
  await store.set({ [KEY]: { ...(await readOn()), [id]: m } });
  if (!update) await switchOn(id, m); // an update needs a fresh page: this one keeps the old code
}

/** Takes a widget off this computer. Files that weren't downloaded (your own copy of the code) stay. */
export async function deleteWidget(id, { beforePick } = {}) {
  const m = types[id];
  if ((await stateOf(id, m)).downloaded) {
    const dir = await needFolder(beforePick);
    await withUpdateLock(async () => (await dir.getDirectoryHandle('widgets')).removeEntry(id, { recursive: true }));
  }
  const on = await readOn(), entry = own[id] || on[id];
  delete on[id];
  await store.set({ [KEY]: on });
  types[id] = standIn(id, entry);
}

/** For Update now (updater.js): the downloaded widgets' newest files, to go in with the new version. */
export async function filesForUpdate(version) {
  latest = null;
  const all = await catalog(), out = [];
  for (const id of Object.keys(await readOn())) {
    const m = all[id];
    if (!m || compareVersions(m.needs, version) > 0 || !(await stateOf(id, m)).downloaded) continue;
    out.push(...await fetchFiles(id, m).catch((e) => { note('widget not updated', e); return []; })); // it shows Update instead
  }
  return out;
}
