import { h, clear, toast, scrollPage } from '../util.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import * as q from '../ex/questions.js';
import * as sentences from '../sentences.js';
import * as srs from '../srs.js';
import { createPlacement, apply } from '../placement.js';
import { jp, button, autoplay, goalChips, googleButton, topbar } from '../ui.js';
import { icon } from '../art.js';
import { PACES } from '../director.js';
import { speak } from '../audio.js';
import { nativeLang } from '../ears.js';
import { course } from '../content.js';

export function show(root, { go, param }) {
  // Going back after the setup must not land on the questions of a newcomer.
  if (state.profile()?.onboarded && !['why', 'time'].includes(param)) return void go('today', undefined, true);
  const main = h('div', { class: 'onboarding' });
  clear(root).append(main);
  const page = (...kids) => { clear(main).append(...kids.filter(Boolean)); scrollPage(); };

  // The questions about goals and time wait until after the first sitting: nobody can answer them
  // well before having seen what studying here is like.
  const finish = async () => {
    state.setProfile({ onboarded: true });
    await sentences.load(srs.bankStage());
    go('today', undefined, true);
  };
  const step = name => go('welcome', name);

  // Someone already signed in is not asked to sign in again, even when that is learnt a moment
  // after the front page is drawn.
  let front = false;
  const arrive = () => (state.profile()?.onboarded ? go('today', undefined, true) : go('welcome', 'level', true));

  function welcome() {
    if (cloud.currentUser()) return arrive();
    front = true;
    page(
      h('div', { class: 'welcome' },
        h('div', { class: 'hero-mark' },
          h('div', { class: 'logo', lang: 'ja' }, '道'),
          h('h1', null, 'Michi'),
          h('p', null, 'Japanese from your very first sound to reading, listening, speaking and writing.')),
        h('div', { class: 'foot' },
          button('Start', () => step('level')),
          cloud.configured() ? googleButton(() => cloud.signIn().catch(err => toast(err.message))) : null,
          h('p', { class: 'legal' }, 'Free, and no account needed to start · ', h('a', { href: '#about' }, 'Privacy')))),
    );
  }

  function why() {
    const chips = h('div');
    const tongue = h('div', { class: 'chips' });
    const paint = () => {
      clear(chips).append(goalChips(() => state.prefs().goals, goals => { state.setPrefs({ goals }); paint(); }));
      const mine = nativeLang(state.prefs());
      clear(tongue).append(...[['fr', 'French'], ['en', 'English'], ['other', 'Another']].map(([key, label]) => h('button', {
        type: 'button', class: 'chip' + (key === mine ? ' on' : ''), 'aria-pressed': String(key === mine),
        onclick: () => { state.setPrefs({ native: key }); paint(); },
      }, label)));
    };
    paint();
    page(
      topbar('', () => go('today')),
      h('h2', null, 'What is Japanese for, to you?'),
      h('p', null, 'Pick any that fit. It shapes what you are offered, and you can change it later.'),
      chips,
      h('p', null, 'Your first language, which decides the sounds you train most:'),
      tongue,
      button('Next', () => go('welcome', 'time', true), 'primary dock'),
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
      // Monday first, as in the settings. days counts from Sunday.
      clear(week).append(...[['Mo', 1], ['Tu', 2], ['We', 3], ['Th', 4], ['Fr', 5], ['Sa', 6], ['Su', 0]].map(([d, i]) => h('button', {
        type: 'button', class: 'chip' + (days[i] ? ' on' : ''), 'aria-pressed': String(days[i]),
        onclick: () => { days[i] = !days[i]; paint(); },
      }, d)));
    };
    paint();
    page(
      topbar('', () => go('welcome', 'why', true)),
      h('h2', null, 'How much time, and when?'),
      h('p', null, 'A goal, not a contract. You can stop any time and pick up at the same question.'),
      chips, h('p', null, 'On these days:'), week, h('p', null, 'New things arrive at a pace that is:'), paces,
      button('Done', () => { state.setPrefs({ minutes: days.map(on => (on ? minutes : 0)), pace }); state.setProfile({ setup: true }); go('today', undefined, true); }, 'primary dock'),
    );
  }

  const pick = (name, label, detail, onclick) => h('button', { type: 'button', class: 'choice', onclick },
    h('span', { class: 'badge' }, icon(name)), h('strong', null, label), h('small', null, detail));

  function level() {
    page(
      topbar('', () => go('welcome')),
      h('h2', null, 'Where are you now?'),
      h('div', { class: 'choices' },
        pick('lesson', 'I am new to Japanese', 'Start with the first five sounds', finish),
        pick('check', 'I know some already', 'A short test finds where to start', () => { state.setProfile({ knewSome: true }); step('test'); })),
    );
  }

  function test() {
    const placement = createPlacement();
    let asked = 0;
    const ask = () => {
      const question = placement.next();
      if (!question) return result();
      const data = q.build(question);
      asked++;
      let answered = false;
      const choose = correct => { if (!answered) { answered = true; placement.answer(correct); ask(); } };
      page(
        topbar('', () => step('level')),
        h('div', { class: 'tag' }, `Finding your level · question ${asked}`),
        asked === 1 ? h('p', { class: 'note' }, 'Usually 10 to 50 questions, fewer if you are near the start. They get harder until they stop being easy.') : null,
        h('div', { class: 'prompt' },
          h('div', { class: 'ask' }, data.ask),
          data.audio ? button([icon('volume'), 'Play'], () => speak(data.audio), 'ghost') : h('div', { class: 'big' }, jp(data.sentence ?? data.big, { ruby: 'never' }))),
        h('div', { class: 'options' }, data.options.map(o => h('button', { type: 'button', class: 'option', onclick: () => choose(o.correct) }, jp(o.label, { ruby: 'never' })))),
        button('I don’t know', () => choose(false), 'ghost'),
        button('Stop the test here', () => { placement.stop(); result(); }, 'text'),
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

  const pages = { why, time, level, test };
  if (pages[param]) pages[param]();
  else welcome();
  return cloud.onUser(user => { if (user && front) arrive(); });
}
