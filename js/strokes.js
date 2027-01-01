// Stroke order data from KanjiVG (CC BY-SA 3.0, Ulrich Apel), one small file per character.
// It comes from a pinned release on a public CDN, or from a copy bundled with the app.
// Either way it is kept on the device, so writing practice works offline afterwards.

import * as db from './db.js';
import { bundledStrokes } from './config.js';

const CDN = code => `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@r20260714/kanji/${code}.svg`;
const SOURCES = bundledStrokes ? [code => `./data/strokes/${code}.svg`, CDN] : [CDN];
const cache = new Map();

export const codeOf = ch => ch.codePointAt(0).toString(16).padStart(5, '0');

function parse(svg) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  return [...doc.querySelectorAll('path')].map(p => p.getAttribute('d')).filter(Boolean);
}

/** Path strings in stroke order, or null when the data cannot be had (offline, unknown sign). */
export async function strokes(ch) {
  if (cache.has(ch)) return cache.get(ch);
  const code = codeOf(ch);
  let paths = await db.get('stroke:' + code);
  if (!paths) {
    for (const source of SOURCES) {
      try {
        const res = await fetch(source(code));
        if (!res.ok) continue;
        paths = parse(await res.text());
        if (paths.length) { await db.set('stroke:' + code, paths); break; }
      } catch { /* try the next source */ }
    }
  }
  const result = paths?.length ? paths : null;
  if (result) cache.set(ch, result);
  return result;
}
