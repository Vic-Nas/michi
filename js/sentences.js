// The sentence bank: real sentences, each tagged with the words it needs, so the app can show
// ones a learner can actually read, and prefer ones they have never seen.
//
// A row is [Japanese with readings, English, [word keys]].

import { course, item } from './content.js';
import * as srs from './srs.js';
import * as state from './state.js';
import * as model from './model.js';
import * as doubts from './doubts.js';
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

let kept = { banks: -1, flags: -1, rows: [] };

/** Every row fetched so far, without those this learner flagged as wrong. */
export function rows() {
  const flags = doubts.count();
  if (kept.banks !== banks.size || kept.flags !== flags) {
    const all = STAGES.flatMap(s => banks.get(s) ?? []);
    kept = { banks: banks.size, flags, rows: flags ? all.filter(row => !doubts.gone(row[0])) : all };
  }
  return kept.rows;
}

export const wordsIn = row => row[2].map(key => item('w:' + key)).filter(Boolean);

/** A test of which rows are within reach: every kana met, and how many words are new. */
let reached = null;
function reach() {
  // Worked out once and kept until something is learnt: an activity asks for it for every card.
  if (reached?.at === state.changes() && reached.words === course.byType.word.length) return reached;
  const known = new Set(course.byType.word.filter(srs.introduced).map(w => w.id.slice(2)));
  const kana = course.byType.kana.filter(srs.introduced);
  // Once nearly all kana are met there is no point checking letter by letter.
  const letters = kana.length >= course.byType.kana.length * 0.9 ? null : new Set(kana.flatMap(k => [...k.jp]));
  return reached = {
    at: state.changes(), words: course.byType.word.length, known,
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

/** Sentences made only of words still remembered today: the measure of progress that is shown. */
export function withinReach(now = Date.now()) {
  const held = new Set(course.byType.word.filter(w => srs.introduced(w) && srs.mastery(w, now) >= 0.6).map(w => w.id.slice(2)));
  return readable(0).filter(row => row[2].every(k => held.has(k)));
}

/**
 * Choose sentences: ones using the wanted words first, then never seen, then longest ago. At most
 * two share a word. One that others reported is passed over more often than not (doubts.js).
 */
export function choose(count, { want = [], maxUnknown = 1, random = Math.random, from } = {}) {
  const wanted = new Set(want);
  const all = from ?? readable(maxUnknown);
  const r = reach();
  const trusted = doubts.any() ? all.filter(row => random() < doubts.ofRow(row[0])) : all;
  const pool = trusted.length >= count ? trusted : all;
  const scored = pool.map(row => {
    const seen = model.seenOn(plain(row[0]));
    const score = (row[2].some(k => wanted.has(k)) ? 6 : 0)
      + (seen ? 0 : 4)
      + (r.unknown(row).length ? 0 : 1.5)
      + (seen ? Math.min(60, model.daysSince(seen)) / 15 - 1 : 0)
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

// What may stand next to a word written in kana for it to be a word of its own: the start or end,
// punctuation, a word with a reading, or a particle or "is". Hiragana runs together otherwise.
const BEFORE = /(^|[}。、！？「」\s]|[はがをにでともへのやかねよな])$/;
const AFTER = /^($|[{。、！？「」\s]|[はがをにでともへのやかねよ]|だ|です)/;
const KATAKANA = /[\u30a1-\u30fc]/;

/**
 * The sentence with this word blanked, or null when it cannot be done without cutting another
 * word in two. Readings are never split, and short hiragana words are left alone.
 */
export function blank(marked, word) {
  const cut = at => marked.slice(0, at) + '＿＿' + marked.slice(at + word.length);
  if (word.includes('{')) {
    const at = marked.indexOf(word);
    return at < 0 ? null : cut(at);
  }
  const katakana = [...word].every(c => KATAKANA.test(c));
  if (!katakana && word.length < 3) return null;
  const inside = [...marked.matchAll(/\{[^{}]*\}/g)].map(m => [m.index, m.index + m[0].length]);
  for (let at = marked.indexOf(word); at >= 0; at = marked.indexOf(word, at + 1)) {
    if (inside.some(([from, to]) => at < to && at + word.length > from)) continue;
    const before = marked.slice(0, at);
    const after = marked.slice(at + word.length);
    const alone = katakana
      ? !KATAKANA.test(before.slice(-1) || ' ') && !KATAKANA.test(after[0] ?? ' ')
      : BEFORE.test(before) && AFTER.test(after);
    if (alone) return cut(at);
  }
  return null;
}

/** A row in which this word can be blanked out. */
export function withWord(it, random = Math.random) {
  const key = it.id.slice(2);
  const r = reach();
  const fits = rows().filter(row => row[2].includes(key) && r.unknown(row).length <= 1 && r.letters(row) && blank(row[0], it.jp));
  return fits.length ? choose(1, { from: fits, random })[0] : null;
}
