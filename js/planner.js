// Turns the time a learner has into a sitting: blocks of a few minutes that change activity,
// balanced over the four strands (input, output, deliberate study, fluency).
//
// A plan is plain data (a list of steps), so a sitting can be stopped and resumed exactly.

import { course, item as itemById } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import { shuffle, rng, hash, DAY } from './util.js';
import { canSpeak } from './audio.js';

const mute = prefs => prefs.silent || !canSpeak();

export const SECONDS = {
  note: 30, intro: 18, choose: 8, type: 14, draw: 25, match: 30, build: 22, make: 35,
  dictate: 22, story: 180, shadow: 35, talk: 45, speed: 75, freewrite: 150, done: 0, verdict: 0,
};

// Share of the sitting each kind of activity aims for, by the learner's chosen focus.
const SHARES = {
  balanced: { review: 0.28, input: 0.22, write: 0.14, speak: 0.14, speed: 0.06 },
  input: { review: 0.28, input: 0.36, write: 0.08, speak: 0.08, speed: 0.05 },
  speaking: { review: 0.26, input: 0.18, write: 0.08, speak: 0.28, speed: 0.06 },
  writing: { review: 0.26, input: 0.18, write: 0.28, speak: 0.08, speed: 0.06 },
};

const FORMATS = {
  kana: { see: ['choose', 'type'], hear: ['choose'], write: ['draw'] },
  word: { mean: ['choose', 'choose', 'type-en'], hear: ['choose', 'dictate'], say: ['choose', 'type'] },
  kanji: { mean: ['choose'], read: ['choose', 'type'], write: ['draw'] },
  grammar: { pick: ['choose'], build: ['build'], make: ['make'] },
};

/** Choose how to ask a card: never the way it was asked last time, harder once it is older. */
export function formatFor(it, skill, prefs, random) {
  const card = srs.cardOf(it, skill);
  let options = FORMATS[it.type][skill].map(f => (f === 'type-en' ? 'choose' : f));
  if ((card?.n ?? 0) < 2 && options.includes('choose')) return 'choose';
  if (mute(prefs)) options = options.filter(f => f !== 'dictate');
  const fresh = options.filter(f => f !== card?.f);
  const pool = fresh.length ? fresh : options;
  return pool[Math.floor(random() * pool.length)];
}

const seconds = steps => steps.reduce((sum, s) => sum + (SECONDS[s.f] ?? 15), 0);
const block = (kind, title, steps) => ({ kind, title, steps });

function cardSteps(cards, prefs, random) {
  return cards.map(c => {
    const it = itemById(c.item);
    const step = { f: formatFor(it, c.skill, prefs, random), item: c.item, skill: c.skill, seed: hash(c.item + c.skill + random()) };
    // Move on to another example each time a sentence skill comes back.
    if (c.skill === 'build' || c.skill === 'make') step.n = srs.cardOf(it, c.skill)?.n ?? 0;
    return step;
  });
}

