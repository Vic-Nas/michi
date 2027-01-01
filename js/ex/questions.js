// Builds the content of a question from a planned step. No DOM here, so it can be tested.

import { course, item as itemById, unitById } from '../content.js';
import { plain, reading, isKanji, toRomaji, matchesJapanese, romajiToKana, soundOf } from '../kana.js';
import * as srs from '../srs.js';
import { rng, shuffle, uniqueBy } from '../util.js';

// Characters that learners mix up. They make better wrong answers than random ones.
const CONFUSABLE = ['あお', 'いり', 'こに', 'さきち', 'ぬめねれわ', 'はほまよ', 'るろ', 'うらつ',
  'シツ', 'ソンリ', 'クワケタ', 'コユ', 'スヌ', 'チテ', 'マア', 'フラヲ', 'ルレ', 'メナ',
  '日目白', '人入八', '大太犬', '木本休体', '午牛', '右左石', '土士', '千干', '天夫', '水氷'];

const alike = ch => CONFUSABLE.filter(g => g.includes(ch)).join('').replace(ch, '');

/** Other items to draw wrong answers from: look-alikes first, then known ones, then neighbours. */
export function distractors(it, label, count, random) {
  const same = [...course.items.values()].filter(x => x.type === it.type && x.id !== it.id);
  const twins = alike(it.jp);
  const ranked = [
    ...shuffle(same.filter(x => twins.includes(x.jp)), random),
    ...shuffle(same.filter(x => srs.introduced(x) || x.unit === it.unit), random),
    ...shuffle(same.filter(x => Math.abs(x.order - it.order) <= 2), random),
    ...shuffle(same, random),
  ];
  // Compare what is actually shown: readings above kanji can be hidden.
  const shown = x => plain(String(label(x))).toLowerCase();
  const answer = shown(it);
  return uniqueBy(ranked, shown).filter(x => shown(x) !== answer).slice(0, count);
}

function options(it, label, random) {
  const wrong = distractors(it, label, 3, random);
  return shuffle([{ label: label(it), correct: true }, ...wrong.map(w => ({ label: label(w), correct: false }))], random);
}

/** A taught word that contains the kanji, for asking its reading in context. */
export function wordWith(it) {
  if (it.example) return { jp: it.example[0], en: it.example[1] };
  const found = [...course.items.values()].find(w => w.type === 'word' && plain(w.jp).includes(it.jp));
  return found ? { jp: found.jp, en: found.en } : null;
}

const drill = (it, kind, n) => it[kind][(n ?? 0) % it[kind].length];

export function build(step) {
  const it = itemById(step.item);
  if (!it) return null;
  const random = rng(step.seed ?? 1);
  const skill = step.skill;
  const base = { item: it, skill, format: step.f };

  if (it.type === 'grammar') {
    if (step.f === 'build') {
      const [chunks, en, others] = drill(it, 'build', step.n);
      return { ...base, prompt: en, tiles: shuffle(chunks.map((t, i) => ({ t, i })), random), answers: [chunks, ...(others ?? [])], model: chunks.join('') };
    }
    if (step.f === 'make') {
      const [en, accept] = drill(it, 'make', step.n);
      return { ...base, prompt: en, accept, model: accept[0] };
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
    return { ...base, ask: 'Say it in Japanese (romaji or kana)', big: it.en, accept: [it.jp], model: it.jp, say: it.kana };
  }

  if (step.f === 'choose') {
    const q = { ...base, say: it.kana ?? null };
    if (it.type === 'kana') {
      if (skill === 'hear') return { ...q, ask: 'Which did you hear?', audio: it.jp, options: options(it, x => x.jp, random).filter(o => o.correct || soundOf(o.label) !== soundOf(it.jp)), model: it.jp };
      return { ...q, ask: 'How does this sound?', big: it.jp, options: options(it, x => x.romaji, random), model: it.romaji };
    }
    if (it.type === 'word') {
      if (skill === 'hear') {
        // Words that sound alike would both be right, so keep them out.
        const alikeSound = new Set([...course.items.values()].filter(x => x.type === 'word' && x.id !== it.id && soundOf(x.kana) === soundOf(it.kana)).map(x => x.en));
        return { ...q, ask: 'What does this mean?', audio: it.kana, options: options(it, x => x.en, random).filter(o => o.correct || !alikeSound.has(o.label)), model: `${plain(it.jp)}: ${it.en}` };
      }
      if (skill === 'say') return { ...q, ask: 'Which is it in Japanese?', big: it.en, options: options(it, x => x.jp, random), model: it.jp };
      return { ...q, ask: 'What does this mean?', big: it.jp, options: options(it, x => x.en, random), model: it.en, hideReading: false };
    }
    // Kanji.
    const w = wordWith(it);
    if (skill === 'read' && w) {
      const pool = [...course.items.values()].filter(x => x.type === 'word' && plain(x.jp) !== plain(w.jp) && [...plain(x.jp)].some(isKanji));
      const wrong = uniqueBy(shuffle(pool, random), x => x.kana).filter(x => x.kana !== reading(w.jp)).slice(0, 3);
      return {
        ...q, ask: 'How is this word read?', big: plain(w.jp), sub: w.en, say: reading(w.jp), model: reading(w.jp),
        options: shuffle([{ label: reading(w.jp), correct: true }, ...wrong.map(x => ({ label: x.kana, correct: false }))], random),
      };
    }
    return { ...q, ask: 'What does this character mean?', big: it.jp, options: options(it, x => x.en, random), model: it.en };
  }
  return null;
}

/** Check a typed answer against a built question. */
export function checkTyped(q, given) {
  if (q.romaji) {
    // Several kana share one romaji spelling (じ and ぢ), so compare by sound too.
    const kana = romajiToKana(given.trim());
    return matchesJapanese(given, q.accept) || toRomaji(kana) === toRomaji(q.accept[0]);
  }
  return matchesJapanese(given, q.accept);
}

export const checkOrder = (q, chosen) => q.answers.some(a => a.join('') === chosen.join(''));

export function storyOf(unitId) {
  return unitById(unitId)?.story ?? null;
}
