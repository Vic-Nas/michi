// Decides what to do next. Every few minutes it weighs what is possible right now: what is about
// to be forgotten, what has been done so far, how it has been going, what the learner wants
// Japanese for and what they tend to skip. It returns a ranked list, never a fixed programme.

import { course, item } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import * as model from './model.js';
import * as sentences from './sentences.js';
import * as steps from './planner.js';
import * as maker from './maker.js';
import { shuffle, rng, clamp, DAY, dayKey } from './util.js';
import { plain } from './kana.js';
import { canSpeak } from './audio.js';
import * as ears from './ears.js';
import * as life from './life.js';
import * as dict from './dict.js';

const STRAND = {
  welcome: 'study', review: 'study', lesson: 'study', check: 'study', contrast: 'study', leap: 'study',
  read: 'input', listen: 'input', story: 'input', day: 'input', ears: 'input', life: 'input',
  pattern: 'output', compose: 'output', forms: 'output', brush: 'output', talk: 'output', sprint: 'fluency',
};
// Share of activities each strand should get over a sitting.
const TARGET = { study: 0.42, input: 0.28, output: 0.2, fluency: 0.1 };
const HEAVY = new Set(['lesson', 'pattern', 'compose', 'talk', 'check']);

export const GOALS = {
  anime: ['Shows and anime', { listen: 1.5, story: 1.4, day: 1.2, read: 1.1, talk: 1.1, ears: 1.3 }],
  reading: ['Reading', { read: 1.6, story: 1.3, day: 1.4, brush: 1.2 }],
  travel: ['Travel', { talk: 1.5, listen: 1.4, compose: 1.2, life: 2 }],
  talking: ['Talking with people', { talk: 1.8, compose: 1.5, forms: 1.2, listen: 1.3, ears: 1.3 }],
  writing: ['Writing by hand', { brush: 1.9, pattern: 1.3, compose: 1.2 }],
};

export const PACES = { gentle: ['Gentle', 0.35], steady: ['Steady', 0.55], brisk: ['Brisk', 0.85] };

export const goalMinutes = (prefs, now = Date.now()) => prefs.minutes[new Date(now).getDay()] || 20;

/** New things worth meeting in one day at the learner's pace. Past half an hour, a minute buys less. */
export function dailyNew(prefs, now = Date.now()) {
  const minutes = goalMinutes(prefs, now);
  const counted = Math.min(minutes, 30) + Math.max(0, minutes - 30) / 2;
  return Math.max(6, Math.round(counted * (PACES[prefs.pace] ?? PACES.steady)[1] * momentum()));
}

/** More waiting for review than most of today could clear. */
const behind = (due, prefs, now) => due.old.length * 11 > goalMinutes(prefs, now) * 60 * 0.8;

/**
 * New material is a daily amount, not one pastime among many: while today is owed some, every
 * few activities is a lesson.
 */
function timeForNew({ due, history, recent, prefs, left, now }) {
  const today = state.day(dayKey(now)).learned;
  if (today >= dailyNew(prefs, now) || left < 3 || model.struggling()) return false;
  // Behind on reviews: only a trickle, but never nothing for days on end.
  if (behind(due, prefs, now) && (today || [1, 2].some(n => state.day(dayKey(now - n * DAY)).learned))) return false;
  // Not right after another lesson, and not ahead of a pile that is waiting.
  if (recent.slice(-2).includes('lesson')) return false;
  return history.length > 0 || due.old.length < 10;
}

/** More new things while nearly everything is landing, fewer while it is not. */
function momentum() {
  const { p, n } = model.accuracy();
  if (n < 30) return 1;
  return p >= 0.92 ? 1.4 : p < 0.7 ? 0.6 : 1;
}

const items = types => types.flatMap(t => course.byType[t]);
const newTitle = lesson => `New: ${lesson.title}`;

/** Cards for what was met most recently, newest first. */
function justMet(prefs) {
  return items(['kana', 'word', 'kanji'])
    .filter(srs.introduced)
    .map(it => [srs.cardOf(it, srs.skillsOf(it)[0]).t, it])
    .sort((a, b) => b[0] - a[0])
    .map(([, it]) => {
      const open = srs.skillsOf(it).filter(s => srs.possible(s, prefs));
      return { item: it.id, skill: open[Math.floor(Math.random() * Math.min(2, open.length))] };
    })
    .filter(c => c.skill);
}

/** With every unit passed, new things are the next most used words of the dictionary. */
function moreWords(prefs, score) {
  if (!dict.commonWords().length) { dict.loadCommon(); return null; }
  const words = dict.next(6, srs.introduced);
  if (!words.length) return null;
  return {
    title: 'New words', why: 'The next most used ones after what you know', score,
    build: () => steps.studySteps(dict.learn(words), prefs),
  };
}

