// A tiny key-value store on IndexedDB, with a memory fallback (private windows, blocked storage).

const NAME = 'michi';
const STORE = 'kv';
let dbPromise = null;
const memory = new Map();
export let persistent = true;
let onTrouble = null;
/** Be told when saving stops working, even long after the app started. */
export const watch = fn => { onTrouble = fn; };

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => {
      // Phones close the connection behind an app's back; the next write opens a new one.
      req.result.onclose = req.result.onversionchange = () => { dbPromise = null; };
      resolve(req.result);
    };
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
  for (let attempt = 0; ; attempt++) {
    try {
      const out = await fn();
      persistent = true;
      return out;
    } catch (err) {
      dbPromise = null;
      if (attempt === 0) continue;
      if (persistent) { console.warn('Storage unavailable, keeping data in memory', err); onTrouble?.(); }
      persistent = false;
      return fallback();
    }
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
