// Loads the course and turns the compact unit files into items and lessons.
// Item ids are built from the Japanese text, so reordering lessons never loses progress.

import { plain, reading, toRomaji, isKanji } from './kana.js';

// classes: how each verb and adjective changes its ending (tools/word_classes.py).
export const course = { stages: [], units: [], items: new Map(), lessons: new Map(), byType: {}, classes: {}, side: [] };

const json = async url => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return res.json();
};

export async function load(base = './content/') {
  const index = await json(base + 'course.json');
  // Early stages have one file per unit, later ones one file per stage.
  // Their stories sit in a file of their own beside them.
  const stages = await Promise.all(index.stages.map(async s => {
    if (!s.file) return Promise.all(s.units.map(id => json(`${base}units/${id}.json`)));
    const [{ units }, stories, drills] = await Promise.all([
      json(base + s.file), json(`${base}stories/${s.file}`).catch(() => ({})), json(`${base}drills/${s.file}`).catch(() => ({})),
    ]);
    // Gap-fill questions for the grammar of these stages are kept beside the units too.
    const drilled = lesson => (lesson.grammar ? { ...lesson, grammar: lesson.grammar.map(g => ({ ...drills[g.id], ...g })) } : lesson);
    return units.map(u => ({ ...u, story: stories[u.id], lessons: u.lessons.map(drilled) }));
  }));
  course.classes = await json(base + 'classes.json').catch(() => ({}));
  course.accents = index.accents ? await json(base + 'accent.json').catch(() => ({})) : {};
  // Longer stories that stand beside the units, each opening after one.
  const side = await Promise.all([2, 3, 4, 5, 6].map(n => json(`${base}side/stage${n}.json`).catch(() => [])));
  course.side = side.flatMap(s => Object.values(s));
  build(index, stages);
  return course;
}

export function build(index, stages) {
  course.stages = index.stages;
  course.units = [];
  course.items.clear();
  course.lessons.clear();
  course.byType = { kana: [], word: [], kanji: [], grammar: [] };
  stages.flatMap((files, stage) => files.map(file => [file, stage])).forEach(([file, stage], order) => {
    const unit = { ...file, stage, order, items: [], lessonIds: [] };
    file.lessons.forEach((lesson, n) => {
      const id = `${file.id}.${n + 1}`;
      const items = expand(lesson, unit);
      for (const item of items) {
        if (course.items.has(item.id)) continue;
        course.items.set(item.id, item);
        course.byType[item.type].push(item);
        unit.items.push(item);
      }
      course.lessons.set(id, { id, unit, title: lesson.t, notes: lesson.notes ?? [], items });
      unit.lessonIds.push(id);
    });
    unit.prompt ??= writingTask(unit);
    course.units.push(unit);
  });
}

function expand(lesson, unit) {
  const base = { unit: unit.id, order: unit.order };
  const out = [];
  for (const [ch, romaji, hint] of lesson.kana ?? []) {
    out.push({ ...base, id: `k:${ch}`, type: 'kana', jp: ch, kana: ch, romaji, hint: hint ?? '' });
  }
  for (const [jp, en, tag] of lesson.words ?? []) {
    out.push({
      ...base, id: `w:${plain(jp)}${tag ? ':' + tag : ''}`, type: 'word', jp, kana: reading(jp),
      romaji: toRomaji(reading(jp)), en, tag: tag ?? '',
    });
  }
  for (const [ch, en, on, kun, hint, example] of lesson.kanji ?? []) {
    out.push({ ...base, id: `j:${ch}`, type: 'kanji', jp: ch, en, on: on ?? [], kun: kun ?? [], hint: hint ?? '', example: example ?? null });
  }
  for (const point of lesson.grammar ?? []) {
    out.push({ ...base, ...point, id: `g:${point.id}`, type: 'grammar', jp: point.pattern, en: point.title });
  }
  return out;
}

/** A writing task made from what a unit teaches, in the shape of the written ones. */
function writingTask(unit) {
  const point = unit.items.find(i => i.type === 'grammar' && i.examples?.length);
  if (point) {
    return [`Write two sentences of your own with ${point.pattern} (${point.en}).`, point.examples[0][0],
      [`I used ${point.pattern}`, 'My sentences are about me or something real', 'Each particle has a job I can name']];
  }
  const words = unit.items.filter(i => i.type === 'word');
  const line = unit.story?.lines?.find(l => words.some(w => plain(l[1]).includes(plain(w.jp))));
  if (words.length >= 3 && line) {
    const three = words.filter((_, i) => i % Math.floor(words.length / 3) === 0).slice(0, 3).map(w => plain(w.jp));
    return [`Write three sentences, using ${three.join('、')}.`, line[1], ['I used all three words', 'Each particle has a job I can name']];
  }
  return undefined;
}

export const item = id => course.items.get(id);
export const unitById = id => course.units.find(u => u.id === id);
/** A unit's story, or one of the longer ones, by id. */
export const storyOf = id => unitById(id)?.story ?? course.side.find(s => s.id === id) ?? null;

/** Example sentences containing an item, from units up to the given order. */
export function sentencesFor(target, maxOrder = Infinity) {
  const needle = target.type === 'grammar' ? null : plain(target.jp);
  const out = [];
  for (const unit of course.units) {
    if (unit.order > maxOrder) break;
    for (const line of unit.story?.lines ?? []) {
      if (needle && plain(line[1]).includes(needle)) out.push({ jp: line[1], en: line[2] });
    }
  }
  for (const ex of target.examples ?? []) out.push({ jp: ex[0], en: ex[1] });
  return out;
}

export const kanjiIn = text => [...plain(text)].filter(isKanji);
