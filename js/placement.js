// For learners who already know some Japanese. Rounds of questions stride up the course, longer
// strides after a faultless round, then close in on the first unit not mostly known. Skipped
// units are marked as known and each one is asked about within weeks, so anything overrated soon
// shows up and is retaught.

import { course } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import { shuffle, rng, DAY } from './util.js';

// Which kinds of thing a round asks about, in turn. Grammar and kanji are the harder to bluff.
const MIX = ['word', 'grammar', 'kanji', 'word', 'kana', 'grammar', 'kanji', 'word'];
const STAGE_QUESTIONS = 12;
const UNIT_QUESTIONS = 8;
// With four choices to guess from, almost everything has to be right.
const allowed = total => Math.floor(total / 8);

export function sample(items, count, random) {
  const pools = {};
  for (const it of shuffle(items.filter(i => i.type !== 'grammar' || srs.pickCount(i)), random)) (pools[it.type] ??= []).push(it);
  const steps = [];
  for (let turn = 0; steps.length < count && Object.values(pools).some(p => p.length); turn++) {
    const it = pools[MIX[turn % MIX.length]]?.pop();
    if (!it) continue;
    const skill = it.type === 'grammar' ? 'pick' : it.type === 'kanji' && random() < 0.5 ? 'read' : srs.SKILLS[it.type][0];
    steps.push({ f: 'choose', item: it.id, skill, seed: Math.floor(random() * 1e9) });
  }
  return shuffle(steps, random);
}

/**
 * An adaptive test as a small state machine:
 *   next() -> step or null, answer(correct), result() -> number of units to skip.
 */
export function createPlacement(seed = Date.now()) {
  const random = rng(seed);
  const stages = [...new Set(course.units.map(u => u.stage))];
  const unitsOf = at => course.units.filter(u => u.stage === stages[at]);
  // Stages under low are taken as known, and stage high was not. The same then goes for units
  // inside the stage where they meet.
  let low = 0;
  let high = stages.length;
  let probe = 0;
  let stride = 1;
  let inside = null;
  let queue = [];
  let right = 0;
  let asked = 0;
  let over = !course.units.length;

  const middle = () => Math.floor((inside.low + inside.high) / 2);

  function fill() {
    right = 0;
    asked = 0;
    queue = inside
      ? sample(unitsOf(inside.stage)[middle()].items, UNIT_QUESTIONS, random)
      : sample(unitsOf(probe).flatMap(u => u.items), STAGE_QUESTIONS, random);
    if (!queue.length) over = true;
  }

  function judge(good) {
    if (inside) {
      if (good) inside.low = middle() + 1;
      else inside.high = middle();
      if (inside.low >= inside.high) over = true;
    } else {
      const faultless = right === asked;
      if (good) low = probe + 1;
      else high = probe;
      if (low >= high) {
        if (low >= stages.length) over = true;
        else inside = { stage: low, low: 0, high: unitsOf(low).length };
      } else if (good && high === stages.length) {
        // Nothing has been missed yet, so stride on.
        probe = Math.min(low + stride - 1, stages.length - 1);
        stride = faultless ? stride * 2 : 1;
      } else probe = Math.floor((low + high) / 2);
    }
    if (!over) fill();
  }

  if (!over) fill();

  return {
    next: () => (over ? null : queue[0]),
    answer(correct) {
      if (over) return;
      queue.shift();
      asked++;
      if (correct) right++;
      // Stop a round early once it cannot pass any more.
      const total = asked + queue.length;
      const hopeless = asked - right > allowed(total);
      if (hopeless) queue = [];
      if (!queue.length) judge(!hopeless);
    },
    stop() {
      over = true;
    },
    // Units under the stage reached, and those already proven inside it, count even when stopped.
    result: () => {
      const reached = inside ? inside.stage : low;
      return course.units.filter(u => stages.indexOf(u.stage) < reached).length + (inside?.low ?? 0);
    },
  };
}

/** Mark the first n units as already known. */
export const apply = (n, now = Date.now()) => skip(course.units.slice(0, n), now);

/** Mark units as known without teaching them. Their cards remember that, in case it was too soon. */
export function skip(units, now = Date.now()) {
  const random = rng(units.length + 17);
  // Spread the checks so that no more than about twenty fall due on one day.
  const span = Math.max(37, Math.ceil(units.reduce((sum, u) => sum + u.items.length * 2, 0) / 20));
  // A couple of things from every unit come up within weeks: that is the proof it was known.
  const soon = Math.max(37, Math.ceil(units.length * 2 / 10));
  for (const unit of units) {
    const cards = {};
    let samples = 2;
    for (const it of shuffle(unit.items, random)) {
      for (const skill of srs.skillsOf(it).slice(0, 2)) {
        const days = samples-- > 0 ? 14 + Math.floor(random() * (soon - 13)) : 1 + Math.floor(random() * span);
        if (state.card(unit.id, srs.cardId(it.id, skill))) continue;
        // Never asked, so never trusted for long, however far off the first question is.
        const s = Math.min(30, Math.max(7, days));
        cards[srs.cardId(it.id, skill)] = { s, d: 5, t: now, due: now + days * DAY, n: 2, l: 0, u: now, sk: 1 };
      }
    }
    state.putCards(unit.id, cards);
  }
  state.markPassed(units.map(u => u.id), units.flatMap(u => u.lessonIds));
}
