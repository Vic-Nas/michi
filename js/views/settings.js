import { h, clear, toast, dayKey } from '../util.js';
import * as state from '../state.js';
import * as cloud from '../cloud.js';
import * as ai from '../ai.js';
import * as db from '../db.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import { leapSteps } from '../planner.js';
import { voices, speak } from '../audio.js';
import { button, goalChips } from '../ui.js';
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
    toggle('Holiday', !!state.profile()?.holiday, on => state.setProfile({ holiday: on }), 'No reminder emails until you switch it off.'),
  );

  section('How you learn',
    h('p', { class: 'note' }, 'What you want Japanese for. It decides what comes up more often.'),
    goalChips(() => state.prefs().goals, goals => { set({ goals }); again(); }),
    select('Pace of new things', prefs.pace, Object.entries(PACES).map(([k, [label]]) => [k, label]), v => set({ pace: v })),
    toggle('I can’t speak aloud', prefs.quiet, v => set({ quiet: v }), 'Leaves out speaking.'),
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
    select('Appearance', prefs.theme, [['auto', 'Like the phone'], ['light', 'Light'], ['dark', 'Dark']], v => set({ theme: v })),
    select('Text size', String(prefs.textScale), [['0.9', 'Smaller'], ['1', 'Normal'], ['1.15', 'Larger'], ['1.3', 'Largest']], v => set({ textScale: Number(v) })),
  );

  const user = cloud.currentUser();
  if (cloud.configured()) {
    section('Account',
      user
        ? h('p', null, `Signed in as ${user.email ?? user.displayName}. `, cloud.status.error ? 'Sync is not working right now. Your progress is safe on this phone.' : 'Your progress syncs on its own.')
        : h('p', null, 'Sign in to keep your progress safe and continue on any phone.'),
      user ? button('Sign out', () => cloud.signOut().then(again), 'ghost')
        : button('Sign in with Google', () => cloud.signIn().catch(err => toast(err.message))),
    );

    const r = prefs.reminder;
    section('Email reminder',
      user ? toggle('Email me when I have not practised', r.on, on => { set({ reminder: { ...state.prefs().reminder, on } }); again(); })
        : h('p', { class: 'note' }, 'Sign in to get reminders.'),
      user && r.on ? h('div', null,
        select('Around', String(r.hour), Array.from({ length: 24 }, (_, i) => [String(i), `${String(i).padStart(2, '0')}:00`]), v => set({ reminder: { ...state.prefs().reminder, hour: Number(v) } })),
        h('div', { class: 'chips days' }, DAYS.map((d, i) => h('button', {
          type: 'button', class: 'chip' + (r.days.includes(i) ? ' on' : ''), 'aria-pressed': String(r.days.includes(i)),
          onclick: () => {
            const now = state.prefs().reminder;
            set({ reminder: { ...now, days: now.days.includes(i) ? now.days.filter(x => x !== i) : [...now.days, i] } });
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

  const file = h('input', {
    type: 'file', accept: 'application/json', hidden: true, onchange: async () => {
      try {
        state.importAll(JSON.parse(await file.files[0].text()));
        toast('Progress restored');
        again();
      } catch {
        toast('That file could not be read');
      }
    },
  });
  section('Your data',
    button('Save a copy of my progress', () => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(state.exportAll())], { type: 'application/json' }));
      h('a', { href: url, download: `michi-${dayKey()}.json` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }, 'ghost'),
    button('Restore from a copy', () => file.click(), 'ghost'),
    file,
    button('Check my level again', () => {
      const at = srs.currentUnit();
      session.abandon();
      if (at && session.startWith([{ kind: 'leap', title: 'Skip ahead', steps: leapSteps(at.order, 4) }])) go('sitting');
      else toast('Nothing left to skip');
    }, 'ghost'),
    button('Delete everything', async () => {
      const where = user ? 'on this phone and on the server, including your account' : 'on this phone';
      if (!confirm(`Delete all your progress ${where}? This cannot be undone.`)) return;
      try {
        if (user) await cloud.deleteAccount();
        await state.wipe();
        await db.del('outbox');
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

export function showAbout(root, { go }) {
  clear(root).append(h('div', null,
    h('button', { type: 'button', class: 'link', onclick: () => go('settings') }, '← Settings'),
    h('h1', null, 'Privacy'),
    h('p', null, 'Without signing in, everything stays on your phone.'),
    h('p', null, 'If you sign in with Google, these are stored on Google’s Firebase service: your name and email address, your settings, your progress and study time, error reports from the app and mistakes you report in the course. The person running this copy of the app can see your name, email, study time, place in the course and reports, and could read stored progress in the database.'),
    h('p', null, 'Recordings stay on your phone. They leave it only when you press the button asking AI to listen, and are not stored by this app.'),
    h('p', null, 'Reminder emails are sent only if you switch them on.'),
    h('p', null, 'You can save a copy of your data or delete all of it in Settings.'),
    h('p', null, 'Some phones do speech recognition and reading aloud through their maker’s servers.'),
    h('h1', null, 'Credits'),
    h('p', null, 'Stroke order data: ', h('a', { href: 'https://kanjivg.tagaini.net', rel: 'noopener' }, 'KanjiVG'), ', © Ulrich Apel, CC BY-SA 3.0.'),
    h('p', null, 'Memory scheduling follows FSRS by Jarrett Ye and the open spaced repetition community.'),
    h('p', null, 'The lessons of stages 0 to 2 and the stories of every stage were written for Michi.'),
    h('p', null, 'The words, kanji, grammar and example sentences of stages 3 to 6 are data from ', h('a', { href: 'https://github.com/evanclan/OpenJLPT', rel: 'noopener' }, 'OpenJLPT'),
      ' (CC BY-SA 4.0), which uses JMdict and KANJIDIC2 (EDRDG), Jonathan Waller’s JLPT lists, and ',
      h('a', { href: 'https://tatoeba.org', rel: 'noopener' }, 'Tatoeba'), ' sentences (CC BY 2.0 FR). It was filtered and rearranged.'),
  ));
}
