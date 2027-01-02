// How smoothly Japanese comes out, and how fast it is read. The phone measures time, which is what
// fluency is made of: speed, pauses and the wait before starting. It cannot judge the sounds.

/** Beats in a kana string: each kana is one, small ゃ ゅ ょ and vowels join the one before. */
export const beats = kana => [...kana].filter(c => /[ぁ-ゖァ-ヺー]/.test(c) && !/[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]/.test(c)).length;

// Everyday speech runs at about seven beats a second.
export const NATIVE = 7;
const LEVELS = [[2.5, 'Word by word'], [4, 'Careful'], [5.5, 'Steady'], [Infinity, 'Smooth']];

/** Too short a sentence says nothing about flow. */
export const MEASURABLE = 6;

/** rate in beats a second; pauses and beats to see whether it came out in one piece. */
export function level(rate, pauses = 0, count = 10) {
  let at = LEVELS.findIndex(([below]) => rate < below);
  if (pauses / Math.max(count, 1) > 0.1) at = Math.min(at, 1);
  return LEVELS[at][1];
}

/** One spoken attempt. measure comes from the recorder; waited is the time before pressing record. */
export function attempt(kana, measure, waited = 0) {
  const count = beats(kana);
  if (!measure?.heard || count < MEASURABLE || measure.totalMs < 300) return null;
  const rate = count / (measure.totalMs / 1000);
  // Faster than anyone speaks means the recording caught only part of it.
  if (rate > 14) return null;
  return {
    beats: count, ms: measure.totalMs, start: Math.min(60000, waited + measure.latencyMs), pauses: measure.pauses,
    rate, level: level(rate, measure.pauses, count),
  };
}

/** Averages over some days' totals (see state.day). Null until there is something to say. */
export function summary(days) {
  const t = { said: 0, saidMs: 0, startMs: 0, pauses: 0, tries: 0, close: 0, read: 0, readMs: 0 };
  for (const d of days) for (const k of Object.keys(t)) t[k] += d[k] ?? 0;
  return {
    speaking: t.tries ? {
      rate: t.said / (t.saidMs / 1000), start: t.startMs / t.tries / 1000, tries: t.tries, close: t.close / t.tries,
      level: level(t.said / (t.saidMs / 1000), t.pauses, t.said),
    } : null,
    reading: t.read >= 100 ? { perMinute: Math.round(t.read / (t.readMs / 60000)) } : null,
  };
}
