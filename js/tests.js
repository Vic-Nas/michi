// Logic tests, run by opening tests.html. They use their own in-memory data and never touch
// the learner's progress.

import * as kana from './kana.js';
import * as fsrs from './fsrs.js';
import * as db from './db.js';
import * as hw from './grading/handwriting.js';
import * as state from './state.js';
import * as content from './content.js';
import * as srs from './srs.js';
import * as planner from './planner.js';
import * as director from './director.js';
import * as life from './life.js';
import * as ears from './ears.js';
import { analyse } from './text.js';
import * as model from './model.js';
import * as sentences from './sentences.js';
import * as doubts from './doubts.js';
import * as session from './session.js';
import * as q from './ex/questions.js';
import * as maker from './maker.js';
import { conjugate, mistakes } from './conjugate.js';
import { createPlacement, apply } from './placement.js';
import * as dict from './dict.js';
import * as pitch from './pitch.js';
import * as sounds from './sounds.js';
import { VOCAB } from './hear-model.js';
import { measure } from './audio.js';
import { unknownShare } from './ai.js';
import * as fluency from './fluency.js';
import { DAY, dayKey, rng } from './util.js';

const results = [];
// tests.html?part=2&of=3 runs a share of the tests, so that several pages can split the work.
// The long simulation and what is read from it are the first share, the rest is dealt out.
const ask = new URLSearchParams(globalThis.location?.search);
const PART = Number(ask.get('part') ?? 1) - 1;
const OF = Number(ask.get('of') ?? 1);
let count = 0;
let simulating = false;

function test(name, fn) {
  if (OF > 1 && (simulating ? PART !== 0 : 1 + count++ % (OF - 1) !== PART)) return;
  if (ask.has('log')) console.info(name);
  const began = performance.now();
  try {
    fn();
    results.push({ name, ok: true, ms: Math.round(performance.now() - began) });
  } catch (err) {
    results.push({ name, ok: false, error: String(err?.stack ?? err) });
  }
}
function equal(got, want, label = '') {
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) throw new Error(`${label} expected ${b}, got ${a}`);
}
function ok(value, label = 'assertion') {
  if (!value) throw new Error(label + ' failed');
}

test('melody: beats, patterns and a traced voice', () => {
  equal(pitch.morae('きょうと').length, 3, 'small kana join');
  equal(pitch.morae('がっこう').length, 4, 'small tsu counts');
  equal(pitch.pattern(3, 0).map(Number).join(''), '011', 'no fall');
  equal(pitch.pattern(3, 1).map(Number).join(''), '100', 'falls at once');
  equal(pitch.pattern(4, 2).map(Number).join(''), '0100', 'falls in the middle');
  // A voice-like tone that changes pitch from beat to beat, with silence around it.
  const sung = (...tones) => {
    const rate = 24000, out = [...new Array(2400).fill(0)];
    let phase = 0;
    for (const hz of tones) {
      for (let i = 0; i < 3600; i++) {
        phase += 2 * Math.PI * hz / rate;
        out.push(0.4 * Math.sin(phase) + 0.2 * Math.sin(2 * phase));
      }
    }
    return [Float32Array.from([...out, ...new Array(2400).fill(0)]), rate];
  };
  const heard = (...tones) => pitch.perMora(pitch.track(...sung(...tones)), tones.length);
  ok(Math.abs(pitch.track(...sung(220, 220)).filter(Boolean)[5] - 220) < 3, 'finds the pitch');
  equal(pitch.judge(heard(120, 150, 150), 0).verdict, 'good', 'low then high');
  equal(pitch.judge(heard(240, 300, 300), 0).verdict, 'good', 'the same from a higher voice');
  equal(pitch.judge(heard(150, 120, 118), 0).verdict, 'other', 'fell where it should rise');
  equal(pitch.judge(heard(150, 120, 118), 1).verdict, 'good', 'high then low');
  equal(pitch.judge(heard(130, 131, 130), 1).verdict, 'flat', 'no movement');
  equal(pitch.judge([null, null, 1], 1).verdict, 'unclear', 'too little');
});

test('sound check: what differs is named, and nothing else', () => {
  // A stand-in for the model's output: each phone for three frames, then a gap.
  const heard = (phones, frames = 3) => {
    const ids = phones.split(' ').flatMap(p => [...new Array(frames).fill(VOCAB.indexOf(p)), 0]);
    const logp = new Float32Array(ids.length * VOCAB.length).fill(-20);
    ids.forEach((id, t) => { logp[t * VOCAB.length + id] = -0.01; });
    return logp;
  };
  const choice = sounds.closest(['はな', 'さかな'], kana => sounds.judge(kana, heard('s a k a n a'), VOCAB));
  equal([choice.form, choice.notes.length], [1, 0], 'any right way of saying it counts');
  const said = (line, phones) => sounds.judge(line, heard(phones), VOCAB);
  equal(said('こんにちは。', 'k o N n i ch i w a').notes, [], 'は as the particle');
  equal(said('こうこう', 'k o o k o o').notes, [], 'long vowels');
  equal(said('です', 'd e s U').notes, [], 'a whispered vowel');
  equal(said('こうこう', 'k o k o').notes, ['Hold こ for two beats.', 'Hold こ for two beats.'], 'cut short');
  equal(said('とって', 't o t e').notes, ['Stop for a beat at the small っ, after と.']);
  equal(said('はだか', 'h a t a k a').notes, ['だ sounded like た.']);
  equal(said('いそ', 'i i s o').notes, ['い was held too long.']);
  equal(said('ほん', 'h o').notes, ['The ん got lost.']);
  ok(said('はさみをとってください', 'k o N n i ch i w a').score < 0.5, 'another line altogether');
  equal(said('ねこ', 'n e k o').beats.map(b => b.ok), [true, true]);
  equal(said('ねこ', 'n e k o').spans, [[0, 8], [8, 22]], 'where each beat sits');
});