/** Teaching steps for one lesson: show a few things, ask them at once, then write and mix. */
export function lessonSteps(lesson, prefs = state.prefs()) {
  const steps = [];
  const random = rng(hash(lesson.id));
  if (lesson.notes.length) steps.push({ f: 'note', lesson: lesson.id });
  const plainItems = lesson.items.filter(i => i.type !== 'grammar');
  for (let i = 0; i < plainItems.length; i += 3) {
    const group = plainItems.slice(i, i + 3);
    for (const it of group) {
      steps.push({ f: 'intro', item: it.id });
      // Trace new characters straight away, with the model showing.
      if ((it.type === 'kana' || it.type === 'kanji') && it.jp.length === 1 && !prefs.noDraw) {
        steps.push({ f: 'draw', item: it.id, skill: 'write', trace: true, seed: hash(it.id) });
      }
    }
    for (const it of shuffle(group, random)) {
      steps.push({ f: 'choose', item: it.id, skill: srs.SKILLS[it.type][0], seed: hash(it.id + 'q') });
    }
  }
  for (const it of lesson.items.filter(i => i.type === 'grammar')) {
    steps.push({ f: 'intro', item: it.id });
    for (let n = 0; n < srs.pickCount(it); n++) steps.push({ f: 'choose', item: it.id, skill: 'pick', n, seed: hash(it.id + n) });
    (it.build ?? []).slice(0, 2).forEach((_, n) => steps.push({ f: 'build', item: it.id, skill: 'build', n, seed: hash(it.id + 'b' + n) }));
    if (it.make?.length) steps.push({ f: 'make', item: it.id, skill: 'make', n: 0, seed: hash(it.id + 'm') });
  }
  // A second, mixed pass, with a different way of asking.
  const words = plainItems.filter(i => i.type === 'word');
  if (words.length > 1 && !mute(prefs)) {
    for (const it of shuffle(words, random).slice(0, 4)) {
      steps.push({ f: 'choose', item: it.id, skill: 'hear', seed: hash(it.id + 'h') });
    }
  }
  const kana = plainItems.filter(i => i.type === 'kana');
  if (kana.length > 1 && !mute(prefs)) {
    for (const it of shuffle(kana, random).slice(0, 5)) {
      steps.push({ f: 'choose', item: it.id, skill: 'hear', seed: hash(it.id + 'h') });
    }
  }
  steps.push({ f: 'done', lesson: lesson.id });
  return steps;
}

/** The test that opens the next unit. Only exactly checkable answers. */
export function checkpointSteps(unit, prefs = state.prefs()) {
  const random = rng(hash(unit.id) + Math.floor(Date.now() / DAY));
  const candidates = [];
  for (const it of unit.items) {
    if (it.type === 'grammar') {
      for (let n = 0; n < srs.pickCount(it); n++) candidates.push({ f: 'choose', item: it.id, skill: 'pick', n });
      continue;
    }
    candidates.push({ f: 'choose', item: it.id, skill: srs.SKILLS[it.type][0] });
    if (it.type === 'kana') {
      candidates.push({ f: 'type', item: it.id, skill: 'see' });
      if (!mute(prefs)) candidates.push({ f: 'choose', item: it.id, skill: 'hear' });
    }
    if (it.type === 'word') candidates.push({ f: 'choose', item: it.id, skill: 'say' });
    if (it.type === 'kanji') candidates.push({ f: 'choose', item: it.id, skill: 'read' });
  }
  const count = Math.min(20, candidates.length);
  return [
    ...shuffle(candidates, random).slice(0, count).map(s => ({ ...s, check: true, seed: Math.floor(random() * 1e9) })),
    { f: 'verdict', unit: unit.id },
  ];
}

/** Mixed questions on what was just taught, in other directions than the first time. */
function drillSteps(lessons, prefs, count, random) {
  const pool = [];
  for (const it of lessons.flatMap(l => l.items)) {
    const add = (f, skill, extra) => pool.push({ f, item: it.id, skill, ...extra, seed: Math.floor(random() * 1e9) });
    if (it.type === 'grammar') {
      for (let n = 0; n < srs.pickCount(it); n++) add('choose', 'pick', { n });
      (it.build ?? []).forEach((_, n) => add('build', 'build', { n }));
      continue;
    }
    if (it.type === 'kana') {
      add('type', 'see');
      if (!prefs.noDraw && it.jp.length === 1) add('draw', 'write');
      if (!mute(prefs)) add('choose', 'hear');
    } else if (it.type === 'word') {
      add('choose', 'say');
      add('choose', 'mean');
    } else {
      add('choose', 'read');
      if (!prefs.noDraw) add('draw', 'write');
    }
  }
  return shuffle(pool, random).slice(0, count);
}

const unitsTouched = () => course.units.filter(u => u.lessonIds.some(l => state.lessonDone(l)));

/** The story heard or read longest ago among units already begun. */
function pickStory() {
  const done = unitsTouched().filter(u => u.story && u.lessonIds.every(l => state.lessonDone(l)));
  if (!done.length) return null;
  return done.sort((a, b) => state.lastSeen('story:' + a.id) - state.lastSeen('story:' + b.id) || b.order - a.order)[0];
}

