// For learners who already know some Japanese. Questions climb the course stage by stage, then
// unit by unit, and stop at the first unit not mostly known. Skipped units are marked as known
// with reviews spread over the coming weeks, so anything overrated soon shows up and is retaught.

import { course } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import { shuffle, rng, DAY } from './util.js';

const PASS = 0.75;

export function sample(items, count, random) {
  const steps = [];
  for (const it of shuffle(items.filter(i => i.type !== 'grammar' || srs.pickCount(i)), random).slice(0, count)) {
    const skill = it.type === 'grammar' ? 'pick' : it.type === 'kanji' && random() < 0.5 ? 'read' : srs.SKILLS[it.type][0];
    steps.push({ f: 'choose', item: it.id, skill, seed: Math.floor(random() * 1e9) });
  }
  return steps;
}

/**
 * An adaptive test as a small state machine:
 *   next() -> step or null, answer(correct), result() -> number of units to skip.
 */
export function createPlacement(seed = Date.now()) {
  const random = rng(seed);
  const stages = [...new Set(course.units.map(u => u.stage))];
  let stageAt = 0;
  // Once a stage has failed, search inside it for the first unit not mostly known.
  let low = null;
  let high = null;
  let passed = 0;
  let queue = [];
  let right = 0;
  let asked = 0;
  let over = false;

  const unitsOfStage = () => course.units.filter(u => u.stage === stages[stageAt]);
  const middle = () => Math.floor((low + high) / 2);

  function fill() {
    right = 0;
    asked = 0;
    queue = low === null
      ? sample(unitsOfStage().flatMap(u => u.items), 8, random)
      : sample(unitsOfStage()[middle()].items, 5, random);
    if (!queue.length) over = true;
  }

  function judge() {
    const good = asked > 0 && right / asked >= PASS;
    if (low === null) {
      if (good) {
        passed += unitsOfStage().length;
        stageAt++;
        if (stageAt >= stages.length) over = true;
      } else {
        low = 0;
        high = unitsOfStage().length;
      }
    } else if (good) low = middle() + 1;
    else high = middle();
    if (low !== null && low >= high) {
      passed += low;
      over = true;
    }
    if (!over) fill();
  }

  if (course.units.length) fill();
  else over = true;

  return {
    next: () => (over ? null : queue[0]),
    answer(correct) {
      if (over) return;
      queue.shift();
      asked++;
      if (correct) right++;
      // Stop a block early once it cannot pass any more.
      const total = asked + queue.length;
      const hopeless = (asked - right) > total * (1 - PASS);
      if (hopeless) { queue = []; }
      if (!queue.length) judge();
    },
    stop() {
      if (over) return;
      // Units already proven inside the stage being searched still count.
      passed += low ?? 0;
      over = true;
    },
    result: () => passed,
  };
}

/** Mark the first n units as already known. */
export const apply = (n, now = Date.now()) => skip(course.units.slice(0, n), now);

/** Mark units as known without teaching them. Their cards remember that, in case it was too soon. */
export function skip(units, now = Date.now()) {
  const random = rng(units.length + 17);
  // Spread the checks so that no more than about twenty fall due on one day.
  const span = Math.max(37, Math.ceil(units.reduce((sum, u) => sum + u.items.length * 2, 0) / 20));
  for (const unit of units) {
    const cards = {};
    for (const it of unit.items) {
      for (const skill of srs.skillsOf(it).slice(0, 2)) {
        const days = 1 + Math.floor(random() * span);
        if (state.card(unit.id, srs.cardId(it.id, skill))) continue;
        cards[srs.cardId(it.id, skill)] = { s: Math.max(7, days), d: 5, t: now, due: now + days * DAY, n: 2, l: 0, u: now, sk: 1 };
      }
    }
    state.putCards(unit.id, cards);
  }
  state.markPassed(units.map(u => u.id), units.flatMap(u => u.lessonIds));
}
