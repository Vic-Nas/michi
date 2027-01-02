// Two pages to read: what happens to the learner's data, and whose work the course stands on.

import { h, clear } from '../util.js';
import * as state from '../state.js';
import { topbar } from '../ui.js';

const link = (href, text) => h('a', { href, rel: 'noopener' }, text);
const back = go => go(state.profile()?.onboarded ? 'settings' : 'welcome');

/** A heading and what it covers, as one block. */
const part = (title, ...kids) => h('section', { class: 'card part' }, h('h2', null, title), ...kids);
const points = (...list) => h('ul', null, list.map(x => h('li', null, x)));

export function showPrivacy(root, { go }) {
  clear(root).append(h('div', { class: 'reading-page' },
    topbar('Privacy', () => back(go)),
    h('p', { class: 'lead' }, 'You can learn with Michi without an account, and then your progress stays on your phone. There are no ads.'),
    part('Without an account',
      h('p', null, 'Your progress stays on your phone and nothing about you is sent to us or to Google.'),
      h('p', null, 'The app itself comes from GitHub, which sees your address as any website does. If you choose the sound check, its model comes from Hugging Face and the program that runs it from the jsDelivr network, which see it too, but never your voice.')),
    part('If you sign in with Google',
      h('p', null, 'These are stored on Google’s Firebase service:'),
      points('your name and email address', 'your settings, progress and study time', 'the memory hooks you write and the texts you paste in', 'error reports from the app, and mistakes you report in the course'),
      h('p', null, 'The person running this copy of the app can see your name, email, study time, place in the course and reports, and could read stored progress and texts in the database.'),
      h('p', null, 'Reported sentences are counted, without your name, so that they come up less for everyone.'),
      h('p', null, 'The site is then protected by reCAPTCHA: Google’s ', link('https://policies.google.com/privacy', 'Privacy Policy'), ' and ',
        link('https://policies.google.com/terms', 'Terms of Service'), ' apply.')),
    part('Your voice',
      h('p', null, 'Recordings stay on your phone unless you ask for them to be checked elsewhere:'),
      points('by your phone’s own speech recognition, if you say yes to it, which sends your voice to Apple or Google', 'by the button asking AI to listen'),
      h('p', null, 'This app does not store them. Reading aloud uses your phone’s voices, and some of those work through their maker’s servers.')),
    part('AI comments',
      h('p', null, 'Off until you switch them on. What you then send, a sentence or a recording, may be used by Google to improve its products and may be read by people.')),
    part('Emails',
      h('p', null, 'Reminders are sent only if you switch them on, and each one has a link that stops them.')),
    part('Deleting everything',
      h('p', null, 'In Settings, under Account. It removes your progress from the phone and, if you signed in, your account and everything stored with it.'),
      h('p', null, 'Questions: open an issue on ', link('https://github.com/Vic-Nas/michi', 'the project page'), '.')),
  ));
}

const BY_SA_4 = () => link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0');
const EDRDG = text => link('https://www.edrdg.org/edrdg/licence.html', text);

export function showCredits(root, { go }) {
  clear(root).append(h('div', { class: 'reading-page' },
    topbar('Credits', () => back(go)),
    h('p', { class: 'lead' }, 'The lessons of stages 0 to 2 and the stories of every stage were written for Michi. The rest stands on the open work of others.'),
    part('Words, kanji, grammar and sentences',
      h('p', null, 'Stages 3 to 6 are data from ', link('https://github.com/evanclan/OpenJLPT', 'OpenJLPT'), ' (', BY_SA_4(), '), which uses JMdict and KANJIDIC2 (', EDRDG('EDRDG'),
        '), Jonathan Waller’s JLPT lists, and ', link('https://tatoeba.org', 'Tatoeba'), ' sentences (CC BY 2.0 FR). It was filtered and rearranged.')),
    part('Dictionary',
      h('p', null, link('https://www.edrdg.org/jmdict/j_jmdict.html', 'JMdict'), ', property of the Electronic Dictionary Research and Development Group, used under its ', EDRDG('licence'), ' (CC BY-SA 4.0) and shortened.')),
    part('Order of words',
      h('p', null, 'By use, with the frequency lists of ', link('https://jiten.moe', 'Jiten'), ', made from anime, dramas and other Japanese works (', BY_SA_4(), ').')),
    part('Handwriting',
      h('p', null, 'Stroke order data: ', link('https://kanjivg.tagaini.net', 'KanjiVG'), ', © Ulrich Apel, ', link('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0'), '.')),
    part('Speech',
      h('p', null, 'Where the pitch falls in each word comes from ', link('https://github.com/mifunetoshiro/kanjium', 'Kanjium'), ' by Uros O. (CC BY-SA 4.0).'),
      h('p', null, 'The sound check uses ', link('https://huggingface.co/prj-beatrice/japanese-hubert-base-phoneme-ctc', 'a Japanese speech model'), ' by prj-beatrice (Apache License 2.0).')),
    part('Memory',
      h('p', null, 'Scheduling follows FSRS by Jarrett Ye and the open spaced repetition community.')),
  ));
}
