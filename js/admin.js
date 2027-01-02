// The owner page: who is learning, what breaks, how much of the free allowance is used, and
// the few switches that apply to everyone. The database rules decide who may read this; the
// page itself holds no secret.

import { h, clear, toast, dayKey, DAY } from './util.js';
import * as cloud from './cloud.js';
import * as content from './content.js';
import { DEFAULTS } from './ai.js';
import { plain } from './kana.js';
import { topbar } from './ui.js';
import { firebaseConfig } from './config.js';

const root = document.getElementById('app');
const USERS_SHOWN = 500;
// Many, so that a run of one kind (AI failures, say) does not push the others out of view.
const EVENTS_SHOWN = 300;
// Free plan allowance per day, and what one active learner writes on a normal day.
const FREE_WRITES = 20000;
// Measured for half an hour of practice, rounded up.
const WRITES_PER_LEARNER = 100;

const page = (...kids) => clear(root).append(h('div', null, topbar('Owner page', () => { location.href = './#settings'; }), ...kids));
const card = (title, ...kids) => h('section', { class: 'card' }, h('h2', null, title), ...kids);
const stat = (value, label) => h('div', { class: 'stat' }, h('strong', null, String(value)), h('small', null, label));
const table = (head, rows) => h('div', { class: 'scroll' }, h('table', null,
  h('thead', null, h('tr', null, head.map(t => h('th', null, t)))),
  h('tbody', null, rows.map(cells => h('tr', null, cells.map(c => h('td', { class: typeof c === 'number' ? 'num' : '' }, c)))))));

const date = t => (t ? dayKey(t) : '');
const millis = at => at?.toMillis?.() ?? 0;

function parse(json) {
  try {
    return JSON.parse(json) ?? {};
  } catch {
    return { text: String(json) };
  }
}

function itemName(id) {
  const it = content.course.items?.get(id);
  return it ? `${plain(it.jp)} (${it.type === 'kana' ? it.romaji : it.en})` : id;
}

async function overview() {
  const { store, F } = cloud.firestore();
  const users = F.collection(store, 'users');
  const [total, snap] = await Promise.all([
    F.getCountFromServer(users),
    F.getDocs(F.query(users, F.orderBy('lastActive', 'desc'), F.limit(USERS_SHOWN))),
  ]);
  const run = await F.getDoc(F.doc(store, 'status', 'reminders')).catch(() => null);
  return { total: total.data().count, people: snap.docs.map(d => ({ uid: d.id, ...d.data() })), reminders: run?.data() };
}

async function events() {
  const { store, F } = cloud.firestore();
  const snap = await F.getDocs(F.query(F.collection(store, 'events'), F.orderBy('at', 'desc'), F.limit(EVENTS_SHOWN)));
  return snap.docs.map(d => ({ id: d.id, ref: d.ref, ...d.data(), body: parse(d.data().data) }));
}

async function aiUse() {
  const days = Array.from({ length: 14 }, (_, i) => dayKey(Date.now() - i * DAY));
  return Promise.all(days.map(async day => ({
    day,
    calls: await cloud.usage('ai-' + day),
    failed: await cloud.usage('aifail-' + day),
  })));
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ago = t => {
  const days = Math.round((new Date(dayKey()).getTime() - new Date(dayKey(t)).getTime()) / DAY);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 30 ? `${days} days ago` : date(t);
};

/** One learner: a line that opens on everything the app records about them for this page. */
function learnerRow(p) {
  const unit = content.unitById(p.unit);
  const r = p.reminder;
  const facts = [
    ['Email', p.email],
    ['Joined', date(p.createdAt)],
    ['Last seen', date(p.lastActive)],
    ['Last studied', p.lastStudyDay || 'not yet'],
    ['Study time', `${p.minutes7 ?? 0} min this week, ${p.minutesTotal ?? 0} min in all, on ${p.activeDays ?? 0} days`],
    ['Where', unit ? `Stage ${p.stage}, ${unit.title}` : `Stage ${p.stage}`],
    ['In review', `${p.cards ?? 0} cards`],
    ['Finds hard', (p.weak ?? []).map(itemName).join(', ') || 'nothing yet'],
    ['Reminders', r?.on ? `${String(r.hour ?? 0).padStart(2, '0')}:00, ${r.days?.length === 7 ? 'every day' : (r.days ?? []).map(d => DAY_NAMES[d]).join(', ')}` : 'off'],
    ['Holiday', p.holiday ? 'yes' : 'no'],
    ['Time zone', p.timeZone],
    ['App version', p.version],
  ];
  return h('details', { class: 'item more learner' },
    h('summary', null,
      h('span', { class: 'grow' }, p.name || p.email, h('small', null, `Seen ${ago(p.lastActive)}`)),
      h('span', { class: 'count' }, `${p.minutes7 ?? 0} min this week`)),
    h('dl', null, facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v ?? '')])));
}