function dictationSteps(count, random) {
  const lines = unitsTouched()
    .filter(u => u.story && u.lessonIds.every(l => state.lessonDone(l)))
    .flatMap(u => u.story.lines.map((line, n) => ({ unit: u.id, n })));
  return shuffle(lines, random).slice(0, count).map(l => ({ f: 'dictate', unit: l.unit, n: l.n, seed: Math.floor(random() * 1e9) }));
}

function writingSteps(budget, prefs, random) {
  const steps = [];
  const units = unitsTouched();
  const grammar = [...course.items.values()].filter(i => i.type === 'grammar' && srs.introduced(i) && i.make?.length);
  const characters = [...course.items.values()].filter(i => (i.type === 'kana' || i.type === 'kanji') && i.jp.length === 1 && srs.introduced(i));
  for (const it of shuffle(grammar, random).slice(0, 3)) {
    steps.push({ f: 'make', item: it.id, skill: 'make', n: Math.floor(random() * it.make.length), seed: Math.floor(random() * 1e9) });
  }
  if (!prefs.noDraw) {
    // Weakest characters first.
    const order = characters.sort((a, b) => srs.mastery(a) - srs.mastery(b));
    for (const it of order.slice(0, 12)) {
      if (seconds(steps) >= budget) break;
      steps.push({ f: 'draw', item: it.id, skill: 'write', seed: Math.floor(random() * 1e9) });
    }
  }
  const prompts = units.filter(u => u.prompt && u.lessonIds.every(l => state.lessonDone(l)));
  if (prompts.length && budget >= 240) {
    const u = prompts.sort((a, b) => state.lastSeen('write:' + a.id) - state.lastSeen('write:' + b.id) || b.order - a.order)[0];
    steps.push({ f: 'freewrite', unit: u.id });
  }
  return steps;
}

function speakingSteps(budget, prefs, random) {
  if (prefs.quiet) return [];
  const units = unitsTouched();
  const lines = units.filter(u => u.story && u.lessonIds.every(l => state.lessonDone(l)))
    .flatMap(u => u.story.lines.map((_, n) => ({ f: 'shadow', unit: u.id, n })));
  const talks = units.flatMap(u => (u.talk ?? []).map((_, n) => ({ f: 'talk', unit: u.id, n })))
    .filter(t => state.lessonDone(course.units.find(u => u.id === t.unit).lessonIds.at(-1)));
  const words = [...course.items.values()].filter(i => i.type === 'word' && srs.introduced(i))
    .map(i => ({ f: 'shadow', item: i.id }));
  const pool = [...shuffle(talks, random).slice(0, 4), ...shuffle(lines, random).slice(0, 6)];
  if (pool.length < 4) pool.push(...shuffle(words, random).slice(0, 5));
  const steps = [];
  for (const s of shuffle(pool, random)) {
    if (seconds(steps) >= budget) break;
    steps.push({ ...s, seed: Math.floor(random() * 1e9) });
  }
  return steps;
}

/** Days since the last day with study before today, or 0 for a new learner. */
export function gapDays(now = Date.now()) {
  const past = state.days().filter(([, t]) => t.n > 0).map(([k]) => k);
  if (!past.length) return 0;
  const [y, m, d] = past.at(-1).split('-').map(Number);
  return Math.floor((now - new Date(y, m - 1, d).getTime()) / DAY);
}

