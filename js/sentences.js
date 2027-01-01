// The sentence bank: real sentences, each tagged with the words it needs, so the app can show
// ones a learner can actually read, and prefer ones they have never seen.
//
// A row is [Japanese with readings, English, [word keys]].

import { course, item } from './content.js';
import * as srs from './srs.js';
import * as model from './model.js';
import { plain, reading } from './kana.js';

const banks = new Map(); // stage -> rows
const STAGES = [2, 3, 4, 5, 6];
const KANA = /[\u3041-\u3096\u30a1-\u30fa]/;

/** Fetch the banks up to a stage. Missing ones (offline) are simply left out. */
export async function load(upTo = 3, base = './content/') {
  await Promise.all(STAGES.filter(s => s <= upTo && !banks.has(s)).map(async stage => {
    try {
      const res = await fetch(`${base}sentences/${stage}.json`);
      if (res.ok) banks.set(stage, await res.json());
    } catch (err) {
      console.warn('Sentence bank', stage, err);
    }
  }));
}

export const rows = () => STAGES.flatMap(s => banks.get(s) ?? []);

export const wordsIn = row => row[2].map(key => item('w:' + key)).filter(Boolean);

/** A test of which rows are within reach: every kana met, and how many words are new. */
function reach() {
  const known = new Set(course.byType.word.filter(srs.introduced).map(w => w.id.slice(2)));
  const kana = course.byType.kana.filter(srs.introduced);
  // Once nearly all kana are met there is no point checking letter by letter.
  const letters = kana.length >= course.byType.kana.length * 0.9 ? null : new Set(kana.flatMap(k => [...k.jp]));
  return {
    known,
    letters: row => !letters || [...reading(row[0])].every(c => !KANA.test(c) || letters.has(c)),
    unknown: row => row[2].filter(k => !known.has(k)),
  };
}

/** Rows whose kana are all known and whose new words number at most maxUnknown. */
export function readable(maxUnknown = 0) {
  const r = reach();
  if (!r.known.size) return [];
  return rows().filter(row => r.unknown(row).length <= maxUnknown && row[2].some(k => r.known.has(k)) && r.letters(row));
}

/**
 * Choose sentences: ones using the wanted words first, then never seen, then longest ago.
 * With spread, no two lean on the same word.
 */
export function choose(count, { want = [], maxUnknown = 1, random = Math.random, from } = {}) {
  const wanted = new Set(want);
  const pool = from ?? readable(maxUnknown);
  const r = reach();
  const scored = pool.map(row => {
    const seen = model.seenOn(plain(row[0]));
    const score = (row[2].some(k => wanted.has(k)) ? 6 : 0)
      + (seen ? 0 : 4)
      + (r.unknown(row).length ? 0 : 1.5)
      - (seen ? seen / 1e5 : 0)
      + random() * 2;
    return [score, row];
  }).sort((a, b) => b[0] - a[0]);
  const out = [];
  const used = new Map();
  for (const [, row] of scored) {
    if (out.length >= count) break;
    if (row[2].some(k => (used.get(k) ?? 0) >= 2)) continue;
    row[2].forEach(k => used.set(k, (used.get(k) ?? 0) + 1));
    out.push(row);
  }
  return out;
}

/** Sentences that use some of these new words, and otherwise only known ones. */
export function using(keys, count, random = Math.random) {
  const fresh = new Set(keys);
  if (!fresh.size) return [];
  const r = reach();
  const fits = rows().filter(row => row[2].some(k => fresh.has(k)) && row[2].every(k => fresh.has(k) || r.known.has(k)) && r.letters(row));
  return choose(count, { from: fits, random });
}

/** A row with this word written as in its entry, so it can be blanked out. */
export function withWord(it, random = Math.random) {
  const key = it.id.slice(2);
  const word = plain(it.jp);
  const fits = readable(1).filter(row => row[2].includes(key) && plain(row[0]).includes(word) && row[0].includes(it.jp));
  return fits.length ? choose(1, { from: fits, random })[0] : null;
}
