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

export function show(root, ctx) {
  const { go, app } = ctx;
  const prefs = state.prefs();
  const set = patch => { state.setPrefs(patch); app.applyTheme(); };
  const again = () => { const at = scrolled(); show(root, ctx); scrollPage(at); };
  const main = h('div', { class: 'settings' }, topbar('Settings', () => go('progress')));
  const group = (title, ...kids) => main.append(
    title ? h('h2', { class: 'grouptitle' }, title) : '',
    h('div', { class: 'group' }, ...kids));
  const user = cloud.currentUser();
  const online = cloud.configured();

  const studied = prefs.minutes.filter(m => m > 0);
  const usual = studied[0] ?? 30;
  const same = studied.every(m => m === usual);
  group('Daily goal',
    h('div', { class: 'item block' },
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Minutes a day' }, GOALS_IN_MINUTES.map(m => h('button', {
        type: 'button', class: same && m === usual ? 'on' : '', 'aria-pressed': String(same && m === usual),
        onclick: () => {
          const now = state.prefs().minutes;
          set({ minutes: now.some(x => x > 0) ? now.map(x => (x > 0 ? m : 0)) : now.map(() => m) });
          again();
        },
      }, String(m)))),
      h('small', null, same ? `${usual} minutes on study days` : 'A different time on different days')),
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
    user ? switchRow('Holiday', !!state.profile()?.holiday, on => cloud.setHoliday(on), 'No reminder emails until you switch it off.') : '',
  );

  if (online) {
    const r = prefs.reminder;
    group('Account',
      user ? h('div', { class: 'item' },
        h('span', { class: 'grow' }, user.email ?? user.displayName,
          h('small', null, cloud.status.error ? 'Sync is not working right now. Your progress is safe on this phone.'
            : cloud.waiting() ? 'Some changes are still to be sent.'
              : cloud.status.lastSync ? `Saved online at ${new Date(cloud.status.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Your progress syncs on its own.')),
        h('button', { type: 'button', class: 'link', onclick: () => cloud.signOut().then(again) }, 'Sign out'))
        : h('div', { class: 'item block' },
          h('small', null, 'Keep your progress safe, carry on from any phone and get reminders.'),
          googleButton(() => cloud.signIn().catch(err => toast(err.message)))),
      user ? switchRow('Email reminders', r.on, on => { cloud.setReminder(on ? { on, days: state.studyDays() } : { on }); again(); }, 'Only on days you have not practised.') : '',
      user && r.on ? selectRow('Around', String(r.hour), Array.from({ length: 24 }, (_, i) => [String(i), `${String(i).padStart(2, '0')}:00`]), v => cloud.setReminder({ hour: Number(v) })) : '',
      user && r.on ? h('div', { class: 'item block' }, dayButtons(i => r.days.includes(i), i => {
        const now = state.prefs().reminder;
        cloud.setReminder({ days: now.days.includes(i) ? now.days.filter(x => x !== i) : [...now.days, i] });
        again();
      })) : '',
    );
  }

  group('Learning',
    h('div', { class: 'item block' }, h('span', null, 'What you want Japanese for'),
      goalChips(() => state.prefs().goals, goals => { set({ goals }); again(); })),
    selectRow('Pace of new things', prefs.pace, Object.entries(PACES).map(([k, [label]]) => [k, label]), v => set({ pace: v })),
    selectRow('My first language', prefs.native, [['', 'As on my phone'], ['fr', 'French'], ['en', 'English'], ['other', 'Another']], v => set({ native: v })),
    switchRow('Speaking', !prefs.quiet, on => set({ quiet: !on })),
    switchRow('Listening', !prefs.silent, on => set({ silent: !on })),
    switchRow('Handwriting', !prefs.noDraw, on => set({ noDraw: !on })),
    selectRow('Handwriting check', prefs.strict, [['lenient', 'Gentle'], ['normal', 'Normal'], ['strict', 'Strict']], v => set({ strict: v })),
    linkRow('Skip what I already know', () => {
      const at = srs.currentUnit();
      if (at && session.startWith([{ kind: 'leap', title: 'Skip ahead', steps: leapSteps(at.order, 4) }])) go('sitting');
      else toast('Nothing left to skip');
    }),
  );

  group('Checking your speech',
    hearSetting(),
    switchRow('Use my phone’s recognition', prefs.recognise, on => set({ recognise: on, recogniseAsked: true }), 'When the sound check is off. Sends your voice to Apple or Google.'),
  );

  group('Reading',
    selectRow('Readings above kanji', prefs.furigana, [['auto', 'Until known'], ['always', 'Always'], ['never', 'Never']], v => set({ furigana: v })),
    selectRow('Roman letters', prefs.romaji, [['auto', 'At the start'], ['always', 'Always'], ['never', 'Never']], v => set({ romaji: v })),
  );

  const voiceList = voices();
  group('Sound',
    selectRow('Speaking speed', String(prefs.rate), [['0.7', 'Slow'], ['0.9', 'Normal'], ['1', 'Natural'], ['1.15', 'Fast']], v => { set({ rate: Number(v) }); speak('こんにちは。よろしくおねがいします。'); }),
    voiceList.length > 1 ? selectRow('Voice', prefs.voice, [['', 'Default'], ...voiceList.map(v => [v.name, v.name])], v => { set({ voice: v }); speak('こんにちは。'); }) : '',
    voiceList.length ? linkRow('Test the voice', () => speak('日本語の勉強を始めましょう。'))
      : h('p', { class: 'item' }, 'This device has no Japanese voice yet. On Android, add Japanese under the system’s text-to-speech settings.'),
    switchRow('Answer sounds', prefs.sounds, on => set({ sounds: on })),
    switchRow('Vibration', prefs.vibrate, on => set({ vibrate: on })),
  );
  if (/iphone|ipad/i.test(navigator.userAgent)) main.append(h('p', { class: 'caption' }, 'No sound? Check the silent switch on the side of the iPhone.'));

  group('Appearance',
    selectRow('Theme', prefs.theme, [['auto', 'Like the phone'], ['light', 'Light'], ['dark', 'Dark']], v => set({ theme: v })),
    selectRow('Text size', String(prefs.textScale), [['0.9', 'Smaller'], ['1', 'Normal'], ['1.15', 'Larger'], ['1.3', 'Largest']], v => set({ textScale: Number(v) })),
  );

  if (online) {
    group('AI comments',
      switchRow('Let me ask AI for comments', !!prefs.ai, on => { set({ ai: on }); again(); },
        'By switching this on you confirm that you are 18 or older and not in the European Economic Area, Switzerland or the United Kingdom. '
        + 'What you send to the AI (your sentence or recording) may be used by Google to improve its products and may be read by people. Do not include personal details.'),
    );
    main.append(h('p', { class: 'caption' }, prefs.ai ? ai.blockedBy() || `${ai.remaining()} requests left today.` : 'The course is complete without it. AI never grades your progress.'));
  }

  const owner = linkRow('Owner page', () => { location.href = './admin.html'; });
  owner.hidden = true;
  cloud.isOwner().then(yes => { owner.hidden = !yes; });
  group('',
    linkRow('Privacy and credits', () => go('about')),
    owner,
    linkRow(user ? 'Delete account and progress' : 'Delete my progress', async () => {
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
    }, 'danger'),
  );

  main.append(h('p', { class: 'caption center' }, `Version ${VERSION}`));
  clear(root).append(main);
}

/** Where the "stop these emails" link of a reminder lands. */
export function showOff(root, { go, param }) {
  const text = h('p', null, 'Switching reminder emails off…');
  clear(root).append(h('div', { class: 'onboarding' }, h('h1', null, 'Reminder emails'), text, button('Open Michi', () => go('today'))));
  cloud.stopEmails(param).then(done => {
    text.textContent = done ? 'Done. No more reminder emails. You can switch them back on in Settings.'
      : 'That did not work. Check your connection and tap the link again, or switch reminders off in Settings.';
  });
}

export function showAbout(root, { go }) {
  clear(root).append(h('div', null,
    topbar('', () => go(state.profile()?.onboarded ? 'settings' : 'welcome')),
    h('h1', null, 'Privacy'),
    h('p', null, 'Without an account, your progress stays on your phone and nothing about you is sent to us or to Google. The app itself comes from GitHub, which sees your address as any website does. If you choose the sound check, its model comes from Hugging Face and the program that runs it from the jsDelivr network, which see it too, but never your voice.'),
    h('p', null, 'If you sign in with Google, these are stored on Google’s Firebase service: your name and email address, your settings, your progress and study time, the memory hooks you write and texts you paste in, error reports from the app and mistakes you report in the course. Reported sentences are counted, without your name, so that they come up less for everyone. The person running this copy of the app can see your name, email, study time, place in the course and reports, and could read stored progress and texts in the database.'),
    h('p', null, 'Recordings stay on your phone unless you ask for them to be checked: by your phone’s own speech recognition (if you say yes to it, which sends your voice to Apple or Google), or by the button asking AI to listen. This app does not store them.'),
    h('p', null, 'Reading aloud uses your phone’s voices, and some of those work through their maker’s servers.'),
    h('p', null, 'Reminder emails are sent only if you switch them on, and each one has a link that stops them.'),
    h('p', null, 'When you sign in, the site is protected by reCAPTCHA: Google’s ',
      h('a', { href: 'https://policies.google.com/privacy', rel: 'noopener' }, 'Privacy Policy'), ' and ',
      h('a', { href: 'https://policies.google.com/terms', rel: 'noopener' }, 'Terms of Service'), ' apply.'),
    h('p', null, 'You can delete all of your data in Settings. Questions: open an issue on ',
      h('a', { href: 'https://github.com/Vic-Nas/michi', rel: 'noopener' }, 'the project page'), '.'),
    h('h1', null, 'Credits'),
    h('p', null, 'Stroke order data: ', h('a', { href: 'https://kanjivg.tagaini.net', rel: 'noopener' }, 'KanjiVG'), ', © Ulrich Apel, ',
      h('a', { href: 'https://creativecommons.org/licenses/by-sa/3.0/', rel: 'noopener' }, 'CC BY-SA 3.0'), '.'),
    h('p', null, 'Memory scheduling follows FSRS by Jarrett Ye and the open spaced repetition community.'),
    h('p', null, 'The lessons of stages 0 to 2 and the stories of every stage were written for Michi.'),
    h('p', null, 'The words, kanji, grammar and example sentences of stages 3 to 6 are data from ', h('a', { href: 'https://github.com/evanclan/OpenJLPT', rel: 'noopener' }, 'OpenJLPT'),
      ' (', h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/', rel: 'noopener' }, 'CC BY-SA 4.0'), '), which uses JMdict and KANJIDIC2 (',
      h('a', { href: 'https://www.edrdg.org/edrdg/licence.html', rel: 'noopener' }, 'EDRDG'), '), Jonathan Waller’s JLPT lists, and ',
      h('a', { href: 'https://tatoeba.org', rel: 'noopener' }, 'Tatoeba'), ' sentences (CC BY 2.0 FR). It was filtered and rearranged.'),
    h('p', null, 'The dictionary is ', h('a', { href: 'https://www.edrdg.org/jmdict/j_jmdict.html', rel: 'noopener' }, 'JMdict'),
      ', property of the Electronic Dictionary Research and Development Group, used under its ',
      h('a', { href: 'https://www.edrdg.org/edrdg/licence.html', rel: 'noopener' }, 'licence'), ' (CC BY-SA 4.0) and shortened.'),
    h('p', null, 'Where the pitch falls in each word comes from ', h('a', { href: 'https://github.com/mifunetoshiro/kanjium', rel: 'noopener' }, 'Kanjium'),
      ' by Uros O. (CC BY-SA 4.0). The sound check uses ', h('a', { href: 'https://huggingface.co/prj-beatrice/japanese-hubert-base-phoneme-ctc', rel: 'noopener' }, 'a Japanese speech model'),
      ' by prj-beatrice (Apache License 2.0).'),
    h('p', null, 'Words are put in order of use with the frequency lists of ', h('a', { href: 'https://jiten.moe', rel: 'noopener' }, 'Jiten'),
      ', made from anime, dramas and other Japanese works (', h('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/', rel: 'noopener' }, 'CC BY-SA 4.0'), ').'),
  ));
}
