import { h, clear, toast, dayKey } from '../util.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import * as ai from '../ai.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import { leapSteps } from '../planner.js';
import { voices, speak } from '../audio.js';
import { setting as hearSetting } from '../ex/heard.js';
import { button, goalChips, saveCopy, restoreCopy } from '../ui.js';
import { PACES } from '../director.js';
import { VERSION } from '../config.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function select(label, value, options, onchange) {
  const el = h('select', { onchange: () => onchange(el.value) },
    options.map(([v, text]) => h('option', { value: v, selected: v === value }, text)));
  return h('label', { class: 'field' }, h('span', null, label), el);
}

function toggle(label, checked, onchange, detail) {
  const box = h('input', { type: 'checkbox', checked, onchange: () => onchange(box.checked) });
  return h('label', { class: 'toggle' }, box, h('span', null, label, detail ? h('small', null, detail) : null));
}

export function show(root, ctx) {
  const { go, app } = ctx;
  const prefs = state.prefs();
  const set = patch => { state.setPrefs(patch); app.applyTheme(); };
  const again = () => show(root, ctx);
  const main = h('div', null, h('h1', null, 'Settings'));
  const section = (title, ...kids) => main.append(h('section', { class: 'card' }, h('h2', null, title), ...kids));

  section('Time',
    h('p', { class: 'note' }, 'Minutes you aim for on each day. Zero is a rest day.'),
    h('div', { class: 'chips' }, h('span', null, 'Every study day:'), [10, 20, 30, 45, 60, 90].map(m => h('button', {
      type: 'button', class: 'chip',
      onclick: () => {
        const now = state.prefs().minutes;
        set({ minutes: now.some(x => x > 0) ? now.map(x => (x > 0 ? m : 0)) : now.map(() => m) });
        again();
      },
    }, `${m} min`))),
    h('div', { class: 'week' }, DAYS.map((day, i) => {
      const input = h('input', {
        type: 'number', min: 0, max: 300, step: 5, value: prefs.minutes[i], inputmode: 'numeric', 'aria-label': `Minutes on ${day}`,
        onchange: () => {
          const minutes = [...state.prefs().minutes];
          minutes[i] = Math.max(0, Math.min(300, Number(input.value) || 0));
          set({ minutes });
        },
      });
      return h('label', null, h('span', null, day.slice(0, 2)), input);
    })),
    cloud.currentUser() ? toggle('Holiday', !!state.profile()?.holiday, on => state.setProfile({ holiday: on }), 'No reminder emails until you switch it off.') : null,
  );

  section('How you learn',
    h('p', { class: 'note' }, 'What you want Japanese for. It decides what comes up more often.'),
    goalChips(() => state.prefs().goals, goals => { set({ goals }); again(); }),
    select('Pace of new things', prefs.pace, Object.entries(PACES).map(([k, [label]]) => [k, label]), v => set({ pace: v })),
    toggle('I can’t speak aloud', prefs.quiet, v => set({ quiet: v }), 'Leaves out speaking.'),
    hearSetting(),
    toggle('Check with my phone’s recognition', prefs.recognise, v => set({ recognise: v, recogniseAsked: true }), 'Used without the sound check. Sends your voice to Apple or Google.'),
    toggle('I can’t play sound', prefs.silent, v => set({ silent: v }), 'Leaves out listening.'),
    toggle('No handwriting', prefs.noDraw, v => set({ noDraw: v }), 'Leaves out drawing characters.'),
    select('Handwriting check', prefs.strict, [['lenient', 'Gentle: shape only'], ['normal', 'Normal: shape, order, direction'], ['strict', 'Strict']], v => set({ strict: v })),
  );

  const voiceList = voices();
  section('Your first language',
    h('p', { class: 'note' }, 'Decides which sounds the ear gym works on first.'),
    (() => {
      const select = h('select', { 'aria-label': 'Your first language' },
        [['', 'Detect from my phone'], ['fr', 'French'], ['en', 'English'], ['other', 'Another language']].map(([value, label]) => h('option', { value }, label)));
      select.value = prefs.native;
      select.addEventListener('change', () => set({ native: select.value }));
      return select;
    })(),
  );
  section('Feel',
    toggle('Answer sounds', prefs.sounds, v => set({ sounds: v })),
    toggle('Vibration', prefs.vibrate, v => set({ vibrate: v }), 'On phones that allow it.'),
  );
  section('Reading and sound',
    select('Readings above kanji', prefs.furigana, [['auto', 'Until you know them'], ['always', 'Always'], ['never', 'Never']], v => set({ furigana: v })),
    select('Roman letters under words', prefs.romaji, [['auto', 'Only at the start'], ['always', 'Always'], ['never', 'Never']], v => set({ romaji: v })),
    select('Speaking speed', String(prefs.rate), [['0.7', 'Slow'], ['0.9', 'Normal'], ['1', 'Natural'], ['1.15', 'Fast']], v => { set({ rate: Number(v) }); speak('こんにちは。よろしくおねがいします。'); }),
    voiceList.length > 1 ? select('Voice', prefs.voice, [['', 'Default'], ...voiceList.map(v => [v.name, v.name])], v => { set({ voice: v }); speak('こんにちは。'); }) : null,
    voiceList.length ? button('Test the voice', () => speak('日本語の勉強を始めましょう。'), 'ghost')
      : h('p', { class: 'note' }, 'This device has no Japanese voice yet. On Android, add Japanese under the system’s text-to-speech settings.'),
    h('p', { class: 'note' }, 'No sound on an iPhone? Check the silent switch on its side.'),
    select('Appearance', prefs.theme, [['auto', 'Like the phone'], ['light', 'Light'], ['dark', 'Dark']], v => set({ theme: v })),
    select('Text size', String(prefs.textScale), [['0.9', 'Smaller'], ['1', 'Normal'], ['1.15', 'Larger'], ['1.3', 'Largest']], v => set({ textScale: Number(v) })),
  );

  const user = cloud.currentUser();
  if (cloud.configured()) {
    section('Account',
      user
        ? h('p', null, `Signed in as ${user.email ?? user.displayName}. `, cloud.status.error ? 'Sync is not working right now. Your progress is safe on this phone.' : 'Your progress syncs on its own.',
          cloud.status.lastSync ? ` Last saved online at ${new Date(cloud.status.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.` : '',
          cloud.waiting() ? ' Some changes are still to be sent.' : '')
        : h('p', null, 'Sign in to keep your progress safe and continue on any phone.'),
      user ? button('Sign out', () => cloud.signOut().then(again), 'ghost')
        : button('Sign in with Google', () => cloud.signIn().catch(err => toast(err.message))),
    );

    const r = prefs.reminder;
    section('Email reminder',
      user ? toggle('Email me when I have not practised', r.on, on => { cloud.setReminder({ on }); again(); })
        : h('p', { class: 'note' }, 'Sign in to get reminders.'),
      user && r.on ? h('div', null,
        select('Around', String(r.hour), Array.from({ length: 24 }, (_, i) => [String(i), `${String(i).padStart(2, '0')}:00`]), v => cloud.setReminder({ hour: Number(v) })),
        h('div', { class: 'chips days' }, DAYS.map((d, i) => h('button', {
          type: 'button', class: 'chip' + (r.days.includes(i) ? ' on' : ''), 'aria-pressed': String(r.days.includes(i)),
          onclick: () => {
            const now = state.prefs().reminder;
            cloud.setReminder({ days: now.days.includes(i) ? now.days.filter(x => x !== i) : [...now.days, i] });
            again();
          },
        }, d.slice(0, 2))))) : null,
    );

    section('AI feedback',
      toggle('Let me ask AI for comments', !!prefs.ai, on => { set({ ai: on }); again(); },
        'By switching this on you confirm that you are 18 or older and not in the European Economic Area, Switzerland or the United Kingdom. '
        + 'What you send to the AI (your sentence or recording) may be used by Google to improve its products and may be read by people. Do not include personal details.'),
      prefs.ai ? h('p', { class: 'note' }, ai.blockedBy() || `${ai.remaining()} requests left today.`) : h('p', { class: 'note' }, 'The course is complete without it. AI never grades your progress.'),
    );
  }

  section('Your data',
    button('Save a copy of my progress', saveCopy, 'ghost'),
    ...restoreCopy(again),
    button('Check my level again', () => {
      const at = srs.currentUnit();
      if (at && session.startWith([{ kind: 'leap', title: 'Skip ahead', steps: leapSteps(at.order, 4) }])) go('sitting');
      else toast('Nothing left to skip');
    }, 'ghost'),
    button('Delete everything', async () => {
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

  const owner = h('div');
  main.append(owner);
  cloud.isOwner().then(yes => { if (yes) owner.append(h('a', { class: 'btn ghost', href: './admin.html' }, 'Owner page')); });

  main.append(h('p', { class: 'small center' },
    h('button', { type: 'button', class: 'link', onclick: () => go('about') }, 'Privacy and credits'),
    ` · version ${VERSION}`));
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
    h('button', { type: 'button', class: 'link', onclick: () => go(state.profile()?.onboarded ? 'settings' : 'welcome') }, '← Back'),
    h('h1', null, 'Privacy'),
    h('p', null, 'Without an account, your progress stays on your phone and nothing about you is sent to us or to Google. The app itself comes from GitHub, and stroke-order drawings from the jsDelivr network, which see your address as any website does.'),
    h('p', null, 'If you sign in with Google, these are stored on Google’s Firebase service: your name and email address, your settings, your progress and study time, the memory hooks you write and texts you paste in, error reports from the app and mistakes you report in the course. The person running this copy of the app can see your name, email, study time, place in the course and reports, and could read stored progress and texts in the database.'),
    h('p', null, 'Recordings stay on your phone unless you ask for them to be checked: by your phone’s own speech recognition (if you say yes to it, which sends your voice to Apple or Google), or by the button asking AI to listen. This app does not store them.'),
    h('p', null, 'Reading aloud uses your phone’s voices, and some of those work through their maker’s servers.'),
    h('p', null, 'Reminder emails are sent only if you switch them on, and each one has a link that stops them.'),
    h('p', null, 'When you sign in, the site is protected by reCAPTCHA: Google’s ',
      h('a', { href: 'https://policies.google.com/privacy', rel: 'noopener' }, 'Privacy Policy'), ' and ',
      h('a', { href: 'https://policies.google.com/terms', rel: 'noopener' }, 'Terms of Service'), ' apply.'),
    h('p', null, 'You can save a copy of your data or delete all of it in Settings. Questions: open an issue on ',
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
  ));
}
