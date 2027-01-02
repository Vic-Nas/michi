import { h, clear, toast, scrollPage, scrolled } from '../util.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import * as ai from '../ai.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import { leapSteps } from '../planner.js';
import { voices, speak } from '../audio.js';
import { setting as hearSetting } from '../ex/heard.js';
import { button, goalChips, googleButton, switchRow, topbar } from '../ui.js';
import { icon } from '../art.js';
import { PACES } from '../director.js';
import { VERSION } from '../config.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// A week as people read it, starting on Monday.
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const GOALS_IN_MINUTES = [10, 20, 30, 45, 60, 90];

function selectRow(label, value, options, onchange) {
  const el = h('select', { onchange: () => onchange(el.value) },
    options.map(([v, text]) => h('option', { value: v, selected: v === value }, text)));
  return h('label', { class: 'item' }, h('span', { class: 'grow' }, label), el);
}

const linkRow = (label, onclick, cls = '') => h('button', { type: 'button', class: ('item nav ' + cls).trim(), onclick },
  h('span', { class: 'grow' }, label), icon('next'));

const dayButtons = (on, press) => h('div', { class: 'daybtns' }, WEEK.map(i => h('button', {
  type: 'button', class: on(i) ? 'on' : '', 'aria-pressed': String(on(i)), 'aria-label': DAYS[i], onclick: () => press(i),
}, DAYS[i].slice(0, 2))));

/** One line for the goal: how long and how often. */
function goalLine(minutes) {
  const days = minutes.filter(m => m > 0);
  if (!days.length) return 'No study days set';
  const often = days.length === 7 ? 'every day' : days.length === 1 ? 'one day a week' : `${days.length} days a week`;
  return days.every(m => m === days[0]) ? `${days[0]} minutes, ${often}` : `Different times, ${often}`;
}