// Each offer returns null when it cannot be done now, or what it would be.
const OFFERS = {
  welcome({ due, history, prefs, random, now }) {
    if (history.length || steps.gapDays(now) < 7 || due.old.length <= 15) return null;
    return {
      title: 'Welcome back: what stuck?', why: 'A short check before anything new', score: 20,
      build: () => steps.cardSteps(shuffle(due.old, random).slice(0, 15), prefs, random),
    };
  },

  review({ due, chunk, left, prefs, random, now }) {
    // When behind, start with what can still be saved, not with what is already lost.
    const waiting = behind(due, prefs, now) ? [...due.old].reverse() : due.old;
    const pool = [...waiting, ...due.fresh.slice(0, 8)];
    // In a few minutes, reviews must leave room for something else.
    const size = Math.round(chunk * (behind(due, prefs, now) ? 7 : 5) * (left <= 8 ? 0.5 : 1));
    if (pool.length < 3) {
      // Nothing is fading yet, but what was just met can still be practised another way.
      const recent = justMet(prefs).slice(0, 12);
      if (recent.length < 3) return null;
      return {
        title: 'Practise what you just met', why: 'Once more, another way, while it is fresh', score: 0.8,
        build: () => steps.cardSteps(shuffle(recent, random), prefs, random),
      };
    }
    return {
      title: 'Bring back', why: due.old.length ? 'Some things are about to fade' : 'Take what you know a step further',
      score: 0.5 + Math.min(1.6, due.old.length / 20) + (due.fresh.length ? 0.2 : 0),
      build: () => steps.cardSteps(shuffle(pool.slice(0, size), random), prefs, random),
    };
  },

  lesson({ due, prefs, random, now }) {
    const lesson = srs.nextLesson();
    const enough = state.day(dayKey(now)).learned >= dailyNew(prefs, now);
    const backlog = behind(due, prefs, now);
    const score = enough ? 0.15 : backlog || model.struggling() ? 0.4 : 1.6;
    // Waiting for a checkpoint is not the end of the course.
    if (!lesson) return course.units.every(u => state.checkpoint(u.id)) ? moreWords(prefs, score) : null;
    return {
      title: newTitle(lesson),
      why: enough ? 'You have met plenty of new things today' : backlog ? 'Bringing back older things first would help' : 'Ready for something new',
      score,
      build: () => {
        const list = steps.lessonSteps(lesson, prefs);
        // Meet the new words inside sentences straight away.
        const keys = lesson.items.filter(i => i.type === 'word').map(i => i.id.slice(2));
        const rows = sentences.using(keys, 3, random);
        list.splice(list.length - 1, 0, ...rows.map(row => steps.readStep(row, false, random)));
        return list;
      },
    };
  },

  check({ prefs, now }) {
    const unit = srs.currentUnit();
    if (!unit || state.checkpoint(unit.id) || !unit.lessonIds.every(id => state.lessonDone(id))) return null;
    const triedToday = dayKey(state.lastSeen('check:' + unit.id)) === dayKey(now);
    return {
      title: `Checkpoint: ${unit.title}`, why: triedToday ? 'Try again when it has settled' : 'Show what you learnt and open the next unit',
      score: triedToday ? 0.3 : 2.2,
      build: () => {
        state.see('check:' + unit.id);
        return steps.checkpointSteps(unit, prefs);
      },
    };
  },

  leap({ history, random, now }) {
    const unit = srs.currentUnit();
    const { p, n } = model.accuracy();
    const quick = model.ahead();
    // Not for a beginner: everything right then only means it was shown a moment ago.
    const passed = course.units.filter(u => state.checkpoint(u.id)).length;
    if (!state.profile()?.knewSome && passed < (quick ? 1 : 3)) return null;
    // Never the opening activity, and not soon after finding the limit.
    if (!history.length || !unit || state.checkpoint(unit.id) || (!quick && (n < 25 || p < 0.9))) return null;
    // Each look that finds nothing makes the next one wait twice as long.
    const wait = (quick ? 1 : 10) * 2 ** clamp(model.missedLeaps() - 1, 0, 4);
    if (now - state.lastSeen('leap:fail') < wait * DAY) return null;
    return {
      title: 'Skip ahead?', why: quick ? 'These are coming at once. Show what you already know' : 'You are getting nearly everything right. Show what you already know',
      score: 1.1, quick,
      build: () => steps.leapSteps(unit.order, quick ? 3 : 1, random),
    };
  },

  contrast({ random }) {
    const pairs = model.confusions().map(p => p.map(item)).filter(p => p.every(i => i && srs.introduced(i))).slice(0, 3);
    if (!pairs.length) return null;
    return {
      title: 'Tell them apart', why: `You have mixed up ${pairs.map(p => p.map(i => plain(i.jp)).join(' and ')).join(', ')}`,
      score: 1.3,
      build: () => {
        pairs.forEach(([a, b]) => model.resolveConfusion(a.id, b.id));
        return shuffle(pairs.flatMap(([a, b]) => [[a, b], [b, a], [a, b], [b, a]]), random).map(([it, other]) => ({
          f: 'choose', item: it.id, skill: srs.SKILLS[it.type][0], rivals: [other.id], seed: Math.floor(random() * 1e9),
        }));
      },
    };
  },

  read({ bank, chunk, random, weak, composer }) {
    if (bank.length < 4 && !composer) return null;
    return {
      title: 'Read', why: 'Sentences made of words you know', score: 0.9,
      build: () => steps.readingSteps(Math.round(chunk * 1.6), { bank, want: weak, random }),
    };
  },

  listen({ bank, chunk, random, weak, prefs, composer }) {
    if ((bank.length < 4 && !composer) || prefs.silent || !canSpeak()) return null;
    return {
      title: 'Listen', why: 'Train your ear on sentences within reach', score: 0.85,
      build: () => steps.readingSteps(Math.round(chunk * 1.5), { listen: true, bank, want: weak, random }),
    };
  },

  compose({ chunk, random, composer }) {
    if (!composer) return null;
    return {
      title: 'Make sentences', why: 'Say something new with what you know', score: 0.75,
      build: () => steps.composeSteps(Math.round(chunk * 1.5), random),
    };
  },

  forms({ chunk, random }) {
    if (maker.knownVerbs().length < 4 || !maker.openForms().length) return null;
    return {
      title: 'Verb forms', why: 'Change the ending without stopping to think', score: 0.7,
      build: () => steps.formSteps(Math.round(chunk * 3), random),
    };
  },

  day({ prefs, random }) {
    const made = maker.day(random);
    if (!made) return null;
    const listen = !prefs.silent && canSpeak() && random() < 0.5;
    return {
      title: 'Someone’s day', why: listen ? 'Follow a few sentences by ear' : 'A few sentences that hang together', score: 0.8,
      build: () => [{ f: 'day', ...made, listen, seed: Math.floor(random() * 1e9) }],
    };
  },

  story({ prefs, random, now }) {
    const scene = steps.pickStory();
    if (!scene) return null;
    const last = state.lastSeen('story:' + scene.id);
    const listen = !prefs.silent && canSpeak() && random() < 0.6;
    return {
      title: `Story: ${scene.story.title}`, why: last ? 'Hear it again with less effort' : 'A new scene is ready',
      score: !last ? 1.7 : now - last > 4 * DAY ? 0.6 : 0.15,
      build: () => [{ f: 'story', unit: scene.id, listen }],
    };
  },

  pattern({ prefs, random }) {
    const known = course.byType.grammar.filter(g => srs.introduced(g) && (g.build?.length || g.examples?.length));
    if (!known.length) return null;
    const point = known.map(g => [srs.mastery(g) + random() * 0.15, g]).sort((a, b) => a[0] - b[0])[0][1];
    return {
      title: `Pattern: ${plain(point.pattern)}`, why: point.title, score: 0.75,
      build: () => {
        const list = [{ f: 'intro', item: point.id }];
        const add = (f, skill, all, count) => shuffle([...Array(all).keys()], random).slice(0, count)
          .forEach(n => list.push({ f, item: point.id, skill, n, seed: Math.floor(random() * 1e9) }));
        add('choose', 'pick', srs.pickCount(point), 2);
        const made = maker.covers(point.id) ? maker.compose(4, { grammar: point.id, random }) : [];
        if (made.length < 4) {
          add('build', 'build', point.build?.length ?? 0, 2);
          add('make', 'make', point.make?.length ?? 0, 1);
          return list;
        }
        list.push(steps.composedRead(made[0], false, random));
        made.slice(1).forEach((gen, i) => {
          const f = i === 2 && point.make?.length ? 'make' : 'build';
          list.push({ f, ...(point[f]?.length ? { item: point.id } : {}), skill: f, gen, seed: Math.floor(random() * 1e9) });
        });
        return list;
      },
    };
  },

  brush({ chunk, prefs, random }) {
    if (prefs.noDraw || items(['kana', 'kanji']).filter(i => i.jp.length === 1 && srs.introduced(i)).length < 4) return null;
    return {
      title: 'Write', why: 'Your hand remembers what your eyes only recognise', score: 0.55,
      build: () => steps.writingSteps(chunk * 60, prefs, random),
    };
  },

  talk({ chunk, prefs, random }) {
    const list = steps.speakingSteps(chunk * 60, prefs, random);
    if (list.length < 3) return null;
    return { title: 'Say it out loud', why: 'Make your mouth used to it', score: 0.55, build: () => list };
  },

  ears({ prefs, random }) {
    if (prefs.silent || !canSpeak() || course.byType.kana.filter(srs.introduced).length < 10 || !ears.ready()) return null;
    const group = ears.chooseGroup(prefs, random);
    return { title: 'Ear gym', why: ears.GROUPS[group].title, score: 0.65, build: () => ears.round(prefs, random, group) };
  },

  life({ prefs, random }) {
    if (!life.ready()) return null;
    return { title: 'Real life', why: 'Prices, times, menus and signs', score: 0.7, build: () => life.round(prefs, random) };
  },

  sprint({ random }) {
    const known = items(['word', 'kana', 'kanji']).filter(i => srs.introduced(i) && srs.mastery(i) > 0.5);
    if (known.length < 20) return null;
    return {
      title: 'Speed round', why: 'Quick and easy, for fluency', score: 0.45,
      build: () => [{ f: 'speed', seed: Math.floor(random() * 1e9) }],
    };
  },
};

