// Builds the steps of an activity: a lesson, a round of reviews, a checkpoint, and so on.
// Which activity comes next is decided in director.js.
//
// A plan is plain data (a list of steps), so a sitting can be stopped and resumed exactly.

import { course, item as itemById, unitById } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import * as model from './model.js';
import * as sentences from './sentences.js';
import * as maker from './maker.js';
import * as doubts from './doubts.js';
import * as pitch from './pitch.js';
import { reading } from './kana.js';
import { sample } from './placement.js';
import { shuffle, rng, hash, DAY } from './util.js';
import { canSpeak } from './audio.js';

const mute = prefs => prefs.silent || !canSpeak();

export const SECONDS = {
  ears: 8, quiz: 20, number: 18, form: 10, day: 100,
  note: 30, intro: 18, choose: 8, type: 14, draw: 25, build: 22, make: 35, cloze: 12,
  read: 22, dictate: 22, story: 180, shadow: 35, talk: 45, speed: 75, freewrite: 150, done: 0, verdict: 0,
};

const FORMATS = {
  kana: { see: ['choose', 'type'], hear: ['choose'], write: ['draw'] },
  word: { mean: ['choose'], hear: ['choose', 'dictate'], say: ['choose', 'type'] },
  kanji: { mean: ['choose'], read: ['choose', 'type'], write: ['draw'] },
  grammar: { pick: ['choose', 'type'], build: ['build'], make: ['make'] },
};

/**
 * Choose how to ask a card. New cards are recognised; later the learner is asked to produce,
 * more or less often depending on how that kind of question has been going.
 */
export function formatFor(it, skill, prefs, random) {
  const card = srs.cardOf(it, skill);
  let options = FORMATS[it.type][skill];
  if (mute(prefs)) options = options.filter(f => f !== 'dictate');
  // Typing a gap needs sentences made for it.
  if (it.type === 'grammar' && skill === 'pick' && !it.pick) options = ['choose'];
  if (options.length === 1) return options[0];
  if ((card?.n ?? 0) < 2 && options.includes('choose')) return 'choose';
  const level = model.level(skill);
  const harder = options.filter(f => f !== 'choose');
  const chance = [0.2, 0.6, 0.9][level];
  return harder.length && random() < chance ? harder[Math.floor(random() * harder.length)] : options[0];
}

export const seconds = steps => steps.reduce((sum, s) => sum + (SECONDS[s.f] ?? 15), 0);

/** A sentence question made from a bank row. */
export const readStep = (row, listen, random) => ({ f: 'read', row, listen, seed: Math.floor(random() * 1e9) });

/** A composed sentence to read or hear, against sentences that differ from it in one thing. */
export const composedRead = (gen, listen, random) => ({ ...readStep([gen.jp, gen.en, gen.words], listen, random), wrong: gen.wrong, frame: gen.frame });

const seedFrom = random => Math.floor(random() * 1e9);

export function cardSteps(cards, prefs, random) {
  const saying = new Set(cards.filter(c => c.skill === 'say').map(c => c.item));
  return cards.map(c => {
    const it = itemById(c.item);
    const seed = hash(c.item + c.skill + random());
    // A word that can already be produced is asked that way round, typed: harder than picking its
    // meaning out of four, and it shows both (session.js counts the meaning too).
    if (it.type === 'word' && c.skill === 'mean' && !saying.has(c.item) && srs.cardOf(it, 'say')
      && random() < [0, 0.4, 0.6][model.level('say')]) return { f: 'type', item: c.item, skill: 'say', seed };
    // A word that is fading often comes back inside a sentence instead of alone.
    if (it.type === 'word' && (c.skill === 'mean' || c.skill === 'say') && (srs.cardOf(it, c.skill)?.n ?? 0) >= 2 && random() < 0.5) {
      const row = sentences.withWord(it, random);
      if (row) return { f: 'cloze', row, item: c.item, skill: c.skill, seed };
    }
    const step = { f: formatFor(it, c.skill, prefs, random), item: c.item, skill: c.skill, seed };
    // Move on to another example each time a sentence skill comes back.
    if (c.skill === 'build' || c.skill === 'make') step.n = srs.cardOf(it, c.skill)?.n ?? 0;
    // Where a sentence can be composed for the point, it is a new one every time.
    if (it.type === 'grammar' && (step.f === 'build' || step.f === 'make') && maker.covers(it.id)) {
      const [gen] = maker.compose(1, { grammar: it.id, random });
      if (gen) step.gen = gen;
    }
    return step;
  });
}

