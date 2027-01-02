// The only module that talks to Google. Everything here is optional: the course runs without it.
//
// Sync is local first. The device is the working copy. Now and then changed documents are
// pulled, merged with the local ones, and written back. This keeps within the free quotas.

import { firebaseConfig, appCheckSiteKey, googleClientId, VERSION } from './config.js';
import * as state from './state.js';
import * as db from './db.js';
import * as srs from './srs.js';
import { setSender, report } from './report.js';
import { dayKey, DAY } from './util.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const FLUSH_MS = 300000;
const PENDING = 'michi-signin';

export const configured = () => !!firebaseConfig;

let fb = null; // { app, auth, store, A, F }
let user = null;
let starting = null;
let timer = null;
let syncing = null;
let sending = null;
let summarised = 0;
let studied = ''; // the last study day the server knows of
let ready = ''; // the account whose saved progress has been fetched at least once
const watchers = new Set();
// The owner page signs in without syncing, so it never touches anyone's progress.
let learner = true;

export const status = { lastSync: 0, error: '' };
export const waiting = () => state.unsentDocs().length;

// Google's code is loaded only for people with an account, so that a visitor costs nothing of the
// free allowances and sends nothing anywhere.
const SIGNED = 'signedIn';
export async function wasSignedIn() {
  const flag = await db.get(SIGNED);
  return flag ?? !!(await db.get('holder'));
}

