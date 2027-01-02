// Interface pieces shared by exercises and screens.

import { h, clear, toast } from './util.js';
import { chunks, plain, reading, isKanji, toRomaji } from './kana.js';
import { speak, canSpeak, autoSpeak } from './audio.js';
import { item as itemById } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import { GOALS } from './director.js';
import { maru, batsu, icon } from './art.js';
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

/** English that may contain Japanese, always shown with its readings. */
export function prose(text, tag = 'p') {
  return h(tag, null, chunks(text).map(c => (c.r ? h('ruby', { lang: 'ja' }, c.t, h('rp', null, '('), h('rt', null, c.r), h('rp', null, ')')) : c.t)));
}

/** Romaji under Japanese text: always, never, or by default only while its kana are new. */
export function romaji(marked, unitOrder = 0) {
  const mode = state.prefs().romaji;
  if (mode === 'never' || (mode === 'auto' && unitOrder > 5 && srs.kanaAll(marked, srs.settled))) return null;
  return h('div', { class: 'romaji' }, toRomaji(reading(marked)));
}

export function sayButton(marked, label = 'Play') {
  if (!canSpeak() || state.prefs().silent) return null;
  const text = plain(marked);
  return h('button', { class: 'say', type: 'button', 'aria-label': `${label}: ${text}`, onclick: () => speak(text) }, icon('volume'));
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
export function feedback(host, { correct, model, en, say, note, override, onContinue, extra, flag }) {
  clear(host);
  const title = correct ? 'Right' : 'Not quite';
  const next = button('Continue', () => onContinue(false));
  // Read out with the button that takes the focus, whatever the screen reader makes of the panel.
  next.setAttribute('aria-describedby', 'verdict');
  host.parentElement?.classList.add('answered');
  host.append(h('div', { class: 'feedback ' + (correct ? 'good' : 'bad'), role: 'status' },
    h('div', { class: 'verdict-line', id: 'verdict' }, correct ? maru() : batsu(), h('strong', null, title)),
    model ? h('div', { class: 'model' }, jp(model, { ruby: 'always' }), say ? sayButton(say) : null) : null,
    en ? h('div', { class: 'meaning' }, en) : null,
    note ? h('div', { class: 'note' }, note) : null,
    extra ?? null,
    h('div', { class: 'row' },
      !correct && override ? button('I was right', () => onContinue(true), 'ghost') : null,
      next),
  ), flag ?? '');
  chime(correct ? 'right' : 'wrong');
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
}

/** One line under a question of several, so that the result is not told by colour alone. */
export const saidLine = (correct, answer) => h('p', { class: 'said' + (correct ? ' good' : ''), role: 'status' },
  correct ? maru() : batsu(), correct ? 'Right' : `Not quite. It was: ${answer}`);

/** A round button that shows only a drawing; its name is for screen readers. */
export function iconButton(name, label, onclick, cls = '') {
  return h('button', { type: 'button', class: ('iconbtn ' + cls).trim(), 'aria-label': label, title: label, onclick }, icon(name));
}

/** The head of a screen reached from another one: the way back, then what this is. */
export function topbar(title, back) {
  return h('header', { class: 'topbar' }, iconButton('prev', 'Back', back, 'plain'), title ? h('h1', null, title) : '');
}

const GOOGLE_MARK = '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>';

/** Browsers built into other apps: Google refuses to sign in there, and what is saved stays inside. */
export const inAppBrowser = (ua = navigator.userAgent) => /FBAN|FBAV|Instagram|Line\/|LinkedInApp|Snapchat|BytedanceWebview|musical_ly|TikTok|Twitter|; wv\)/i.test(ua);

/** Google's own look for its sign-in button, which people recognise. */
export function googleButton(onclick) {
  if (inAppBrowser()) {
    return h('div', { class: 'banner', role: 'note' },
      'You are inside another app’s browser, where Google does not allow signing in and progress can be lost. Open this page in Safari or Chrome.',
      button('Copy the link', () => navigator.clipboard.writeText(new URL('./', location.href).href)
        .then(() => toast('Copied. Paste it into Safari or Chrome.'), () => toast(new URL('./', location.href).href)), 'ghost'));
  }
  const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mark.setAttribute('viewBox', '0 0 48 48');
  mark.setAttribute('aria-hidden', 'true');
  mark.innerHTML = GOOGLE_MARK;
  return h('button', { type: 'button', class: 'btn google', onclick }, mark, 'Continue with Google');
}

/** An on/off row. Returns the row; its box is `row.box`. */
export function switchRow(label, checked, onchange, detail) {
  const box = h('input', { type: 'checkbox', role: 'switch', class: 'switch', checked, onchange: () => onchange?.(box.checked) });
  const row = h('label', { class: 'item' }, h('span', { class: 'grow' }, label, detail ? h('small', null, detail) : null), box);
  row.box = box;
  return row;
}