/** Teaching steps for one lesson: show a few things, ask them at once, then write and mix. */
export function lessonSteps(lesson, prefs = state.prefs()) {
  const steps = [];
  const random = rng(hash(lesson.id));
  // The very first lesson opens on a character to hear and write. What there is to explain comes
  // after, when there is something to attach it to.
  const opening = lesson.id === course.units[0]?.lessonIds[0];
  const note = lesson.notes.length ? { f: 'note', lesson: lesson.id } : null;
  if (note && !opening) steps.push(note);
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
    if (note && opening && i === 0) steps.push(note);
  }
  for (const it of lesson.items.filter(i => i.type === 'grammar')) {
    steps.push({ f: 'intro', item: it.id });
    for (let n = 0; n < srs.pickCount(it); n++) steps.push({ f: 'choose', item: it.id, skill: 'pick', n, seed: hash(it.id + n) });
    (it.build ?? []).slice(0, 2).forEach((_, n) => steps.push({ f: 'build', item: it.id, skill: 'build', n, seed: hash(it.id + 'b' + n) }));
    if (it.make?.length) steps.push({ f: 'make', item: it.id, skill: 'make', n: 0, seed: hash(it.id + 'm') });
    // Then the same pattern with other words, in sentences not seen in the explanation.
    if (maker.covers(it.id)) {
      const [first, second] = maker.compose(2, { grammar: it.id, random, assume: true });
      if (first) steps.push(composedRead(first, false, random));
      if (second) steps.push({ f: 'build', ...(it.build?.length ? { item: it.id } : {}), skill: 'build', gen: second, seed: hash(it.id + 'g') });
    }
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

/** Teach a handful of words picked by the learner, whatever unit they belong to. */
export function studySteps(items, prefs = state.prefs()) {
  const random = rng(hash(items.map(i => i.id).join()));
  const steps = [];
  for (let i = 0; i < items.length; i += 3) {
    const group = items.slice(i, i + 3);
    group.forEach(it => steps.push({ f: 'intro', item: it.id }));
    shuffle(group, random).forEach(it => steps.push({ f: 'choose', item: it.id, skill: srs.SKILLS[it.type][0], seed: hash(it.id + 'q') }));
  }
  if (!mute(prefs)) shuffle(items, random).slice(0, 5).forEach(it => steps.push({ f: 'choose', item: it.id, skill: 'hear', seed: hash(it.id + 'h') }));
  return steps;
}

/**
 * A short probe of units not yet taught: span units from the given position. Passing skips them
 * and probes further; failing narrows down to where the teaching should start.
 */
export function leapSteps(from, span, random = Math.random, shrunk = false) {
  const units = course.units.slice(from, from + span).filter(u => !state.checkpoint(u.id));
  if (!units.length) return [];
  const count = Math.min(24, 8 + units.length);
  const probe = sample(units.flatMap(u => u.items), count, random).map(s => ({ ...s, probe: true }));
  return [...probe, { f: 'leap', from, span, shrunk, units: units.map(u => u.id) }];
}

/** The test that opens the next unit. Only exactly checkable answers. */
export function checkpointSteps(unit, prefs = state.prefs()) {
  // Another attempt the same day asks other questions.
  const random = rng(hash(unit.id) + Math.floor((state.lastSeen('check:' + unit.id) || Date.now()) / 1000));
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

const unitsTouched = () => course.units.filter(u => u.lessonIds.some(l => state.lessonDone(l)));

/** The longer stories whose unit has been done. */
export const openedSide = () => course.side.filter(s => {
  const unit = unitById(s.after);
  return unit && (state.checkpoint(unit.id) || unit.lessonIds.every(l => state.lessonDone(l)));
});

/** The story heard or read longest ago among those open: { id, story }, or null. */
function pickStory() {
  const open = [
    ...unitsTouched().filter(u => u.story && u.lessonIds.every(l => state.lessonDone(l)))
      .map(u => ({ id: u.id, story: u.story, order: u.order })),
    ...openedSide().map(s => ({ id: s.id, story: s, order: unitById(s.after).order })),
  ];
  return open.sort((a, b) => state.lastSeen('story:' + a.id) - state.lastSeen('story:' + b.id) || b.order - a.order)[0] ?? null;
}

function writingSteps(budget, prefs, random) {
  const steps = [];
  const units = unitsTouched();
  const grammar = [...course.items.values()].filter(i => i.type === 'grammar' && srs.introduced(i) && i.make?.length);
  const characters = [...course.items.values()].filter(i => (i.type === 'kana' || i.type === 'kanji') && i.jp.length === 1 && srs.introduced(i));
  const composed = maker.compose(3, { random });
  composed.forEach(gen => steps.push({ f: 'make', skill: 'make', gen, seed: seedFrom(random) }));
  for (const it of shuffle(grammar, random).slice(0, 3 - composed.length)) {
    steps.push({ f: 'make', item: it.id, skill: 'make', n: Math.floor(random() * it.make.length), seed: seedFrom(random) });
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

const melodyKnown = it => pitch.accentOf(it.jp) !== null && pitch.morae(reading(it.jp)).length > 1;

function speakingSteps(budget, prefs, random) {
  if (prefs.quiet) return [];
  const units = unitsTouched();
  const lines = units.filter(u => u.story && u.lessonIds.every(l => state.lessonDone(l)))
    .flatMap(u => u.story.lines.map((_, n) => ({ f: 'shadow', unit: u.id, n })));
  const talks = units.flatMap(u => (u.talk ?? []).map((_, n) => ({ f: 'talk', unit: u.id, n })))
    .filter(t => state.lessonDone(course.units.find(u => u.id === t.unit).lessonIds.at(-1)));
  const words = [...course.items.values()].filter(i => i.type === 'word' && srs.introduced(i))
    .map(i => ({ f: 'shadow', item: i.id }));
  const composed = maker.compose(4, { random }).map((gen, i) => ({ f: i % 2 ? 'shadow' : 'talk', gen }));
  // Sentences that did not come out last time get another go.
  const again = shuffle(model.unsaid().filter(x => !doubts.gone(x.jp)), random).slice(0, 2).map(x => ({ f: 'talk', gen: x }));
  // A word or two alone, where the melody can be checked: the newest ones.
  const tuned = words.filter(w => melodyKnown(itemById(w.item))).slice(-20);
  const first = [...again, ...shuffle(tuned, random).slice(0, 2)];
  const pool = [...first, ...composed, ...shuffle(talks, random).slice(0, 3), ...shuffle(lines, random).slice(0, 4)];
  if (pool.length < 4) pool.push(...shuffle(words, random).slice(0, 5));
  const steps = [];
  for (const s of [...first, ...shuffle(pool.slice(first.length), random)]) {
    if (seconds(steps) >= budget) break;
    steps.push({ ...s, seed: Math.floor(random() * 1e9) });
  }
  return steps;
}

/** Sentences to read or listen to: half composed on the spot, half from the bank. */
export function readingSteps(count, { listen = false, bank = [], want = [], random = Math.random } = {}) {
  const composed = maker.compose(bank.length >= 4 ? Math.ceil(count / 2) : count, { random });
  const rows = bank.length >= 4 ? sentences.choose(count - composed.length, { from: bank, want, random }) : [];
  // Once the ear is coping, one of them is written down.
  const dictated = listen && composed.length > 1 && model.level('hear') > 0 ? composed.pop() : null;
  const steps = shuffle([...composed.map(g => composedRead(g, listen, random)), ...rows.map(row => readStep(row, listen, random))], random);
  if (dictated) steps.push({ f: 'dictate', gen: dictated, seed: seedFrom(random) });
  return steps;
}

/** Sentences to produce: from tiles while that is shaky, typed more and more as it holds. */
export function composeSteps(count, random) {
  const level = model.level('build');
  return maker.compose(count, { random }).map((gen, i) => {
    const typed = level === 2 ? i % 2 === 1 : level === 1 && i % 3 === 2;
    const f = typed ? 'make' : 'build';
    return { f, skill: f, gen, spare: level, seed: seedFrom(random) };
  });
}

/** Questions on verb endings. */
export const formSteps = (count, random) => maker.drills(count, { random }).map(d => ({ f: 'form', ...d, seed: seedFrom(random) }));

/** Days since the last day with study before today, or 0 for a new learner. */
export function gapDays(now = Date.now()) {
  const past = state.days().filter(([, t]) => t.n > 0).map(([k]) => k);
  if (!past.length) return 0;
  const [y, m, d] = past.at(-1).split('-').map(Number);
  return Math.floor((now - new Date(y, m - 1, d).getTime()) / DAY);
}

/** Small pieces the director puts together. */
export { pickStory, writingSteps, speakingSteps, unitsTouched };
