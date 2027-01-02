// Starts the app: loads the learner's data and the course, then shows the screen in the address.

import { h, clear, toast, scrollPage } from './util.js';
import * as state from './state.js';
import * as content from './content.js';
import * as dict from './dict.js';
import * as sentences from './sentences.js';
import * as srs from './srs.js';
import * as cloud from './cloud.js';
import * as ai from './ai.js';
import * as doubts from './doubts.js';
import * as db from './db.js';
import { watchErrors } from './report.js';
import { VERSION } from './config.js';
import { show as today } from './views/today.js';
import { show as sitting } from './views/sitting.js';
import { show as courseView, showUnit } from './views/course.js';
import { show as progress } from './views/progress.js';
import { show as settings, showOff } from './views/settings.js';
import { showPrivacy, showCredits } from './views/about.js';
import { show as welcome } from './views/onboarding.js';
import { show as library } from './views/library.js';
import { show as ownText } from './views/text.js';
import { icon } from './art.js';

const ROUTES = { today, sitting, course: courseView, unit: showUnit, library, text: ownText, progress, settings, about: showPrivacy, credits: showCredits, welcome, off: showOff };
const TABS = [['today', 'today', 'Today'], ['course', 'road', 'Road'], ['library', 'library', 'Library'], ['progress', 'me', 'Me']];

// from: the screen Settings was opened from, to go back to.
const app = { banner: '', install: null, applyTheme, from: 'progress' };
const root = document.getElementById('app');
const nav = document.getElementById('tabs');
let cleanup = null;

function applyTheme() {
  const prefs = state.prefs();
  const doc = document.documentElement;
  if (prefs.theme === 'auto') delete doc.dataset.theme;
  else doc.dataset.theme = prefs.theme;
  doc.style.fontSize = `${Math.round(prefs.textScale * 100)}%`;
}

/** replace: this screen takes the place of the present one in the browser's history. */
export function go(route, param, replace = false) {
  const hash = `#${route}${param ? '/' + encodeURIComponent(param) : ''}`;
  if (location.hash === hash) render();
  else if (replace) location.replace(hash);
  else location.hash = hash;
}

const NAMES = { course: 'The road', unit: 'Unit', library: 'Library', text: 'Your own text', progress: 'Me', settings: 'Settings', about: 'Privacy', credits: 'Credits', sitting: 'Study' };

