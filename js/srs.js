// Which skills of which items are open, which are due, and how well they are known.

import { course, item as itemById } from './content.js';
import * as state from './state.js';
import { recall, review } from './fsrs.js';
import { hash } from './util.js';
import { canSpeak } from './audio.js';

export const SKILLS = {
  kana: ['see', 'hear', 'write'],
  word: ['mean', 'hear', 'say'],
  kanji: ['mean', 'read', 'write'],
  grammar: ['pick', 'build', 'make'],
};

export const SKILL_NAMES = {
  see: 'Reading kana', hear: 'Listening', write: 'Writing by hand', mean: 'Meaning',
  say: 'Recalling words', read: 'Reading kanji', pick: 'Choosing grammar',
  build: 'Building sentences', make: 'Writing sentences',
};

export const cardId = (itemId, skill) => `${itemId}~${skill}`;
export function splitCard(id) {
  const at = id.lastIndexOf('~');
  return [id.slice(0, at), id.slice(at + 1)];
}

export function cardOf(it, skill) {
  return state.card(it.unit, cardId(it.id, skill));
}

/** How many recognition questions a grammar point has: gap fills, or else its examples. */
export const pickCount = it => (it.pick ?? it.examples ?? []).length;

const hasData = (it, skill) => {
  if (it.type === 'kana' && skill === 'write') return it.jp.length === 1;
  if (it.type !== 'grammar') return true;
  if (skill === 'pick') return pickCount(it) > 0;
  return (it[skill]?.length ?? 0) > 0;
};

export const skillsOf = it => SKILLS[it.type].filter(s => hasData(it, s));

/** Is a skill usable right now, given what the learner has switched off? */
export function possible(skill, prefs = state.prefs()) {
  if (skill === 'write' && prefs.noDraw) return false;
  if (skill === 'hear' && (prefs.silent || !canSpeak())) return false;
  return true;
}

/**
 * Skills open for an item: the first once introduced, each next one once the last holds. One that
 * is switched off is passed over, so it does not shut away those after it.
 */
export function openSkills(it, prefs = state.prefs()) {
  const list = skillsOf(it).filter(s => possible(s, prefs));
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const c = cardOf(it, list[i]);
    out.push(list[i]);
    // Each harder way of knowing it waits until the one before is well settled.
    if (!c || c.s < (i === 0 ? 2 : 14) || c.n < 2) break;
  }
  return out;
}

export const introduced = it => !!cardOf(it, skillsOf(it)[0]);

/**
 * Cards waiting to be reviewed, most urgent first: those already scheduled and past due,
 * then skills that have just unlocked and were never asked.
 */
export function due(now = Date.now(), prefs = state.prefs()) {
  const old = [];
  const fresh = [];
  for (const it of course.items.values()) {
    if (!introduced(it)) continue;
    for (const skill of openSkills(it, prefs)) {
      const c = cardOf(it, skill);
      if (!c) fresh.push({ item: it.id, skill });
      else if (c.due <= now) old.push({ item: it.id, skill, r: recall(c, now) });
    }
  }
  // Weakest memories first; the hash keeps an order that does not cluster one unit.
  old.sort((a, b) => a.r - b.r || hash(a.item) - hash(b.item));
  fresh.sort((a, b) => itemById(a.item).order - itemById(b.item).order || hash(a.item) - hash(b.item));
  return { old, fresh };
}

export function record(itemId, skill, grade, format, now = Date.now()) {
  const it = itemById(itemId);
  const before = state.card(it.unit, cardId(itemId, skill));
  const after = review(before, grade, now);
  after.f = format;
  if (before?.sk) after.sk = 1;
  state.putCard(it.unit, cardId(itemId, skill), after);
  return after;
}

/** Chance of recalling the item today, averaged over its open skills. */
export function mastery(it, now = Date.now()) {
  if (!introduced(it)) return 0;
  const learned = skillsOf(it).filter(s => cardOf(it, s));
  return learned.reduce((sum, s) => sum + recall(cardOf(it, s), now), 0) / learned.length;
}

/** Items forgotten repeatedly. They get extra help rather than more of the same. */
export const isLeech = (it, skill) => (cardOf(it, skill)?.l ?? 0) >= 4;

/**
 * Words can move to another unit when the course is put in a better order. What was learnt of them
 * goes along: cards are kept by unit, and would otherwise be looked for in the wrong place.
 */
export function rehome() {
  const moved = new Map();
  for (const [id, card, unit] of state.allCards()) {
    const it = itemById(splitCard(id)[0]);
    if (!it || it.unit === unit || state.card(it.unit, id)) continue;
    if (!moved.has(it.unit)) moved.set(it.unit, {});
    moved.get(it.unit)[id] = card;
  }
  moved.forEach((cards, unit) => state.putCards(unit, cards));
}

/** Every card in the unit its item is in now. */
function* cardsInPlace() {
  for (const [id, card, unit] of state.allCards()) {
    const [itemId, skill] = splitCard(id);
    const it = itemById(itemId);
    if (it?.unit === unit) yield [it, skill, card];
  }
}

export function skillSummary(now = Date.now()) {
  const sums = {};
  for (const [, skill, c] of cardsInPlace()) {
    const s = (sums[skill] ??= { n: 0, recall: 0, strong: 0 });
    s.n++;
    s.recall += recall(c, now);
    if (c.s >= 21) s.strong++;
  }
  for (const s of Object.values(sums)) s.recall /= s.n;
  return sums;
}

export function weakest(limit = 10, now = Date.now()) {
  const rows = [];
  for (const [it, skill, c] of cardsInPlace()) {
    if (c.l > 0 || recall(c, now) < 0.7) rows.push({ item: it, skill, lapses: c.l, recall: recall(c, now) });
  }
  return rows.sort((a, b) => b.lapses - a.lapses || a.recall - b.recall).slice(0, limit);
}

/** A unit opens once the one before it has been passed (or skipped by the placement check). */
export function unitOpen(unit) {
  return unit.order === 0 || !!state.checkpoint(course.units[unit.order - 1].id);
}

export function currentUnit() {
  return course.units.find(u => !state.checkpoint(u.id)) ?? course.units[course.units.length - 1];
}

export function nextLesson() {
  const unit = currentUnit();
  let id = unit?.lessonIds.find(l => !state.lessonDone(l));
  // A checkpoint tried and waiting to be retaken does not hold back the unit after it.
  if (!id && unit && state.lastSeen('check:' + unit.id)) id = course.units[unit.order + 1]?.lessonIds.find(l => !state.lessonDone(l));
  return id ? course.lessons.get(id) : null;
}
