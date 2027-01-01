// A tiny key-value store on IndexedDB, with a memory fallback (private windows, blocked storage).

const NAME = 'michi';
const STORE = 'kv';
let dbPromise = null;
const memory = new Map();
export let persistent = true;

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

async function guard(fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    if (persistent) console.warn('Storage unavailable, keeping data in memory', err);
    persistent = false;
    return fallback();
  }
}

export const get = key => guard(() => run('readonly', s => s.get(key)), () => memory.get(key));

export const set = (key, value) => {
  memory.set(key, value);
  return guard(() => run('readwrite', s => s.put(value, key)), () => undefined);
};

export const del = key => {
  memory.delete(key);
  return guard(() => run('readwrite', s => s.delete(key)), () => undefined);
};

export const keys = () => guard(() => run('readonly', s => s.getAllKeys()), () => [...memory.keys()]);
