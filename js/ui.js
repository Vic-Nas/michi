// Interface pieces shared by exercises and screens.

import { h, clear, toast, dayKey } from './util.js';
import { chunks, plain, reading, isKanji, toRomaji } from './kana.js';
import { speak, canSpeak, autoSpeak } from './audio.js';
import { item as itemById } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import { GOALS } from './director.js';
import { maru, batsu } from './art.js';
import { chime } from './sfx.js';

/** Is a kanji known well enough that its reading can be hidden? */
function knows(ch) {
  const it = itemById('j:' + ch);
  if (!it) return false;
  const c = srs.cardOf(it, 'read') ?? srs.cardOf(it, 'mean');
  return !!c && c.s >= 7;
}

/** Japanese text with furigana, following the learner's preference. */
export function jp(marked, { ruby, cls = '' } = {}) {
  const mode = ruby ?? state.prefs().furigana;
  const parts = chunks(marked).map(c => {
    const show = c.r && mode !== 'never' && (mode === 'always' || [...c.t].some(ch => isKanji(ch) && !knows(ch)));
    return show ? h('ruby', null, c.t, h('rp', null, '('), h('rt', null, c.r), h('rp', null, ')')) : c.t;
  });
  return h('span', { lang: 'ja', class: ('jp ' + cls).trim() }, parts);
}

/** An English paragraph that may contain Japanese with readings. */
export function prose(text, tag = 'p') {
  return h(tag, null, chunks(text).map(c => (c.r ? h('ruby', { lang: 'ja' }, c.t, h('rp', null, '('), h('rt', null, c.r), h('rp', null, ')')) : c.t)));
}

/** Romaji under Japanese text: always, never, or by default only while kana are new. */
export function romaji(marked, unitOrder = 0) {
  const mode = state.prefs().romaji;
  if (mode === 'never' || (mode === 'auto' && unitOrder > 5)) return null;
  return h('div', { class: 'romaji' }, toRomaji(reading(marked)));
}

export function sayButton(marked, label = 'Play') {
  if (!canSpeak() || state.prefs().silent) return null;
  const text = plain(marked);
  return h('button', { class: 'say', type: 'button', 'aria-label': `${label}: ${text}`, onclick: () => speak(text) }, '🔊');
}

export function button(label, onclick, cls = 'primary') {
  return h('button', { type: 'button', class: 'btn ' + cls, onclick }, label);
}

/** Pick any number of reasons for learning Japanese. */
export function goalChips(get, set) {
  const chosen = get();
  return h('div', { class: 'chips' }, Object.entries(GOALS).map(([key, [label]]) => h('button', {
    type: 'button', class: 'chip' + (chosen.includes(key) ? ' on' : ''), 'aria-pressed': String(chosen.includes(key)),
    onclick: () => set(chosen.includes(key) ? get().filter(g => g !== key) : [...get(), key]),
  }, label)));
}

export function autoplay(marked) {
  if (canSpeak()) autoSpeak(plain(marked));
}

/**
 * The panel under an answer. onContinue receives true when the learner overrides a "wrong"
 * verdict, which is offered wherever grading can misread a right answer.
 */
export function feedback(host, { correct, model, say, note, override, onContinue, extra }) {
  clear(host);
  const title = correct ? 'Right' : 'Not quite';
  const next = button('Continue', () => onContinue(false));
  host.append(h('div', { class: 'feedback ' + (correct ? 'good' : 'bad'), role: 'status' },
    h('div', { class: 'verdict-line' }, correct ? maru() : batsu(), h('strong', null, title)),
    model ? h('div', { class: 'model' }, jp(model, { ruby: 'always' }), say ? sayButton(say) : null) : null,
    note ? h('div', { class: 'note' }, note) : null,
    extra ?? null,
    h('div', { class: 'row' },
      !correct && override ? button('I was right', () => onContinue(true), 'ghost') : null,
      next),
  ));
  chime(correct ? 'right' : 'wrong');
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
}

/** Download everything as a file. */
export function saveCopy() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state.exportAll())], { type: 'application/json' }));
  h('a', { href: url, download: `michi-${dayKey()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** A button that reads a saved file back. done is called once it is in. */
export function restoreCopy(done, cls = 'ghost') {
  const file = h('input', {
    type: 'file', accept: 'application/json', hidden: true, onchange: async () => {
      try {
        state.importAll(JSON.parse(await file.files[0].text()));
        toast('Progress restored');
        done();
      } catch {
        toast('That file could not be read');
      }
    },
  });
  return [button('Restore from a copy', () => file.click(), cls), file];
}
