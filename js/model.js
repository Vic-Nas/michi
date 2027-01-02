// What the app notices about a learner beyond memory itself: how well things are going in each
// way of knowing, what gets mixed up, which activities are welcome, and which sentences have
// been seen. The director and the exercises steer by it.

import * as state from './state.js';
import { hash, clamp, DAY } from './util.js';

const SEEN_LIMIT = 3000;

const read = () => ({ acc: {}, confused: {}, taste: {}, seen: {}, ...state.getDoc('model') });
const write = patch => state.putDoc('model', { ...read(), ...patch, u: Date.now() });

const MODE = { see: 'read', mean: 'read', read: 'read', hear: 'hear', say: 'produce', build: 'produce', make: 'produce', write: 'write', pick: 'grammar' };

/** Keep a running success rate, quick to settle at first and steady afterwards. */
export function noteAnswer(skill, correct) {
  const acc = { ...read().acc };
  for (const mode of [MODE[skill] ?? skill, 'all']) {
    const a = acc[mode] ?? { p: 0.85, n: 0 };
    const weight = Math.max(0.07, 1 / (a.n + 4));
    acc[mode] = { p: a.p + ((correct ? 1 : 0) - a.p) * weight, n: a.n + 1 };
  }
  write({ acc });
}

export const accuracy = (mode = 'all') => read().acc[mode] ?? { p: 0.85, n: 0 };

const RECENT = 20;

/** The last answers outside lessons, where nothing had been shown a moment before. */
export function notePace(correct, ms) {
  if (ms > 0) write({ recent: [...(read().recent ?? []), [correct ? 1 : 0, Math.round(ms)]].slice(-RECENT) });
}

export const forgetPace = () => write({ recent: [] });

/** Looks ahead that found nothing known, one after another. Each makes the next one wait longer. */
export const missedLeaps = () => read().leaps ?? 0;
export const noteLeap = passed => write({ leaps: passed ? 0 : missedLeaps() + 1 });

/** Nearly everything right, and at once: what is being asked is well behind this learner. */
export function ahead() {
  const recent = read().recent ?? [];
  if (recent.length < 10 || recent.filter(([ok]) => !ok).length > recent.length / 20) return false;
  const times = recent.map(r => r[1]).sort((a, b) => a - b);
  return times[Math.floor(times.length / 2)] < 5000;
}

/** 0: ease off. 1: as usual. 2: ask more of the learner. Aims at about 85% right. */
export function level(skill) {
  const a = accuracy(MODE[skill] ?? skill);
  if (a.n < 12) return 1;
  if (a.p > 0.91) return 2;
  return a.p < 0.72 ? 0 : 1;
}

export const struggling = () => accuracy().n >= 12 && accuracy().p < 0.7;

const pair = (a, b) => [a, b].sort().join(' ');

export function noteConfusion(a, b) {
  if (!a || !b || a === b) return;
  const confused = { ...read().confused };
  confused[pair(a, b)] = (confused[pair(a, b)] ?? 0) + 1;
  write({ confused });
}

/** Pairs mistaken for each other at least twice, worst first. */
export const confusions = () => Object.entries(read().confused)
  .filter(([, n]) => n >= 2)
  .sort((a, b) => b[1] - a[1])
  .map(([key]) => key.split(' '));

export function resolveConfusion(a, b) {
  const confused = { ...read().confused };
  confused[pair(a, b)] = 0;
  write({ confused });
}

/** The last few activities, over several sittings: a short sitting has room for only one or two. */
export const lately = () => read().lately ?? [];

/** Skips weigh on an activity and fade each time it is done. */
export function noteTaste(type, skipped) {
  const taste = { ...read().taste };
  const t = taste[type] ?? { skips: 0, runs: 0 };
  taste[type] = skipped
    ? { skips: t.skips + 1, runs: t.runs }
    : { skips: t.skips * 0.7, runs: t.runs + 1 };
  write(skipped ? { taste } : { taste, lately: [...lately(), type].slice(-6) });
}

export const liking = type => clamp(1 / (1 + 0.5 * (read().taste[type]?.skips ?? 0)), 0.35, 1);

const today = () => Math.floor(Date.now() / DAY);
const short = text => hash(text).toString(36);

/** Day number a sentence was last shown, or 0. */
export const daysSince = day => Math.max(0, today() - day);
export const seenOn = text => read().seen[short(text)] ?? 0;

export function noteSeen(text) {
  const seen = { ...read().seen, [short(text)]: today() };
  const keys = Object.keys(seen);
  if (keys.length > SEEN_LIMIT) {
    keys.sort((a, b) => seen[a] - seen[b]).slice(0, keys.length - SEEN_LIMIT).forEach(k => delete seen[k]);
  }
  write({ seen });
}

const DOUBTS = 600;

/** What this learner flagged as wrong, and how strongly. See doubts.js. */
export const doubts = () => read().doubts ?? {};
export function noteDoubt(keys, weight) {
  const all = { ...doubts() };
  for (const key of keys) {
    const n = (all[key] ?? 0) + weight;
    delete all[key]; // put last, as the newest
    all[key] = n;
  }
  write({ doubts: Object.fromEntries(Object.entries(all).slice(-DOUBTS)) });
}

/** A sentence judged "not yet" is kept until it comes out. */
export function noteSaid(accept, en, said) {
  const jp = accept[0];
  const rest = (read().unsaid ?? []).filter(x => x.jp !== jp);
  write({ unsaid: said ? rest : [...rest, { jp, en, accept: accept.slice(0, 8) }].slice(-20) });
}
export const unsaid = () => read().unsaid ?? [];
