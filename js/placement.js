// For learners who already know some Japanese. Questions climb the course stage by stage, then
// unit by unit, and stop at the first unit not mostly known. Skipped units are marked as known
// with reviews spread over the coming weeks, so anything overrated soon shows up and is retaught.

import { course } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import { shuffle, rng, DAY } from './util.js';

const PASS = 0.75;

function sample(items, count, random) {
  const steps = [];
  for (const it of shuffle(items.filter(i => i.type !== 'grammar' || i.pick?.length), random).slice(0, count)) {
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
  let unitAt = null; // set once a stage has failed, to find the exact unit
  let passed = 0;
  let queue = [];
  let right = 0;
  let asked = 0;
  let over = false;

  const unitsOfStage = () => course.units.filter(u => u.stage === stages[stageAt]);

  function fill() {
    right = 0;
    asked = 0;
    if (unitAt === null) {
      const units = unitsOfStage();
      queue = sample(units.flatMap(u => u.items), 8, random);
    } else {
      queue = sample(unitsOfStage()[unitAt].items, 5, random);
    }
    if (!queue.length) over = true;
  }

  function judge() {
    const good = asked > 0 && right / asked >= PASS;
    if (unitAt === null) {
      if (good) {
        passed += unitsOfStage().length;
        stageAt++;
        if (stageAt >= stages.length) over = true;
      } else unitAt = 0;
    } else if (good) {
      passed++;
      unitAt++;
      if (unitAt >= unitsOfStage().length) over = true;
    } else over = true;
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
    stop() { over = true; },
    result: () => passed,
  };
}

/** Mark the first n units as already known. */
export function apply(n, now = Date.now()) {
  const random = rng(n + 17);
  for (const unit of course.units.slice(0, n)) {
    for (const it of unit.items) {
      for (const skill of srs.skillsOf(it).slice(0, 2)) {
        const days = 7 + Math.floor(random() * 30);
        state.putCard(it.unit, srs.cardId(it.id, skill), {
          s: days, d: 5, t: now, due: now + Math.ceil(random() * days) * DAY, n: 2, l: 0, u: now,
        });
      }
    }
    unit.lessonIds.forEach(id => state.markLesson(id));
    state.markCheckpoint(unit.id, 0, true);
  }
}