function weigh(offer, type, { history, recent, prefs, spent, left, now, due }) {
  let score = offer.score;
  score *= Math.max(1, ...(prefs.goals ?? []).map(g => GOALS[g]?.[1][type] ?? 1));
  // What has not been done for days comes round again.
  const last = state.lastSeen('act:' + type);
  // Never tried counts as long ago, or a weaker kind could be passed over for ever.
  score *= last ? 1 + clamp((now - last) / DAY, 0, 14) * 0.3 : 2.2;
  if (recent.length) {
    // A strand that has had less than its share so far gets a strong push.
    const share = recent.filter(t => STRAND[t] === STRAND[type]).length / recent.length;
    score *= Math.exp(3 * (TARGET[STRAND[type]] - share));
  }
  if (history.length) {
    // Never the same kind twice running, and rarely every other time.
    const catchingUp = type === 'review' && behind(due, prefs, now);
    if (history.at(-1) === type) score *= 0.05;
    else if (history.at(-2) === type && !catchingUp) score *= 0.6;
    if (!catchingUp) score /= 1 + 0.25 * history.filter(t => t === type).length;
  }
  score *= model.liking(type);
  if (model.struggling()) score *= HEAVY.has(type) && type !== 'talk' ? 0.5 : STRAND[type] === 'input' ? 1.25 : 1;
  if (spent > 22 && HEAVY.has(type)) score *= 0.6;
  if (left < 3 && HEAVY.has(type)) score *= 0.4;
  return score;
}