export async function run() {
  await content.load('./content/');

  test('furigana markup splits into writing and reading', () => {
    equal(kana.plain('{私|わたし}は{学生|がくせい}です'), '私は学生です');
    equal(kana.reading('{私|わたし}は{学生|がくせい}です'), 'わたしはがくせいです');
  });

  test('romaji and kana convert both ways', () => {
    equal(kana.toRomaji('きょうはがっこうへ'), 'kyouhagakkouhe');
    equal(kana.romajiToKana('konnichiwa'), 'こんにちわ');
    equal(kana.romajiToKana('gakkou'), 'がっこう');
    equal(kana.romajiToKana('shinbun'), 'しんぶん');
    equal(kana.romajiToKana('kippu'), 'きっぷ');
    equal(kana.romajiToKana('ryokou'), 'りょこう');
    equal(kana.toRomaji('コーヒー'), 'koohii');
    equal(kana.toRomaji('こんにちは'), 'konnichiwa');
    equal(kana.soundOf('を'), 'お');
  });

  test('typed answers accept kana, kanji and romaji, and reject wrong ones', () => {
    const forms = ['{私|わたし}は{学生|がくせい}です'];
    ok(kana.matchesJapanese('わたしはがくせいです', forms), 'kana');
    ok(kana.matchesJapanese('私は学生です。', forms), 'kanji');
    ok(kana.matchesJapanese('watashi wa gakusei desu', forms), 'romaji with wa');
    ok(kana.matchesJapanese('koohii', ['コーヒー']), 'long vowels');
    ok(kana.matchesJapanese('ohayou', ['おはよう']), 'ou');
    ok(!kana.matchesJapanese('わたしはせんせいです', forms), 'wrong word');
    ok(!kana.matchesJapanese('わたしわがくせいです', forms), 'kana は is not わ');
    ok(!kana.matchesJapanese('', forms), 'empty');
  });

  test('memory model: good answers space out, forgetting pulls in', () => {
    const t0 = Date.UTC(2030, 0, 1);
    let c = fsrs.review(null, 3, t0);
    equal(Math.round((c.due - t0) / DAY), 5, 'first interval');
    const first = c.s;
    c = fsrs.review(c, 3, c.due);
    ok(c.s > first * 2, 'stability grows');
    const grown = c.s;
    const lapsed = fsrs.review(c, 1, c.due);
    ok(lapsed.s < grown, 'stability drops');
    ok(lapsed.due - c.due < DAY, 'forgotten comes back the same day');
    equal(lapsed.l, 1, 'lapse counted');
    ok(Math.abs(fsrs.recallAfter(c.s, c.s) - 0.9) < 1e-9, '90% at one stability');
  });

  test('handwriting: right strokes pass, wrong order, direction and count are named', () => {
    const ref = [hw.samplePath('M20,30c20,0,40,0,70,0'), hw.samplePath('M55,10c0,30,0,60,0,90')];
    const line = (x1, y1, x2, y2) => Array.from({ length: 12 }, (_, i) => ({ x: x1 + (x2 - x1) * i / 11, y: y1 + (y2 - y1) * i / 11 }));
    const across = line(40, 60, 180, 62), down = line(110, 20, 112, 200);
    ok(hw.grade([across, down], ref, { box: 218 }).pass, 'correct drawing');
    equal(hw.grade([down, across], ref, { box: 218 }).issues[0].type, 'order');
    equal(hw.grade([[...across].reverse(), down], ref, { box: 218 }).issues[0].type, 'direction');
    equal(hw.grade([across], ref, { box: 218 }).issues[0].type, 'count');
    ok(!hw.grade([], ref).pass, 'nothing drawn');
    ok(hw.grade([down, across], ref, { box: 218, strict: 'lenient' }).pass, 'gentle ignores order');
    ok(!hw.grade([line(20, 20, 200, 200), line(200, 20, 20, 200)], ref, { box: 218 }).pass, 'different shape');
  });

  test('SVG paths with relative curves end where they should', () => {
    const points = hw.samplePath('M10,10c5,0,10,5,10,10s5,10,10,10');
    const last = points.at(-1);
    equal([Math.round(last.x), Math.round(last.y)], [30, 30]);
  });

  test('merge keeps the newer card and the larger day counts, from both devices', () => {
    const merged = state.merge('deck.h1', { cards: { a: { u: 1, s: 1 }, b: { u: 5, s: 2 } } }, { cards: { a: { u: 3, s: 9 }, c: { u: 1, s: 3 } } });
    equal(Object.keys(merged.cards).sort(), ['a', 'b', 'c']);
    equal(merged.cards.a.s, 9);
    const days = state.merge('days.2030-01', { d: { '2030-01-01': { x: { ms: 5, n: 1 } } } }, { d: { '2030-01-01': { x: { ms: 3, n: 2 }, y: { ms: 7, n: 1 } } } });
    equal(days.d['2030-01-01'].x, { ms: 5, n: 2 });
    equal(days.d['2030-01-01'].y, { ms: 7, n: 1 });
    const lessons = state.merge('lessons', { done: { 'h1.1': 5 }, checks: {}, u: 1 }, { done: { 'h1.2': 6 }, checks: { h1: { score: 90 } }, u: 2 });
    equal(Object.keys(lessons.done).sort(), ['h1.1', 'h1.2']);
    ok(lessons.checks.h1, 'checkpoint kept');
  });

  test('every lesson builds, and every step in it can be asked', () => {
    let asked = 0;
    for (const lesson of content.course.lessons.values()) {
      const steps = planner.lessonSteps(lesson, state.DEFAULT_PREFS);
      ok(steps.at(-1).f === 'done', lesson.id + ' ends with done');
      for (const step of steps) {
        if (!['choose', 'build', 'make', 'type'].includes(step.f)) continue;
        const built = q.build(step);
        ok(built, `${lesson.id} ${step.item}`);
        if (built.options) {
          equal(built.options.filter(o => o.correct).length, 1, `one right answer for ${step.item} ${step.skill}`);
          ok(built.options.length >= 2, `choices for ${step.item}`);
          equal(new Set(built.options.map(o => o.label)).size, built.options.length, `distinct choices for ${step.item}`);
        }
        asked++;
      }
    }
    ok(asked > 1000, 'questions: ' + asked);
  });

  test('answer buttons never look the same, whatever readings are hidden', () => {
    const it = content.item('w:下') ?? [...content.course.items.values()].find(i => i.type === 'word' && /下/.test(i.jp));
    for (let seed = 1; seed < 40; seed++) {
      const built = q.build({ f: 'choose', item: it.id, skill: 'say', seed });
      const shown = built.options.map(o => kana.plain(o.label));
      equal(new Set(shown).size, shown.length, shown.join(' '));
    }
  });

  test('levels up to the top exam load, and their grammar can be asked', () => {
    ok(content.course.byType.word.length > 7000, 'words: ' + content.course.byType.word.length);
    ok(content.course.byType.kanji.length > 2000, 'kanji');
    // The grammar of the later stages, with or without gap fills of its own.
    const generated = content.course.byType.grammar.filter(g => content.unitById(g.unit).stage >= 3);
    ok(generated.length > 400, 'grammar points');
    for (const g of generated) {
      const built = q.build({ f: 'choose', item: g.id, skill: 'pick', n: 1, seed: 7 });
      equal(built.options.filter(o => o.correct).length, 1, g.id);
      ok(built.options.length >= 3 && srs.skillsOf(g).includes('pick'), g.id);
      for (const [n] of (g.build ?? []).entries()) {
        const order = q.build({ f: 'build', item: g.id, skill: 'build', n, seed: 7 });
        equal(order.tiles.length, order.answers[0].length, g.id);
      }
    }
  });

  test('every unit has a checkpoint of checkable questions', () => {
    for (const unit of content.course.units) {
      const steps = planner.checkpointSteps(unit, state.DEFAULT_PREFS);
      ok(steps.at(-1).f === 'verdict' && steps.length > 5, unit.id);
      for (const step of steps.slice(0, -1)) ok(q.build(step), `${unit.id} ${step.item}`);
    }
  });

  const prefs = { ...state.DEFAULT_PREFS, minutes: Array(7).fill(20) };

  test('a new learner is offered a first lesson', () => {
    const [first] = director.suggest({ left: 20, prefs, seed: 1 });
    equal(first.type, 'lesson');
    const steps = first.build();
    ok(steps.length > 5 && steps.at(-1).f === 'done', 'a whole lesson');
    ok(planner.seconds(steps) < 8 * 60, 'short enough to finish: ' + planner.seconds(steps));
  });

  test('placement stops where answers stop being right, and skipped units come back for review', () => {
    const none = createPlacement(3);
    let guard = 0;
    while (none.next() && guard++ < 200) none.answer(false);
    equal(none.result(), 0);
    const all = createPlacement(4);
    guard = 0;
    while (all.next() && guard++ < 500) all.answer(true);
    ok(guard < 60, 'someone who knows it all is through quickly: ' + guard);
    equal(all.result(), content.course.units.length);
    const some = createPlacement(5);
    const target = new Set(content.course.units.slice(0, 12).map(u => u.id));
    guard = 0;
    while (some.next() && guard++ < 500) some.answer(target.has(content.item(some.next().item).unit));
    equal(some.result(), 12, 'knows the first twelve units');
  });

  test('timing measures from sound levels', () => {
    const levels = [...Array(10).fill(0.001), ...Array(20).fill(0.2), ...Array(12).fill(0.001), ...Array(10).fill(0.2), ...Array(5).fill(0.001)];
    const m = measure(levels);
    equal([m.latencyMs, m.pauses, m.speakingMs, m.totalMs], [500, 1, 1500, 2100]);
    ok(!measure(Array(20).fill(0.001)).heard, 'silence');
  });

  test('generated text with unknown characters is spotted', () => {
    const known = new Set('わたしはねこです');
    equal(unknownShare(['わたしはねこです。'], known), 0);
    ok(unknownShare(['犬は走ります'], known) > 0.5, 'unknown');
  });

  const script = await (await fetch('./apps-script/reminders.gs', { cache: 'no-store' })).text();
  test('reminder emails go only to those who are due', () => {
    const { due, decode } = new Function(script + '\nreturn { due, decode };')();
    const learner = { reminder: { on: true, hour: 19, days: [5] }, lastStudyDay: '2026-12-31' };
    const local = { hour: 19, day: 5, date: '2027-01-01' };
    ok(due(learner, local), 'due');
    ok(!due(learner, { ...local, hour: 18 }), 'wrong hour');
    ok(!due(learner, { ...local, day: 6 }), 'wrong day');
    ok(!due({ ...learner, lastStudyDay: local.date }, local), 'already practised');
    ok(!due({ ...learner, holiday: true }, local), 'on holiday');
    ok(!due({ ...learner, lastStudyDay: '2026-10-01' }, local), 'long gone');
    const value = { mapValue: { fields: { a: { integerValue: '3' }, b: { arrayValue: { values: [{ booleanValue: true }] } } } } };
    equal(decode(value), { a: 3, b: [true] });
  });

  test('the sign-up date survives a merge from a newer phone', () => {
    const merged = state.merge('profile', { createdAt: 5, u: 1 }, { createdAt: 9, u: 2 });
    equal([merged.createdAt, merged.u], [5, 2]);
  });

  test('day keys follow the local calendar', () => {
    const d = new Date(2030, 4, 7, 23, 30);
    equal(dayKey(d.getTime()), '2030-05-07');
  });

  test('verb and adjective forms follow the rules and their exceptions', () => {
    const cases = [
      ['{食|た}べる', 'v1', 'masu', '食べます'], ['{食|た}べる', 'v1', 'te', '食べて'], ['のむ', 'v5', 'mashita', 'のみました'], ['のむ', 'v5', 'te', 'のんで'],
      ['{書|か}く', 'v5', 'te', '書いて'], ['{泳|およ}ぐ', 'v5', 'ta', '泳いだ'], ['{話|はな}す', 'v5', 'teiru', '話しています'], ['{待|ま}つ', 'v5', 'tekudasai', '待ってください'],
      ['{会|あ}う', 'v5', 'nai', '会わない'], ['{遊|あそ}ぶ', 'v5', 'tai', '遊びたいです'], ['{帰|かえ}る', 'v5', 'masen', '帰りません'], ['{行|い}く', 'iku', 'te', '行って'],
      ['する', 'suru', 'masu', 'します'], ['{勉強|べんきょう}する', 'suru', 'potential', '勉強できます'], ['ある', 'v5', 'nai', 'ない'], ['{読|よ}む', 'v5', 'passive', '読まれます'],
      ['おいしい', 'i', 'pastneg', 'おいしくなかったです'], ['いい', 'ii', 'neg', 'よくないです'], ['{静|しず}か', 'na', 'past', '静かでした'],
    ];
    for (const [word, cls, form, want] of cases) equal(kana.plain(conjugate(word, cls, form)), want, `${word} ${form}:`);
    equal(kana.reading(conjugate('{来|く}る', 'kuru', 'masu')), 'きます');
    equal(kana.reading(conjugate('{来|く}る', 'kuru', 'nai')), 'こない');
    ok(mistakes('{帰|かえ}る', 'v5', 'masu').length >= 2 && !mistakes('{帰|かえ}る', 'v5', 'masu').includes(conjugate('{帰|かえ}る', 'v5', 'masu')), 'wrong forms differ from the right one');
    ok(content.course.byType.word.filter(w => maker.classOf(w)).length > 1500, 'word types');
  });

  // These write to the in-memory state, so they come last.
  test('nothing is composed before there is anything to compose it from', () => {
    equal([maker.ready(), maker.compose(5), maker.drills(5), maker.day()], [false, [], [], null]);
  });
  test('answers schedule cards and unlock the next skill', () => {
    const it = content.item('w:あい');
    srs.record(it.id, 'mean', 3, 'choose', Date.now() - 10 * DAY);
    equal(srs.openSkills(it), ['mean']);
    srs.record(it.id, 'mean', 3, 'choose', Date.now() - 5 * DAY);
    equal(srs.openSkills(it), ['mean', 'hear']);
    ok(srs.mastery(it) > 0 && srs.mastery(it) < 1, 'mastery between');
  });

  test('a reopened unit forgets it was skipped', () => {
    const unit = content.course.units[40];
    state.putCards(unit.id, { [srs.cardId(unit.items[0].id, srs.skillsOf(unit.items[0])[0])]: { s: 9, d: 5, t: Date.now(), due: Date.now(), n: 2, l: 1, u: 1, sk: 1 } });
    state.reopen(unit.id);
    ok(!srs.cardOf(unit.items[0], srs.skillsOf(unit.items[0])[0]).sk, 'flag removed');
  });

  test('a learner who answers everything at once is seen to be ahead', () => {
    model.forgetPace();
    for (let i = 0; i < 12; i++) model.notePace(true, 2000);
    ok(model.ahead(), 'quick and right');
    model.notePace(false, 2000);
    ok(!model.ahead(), 'one miss in a short run');
    model.forgetPace();
    for (let i = 0; i < 12; i++) model.notePace(true, 9000);
    ok(!model.ahead(), 'right but slow');
    model.forgetPace();
  });

  test('what a phone heard is scored by how much came through', () => {
    ok(kana.likeness('私は学生です', '{私|わたし}は{学生|がくせい}です') === 1, 'all of it');
    const half = kana.likeness('私は', '{私|わたし}は{学生|がくせい}です');
    ok(half > 0.2 && half < 0.6, 'half of it: ' + half);
    ok(kana.likeness('こんにちは', 'さようなら') < 0.4, 'something else');
  });

  test('words from the dictionary are learned and reviewed like any other', () => {
    equal(dict.marked('食べる', 'たべる'), '{食|た}べる');
    equal(dict.marked('お金', 'おかね'), 'お{金|かね}');
    equal(dict.marked('すごい', 'すごい'), 'すごい');
    const [item] = dict.learn([['薔薇園', 'ばらえん', 'rose garden']]);
    equal([item.id, item.type, item.kana], ['w:薔薇園', 'word', 'ばらえん']);
    srs.record(item.id, 'mean', 3, 'choose', Date.now() - 10 * DAY);
    ok(srs.due(Date.now()).old.some(c => c.item === item.id), 'comes back');
    equal([...state.allCards()].filter(([id]) => id.startsWith('def:')).length, 0, 'definitions are not cards');
    ok(q.build({ f: 'choose', item: item.id, skill: 'mean', seed: 1 }).options.length === 4, 'can be asked');
  });

  test('with sound off, the skills after listening still open', () => {
    const it = content.item('w:いえ') ?? content.course.byType.word[3];
    const quietly = { ...state.prefs(), silent: true };
    for (const ago of [10, 5]) srs.record(it.id, 'mean', 3, 'choose', Date.now() - ago * DAY);
    equal(srs.openSkills(it, quietly), ['mean', 'say']);
  });

  test('applying placement marks units passed with reviews spread out', () => {
    apply(2);
    ok(srs.currentUnit().id === content.course.units[2].id, 'third unit is current');
    const { old } = srs.due(Date.now() + 40 * DAY);
    ok(old.length > 20, 'reviews come due later');
  });

  await state.wipe();
  await sentences.load(6, './content/');

  // A learner who has met everything in the hand-written stages and the one after.
  const early = content.course.units.filter(u => u.stage <= 3);
  for (const unit of early) for (const it of unit.items) srs.record(it.id, srs.skillsOf(it)[0], 3, 'choose', Date.now() - 2 * DAY);
  const made = maker.compose(400, { random: rng(5) });

  test('every sentence pattern composes something', () => {
    const later = new Set(maker.patternIds());
    const silent = Object.keys(maker.FRAMES).filter(id => !later.has(id) && !maker.compose(1, { frames: [id], random: rng(3) }).length);
    equal(silent, []);
    const missing = early.flatMap(u => u.items).filter(i => i.type === 'grammar' && maker.covers(i.id) && !maker.compose(1, { grammar: i.id, random: rng(2) }).length);
    equal(missing.map(i => i.id), []);
  });

  test('composed sentences do not run out, and use only what was met', () => {
    ok(made.length >= 390, 'made ' + made.length);
    equal(new Set(made.map(s => s.jp)).size, made.length, 'different sentences:');
    const known = new Set(early.flatMap(u => u.items).map(i => i.id));
    for (const s of made) {
      ok(s.words.every(w => known.has('w:' + w)), 'unmet word in ' + s.jp);
      ok(!/undefined|null|\{my\}|NaN|\s\s/.test(s.en + s.jp), 'broken text: ' + s.jp + ' / ' + s.en);
      ok(s.wrong.length >= 2 && !s.wrong.includes(s.en) && new Set(s.wrong).size === s.wrong.length, 'wrong answers for ' + s.en);
    }
  });

  test('a composed sentence can be built from its tiles or typed', () => {
    for (const s of made.slice(0, 120)) {
      const built = q.build({ f: 'build', gen: s, seed: 1, spare: 2 });
      const right = s.clauses.flatMap(maker.chunksOf);
      ok(q.checkOrder(built, right), 'order of ' + s.jp);
      ok(right.every(chunk => built.tiles.some(t => t.t === chunk)), 'tiles of ' + s.jp);
      const typed = q.build({ f: 'make', gen: s, seed: 1 });
      ok(q.checkTyped(typed, kana.reading(s.jp).replace(/[。、]/g, '')), 'typing ' + s.jp);
      if (s.spare.length) ok(!q.checkOrder(built, [...right.slice(0, -1), s.spare[0]]), 'a spare tile is accepted in ' + s.jp);
    }
  });

  test('verb drills have one right answer, and a made-up day has answerable questions', () => {
    const drills = maker.drills(200, { random: rng(9) });
    ok(drills.length > 150, 'drills ' + drills.length);
    for (const d of drills) {
      const built = q.build({ f: 'form', ...d, typed: false, seed: 4 });
      ok(built.options.length >= 3 && built.options.filter(o => o.correct).length === 1, 'options for ' + d.item + ' ' + d.form);
      ok(new Set(built.options.map(o => kana.plain(o.label))).size === built.options.length, 'options look alike for ' + d.item + ' ' + d.form);
      ok(q.checkTyped(q.build({ f: 'form', ...d, typed: true, seed: 4 }), kana.reading(built.options.find(o => o.correct).label)), 'typed ' + d.item);
    }
    const random = rng(11);
    const days = Array.from({ length: 40 }, () => maker.day(random)).filter(Boolean);
    ok(days.length > 35, 'days ' + days.length);
    ok(new Set(days.map(d => d.lines.map(l => l[0]).join(''))).size > 30, 'days differ');
    for (const d of days) ok(d.questions.length === 3 && d.questions.every(x => x.answer >= 0 && x.options.length >= 3 && new Set(x.options).size === x.options.length), 'questions');
  });

  // A learner who has met the whole course, for the patterns of the higher stages.
  await state.wipe();
  for (const it of content.course.items.values()) srs.record(it.id, srs.skillsOf(it)[0], 3, 'choose', Date.now() - 2 * DAY);

  test('every later grammar pattern composes sentences that can be answered', () => {
    const ids = maker.patternIds();
    ok(ids.length > 250, 'patterns ' + ids.length);
    equal(ids.filter(id => !content.course.items.get('g:' + id)), [], 'patterns for points that do not exist:');
    const random = rng(17);
    const silent = [];
    for (const id of ids) {
      const made = maker.compose(6, { frames: [id], random });
      if (!made.length) silent.push(id);
      for (const s of made) {
        ok(!/undefined|null|NaN|\s\s|[{}+]|\.\.(?!\.)/.test(s.en), id + ': broken English: ' + s.en);
        ok(!/undefined|null|NaN|[+ %]/.test(s.jp) && !/[{}|]/.test(s.jp.replace(/\{[^{}|]+\|[^{}|]+\}/g, '')), id + ': broken Japanese: ' + s.jp);
        ok(!/[\u3400-\u9fff]/.test(s.jp.replace(/\{[^{}|]+\|[^{}|]+\}/g, '')), id + ': kanji without reading: ' + s.jp);
        ok(s.wrong.length >= 2 && !s.wrong.includes(s.en) && new Set(s.wrong).size === s.wrong.length, id + ': wrong answers for ' + s.en);
        const built = q.build({ f: 'build', gen: s, seed: 1, spare: 2 });
        const right = s.clauses.flatMap(maker.chunksOf);
        ok(q.checkOrder(built, right), id + ': order of ' + s.jp);
        ok(q.checkTyped(q.build({ f: 'make', gen: s, seed: 1 }), kana.reading(s.jp).replace(/[。、]/g, '')), id + ': typing ' + s.jp);
        if (s.spare.length) ok(!q.checkOrder(built, [...right.slice(0, -1), s.spare[0]]), id + ': a spare tile is accepted in ' + s.jp);
      }
    }
    equal(silent, [], 'silent:');
  });

  await state.wipe();
  simulating = true;
  const log = OF === 1 || PART === 0 ? simulate(120, prefs) : null;
  if (log) console.log('simulation', JSON.stringify(log.summary));

  test('four months of a simulated learner: never out of things to do', () => {
    ok(log.empty === 0, 'sittings with nothing to offer: ' + log.empty);
    ok(log.summary.activities > 500, 'activities: ' + log.summary.activities);
    ok(log.summary.lessonsLastMonth > 20, 'still learning new things: ' + log.summary.lessonsLastMonth);
    ok(log.summary.unitsPassed > 15, 'units passed: ' + log.summary.unitsPassed);
  });

  test('sittings stay varied', () => {
    equal(log.repeats, 0, 'the same kind twice running');
    const counts = Object.values(log.summary.byType);
    ok(counts.length >= 9, 'kinds used: ' + Object.keys(log.summary.byType));
    ok(Math.max(...counts) / log.summary.activities < 0.4, JSON.stringify(log.summary.byType));
  });

  test('every step the director builds can be shown', () => {
    equal(log.broken.slice(0, 5), []);
  });

  test('what the learner wants changes what comes up', () => {
    const talk = goals => director.suggest({ left: 15, history: ['review', 'lesson'], prefs: { ...prefs, goals }, now: log.now, seed: 3 })
      .find(o => o.type === 'talk');
    ok(talk(['talking']).score > talk([]).score * 1.5, 'talking matters more to someone who wants to talk');
  });

  test('switched off activities are not offered', () => {
    const quiet = { ...prefs, noDraw: true, quiet: true, silent: true };
    for (let seed = 0; seed < 10; seed++) {
      for (const offer of director.suggest({ left: 20, prefs: quiet, now: log.now, seed, history: ['review'] })) {
        const steps = offer.build();
        ok(!steps.some(x => ['draw', 'shadow', 'talk', 'dictate', 'ears'].includes(x.f) || x.say), offer.type + ' drawing, talking or listening');
        ok(!steps.some(x => (x.f === 'choose' && x.skill === 'hear') || (x.f === 'read' && x.listen) || (x.f === 'story' && x.listen)), offer.type + ' needs sound');
      }
    }
  });

  simulating = false;
  test('numbers, dates and times are read as Japanese reads them', () => {
    equal([300, 350, 600, 800, 8600, 10000, 15, 3000].map(life.numberKana),
      ['さんびゃく', 'さんびゃくごじゅう', 'ろっぴゃく', 'はっぴゃく', 'はっせんろっぴゃく', 'いちまん', 'じゅうご', 'さんぜん']);
    equal([1, 8, 14, 17, 20, 21, 24].map(life.dayKana), ['ついたち', 'ようか', 'じゅうよっか', 'じゅうしちにち', 'はつか', 'にじゅういちにち', 'にじゅうよっか']);
    equal([life.timeKana(4, 0), life.timeKana(9, 30), life.timeKana(7, 10)], ['よじ', 'くじはん', 'しちじじゅっぷん']);
  });

  test('real-life tasks always have one right answer among four', () => {
    const random = rng(5);
    for (let i = 0; i < 300; i++) {
      for (const step of life.round({ silent: i % 2 === 0 }, random, 8, ['price', 'time', 'date', 'menu', 'sign', 'train'])) {
        if (step.f === 'quiz') ok(new Set(step.options).size === 4 && step.options[step.answer] !== undefined, `${step.ask}: ${step.options}`);
        else ok(step.answer > 0 && (step.say || step.big), step.ask);
      }
    }
  });

  test('ear pairs differ, and a round only asks for pairs that exist', () => {
    for (const [key, group] of Object.entries(ears.GROUPS)) {
      for (const pair of group.pairs) ok(pair.length === 2 && pair[0][0] !== pair[1][0] && pair[0][1] && pair[1][1], `${key}: ${JSON.stringify(pair)}`);
      for (const step of ears.round({ native: 'fr' }, rng(1), key)) ok(group.pairs[step.n] && (step.which === 0 || step.which === 1), key);
    }
  });

  test('pasted text is split into words, with endings undone', () => {
    const words = text => analyse(text)[0].tokens.filter(t => t.item).map(t => kana.plain(t.item.jp));
    equal(words('私は学生です。'), ['私', '学生']);
    equal(words('パンを食べました'), ['パン', '食べる']);
    equal(words('本を読んでいます'), ['ほん', '読む']);
    equal(words('高くなかった'), ['たかい']);
    equal(words('映画を見たいです'), ['映画', '見る']);
    equal(words('来週、東京に行きたい').at(-1), '行く');
  });

  const tokens = text => analyse(text)[0].tokens;
  const found = text => tokens(text).filter(t => t.item).map(t => kana.plain(t.item.jp));

  test('pasted text: particles, helpers and common endings', () => {
    ok(tokens('東京に行く').find(t => t.text === 'に').small, 'に is a particle, not two');
    equal(found('東京に行った'), ['東京', '行く'], '行った');
    equal(found('友達が来てね').at(-1), '来る', '来てね');
    ok(!found('していた').includes('指定'), 'していた is not designation');
    equal(found('映画を見よう').at(-1), '見る', 'let’s');
    equal(found('本を読めば').at(-1), '読む', 'if');
    equal(found('全部食べちゃった').at(-1), '食べる', 'casual past');
    ok(!tokens('猫がいます').at(-1).small?.startsWith('is …'), 'います alone is there is');
    ok(tokens('本を読んでいます').at(-1).small?.startsWith('is …'), 'います after て is ongoing');
  });

  test('a blank never cuts a word or its reading in two', () => {
    equal(sentences.blank('{大|おお}きい{木|き}です', 'き'), null);
    equal(sentences.blank('{妹|いもうと}です', 'もう'), null);
    equal(sentences.blank('ここでたばこを{吸|す}う', 'たばこ'), 'ここで＿＿を{吸|す}う');
    equal(sentences.blank('{水|みず}が{欲|ほ}しい', '{水|みず}'), '＿＿が{欲|ほ}しい');
    equal(sentences.blank('いけません', 'いけ'), null);
  });

  test('ん before a vowel or y is told apart', () => {
    equal(kana.toRomaji('こんや'), "kon'ya");
    equal(kana.toRomaji('こにゃ'), 'konya');
    ok(kana.matchesJapanese("kon'ya", ['こんや']) && kana.matchesJapanese('konnya', ['こんや']), 'both spellings');
    ok(kana.matchesJapanese('konnichiwa', ['こんにちは']), 'konnichiwa still works');
  });

  test('two devices keep both their saved texts and what was noticed', () => {
    const texts = state.merge('texts', { list: [{ t: '一', at: 1 }], u: 1 }, { list: [{ t: '二', at: 2 }], u: 2 });
    equal(texts.list.map(x => x.t), ['二', '一']);
    const merged = state.merge('model',
      { acc: { all: { p: 0.9, n: 50 } }, confused: { 'a b': 3 }, taste: {}, seen: { x: 5 }, u: 1 },
      { acc: { all: { p: 0.5, n: 10 } }, confused: { 'c d': 2 }, taste: {}, seen: { y: 6 }, u: 2 });
    equal([merged.acc.all.n, Object.keys(merged.confused).sort(), Object.keys(merged.seen).sort()], [50, ['a b', 'c d'], ['x', 'y']]);
  });

  test('cannot listen: sound steps go, spoken tasks become written ones', () => {
    session.startWith([{ kind: 'life', title: 'Real life', steps: [
      { f: 'quiz', say: 'よじです。', options: ['a'], answer: 0 }, { f: 'ears', group: 'long', n: 0, which: 0 }, { f: 'number', say: 'せんえんです。', answer: 1000 },
    ] }]);
    session.drop('listen');
    const steps = session.pending().blocks[0].steps;
    equal(steps.map(x => [x.f, x.say, x.big]), [['quiz', null, 'よじです。'], ['number', null, 'せんえんです。']]);
    session.abandon();
  });

  test('retaking the level test keeps what was already reviewed', () => {
    const unit = content.course.units[0];
    const id = srs.cardId(unit.items[0].id, srs.skillsOf(unit.items[0])[0]);
    state.putCards(unit.id, { [id]: { s: 99, d: 5, t: 1, due: 2, n: 7, l: 0, u: 1 } });
    apply(1);
    equal(state.card(unit.id, id).n, 7);
  });

  await state.wipe();

  test('skipping ahead leaves no trace until passed, and what was skipped too soon comes back', () => {
    const answer = right => {
      let probes = 0;
      while (session.current()?.step.probe) {
        const { step } = session.current();
        session.grade(step.item, step.skill, right ? 3 : 1, 'choose');
        session.done({ correct: right, counted: true });
        probes++;
      }
      return probes;
    };
    session.startWith([{ kind: 'leap', title: 'Skip ahead', steps: planner.leapSteps(0, 1, rng(4)) }]);
    ok(answer(true) >= 5, 'asked some questions');
    equal([...state.allCards()].length, 0, 'probing records nothing');
    session.leap(true);
    session.done({ counted: false });
    const [first, second] = content.course.units;
    ok(state.checkpoint(first.id) && first.lessonIds.every(state.lessonDone), 'first unit skipped');
    equal(srs.currentUnit().id, second.id);
    // Without a single miss the next probe looks four times as far, and failing it narrows down.
    ok(answer(false) >= 5, 'second probe');
    session.leap(false);
    equal(session.pending().blocks[0].steps.at(-1).span, 2, 'smaller step');
    session.done({ counted: false });
    for (let i = 0; i < 2; i++) {
      answer(false);
      session.leap(false);
      session.done({ counted: false });
    }
    ok(!session.pending() && !state.checkpoint(second.id), 'stops at the limit');

    // Forgetting enough of a skipped unit brings its lessons back, and teaches before asking again.
    session.startWith([{ kind: 'review', title: 'Review', steps: first.items.map(i => ({ f: 'choose', item: i.id, skill: srs.SKILLS[i.type][0] })) }]);
    const { step } = session.current();
    session.grade(step.item, step.skill, 1, 'choose');
    ok(session.pending().blocks[0].steps.some(s => s.f === 'intro' && s.item === step.item && s.again), 'taught again');
    for (const it of first.items.slice(1)) session.grade(it.id, srs.SKILLS[it.type][0], 1, 'choose');
    ok(!state.checkpoint(first.id) && !state.lessonDone(first.lessonIds[0]), 'reopened');
    equal(srs.currentUnit().id, first.id);
    state.markLesson(first.lessonIds[0]);
    ok(state.lessonDone(first.lessonIds[0]), 'can be done again');
    session.abandon();
  });

  test('a reopened unit stays reopened when two devices are merged', () => {
    const merged = state.merge('lessons', { done: { 'h1.1': 5 }, checks: { h1: { at: 5, score: 0 } }, reopened: { h1: 9 } },
      { done: { 'h1.1': 5 }, checks: { h1: { at: 5, score: 0 } } });
    equal([merged.reopened.h1, merged.done['h1.1'], merged.checks.h1.at], [9, 5, 5]);
  });

  test('a paused sitting comes back after something else is done', () => {
    session.abandon();
    session.start(20);
    const main = session.pending().startedAt;
    const step = { f: 'done', lesson: 'h1.1' };
    session.startWith([{ kind: 'input', title: 'Story', steps: [step] }], main + 1);
    equal(session.pending().fixed, true, 'the side activity is on screen');
    // A second side activity must not push the main sitting out.
    session.startWith([{ kind: 'input', title: 'Another', steps: [step] }], main + 2);
    session.shown(main + 3);
    session.done({ counted: false }, main + 4);
    ok(session.pending() && !session.pending().fixed, 'main sitting is back');
    equal(session.pending().startedAt, main);
    session.abandon();
    ok(!session.pending(), 'and can still be given up');
  });

  test('typed answers: kanji or kana, romaji habits, and I may be left out', () => {
    const model = '{私|わたし}は{学生|がくせい}です';
    for (const given of ['私は学生です', 'わたしはがくせいです', '私はがくせいです', 'gakusei desu', 'watashi wa gakusei desu']) {
      ok(kana.matchesJapanese(given, [model]), given);
    }
    ok(!kana.matchesJapanese('私は先生です', [model]), 'wrong word');
    ok(kana.matchesJapanese('shimbun', ['{新聞|しんぶん}']), 'm before b');
    ok(kana.matchesJapanese('3人', ['{三人|さんにん}']), 'digits');
  });

  test('speaking flow is graded by speed and pauses', () => {
    const said = (ms, pauses) => fluency.attempt('わたしはがくせいです', { heard: true, totalMs: ms, latencyMs: 300, pauses }, 700);
    equal(said(1600, 0).level, 'Smooth');
    equal(said(6000, 0).level, 'Word by word');
    ok(said(1600, 3).level !== 'Smooth', 'pauses count');
    equal(said(1600, 0).start, 1000);
    ok(!fluency.attempt('はい', { heard: true, totalMs: 600, latencyMs: 0, pauses: 0 }), 'too short to judge');
  });

  await state.wipe();
  test('while a checkpoint waits, no words from beyond the course are offered', () => {
    const [first] = content.course.units;
    for (const it of first.items) srs.record(it.id, srs.skillsOf(it)[0], 3, 'choose');
    first.lessonIds.forEach(state.markLesson);
    const offers = director.suggest({ left: 20, seed: 1 });
    ok(!offers.some(o => o.type === 'lesson') && offers.some(o => o.type === 'check'), offers.map(o => o.title).join());
  });

  await state.wipe();
  test('in a short sitting, reviews leave room for something else', () => {
    for (const it of content.course.byType.kana.slice(0, 60)) srs.record(it.id, 'see', 3, 'choose', Date.now() - 20 * DAY);
    const size = left => director.suggest({ left, seed: 1 }).find(o => o.type === 'review').build().length;
    ok(size(5) <= 18 && size(30) >= 30, `${size(5)} and ${size(30)}`);
  });

  await state.wipe();
  test('looks ahead that find nothing come less and less often', () => {
    apply(4);
    for (let i = 0; i < 30; i++) model.noteAnswer('see', true);
    const offered = days => director.suggest({ left: 20, history: ['review'], seed: 1, now: Date.now() + days * DAY }).some(o => o.type === 'leap');
    state.see('leap:fail');
    model.noteLeap(false);
    ok(!offered(9) && offered(11), 'ten days after the first');
    model.noteLeap(false);
    ok(!offered(19) && offered(21), 'twenty after the second');
    model.noteLeap(true);
    ok(offered(11), 'from the start again once one has been passed');
  });

  await state.wipe();
  test('producing a word counts for its meaning, and time stops at the answer', () => {
    const it = content.course.byType.word[20];
    const then = Date.now() - 60 * DAY;
    for (const skill of ['mean', 'say']) srs.record(it.id, skill, 3, 'choose', then);
    session.startWith([{ kind: 'review', title: 'Review', steps: [{ f: 'type', item: it.id, skill: 'say' }] }]);
    session.shown(Date.now() - 3000);
    const ms = session.elapsed();
    ok(ms >= 3000 && ms < 4000 && session.elapsed() === ms, 'the first look is the one that counts');
    session.grade(it.id, 'say', 3, 'type');
    ok(srs.cardOf(it, 'mean').due > Date.now(), 'the meaning is not asked as well');
    session.abandon();
  });

  await state.wipe();
  await doubts.share('');
  test('what is flagged as wrong comes up less, and practice does not run out', () => {
    const rows = sentences.rows();
    const [row] = rows;
    doubts.flag(doubts.keysOf(row[0]));
    equal([sentences.rows().length, sentences.rows().includes(row)], [rows.length - 1, false], 'a real sentence is gone');
    apply(content.course.units.filter(u => u.stage <= 2).length);
    const frames = ['act', 'go', 'there', 'describe', 'like'];
    const share = () => [5, 6, 7].reduce((sum, seed) => sum + maker.compose(100, { random: rng(seed), frames }).filter(s => s.frame === 'act').length, 0) / 300;
    const before = share();
    for (let i = 0; i < 4; i++) doubts.flag(doubts.keysOf('x' + i, 'act', []));
    const then = share();
    ok(before > 0.1 && then < before * 0.6, `a pattern flagged again and again: ${before} then ${then}`);
    equal(maker.compose(20, { random: rng(6), frames: ['act'] }).length, 20, 'still there when nothing else is');
    const ate = list => list.filter(s => s.words.includes('食べる') || s.words.includes('たべる')).length;
    const meals = () => ate(maker.compose(150, { random: rng(7), frames: ['act'] }));
    const usual = meals();
    const verb = maker.compose(150, { random: rng(7), frames: ['act'] }).flatMap(s => s.words).find(w => w === '食べる' || w === 'たべる');
    for (let i = 0; i < 6; i++) doubts.flag([`p:act+${verb}`]);
    ok(usual > 3 && meals() < usual, `one verb in one pattern: ${usual} then ${meals()}`);
  });

  await state.wipe();
  await doubts.share(JSON.stringify({ [doubts.keysOf(sentences.rows()[0][0])[0]]: 2, bad: 'x' }));
  test('what others flagged is chosen last, not hidden', () => {
    const some = sentences.rows().slice(0, 6);
    const order = sentences.choose(6, { from: some, random: rng(3) });
    ok(!sentences.choose(3, { from: some, random: rng(3) }).includes(some[0]) && sentences.rows().includes(some[0]), 'last');
    ok(order.length >= 4, 'still enough');
  });
  await doubts.share('');

  // Storage full for a moment: what could not be written goes along with the next change.
  const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); };
  await db.set('test:kept', 1);
  IDBObjectStore.prototype.put = put;
  await db.set('test:later', 2);
  const kept = [await db.get('test:kept'), await db.get('test:later')];
  await Promise.all([db.del('test:kept'), db.del('test:later')]);
  test('a change that could not be saved is saved with the next one', () => equal(kept, [1, 2]));

  await state.wipe();
  test('“I” may be said wherever it can stand', () => {
    const say = (clauses, mine = true) => maker.acceptedFor({ jp: '', clauses, mine });
    const one = say([{ free: ['{昨日|きのう}', 'うちで'], end: '{食|た}べました' }]);
    for (const x of ['{私|わたし}は{昨日|きのう}うちで', '{昨日|きのう}{私|わたし}はうちで', 'うちで{昨日|きのう}{私|わたし}は']) ok(one.includes(x + '{食|た}べました'), x);
    const two = say([{ free: [], end: ['{寒|さむ}い', 'から'] }, { free: ['まどを'], end: '{閉|し}めます' }]);
    ok(two.includes('{寒|さむ}いから{私|わたし}はまどを{閉|し}めます') && two.includes('{私|わたし}は{寒|さむ}いからまどを{閉|し}めます'), 'in either clause');
    ok(!two.some(x => x.split('{私|わたし}は').length > 2), 'but only once');
    ok(!say([{ free: ['{母|はは}は'], end: '{来|き}ます' }], false).some(x => x.includes('{私|わたし}')), 'not when it is about somebody else');
  });

  test('a skipped unit is judged by first answers, not by later forgetting', () => {
    const unit = content.course.units[40];
    const cards = unit.items.slice(0, 4).map(it => [it.id, srs.skillsOf(it)[0]]);
    const skip = () => {
      state.markPassed([unit.id], unit.lessonIds);
      state.putCards(unit.id, Object.fromEntries(cards.map(([id, skill]) => [srs.cardId(id, skill), { s: 9, d: 5, t: Date.now() - 9 * DAY, due: Date.now(), n: 2, l: 0, u: 1, sk: 1 }])));
      session.start(10);
    };
    skip();
    for (const grade of [3, 1, 1]) cards.forEach(([id, skill]) => session.grade(id, skill, grade, 'choose'));
    ok(state.checkpoint(unit.id), 'known at first, forgotten later: still passed');
    state.reopen(unit.id);
    skip();
    cards.forEach(([id, skill]) => session.grade(id, skill, 1, 'choose'));
    ok(!state.checkpoint(unit.id), 'not known at first: taught');
    session.abandon();
  });

  await state.wipe();
  test('the sentence banks follow the furthest stage reached', () => {
    equal(srs.bankStage(), 1);
    const far = content.course.units.find(u => u.stage === 4);
    state.markPassed(content.course.units.filter(u => u.order <= far.order).map(u => u.id), []);
    state.reopen(content.course.units[0].id);
    equal([srs.currentUnit().stage, srs.bankStage()], [0, 5]);
  });

  test('a card due tomorrow is due all of tomorrow, and one from the future now', () => {
    const noon = new Date(2030, 5, 10, 12).getTime();
    const card = { s: 1, d: 5, t: noon, due: noon + DAY, n: 1, l: 0 };
    equal([11, 20, 21, 24].map(h => srs.isDue(card, noon + h * DAY / 24)), [false, true, true, true]);
    ok(srs.isDue({ ...card, t: noon + 400 * DAY, due: noon + 430 * DAY }, noon), 'answered while the clock was ahead');
  });

  test('romaji as the app shows it, and kanji as a phone writes it, are right', () => {
    for (const [given, form] of [['tsuzuku', 'つづく'], ['paatii', 'パーティー'], ['tetsudau', '{手伝|てつだ}う'], ['飲みます', 'のみます'], ['面白かった', 'おもしろかった'], ['美味しくない', 'おいしくない'], ['高くない', 'たかくない']]) ok(kana.matchesJapanese(given, [form]), given);
    ok(!kana.matchesJapanese('つずく', ['つづく']), 'in kana the spelling counts');
    const sound = (given, k) => q.checkTyped({ romaji: true, accept: [k] }, given);
    equal([sound('wa', 'わ'), sound('ha', 'わ'), sound('ha', 'は'), sound('wa', 'は'), sound('si', 'し'), sound('ti', 'ティ'), sound('ji', 'ぢ'), sound('o', 'を')], [true, false, true, false, true, true, true, true]);
  });

  const drawn = await (await fetch('./content/strokes.json')).json();
  test('a well drawn look-alike does not pass, whatever the order where that is forgiven', () => {
    const of = ch => drawn[ch].map(d => hw.samplePath(d));
    const as = (asked, drew, more = {}) => hw.grade(drew, of(asked), { char: asked, ...more });
    for (const [asked, other] of [['る', 'そ'], ['五', '王'], ['天', '元'], ['忘', '忌']]) {
      const rivals = [[other, of(other)]];
      equal([as(asked, of(other), { rivals }).issues[0]?.twin ?? 'shape', as(asked, of(asked), { rivals }).pass], [as(asked, of(other)).pass ? other : 'shape', true], asked + other);
    }
    const [a, b, c] = of('土');
    for (const strokes of [[c, b, a], [b, a, c], [[...a].reverse(), c, b]]) ok(as('土', strokes, { strict: 'lenient' }).pass, 'gentle forgives the order of 土');
    equal(as('土', of('士'), { strict: 'lenient' }).issues[0].twin, '士');
  });

  test('する is found in pasted text, and endings said to children', () => {
    const found = (text, piece) => analyse(text)[0].tokens.find(t => t.text === piece);
    for (const form of ['しました', 'しません', 'しよう', 'しなければ', 'しなくて']) equal(kana.plain(found('宿題を' + form, form)?.item?.jp ?? ''), 'する', form);
    equal(kana.reading(found('早く食べなさい', '食べなさい')?.item?.jp ?? ''), 'たべる');
    ok(found('お金がなかった', 'なかった')?.small, 'なかった');
  });

  test('sentences not seen for longest come first', () => {
    const some = sentences.rows().slice(50, 90);
    const old = some.slice(0, 20);
    const before = Date.now;
    try {
      Date.now = () => before() - 300 * DAY;
      old.forEach(row => model.noteSeen(kana.plain(row[0])));
      Date.now = () => before() - DAY;
      some.slice(20).forEach(row => model.noteSeen(kana.plain(row[0])));
    } finally { Date.now = before; }
    const picked = sentences.choose(10, { from: some, random: rng(4) });
    ok(picked.filter(row => old.includes(row)).length >= 9, 'old ones');
  });

  await state.wipe();
  test('what is switched off in Settings leaves a sitting already planned', () => {
    session.startWith([{ kind: 'practice', title: 'x', steps: [
      { f: 'choose', item: 'k:あ', skill: 'see', seed: 1 }, { f: 'choose', item: 'k:い', skill: 'hear', seed: 1 }, { f: 'draw', item: 'k:い', skill: 'write', seed: 1 }] }]);
    ok(session.ahead('listen') && session.ahead('draw') && !session.ahead('speak'), 'what is ahead');
    session.drop('listen');
    ok(!session.ahead('listen') && session.ahead('draw'), 'listening is gone, drawing is not');
    equal(session.current().step.skill, 'see');
    session.abandon();
  });

  await state.wipe();
  test('an ear round planned by an older version loses the words that cannot be read yet', () => {
    ['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く', 'け', 'こ'].forEach(c => srs.record('k:' + c, 'see', 3, 'choose'));
    const pairs = ears.GROUPS.long.pairs;
    session.startWith([{ kind: 'ears', title: 'x', steps: pairs.map((_, n) => ({ f: 'ears', group: 'long', n, which: 0 })) }]);
    ok(session.ahead('unmet'), 'some cannot be read');
    session.drop('unmet');
    const left = session.current().block.steps;
    ok(left.length >= 3 && left.every(s => pairs[s.n].every(([w]) => srs.kanaAll(w))) && !session.ahead('unmet'), JSON.stringify(left));
    equal(session.pending().dropped, []);
    session.abandon();
  });

  test('every answer shows the Japanese together with its meaning', () => {
    const word = content.course.byType.word[1];
    for (const skill of ['mean', 'hear', 'say']) {
      const shown = q.told(q.build({ f: 'choose', item: word.id, skill, seed: 2 }));
      equal([shown.model, shown.en], [word.jp, word.en]);
    }
    for (const g of content.course.byType.grammar) {
      const shown = q.told(q.build({ f: 'choose', item: g.id, skill: 'pick', n: 0, seed: 2 }));
      ok(/[ぁ-ヿ]/.test(shown.model) && /[a-z]/i.test(shown.en), g.id + JSON.stringify(shown));
    }
  });

  await state.wipe();
  test('sentences wait for every one of their characters', () => {
    const kana = content.course.byType.kana;
    const last = ['ロ', 'ン', 'ラ'];
    kana.filter(it => !last.includes(it.jp)).forEach(it => srs.record(it.id, 'see', 3, 'choose'));
    ok(last.every(c => !srs.kanaAll(c)) && srs.kanaAll(kana[0].jp), 'the last ones are not met');
    content.course.byType.word.slice(0, 600).forEach(it => srs.record(it.id, 'mean', 3, 'choose'));
    ok(sentences.readable(1).length > 50, 'there is something to read');
    ok(sentences.readable(1).every(row => srs.kanaAll(row[0])), 'only characters met');
  });

  await state.wipe();
  test('a beginner is shown only characters already met', () => {
    const units = content.course.units.filter(u => u.stage === 0);
    const meet = u => u.items.forEach(it => srs.record(it.id, srs.skillsOf(it)[0], 3, 'choose'));
    const vowels = content.course.byType.kana.slice(0, 5);
    vowels.forEach(it => srs.record(it.id, 'see', 3, 'choose'));
    for (let seed = 1; seed < 40; seed++) {
      for (const it of vowels) {
        const built = q.build({ f: 'choose', item: it.id, skill: 'hear', seed });
        ok(built.options.length > 1 && built.options.every(o => srs.kanaAll(o.label)), built.options.map(o => o.label).join(' '));
      }
    }
    ok(!ears.ready(), 'no ear gym yet');
    for (const u of units) {
      meet(u);
      const word = u.items.filter(i => i.type === 'word').at(-1);
      for (let seed = 1; word && seed < 20; seed++) {
        ok(q.build({ f: 'choose', item: word.id, skill: 'say', seed }).options.every(o => srs.kanaAll(o.label)), u.id + ' ' + word.jp);
        if (ears.ready()) for (const step of ears.round(state.prefs(), rng(seed))) ok(ears.GROUPS[step.group].pairs[step.n].every(([w]) => srs.kanaAll(w)), u.id + ' ear gym');
      }
    }
    ok(ears.ready(), 'ear gym open by the end of hiragana');
  });

  await state.wipe();
  test('verbs are asked only for forms they have', () => {
    const word = jp => content.course.byType.word.find(w => kana.plain(w.jp) === jp);
    ok(!maker.formsFor(word('見える')).includes('tekudasai') && !maker.formsFor(word('愛する')).includes('potential'), 'no “please be visible”');
    ok(maker.formsFor(word('書く')).includes('tekudasai'), 'the others keep theirs');
    equal([conjugate('{問|と}う', 'v5', 'te'), conjugate('{買|か}う', 'v5', 'te')], ['{問|と}うて', '{買|か}って'], 'て form of 問う');
  });

  await state.wipe();
  test('progress follows a word that has moved to another unit', () => {
    const it = content.course.byType.word[20];
    const other = content.course.units.find(u => u.id !== it.unit).id;
    state.putCards(other, { [srs.cardId(it.id, 'mean')]: { s: 30, d: 5, t: 1, due: 2, n: 4, l: 1, u: 1 } });
    ok(!srs.introduced(it), 'not found in its new place');
    srs.rehome();
    equal([srs.cardOf(it, 'mean').n, srs.skillSummary().mean.n], [4, 1], 'found, and counted once');
  });

  return results;
}

