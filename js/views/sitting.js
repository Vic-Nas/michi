import { keepCard } from '../keep.js';
import { h, clear, fmtMinutes, scrollPage } from '../util.js';
import * as session from '../session.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import * as sentences from '../sentences.js';
import * as srs from '../srs.js';
import { render } from '../ex/render.js';
import { stopSpeaking } from '../audio.js';
import { button, iconButton, prose } from '../ui.js';
import { plain } from '../kana.js';
import { icon, hanamaru, hanko } from '../art.js';
import { chime } from '../sfx.js';
import { stamps } from '../stamps.js';

const BREAK_EVERY_MS = 25 * 60000;
// What can be switched off in Settings, and the steps that go with it.
const SWITCHES = { silent: 'listen', noDraw: 'draw', quiet: 'speak' };
const DROP_NAMES = { listen: 'listening', draw: 'drawing', speak: 'speaking' };

export function show(root, { go }) {
  let cleanup = null;
  let drawn = 0;
  // Replacing the address keeps the back button from landing on a sitting that is over.
  if (!session.pending()) { go('today', undefined, true); return null; }
  let nextBreak = session.pending().activeMs + BREAK_EVERY_MS;
  // How much can be read now, to show what the sitting added.
  const readableBefore = sentences.withinReach().length;
  const stampsBefore = new Set(stamps().filter(s => s.earned).map(s => s.id));

  const title = h('div', { class: 'blocktitle' });
  const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Time used of this sitting' });
  const host = h('div', { class: 'step' });
  clear(root).append(h('div', { class: 'sitting' },
    h('header', null,
      iconButton('pause', 'Pause and leave', () => go('today'), 'plain'),
      h('div', { class: 'grow' }, title, bar),
      h('button', {
        type: 'button', class: 'link muted skip', onclick: () => {
          const at = session.current();
          if (!at) return;
          if (['lesson', 'check'].includes(at.block.kind) && !confirm('Leave this for now? It will come up again.')) return;
          after(session.skipBlock());
        },
      }, 'Skip'),
      iconButton('gear', 'Settings', () => go('settings'), 'plain')),
    host));

  const stop = () => { cleanup?.(); cleanup = null; stopSpeaking(); };

  const ctx = {
    grade: session.grade,
    understood: session.understood,
    composed: session.composed,
    confused: session.confused,
    elapsed: session.elapsed,
    checkScore: session.checkScore,
    probeScore: session.probeScore,
    leap: session.leap,
    done: result => after(session.done(result)),
    drop: reason => after(session.drop(reason), `No more ${DROP_NAMES[reason]} this sitting. It stays due for later.`),
  };

  function after(r, notice) {
    stop();
    if (r.over) return r.session ? summary(r.session) : go('today');
    if (r.needsChoice) return choose(notice);
    step(notice);
  }

  function header(s, label) {
    const left = session.minutesLeft(s);
    clear(title).append(h('span', null, plain(label)), h('span', null, left ? `${left} min left` : 'goal reached'));
    bar.value = session.progress(s);
    root.querySelectorAll('.sitting header .iconbtn').forEach(b => { b.hidden = false; });
  }

  function step(notice) {
    const now = session.current();
    if (!now) return choose(notice);
    header(now.session, now.block.title);
    root.querySelector('.skip').hidden = false;
    const box = h('div');
    clear(host).append(notice ? h('p', { class: 'banner' }, notice) : '', box);
    session.shown();
    scrollPage();
    const mine = ++drawn;
    const undo = render(box, now.step, ctx);
    if (mine !== drawn) { undo?.(); return; }
    cleanup = undo;
    // Screen readers and keyboards carry on from the question, unless it already has a box to type in.
    if (!box.contains(document.activeElement)) {
      const first = box.querySelector('.prompt, h2, .ask, .card') ?? box;
      first.tabIndex = -1;
      first.focus({ preventScroll: true });
    }
  }

  const take = option => {
    if (session.choose(option)) step();
    else choose();
  };

  function choose(notice) {
    const s = session.pending();
    if (!s) return go('today');
    const options = session.options();
    // The first activity starts at once: one tap from the home screen to learning.
    if (!s.history.length && options.length) return take(options[0]);
    header(s, 'What next?');
    root.querySelector('.skip').hidden = true;
    cloud.saveNow();
    if (!options.length) return summary(session.finish());
    const [best, ...rest] = options;
    const reached = session.minutesLeft(s) === 0;
    const tired = s.activeMs >= nextBreak;
    if (tired) nextBreak = s.activeMs + BREAK_EVERY_MS;

    const badge = type => h('span', { class: 'badge' }, icon(type));
    const row = o => h('button', { type: 'button', class: 'choice', onclick: () => take(o) },
      badge(o.type), prose(o.title, 'strong'), prose(o.why, 'small'));
    const clean = session.flawless(s);
    if (clean) chime('done');
    const more = h('div', { class: 'choices' }, rest.slice(0, 2).map(row));
    const showAll = h('button', {
      type: 'button', class: 'link muted block', onclick: () => { more.append(...rest.slice(2).map(row)); showAll.remove(); },
    }, 'Something else');

    clear(host).append(
      notice ? h('p', { class: 'banner' }, notice) : '',
      clean ? h('div', { class: 'center' }, hanamaru(), h('p', null, 'Not a single mistake.')) : '',
      reached ? h('div', { class: 'card center' }, h('h2', null, 'You reached your time'), h('p', null, 'Anything more is a bonus.'),
        button('Finish here', () => summary(session.finish()))) : '',
      tired && !reached ? h('p', { class: 'banner' }, 'You have been at it a while. A short pause helps it settle.') : '',
      h('div', { class: 'card next' },
        h('div', { class: 'tag' }, reached ? 'If you like' : 'Up next'),
        badge(best.type), prose(best.title, 'h2'), prose(best.why),
        button('Go', () => { if (reached) session.extend(best.minutes); take(best); }, reached ? 'ghost' : 'primary')),
      rest.length ? h('p', { class: 'or' }, 'or') : '',
      more,
      rest.length > 2 ? showAll : '',
      reached ? '' : button('Stop for now', () => summary(session.finish()), 'text'),
    );
    scrollPage();
  }

  function summary(s) {
    // Left open for days, the sitting is already over.
    if (!s) return go('today');
    stop();
    cloud.saveNow(true);
    root.querySelector('.skip').hidden = true;
    clear(title).append(h('span', null, 'Done'));
    // The sitting is over, so there is nothing left to pause.
    root.querySelectorAll('.sitting header .iconbtn').forEach(b => { b.hidden = true; });
    bar.value = 1;
    const placed = state.profile()?.setup || state.prefs().goals.length;
    const accuracy = s.answered ? Math.round(100 * s.right / s.answered) : null;
    const readable = sentences.withinReach().length;
    const gained = readable - readableBefore;
    const fresh = stamps().filter(x => x.earned && !stampsBefore.has(x.id));
    chime('done');
    clear(host).append(h('div', { class: 'card center' },
      h('h2', null, 'Well done'),
      h('p', null, `${s.activeMs < 60000 ? 'Less than a minute' : fmtMinutes(s.activeMs)} of practice, ${s.answered} answer${s.answered === 1 ? '' : 's'}${accuracy === null ? '' : `, ${accuracy}% right`}.`),
      s.learned ? h('p', null, `${s.learned} new things met.`) : '',
      readable ? h('p', { class: 'reach' }, h('strong', null, String(readable)),
        ` sentences are now made of words you know${gained > 0 ? `, ${gained} more than when you started` : ''}.`) : '',
      fresh.length ? h('div', null, h('h3', null, fresh.length > 1 ? 'New stamps' : 'A new stamp'),
        h('div', { class: 'stamps' }, fresh.map(x => h('div', null, hanko(x.mark, true), x.title)))) : '',
      // After the first sitting: what Japanese is for, and how much time there is.
      placed ? button('Back to today', () => go('today')) : button('Next: make it fit you', () => go('welcome', 'why', true)),
      button('Ten more minutes', () => {
        session.start(10);
        nextBreak = BREAK_EVERY_MS;
        choose();
      }, 'ghost'),
    ));
    keepCard(host);
    scrollPage();
  }

  // Switched off in Settings since this sitting was planned: left out from here on.
  // So is whatever an older version planned in characters not met yet.
  let ended = null;
  const out = Object.entries(SWITCHES).filter(([pref]) => state.prefs()[pref]).map(([, reason]) => reason);
  for (const reason of [...out, 'unmet']) {
    if (ended || !session.ahead(reason)) continue;
    const r = session.drop(reason);
    if (r.over) ended = r.session;
  }
  if (ended) summary(ended);
  else if (session.current()) step();
  else choose();
  return stop;
}
