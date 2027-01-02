// Hearing each sound on the phone itself: turn a recording into what the speech model takes, run
// it in a worker, and judge the result (js/sounds.js).

import { MODEL, STORE, SIZE, VOCAB } from './hear-model.js';
import { judge } from './sounds.js';

export { SIZE };
export const canHear = () => typeof Worker === 'function' && typeof WebAssembly === 'object' && !!globalThis.caches;

/** Whether the model is already on this device. */
export async function installed() {
  if (!canHear()) return false;
  return !!(await (await caches.open(STORE)).match(MODEL).catch(() => null));
}

export const remove = () => { worker?.terminate(); worker = null; return caches.delete(STORE); };

let worker = null;
let next = 0;
const waiting = new Map();
const watching = new Set();

function ask(message, transfer) {
  if (!worker) {
    worker = new Worker(new URL('./hear-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') return watching.forEach(fn => fn(data.got / 1e6, data.total / 1e6));
      const [resolve, reject] = waiting.get(data.id) ?? [];
      waiting.delete(data.id);
      if (data.type === 'failed') reject?.(new Error(data.message));
      else resolve?.(data);
    };
    worker.onerror = e => {
      waiting.forEach(([, reject]) => reject(new Error(e.message || 'the listener could not start')));
      waiting.clear();
      worker?.terminate();
      worker = null;
    };
  }
  const id = ++next;
  return new Promise((resolve, reject) => {
    waiting.set(id, [resolve, reject]);
    worker.postMessage({ ...message, id }, transfer ?? []);
  });
}

/** Fetch the model if need be and get it ready. `onProgress(megabytes, total)` follows the download. */
export async function load(onProgress) {
  if (onProgress) watching.add(onProgress);
  try {
    // Ask the browser not to clear it away when space runs low.
    navigator.storage?.persist?.().catch(() => {});
    await ask({ type: 'load' });
  } finally {
    watching.delete(onProgress);
  }
}

/** A recording as 16,000 samples a second, one channel. */
export async function samplesOf(blob) {
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * 16000) + 3200, 16000);
    const source = offline.createBufferSource();
    source.buffer = audio;
    source.connect(offline.destination);
    // A little quiet before the first sound helps the model catch it.
    source.start(0.1);
    return (await offline.startRendering()).getChannelData(0);
  } finally {
    ctx.close?.()?.catch?.(() => {});
  }
}

/** How a recording of this line (in kana) came out, sound by sound. */
export async function listen(blob, kana) {
  const samples = await samplesOf(blob);
  const copy = Float32Array.from(samples);
  const { logp } = await ask({ type: 'run', samples: copy }, [copy.buffer]);
  return { ...judge(kana, logp, VOCAB), samples };
}
