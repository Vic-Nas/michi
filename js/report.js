// Error and content reports. Kept on the device and sent when signed in, for the owner page.

import * as db from './db.js';

const KEY = 'outbox';
let send = null;
let queue = Promise.resolve(); // one change to the stored list at a time
let sending = null;
let errors = 0;

const change = fn => (queue = queue.then(async () => db.set(KEY, fn((await db.get(KEY)) ?? []))).catch(() => {}));

export function report(kind, data) {
  return change(box => [...box, { kind, at: Date.now(), data }].slice(-50)).then(() => { report.flushSoon(); });
}

export function setSender(fn) {
  send = fn;
  if (fn) report.flushSoon();
}

// Sending is kept apart from storing: a send that never answers must not stop new reports being kept.
report.flushSoon = () => {
  sending ??= flush().catch(() => {}).finally(() => { sending = null; });
  return sending;
};

async function flush() {
  while (send) {
    const [first] = (await db.get(KEY)) ?? [];
    if (!first) return;
    await send(first);
    await change(box => box.filter(x => x.at !== first.at || x.kind !== first.kind));
  }
}

/** Record crashes, at most a few per visit so a loop cannot flood the server. */
export function watchErrors(version) {
  const note = (message, where) => {
    if (errors++ >= 5) return;
    report('error', { message: String(message).slice(0, 300), where: String(where ?? '').slice(0, 200), version, agent: navigator.userAgent.slice(0, 150) });
  };
  addEventListener('error', e => note(e.message, `${e.filename}:${e.lineno}`));
  addEventListener('unhandledrejection', e => note(e.reason?.message ?? e.reason, 'promise'));
}