function render() {
  cleanup?.();
  cleanup = null;
  let [route, param] = location.hash.slice(1).split('/');
  if (!ROUTES[route]) route = 'today';
  if (!state.profile()?.onboarded && !['about', 'credits', 'off'].includes(route)) route = 'welcome';
  try {
    param = param ? decodeURIComponent(param) : undefined;
  } catch {
    param = undefined; // a link cut short
  }
  // The tabs lead into the course, so they only show to someone who has started it.
  const chromeless = !state.profile()?.onboarded || route === 'sitting' || route === 'welcome' || route === 'off';
  nav.hidden = chromeless;
  for (const a of nav.children) {
    const parent = { unit: 'course', text: 'library', about: 'progress', credits: 'progress', settings: 'progress' };
    const on = a.dataset.route === (parent[route] ?? route);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (['today', 'sitting', 'progress'].includes(route)) app.from = route;
  scrollPage();
  document.title = NAMES[route] ? `${NAMES[route]} · Michi` : 'Michi: learn Japanese from zero';
  try {
    const result = ROUTES[route](root, { go, param, app });
    if (typeof result === 'function') cleanup = result;
  } catch (err) {
    console.error(err);
    clear(root).append(h('p', null, 'Something went wrong on this screen.'), h('button', { class: 'btn', onclick: () => go('today') }, 'Back'));
    setTimeout(() => { throw err; });
  }
}

async function loadBanner() {
  try {
    const config = await cloud.getConfig();
    if (!config) return;
    app.banner = typeof config.banner === 'string' ? config.banner.slice(0, 300) : '';
    await doubts.share(config.doubts);
    await ai.refreshConfig();
    if (app.banner && (location.hash === '' || location.hash === '#today')) render();
  } catch (err) {
    console.warn('Settings from the server', err);
  }
}

/** Back from Google: finish signing in before showing anything that depends on who this is. */
async function welcomeBack() {
  clear(root).append(h('p', { class: 'center' }, 'Signing you in…'));
  nav.hidden = true;
  try {
    const done = await cloud.finishSignIn();
    if (done === 'delete') {
      history.replaceState(null, '', location.pathname);
      toast('Your account and progress are deleted');
    } else if (done) {
      await sentences.load(srs.bankStage());
      // A new account carries on with the setup questions, not back to the front page.
      if (!state.profile()?.onboarded) history.replaceState(null, '', '#welcome/level');
    }
  } catch (err) {
    toast(err.message);
  }
}

async function boot() {
  window.michiStarted = true;
  const returning = cloud.takeReturn();
  watchErrors(VERSION);
  clear(nav).append(...TABS.map(([route, name, label]) => h('a', { href: '#' + route, dataset: { route } }, icon(name), label)));
  await state.load();
  await ai.init();
  await doubts.init();
  applyTheme();
  try {
    await content.load();
    dict.register();
    srs.rehome();
    // Near the end of the course, new words come from the dictionary.
    if (srs.bankStage() > content.course.stages.length - 3) dict.loadCommon();
    await sentences.load(srs.bankStage());
  } catch (err) {
    console.error(err);
    clear(root).append(h('p', null, 'The course could not be loaded. Check your connection and reload.'));
    return;
  }
  if (returning) await welcomeBack();
  // A new screen is read from its top, not from where the last one was left, and the arrow keys
  // scroll it.
  const enter = () => {
    // Before anything is planned or shown by the version being replaced.
    if (stale && ['', 'today', 'sitting'].includes(screen())) { restart(); return; }
    render();
    if (!root.contains(document.activeElement)) { root.tabIndex = -1; root.focus({ preventScroll: true }); }
  };
  addEventListener('hashchange', enter);
  enter();
  // An iPhone pushes the whole page up for its keyboard, and may leave it there.
  addEventListener('focusout', () => setTimeout(() => {
    if (!document.activeElement?.matches('input, textarea, select')) window.scrollTo(0, 0);
  }, 100));
  const notSaving = () => toast('This browser is not saving data. Progress will be lost when you close it.');
  if (!db.persistent) notSaving();
  db.watch(notSaving);
  navigator.storage?.persist?.();

  cloud.onUser(async () => {
    // Data may have arrived from another device; redraw screens that are safe to redraw.
    dict.register();
    srs.rehome();
    await sentences.load(srs.bankStage());
    const route = location.hash.slice(1).split('/')[0] || 'today';
    if (['today', 'progress', 'course', 'library', 'settings'].includes(route)) { applyTheme(); render(); }
  });
  // Visitors without an account load nothing from Google.
  cloud.wasSignedIn().then(yes => (yes || returning) && cloud.start().then(ok => ok && loadBanner()));

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    keepUpToDate().catch(err => console.warn('Offline support', err));
  }
}

// A newer version is ready, and this page still runs the one before it.
let stale = false;
const screen = () => location.hash.slice(1).split('/')[0];
/** Once everything is written down. A sitting carries on at the same question. */
const restart = () => db.keys().catch(() => {}).then(() => location.reload());

const LONG_AWAY = 10 * 60000;

/**
 * A new version is fetched in the background. It takes over on the home screen, when a sitting is
 * begun, or on coming back after a while, and never while a question is being answered.
 */
async function keepUpToDate() {
  const sw = navigator.serviceWorker;
  // The very first copy is not an update.
  let installed = !!sw.controller;
  let awake = performance.now();
  let left = 0;
  let touched = false;
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { touched = true; }, { capture: true, passive: true });
  // Just opened or come back to, and nothing touched yet: change over at once.
  const now = () => { if (stale && ['', 'today'].includes(screen()) && !touched && performance.now() - awake < 20000) restart(); };
  sw.addEventListener('controllerchange', () => {
    if (!installed) { installed = true; return; }
    stale = true;
    now();
  });
  const registration = await sw.register('./sw.js');
  // An app kept open for days on a phone would otherwise never look for a new version.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { left = Date.now(); return; }
    awake = performance.now();
    touched = false;
    if (stale && screen() === 'sitting' && Date.now() - left > LONG_AWAY) restart();
    now();
    registration.update().catch(() => {});
  });
}

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  app.install = () => { e.prompt(); app.install = null; };
});

boot();
