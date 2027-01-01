// Small sounds and taps that confirm an answer. Generated here, so nothing is downloaded.

import * as state from './state.js';

const TUNES = {
  right: [[660, 0], [988, 0.08]],
  wrong: [[233, 0], [175, 0.11]],
  done: [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.3]],
};
let audio = null;

export function chime(kind) {
  const prefs = state.prefs();
  if (prefs.vibrate && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) {
    navigator.vibrate(kind === 'wrong' ? [25, 50, 25] : 12);
  }
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!prefs.sounds || prefs.silent || !Context) return;
  audio ??= new Context();
  audio.resume?.();
  for (const [frequency, at] of TUNES[kind] ?? []) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime + at;
    tone.type = 'sine';
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
    tone.connect(volume).connect(audio.destination);
    tone.start(start);
    tone.stop(start + 0.25);
  }
}
