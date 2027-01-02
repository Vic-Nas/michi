// The dictionary, made from JMdict by tools/build_dictionary.py: every word for what is pasted
// in, and the common ones in order of use, for reading and for when the course runs out. Words
// learned from it become ordinary items, reviewed like any other.

import { course } from './content.js';
import * as state from './state.js';
import { toRomaji, isKanji } from './kana.js';
import { hash } from './util.js';

const BUCKETS = 256;
// After every unit of the course.
export const ORDER = 1e6;

let common = [];
let loading = null;
const buckets = new Map();

const json = async url => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return res.json();
};

/** The common words, most used first. Empty until loadCommon has finished. */
export const commonWords = () => common;

export function loadCommon(base = './content/') {
  loading ??= json(base + 'dict/common.json').then(list => { common = list; }).catch(() => { loading = null; });
  return loading;
}

/** Furigana markup with the reading over the kanji only: {食|た}べる. */
export function marked(head, reading) {
  if (![...head].some(isKanji)) return head;
  let start = 0;
  while (start < head.length - 1 && !isKanji(head[start]) && head[start] === reading[start]) start++;
  let end = 0;
  const last = n => head[head.length - 1 - n];
  while (end < head.length - start - 1 && !isKanji(last(end)) && last(end) === reading[reading.length - 1 - end]) end++;
  return `${head.slice(0, start)}{${head.slice(start, head.length - end)}|${reading.slice(start, reading.length - end)}}${head.slice(head.length - end)}`;
}

/** An item like the course's own, from [headword, reading, meaning]. */
export const asWord = ([head, reading, meaning], unit = 'mine') => ({
  id: 'w:' + head, type: 'word', unit, order: ORDER, jp: marked(head, reading), kana: reading,
  romaji: toRomaji(reading), en: meaning, tag: '', extra: true,
});

/** Put the words learned from outside the course among the items. Safe to call again. */
export function register() {
  for (const [def, unit] of state.ownWords()) {
    if (course.items.has('w:' + def[0])) continue;
    const item = asWord(def, unit);
    course.items.set(item.id, item);
    course.byType.word.push(item);
  }
}

/** Take words up for learning. Returns their items, the course's own where it has the word. */
export function learn(defs) {
  state.addOwnWords(defs.filter(d => !course.items.has('w:' + d[0])).map(d => d.slice(0, 3)));
  register();
  return defs.map(d => course.items.get('w:' + d[0]));
}

/** The next words by use that have not been learned. */
export function next(count, met) {
  const out = [];
  for (const def of common) {
    const it = course.items.get('w:' + def[0]);
    if (it && (!it.extra || met(it))) continue;
    out.push(def);
    if (out.length === count) break;
  }
  return out;
}

/** Entries written or read exactly so: a list of [headword, reading, meaning]. */
export async function lookup(key, base = './content/') {
  const n = hash(key) % BUCKETS;
  if (!buckets.has(n)) buckets.set(n, json(`${base}dict/${n}.json`).catch(() => { buckets.delete(n); return {}; }));
  const found = (await buckets.get(n))[key];
  return found ? found.split('\n').map(line => {
    const parts = line.split('\t');
    return parts.length === 3 ? parts : [key, ...parts];
  }) : [];
}

/** The longest word that a stretch of text begins with: { text, entries }, or null. */
export async function longest(text, base) {
  for (let j = Math.min(text.length, 14); j > 0; j--) {
    const entries = await lookup(text.slice(0, j), base);
    if (entries.length) return { text: text.slice(0, j), entries };
  }
  return null;
}
