// Builds the content of a question from a planned step. No DOM here, so it can be tested.

import { course, item as itemById, unitById, storyOf } from '../content.js';
import { plain, reading, isKanji, toRomaji, matchesJapanese, romajiToKana, soundOf } from '../kana.js';
import * as srs from '../srs.js';
import * as sentences from '../sentences.js';
import { rng, shuffle, uniqueBy } from '../util.js';
import { conjugate, mistakes } from '../conjugate.js';
import { FORMS, classOf, acceptedFor, answersOf, chunksOf } from '../maker.js';

// Characters that learners mix up. They make better wrong answers than random ones.
const CONFUSABLE = ['あお', 'いり', 'こに', 'さきち', 'ぬめねれわ', 'はほまよ', 'るろ', 'うらつ',
  'シツ', 'ソンリ', 'クワケタ', 'コユ', 'スヌ', 'チテ', 'マア', 'フラヲ', 'ルレ', 'メナ',
  '日目白', '人入八', '大太犬', '木本休体', '午牛', '右左石', '土士', '千干', '天夫', '水氷'];

const alike = ch => CONFUSABLE.filter(g => g.includes(ch)).join('').replace(ch, '');

/** A few different entries picked at random, without shuffling the whole list. */
function pickSome(list, count, random, fits = () => true) {
  const out = new Set();
  for (let tries = 0; out.size < count && tries < count * 20; tries++) {
    const x = list[Math.floor(random() * list.length)];
    if (x !== undefined && fits(x)) out.add(x);
  }
  return [...out];
}

/**
 * Other items to draw wrong answers from: look-alikes first, then neighbours, then anything. Where
 * the choices are in Japanese, those in characters already met go before all others: a choice that
 * cannot be read teaches nothing, and gives the answer away.
 */
export function distractors(it, label, count, random) {
  const all = course.byType[it.type];
  const twins = alike(it.jp);
  const near = [it.unit, course.units[it.order - 1]?.id, course.units[it.order + 1]?.id]
    .flatMap(id => unitById(id)?.items ?? []).filter(x => x.type === it.type);
  const drawn = [
    ...(twins ? shuffle(all.filter(x => twins.includes(x.jp)), random) : []),
    ...shuffle(near.filter(x => srs.introduced(x) || x.unit === it.unit), random),
    ...shuffle(near, random),
    ...pickSome(all, count * 4, random),
  ];
  let ranked = drawn;
  if (label(it) === it.jp) {
    const legible = x => srs.kanaAll(x.jp);
    const met = drawn.filter(legible);
    ranked = [...met, ...(met.length < count * 2 ? pickSome(all, count * 2, random, legible) : []), ...drawn.filter(x => !met.includes(x))];
  }
  // Compare what is actually shown: readings above kanji can be hidden.
  const shown = x => plain(String(label(x))).toLowerCase();
  const answer = shown(it);
  // Nor may another word with the very same meaning stand as a wrong one.
  return uniqueBy(ranked, shown).filter(x => x.id !== it.id && shown(x) !== answer && (!it.en || x.en !== it.en)).slice(0, count);
}

function options(it, label, random, rivals) {
  const wrong = rivals ?? distractors(it, label, 3, random);
  return shuffle([{ label: label(it), correct: true, id: it.id }, ...wrong.map(w => ({ label: label(w), correct: false, id: w.id }))], random);
}

/** A taught word that contains the kanji, for asking its reading in context. */
export function wordWith(it) {
  if (it.example) return { jp: it.example[0], en: it.example[1] };
  const found = course.byType.word.find(w => plain(w.jp).includes(it.jp));
  return found ? { jp: found.jp, en: found.en } : null;
}

const drill = (it, kind, n) => it[kind][(n ?? 0) % it[kind].length];

/** Bank sentences that show the pattern too, so a point is not only ever its few examples. */
function fromBank(it) {
  const cores = it.pattern.split(/[\/／・]/).map(p => plain(p).replace(/[〜～（）()\s…]/g, '')).filter(c => c.length >= 3 && !/[a-zA-Z]/.test(c));
  if (!cores.length) return [];
  return sentences.rows().filter(r => cores.some(c => plain(r[0]).includes(c))).slice(0, 12).map(r => [r[0], r[1]]);
}

/** For points without hand-made gap fills: read an example and say what it means. */
function meaningOfExample(it, base, step, random) {
  const examples = uniqueBy([...it.examples, ...fromBank(it)], e => e[1]);
  const [sentence, en] = examples[(step.n ?? Math.floor(random() * examples.length)) % examples.length];
  // Two translations from the same point, so the pattern alone does not give the answer away.
  const same = shuffle(examples.map(e => e[1]).filter(x => x !== en), random).slice(0, 2);
  const others = pickSome(course.byType.grammar, 6, random, g => g.id !== it.id && g.examples?.length)
    .map(g => g.examples[0][1]);
  const wrong = uniqueBy([...same, ...others], x => x).filter(x => x !== en).slice(0, 3);
  return {
    ...base, format: 'choose', ask: 'What does this mean?', sentence, say: sentence, model: en,
    options: shuffle([{ label: en, correct: true }, ...wrong.map(w => ({ label: w, correct: false }))], random),
  };
}

