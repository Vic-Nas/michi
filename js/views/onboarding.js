import { h, clear, toast } from '../util.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import * as q from '../ex/questions.js';
import * as sentences from '../sentences.js';
import * as srs from '../srs.js';
import { createPlacement, apply } from '../placement.js';
import { jp, button, autoplay, goalChips, restoreCopy } from '../ui.js';
import { PACES } from '../director.js';
import { speak } from '../audio.js';
import { course } from '../content.js';

export function show(root, { go, param }) {
  const main = h('div', { class: 'onboarding' });
  clear(root).append(main);
  const page = (...kids) => { clear(main).append(...kids.filter(Boolean)); scrollTo(0, 0); };

  const finish = async () => {
    state.setProfile({ onboarded: true });
    await sentences.load((srs.currentUnit()?.stage ?? 2) + 1);
    go('today');
  };

  // Someone already signed in is not asked to sign in again, even when that is learnt a moment
  // after the front page is drawn.
  let front = false;
  const arrive = () => (state.profile()?.onboarded ? go('today') : why());

  function welcome() {
    if (cloud.currentUser()) return arrive();
    front = true;
    const ua = navigator.userAgent;
    // Browsers built into other apps: Google refuses to sign in there, and what is saved stays inside.
    const inApp = /FBAN|FBAV|Instagram|Line\/|LinkedInApp|Snapchat|BytedanceWebview|musical_ly|TikTok|Twitter/i.test(ua);
    // On an iPhone the Home Screen app starts empty, so it is said before anything is done.
    const safari = /iphone|ipad|ipod/i.test(ua) && !navigator.standalone && !inApp;
    const google = cloud.configured() && !inApp;
    page(
      h('div', { class: 'logo', lang: 'ja' }, '道'),
      h('h1', null, 'Michi'),
      h('p', null, 'Japanese from the very first sound to reading, listening, speaking and writing, in sittings as short or long as you like.'),
      inApp ? h('p', { class: 'card', role: 'alert' }, 'You are inside another app’s browser. Open this page in Safari or Chrome: signing in does not work here, and progress could be lost.') : null,
      safari ? h('p', { class: 'card' }, 'On an iPhone, first tap Share, then “Add to Home Screen”, and start from there. Without an account, what you do in Safari does not move over.') : null,
      google ? button('Continue with Google', () => cloud.signIn().catch(err => toast(err.message))) : null,
      button(google ? 'Try without an account' : 'Start', why, google ? 'ghost' : 'primary'),
      h('p', { class: 'note' }, 'Free. Without an account, progress stays in this browser only.'),
      ...restoreCopy(() => { if (state.profile()?.onboarded) go('today'); }, 'link'),
      h('button', { type: 'button', class: 'link', onclick: () => go('about') }, 'Privacy'),
    );
  }

  const back = to => h('button', { type: 'button', class: 'link', onclick: to }, '← Back');

  function why() {
    front = false;
    page(
      back(welcome),
      h('h2', null, 'What is Japanese for, to you?'),
      h('p', null, 'Pick any that fit. It shapes what you are offered, and you can change it later.'),
      goalChips(() => state.prefs().goals, goals => { state.setPrefs({ goals }); why(); }),
      button('Next', time),
    );
  }

  function time() {
    const prefs = state.prefs();
    let minutes = prefs.minutes.find(m => m > 0) ?? 30;
    const days = prefs.minutes.map(m => m > 0);
    let pace = prefs.pace;
    const paces = h('div', { class: 'chips' });
    const chips = h('div', { class: 'chips' });
    const week = h('div', { class: 'chips days' });
    const paint = () => {
      clear(chips).append(...[10, 20, 30, 45, 60, 90].map(m => h('button', {
        type: 'button', class: 'chip' + (m === minutes ? ' on' : ''), 'aria-pressed': String(m === minutes),
        onclick: () => { minutes = m; paint(); },
      }, `${m} min`)));
      clear(paces).append(...Object.entries(PACES).map(([key, [label]]) => h('button', {
        type: 'button', class: 'chip' + (key === pace ? ' on' : ''), 'aria-pressed': String(key === pace),
        onclick: () => { pace = key; paint(); },
      }, label)));
      clear(week).append(...['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d, i) => h('button', {
        type: 'button', class: 'chip' + (days[i] ? ' on' : ''), 'aria-pressed': String(days[i]),
        onclick: () => { days[i] = !days[i]; paint(); },
      }, d)));
    };
    paint();
    page(
      back(why),
      h('h2', null, 'How much time, and when?'),
      h('p', null, 'A goal, not a contract. You can stop any time and pick up at the same question.'),
      chips, h('p', null, 'On these days:'), week, h('p', null, 'New things arrive at a pace that is:'), paces,
      button('Next', () => { state.setPrefs({ minutes: days.map(on => (on ? minutes : 0)), pace }); level(); }),
    );
  }

  function level() {
    page(
      back(time),
      h('h2', null, 'Where are you now?'),
      button('I am new to Japanese', finish),
      button('I know some already', () => { state.setProfile({ knewSome: true }); test(); }, 'ghost'),
    );
  }

  function test() {
    const placement = createPlacement();
    const ask = () => {
      const step = placement.next();
      if (!step) return result();
      const data = q.build(step);
      let answered = false;
      const choose = correct => { if (!answered) { answered = true; placement.answer(correct); ask(); } };
      page(
        h('div', { class: 'tag' }, 'Finding your level'),
        h('div', { class: 'prompt' },
          h('div', { class: 'ask' }, data.ask),
          data.audio ? button('🔊 Play', () => speak(data.audio), 'ghost') : h('div', { class: 'big' }, jp(data.sentence ?? data.big, { ruby: 'never' }))),
        h('div', { class: 'options' }, data.options.map(o => h('button', { type: 'button', class: 'option', onclick: () => choose(o.correct) }, jp(o.label, { ruby: 'never' })))),
        button('I don’t know', () => choose(false), 'ghost'),
        button('Stop the test here', () => { placement.stop(); result(); }, 'ghost'),
      );
      if (data.audio) autoplay(data.audio);
    };
    const result = () => {
      const n = placement.result();
      const next = course.units[Math.min(n, course.units.length - 1)];
      page(
        h('h2', null, n ? `You can start at “${next.title}”` : 'Let’s start from the beginning'),
        n ? h('p', null, `${n} unit${n > 1 ? 's' : ''} marked as known. Reviews over the next weeks will check that, and anything shaky comes back.`) : null,
        button('Continue', () => { apply(n); finish(); }),
        n ? button('No, start from zero', finish, 'ghost') : null,
      );
    };
    ask();
  }

  if (param === 'why') why();
  else welcome();
  return cloud.onUser(user => { if (user && front) arrive(); });
}