/** Someone who practises twenty minutes a day and is right about 85% of the time. */
function simulate(days, prefs) {
  const random = rng(99);
  const out = { empty: 0, repeats: 0, broken: [], now: 0, summary: { activities: 0, lessonsLastMonth: 0, unitsPassed: 0, byType: {} } };
  let now = Date.now() + DAY;
  for (let day = 0; day < days; day++, now += DAY) {
    const history = [];
    let spent = 0;
    while (spent < 20 && history.length < 12) {
      const offers = director.suggest({ left: 20 - spent, spent, history, prefs, now, seed: day * 100 + history.length });
      if (!offers.length) { out.empty++; break; }
      const offer = offers[0];
      if (history.at(-1) === offer.type && offers.length > 1) out.repeats++;
      history.push(offer.type);
      state.see('act:' + offer.type, now);
      const steps = offer.build();
      out.summary.activities++;
      out.summary.byType[offer.type] = (out.summary.byType[offer.type] ?? 0) + 1;
      if (offer.type === 'lesson' && day >= days - 30) out.summary.lessonsLastMonth++;
      const check = { right: 0, total: 0 };
      for (const step of steps) {
        const right = random() < 0.85;
        if (step.f === 'form') model.noteAnswer('form:' + step.form, right);
        if (step.gen) model.noteSeen(kana.plain(step.gen.jp));
        if (step.gen && (step.f === 'build' || step.f === 'make')) session.composed(right, step.gen, step.f, !!step.item, now);
        if (['choose', 'type', 'build', 'make', 'cloze', 'read', 'form'].includes(step.f)) {
          const built = q.build(step);
          if (!built || (built.options && built.options.filter(o => o.correct).length !== 1)) out.broken.push(`${offer.type} ${step.f} ${step.item ?? step.gen?.jp}`);
        }
        if (step.f === 'day' && !step.questions.every(x => x.answer >= 0 && new Set(x.options).size === x.options.length)) out.broken.push(`${offer.type} day`);
        if (step.f === 'quiz' && !(new Set(step.options).size === 4 && step.answer >= 0 && step.answer < 4)) out.broken.push(`${offer.type} quiz ${step.ask} ${step.options}`);
        if (step.f === 'number' && !(step.answer > 0)) out.broken.push(`${offer.type} number ${step.answer}`);
        if (step.item && step.skill && !step.trace) {
          srs.record(step.item, step.skill, right ? 3 : 1, step.f, now);
          model.noteAnswer(step.skill, right);
        }
        if (step.f === 'read') session.understood(right, step.row, step.listen, now);
        if (step.f === 'intro') state.addActivity({ learned: 1 }, now);
        if (step.f === 'story') state.see('story:' + step.unit, now);
        if (step.f === 'read') model.noteSeen(kana.plain(step.row[0]));
        if (step.f === 'done') state.markLesson(step.lesson);
        if (step.check) { check.total++; if (right) check.right++; }
        if (step.f === 'verdict' && check.right / check.total >= 0.8) { state.markCheckpoint(step.unit, 85); out.summary.unitsPassed++; }
        state.addActivity({ ms: (planner.SECONDS[step.f] ?? 15) * 1000, n: 1, ok: right ? 1 : 0 }, now);
      }
      spent += Math.max(1, planner.seconds(steps) / 60);
    }
    out.now = now;
  }
  return out;
}
