// Runs a sitting, one step at a time, saving after every answer so that it can be left and resumed
// at the same question. The director offers the next activity whenever one ends. No DOM here.

import * as state from './state.js';
import * as srs from './srs.js';
import { formatFor, seconds, leapSteps } from './planner.js';
import { skip } from './placement.js';
import { suggest } from './director.js';
import * as model from './model.js';
import { item as itemById, unitById } from './content.js';
import { readable } from './ears.js';
import { dayKey, hash, rng, DAY } from './util.js';

// Longest time one step can add to study time, so an abandoned screen counts for little.
const CAP_MS = { story: 420000, day: 420000, freewrite: 420000, speed: 90000, note: 180000, talk: 120000, shadow: 120000 };
const DEFAULT_CAP = 60000;

const DROPS = {
  listen: s => s.f === 'dictate' || s.f === 'ears' || (s.f === 'choose' && s.skill === 'hear'),
  draw: s => s.f === 'draw',
  speak: s => s.f === 'shadow' || s.f === 'talk',
  // Planned by an earlier version of the app, which did not look at the characters met so far.
  unmet: s => (s.f === 'ears' && !readable(s)) || (s.f === 'read' && !s.frame && !!s.row && !srs.kanaAll(s.row[0])),
};

/** The same step read instead of heard, where that still makes sense. */
function withoutSound(step) {
  if (step.f === 'story' || step.f === 'read' || step.f === 'day') return { ...step, listen: false };
  if (step.say && (step.f === 'quiz' || step.f === 'number')) return { ...step, say: null, big: step.say };
  return step;
}

let shownAt = 0;
let interrupted = false;
let took = null;
if (globalThis.document) {
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupted = true; });
}

/** The sitting that can be resumed, or null. One not touched for two days is given up. */
export function pending(now = Date.now()) {
  const top = state.session();
  // A sitting set aside for something else comes back once that is done.
  const s = top?.over ? top.parked : top;
  if (!s || s.over || now - Math.max(s.startedAt, s.u ?? 0) > 2 * DAY) return null;
  return s;
}

/** The sitting to keep while something else is done: the main one, not another side activity. */
function toKeep(now) {
  const s = pending(now);
  const keep = s?.fixed ? s.parked : s;
  return keep ? { parked: keep } : {};
}

const fresh = (minutes, now, more) => ({
  startedAt: now, day: dayKey(now), minutes, blocks: [], bi: 0, si: 0, history: [],
  activeMs: 0, answered: 0, right: 0, learned: 0, check: { right: 0, total: 0 }, probe: { right: 0, total: 0 }, dropped: [], ...more,
});

/** Begin a sitting of about this long. What to do is chosen as it goes. */
export function start(minutes, { now = Date.now() } = {}) {
  const s = fresh(minutes, now, toKeep(now));
  state.setSession(s);
  return s;
}

/** A sitting made from given blocks, used to practise one unit again or to take a checkpoint. */
export function startWith(blocks, now = Date.now()) {
  const usable = blocks.filter(b => b.steps.length);
  if (!usable.length) return null;
  const length = usable.reduce((sum, b) => sum + seconds(b.steps), 0);
  const s = fresh(Math.ceil(length / 60), now, { blocks: usable, fixed: true, ...toKeep(now) });
  state.setSession(s);
  return s;
}

/** Activities that could come next, best first. */
export function options(now = Date.now()) {
  const s = pending(now);
  if (!s) return [];
  return suggest({
    left: s.minutes - s.activeMs / 60000, spent: s.activeMs / 60000,
    history: s.history, dropped: s.dropped, now, seed: s.startedAt + s.history.length * 7919,
  });
}

/** Take one of the offered activities. Returns false when it turned out to be empty. */
export function choose(option) {
  const s = pending();
  if (!s) return false;
  const steps = option.build();
  s.history = [...s.history, option.type];
  if (!steps.length) {
    state.setSession(s);
    return false;
  }
  if (option.type === 'check') s.check = { right: 0, total: 0 };
  s.probe = { right: 0, total: 0 };
  s.blocks = [...s.blocks, { kind: option.type, title: option.title, steps }];
  s.bi = s.blocks.length - 1;
  s.si = 0;
  model.noteTaste(option.type, false);
  state.see('act:' + option.type);
  state.setSession(s);
  return true;
}

/** Carry on the paused sitting with this much time from now. */
export function retime(minutes) {
  const s = pending();
  if (!s) return;
  s.minutes = Math.max(1, Math.round(s.activeMs / 60000) + minutes);
  state.setSession(s);
}

export function extend(minutes) {
  const s = pending();
  if (!s) return;
  s.minutes = Math.ceil(Math.max(s.minutes, s.activeMs / 60000) + minutes);
  state.setSession(s);
}

export function finish() {
  const s = pending();
  if (!s) return null;
  s.over = true;
  state.setSession(s);
  return s;
}

