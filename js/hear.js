// Hearing each sound on the phone itself: turn a recording into what the speech model takes, run
// it in a worker, and judge the result (js/sounds.js).

import { MODEL, STORE, SIZE, VOCAB } from './hear-model.js';
import { closest, judge } from './sounds.js';

export { SIZE };
export const canHear = () => typeof Worker === 'function' && typeof WebAssembly === 'object' && !!globalThis.caches;

/** Whether the model is already on this device. */
export async function installed() {
  if (!canHear()) return false;
  return !!(await (await caches.open(STORE)).match(MODEL).catch(() => null));
}

export function remove() {
  worker?.terminate();
  worker = null;
  // Whoever still waits for it is told, or would wait for ever.
  waiting.forEach(([, reject]) => reject(new Error('The sound check was removed')));
  waiting.clear();
  return caches.delete(STORE);
}

// A phone short of memory may kill the page rather than report an error, and loading again would
// kill it again. A mark is left while the model works; found twice at start-up, the check stays off.
const BUSY = 'michi.earBusy';
const CRASHES = 'michi.earCrashes';
const store = {
  get: key => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
  remove: key => { try { localStorage.removeItem(key); } catch { /* private mode */ } },
};
if (store.get(BUSY)) {
  store.set(CRASHES, Number(store.get(CRASHES)) + 1);
  store.remove(BUSY);
}
export const crashed = () => Number(store.get(CRASHES)) >= 2;
export const forgive = () => store.remove(CRASHES);

let busy = 0;
async function marked(work) {
  busy++;
  store.set(BUSY, '1');
  try {
    return await work();
  } finally {
    if (!--busy) store.remove(BUSY);
  }
}
// Closing the page or leaving it in the background is no crash.
globalThis.addEventListener?.('pagehide', () => store.remove(BUSY));
globalThis.document?.addEventListener('visibilitychange', () => {
  if (document.hidden) store.remove(BUSY);
  else if (busy) store.set(BUSY, '1');
});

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
    await marked(() => ask({ type: 'load' }));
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

/**
 * How a recording came out, sound by sound, against the line it comes closest to: there can be
 * several right ways to say a thing. `forms` are in kana, and `form` says which one it was.
 */
export async function listen(blob, forms) {
  const samples = await samplesOf(blob);
  const copy = Float32Array.from(samples);
  // A listener that has stopped answering must not leave the exercise waiting.
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => { worker?.terminate(); worker = null; waiting.clear(); reject(new Error('the listener took too long')); }, 60000); });
  const { logp } = await marked(() => Promise.race([ask({ type: 'run', samples: copy }, [copy.buffer]), late])).finally(() => clearTimeout(timer));
  return { ...closest(forms, kana => judge(kana, logp, VOCAB)), samples };
}
