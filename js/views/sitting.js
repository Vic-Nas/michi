import { h, clear, fmtMinutes } from '../util.js';
import * as session from '../session.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import { render } from '../ex/render.js';
import { stopSpeaking } from '../audio.js';
import { button } from '../ui.js';

const BREAK_EVERY_MS = 25 * 60000;
const DROP_NAMES = { listen: 'listening', draw: 'drawing', speak: 'speaking' };

export function show(root, { go }) {
  let cleanup = null;
  let nextBreak = 0;
  if (!session.current()) { go('today'); return null; }
  nextBreak = session.pending().activeMs + BREAK_EVERY_MS;

  const title = h('div', { class: 'blocktitle' });
  const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Progress through this sitting' });
  const host = h('div', { class: 'step' });
  clear(root).append(h('div', { class: 'sitting' },
    h('header', null,
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Pause', onclick: () => go('today') }, '⏸'),
      h('div', { class: 'grow' }, title, bar)),
    host));

  const stop = () => { cleanup?.(); cleanup = null; stopSpeaking(); };

  const ctx = {
    grade: session.grade,
    elapsed: session.elapsed,
    checkScore: session.checkScore,
    done: result => after(session.done(result)),
    drop: reason => {
      const r = session.drop(reason);
      after(r, `No more ${DROP_NAMES[reason]} this sitting. It stays due for later.`);
    },
  };

  function after(r, notice) {
    stop();
    if (r.over) return summary(r.session);
    if (r.blockEnded) return interstitial(notice);
    step(notice);
  }

  function header(s, block) {
    title.textContent = `${block.title} · about ${session.minutesLeft(s)} min left`;
    bar.value = session.progress(s);
  }

  function step(notice) {
    const now = session.current();
    if (!now) return summary(state.session());
    header(now.session, now.block);
    const box = h('div');
    clear(host).append(notice ? h('p', { class: 'banner' }, notice) : '', box);
    session.shown();
    scrollTo(0, 0);
    cleanup = render(box, now.step, ctx);
  }

  function interstitial(notice) {
    const now = session.current();
    if (!now) return summary(state.session());
    header(now.session, now.block);
    const tired = now.session.activeMs >= nextBreak;
    if (tired) nextBreak = now.session.activeMs + BREAK_EVERY_MS;
    cloud.saveNow();
    clear(host).append(h('div', { class: 'card center' },
      notice ? h('p', null, notice) : '',
      h('div', { class: 'tag' }, 'Next'),
      h('h2', null, now.block.title),
      tired ? h('p', null, 'You have been at it for a while. A few minutes away will help it settle.') : '',
      button('Continue', () => step()),
      button('Skip this part', () => after(session.skipBlock()), 'ghost'),
      button('Stop here for now', () => go('today'), 'ghost'),
    ));
    scrollTo(0, 0);
  }

  function summary(s) {
    stop();
    cloud.saveNow();
    title.textContent = 'Done';
    bar.value = 1;
    const accuracy = s.answered ? Math.round(100 * s.right / s.answered) : null;
    clear(host).append(h('div', { class: 'card center' },
      h('h2', null, 'Sitting complete'),
      h('p', null, `${fmtMinutes(s.activeMs)} of practice, ${s.answered} answers${accuracy === null ? '' : `, ${accuracy}% right`}.`),
      s.learned ? h('p', null, `${s.learned} new things met. They will come back for review.`) : '',
      button('Back to today', () => go('today')),
      button('Ten more minutes', () => {
        if (session.start(10, { extra: true })) { nextBreak = BREAK_EVERY_MS; step(); } else go('today');
      }, 'ghost'),
    ));
    scrollTo(0, 0);
  }

  step();
  return stop;
}
