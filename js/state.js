// The learner's data, held in memory and written to the device after every change.
//
// It is split into small documents so that sync writes little, and each kind of document has a
// merge rule, so two phones used on the same account never erase each other's work.
//
//   profile       preferences and account facts        newer wins
//   lessons       lessons done, checkpoints passed     union
//   marks         memory hooks, sentences seen         union
//   session       the sitting in progress              newer wins
//   texts         your own pasted texts                union
//   model         what the app noticed about you       merged entry by entry
//   deck.<unit>   review cards of one unit             newer card wins
//   days.<month>  study time and counts per device     per device maximum

import * as db from './db.js';
import { dayKey } from './util.js';

export const DEFAULT_PREFS = {
  minutes: [30, 30, 30, 30, 30, 30, 30], // Sunday first
  goals: [],
  native: '',
  sounds: true,
  vibrate: true,
  pace: 'steady',
  quiet: false,
  silent: false,
  noDraw: false,
  furigana: 'auto',
  romaji: 'auto',
  rate: 0.9,
  voice: '',
  strict: 'normal',
  theme: 'auto',
  textScale: 1,
  reminder: { on: false, hour: 19, days: [0, 1, 2, 3, 4, 5, 6] },
};

const PREFIX = 'doc:';
const docs = new Map();
const listeners = new Set();
let device = '';

export async function load() {
  device = await db.get('device');
  if (!device) {
    device = Math.random().toString(36).slice(2, 10);
    await db.set('device', device);
  }
  for (const key of await db.keys()) {
    if (String(key).startsWith(PREFIX)) docs.set(String(key).slice(PREFIX.length), await db.get(key));
  }
}

export const onChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const docIds = () => [...docs.keys()];
export const getDoc = id => docs.get(id);
export const putDoc = (id, value) => save(id, value);

function save(id, value, { quiet = false } = {}) {
  docs.set(id, value);
  db.set(PREFIX + id, value);
  if (!quiet) listeners.forEach(fn => fn(id));
}

export const profile = () => docs.get('profile') ?? null;
export const prefs = () => ({ ...DEFAULT_PREFS, ...(profile()?.prefs ?? {}) });

export function setProfile(patch) {
  save('profile', { createdAt: Date.now(), ...profile(), ...patch, u: Date.now() });
}
export const setPrefs = patch => setProfile({ prefs: { ...prefs(), ...patch } });

const lessonsDoc = () => docs.get('lessons') ?? { done: {}, checks: {} };
// A unit that was skipped too soon is reopened: what was done before that moment no longer counts.
const reopenedAt = (d, unit) => d.reopened?.[unit] ?? 0;
const unitOfLesson = id => id.slice(0, id.lastIndexOf('.'));
// Work done now must count even if the unit was reopened in the same instant.
const countsFrom = (d, unit) => Math.max(Date.now(), reopenedAt(d, unit) + 1);
export const lessonDone = id => {
  const d = lessonsDoc();
  return (d.done[id] ?? 0) > reopenedAt(d, unitOfLesson(id));
};
export const checkpoint = unit => {
  const d = lessonsDoc();
  const c = d.checks[unit];
  return c && c.at > reopenedAt(d, unit) ? c : null;
};

export function reopen(unit) {
  const d = lessonsDoc();
  save('lessons', { ...d, reopened: { ...d.reopened, [unit]: Date.now() }, u: Date.now() });
}

export function markLesson(id) {
  const d = lessonsDoc();
  if (lessonDone(id)) return;
  save('lessons', { ...d, done: { ...d.done, [id]: countsFrom(d, unitOfLesson(id)) }, u: Date.now() });
}

export function markCheckpoint(unit, score, placed = false) {
  const d = lessonsDoc();
  save('lessons', { ...d, checks: { ...d.checks, [unit]: { at: countsFrom(d, unit), score, placed } }, u: Date.now() });
}

/** Units skipped by the placement check, saved in one go. */
export function markPassed(units, lessons) {
  const d = lessonsDoc();
  const at = Date.now();
  save('lessons', {
    ...d,
    done: { ...d.done, ...Object.fromEntries(lessons.filter(id => !lessonDone(id)).map(id => [id, countsFrom(d, unitOfLesson(id))])) },
    checks: { ...d.checks, ...Object.fromEntries(units.filter(id => !checkpoint(id)).map(id => [id, { at: countsFrom(d, id), score: 0, placed: true }])) },
    u: at,
  });
}

const marks = () => docs.get('marks') ?? { hooks: {}, seen: {} };
export const hook = item => marks().hooks[item] ?? '';
export const setHook = (item, text) => save('marks', { ...marks(), hooks: { ...marks().hooks, [item]: text.slice(0, 200) }, u: Date.now() });
export const lastSeen = key => marks().seen[key] ?? 0;
export function see(key, at = Date.now()) {
  save('marks', { ...marks(), seen: { ...marks().seen, [key]: at }, u: Date.now() });
}

// Cards. The deck of each unit is one document.
export const card = (unit, cardId) => docs.get('deck.' + unit)?.cards[cardId] ?? null;

