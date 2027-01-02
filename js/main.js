// Starts the app: loads the learner's data and the course, then shows the screen in the address.

import { h, clear, toast } from './util.js';
import * as state from './state.js';
import * as content from './content.js';
import * as dict from './dict.js';
import * as sentences from './sentences.js';
import * as srs from './srs.js';
import * as cloud from './cloud.js';
import * as ai from './ai.js';
import * as db from './db.js';
import { watchErrors } from './report.js';
import { VERSION } from './config.js';
import { show as today } from './views/today.js';
import { show as sitting } from './views/sitting.js';
import { show as courseView, showUnit } from './views/course.js';
import { show as progress } from './views/progress.js';
import { show as settings, showAbout, showOff } from './views/settings.js';
import { show as welcome } from './views/onboarding.js';
import { show as library } from './views/library.js';
import { show as ownText } from './views/text.js';
import { icon } from './art.js';

const ROUTES = { today, sitting, course: courseView, unit: showUnit, library, text: ownText, progress, settings, about: showAbout, welcome, off: showOff };
const TABS = [['today', 'today', 'Today'], ['course', 'road', 'Road'], ['library', 'library', 'Library'], ['progress', 'me', 'Me']];

const app = { banner: '', install: null, applyTheme };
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

export function go(route, param) {
  const hash = `#${route}${param ? '/' + encodeURIComponent(param) : ''}`;
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render() {
  cleanup?.();
  cleanup = null;
  let [route, param] = location.hash.slice(1).split('/');
  if (!ROUTES[route]) route = 'today';
  if (!state.profile()?.onboarded && route !== 'about' && route !== 'off') route = 'welcome';
  param = param ? decodeURIComponent(param) : undefined;
  // The tabs lead into the course, so they only show to someone who has started it.
  const chromeless = !state.profile()?.onboarded || route === 'sitting' || route === 'welcome' || route === 'off';
  nav.hidden = chromeless;
  for (const a of nav.children) {
    const parent = { unit: 'course', text: 'library', about: 'progress', settings: 'progress' };
    const on = a.dataset.route === (parent[route] ?? route);
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  scrollTo(0, 0);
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
      await sentences.load((srs.currentUnit()?.stage ?? 2) + 1);
      // A new account carries on with the setup questions, not back to the front page.
      if (!state.profile()?.onboarded) history.replaceState(null, '', '#welcome/why');
    }
  } catch (err) {
    toast(err.message);
  }
}

async function boot() {
  const returning = cloud.takeReturn();
  watchErrors(VERSION);
  clear(nav).append(...TABS.map(([route, name, label]) => h('a', { href: '#' + route, dataset: { route } }, icon(name), label)));
  await state.load();
  await ai.init();
  applyTheme();
  try {
    await content.load();
    dict.register();
    // Near the end of the course, new words come from the dictionary.
    if ((srs.currentUnit()?.stage ?? 0) >= content.course.stages.length - 3) dict.loadCommon();
    await sentences.load((srs.currentUnit()?.stage ?? 2) + 1);
  } catch (err) {
    console.error(err);
    clear(root).append(h('p', null, 'The course could not be loaded. Check your connection and reload.'));
    return;
  }
  if (returning) await welcomeBack();
  addEventListener('hashchange', render);
  render();
  const notSaving = () => toast('This browser is not saving data. Progress will be lost when you close it.');
  if (!db.persistent) notSaving();
  db.watch(notSaving);
  navigator.storage?.persist?.();

  cloud.onUser(async () => {
    // Data may have arrived from another device; redraw screens that are safe to redraw.
    dict.register();
    await sentences.load((srs.currentUnit()?.stage ?? 2) + 1);
    const route = location.hash.slice(1).split('/')[0] || 'today';
    if (['today', 'progress', 'course', 'library', 'settings'].includes(route)) { applyTheme(); render(); }
  });
  // Visitors without an account load nothing from Google.
  cloud.wasSignedIn().then(yes => (yes || returning) && cloud.start().then(ok => ok && loadBanner()));

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Offline support', err));
  }
}

addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  app.install = () => { e.prompt(); app.install = null; };
});

boot();
