// Sentences learners found wrong come up less. A sentence from the bank that this learner flagged
// is gone for them. A composed one is not worth hiding, since it hardly ever comes back: its
// pattern, and that pattern with those words, become rarer instead, a little more each time.
// What signed-in learners report together arrives with the app's settings (apps-script/reminders.gs
// adds it up, and the word of somebody further on counts for more). It only makes things rarer,
// never impossible, so practice cannot run dry.

import * as db from './db.js';
import * as model from './model.js';
import { plain } from './kana.js';
import { hash } from './util.js';

const OWN = 2; // how much one's own flag weighs, against at most 1 for somebody else's
const RAREST = 0.05;

let shared = {};

export async function init() {
  shared = tidy(await db.get('doubts'));
}

/** What everybody reported, as it came from the server. */
export function share(json) {
  let given = {};
  try { given = JSON.parse(json || '{}'); } catch { /* as if nothing was reported */ }
  shared = tidy(given);
  return db.set('doubts', shared);
}

const tidy = given => Object.fromEntries(Object.entries(given ?? {}).filter(([, n]) => Number.isFinite(n) && n > 0).map(([k, n]) => [k, Math.min(n, 20)]));

const rowKey = text => 's:' + hash(plain(text)).toString(36);

/** What a flag on this sentence is about. */
export const keysOf = (text, frame = '', words = []) =>
  [rowKey(text), ...(frame ? [`p:${frame}`, ...words.slice(0, 8).map(w => `p:${frame}+${w}`)] : [])];

export const flag = keys => model.noteDoubt(keys, OWN);

const own = () => model.doubts();
const total = key => (own()[key] ?? 0) + (shared[key] ?? 0);

/** Changes whenever the learner flags something more. */
export const count = () => Object.keys(own()).length;
export const any = () => count() > 0 || Object.keys(shared).length > 0;
export const gone = text => !!own()[rowKey(text)];

const chance = doubt => Math.max(RAREST, 0.5 ** doubt);
/** How likely a sentence of the bank is to be let through. */
export const ofRow = text => chance(total(rowKey(text)));
/** 1 for a pattern nobody doubts, less and less for the others. One flag says little about it. */
export const ofPattern = frame => chance(total(`p:${frame}`) / 4);
/** The same for these words in this pattern. */
export const ofWords = (frame, words) => (words.length ? chance(words.reduce((sum, w) => sum + total(`p:${frame}+${w}`), 0) / words.length) : 1);