/** Give up waiting, not working: a write made offline or over quota may never answer. */
const GIVE_UP = 15000;
const within = (promise, ms) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('Timed out')), ms))]);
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
    // No popup or redirect helper: it lives on another site, which phones wall off (see signIn).
    const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence] });
    fb = { app, A, F, auth, store: F.getFirestore(app) };
    await new Promise(resolve => {
      A.onAuthStateChanged(fb.auth, async next => {
        user = next;
        if (user && learner) {
          setSender(sendEvent);
          db.set(SIGNED, true);
          await within(sync(), 8000).catch(noteError);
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

// Signing in: the whole page goes to Google and comes back with a signed token, which Firebase
// accepts. Nothing is kept on a third site, so it works where phone browsers block that
// (pop-up sign-in failed on iPhone with “missing initial state”).

let returned = null; // what Google sent back, between takeReturn and finishSignIn

/** Leaves for Google. The promise never settles, because this page is replaced. */
export function signIn(after = '') {
  if (!configured() || !navigator.onLine) return Promise.reject(new Error('Sign-in needs a connection'));
  const pending = { state: crypto.randomUUID(), nonce: crypto.randomUUID(), after, hash: location.hash };
  try {
    localStorage.setItem(PENDING, JSON.stringify(pending));
  } catch (err) {
    return Promise.reject(err);
  }
  const back = new URL(location.pathname.endsWith('/admin.html') ? 'admin.html' : './', location.href);
  back.hash = back.search = '';
  const ask = new URLSearchParams({
    client_id: googleClientId, redirect_uri: back.href, response_type: 'id_token',
    scope: 'openid email profile', state: pending.state, nonce: pending.nonce,
    ...(after && user?.email ? { login_hint: user.email } : { prompt: 'select_account' }),
  });
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + ask);
  return new Promise(() => {});
}

/** Call before anything reads the address: takes Google's answer out of it. */
export function takeReturn() {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.get('state') || !(params.get('id_token') || params.get('error'))) return false;
  let pending = null;
  try {
    pending = JSON.parse(localStorage.getItem(PENDING));
    localStorage.removeItem(PENDING);
  } catch {
    // Treated as an expired attempt.
  }
  history.replaceState(null, '', location.pathname + location.search + (pending?.hash ?? ''));
  returned = { pending, state: params.get('state'), token: params.get('id_token'), error: params.get('error') };
  return true;
}

const claims = token => JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));

/** The second half of signIn. Returns 'signin' or 'delete', or throws with words for the learner. */
export async function finishSignIn() {
  const answer = returned;
  returned = null;
  if (!answer) return '';
  const { pending, token, error } = answer;
  if (error) throw new Error(error === 'access_denied' ? 'Sign-in was cancelled' : `Google refused the sign-in (${error})`);
  // Only an answer to a question this device asked is accepted.
  if (!pending) throw new Error('Google answered in another window than the one that asked. Go back to Michi where you started and try again.');
  if (pending.state !== answer.state || claims(token).nonce !== pending.nonce) throw new Error('That sign-in expired. Please try again.');
  if (!(await start())) throw new Error('Sign-in is not available right now');
  const credential = fb.A.GoogleAuthProvider.credential(token);
  try {
    if (pending.after === 'delete') {
      await removeEverything(credential);
      return 'delete';
    }
    await fb.A.signInWithCredential(fb.auth, credential);
  } catch (err) {
    noteError(err);
    report('error', { message: String(err?.message ?? err).slice(0, 300), where: 'sign-in', version: VERSION });
    throw new Error(err?.code === 'auth/user-mismatch' ? 'That is a different account. Nothing was deleted.'
      : `Sign-in did not work (${err?.code ?? 'unknown'})`);
  }
  user = fb.auth.currentUser;
  await db.set(SIGNED, true);
  // Wait for the saved progress, so the next screen knows who this is. Not for ever.
  await within(sync(), 8000).catch(noteError);
  return 'signin';
}

export async function signOut() {
  if (!fb) return;
  // What does not get through stays marked on the phone and goes up at the next sign-in.
  await within(flush(), 5000).catch(noteError);
  await db.set(SIGNED, false);
  await fb.A.signOut(fb.auth);
  user = null;
  status.lastSync = 0;
}

const ref = (...path) => fb.F.doc(fb.store, ...path);

/** Bring in what other devices wrote since last time. Reads only changed documents. */
async function pull() {
  const key = 'pulled:' + user.uid;
  // With nothing on the phone, everything is wanted, whatever was fetched before.
  const since = state.docIds().some(id => id !== 'session') ? (await db.get(key)) ?? 0 : 0;
  const { collection, query, where, getDocsFromServer, Timestamp } = fb.F;
  // From the server or not at all: an empty answer while offline would look like a new account.
  const snap = await getDocsFromServer(query(collection(fb.store, 'users', user.uid, 'data'), where('at', '>', Timestamp.fromMillis(since))));
  let latest = since;
  const got = new Map();
  snap.forEach(d => {
    const { json, at } = d.data();
    try {
      got.set(d.id, JSON.parse(json));
    } catch (err) {
      noteError(err);
    }
    latest = Math.max(latest, at?.toMillis?.() ?? 0);
  });
  return { got, done: () => db.set(key, latest) };
}

export function sync() {
  if (!user || !learner) return Promise.resolve();
  syncing ??= (async () => {
    // A different account on this phone starts from its own progress. The other one's is put
    // aside, not deleted, and comes back when they do.
    const holder = await db.get('holder');
    if (holder && holder !== user.uid) await state.setAside(holder);
    await state.bringBack(user.uid);
    await db.set('holder', user.uid);
    const first = !(await db.get('pulled:' + user.uid));
    const before = first ? state.docIds() : [];
    const { got, done } = await pull();
    for (const [id, theirs] of got) {
      // A phone tried out as a visitor does not overwrite the settings of an existing account.
      if (first && id === 'profile') {
        state.adopt(id, { ...state.profile(), ...theirs, prefs: { ...state.profile()?.prefs, ...theirs.prefs } });
        state.unsentDocs().filter(([u]) => u === id).forEach(([u, rev]) => state.sent(u, rev));
        continue;
      }
      // The merged copy goes back up when it holds something the server did not.
      if (state.mergeIn(id, theirs)) state.touch(id);
    }
    await done();
    ready = user.uid;
    before.filter(id => !got.has(id)).forEach(state.touch);
    await honourOptOut();
    await send();
    // Written on every opening, so the owner page knows who signed up before they practise.
    if (!status.lastSync) await writeSummary();
    status.lastSync = Date.now();
    status.error = '';
  })().catch(err => { noteError(err); throw err; }).finally(() => { syncing = null; });
  return syncing;
}

/**
 * Send what changed. Each document is read, merged with the local copy and written in one step,
 * so that a second phone or window never has its work replaced.
 */
function send() {
  if (!user || !learner) return Promise.resolve();
  sending ??= (async () => {
    const { runTransaction, serverTimestamp } = fb.F;
    let refused = null;
    const list = state.unsentDocs();
    for (const [id, rev] of list) {
      if (!state.getDoc(id)) { state.sent(id, rev); continue; }
      try {
        await sendOne(id, rev);
      } catch (err) {
        // One document the database will not take must not hold up the others.
        if (!['permission-denied', 'invalid-argument'].includes(err?.code)) throw err;
        refused ??= err;
      }
    }
    // The small record changes little within a sitting, and every write counts on the free plan.
    // The first practice of a day goes at once: a reminder may be due within the hour.
    if ((list.length && Date.now() - summarised > FLUSH_MS) || lastStudyDay() !== studied) await writeSummary();
    if (refused) throw refused;
    status.lastSync = Date.now();
    status.error = '';

    async function sendOne(id, rev) {
      const merged = await runTransaction(fb.store, async tx => {
        const at = ref('users', user.uid, 'data', id);
        const snap = await tx.get(at);
        let theirs = null;
        try { theirs = snap.exists() ? JSON.parse(snap.data().json) : null; } catch { /* replaced */ }
        const out = state.merge(id, state.getDoc(id), theirs);
        if (!theirs || !state.same(out, theirs)) tx.set(at, { json: JSON.stringify(out), at: serverTimestamp() });
        return out;
      });
      state.mergeIn(id, merged);
      state.sent(id, rev);
    }
  })().finally(() => { sending = null; });
  return sending;
}

/** Send, but never before this account's saved progress has been seen: a new phone would replace its settings. */
const flush = () => (user && ready !== user.uid ? sync() : send());

/** Reminders switched off from the link in an email are switched off in the app too. */
async function honourOptOut() {
  const at = ref('optout', user.uid);
  if (!(await fb.F.getDoc(at)).exists()) return;
  state.setPrefs({ reminder: { ...state.prefs().reminder, on: false } });
  await writeSummary();
  await fb.F.deleteDoc(at);
}

/** Switch reminders on or off. The secret lets an email switch them off without signing in. */
export function setReminder(patch) {
  if (!state.profile()?.optToken) state.setProfile({ optToken: crypto.randomUUID().replace(/-/g, '') });
  state.setPrefs({ reminder: { ...state.prefs().reminder, ...patch } });
  // Switched on again after the link in an email: that wish no longer stands.
  const first = patch.on && user ? fb.F.deleteDoc(ref('optout', user.uid)).catch(noteError) : Promise.resolve();
  first.then(tellAtOnce);
}

export function setHoliday(on) {
  state.setProfile({ holiday: on });
  tellAtOnce();
}

/** What the reminder emails go by is sent now: the app is often closed right after. */
function tellAtOnce() {
  summarised = 0;
  flush().catch(noteError);
}

/** The link in an email: code is "account.secret". */
export async function stopEmails(code) {
  const [uid, token] = String(code).split('.');
  if (!uid || !token || !(await start())) return false;
  try {
    await within(fb.F.setDoc(ref('optout', uid), { token, at: fb.F.serverTimestamp() }), 10000);
    // On the phone that is signed in, Settings should show it at once.
    if (user?.uid === uid) await honourOptOut();
    return true;
  } catch (err) {
    noteError(err);
    return false;
  }
}

async function writeSummary() {
  const record = summary();
  await fb.F.setDoc(ref('users', user.uid), record);
  summarised = Date.now();
  studied = record.lastStudyDay;
}

const lastStudyDay = () => state.days().filter(([, t]) => t.n > 0).at(-1)?.[0] ?? '';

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
    createdAt: profile.createdAt ?? (Date.parse(user.metadata?.creationTime ?? '') || Date.now()),
    lastActive: Date.now(),
    lastStudyDay: lastStudyDay(),
    minutes7: Math.round(days.filter(([k]) => k >= since).reduce((s, [, t]) => s + t.ms, 0) / 60000),
    minutesTotal: Math.round(days.reduce((s, [, t]) => s + t.ms, 0) / 60000),
    activeDays: days.length,
    stage: unit?.stage ?? 0,
    unit: unit?.id ?? '',
    cards,
    weak: [...new Set(srs.weakest(20).map(w => w.item.id))].slice(0, 5),
    reminder: prefs.reminder,
    ...(profile.optToken ? { optToken: profile.optToken } : {}),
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
state.onChange(() => {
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
    else if (Date.now() - status.lastSync > 10 * 60000) { status.lastSync = 0; sync().catch(noteError); }
  });
  addEventListener('online', async () => {
    if (!user && (await wasSignedIn())) await start();
    sync().catch(noteError);
    report.flushSoon();
  });
}

