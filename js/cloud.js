// The only module that talks to Google. Everything here is optional: the course runs without it.
//
// Sync is local first. The device is the working copy. Now and then changed documents are
// pulled, merged with the local ones, and written back. This keeps within the free quotas.

import { firebaseConfig, appCheckSiteKey, VERSION } from './config.js';
import * as state from './state.js';
import * as db from './db.js';
import * as srs from './srs.js';
import { setSender, report } from './report.js';
import { dayKey, DAY } from './util.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FLUSH_MS = 300000;

export const configured = () => !!firebaseConfig;

let fb = null; // { app, auth, store, A, F }
let user = null;
let starting = null;
let timer = null;
let syncing = null;
const dirty = new Set();
const watchers = new Set();
// The owner page signs in without syncing, so it never touches anyone's progress.
let learner = true;

export const status = { lastSync: 0, error: '' };
export const currentUser = () => user;
export const handles = () => (fb ? { app: fb.app } : null);
export const sdkUrl = name => `${SDK}firebase-${name}.js`;
export const onUser = fn => { watchers.add(fn); return () => watchers.delete(fn); };

export function start(options = {}) {
  if (!configured()) return Promise.resolve(false);
  if (options.learner === false) learner = false;
  starting ??= (async () => {
    const [App, A, F] = await Promise.all([import(sdkUrl('app')), import(sdkUrl('auth')), import(sdkUrl('firestore'))]);
    const app = App.initializeApp(firebaseConfig);
    if (appCheckSiteKey) {
      const C = await import(sdkUrl('app-check'));
      C.initializeAppCheck(app, { provider: new C.ReCaptchaEnterpriseProvider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
    }
    fb = { app, A, F, auth: A.getAuth(app), store: F.getFirestore(app) };
    await new Promise(resolve => {
      A.onAuthStateChanged(fb.auth, async next => {
        user = next;
        if (user && learner) {
          setSender(sendEvent);
          await sync().catch(noteError);
        } else setSender(null);
        watchers.forEach(fn => fn(user));
        resolve();
      });
    });
    return true;
  })().catch(err => { noteError(err); starting = null; return false; });
  return starting;
}

function noteError(err) {
  status.error = String(err?.message ?? err).slice(0, 200);
  console.warn('Sync', err);
}

export async function signIn() {
  if (!(await start())) throw new Error('Sign-in is not available right now');
  const provider = new fb.A.GoogleAuthProvider();
  await fb.A.signInWithPopup(fb.auth, provider);
  user = fb.auth.currentUser;
  // Wait for the saved progress, so the next screen knows who this is.
  await sync().catch(noteError);
}

export async function signOut() {
  if (!fb) return;
  await flush().catch(noteError);
  await fb.A.signOut(fb.auth);
}

const ref = (...path) => fb.F.doc(fb.store, ...path);

/** Bring in what other devices wrote since last time. Reads only changed documents. */
async function pull() {
  const key = 'pulled:' + user.uid;
  const since = (await db.get(key)) ?? 0;
  const { collection, query, where, getDocs, Timestamp } = fb.F;
  const snap = await getDocs(query(collection(fb.store, 'users', user.uid, 'data'), where('at', '>', Timestamp.fromMillis(since))));
  let latest = since;
  snap.forEach(d => {
    const { json, at } = d.data();
    try {
      // The merged copy goes back up when it holds something the server did not.
      if (state.mergeIn(d.id, JSON.parse(json))) dirty.add(d.id);
    } catch (err) {
      noteError(err);
    }
    latest = Math.max(latest, at?.toMillis?.() ?? 0);
  });
  await db.set(key, latest);
}

export function sync() {
  if (!user || !learner) return Promise.resolve();
  syncing ??= (async () => {
    // A different account on this phone starts from its own progress, not the last person's.
    const holder = await db.get('holder');
    if (holder && holder !== user.uid) {
      await state.wipe();
      await db.del('pulled:' + user.uid);
      await db.del('outbox');
      dirty.clear();
    }
    await db.set('holder', user.uid);
    const first = !(await db.get('pulled:' + user.uid));
    await pull();
    if (first) state.docIds().forEach(id => dirty.add(id));
    await flush();
    status.lastSync = Date.now();
    status.error = '';
  })().finally(() => { syncing = null; });
  return syncing;
}

async function flush() {
  if (!user || !dirty.size) return;
  const { writeBatch, serverTimestamp, setDoc } = fb.F;
  const ids = [...dirty];
  ids.forEach(id => dirty.delete(id));
  try {
    for (let i = 0; i < ids.length; i += 400) {
      const batch = writeBatch(fb.store);
      for (const id of ids.slice(i, i + 400)) {
        const doc = state.getDoc(id);
        if (doc) batch.set(ref('users', user.uid, 'data', id), { json: JSON.stringify(doc), at: serverTimestamp() });
      }
      await batch.commit();
    }
    await setDoc(ref('users', user.uid), summary());
  } catch (err) {
    ids.forEach(id => dirty.add(id));
    throw err;
  }
}

/** One small record per learner, for the owner page and the reminder emails. */
function summary() {
  const profile = state.profile() ?? {};
  const prefs = state.prefs();
  const days = state.days();
  const since = dayKey(Date.now() - 6 * DAY);
  const unit = srs.currentUnit();
  let cards = 0;
  for (const _ of state.allCards()) cards++;
  return {
    name: String(user.displayName ?? '').slice(0, 100),
    email: String(user.email ?? '').slice(0, 200),
    createdAt: profile.createdAt ?? Date.now(),
    lastActive: Date.now(),
    lastStudyDay: days.filter(([, t]) => t.n > 0).at(-1)?.[0] ?? '',
    minutes7: Math.round(days.filter(([k]) => k >= since).reduce((s, [, t]) => s + t.ms, 0) / 60000),
    minutesTotal: Math.round(days.reduce((s, [, t]) => s + t.ms, 0) / 60000),
    activeDays: days.length,
    stage: unit?.stage ?? 0,
    unit: unit?.id ?? '',
    cards,
    weak: [...new Set(srs.weakest(20).map(w => w.item.id))].slice(0, 5),
    reminder: prefs.reminder,
    holiday: !!profile.holiday,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    version: VERSION,
  };
}

function later() {
  clearTimeout(timer);
  timer = setTimeout(() => flush().catch(noteError), FLUSH_MS);
}

let pendingSince = 0;
state.onChange(id => {
  dirty.add(id);
  if (!user) return;
  // Wait for a quiet moment, but never longer than the flush interval during a long sitting.
  pendingSince ||= Date.now();
  if (Date.now() - pendingSince > FLUSH_MS) { pendingSince = 0; flush().catch(noteError); }
  else later();
});

if (globalThis.addEventListener && globalThis.document) {
  document.addEventListener('visibilitychange', () => {
    if (!user) return;
    if (document.hidden) flush().catch(noteError);
    else if (Date.now() - status.lastSync > 10 * 60000) sync().catch(noteError);
  });
  addEventListener('online', () => { sync().catch(noteError); report.flushSoon(); });
}

export const saveNow = () => flush().catch(noteError);

async function sendEvent(event) {
  const { addDoc, collection, serverTimestamp } = fb.F;
  await addDoc(collection(fb.store, 'events'), {
    uid: user.uid, kind: event.kind, data: JSON.stringify(event.data).slice(0, 1500), at: serverTimestamp(),
  });
}

export async function getConfig() {
  if (!(await start())) return null;
  const snap = await fb.F.getDoc(ref('config', 'app'));
  return snap.exists() ? snap.data() : {};
}

/** Shared daily counters, so the free AI quota is not spent by one busy afternoon. */
export async function usage(name) {
  const snap = await fb.F.getDoc(ref('usage', name));
  return snap.exists() ? snap.data().n : 0;
}
export async function count(name) {
  const { setDoc, increment } = fb.F;
  await setDoc(ref('usage', name), { n: increment(1) }, { merge: true });
}

/** Remove everything stored about this learner on the server, then the account itself. */
export async function deleteAccount() {
  if (!user) return;
  const { collection, query, where, getDocs, deleteDoc } = fb.F;
  // Deleting the account needs a fresh sign-in.
  await fb.A.reauthenticateWithPopup(user, new fb.A.GoogleAuthProvider());
  clearTimeout(timer);
  const data = await getDocs(collection(fb.store, 'users', user.uid, 'data'));
  const events = await getDocs(query(collection(fb.store, 'events'), where('uid', '==', user.uid)));
  for (const d of [...data.docs, ...events.docs]) await deleteDoc(d.ref);
  await deleteDoc(ref('users', user.uid));
  await db.del('pulled:' + user.uid);
  await db.del('holder');
  dirty.clear();
  await fb.A.deleteUser(user);
}

export async function isOwner() {
  if (!user) return false;
  try {
    return (await fb.F.getDoc(ref('admins', user.uid))).exists();
  } catch {
    return false;
  }
}

export const firestore = () => fb && { store: fb.store, F: fb.F };