function learnerCards({ total, people, reminders }) {
  const now = Date.now();
  const active = days => people.filter(p => now - p.lastActive < days * DAY).length;
  const joined = days => people.filter(p => now - p.createdAt < days * DAY).length;
  const week = people.filter(p => now - p.lastActive < 7 * DAY).reduce((s, p) => s + (p.minutes7 ?? 0), 0);
  // Of those who joined two to six weeks ago, how many still come.
  const settled = people.filter(p => now - p.createdAt > 14 * DAY && now - p.createdAt < 42 * DAY);
  const stayed = settled.filter(p => now - p.lastActive < 7 * DAY).length;
  const late = reminders?.at && now - reminders.at > 3 * 3600000;
  const daily = active(1);
  const capacity = Math.floor(FREE_WRITES / WRITES_PER_LEARNER);

  const stages = new Map();
  people.forEach(p => stages.set(p.stage, (stages.get(p.stage) ?? 0) + 1));
  const weak = new Map();
  people.forEach(p => (p.weak ?? []).forEach(id => weak.set(id, (weak.get(id) ?? 0) + 1)));

  return [
    h('section', null, h('h2', null, 'Learners'),
      h('p', { class: 'note' }, people.length ? 'Tap one to see more. What they wrote, pasted or recorded is not shown here.' : 'Nobody has signed in yet.'),
      people.length ? h('div', { class: 'group' }, people.map(learnerRow)) : null),
    card('Growth',
      h('div', { class: 'stats' },
        stat(total, 'learners'), stat(joined(7), 'joined this week'), stat(joined(30), 'joined this month')),
      h('div', { class: 'stats' },
        stat(daily, 'active today'), stat(active(7), 'active this week'), stat(active(30), 'active this month')),
      h('div', { class: 'stats' },
        stat(Math.round(week / 60), 'hours studied this week'),
        stat(people.filter(p => p.reminder?.on).length, 'use reminders'),
        stat(people.filter(p => p.holiday).length, 'on holiday')),
      h('p', null, settled.length ? `Of ${settled.length} who joined two to six weeks ago, ${stayed} practised this week.` : 'Nobody joined two to six weeks ago, so it is too early to say who stays.'),
      h('p', { class: 'note' }, 'People who study without an account are not counted: nothing is sent about them.'),
      total > people.length ? h('p', { class: 'note' }, `Figures other than the total cover the ${people.length} most recent learners.`) : null,
    ),
    card('Reminder emails', late ? h('p', { class: 'warn' }, 'The reminder script runs every hour and has gone quiet. Open it at script.google.com and look at its executions.') : null, h('p', null, reminders?.at
      ? `Last run ${new Date(reminders.at).toLocaleString()}. Sent that day: ${reminders.sent}. Not sent: ${reminders.skipped}.`
      : 'The reminder script has not reported yet.')),
    card('Room left on the free plan',
      h('p', null, `About ${capacity} signed-in learners practising half an hour a day fit the free database allowance. Today: ${daily}.`),
      h('p', null, h('a', { href: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/usage`, rel: 'noopener', target: '_blank' }, 'Actual use, in the Firebase console')),
      h('progress', { max: capacity, value: Math.min(daily, capacity) }),
      daily > capacity * 0.6 ? h('p', { class: 'warn' }, 'Getting close. Beyond the limit, syncing pauses until the next day. Learners keep working on their phones.') : null,
    ),
    card('Where learners are',
      table(['Stage', 'Learners'], [...stages].sort((a, b) => a[0] - b[0]).map(([stage, n]) => [`Stage ${stage}`, n]))),
    card('Hardest items',
      h('p', { class: 'note' }, 'Items that many learners are struggling with may need a better explanation.'),
      table(['Item', 'Learners'], [...weak].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([id, n]) => [itemName(id), n]))),
  ];
}

function eventCard(title, note, list, columns, cells) {
  const section = card(title, h('p', { class: 'note' }, note));
  if (!list.length) {
    section.append(h('p', null, 'Nothing.'));
    return section;
  }
  const { F } = cloud.firestore();
  section.append(table([...columns, ''], list.map(e => {
    const remove = h('button', {
      type: 'button', class: 'link small', onclick: async () => {
        if (!confirm('Delete this report?')) return;
        try {
          await F.deleteDoc(e.ref);
          remove.closest('tr').remove();
        } catch {
          toast('Could not remove it');
        }
      },
    }, 'Done');
    return [...cells(e), remove];
  })));
  return section;
}

const WRONG = { japanese: 'The Japanese is odd', english: 'The translation is wrong' };

function eventCards(list) {
  const of = kind => list.filter(e => e.kind === kind);
  return [
    eventCard('Mistakes reported in the course', 'Sentences said to be odd or wrongly translated come up less for everyone signed in, by the next day, and more so when several learners or advanced ones say it. Deleting a report ends its effect.', of('content'),
      ['When', 'Where', 'What is wrong', 'Stage'],
      e => [date(millis(e.at)), itemName(String(e.body.target ?? '')).replace(/^sentence:/, ''),
        [WRONG[e.body.why], e.body.en, e.body.text].filter(Boolean).join(': '), String(e.body.stage ?? '')]),
    eventCard('App errors', 'Crashes caught on learners’ phones.', of('error'),
      ['When', 'Error', 'Place', 'Version', 'Device'],
      e => [date(millis(e.at)), String(e.body.message ?? ''), String(e.body.where ?? ''), String(e.body.version ?? ''), String(e.body.agent ?? '')]),
    eventCard('AI failures', 'When a model stops answering, edit the model list below.', of('ai'),
      ['When', 'Message'],
      e => [date(millis(e.at)), String(e.body.message ?? '')]),
  ];
}

function aiCard(days) {
  const failing = days.slice(0, 3).reduce((s, d) => s + d.failed, 0);
  return card('AI use',
    failing > 5 ? h('p', { class: 'warn' }, 'Several failures lately. A model may have been renamed or a limit lowered.') : null,
    table(['Day', 'Requests', 'Failed'], days.map(d => [d.day, d.calls, d.failed])));
}

async function settingsCard() {
  const { store, F } = cloud.firestore();
  const ref = F.doc(store, 'config', 'app');
  const snap = await F.getDoc(ref);
  const saved = snap.exists() ? snap.data() : {};
  const ai = { ...DEFAULTS, ...(saved.ai ?? {}) };

  const enabled = h('input', { type: 'checkbox', checked: ai.enabled });
  const models = h('input', { type: 'text', value: ai.models.join(', ') });
  const perUser = h('input', { type: 'number', min: 0, max: 1000, value: ai.perUser });
  const global = h('input', { type: 'number', min: 0, max: 100000, value: ai.global });
  const banner = h('input', { type: 'text', maxLength: 300, value: saved.banner ?? '' });
  const field = (label, input) => h('label', { class: 'field' }, h('span', null, label), input);

  return card('Settings for everyone',
    field('AI is on', enabled),
    field('Models, best first', models),
    field('AI requests per learner per day', perUser),
    field('AI requests in all per day', global),
    field('Message shown to signed-in learners', banner),
    h('p', { class: 'note' }, 'Phones pick up changes the next time the app is opened.'),
    h('button', {
      type: 'button', class: 'btn', onclick: async () => {
        const names = models.value.split(',').map(s => s.trim()).filter(Boolean);
        if (!names.length) return toast('List at least one model');
        try {
          await F.setDoc(ref, {
            ai: {
              enabled: enabled.checked,
              models: names,
              perUser: Math.max(0, Number(perUser.value) || 0),
              global: Math.max(0, Number(global.value) || 0),
            },
            banner: banner.value.trim(),
          }, { merge: true }); // what the script wrote beside these stays
          toast('Saved');
        } catch {
          toast('Saving did not work');
        }
      },
    }, 'Save'));
}

async function render(user) {
  if (!user) {
    return page(h('p', null, 'Sign in with the account that runs this copy of Michi.'),
      h('button', { type: 'button', class: 'btn', onclick: () => cloud.signIn().catch(err => toast(err.message)) }, 'Sign in with Google'));
  }
  const out = h('button', { type: 'button', class: 'btn ghost', onclick: () => cloud.signOut() }, 'Sign out');
  if (!(await cloud.isOwner())) {
    return page(
      h('p', null, `Signed in as ${user.email}. This account is not the owner.`),
      h('p', null, 'To make it the owner, add a document to the “admins” collection in the Firebase console, named:'),
      h('p', null, h('code', null, user.uid)),
      out);
  }
  page(h('p', null, 'Loading…'));
  const part = async (title, build) => {
    try {
      return await build();
    } catch (err) {
      console.warn(title, err);
      return [card(title, h('p', { class: 'warn' }, 'Could not load this part.'))];
    }
  };
  const parts = await Promise.all([
    part('Learners', async () => learnerCards(await overview())),
    part('Reports', async () => eventCards(await events())),
    part('AI use', async () => [aiCard(await aiUse())]),
    part('Settings for everyone', async () => [await settingsCard()]),
  ]);
  page(...parts.flat(), out);
}

async function boot() {
  if (!cloud.configured()) return page(h('p', null, 'This copy of the app has no online services set up.'));
  const returning = cloud.takeReturn();
  await content.load().catch(err => console.warn('Course', err));
  cloud.onUser(render);
  if (!(await cloud.start({ learner: false }))) return page(h('p', null, 'The online service could not be reached.'));
  if (returning) await cloud.finishSignIn().catch(err => toast(err.message));
}

boot();
