// Runs the speech model away from the screen's thread. The model is a Japanese HuBERT trained on
// recordings of native speakers (prj-beatrice/japanese-hubert-base-phoneme-ctc, Apache 2.0),
// shrunk to 123 MB. It is fetched once and kept on the device; audio never leaves it.

import * as ort from 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.bundle.min.mjs';
import { MODEL, STORE } from './hear-model.js';

ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
ort.env.wasm.numThreads = 1;

let session = null;

async function bytes() {
  const cache = await caches.open(STORE).catch(() => null);
  const kept = await cache?.match(MODEL);
  if (kept) return new Uint8Array(await kept.arrayBuffer());
  const response = await fetch(MODEL);
  if (!response.ok) throw new Error(`model ${response.status}`);
  const total = Number(response.headers.get('content-length')) || 123e6;
  const reader = response.body.getReader();
  let all = new Uint8Array(total), got = 0, told = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (got + value.length > all.length) {
      const bigger = new Uint8Array((got + value.length) * 2);
      bigger.set(all.subarray(0, got));
      all = bigger;
    }
    all.set(value, got);
    got += value.length;
    if (got - told > 1e6) {
      told = got;
      postMessage({ type: 'progress', got, total });
    }
  }
  const file = all.subarray(0, got);
  // Without room to keep it, it still works for this visit.
  await cache?.put(MODEL, new Response(file, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
  return file;
}

async function load() {
  session ??= bytes().then(file => ort.InferenceSession.create(file, { executionProviders: ['wasm'] }));
  try {
    return await session;
  } catch (err) {
    session = null;
    throw err;
  }
}

onmessage = async ({ data }) => {
  try {
    const model = await load();
    if (data.type === 'load') return postMessage({ type: 'done', id: data.id });
    const input = new ort.Tensor('float32', data.samples, [1, data.samples.length]);
    const output = await model.run({ [model.inputNames[0]]: input });
    const logits = output[model.outputNames[0]];
    const [, frames, width] = logits.dims;
    const logp = new Float32Array(frames * width);
    for (let t = 0; t < frames; t++) {
      let most = -Infinity, sum = 0;
      for (let v = 0; v < width; v++) most = Math.max(most, logits.data[t * width + v]);
      for (let v = 0; v < width; v++) sum += Math.exp(logits.data[t * width + v] - most);
      const norm = most + Math.log(sum);
      for (let v = 0; v < width; v++) logp[t * width + v] = logits.data[t * width + v] - norm;
    }
    postMessage({ type: 'done', id: data.id, logp }, [logp.buffer]);
  } catch (err) {
    postMessage({ type: 'failed', id: data.id, message: String(err?.message ?? err) });
  }
};
