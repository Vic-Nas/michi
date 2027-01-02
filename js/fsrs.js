// FSRS version 5 memory model (https://github.com/open-spaced-repetition), written out here
// so that scheduling has no outside dependency.
//
// A card stores s (stability in days), d (difficulty 1..10) and t (time of last review).
// Grades: 1 forgot, 2 hard, 3 good, 4 easy.

import { DAY, clamp } from './util.js';

const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
  1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const DECAY = -0.5;
const FACTOR = 19 / 81;
export const MAX_INTERVAL_DAYS = 365;

export const recallAfter = (days, s) => Math.pow(1 + FACTOR * days / s, DECAY);
export const intervalFor = (s, retention) =>
  s / FACTOR * (Math.pow(retention, 1 / DECAY) - 1);

const initDifficulty = g => W[4] - Math.exp(W[5] * (g - 1)) + 1;

function nextDifficulty(d, g) {
  const moved = d + (-W[6] * (g - 3)) * (10 - d) / 9;
  return clamp(W[7] * initDifficulty(4) + (1 - W[7]) * moved, 1, 10);
}

/** Probability the learner would recall this card now. Zero for a card never reviewed. */
export function recall(card, now = Date.now()) {
  if (!card || !card.t) return 0;
  return recallAfter(Math.max(0, now - card.t) / DAY, card.s);
}

/** Return a new card state after an answer. */
// Aiming to recall 86 times in 100 costs far fewer reviews than 90, which leaves time for new things.
export function review(card, grade, now = Date.now(), retention = 0.86) {
  let s, d;
  const reps = card?.n ?? 0;
  const lapses = card?.l ?? 0;
  if (!card || !card.t) {
    s = W[grade - 1];
    d = clamp(initDifficulty(grade), 1, 10);
  } else {
    // Next morning counts as a day, even when it comes a few hours short of one.
    const since = Math.max(0, now - card.t) / DAY;
    const days = since > 0.5 ? Math.max(1, since) : since;
    d = nextDifficulty(card.d, grade);
    if (days < 1) {
      // Same day repeats change stability only a little.
      s = card.s * Math.exp(W[17] * (grade - 3 + W[18]));
      if (grade === 1) s = Math.min(s, card.s);
    } else {
      const r = recallAfter(days, card.s);
      if (grade === 1) {
        s = W[11] * Math.pow(card.d, -W[12]) * (Math.pow(card.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
        s = Math.min(s, card.s);
      } else {
        const hard = grade === 2 ? W[15] : 1;
        const easy = grade === 4 ? W[16] : 1;
        s = card.s * (1 + Math.exp(W[8]) * (11 - card.d) * Math.pow(card.s, -W[9]) *
          (Math.exp(W[10] * (1 - r)) - 1) * hard * easy);
      }
    }
  }
  s = clamp(s, 0.05, 36500);
  // A forgotten card comes back within the sitting, ten minutes on.
  const wait = grade === 1 ? 10 / 1440 : clamp(Math.round(intervalFor(s, retention)), 1, MAX_INTERVAL_DAYS);
  return {
    s: Math.round(s * 1000) / 1000,
    d: Math.round(d * 1000) / 1000,
    t: now,
    due: Math.round(now + wait * DAY),
    n: reps + 1,
    l: lapses + (grade === 1 && reps > 0 ? 1 : 0),
    u: now,
  };
}
