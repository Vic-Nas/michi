// Error and content reports. Kept on the device and sent when signed in, for the owner page.

import * as db from './db.js';

const KEY = 'outbox';
let send = null;
let queue = Promise.resolve();
let errors = 0;

export function report(kind, data) {
  queue = queue.then(async () => {
    const box = (await db.get(KEY)) ?? [];
    box.push({ kind, at: Date.now(), data });
    await db.set(KEY, box.slice(-50));
    await flush();
  }).catch(() => {});
  return queue;
}

export function setSender(fn) {
  send = fn;
  if (fn) report.flushSoon();
}
report.flushSoon = () => { queue = queue.then(flush).catch(() => {}); return queue; };

async function flush() {
  if (!send) return;
  let box = (await db.get(KEY)) ?? [];
  while (box.length) {
    try {
      await send(box[0]);
    } catch {
      break;
    }
    box = box.slice(1);
    await db.set(KEY, box);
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