/** A bank sentence to understand, against translations of other sentences about as long. */
function sentenceQuestion(step, random) {
  const [jp, en] = step.row;
  // A composed sentence brings near-identical wrong answers of its own.
  let wrong = step.wrong;
  if (!wrong) {
    const all = sentences.rows();
    // Sentences that share a word with this one come first: knowing that one word is then not
    // enough to pick the answer out.
    const keys = new Set(step.row[2]);
    const near = shuffle(all.filter(r => r[1] !== en && r[0] !== jp && r[2].some(k => keys.has(k))), random)
      .sort((a, b) => b[2].filter(k => keys.has(k)).length - a[2].filter(k => keys.has(k)).length);
    const similar = pickSome(all, 12, random, r => r[1] !== en && Math.abs(r[1].length - en.length) < 14);
    const pool = [...near.slice(0, 3), ...similar, ...pickSome(all, 6, random, r => r[1] !== en)];
    wrong = uniqueBy(pool, r => r[1]).map(r => r[1]);
  }
  return {
    format: 'read', sentence: jp, model: en,
    words: sentences.wordsIn(step.row),
    options: shuffle([{ label: en, correct: true }, ...wrong.slice(0, 3).map(label => ({ label, correct: false }))], random),
  };
}

/** A composed sentence to put together from tiles, or to write. */
function composedQuestion(step, random) {
  const s = step.gen;
  const base = { item: step.item ? itemById(step.item) : null, skill: step.f, format: step.f, prompt: s.en, model: s.jp };
  if (step.f === 'make') return { ...base, accept: acceptedFor(s) };
  const tiles = [...s.clauses.flatMap(chunksOf), ...s.spare.slice(0, step.spare ?? 1)];
  return { ...base, tiles: shuffle(tiles.map((t, i) => ({ t, i })), random), answers: answersOf(s.clauses) };
}

/** Change a verb's ending. */
function formQuestion(it, step, random) {
  const cls = classOf(it);
  const answer = cls && conjugate(it.jp, cls, step.form);
  if (!answer) return null;
  // 来る changes its reading, which furigana hidden above the kanji would not show.
  const show = x => (cls === 'kuru' ? reading(x) : x);
  const q = { item: it, format: 'form', ask: FORMS[step.form][1], model: show(answer), say: reading(answer) };
  if (step.typed) return { ...q, accept: [answer] };
  const wrong = shuffle(mistakes(it.jp, cls, step.form), random).slice(0, 3);
  const labels = uniqueBy([answer, ...wrong], x => plain(show(x)));
  return { ...q, options: shuffle(labels.map(x => ({ label: show(x), correct: x === answer })), random) };
}

// Words by sound, made again when words have been added.
let bySound = new Map();
let indexed = 0;
function soundingLike(it) {
  const words = course.byType.word;
  if (indexed !== words.length) {
    bySound = new Map();
    for (const word of words) {
      const sound = soundOf(word.kana);
      if (!bySound.has(sound)) bySound.set(sound, []);
      bySound.get(sound).push(word);
    }
    indexed = words.length;
  }
  return (bySound.get(soundOf(it.kana)) ?? []).filter(x => x.id !== it.id);
}

