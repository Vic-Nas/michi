import { h, clear, dayKey, fmtMinutes, DAY } from '../util.js';
import { course } from '../content.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as fluency from '../fluency.js';
import { goalMinutes } from '../director.js';
import { toast } from '../util.js';
import { hanko } from '../art.js';
import { iconButton, jp } from '../ui.js';
import { stamps } from '../stamps.js';

const bar = (label, value, detail) => h('div', { class: 'barrow' },
  h('span', { class: 'label' }, label),
  h('meter', { min: 0, max: 1, low: 0.6, high: 0.85, optimum: 1, value, 'aria-label': label }),
  h('span', { class: 'detail' }, detail));

/** Speed and flow, these two weeks against the two before. */
function fluencySection() {
  const span = from => Array.from({ length: 14 }, (_, i) => state.day(dayKey(Date.now() - (from + i) * DAY)));
  const now = fluency.summary(span(0)), before = fluency.summary(span(14));
  const was = (a, b, digits = 1) => (b === undefined ? '' : ` (was ${b.toFixed(digits)})`);
  const s = now.speaking, r = now.reading;
  return section('Fluency',
    s ? h('div', null,
      h('p', null, 'Speaking: ', h('strong', null, s.level)),
      h('p', { class: 'note' }, `${s.rate.toFixed(1)} sounds a second${was(s.rate, before.speaking?.rate)}, everyday speech is about ${fluency.NATIVE}. `
        + `You start after ${s.start.toFixed(1)} s${was(s.start, before.speaking?.start)}. `
        + `You judged ${Math.round(s.close * 100)}% of ${s.tries} sentences close.`))
      : h('p', { class: 'note' }, 'Record a few spoken sentences and your speed and flow show here.'),
    r ? h('p', { class: 'note' }, `Reading and answering: ${r.perMinute} sounds a minute${was(r.perMinute, before.reading?.perMinute, 0)}.`) : '');
}

const section = (title, ...kids) => h('section', { class: 'card part' }, h('h2', null, title), ...kids);

export function show(root, { go }) {
  const days = state.days();
  const totalMs = days.reduce((s, [, t]) => s + t.ms, 0);
  const met = [...course.items.values()].filter(srs.introduced);
  const count = type => met.filter(i => i.type === type).length;
  const main = h('div', null,
    h('div', { class: 'titlerow' }, h('h1', null, 'Me'),
      iconButton('gear', 'Settings', () => go('settings'))));

  main.append(h('div', { class: 'stats' },
    stat(fmtMinutes(totalMs), 'studied'),
    stat(String(days.filter(([, t]) => t.n > 0).length), 'days'),
    stat(String(count('word')), 'words'),
    stat(String(count('kanji')), 'kanji'),
    stat(String(count('kana')), 'kana'),
    stat(String(count('grammar')), 'grammar'),
  ));

  main.append(section('Stamps', h('div', { class: 'stamps' }, stamps().map(s => h('button', {
    type: 'button', class: s.earned ? '' : 'locked', onclick: () => toast(s.earned ? `Earned: ${s.how}` : `To earn it: ${s.how}`),
  }, hanko(s.mark, s.earned), h('span', null, s.title))))));

  if (!met.length) {
    main.append(h('p', null, 'Your first sitting will start filling this page.'));
    clear(root).append(main);
    return;
  }

  // Minutes over the last two weeks.
  const recent = Array.from({ length: 14 }, (_, i) => {
    const key = dayKey(Date.now() - (13 - i) * DAY);
    return [key, Math.round(state.day(key).ms / 60000)];
  });
  const top = Math.max(1, ...recent.map(r => r[1]));
  main.append(section('Last two weeks', h('div', { class: 'chart', role: 'img', 'aria-label': 'Minutes studied per day' },
    recent.map(([key, m]) => h('div', { class: 'col', title: `${key}: ${m} min` },
      h('span', null, m || ''), h('i', { style: `height:${Math.round(100 * m / top)}%` }), h('b', null, key.slice(8)))))));

  main.append(fluencySection());

  const memory = section('What you would remember today',
    h('p', { class: 'note' }, 'The chance of recalling what you have met. It falls without review, so it is never finished.'));
  main.append(memory);
  course.stages.forEach((stage, n) => {
    const items = course.units.filter(u => u.stage === n).flatMap(u => u.items);
    const seen = items.filter(srs.introduced);
    if (!seen.length) return;
    const mastery = seen.reduce((s, i) => s + srs.mastery(i), 0) / seen.length;
    memory.append(bar(`Stage ${n}`, mastery, `${Math.round(mastery * 100)}% · met ${seen.length} of ${items.length}`));
  });

  const skills = section('By skill');
  main.append(skills);
  for (const [skill, s] of Object.entries(srs.skillSummary())) {
    skills.append(bar(srs.SKILL_NAMES[skill] ?? skill, s.recall, `${Math.round(s.recall * 100)}% of ${s.n}`));
  }

  // Reviews coming up.
  const coming = Array(7).fill(0);
  for (const [, c] of state.allCards()) {
    const in_ = Math.max(0, Math.floor((c.due - Date.now()) / DAY));
    if (in_ < 7) coming[in_]++;
  }
  // Told as time, never as a pile of cards owed.
  const today = Math.min(Math.ceil(coming[0] * 11 / 60), Math.round(goalMinutes(state.prefs()) * 0.8));
  main.append(section('Review waiting', h('p', null, coming[0] ? `About ${today || 1} minute${today > 1 ? 's' : ''} of today.` : 'Nothing is waiting today.')));

  const weak = srs.weakest(10);
  if (weak.length) {
    main.append(section('Slipping most', h('ul', { class: 'items' }, weak.map(w => h('li', null,
      h('span', { class: 'itemjp' }, jp(w.item.jp, { ruby: 'always' })),
      h('span', { class: 'grow' }, w.item.type === 'kana' ? w.item.romaji : w.item.en),
      h('small', null, srs.SKILL_NAMES[w.skill]))))));
  }

  // Pace from the learner's own data, with no promised date.
  const lately = days.filter(([k]) => k >= dayKey(Date.now() - 29 * DAY));
  const hours = totalMs / 3600000;
  if (hours >= 3 && met.length > 50) {
    const perDay = lately.reduce((s, [, t]) => s + t.ms, 0) / 60000 / 30;
    const rate = met.length / hours;
    const left = course.items.size - met.length;
    main.append(section('Your pace', h('p', null,
      `You meet about ${Math.round(rate)} new things per hour of study and have averaged ${Math.round(perDay)} minutes a day over 30 days. `
      + (perDay >= 5 && left > 0
        ? `At that pace, meeting the ${left} things still ahead in the course would take about ${Math.ceil(left / rate / (perDay / 60) / 30)} months. Keeping them is what takes longer.`
        : 'Keep going to see an estimate.'))));
  }
  clear(root).append(main);
}

const stat = (value, label) => h('div', { class: 'stat' }, h('strong', null, value), h('span', null, label));
