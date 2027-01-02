// The phone's Japanese voice, recording with simple fluency measures, and speech recognition
// where the browser has it. Everything here is optional: callers must cope with it missing.

import * as state from './state.js';

const synth = globalThis.speechSynthesis;
let voiceList = [];
let anyVoice = false;

function readVoices() {
  const all = synth?.getVoices() ?? [];
  anyVoice = all.length > 0;
  voiceList = all.filter(v => v.lang?.toLowerCase().replace('_', '-').startsWith('ja'));
}
if (synth) {
  readVoices();
  synth.addEventListener?.('voiceschanged', readVoices);
}
// iPhones stay silent until speech has been started once by a tap.
if (synth) {
  globalThis.document?.addEventListener('click', () => {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    synth.speak(u);
  }, { once: true, capture: true });
}

export const voices = () => voiceList;
// Some browsers never list voices yet still speak, so only a list without Japanese counts.
export const canSpeak = () => !!synth && !(anyVoice && !voiceList.length);

/** Say Japanese text. Resolves when finished, and never rejects. */
export function speak(text, { rate, voice, pitch, speaker = 0 } = {}) {
  if (!synth) return Promise.resolve(false);
  const prefs = state.prefs();
  return new Promise(resolve => {
    synth.cancel();
    // A lone は or へ would be read as the particle (wa, e); katakana keeps the plain sound.
    const u = new SpeechSynthesisUtterance({ は: 'ハ', へ: 'ヘ' }[text] ?? text);
    u.lang = 'ja-JP';
    u.rate = rate ?? prefs.rate;
    u.pitch = pitch ?? 1;
    const wanted = voice ?? prefs.voice;
    // Different characters get different voices where the phone has more than one.
    const chosen = voiceList.find(v => v.name === wanted) ?? voiceList[speaker % voiceList.length];
    if (chosen) u.voice = chosen;
    let settled = false;
    const finish = ok => { if (!settled) { settled = true; resolve(ok); } };
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    // Some phones never fire "end"; do not leave the exercise waiting.
    setTimeout(() => finish(false), 4000 + text.length * 400);
    synth.speak(u);
  });
}

export const stopSpeaking = () => synth?.cancel();

/** Sound is off in Settings, or the learner said they cannot listen during this sitting. */
export function quiet() {
  const sitting = state.session();
  return !!state.prefs().silent || !!(sitting && !sitting.over && sitting.dropped?.includes('listen'));
}

/** For playback nobody asked for by pressing a button. */
export const autoSpeak = (text, options) => (quiet() ? Promise.resolve(false) : speak(text, options));

export const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

const STEP = 50;

/** Timing measures from a loudness trace sampled every 50 ms. */
export function measure(levels) {
  if (!levels.length) return { latencyMs: 0, speakingMs: 0, pauses: 0, totalMs: 0, heard: false };
  const sorted = [...levels].sort((a, b) => a - b);
  const floor = sorted[Math.floor(levels.length * 0.1)];
  // A clip with hardly any silence has a high floor, which must not swallow the speech itself.
  const threshold = Math.max(0.012, Math.min(floor * 3, sorted[Math.floor(levels.length * 0.95)] * 0.25));
  const voiced = levels.map(l => l > threshold);
  const first = voiced.indexOf(true);
  if (first < 0) return { latencyMs: 0, speakingMs: 0, pauses: 0, totalMs: levels.length * STEP, heard: false };
  const last = voiced.lastIndexOf(true);
  let pauses = 0;
  let quiet = 0;
  for (let i = first; i <= last; i++) {
    if (voiced[i]) {
      if (quiet * STEP >= 400) pauses++;
      quiet = 0;
    } else quiet++;
  }
  return {
    latencyMs: first * STEP,
    speakingMs: voiced.filter(Boolean).length * STEP,
    pauses,
    totalMs: (last - first + 1) * STEP,
    heard: true,
  };
}

/** Start recording. Call stop() on the result to get the audio and the measures. */
export async function record() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = [() => stream.getTracks().forEach(t => t.stop())];
  const free = () => release.splice(0).forEach(fn => fn());
  try {
    const recorder = new MediaRecorder(stream);
    const parts = [];
    recorder.ondataavailable = e => parts.push(e.data);
    // Listen for the end from the start: a call or another app can stop a recording by itself.
    const stopped = new Promise(resolve => { recorder.onstop = resolve; });
    const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    const ctx = new Ctx();
    release.push(() => ctx.close());
    ctx.resume?.()?.catch?.(() => {});
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    const levels = [];
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += x * x;
      levels.push(Math.sqrt(sum / buf.length));
    }, STEP);
    release.push(() => clearInterval(timer));
    recorder.start();
    const end = () => { if (recorder.state !== 'inactive') recorder.stop(); };
    return {
      stop: async () => {
        end();
        await Promise.race([stopped, new Promise(resolve => setTimeout(resolve, 3000))]);
        free();
        const blob = new Blob(parts, { type: recorder.mimeType });
        return { blob, url: URL.createObjectURL(blob), ...measure(levels) };
      },
      cancel: () => { end(); free(); },
    };
  } catch (err) {
    free();
    throw err;
  }
}

const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const canRecognise = () => !!Recognition;

/** What the browser thinks it heard, or an empty string. Only ever shown as a hint. */
export function recognise() {
  if (!Recognition) return null;
  const r = new Recognition();
  r.lang = 'ja-JP';
  r.interimResults = false;
  r.maxAlternatives = 3;
  let text = [];
  const done = new Promise(resolve => {
    r.onresult = e => { text = [...e.results].flatMap(res => [...res].map(a => a.transcript)); };
    r.onerror = () => resolve([]);
    r.onend = () => resolve(text);
    setTimeout(() => resolve(text), 12000);
  });
  try {
    r.start();
  } catch {
    return null;
  }
  return { stop: () => { try { r.stop(); } catch { /* already stopped */ } return done; } };
}
