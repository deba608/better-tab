// The first time planner mode opens it asks what to call you. The greeting on Today uses it.
import { openBox, closeItem } from './planner-item.js';

/** done(name) is called once, also with nothing when it's skipped or closed. */
export function askName(done) {
  let name = '';
  openBox('Your name', (form) => {
    form.innerHTML = `<h2>What should we call you?</h2>
      <input class="pl-in" name="t" maxlength="40" autocomplete="off" spellcheck="false" placeholder="Your name" aria-label="Your name">
      <div class="pl-pop-foot"><button type="button" class="pl-btn" data-skip>Skip</button><button class="pl-btn main" disabled>Continue</button></div>`;
    const input = form.elements.t, go = form.querySelector('.main');
    input.addEventListener('input', () => { go.disabled = !input.value.trim(); });
    form.querySelector('[data-skip]').addEventListener('click', closeItem);
    form.addEventListener('submit', (e) => { e.preventDefault(); name = input.value.trim(); if (name) closeItem(); });
    setTimeout(() => input.focus({ preventScroll: true }), 60);
  }, { cls: 'pl-hi', closed: () => done(name) });
}