export function plan({ minutes, now = Date.now(), seed = now, prefs = state.prefs() }) {
  const random = rng(seed);
  const budget = Math.max(3, minutes) * 60;
  const shares = SHARES[prefs.focus] ?? SHARES.balanced;
  const { old, fresh } = srs.due(now, prefs);
  const blocks = [];
  let used = 0;
  const add = b => {
    if (!b.steps.length) return;
    blocks.push(b);
    used += seconds(b.steps);
  };

  let pool = [...old, ...fresh.slice(0, Math.max(5, Math.round(minutes / 2)))];
  const backlog = old.length * 11 > budget * 0.6;

  if (gapDays(now) >= 7 && old.length > 15) {
    // After a break, sample across everything to see what held, before anything new.
    const sample = shuffle(old, random).slice(0, 15);
    pool = pool.filter(c => !sample.includes(c));
    add(block('welcome', 'Welcome back: what stuck?', cardSteps(sample, prefs, random)));
  }

  const reviewBudget = budget * (backlog ? 0.65 : shares.review);
  const reviewCount = Math.min(pool.length, Math.floor(reviewBudget / 11));
  const reviews = shuffle(pool.slice(0, reviewCount), random);
  const firstHalf = reviews.length > 24 ? Math.ceil(reviews.length / 2) : reviews.length;
  add(block('review', 'Review', cardSteps(reviews.slice(0, firstHalf), prefs, random)));

  // New material, up to three lessons, unless reviews have piled up.
  const unit = srs.currentUnit();
  const waiting = unit ? unit.lessonIds.filter(l => !state.lessonDone(l)) : [];
  let lessons = 0;
  const taught = [];
  if (!backlog) {
    const room = budget * (blocks.length ? 0.45 : 0.75);
    const most = Math.min(5, Math.max(3, Math.floor(minutes / 8)));
    let spent = 0;
    for (const id of waiting) {
      const lesson = course.lessons.get(id);
      const steps = lessonSteps(lesson, prefs);
      const cost = seconds(steps);
      if (lessons >= most || (lessons && spent + cost > room)) break;
      add(block('lesson', lesson.title, steps));
      taught.push(lesson);
      spent += cost;
      lessons++;
    }
  }
  if (unit && !state.checkpoint(unit.id) && waiting.length === lessons && !backlog
    && (!lessons || budget - used > 240)) {
    add(block('check', `Checkpoint: ${unit.title}`, checkpointSteps(unit, prefs)));
  }

  const story = pickStory();
  if (story) {
    add(block('input', mute(prefs) ? 'Reading' : 'Listening and reading', [{ f: 'story', unit: story.id, listen: !mute(prefs) && random() < 0.6 }]));
    const extra = Math.floor((budget * shares.input - SECONDS.story) / SECONDS.dictate);
    if (extra > 1 && !mute(prefs)) add(block('input', 'Dictation', dictationSteps(Math.min(extra, 10), random)));
  }

  add(block('write', 'Writing', writingSteps(budget * shares.write, prefs, random)));

  if (reviews.length > firstHalf) {
    add(block('review', 'Review, second round', cardSteps(reviews.slice(firstHalf), prefs, random)));
  }

  add(block('speak', 'Speaking', speakingSteps(budget * shares.speak, prefs, random)));

  const known = [...course.items.values()].filter(i => (i.type === 'word' || i.type === 'kana' || i.type === 'kanji') && srs.mastery(i, now) > 0.5);
  if (known.length >= 12 && budget >= 300) {
    add(block('speed', 'Speed round', [{ f: 'speed', seed: Math.floor(random() * 1e9) }]));
  }

  // Time left over: first mix up what was just taught, then the weakest older things.
  if (taught.length && budget - used > 90) {
    const count = Math.floor((budget - used) * 0.8 / 12);
    add(block('practice', 'Mix it up', drillSteps(taught, prefs, count, random)));
  }
  const spare = budget - used;
  if (spare > 90) {
    const weak = [...course.items.values()]
      .filter(i => srs.introduced(i) && i.type !== 'grammar')
      .sort((a, b) => srs.mastery(a, now) - srs.mastery(b, now))
      .slice(0, Math.min(40, Math.floor(spare / 10)));
    const cards = shuffle(weak, random).map(it => {
      const open = srs.openSkills(it).filter(s => srs.possible(s, prefs));
      return { item: it.id, skill: open[Math.floor(random() * open.length)] };
    }).filter(c => c.skill);
    add(block('practice', 'Extra practice', cardSteps(cards, prefs, random)));
  }

  return blocks;
}

export const planSeconds = blocks => blocks.reduce((sum, b) => sum + seconds(b.steps), 0);
