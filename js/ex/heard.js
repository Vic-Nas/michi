// The screen side of the sound check (js/hear.js): the offer to download it, and what it found.

import { h, clear } from '../util.js';
import { button } from '../ui.js';
import * as hear from '../hear.js';

const ASKED = 'michi.hearAsked';
export const asked = () => { try { return !!localStorage.getItem(ASKED); } catch { return true; } };
const answered = () => { try { localStorage.setItem(ASKED, '1'); } catch { /* asks again next time */ } };

export const progress = (got, total) => `Downloading: ${got.toFixed(0)} of ${total.toFixed(0)} MB`;

/** Asked once, where it matters. `done(true)` once the model is ready, `done(false)` if declined. */
export function offer(done) {
  const status = h('p', { class: 'note' }, `Your phone can do it by itself, so your voice never leaves it. One download of about ${hear.SIZE} MB, best on Wi-Fi.`);
  const yes = button('Download', async () => {
    row.remove();
    try {
      await hear.load((got, total) => { status.textContent = progress(got, total); });
    } catch (err) {
      console.warn('Sound check', err);
      answered();
      status.textContent = 'It could not be set up on this phone.';
      return done(false);
    }
    answered();
    status.textContent = 'Ready.';
    done(true);
  });
  const row = h('div', { class: 'row' }, yes, button('Not now', () => { answered(); card.remove(); done(false); }, 'ghost'));
  const card = h('div', { class: 'card' }, h('p', null, h('strong', null, 'Check every sound you say?')), status, row);
  return card;
}

/** The line's beats, the ones that differed marked, with what differed in words. */
export function found({ beats, notes }) {
  return h('div', null,
    h('p', { class: 'beats', lang: 'ja' }, beats.map(b => h('span', { class: b.ok ? '' : 'off' }, b.kana))),
    notes.slice(0, 3).map(note => h('p', null, note)));
}

/** The switch in Settings: on downloads the model, off deletes it. */
export function setting() {
  const detail = h('small', null, `On this phone, after a ${hear.SIZE} MB download. Your voice goes nowhere.`);
  const box = h('input', { type: 'checkbox', disabled: true });
  hear.installed().then(yes => { box.checked = yes && !hear.crashed(); box.disabled = !hear.canHear(); });
  box.addEventListener('change', async () => {
    box.disabled = true;
    answered();
    try {
      if (box.checked) {
        hear.forgive();
        await hear.load((got, total) => { clear(detail).append(progress(got, total)); });
      }
      else await hear.remove();
      detail.textContent = box.checked ? 'Ready.' : 'Removed.';
    } catch (err) {
      console.warn('Sound check', err);
      box.checked = false;
      detail.textContent = 'It could not be set up on this phone.';
    }
    box.disabled = false;
  });
  return h('label', { class: 'toggle' }, box, h('span', null, 'Check every sound I say', detail));
}
