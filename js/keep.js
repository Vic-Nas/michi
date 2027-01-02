// One question at the right moment instead of a setting to be found: keep the progress, or be
// reminded. Reminders are offered once. Losing everything matters more, so that one comes back,
// two weeks later at the earliest.

import { h, toast } from './util.js';
import * as state from './state.js';
import * as cloud from './cloud.js';
import * as db from './db.js';
import { button, googleButton } from './ui.js';
import { DAY } from './util.js';

const AGAIN = 14 * DAY;

export function keepCard(host) {
  if (!cloud.configured()) return;
  const user = cloud.currentUser();
  if (user && state.prefs().reminder.on) return;
  const key = user ? 'asked-reminder' : 'asked-keep';
  db.get(key).then(seen => {
    if (seen && (user || Date.now() - Number(seen) < AGAIN)) return;
    const card = h('div', { class: 'card' });
    const answered = () => { db.set(key, Date.now()); card.remove(); };
    if (user) {
      const hour = h('select', { class: 'picker', 'aria-label': 'Hour of the reminder' },
        Array.from({ length: 24 }, (_, i) => h('option', { value: String(i) }, `${String(i).padStart(2, '0')}:00`)));
      hour.value = String(state.prefs().reminder.hour);
      card.append(h('h3', null, 'A nudge on days you miss?'),
        h('p', null, 'An email only when you have not practised, with a one-tap way to stop.'),
        h('label', null, 'Around ', hour),
        button('Yes, email me', () => { cloud.setReminder({ on: true, hour: Number(hour.value), days: state.studyDays() }); toast('Reminders are on'); answered(); }),
        button('No thanks', answered, 'text'));
    } else {
      card.append(h('h3', null, 'Keep your progress'),
        h('p', null, /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone
          ? 'It lives only in this browser, and an iPhone erases what a site saved after about a week without a visit. Signing in keeps it safe.'
          : 'It lives only in this browser, which can clear it. Signing in keeps it safe and allows reminders.'),
        googleButton(() => cloud.signIn().catch(err => toast(err.message))),
        button('Later', answered, 'text'));
    }
    host.append(card);
  });
}