/**
 * What could be done now, best first. left and spent are minutes of this sitting; history lists
 * the kinds already done in it.
 */
export function suggest({ left = 20, spent = 0, history = [], dropped = [], prefs = state.prefs(), now = Date.now(), seed = now } = {}) {
  const effective = {
    ...prefs,
    silent: prefs.silent || dropped.includes('listen'),
    noDraw: prefs.noDraw || dropped.includes('draw'),
    quiet: prefs.quiet || dropped.includes('speak'),
  };
  const random = rng(seed);
  const due = srs.due(now, effective);
  const bank = sentences.readable(1);
  const weak = due.old.slice(0, 30).filter(c => c.item.startsWith('w:')).map(c => c.item.slice(2));
  // A sitting just begun is balanced with the ones before it.
  const recent = [...model.lately().slice(0, -history.length || undefined), ...history].slice(-Math.max(5, history.length));
  const context = { left, spent, history, recent, prefs: effective, now, random, due, bank, weak, composer: maker.ready(), chunk: clamp(left, 3, 6) };
  const ranked = Object.entries(OFFERS)
    .flatMap(([type, make]) => {
      const offer = make(context);
      return offer ? [{ ...offer, type, minutes: Math.round(context.chunk), score: weigh(offer, type, context) }] : [];
    })
    .sort((a, b) => b.score - a.score);
  // Someone well past this material is not made to wait for the chance to leave it behind. Once a
  // sitting is enough: after that it takes its turn like anything else.
  const jump = history.includes('leap') ? -1 : ranked.findIndex(o => o.quick);
  if (jump >= 0) {
    if (jump > 0) ranked.unshift(...ranked.splice(jump, 1));
  } else if (timeForNew(context)) {
    const at = ranked.findIndex(o => o.type === 'lesson');
    // A checkpoint that is ready still goes first: it opens what comes next.
    if (at > 0 && ranked[0].type !== 'check') ranked.unshift(...ranked.splice(at, 1));
  }
  return ranked;
}
