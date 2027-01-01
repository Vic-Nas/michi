// Runs a planned sitting, one step at a time, saving after every answer so that it can be left
// and resumed at the same question. No DOM here.

import * as state from './state.js';
import * as srs from './srs.js';
import { plan, planSeconds, formatFor } from './planner.js';
import { item as itemById } from './content.js';
import { dayKey, hash, rng, DAY } from './util.js';

// Longest time one step can add to study time, so an abandoned screen counts for little.
const CAP_MS = { story: 420000, freewrite: 420000, speed: 90000, note: 180000, talk: 120000, shadow: 120000 };
const DEFAULT_CAP = 60000;

const DROPS = {
  listen: s => s.f === 'dictate' || (s.f === 'choose' && s.skill === 'hear'),
  draw: s => s.f === 'draw',
  speak: s => s.f === 'shadow' || s.f === 'talk',
};

let shownAt = 0;
let interrupted = false;
if (globalThis.document) {
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupted = true; });
}

/** The sitting that can be resumed, or null. A sitting older than two days is given up. */
export function pending(now = Date.now()) {
  const s = state.session();
  if (!s || s.over || now - s.startedAt > 2 * DAY) return null;
  return s;
}

export function start(minutes, { extra = false, now = Date.now() } = {}) {
  const blocks = plan({ minutes, now, seed: now });
  if (!blocks.length) return null;
  const s = {
    startedAt: now, day: dayKey(now), minutes, extra, blocks, bi: 0, si: 0,
    activeMs: 0, answered: 0, right: 0, learned: 0, check: { right: 0, total: 0 }, dropped: [],
  };
  state.setSession(s);
  return s;
}

/** A sitting made from given blocks, used to practise one unit again or to take a checkpoint. */
export function startWith(blocks, now = Date.now()) {
  const usable = blocks.filter(b => b.steps.length);
  if (!usable.length) return null;
  const s = {
    startedAt: now, day: dayKey(now), minutes: Math.ceil(planSeconds(usable) / 60), extra: true, blocks: usable, bi: 0, si: 0,
    activeMs: 0, answered: 0, right: 0, learned: 0, check: { right: 0, total: 0 }, dropped: [],
  };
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
}

/** Time on the current step, or 0 when the app was left in between (so it is not held against you). */
export const elapsed = () => (interrupted ? 0 : Date.now() - shownAt);

export function grade(itemId, skill, value, format) {
  const s = pending();
  srs.record(itemId, skill, value, format);
  if (!s) return;
  // A forgotten card comes back a few questions later, once.
  const block = s.blocks[s.bi];
  const step = block?.steps[s.si];
  if (value === 1 && step && !step.retry && !step.check) {
    const it = itemById(itemId);
    const random = rng(hash(itemId + s.si));
    const again = { f: formatFor(it, skill, state.prefs(), random), item: itemId, skill, retry: true, seed: hash(itemId + 'again' + s.si) };
    if (it.type === 'grammar') again.n = step.n;
    const at = Math.min(block.steps.length, s.si + 5);
    // Lesson and verdict steps close a block and must stay last.
    const last = block.steps.at(-1);
    block.steps.splice(['done', 'verdict'].includes(last.f) ? Math.min(at, block.steps.length - 1) : at, 0, again);
  }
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
 * Returns { blockEnded, over }.
 */
export function done(result = {}, now = Date.now()) {
  const s = pending();
  if (!s) return { over: true };
  const step = s.blocks[s.bi].steps[s.si];
  const ms = Math.max(0, Math.min(now - shownAt, CAP_MS[step.f] ?? DEFAULT_CAP));
  const n = result.counted ? result.n ?? 1 : 0;
  // Self-rated steps (speaking, free writing) are not held against accuracy.
  const ok = !result.counted ? 0 : result.ok ?? (result.ungraded || result.correct ? n : 0);
  s.activeMs += ms;
  s.answered += n;
  s.right += ok;
  s.learned += result.learned ? 1 : 0;
  if (step.check && result.counted) {
    s.check.total++;
    if (result.correct) s.check.right++;
  }
  state.addActivity({ ms, n, ok, learned: result.learned ? 1 : 0 }, now);
  const block = s.bi;
  advance(s);
  const over = s.bi >= s.blocks.length;
  if (over) s.over = true;
  state.setSession(s);
  return { blockEnded: !over && s.bi !== block, over, session: s };
}

/** "Can't listen / draw / talk now": remove those steps for the rest of this sitting. */
export function drop(reason) {
  const s = pending();
  if (!s) return { over: true };
  const match = DROPS[reason];
  s.dropped = [...s.dropped, reason];
  const block = s.blocks[s.bi];
  const blockIndex = s.bi;
  const before = block.steps.slice(0, s.si);
  const strip = steps => steps.filter(x => !match(x)).map(x => (reason === 'listen' && x.f === 'story' ? { ...x, listen: false } : x));
  block.steps = [...before, ...strip(block.steps.slice(s.si))];
  for (let i = s.bi + 1; i < s.blocks.length; i++) s.blocks[i].steps = strip(s.blocks[i].steps);
  // Keep the position valid when the block ran out.
  while (s.bi < s.blocks.length && s.si >= s.blocks[s.bi].steps.length) {
    s.bi++;
    s.si = 0;
  }
  s.blocks = s.blocks.filter((b, i) => i <= s.bi || b.steps.length);
  const over = s.bi >= s.blocks.length;
  if (over) s.over = true;
  state.setSession(s);
  return { over, blockEnded: !over && s.bi !== blockIndex, session: s };
}

export function skipBlock() {
  const s = pending();
  if (!s) return { over: true };
  s.bi++;
  s.si = 0;
  const over = s.bi >= s.blocks.length;
  if (over) s.over = true;
  state.setSession(s);
  return { over, session: s };
}

export function abandon() {
  state.setSession(null);
}

export const progress = s => {
  const total = s.blocks.reduce((n, b) => n + b.steps.length, 0);
  const done = s.blocks.slice(0, s.bi).reduce((n, b) => n + b.steps.length, 0) + s.si;
  return total ? done / total : 1;
};

export const minutesLeft = s => Math.max(1, Math.ceil(planSeconds(s.blocks.slice(s.bi).map((b, i) => (i ? b : { steps: b.steps.slice(s.si) }))) / 60));

export const checkScore = () => pending()?.check ?? { right: 0, total: 0 };
