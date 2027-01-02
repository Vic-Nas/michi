// The melody of a spoken word: pitch traced from a recording, set against the pattern the word
// should have. Pitch is taken against the speaker's own voice, so high and low voices are
// judged alike. The patterns come from content/accent.json (tools/build_accents.py).

import { plain, reading, toHiragana } from './kana.js';
import { course } from './content.js';

const HOP = 0.01;

/** The number of the mora the pitch falls after (0: it does not fall), or null if unknown. */
export function accentOf(marked) {
  const written = plain(marked).replace(/[〜～]/g, '');
  const kana = toHiragana(reading(marked).replace(/[〜～]/g, ''));
  return course.accents?.[`${written}|${kana}`] ?? null;
}

/** The beats of a word: small kana join the one before; っ, ん and ー count on their own. */
export const morae = kana => kana.match(/.[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]?/gu)?.filter(m => /[ぁ-ゖァ-ヺー]/.test(m)) ?? [];

/** High (true) or low for each of n beats when the pitch falls after beat k. */
export const pattern = (n, k) => Array.from({ length: n }, (_, i) => (k === 1 ? i === 0 : i > 0 && (k === 0 || i < k)));

const median = list => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};
const mean = list => list.reduce((a, b) => a + b, 0) / list.length;

/** Pitch in Hz every 10 ms, or null where there is none (the YIN method). */
export function track(samples, rate) {
  // About 12 kHz is plenty for a voice and keeps this quick on a phone.
  const step = Math.max(1, Math.round(rate / 12000));
  const x = new Float32Array(Math.floor(samples.length / step));
  for (let i = 0; i < x.length; i++) {
    let sum = 0;
    for (let j = 0; j < step; j++) sum += samples[i * step + j];
    x[i] = sum / step;
  }
  const sr = rate / step;
  const size = Math.round(sr * 0.03), hop = Math.round(sr * HOP);
  const shortest = Math.floor(sr / 500), longest = Math.ceil(sr / 70);
  const loud = [];
  for (let at = 0; at + size + longest < x.length; at += hop) {
    let sum = 0;
    for (let i = 0; i < size; i++) sum += x[at + i] * x[at + i];
    loud.push(Math.sqrt(sum / size));
  }
  const gate = Math.max(0.008, [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)] * 0.12);
  const d = new Float32Array(longest + 1);
  const raw = loud.map((level, frame) => {
    if (level < gate) return null;
    const at = frame * hop;
    let running = 0;
    d[0] = 1;
    for (let tau = 1; tau <= longest; tau++) {
      let sum = 0;
      for (let i = 0; i < size; i++) {
        const diff = x[at + i] - x[at + i + tau];
        sum += diff * diff;
      }
      running += sum;
      d[tau] = running ? sum * tau / running : 1;
    }
    for (let tau = shortest; tau < longest; tau++) {
      if (d[tau] >= 0.15) continue;
      while (tau + 1 < longest && d[tau + 1] < d[tau]) tau++;
      const a = d[tau - 1], b = d[tau], c = d[tau + 1];
      const bend = a - 2 * b + c;
      return sr / (tau + (bend ? (a - c) / (2 * bend) : 0));
    }
    return null;
  });
  // Fold back jumps of an octave, which are the usual mistake, then drop single spikes.
  const middle = median(raw.filter(Boolean));
  const folded = raw.map(f => (!f ? null : f > middle * 1.6 ? f / 2 : f < middle / 1.6 ? f * 2 : f));
  return folded.map((f, i) => (f ? median(folded.slice(Math.max(0, i - 2), i + 3).filter(Boolean)) : null));
}

/** Semitones above or below the speaker's middle for each of n beats, null where unvoiced. */
export function perMora(hz, n) {
  const first = hz.findIndex(Boolean);
  if (first < 0 || !n) return [];
  let last = hz.length - 1;
  while (!hz[last]) last--;
  const span = hz.slice(first, last + 1);
  const middle = median(span.filter(Boolean));
  return Array.from({ length: n }, (_, i) => {
    const part = span.slice(Math.floor(i * span.length / n), Math.ceil((i + 1) * span.length / n)).filter(Boolean);
    return part.length ? 12 * Math.log2(median(part) / middle) : null;
  });
}

function fit(values, shape) {
  const pairs = values.map((v, i) => [v, shape[i] ? 1 : 0]).filter(p => p[0] !== null);
  const mv = mean(pairs.map(p => p[0])), ms = mean(pairs.map(p => p[1]));
  let top = 0, a = 0, b = 0;
  for (const [v, s] of pairs) {
    top += (v - mv) * (s - ms);
    a += (v - mv) ** 2;
    b += (s - ms) ** 2;
  }
  return a && b ? top / Math.sqrt(a * b) : -1;
}

/**
 * How the beats compare with the expected pattern: 'good', 'other' (with the pattern it sounded
 * like), 'flat', or 'unclear' when there is too little to go on.
 */
export function judge(values, k) {
  const n = values.length;
  const heard = values.filter(v => v !== null);
  if (n < 2 || heard.length < 2 || heard.length < n - 1) return { verdict: 'unclear' };
  if (Math.max(...heard) - Math.min(...heard) < 1.2) return { verdict: 'flat' };
  // Within one word, no fall and a fall after the last beat sound the same.
  const expected = fit(values, pattern(n, k));
  let best = 0, score = -2;
  for (let c = 0; c < n; c++) {
    const f = fit(values, pattern(n, c));
    if (f > score) { score = f; best = c; }
  }
  return expected > 0 && expected >= score - 0.15 ? { verdict: 'good' } : { verdict: 'other', best };
}

/** Where the voice goes, in words. */
export function describe(beats, k) {
  if (k === 0 || k >= beats.length) return `Start low on ${beats[0]}, then stay up${k ? ' until the word is over' : ''}.`;
  if (k === 1) return `Start high on ${beats[0]}, then drop.`;
  return `Rise after ${beats[0]}, and drop after ${beats[k - 1]}.`;
}

/** Trace a recording of a word. Resolves to null if the phone cannot read its own recording. */
export async function analyse(blob, marked) {
  const beats = morae(reading(marked).replace(/[〜～]/g, ''));
  const k = accentOf(marked);
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (k === null || beats.length < 2 || !Ctx) return null;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    const values = perMora(track(audio.getChannelData(0), audio.sampleRate), beats.length);
    return { beats, k, values, ...judge(values, k) };
  } catch {
    return null;
  } finally {
    ctx.close?.()?.catch?.(() => {});
  }
}