export function build(step) {
  const random = rng(step.seed ?? 1);
  if (step.f === 'read') return sentenceQuestion(step, random);
  if (step.gen && (step.f === 'build' || step.f === 'make')) return composedQuestion(step, random);
  const it = itemById(step.item);
  if (!it) return null;
  if (step.f === 'form') return formQuestion(it, step, random);
  const skill = step.skill;
  const base = { item: it, skill, format: step.f };
  if (step.f === 'cloze') {
    const [jp, en] = step.row;
    return { ...base, ask: 'Which word is missing?', sentence: sentences.blank(jp, it.jp) ?? jp, sub: en, say: jp, model: jp, options: options(it, x => x.jp, random) };
  }
  // A contrast drill offers exactly the things that get mixed up.
  const rivals = step.rivals?.map(itemById).filter(Boolean);

  if (it.type === 'grammar') {
    if (step.f === 'build') {
      const [chunks, en, others] = drill(it, 'build', step.n);
      return { ...base, prompt: en, tiles: shuffle(chunks.map((t, i) => ({ t, i })), random), answers: [chunks, ...(others ?? [])], model: chunks.join('') };
    }
    if (step.f === 'make') {
      const [en, accept] = drill(it, 'make', step.n);
      return { ...base, prompt: en, accept, model: accept[0] };
    }
    if (!it.pick) return meaningOfExample(it, base, step, random);
    if (step.f === 'type') {
      // The same gap as when choosing, now with nothing offered.
      const [sentence, answer, , en] = drill(it, 'pick', step.n ?? Math.floor(random() * it.pick.length));
      const full = sentence.replace('__', answer);
      return { ...base, ask: 'Type what fills the gap', big: sentence, sub: en, accept: [answer], model: full, say: full };
    }
    const n = step.n ?? Math.floor(random() * it.pick.length);
    const [sentence, answer, wrong, en] = drill(it, 'pick', n);
    return {
      ...base, format: 'choose', ask: 'Fill the gap', sentence, sub: en,
      options: shuffle([{ label: answer, correct: true }, ...wrong.map(w => ({ label: w, correct: false }))], random),
      model: sentence.replace('__', answer),
    };
  }

  if (step.f === 'type') {
    if (it.type === 'kana') return { ...base, ask: 'Type how this sounds (romaji)', big: it.jp, romaji: true, accept: [it.jp], model: it.romaji, say: it.jp };
    if (it.type === 'kanji') {
      const w = wordWith(it);
      if (w) return { ...base, ask: 'Type the reading of this word', big: plain(w.jp), sub: w.en, accept: [reading(w.jp)], model: reading(w.jp), say: reading(w.jp) };
    }
    return { ...base, ask: 'Say it in Japanese (romaji or kana)', big: it.en, accept: [it.jp, ...course.byType.word.filter(x => x.en === it.en && x.id !== it.id).map(x => x.jp)], model: it.jp, say: it.kana };
  }

  if (step.f === 'choose') {
    const q = { ...base, say: it.kana ?? null };
    if (it.type === 'kana') {
      if (skill === 'hear') return { ...q, ask: 'Which did you hear?', audio: it.jp, options: options(it, x => x.jp, random).filter(o => o.correct || soundOf(o.label) !== soundOf(it.jp)), model: it.jp };
      return { ...q, ask: 'How does this sound?', big: it.jp, options: options(it, x => x.romaji, random, rivals), model: it.romaji };
    }
    if (it.type === 'word') {
      if (skill === 'hear') {
        // Words that sound alike would both be right, so keep them out.
        const alikeSound = new Set(soundingLike(it).map(x => x.en));
        return { ...q, ask: 'What does this mean?', audio: it.kana, options: options(it, x => x.en, random).filter(o => o.correct || !alikeSound.has(o.label)), model: `${it.jp}: ${it.en}` };
      }
      if (skill === 'say') return { ...q, ask: 'Which is it in Japanese?', big: it.en, options: options(it, x => x.jp, random), model: it.jp };
      return { ...q, ask: 'What does this mean?', big: it.jp, options: options(it, x => x.en, random, rivals), model: it.en, hideReading: false };
    }
    // Kanji.
    const w = wordWith(it);
    if (skill === 'read' && w) {
      const other = x => plain(x.jp) !== plain(w.jp) && x.kana !== reading(w.jp) && [...plain(x.jp)].some(isKanji);
      const wrong = uniqueBy(pickSome(course.byType.word, 8, random, other), x => x.kana).slice(0, 3);
      return {
        ...q, ask: 'How is this word read?', big: plain(w.jp), sub: w.en, say: reading(w.jp), model: reading(w.jp),
        options: shuffle([{ label: reading(w.jp), correct: true }, ...wrong.map(x => ({ label: x.kana, correct: false }))], random),
      };
    }
    return { ...q, ask: 'What does this character mean?', big: it.jp, options: options(it, x => x.en, random, rivals), model: it.en };
  }
  return null;
}

/** What an answered question comes down to: the Japanese, and its meaning in English. */
export function told({ item, format, skill, sentence, sub, model }) {
  if (format === 'form') return { model };
  if (item?.type === 'word' && !sentence) return { model: item.jp, en: item.en };
  if (item?.type === 'kanji' && skill === 'mean') return { model: item.jp, en: item.en };
  // Asked for the meaning of a sentence, so the answer itself is the English.
  if (sentence && !sub) return { model: sentence, en: model };
  return { model, en: sub };
}

/** Check a typed answer against a built question. */
export function checkTyped(q, given) {
  if (q.romaji) {
    // The question is how it sounds in Latin letters, so typing the kana back is no answer.
    if (!/[a-z]/i.test(given)) return false;
    // By sound alone: し is si or shi, and じ and ぢ are both ji, but わ is not ha. を is said o.
    const typed = given.trim().toLowerCase();
    const right = toRomaji(q.accept[0]);
    return typed === right || toRomaji(romajiToKana(typed)) === right || (right === 'wo' && typed === 'o');
  }
  return matchesJapanese(given, q.accept);
}

export const checkOrder = (q, chosen) => q.answers.some(a => a.join('') === chosen.join(''));

export { storyOf };
