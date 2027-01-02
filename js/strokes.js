// Stroke order data from KanjiVG (CC BY-SA 3.0, Ulrich Apel). Every character of the course is in
// one file that comes with the app, so writing works offline from the first day. Characters met
// only through the dictionary come from a pinned release on a public CDN and are then kept.

import * as db from './db.js';
import { isKanji } from './kana.js';

const CDN = code => `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@r20260714/kanji/${code}.svg`;
const PATIENCE = 6000;
const cache = new Map();
let course = null;

const codeOf = ch => ch.codePointAt(0).toString(16).padStart(5, '0');

/** The course's characters. A failed load is tried again next time. */
function courseStrokes() {
  course ??= fetch('./content/strokes.json', { signal: AbortSignal.timeout?.(20000) })
    .then(res => (res.ok ? res.json() : Promise.reject(new Error(`Strokes: ${res.status}`))))
    .catch(err => { console.warn(err); course = null; return {}; });
  return course;
}

function parse(svg) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  return [...doc.querySelectorAll('path')].map(p => p.getAttribute('d')).filter(Boolean);
}

async function fromElsewhere(ch) {
  const key = 'stroke:' + codeOf(ch);
  const kept = await db.get(key);
  if (kept?.length) return kept;
  try {
    const res = await fetch(CDN(codeOf(ch)), { signal: AbortSignal.timeout?.(PATIENCE) });
    if (!res.ok) return null;
    const paths = parse(await res.text());
    if (paths.length) await db.set(key, paths);
    return paths;
  } catch {
    return null;
  }
}

/** Path strings in stroke order, or null when the data cannot be had (offline, unknown sign). */
export async function strokes(ch) {
  if (cache.has(ch)) return cache.get(ch);
  const paths = (await courseStrokes())[ch] ?? await fromElsewhere(ch);
  if (!paths?.length) return null;
  cache.set(ch, paths);
  return paths;
}

/**
 * Other characters of the course with as many strokes, for telling a near miss from the real
 * thing. Kana are not held against kanji: カ and 力 are written the same.
 */
export async function rivals(ch) {
  const all = await courseStrokes();
  const own = all[ch];
  return own ? Object.entries(all).filter(([other, ds]) => other !== ch && ds.length === own.length && isKanji(other) === isKanji(ch)) : [];
}