const syncLine = () => (cloud.status.error ? 'Sync is not working right now. Your progress is safe on this phone.'
  : cloud.waiting() ? 'Some changes are still to be sent.'
    : cloud.status.lastSync ? `Saved online at ${new Date(cloud.status.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Your progress syncs on its own.');

// Each section: its name, what stands under it in the list, and what it holds.
const SECTIONS = {
  account: {
    title: 'Account', icon: 'me',
    line: () => {
      const user = cloud.currentUser();
      return user ? `${user.email ?? user.displayName}. Sync and reminders` : cloud.configured() ? 'Not signed in. Keep your progress safe' : 'Your progress on this phone';
    },
    fill({ group, again }) {
      const user = cloud.currentUser();
      const r = state.prefs().reminder;
      if (cloud.configured()) {
        group('',
          user ? h('div', { class: 'item' },
            h('span', { class: 'grow' }, user.email ?? user.displayName, h('small', null, syncLine())),
            h('button', { type: 'button', class: 'link', onclick: () => cloud.signOut().then(again) }, 'Sign out'))
            : h('div', { class: 'item block' },
              h('small', null, 'Keep your progress safe, carry on from any phone and get reminders.'),
              googleButton(() => cloud.signIn().catch(err => toast(err.message)))));
      }
      if (user) {
        group('Reminders',
          switchRow('Email reminders', r.on, on => { cloud.setReminder(on ? { on, days: state.studyDays() } : { on }); again(); }, 'Only on days you have not practised.'),
          r.on ? selectRow('Around', String(r.hour), Array.from({ length: 24 }, (_, i) => [String(i), `${String(i).padStart(2, '0')}:00`]), v => cloud.setReminder({ hour: Number(v) })) : '',
          r.on ? h('div', { class: 'item block' }, dayButtons(i => r.days.includes(i), i => {
            const now = state.prefs().reminder;
            cloud.setReminder({ days: now.days.includes(i) ? now.days.filter(x => x !== i) : [...now.days, i] });
            again();
          })) : '',
          switchRow('Holiday', !!state.profile()?.holiday, on => cloud.setHoliday(on), 'No reminder emails until you switch it off.'));
      }
      group('', linkRow(user ? 'Delete account and progress' : 'Delete my progress', async () => {
        const where = user ? 'on this phone and on the server, including your account' : 'on this phone';
        if (!confirm(`Delete all your progress ${where}? This cannot be undone.`)) return;
        try {
          if (user) await cloud.deleteAccount();
          await state.wipe();
          for (const key of await db.keys()) if (String(key).startsWith('aside:') || key === 'outbox') await db.del(key);
          location.hash = '';
          location.reload();
        } catch {
          toast('Deleting did not finish. Check your connection and try again.');
        }
      }, 'danger'));
    },
  },

  goal: {
    title: 'Daily goal', icon: 'today', line: () => goalLine(state.prefs().minutes),
    fill({ group, prefs, set, again }) {
      const studied = prefs.minutes.filter(m => m > 0);
      const usual = studied[0] ?? 30;
      const same = studied.every(m => m === usual);
      group('',
        h('div', { class: 'item block' }, h('span', null, 'Minutes a day'),
          h('div', { class: 'seg', role: 'group', 'aria-label': 'Minutes a day' }, GOALS_IN_MINUTES.map(m => h('button', {
            type: 'button', class: same && m === usual ? 'on' : '', 'aria-pressed': String(same && m === usual),
            onclick: () => {
              const now = state.prefs().minutes;
              set({ minutes: now.some(x => x > 0) ? now.map(x => (x > 0 ? m : 0)) : now.map(() => m) });
              again();
            },
          }, String(m)))),
          same ? '' : h('small', null, 'A different time on different days')),
        h('div', { class: 'item block' }, h('span', null, 'Study days'), dayButtons(i => prefs.minutes[i] > 0, i => {
          const minutes = [...state.prefs().minutes];
          minutes[i] = minutes[i] > 0 ? 0 : usual;
          set({ minutes });
          again();
        })),
        h('details', { class: 'item more', open: !same },
          h('summary', null, 'Set each day separately'),
          h('div', { class: 'week' }, WEEK.map(i => {
            const input = h('input', {
              type: 'number', min: 0, max: 300, step: 5, value: prefs.minutes[i], inputmode: 'numeric', 'aria-label': `Minutes on ${DAYS[i]}`,
              onchange: () => {
                const minutes = [...state.prefs().minutes];
                minutes[i] = Math.max(0, Math.min(300, Number(input.value) || 0));
                set({ minutes });
                again();
              },
            });
            return h('label', null, h('span', null, DAYS[i].slice(0, 2)), input);
          }))),
      );
    },
  },

  learning: {
    title: 'What you learn', icon: 'road', line: () => 'Your aims, pace, skipping ahead',
    fill({ group, prefs, set, again, go }) {
      group('',
        h('div', { class: 'item block' }, h('span', null, 'What you want Japanese for'),
          goalChips(() => state.prefs().goals, goals => { set({ goals }); again(); })),
        selectRow('Pace of new things', prefs.pace, Object.entries(PACES).map(([k, [label]]) => [k, label]), v => set({ pace: v })),
        selectRow('My first language', prefs.native, [['', 'As on my phone'], ['fr', 'French'], ['en', 'English'], ['other', 'Another']], v => set({ native: v })),
        linkRow('Skip what I already know', () => {
          const at = srs.currentUnit();
          if (at && session.startWith([{ kind: 'leap', title: 'Skip ahead', steps: leapSteps(at.order, 4) }])) go('sitting');
          else toast('Nothing left to skip');
        }),
      );
    },
  },

  exercises: {
    title: 'Speaking, listening, writing', icon: 'talk',
    line: () => {
      const p = state.prefs();
      const off = [p.quiet && 'speaking', p.silent && 'listening', p.noDraw && 'handwriting'].filter(Boolean);
      return off.length ? `Switched off: ${off.join(', ')}` : 'What to practise, how it is checked';
    },
    fill({ group, prefs, set }) {
      group('',
        switchRow('Speaking', !prefs.quiet, on => set({ quiet: !on })),
        switchRow('Listening', !prefs.silent, on => set({ silent: !on })),
        switchRow('Handwriting', !prefs.noDraw, on => set({ noDraw: !on })),
        selectRow('Handwriting check', prefs.strict, [['lenient', 'Gentle'], ['normal', 'Normal'], ['strict', 'Strict']], v => set({ strict: v })),
      );
      group('Checking your speech',
        hearSetting(),
        switchRow('Use my phone’s recognition', prefs.recognise, on => set({ recognise: on, recogniseAsked: true }), 'When the sound check is off. Sends your voice to Apple or Google.'),
      );
    },
  },

  sound: {
    title: 'Sound and voice', icon: 'volume', line: () => 'Speaking speed, voice, answer sounds',
    fill({ group, prefs, set, main }) {
      const voiceList = voices();
      group('',
        selectRow('Speaking speed', String(prefs.rate), [['0.7', 'Slow'], ['0.9', 'Normal'], ['1', 'Natural'], ['1.15', 'Fast']], v => { set({ rate: Number(v) }); speak('こんにちは。よろしくおねがいします。'); }),
        voiceList.length > 1 ? selectRow('Voice', prefs.voice, [['', 'Default'], ...voiceList.map(v => [v.name, v.name])], v => { set({ voice: v }); speak('こんにちは。'); }) : '',
        voiceList.length ? linkRow('Test the voice', () => speak('日本語の勉強を始めましょう。'))
          : h('p', { class: 'item' }, 'This device has no Japanese voice yet. On Android, add Japanese under the system’s text-to-speech settings.'),
        switchRow('Answer sounds', prefs.sounds, on => set({ sounds: on })),
        switchRow('Vibration', prefs.vibrate, on => set({ vibrate: on })),
      );
      if (/iphone|ipad/i.test(navigator.userAgent)) main.append(h('p', { class: 'caption' }, 'No sound? Check the silent switch on the side of the iPhone.'));
    },
  },

  display: {
    title: 'Text and appearance', icon: 'read', line: () => 'Roman letters, readings, size, theme',
    fill({ group, prefs, set }) {
      group('Japanese text',
        selectRow('Readings above kanji', prefs.furigana, [['auto', 'Until known'], ['always', 'Always'], ['never', 'Never']], v => set({ furigana: v })),
        selectRow('Roman letters', prefs.romaji, [['auto', 'At the start'], ['always', 'Always'], ['never', 'Never']], v => set({ romaji: v })),
      );
      group('Appearance',
        selectRow('Text size', String(prefs.textScale), [['0.9', 'Smaller'], ['1', 'Normal'], ['1.15', 'Larger'], ['1.3', 'Largest']], v => set({ textScale: Number(v) })),
        selectRow('Theme', prefs.theme, [['auto', 'Like the phone'], ['light', 'Light'], ['dark', 'Dark']], v => set({ theme: v })),
      );
    },
  },

  ai: {
    title: 'AI comments', icon: 'story', shown: () => cloud.configured(),
    line: () => (state.prefs().ai ? ai.blockedBy() || `On. ${ai.remaining()} requests left today` : 'Off. The course is complete without it'),
    fill({ group, prefs, set, again, main }) {
      group('',
        switchRow('Let me ask AI for comments', !!prefs.ai, on => { set({ ai: on }); again(); },
          'Adds buttons that explain a mistake, or comment on what you wrote or said.'));
      main.append(
        h('p', { class: 'caption' }, prefs.ai ? ai.blockedBy() || `${ai.remaining()} requests left today.` : 'AI never grades your progress.'),
        h('p', { class: 'caption' }, 'By switching this on you confirm that you are 18 or older and not in the European Economic Area, Switzerland or the United Kingdom.'),
        h('p', { class: 'caption' }, 'What you send to the AI (your sentence or recording) may be used by Google to improve its products and may be read by people. Do not include personal details.'));
    },
  },
};

const sectionRow = (section, onclick) => h('button', { type: 'button', class: 'item nav section', onclick },
  icon(section.icon), h('span', { class: 'grow' }, section.title, h('small', null, section.line())), icon('next'));

/** The list of sections, or one of them when the address names it. */
export function show(root, ctx) {
  const { go, app, param } = ctx;
  const section = Object.hasOwn(SECTIONS, param ?? '') ? SECTIONS[param] : null;
  const main = h('div', { class: 'settings' });
  const group = (title, ...kids) => main.append(
    title ? h('h2', { class: 'grouptitle' }, title) : '',
    h('div', { class: 'group' }, ...kids));

  if (section) {
    const set = patch => { state.setPrefs(patch); app.applyTheme(); };
    const again = () => { const at = scrolled(); show(root, ctx); scrollPage(at); };
    main.append(topbar(section.title, () => go('settings')));
    section.fill({ group, set, again, go, main, prefs: state.prefs() });
    clear(root).append(main);
    return;
  }

  // Back to where the wheel was pressed: a sitting carries on at the same question.
  const origin = app.from === 'sitting' && !session.pending() ? 'today' : app.from;
  main.append(topbar('Settings', () => go(origin)));
  const row = key => (SECTIONS[key].shown?.() === false ? '' : sectionRow(SECTIONS[key], () => go('settings', key)));
  const owner = sectionRow({ title: 'Owner page', icon: 'check', line: () => 'Learners, reports and limits' }, () => { location.href = './admin.html'; });
  owner.hidden = true;
  cloud.isOwner().then(yes => { owner.hidden = !yes; });
  group('', row('account'), owner);
  group('', ...['goal', 'learning', 'exercises', 'sound', 'display', 'ai'].map(row));
  group('', linkRow('Privacy', () => go('about')), linkRow('Credits', () => go('credits')),
    h('a', { class: 'item nav', href: 'https://github.com/Vic-Nas/michi', target: '_blank', rel: 'noopener' }, h('span', { class: 'grow' }, 'Michi on GitHub'), icon('next')));
  main.append(h('p', { class: 'caption center' }, `Version ${VERSION}`));
  clear(root).append(main);
}

/** Where the "stop these emails" link of a reminder lands. */
export function showOff(root, { go, param }) {
  const text = h('p', null, 'Switching reminder emails off…');
  clear(root).append(h('div', { class: 'onboarding' }, h('div', { class: 'card center' },
    h('h1', null, 'Reminder emails'), text, button('Open Michi', () => go('today')))));
  cloud.stopEmails(param).then(done => {
    text.textContent = done ? 'Done. No more reminder emails. You can switch them back on in Settings, under Account.'
      : 'That did not work. Check your connection and tap the link again, or switch reminders off in Settings, under Account.';
  });
}
