// The learner's data, held in memory and written to the device after every change.
//
// It is split into small documents so that sync writes little, and each kind of document has a
// merge rule, so two phones used on the same account never erase each other's work.
//
//   profile       preferences and account facts        newer wins
//   lessons       lessons done, checkpoints passed     union
//   marks         memory hooks, sentences seen         union
//   session       the sitting in progress              newer wins
//   texts         your own pasted texts                union, minus those removed
//   model         what the app noticed about you       merged entry by entry
//   deck.<unit>   review cards of one unit             newer card wins
//   days.<month>  study time and counts per device     per device maximum

import * as db from './db.js';
import { dayKey, hash } from './util.js';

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
  recognise: false,
  recogniseAsked: false,
  recogniseAlone: false,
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
// One key per document still to be sent, written to the device, so that work done offline or
// before signing in is not forgotten when the app closes.
const DIRTY = 'dirty:';
const docs = new Map();
const unsent = new Map(); // id -> revision
const listeners = new Set();
let device = '';
let revision = 0;
// Two windows of the app share one storage. Each tells the others what it wrote.
let windows = null;

export async function load() {
  version++;
  device = await db.get('device');
  if (!device) {
    device = Math.random().toString(36).slice(2, 10);
    await db.set('device', device);
  }
  for (const key of await db.keys()) {
    const k = String(key);
    if (k.startsWith(PREFIX)) docs.set(k.slice(PREFIX.length), await db.get(key));
    else if (k.startsWith(DIRTY)) unsent.set(k.slice(DIRTY.length), await db.get(key));
  }
  if (!windows && globalThis.BroadcastChannel && globalThis.document) {
    windows = new BroadcastChannel('michi');
    windows.onmessage = ({ data }) => {
      version++;
      if (data.wiped) { docs.clear(); unsent.clear(); return; }
      docs.set(data.id, merge(data.id, docs.get(data.id), data.value));
    };
  }
}

export const onChange = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const docIds = () => [...docs.keys()];
export const getDoc = id => docs.get(id);
export const putDoc = (id, value) => save(id, value);

/** Mark a document as still to be sent. */
export function touch(id) {
  const rev = Math.max(Date.now(), revision + 1);
  revision = rev;
  unsent.set(id, rev);
  db.set(DIRTY + id, rev);
}
export const unsentDocs = () => [...unsent];
/** Forget that a document needs sending, unless it changed again while it was being sent. */
export function sent(id, rev) {
  if (unsent.get(id) !== rev) return;
  unsent.delete(id);
  db.del(DIRTY + id);
}

// The newer copy wins a merge, so a change is always stamped later than what it replaces, even
// when the phone's clock was once ahead and has been put right.
const after = (old, value) => (old?.u && value?.u && value.u <= old.u ? { ...value, u: old.u + 1 } : value);

// Goes up with every change, so that what is worked out from the data can be kept until the next.
let version = 0;
export const changes = () => version;

function save(id, value, { quiet = false } = {}) {
  version++;
  if (!quiet) value = after(docs.get(id), value);
  docs.set(id, value);
  db.set(PREFIX + id, value);
  windows?.postMessage({ id, value });
  if (quiet) return;
  touch(id);
  listeners.forEach(fn => fn(id));
}

export const profile = () => docs.get('profile') ?? null;
export const prefs = () => ({ ...DEFAULT_PREFS, ...(profile()?.prefs ?? {}) });

/** The days of the week, Sunday 0, with time set aside for study. */
export const studyDays = () => prefs().minutes.flatMap((m, i) => (m > 0 ? [i] : []));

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
  const deck = docs.get('deck.' + unit);
  if (deck) {
    const now = Date.now();
    for (const [id, { sk, ...card }] of Object.entries(deck.cards)) if (sk) deck.cards[id] = after(deck.cards[id], { ...card, u: now });
    save('deck.' + unit, deck);
  }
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
  deck.cards[cardId] = after(deck.cards[cardId], value);
  save(id, deck);
}

export function putCards(unit, cards) {
  const id = 'deck.' + unit;
  const old = docs.get(id)?.cards;
  save(id, { cards: { ...old, ...Object.fromEntries(Object.entries(cards).map(([k, v]) => [k, after(old?.[k], v)])) } });
}

export function* allCards() {
  for (const [id, doc] of docs) {
    if (!id.startsWith('deck.')) continue;
    for (const [cardId, value] of Object.entries(doc.cards)) if (!value.def) yield [cardId, value, id.slice(5)];
  }
}

// Words learned from outside the course. Their definitions are kept in decks of their own, beside
// their cards, so that they travel and merge as the rest of the progress does.
const PER_DECK = 150;

/** [[headword, reading, meaning], unit] for each. */
export function ownWords() {
  const out = [];
  for (const [id, doc] of docs) {
    if (!id.startsWith('deck.mine-')) continue;
    for (const value of Object.values(doc.cards)) if (value.def) out.push([value.def, id.slice(5)]);
  }
  return out;
}