export function current() {
  const s = pending();
  if (!s) return null;
  const block = s.blocks[s.bi];
  if (!block) return null;
  return { session: s, block, step: block.steps[s.si] };
}

/** Call when a step is put on screen. */
export function shown(now = Date.now()) {
  shownAt = now;
  interrupted = false;
  took = null;
}

/**
 * Time taken to answer the current step, or 0 when the app was left in between (so it is not held
 * against you). It stops at the first look, which is when the answer is given: reading the
 * correction afterwards is not part of it.
 */
export const elapsed = () => (took ??= interrupted ? 0 : Date.now() - shownAt);

export function grade(itemId, skill, value, format) {
  const s = pending();
  const block = s?.blocks[s.bi];
  const step = block?.steps[s.si];
  // Probing what has not been taught must leave no trace in memory or accuracy.
  if (step?.probe) return;
  const it = itemById(itemId);
  const skipped = srs.cardOf(it, skill)?.sk === 1;
  srs.record(itemId, skill, value, format);
  model.noteAnswer(skill, value > 1);
  if (block && block.kind !== 'lesson') model.notePace(value > 1, elapsed());
  if (skipped && value === 1) reopenIfShaky(it.unit);
  // Who can produce a word knows what it means, so that is not asked as well.
  if (it.type === 'word' && skill === 'say' && format === 'type' && value > 1) {
    const meaning = srs.cardOf(it, 'mean');
    if (meaning && srs.isDue(meaning)) srs.record(itemId, 'mean', 3, 'type');
  }
  if (!s) return;
  // A forgotten card comes back a few questions later, once.
  if (value === 1 && step && !step.retry && !step.check) {
    const random = rng(hash(itemId + s.si));
    const again = { f: formatFor(it, skill, state.prefs(), random), item: itemId, skill, retry: true, seed: hash(itemId + 'again' + s.si) };
    if (it.type === 'grammar') again.n = step.n;
    // The same composed sentence once more, when it is asked the same kind of way.
    if (step.gen && (again.f === 'build' || again.f === 'make')) again.gen = step.gen;
    const at = Math.min(block.steps.length, s.si + 5);
    // Lesson and verdict steps close a block and must stay last.
    const last = block.steps.at(-1);
    const where = ['done', 'verdict'].includes(last.f) ? Math.min(at, block.steps.length - 1) : at;
    // Something skipped and not known after all is taught before it is asked again.
    block.steps.splice(where, 0, ...(skipped ? [{ f: 'intro', item: itemId, again: true }, again] : [again]));
    state.setSession(s);
  }
}

/** When a third of what has been checked in a skipped unit is unknown, its lessons come back. */
function reopenIfShaky(unitId) {
  const unit = unitById(unitId);
  if (!unit || !state.checkpoint(unitId)) return;
  let asked = 0;
  let failed = 0;
  // A slip or two is normal in what one knows well.
  const enough = Math.min(3, unit.items.length);
  for (const it of unit.items) {
    const cards = srs.skillsOf(it).map(k => srs.cardOf(it, k)).filter(c => c?.sk);
    if (cards.some(c => c.sk > 1)) asked++;
    if (cards.some(c => c.sk === 3)) failed++;
  }
  if (failed >= enough && failed * 3 >= asked) state.reopen(unitId);
}

export const probeScore = () => pending()?.probe ?? { right: 0, total: 0 };

/** Act on a finished probe: skip what was known and look further, or narrow down. */
export function leap(passed, further = true) {
  const s = pending();
  const step = s?.blocks[s.bi]?.steps[s.si];
  if (step?.f !== 'leap') return;
  // Not a single miss means the limit is far off, so the next look is much further.
  const faultless = s.probe?.total > 0 && s.probe.right === s.probe.total;
  s.probe = { right: 0, total: 0 };
  let next = [];
  if (passed) {
    model.noteLeap(true);
    skip(step.units.map(unitById));
    if (further) next = leapSteps(step.from + step.span, step.shrunk ? step.span : step.span * (faultless ? 4 : 2), Math.random, step.shrunk);
  } else if (further && step.span > 1) {
    next = leapSteps(step.from, Math.floor(step.span / 2), Math.random, true);
  } else {
    state.see('leap:fail');
    model.noteLeap(false);
    model.forgetPace();
  }
  s.blocks[s.bi].steps.splice(s.si + 1, 0, ...next);
  state.setSession(s);
}

/** A sentence understood or not. Words in it that were due count as recalled. */
export function understood(correct, row, heard, now = Date.now()) {
  model.noteAnswer(heard ? 'hear' : 'mean', correct);
  if (!correct) return;
  for (const key of row[2]) {
    const it = itemById('w:' + key);
    const card = it && srs.cardOf(it, 'mean');
    // Seen among others and with a sentence to help: a weaker proof than being asked it.
    if (card && srs.isDue(card, now)) srs.record(it.id, 'mean', 2, 'read', now);
  }
}

/**
 * A composed sentence produced or taken down. What was due among its words and grammar counts as
 * recalled. graded: the answer has already been counted against one card.
 */