/** Called between activities. Sends at most every few minutes, unless the sitting is over. */
export function saveNow(force = false) {
  if (!force && Date.now() - status.lastSync < FLUSH_MS) { later(); return Promise.resolve(); }
  return flush().catch(noteError);
}

async function sendEvent(event) {
  const { setDoc, serverTimestamp } = fb.F;
  // The database accepts a limited set of names per account and day, so nobody can flood it.
  const name = `${user.uid}_${Math.floor(Date.now() / DAY)}_${Math.floor(Math.random() * 200)}`;
  await within(setDoc(ref('events', name), {
    uid: user.uid, kind: event.kind, data: JSON.stringify(event.data).slice(0, 1500), at: serverTimestamp(),
  }), 8000);
}

export async function getConfig() {
  if (!(await start())) return null;
  const snap = await fb.F.getDoc(ref('config', 'app'));
  return snap.exists() ? snap.data() : {};
}

/** Shared daily counters, so the free AI quota is not spent by one busy afternoon. */
export async function usage(name) {
  const snap = await within(fb.F.getDoc(ref('usage', name)), 8000);
  return snap.exists() ? snap.data().n : 0;
}
export async function count(name) {
  const { setDoc, increment } = fb.F;
  await within(setDoc(ref('usage', name), { n: increment(1) }, { merge: true }), 8000);
}

/** Deleting an account needs a fresh sign-in, so this goes to Google first and finishes on return. */
export const deleteAccount = () => signIn('delete');

/** Remove everything stored about this learner on the server, then the account itself. */
async function removeEverything(credential) {
  if (!user) throw new Error('Not signed in');
  const { collection, query, where, getDocsFromServer, deleteDoc } = fb.F;
  const soon = promise => within(promise, GIVE_UP);
  await fb.A.reauthenticateWithCredential(user, credential);
  clearTimeout(timer);
  // Listed by the server, never from this phone's copy, so that nothing is left behind unseen.
  const data = await soon(getDocsFromServer(collection(fb.store, 'users', user.uid, 'data')));
  const events = await soon(getDocsFromServer(query(collection(fb.store, 'events'), where('uid', '==', user.uid))));
  for (const d of [...data.docs, ...events.docs]) await soon(deleteDoc(d.ref));
  await soon(deleteDoc(ref('optout', user.uid))).catch(noteError);
  await soon(deleteDoc(ref('users', user.uid)));
  await fb.A.deleteUser(user);
  await db.set(SIGNED, false);
  await state.wipe();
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
