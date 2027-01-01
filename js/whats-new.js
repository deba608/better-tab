// "Welcome to BetterTab 2.0": shown once to people who update from a version before 2.0, never on a new install.
// app.js loads this file only when there's something to show. It comes back on the next new tab until it's closed.
import * as store from './store.js';
import { REPO } from './updates.js';

const CSS = `
dialog.wn {
  width: min(420px, calc(100vw - 40px)); max-height: calc(100vh - 32px); padding: 0; overflow: auto; border-radius: 26px;
  color: #f2f6f7; background: rgba(13, 14, 22, .8); border: 1px solid rgba(255,255,255,.12);
  backdrop-filter: blur(34px) saturate(160%); -webkit-backdrop-filter: blur(34px) saturate(160%);
  box-shadow: 0 30px 80px rgba(0,0,0,.5); font: 500 14.5px/1.55 Inter, system-ui, sans-serif; text-align: center; outline: none;
}
dialog.wn[open] { animation: wnIn .28s cubic-bezier(.2,.8,.2,1); }
@keyframes wnIn { from { opacity: 0; transform: translateY(10px); } }
@media (prefers-reduced-motion: reduce) { dialog.wn[open] { animation: none; } }
.wn-top { height: 132px; display: grid; place-items: center; background: url(assets/colors/lavender-light.jpg) center / cover; }
.wn-top img { width: 68px; height: 68px; border-radius: 18px; box-shadow: 0 10px 28px rgba(38, 28, 82, .38); }
.wn-body { padding: 24px 30px 26px; }
.wn h2 { margin: 0 0 10px; font-size: 21px; font-weight: 650; letter-spacing: -.015em; line-height: 1.25; color: #fff; }
.wn p { margin: 0 0 10px; color: rgba(255,255,255,.72); text-wrap: pretty; }
.wn p a { color: #fff; text-underline-offset: 3px; text-decoration-color: rgba(255,255,255,.4); }
.wn-btns { display: flex; gap: 8px; margin-top: 22px; }
.wn-btn {
  flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 14px; border: 0; border-radius: 13px; cursor: pointer;
  font: 600 14px Inter, system-ui, sans-serif; text-decoration: none; color: #fff; background: rgba(255,255,255,.1); transition: background .15s;
}
.wn-btn:hover { background: rgba(255,255,255,.17); }
.wn-btn.main { color: #0d1214; background: #fff; }
.wn-btn.main:hover { background: rgba(255,255,255,.86); }
.wn a:focus-visible, .wn button:focus-visible { outline: 2px solid rgba(255,255,255,.85); outline-offset: 2px; }
`;
const MARK = '<svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>';

/** key: what's saved once it's closed, so no tab shows it again. */
export function showWhatsNew(key) {
  if (document.querySelector('dialog[open], .wn')) return; // something else is open: the next new tab shows it
  const style = document.createElement('style');
  style.textContent = CSS;
  const d = document.createElement('dialog');
  d.className = 'wn';
  d.tabIndex = -1;
  d.setAttribute('aria-labelledby', 'wnTitle');
  d.innerHTML = `<div class="wn-top"><img src="assets/icon128.png" alt=""></div>
    <div class="wn-body">
      <h2 id="wnTitle">Welcome to BetterTab 2.0</h2>
      <p>It comes with a lot of new features, more widgets and a Planner mode.</p>
      <p>Thank you for using BetterTab. If you have any feedback, let me know on <a href="https://github.com/${REPO}/issues" target="_blank" rel="noopener">GitHub</a>.</p>
      <div class="wn-btns">
        <a class="wn-btn" href="https://github.com/${REPO}/releases" target="_blank" rel="noopener">${MARK}See what’s new</a>
        <button type="button" class="wn-btn main">Start exploring</button>
      </div>
    </div>`;
  d.querySelector('button').addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // a click outside it
  d.addEventListener('close', () => { store.set({ [key]: true }); d.remove(); style.remove(); });
  store.onChange((changes) => { if (changes[key] && d.open) d.close(); }); // closed in another tab
  document.head.append(style);
  document.body.append(d);
  d.showModal();
  d.focus(); // not its first link, which would open with an outline around it
}
