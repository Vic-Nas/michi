import { h, clear, dayKey, fmtMinutes, DAY } from '../util.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import * as cloud from '../cloud.js';
import * as db from '../db.js';
import * as sentences from '../sentences.js';
import { gapDays } from '../planner.js';
import { button, iconButton, sayButton } from '../ui.js';
import { scene, stageScene, portrait } from '../art.js';
import { canSpeak } from '../audio.js';
import { course } from '../content.js';
import { keepCard } from '../keep.js';

const weekDays = () => {
  let n = 0;
  for (let i = 0; i < 7; i++) if (state.day(dayKey(Date.now() - i * DAY)).n > 0) n++;
  return n;
};

const GREETINGS = {
  day: ['おはよう', 'ohayō', 'good morning'], noon: ['こんにちは', 'konnichiwa', 'hello'],
  evening: ['こんばんは', 'konbanwa', 'good evening'], night: ['こんばんは', 'konbanwa', 'good evening'],
};

/** A picture of where the learner is on the road, with a friend saying hello. */
function greeting(unit) {
  const hour = new Date().getHours();
  const part = hour >= 5 && hour < 11 ? 'day' : hour >= 11 && hour < 17 ? 'noon' : hour >= 17 && hour < 20 ? 'evening' : 'night';
  const [words, sound, meaning] = GREETINGS[part];
  const place = unit?.story?.scene ?? stageScene(unit?.stage ?? 0);
  return h('div', null, scene(place, part === 'noon' ? 'day' : part),
    h('div', { class: 'hello' }, portrait('Ken'),
      // In kana once every one of them has been met.
      h('div', null, srs.kanaAll(words) ? h('span', { class: 'jp', lang: 'ja' }, words) : h('span', { class: 'jp' }, sound), sayButton(words) ?? '',
        h('small', { class: 'note' }, srs.kanaAll(words) ? `${sound} · ${meaning}` : meaning))));
}

export function show(root, { go, app }) {
  const begin = minutes => {
    session.start(minutes);
    go('sitting');
  };
  // With a sitting paused, choosing a length carries that one on.
  const resume = minutes => {
    session.retime(minutes);
    go('sitting');
  };
  const prefs = state.prefs();
  const goal = prefs.minutes[new Date().getDay()];
  const today = state.day();
  const pending = session.pending();
  const readable = sentences.withinReach().length;
  const unit = srs.currentUnit();

  const main = h('div', { class: 'today' });
  main.append(h('div', { class: 'titlerow' }, h('h1', null, 'Today'), iconButton('gear', 'Settings', () => go('settings'))),
    app.banner ? h('p', { class: 'banner' }, app.banner) : '', greeting(unit));
  if (gapDays() >= 7) main.append(h('p', null, `Welcome back. It has been a while, so anything due comes first.${cloud.currentUser() ? ' Nothing is lost.' : ''}`));

  // Nothing done yet: one thing to press, and where everything else is.
  const first = !pending && !state.days().length && unit?.order === 0;
  const hero = h('div', { class: 'card hero' });
  if (first) {
    hero.append(
      h('h2', null, 'Your first ten minutes'),
      h('p', null, 'Hear, read and write your first characters. You can stop at any point and carry on from there.'),
      button('Start', () => begin(10)));
  } else if (pending) {
    hero.append(
      h('p', null, session.minutesLeft(pending) ? `You stopped part way, with about ${session.minutesLeft(pending)} minutes left.` : 'Your last sitting is still open.'),
      button('Resume', () => go('sitting')),
      button('Start a new sitting instead', () => { session.abandon(); begin(goal || 15); }, 'ghost'),
    );
  } else {
    const left = Math.max(0, goal - Math.round(today.ms / 60000));
    hero.append(
      h('p', null, goal === 0 ? 'A rest day. Study only if you feel like it.'
        : left === 0 ? 'Today’s goal is done. More is welcome, not required.'
          : `${left} minutes to your goal for today.`),
      button(goal === 0 || left === 0 ? 'Study 10 minutes' : 'Start', () => begin(goal === 0 || left === 0 ? 10 : left)),
    );
  }
  if (!first) {
    hero.append(h('p', { class: 'label' }, 'Or say how long you have'),
      h('div', { class: 'seg' },
        [5, 15, 30, 60].map(m => h('button', { type: 'button', onclick: () => (pending ? resume(m) : begin(m)) }, `${m} min`))));
  }
  main.append(hero);
  if (first) {
    main.append(h('p', { class: 'note' }, 'Below: the Road is the whole course, the Library has stories and a word finder, and Me shows your progress. Sound, text size and other settings are behind the wheel at the top.'));
  }

  if (!first) main.append(h('div', { class: 'stats' },
    stat(fmtMinutes(today.ms), 'today'),
    // Until there is a sentence to boast of, count what has been met.
    readable ? stat(String(readable), readable === 1 ? 'sentence to read' : 'sentences to read')
      : stat(String([...course.items.values()].filter(srs.introduced).length), 'things met'),
    stat(String(weekDays()), 'of the last 7 days'),
  ));

  if (unit) {
    const done = unit.lessonIds.filter(id => state.lessonDone(id)).length;
    const passed = !!state.checkpoint(unit.id);
    main.append(h('button', { type: 'button', class: 'card unitcard', onclick: () => go('unit', unit.id) },
      h('div', { class: 'tag' }, passed ? 'All units passed' : `Stage ${unit.stage} · you are here`),
      h('h2', null, unit.title),
      h('progress', { max: unit.lessonIds.length + 1, value: done + (passed ? 1 : 0) }),
      h('p', null, passed ? 'Keep the words alive with reviews and new reading.'
        : done < unit.lessonIds.length ? `Lesson ${done + 1} of ${unit.lessonIds.length}, then a checkpoint.`
        : 'All lessons done. The checkpoint comes next.'),
    ));
  }

  const extras = h('div');
  main.append(extras);
  if (state.days().length) keepCard(extras);
  if (!canSpeak() && !prefs.silent) {
    extras.append(h('div', { class: 'card' },
      h('p', null, 'This device has no Japanese voice yet, so listening is left out for now.'),
      h('p', { class: 'note' }, 'To add one on Android: open the phone’s settings, search for text-to-speech, and install the Japanese voice. On iPhone it is usually there already.')));
  }
  if (app.install) {
    extras.append(button('Add Michi to your home screen', app.install, 'ghost'));
  }
  db.get('seen-ios-hint').then(seen => {
    const ios = /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone;
    if (!ios || seen) return;
    // The Home Screen app keeps its own storage: without an account it would start from nothing.
    const safe = !!cloud.currentUser();
    if (!safe && state.days().length) return;
    const card = h('div', { class: 'card' },
      h('p', null, 'To open Michi like an app: tap the Share button, then “Add to Home Screen”.',
        safe ? ' Sign in there too, and your progress is waiting.' : ''),
      button('OK', () => { db.set('seen-ios-hint', true); card.remove(); }, 'text'));
    extras.append(card);
  });

  clear(root).append(main);
}

const stat = (value, label) => h('div', { class: 'stat' }, h('strong', null, value), h('span', null, label));