export function putCard(unit, cardId, value) {
  const id = 'deck.' + unit;
  const deck = docs.get(id) ?? { cards: {} };
  deck.cards[cardId] = value;
  save(id, deck);
}

export function putCards(unit, cards) {
  const id = 'deck.' + unit;
  save(id, { cards: { ...docs.get(id)?.cards, ...cards } });
}

export function* allCards() {
  for (const [id, doc] of docs) {
    if (!id.startsWith('deck.')) continue;
    for (const [cardId, value] of Object.entries(doc.cards)) yield [cardId, value, id.slice(5)];
  }
}

export function addActivity({ ms = 0, n = 0, ok = 0, learned = 0 }, now = Date.now()) {
  const day = dayKey(now);
  const id = 'days.' + day.slice(0, 7);
  const doc = docs.get(id) ?? { d: {} };
  const mine = doc.d[day]?.[device] ?? { ms: 0, n: 0, ok: 0, learned: 0 };
  doc.d[day] = { ...doc.d[day], [device]: { ms: mine.ms + ms, n: mine.n + n, ok: mine.ok + ok, learned: mine.learned + learned } };
  save(id, doc);
}

/** Totals for one calendar day, summed over devices. */
export function day(key = dayKey()) {
  const total = { ms: 0, n: 0, ok: 0, learned: 0 };
  for (const part of Object.values(docs.get('days.' + key.slice(0, 7))?.d[key] ?? {})) {
    for (const k of Object.keys(total)) total[k] += part[k] ?? 0;
  }
  return total;
}

/** Every day with activity, oldest first. */
export function days() {
  const out = [];
  for (const [id, doc] of docs) {
    if (id.startsWith('days.')) for (const key of Object.keys(doc.d)) out.push([key, day(key)]);
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

export const session = () => docs.get('session') ?? null;
export const setSession = value => save('session', value ? { ...value, u: Date.now() } : { over: true, u: Date.now() });

const newer = (a, b) => ((b?.u ?? 0) > (a?.u ?? 0) ? b : a);

function union(a = {}, b = {}, choose) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? choose(out[k], v) : v;
  return out;
}

export function merge(id, mine, theirs) {
  if (!mine) return theirs;
  if (!theirs) return mine;
  if (id === 'lessons') {
    return {
      done: union(mine.done, theirs.done, Math.max),
      checks: union(mine.checks, theirs.checks, (x, y) => (y.at > x.at ? y : x)),
      reopened: union(mine.reopened, theirs.reopened, Math.max),
      u: Math.max(mine.u ?? 0, theirs.u ?? 0),
    };
  }
  if (id === 'marks') {
    const latest = newer(mine, theirs);
    const older = latest === mine ? theirs : mine;
    return {
      hooks: { ...older.hooks, ...latest.hooks },
      seen: union(mine.seen, theirs.seen, Math.max),
      u: latest.u,
    };
  }
  if (id.startsWith('deck.')) return { cards: union(mine.cards, theirs.cards, newer) };
  if (id.startsWith('days.')) {
    const maxParts = (x, y) => union(x, y, (p, q) => union(p, q, Math.max));
    return { d: union(mine.d, theirs.d, maxParts) };
  }
  const latest = newer(mine, theirs);
  const older = latest === mine ? theirs : mine;
  if (id === 'texts') {
    const byTime = new Map([...(older.list ?? []), ...(latest.list ?? [])].map(x => [x.t, x]));
    return { list: [...byTime.values()].sort((a, b) => b.t - a.t).slice(0, 20), u: latest.u };
  }
  if (id === 'model') {
    return {
      acc: union(older.acc, latest.acc, (x, y) => (y.n >= x.n ? y : x)),
      confused: { ...older.confused, ...latest.confused },
      taste: { ...older.taste, ...latest.taste },
      seen: union(older.seen, latest.seen, Math.max),
      u: latest.u,
    };
  }
  if (id === 'profile' && mine.createdAt && theirs.createdAt) {
    return { ...latest, createdAt: Math.min(mine.createdAt, theirs.createdAt) };
  }
  return latest;
}

/** Merge a copy from elsewhere. Returns true when the result differs from what came in. */
export function mergeIn(id, theirs) {
  const result = merge(id, docs.get(id), theirs);
  if (JSON.stringify(result) !== JSON.stringify(docs.get(id))) save(id, result, { quiet: true });
  return JSON.stringify(result) !== JSON.stringify(theirs);
}

export const exportAll = () => ({ app: 'michi', version: 1, at: Date.now(), docs: Object.fromEntries(docs) });

export function importAll(backup) {
  if (backup?.app !== 'michi' || typeof backup.docs !== 'object') throw new Error('Not a Michi backup file');
  for (const [id, value] of Object.entries(backup.docs)) {
    save(id, merge(id, docs.get(id), value));
  }
}

export async function wipe() {
  for (const id of [...docs.keys()]) {
    docs.delete(id);
    await db.del(PREFIX + id);
  }
}
