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

// Everything changed in one go is written in one go: quicker, and an app closed at the wrong
// moment keeps all of a step or none of it.
let changes = new Map(); // key -> [value], or [] to delete
let writing = null;

function write(key, change) {
  changes.set(key, change);
  writing ??= Promise.resolve().then(() => {
    const batch = changes;
    changes = new Map();
    writing = null;
    return guard(() => run('readwrite', s => {
      for (const [k, c] of batch) c.length ? s.put(c[0], k) : s.delete(k);
    }), () => {
      // Not lost: it goes along with the next change, under whatever is newer.
      changes = new Map([...batch, ...changes]);
    });
  });
  return writing;
}

export const set = (key, value) => { memory.set(key, value); return write(key, [value]); };
export const del = key => { memory.delete(key); return write(key, []); };

export const get = async key => { await writing; return guard(() => run('readonly', s => s.get(key)), () => memory.get(key)); };
export const keys = async () => { await writing; return guard(() => run('readonly', s => s.getAllKeys()), () => [...memory.keys()]); };