export function addOwnWords(list) {
  const have = new Set(ownWords().map(([def]) => def[0]));
  let n = 1;
  for (const def of list) {
    if (have.has(def[0])) continue;
    have.add(def[0]);
    while (Object.values(docs.get(`deck.mine-${n}`)?.cards ?? {}).filter(v => v.def).length >= PER_DECK) n++;
    putCards(`mine-${n}`, { [`def:${def[0]}`]: { def, u: Date.now() } });
  }
}

// Study time and answers, and for fluency: beats said (said) in saidMs, the wait before starting,
// pauses, attempts and those judged close; beats read in readMs. All only ever grow.
const COUNTS = ['ms', 'n', 'ok', 'learned', 'said', 'saidMs', 'startMs', 'pauses', 'tries', 'close', 'read', 'readMs'];

export function addActivity(more, now = Date.now()) {
  const day = dayKey(now);
  const id = 'days.' + day.slice(0, 7);
  const doc = docs.get(id) ?? { d: {} };
  const mine = { ...doc.d[day]?.[device] };
  for (const k of COUNTS) if (more[k]) mine[k] = Math.round((mine[k] ?? 0) + more[k]);
  doc.d[day] = { ...doc.d[day], [device]: mine };
  save(id, doc);
}

/** Totals for one calendar day, summed over devices. */
export function day(key = dayKey()) {
  const total = Object.fromEntries(COUNTS.map(k => [k, 0]));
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

/** Your own pasted texts, newest first. A removal is remembered, or another copy would bring it back. */
export const texts = () => docs.get('texts')?.list ?? [];
const TEXTS = 20;
export function keepText(text) {
  const doc = docs.get('texts');
  const { [hash(text)]: _, ...removed } = doc?.removed ?? {};
  save('texts', { list: [{ t: text, at: Date.now() }, ...texts().filter(x => x.t !== text)].slice(0, TEXTS), removed, u: Date.now() });
}
export function removeText(text) {
  const removed = Object.entries({ ...docs.get('texts')?.removed, [hash(text)]: Date.now() }).sort((a, b) => b[1] - a[1]).slice(0, 200);
  save('texts', { list: texts().filter(x => x.t !== text), removed: Object.fromEntries(removed), u: Date.now() });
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
    const all = union(
      Object.fromEntries((older.list ?? []).map(x => [x.t, x])),
      Object.fromEntries((latest.list ?? []).map(x => [x.t, x])), (x, y) => (y.at > x.at ? y : x));
    const removed = union(older.removed, latest.removed, Math.max);
    const list = Object.values(all).filter(x => !(removed[hash(x.t)] >= x.at));
    return { list: list.sort((a, b) => b.at - a.at).slice(0, TEXTS), removed, u: latest.u };
  }
  if (id === 'model') {
    return {
      acc: union(older.acc, latest.acc, (x, y) => (y.n >= x.n ? y : x)),
      confused: { ...older.confused, ...latest.confused },
      taste: { ...older.taste, ...latest.taste },
      seen: union(older.seen, latest.seen, Math.max),
      unsaid: latest.unsaid ?? older.unsaid,
      doubts: union(older.doubts, latest.doubts, Math.max),
      leaps: latest.leaps ?? older.leaps ?? 0,
      lately: latest.lately ?? older.lately ?? [],
      recent: latest.recent ?? older.recent ?? [],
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
  if (!same(result, docs.get(id))) save(id, result, { quiet: true });
  return !same(result, theirs);
}

// Key order must not make two equal documents look different.
const stable = v => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map(k => [k, stable(v[k])])) : v);
export const same = (a, b) => JSON.stringify(stable(a)) === JSON.stringify(stable(b));

/** Everything kept on this device, in one object. */
export const exportAll = () => ({ app: 'michi', version: 1, at: Date.now(), docs: Object.fromEntries(docs) });

/** Replace a document outright, without merging, as when an account's own settings take over. */
export const adopt = (id, value) => save(id, value, { quiet: true });

/** Remove the learner's data from this device, and the memory of what was synced. */
export async function wipe() {
  version++;
  docs.clear();
  unsent.clear();
  windows?.postMessage({ wiped: true });
  for (const key of await db.keys()) {
    const k = String(key);
    if ([PREFIX, DIRTY, 'pulled:'].some(p => k.startsWith(p)) || k === 'holder') await db.del(key);
  }
}

/** Put this account's data aside before another account uses the phone, and bring it back later. */
export async function setAside(uid) {
  await db.set('aside:' + uid, { ...exportAll(), unsent: [...unsent.keys()] });
  await wipe();
}
export async function bringBack(uid) {
  const kept = await db.get('aside:' + uid);
  if (!kept) return;
  for (const [id, value] of Object.entries(kept.docs)) save(id, merge(id, docs.get(id), value), { quiet: true });
  kept.unsent.forEach(touch);
  await db.del('aside:' + uid);
}