export function composed(correct, sentence, skill, graded = false, now = Date.now()) {
  if (!graded) model.noteAnswer(skill, correct);
  if (!correct) return;
  const recall = (id, as) => {
    const it = itemById(id);
    const card = it && srs.cardOf(it, as);
    if (card && srs.isDue(card, now)) srs.record(id, as, 3, skill === 'hear' ? 'dictate' : skill, now);
  };
  if (skill !== 'hear') sentence.grammar.forEach(g => recall('g:' + g, skill));
  sentence.words.forEach(w => recall('w:' + w, skill === 'hear' ? 'hear' : 'say'));
}

export const confused = (a, b) => model.noteConfusion(a, b);

/** A block finished: go on to a choice, or end a fixed sitting. */
function settle(s) {
  const ended = s.bi >= s.blocks.length;
  if (ended && s.fixed) s.over = true;
  return { over: !!s.over, needsChoice: ended && !s.over };
}

function advance(s) {
  s.si++;
  while (s.bi < s.blocks.length && s.si >= s.blocks[s.bi].steps.length) {
    s.bi++;
    s.si = 0;
  }
}

/**
 * Finish the current step. result: { counted, correct, n, ok, learned }.
 * Returns { needsChoice, blockEnded, over, session }.
 */
export function done(result = {}, now = Date.now()) {
  const s = pending();
  if (!s) return { over: true };
  const step = s.blocks[s.bi].steps[s.si];
  const ms = Math.max(0, Math.min(now - shownAt, CAP_MS[step.f] ?? DEFAULT_CAP));
  const n = result.counted ? result.n ?? 1 : 0;
  // Self-rated steps (speaking, free writing) are not held against accuracy, but "not yet" is
  // not a right answer either.
  const ok = !result.counted ? 0 : result.ok ?? (result.correct || (result.ungraded && result.correct !== false) ? n : 0);
  s.activeMs += ms;
  s.answered += n;
  s.right += ok;
  const part = s.blocks[s.bi];
  if (!result.ungraded) {
    part.answered = (part.answered ?? 0) + n;
    part.right = (part.right ?? 0) + ok;
  }
  s.learned += result.learned ? 1 : 0;
  if (step.probe && result.counted) {
    s.probe.total++;
    if (result.correct) s.probe.right++;
  }
  if (step.check && result.counted) {
    s.check.total++;
    if (result.correct) s.check.right++;
  }
  state.addActivity({ ms, n, ok, learned: result.learned ? 1 : 0, ...result.measured }, now);
  const block = s.bi;
  advance(s);
  const next = settle(s);
  state.setSession(s);
  return { ...next, blockEnded: s.bi !== block, session: s };
}

/** Is there still a step of this kind ahead in the sitting? */
export function ahead(reason) {
  const s = pending();
  const block = s?.blocks[s.bi];
  return !!block && [...block.steps.slice(s.si), ...s.blocks.slice(s.bi + 1).flatMap(b => b.steps)].some(DROPS[reason]);
}

/** "Can't listen / draw / talk now": remove those steps for the rest of this sitting. */
export function drop(reason) {
  const s = pending();
  if (!s) return { over: true };
  const match = DROPS[reason];
  if (reason !== 'unmet') s.dropped = [...s.dropped, reason];
  const block = s.blocks[s.bi];
  const blockIndex = s.bi;
  const before = block.steps.slice(0, s.si);
  const strip = steps => steps.filter(x => !match(x))
    .map(x => (reason === 'listen' ? withoutSound(x) : x));
  block.steps = [...before, ...strip(block.steps.slice(s.si))];
  for (let i = s.bi + 1; i < s.blocks.length; i++) s.blocks[i].steps = strip(s.blocks[i].steps);
  // Keep the position valid when the block ran out.
  while (s.bi < s.blocks.length && s.si >= s.blocks[s.bi].steps.length) {
    s.bi++;
    s.si = 0;
  }
  const next = settle(s);
  state.setSession(s);
  return { ...next, blockEnded: s.bi !== blockIndex, session: s };
}

/** Leave this activity. It is offered less often for a while. */
export function skipBlock() {
  const s = pending();
  if (!s) return { over: true };
  const block = s.blocks[s.bi];
  if (block) model.noteTaste(block.kind, true);
  s.bi++;
  s.si = 0;
  const next = settle(s);
  state.setSession(s);
  return { ...next, session: s };
}

export function abandon() {
  state.setSession(null);
}

/** Did the activity just finished go without a single mistake? */
export const flawless = s => {
  const last = s.blocks[s.bi - 1];
  return !!last && last.answered >= 4 && last.right === last.answered;
};

export const progress = s => (s.minutes ? Math.min(1, s.activeMs / (s.minutes * 60000)) : 1);

export const minutesLeft = s => Math.max(0, Math.ceil(s.minutes - s.activeMs / 60000));

export const checkScore = () => pending()?.check ?? { right: 0, total: 0 };
