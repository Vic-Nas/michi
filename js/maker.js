// Composes Japanese from what the learner has met: fixed sentence frames filled with known
// words. Nothing here uses AI, so it cannot invent wrong Japanese, never runs out of quota,
// and works offline. The same machinery gives near-identical wrong answers (change one slot),
// so a sentence has to be read, not guessed from a key word.

import { course } from './content.js';
import * as srs from './srs.js';
import * as model from './model.js';
import * as doubts from './doubts.js';
import { plain } from './kana.js';
import { conjugate, mistakes } from './conjugate.js';
import * as L from './lexicon.js';
import patterns from './patterns.js';
import { ORDER as EXTRA } from './dict.js';
import { shuffle, clamp } from './util.js';


// Each verb form, the grammar point that teaches it, and how to ask for it.
export const FORMS = {
  masu: ['masu', 'polite'], masen: ['masu', 'polite negative: does not'], mashita: ['mashita', 'polite past: did'], masendeshita: ['mashita', 'polite past negative: did not'],
  mashou: ['masenka', 'let’s …'], masenka: ['masenka', 'won’t you …?'], tai: ['tai', 'want to …'], takunai: ['tai', 'do not want to …'], takatta: ['tai', 'wanted to …'],
  te: ['tekudasai', 'て form (…and)'], tekudasai: ['tekudasai', 'please …'], teiru: ['teiru', 'is …ing'], temoii: ['temoii', 'may I …?'], naidekudasai: ['naidekudasai', 'please do not …'],
  nai: ['plain', 'casual negative'], ta: ['plain', 'casual past'], nakatta: ['plain', 'casual past negative'], takotoga: ['takotoga', 'have … before'],
  potential: ['n4-eru-rareru-potential', 'can …'], passive: ['n4-reru-rareru-passive', 'passive: gets …ed'], causative: ['n4-seru-saseru', 'make or let someone …'], causpass: ['n4-serareru-saserareru', 'be made to …'],
  volitional: ['n4-ou-you', 'casual “let’s …”'], ba: ['n4-ba', 'if … (ば)'], tara: ['n4-tara', 'if or when … (たら)'], nakereba: ['n5-nakereba-naranai-nakute-wa-ikenai', 'must …'],
};

// Points being taught right now, which may be used before their first card exists.
const assumed = new Set();

export const taught = id => {
  if (assumed.has(id)) return true;
  const g = course.items.get('g:' + id);
  return !!g && srs.introduced(g);
};

/** The course word behind a lexicon entry, once the learner has met it. */
function met(entry) {
  for (const id of entry.ids) {
    const it = course.items.get('w:' + id);
    if (it && srs.introduced(it)) return it;
  }
  return null;
}

const known = list => list.filter(met);
const NONE = Symbol('no sentence');
const keyOf = x => (x && typeof x === 'object' ? x.key : String(x));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const join = parts => parts.filter(Boolean).join(' ');
const ME = { key: 'me', me: true, ids: [] };
const NOTHING = { key: '-', en: '', ids: [], none: true };

function weighted(list, weight, random) {
  const weights = list.map(weight);
  let r = random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= weights[i]) < 0) return list[i];
  return list.at(-1);
}

// How far into the course the learner is: the order of the last unit with a word they have met.
// Words learnt from the dictionary belong to no unit.
let frontier = 0;
const findFrontier = () => {
  frontier = course.byType.word.reduce((far, w) => (w.order > far && w.order < EXTRA && srs.introduced(w) ? w.order : far), 0);
};

// Weak words come up more often, and so do those from the last couple of dozen units, so that
// what is composed keeps moving with the learner.
const wordWeight = entry => {
  const it = entry.ids.length ? met(entry) : null;
  return it ? (1.35 - srs.mastery(it)) * (1 + 3 * Math.max(0, 1 - (frontier - it.order) / 25)) : 1;
};
const formWeight = f => {
  const a = model.accuracy('form:' + f);
  return a.n ? 1 + 3 * (1 - a.p) : 1.6;
};

/** What a frame gets to build one sentence: slot choices that can be replayed with one changed. */
function tools(random, forced) {
  const chosen = {};
  const offered = {};
  const pick = (slot, list, weight = wordWeight) => {
    if (!list.length) throw NONE;
    offered[slot] = list;
    const v = (slot in forced && list.find(x => keyOf(x) === forced[slot])) || weighted(list, weight, random);
    chosen[slot] = keyOf(v);
    return v;
  };
  const uses = new Map();
  /** The Japanese for an entry, noting which course word was practised. */
  const w = entry => {
    const it = met(entry);
    if (!it) throw NONE;
    uses.set(it.id, it);
    return it.jp;
  };
  return { pick, w, uses, chosen, offered, random };
}

// ---------- shared pieces of frames ----------

const subjects = () => [ME, ...known(L.PEOPLE)];
const subjectWeight = x => (x.me ? 3 * Math.max(1, known(L.PEOPLE).length) : 1);
const placesFor = ids => known(ids.map(id => L.PLACES[id]));
const verbsWith = test => known(Object.values(L.VERBS).filter(v => test(v) && (!v.obj || known(L.NOUNS[v.obj]).length)));
const isPast = form => ['mashita', 'masendeshita', 'takatta'].includes(form);
const isNeg = form => ['masen', 'masendeshita', 'takunai'].includes(form);
const forms = list => list.filter(f => taught(FORMS[f][0]));
/** Those who might come to one's home: not the people who live there. */
const visitors = () => known(L.PEOPLE.filter(x => ['友達|ともだち', '先生|せんせい', '先輩', '親友', '同僚', '恋人'].includes(x.key)));
const OPEN_AIR = ['sea', 'mountain', 'lake', 'forest', 'coast', 'spa'].map(k => L.PLACES[k]);
const timesFor = (past, far = false) => known(L.TIMES.filter(t => (past ? t.when === 'past' : t.when !== 'past') && (far || !t.big)));

/** Breakfast is not eaten last night, nor dinner every morning. */
const clash = (obj, time) => (obj.meal === 'evening' && time.morning) || (obj.meal === 'morning' && time.night) || (obj.meal === 'noon' && (time.night || time.morning));

const timeChunk = (t, time) => (time.none ? null : t.w(time) + (time.topic ? 'は' : ''));
const subjectChunk = (t, subj) => (subj.me ? null : t.w(subj) + 'は');
const subjectEn = subj => (subj.me ? 'I' : cap(subj.en));
const mine = (en, whose = 'my') => en.replace('{my}', whose);
/** "I don't read books", but "I didn't read a book yesterday". */
const named = (obj, general) => (general && obj.gen) || obj.en;
/** Clothes "put on" in Japanese are, in the ている form, being worn. */
const doing = (verb, obj) => (verb.worn ? 'wearing' : verbFor(verb, obj)[3]);
/** Photos and pictures are looked at, not watched. */
const verbFor = (verb, obj) => (verb === L.VERBS.watch && obj.look ? L.LOOK : verb.en);
const at = (place, ...names) => names.some(k => L.PLACES[k] === place);
/** Nobody plays football indoors at home, drinks wine at school, or drinks water next month. */
const outOfPlace = (verb, obj, place, time = NOTHING) => (obj.outdoor && at(place, 'home', 'room')) || (obj.away && at(place, 'hotel', 'inn'))
  || (obj.inside && !place.none && !at(place, 'home', 'room')) || (obj.adult && (at(place, 'school') || time.morning))
  || (time.wide && L.suits(verb, ['wash', 'tidy', 'drink']));
/** The teacher does not visit the teacher. */
const oneself = (subj, obj) => !subj.me && subj.key === obj.key;

/** "I eat", "my mother didn't eat", "I will go". */
function predicate(subj, en, { past, neg, future }) {
  const third = !subj.me;
  const [base, he, did] = en;
  if (past) return neg ? `didn’t ${base}` : did;
  if (future) return neg ? `won’t ${base}` : `will ${base}`;
  if (neg) return `${third ? 'doesn’t' : 'don’t'} ${base}`;
  return third ? he : base;
}

/** A verb's form in Japanese, from the word the learner knows. */
function verbIn(t, verb, form) {
  const word = t.w(verb);
  const cls = classOf(met(verb));
  const out = cls && conjugate(word, cls, form);
  if (!out) throw NONE;
  return out;
}

const otherForm = (t, verb, form) => {
  const swap = { mashita: 'masu', masu: 'mashita', masen: 'masendeshita', masendeshita: 'masen', tai: 'takunai', takunai: 'tai', takatta: 'tai', masenka: 'mashou', mashou: 'masenka', tekudasai: 'naidekudasai', naidekudasai: 'tekudasai', temoii: 'tekudasai', teiru: 'masu', takotoga: 'mashita' }[form] ?? 'masu';
  return verbIn(t, verb, swap);
};

// ---------- the frames ----------
// Each returns { clauses: [{ free, end }], en, grammar, spare }. The free chunks of a clause may
// be said in any order. end comes after them: one chunk, or several that keep their order.

const one = (free, end, en, grammar, spare) => ({ clauses: [{ free: free.filter(Boolean), end }], en, grammar, spare });

const PICNIC = ['パン', 'サンドイッチ', 'お弁当', '果物', 'お菓子', 'アイスクリーム'];
const EVERYDAY = ['みず', 'パン', 'テレビ', '新聞', 'ほん', 'やさい', 'たまご', 'にく', 'さかな', '写真|しゃしん'];

export const FRAMES = {
  act(t) {
    const form = t.pick('form', forms(['masu', 'masen', 'mashita', 'masendeshita']), formWeight);
    const verb = t.pick('verb', verbsWith(v => v.obj));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]));
    const subj = t.pick('subj', subjects(), subjectWeight);
    const past = isPast(form);
    const time = t.pick('time', [NOTHING, ...timesFor(past)], x => (x.none ? 2 : 1));
    const place = t.pick('place', [NOTHING, ...placesFor(verb.at)], x => (x.none ? 2 : 1));
    // まいにち with a negative wants は, and then says something subtler than the drill means.
    if (clash(obj, time) || (isNeg(form) && time.when === 'habit') || outOfPlace(verb, obj, place, time) || (obj.own && !subj.me) || oneself(subj, obj)) throw NONE;
    // さっき is not said of what did not happen, and collecting is a habit, not a deed.
    if ((isNeg(form) && time.key === 'さっき') || (verb === L.VERBS.collect && (past || time.when === 'future'))) throw NONE;
    const verbEn = predicate(subj, verbFor(verb, obj), { past, neg: isNeg(form), future: !past && time.when === 'future' });
    const general = !past && time.when !== 'future' && (isNeg(form) || time.when === 'habit');
    return one(
      [subjectChunk(t, subj), timeChunk(t, time), place.none ? null : t.w(place) + 'で', t.w(obj) + 'を'],
      verbIn(t, verb, form),
      join([subjectEn(subj), verbEn, mine(named(obj, general)), place.none ? '' : place.at, time.en]) + '.',
      [past ? 'mashita' : 'masu', 'wodeni'],
      [otherForm(t, verb, form), t.w(obj) + 'に'],
    );
  },

  go(t) {
    if (!taught('heni')) throw NONE;
    const form = t.pick('form', forms(['masu', 'masen', 'mashita', 'masendeshita', 'tai']), formWeight);
    const verb = t.pick('verb', known(Object.values(L.MOTION)), v => (v === L.MOTION.go ? 4 : 1));
    const subj = t.pick('subj', verb === L.MOTION.come ? visitors() : subjects(), subjectWeight);
    if (form === 'tai' && !subj.me) throw NONE;
    const dest = t.pick('dest', verb === L.MOTION.go ? placesFor(Object.keys(L.PLACES).filter(k => k !== 'home' && k !== 'room')) : placesFor(['home']));
    const past = isPast(form);
    // Nobody goes abroad every morning.
    const times = timesFor(past, dest.abroad).filter(x => !(dest.far && x.when === 'habit') && !(dest.walk && x.wide)
      && !(x.when === 'habit' && (isNeg(form) || form === 'tai')) && !(isNeg(form) && x.key === 'さっき'));
    const time = t.pick('time', [NOTHING, ...times], x => (x.none ? 2 : 1));
    const rides = L.TRANSPORT.filter(x => (dest.abroad ? x.far : dest.far ? !x.near && (!x.far) : !x.far && !x.long));
    const how = verb === L.MOTION.come || dest.walk ? NOTHING : t.pick('how', [NOTHING, ...known(rides.filter(x => x.key !== '地下鉄' || !OPEN_AIR.includes(dest)))], x => (x.none ? 2 : 1));
    const companion = subj.me && verb === L.MOTION.go && taught('deto') ? t.pick('with', [NOTHING, ...known(L.PEOPLE)], x => (x.none ? 5 : 1)) : NOTHING;
    const ni = t.pick('ni', ['に', 'へ'], () => 1);
    const neg = isNeg(form);
    const verbEn = form === 'tai' ? `want to ${verb.en[0]}` : predicate(subj, verb.en, { past, neg, future: !past && time.when === 'future' });
    const where = verb === L.MOTION.go ? dest.to : verb === L.MOTION.come ? 'to my house' : '';
    const out = one(
      [subjectChunk(t, subj), timeChunk(t, time), companion.none ? null : t.w(companion) + 'と', how.none ? null : t.w(how) + (how.bare ? '' : 'で'), t.w(dest) + ni],
      verbIn(t, verb, form),
      join([subjectEn(subj), verbEn, where, how.en, companion.none ? '' : `with ${companion.en}`, time.en]) + '.',
      ['heni', past ? 'mashita' : 'masu'],
      [otherForm(t, verb, form), t.w(dest) + 'を'],
    );
    out.also = [[t.w(dest) + 'に', t.w(dest) + 'へ']];
    return out;
  },

  want(t) {
    const form = t.pick('form', forms(['tai', 'takunai', 'takatta']), formWeight);
    const verb = t.pick('verb', verbsWith(v => v.obj && v !== L.VERBS.forget));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal));
    const past = isPast(form);
    const time = t.pick('time', [NOTHING, ...timesFor(past).filter(x => x.when !== 'habit')], x => (x.none ? 3 : 1));
    const place = t.pick('place', [NOTHING, ...placesFor(verb.at)], x => (x.none ? 2 : 1));
    if (outOfPlace(verb, obj, place, time)) throw NONE;
    const head = form === 'takunai' ? 'don’t want to' : past ? 'wanted to' : 'want to';
    return one(
      [timeChunk(t, time), place.none ? null : t.w(place) + 'で', t.w(obj) + 'を'],
      verbIn(t, verb, form),
      join(['I', head, verbFor(verb, obj)[0], mine(obj.en), place.none ? '' : place.at, time.en]) + '.',
      ['tai'],
      [otherForm(t, verb, form), t.w(obj) + 'に'],
    );
  },

  invite(t) {
    const form = t.pick('form', forms(['masenka', 'mashou']), formWeight);
    const verb = t.pick('verb', verbsWith(v => ['food', 'drink', 'watching', 'sound', 'language', 'study', 'sport', 'song', 'dish', 'enjoyable'].includes(v.obj) && v !== L.VERBS.teach));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal));
    const time = t.pick('time', [NOTHING, ...timesFor(false).filter(x => x.when === 'future')], x => (x.none ? 2 : 1));
    const place = t.pick('place', [NOTHING, ...placesFor(verb.at)], x => (x.none ? 2 : 1));
    const together = t.w({ ids: ['一緒に', 'いっしょに'] });
    if (outOfPlace(verb, obj, place, time)) throw NONE;
    const what = join([verbFor(verb, obj)[0], mine(obj.en), 'together', place.none ? '' : place.at, time.en]);
    return one(
      [timeChunk(t, time), place.none ? null : t.w(place) + 'で', together, t.w(obj) + 'を'],
      verbIn(t, verb, form),
      form === 'masenka' ? `Would you like to ${what}?` : `Let’s ${what}.`,
      ['masenka'],
      [otherForm(t, verb, form)],
    );
  },

  request(t) {
    const form = t.pick('form', forms(['tekudasai', 'naidekudasai']), formWeight);
    const no = form === 'naidekudasai';
    const usable = ['open', 'close', 'show', 'wait', 'write', 'read', 'speak', 'use', 'photo', 'call', 'help', 'sit',
      ...(no ? ['forget', 'sleep', 'throwaway'] : ['memorise', 'wash', 'tidy', 'fix', 'lookup', 'choose', 'carry', 'deliver', 'send', 'lend', 'giveback', 'buy', 'make', 'hand', 'arrange', 'wrap'])];
    const verb = t.pick('verb', verbsWith(v => L.suits(v, usable)));
    const obj = verb.obj ? t.pick('obj', known(L.NOUNS[verb.obj])) : NOTHING;
    const here = verb === L.VERBS.sit ? 'ここに' : verb === L.VERBS.sleep ? null : '';
    const chunk = obj.none ? here : t.w(obj) + 'を';
    const en = join([no ? 'Please don’t' : 'Please', verbFor(verb, obj)[0], obj.none ? (verb === L.VERBS.sit ? 'here' : '') : mine(obj.en, 'your')]) + '.';
    const te = verbIn(t, verb, 'te');
    const not = verbIn(t, verb, 'nai') + 'で';
    return one([chunk || null], [no ? not : te, 'ください'], en, [no ? 'naidekudasai' : 'tekudasai'], [no ? te : not]);
  },

  may(t) {
    if (!taught('temoii')) throw NONE;
    const verb = t.pick('verb', verbsWith(v => L.suits(v, ['eat', 'drink', 'photo', 'use', 'open', 'close', 'sit', 'read', 'borrow'])));
    const obj = verb.obj ? t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal)) : NOTHING;
    const sit = verb === L.VERBS.sit;
    // "Here" goes with what one does in a place, not with opening its window.
    const here = !L.suits(verb, ['open', 'close', 'borrow']);
    const en = join(['May I', verbFor(verb, obj)[0], obj.none ? '' : mine(obj.en), here ? 'here' : '']) + '?';
    return one([!here ? null : sit ? 'ここに' : 'ここで', obj.none ? null : t.w(obj) + 'を'], [verbIn(t, verb, 'te'), 'もいいですか'], en, ['temoii'], [verbIn(t, verb, 'masu')]);
  },

  now(t) {
    if (!taught('teiru')) throw NONE;
    // Of a deed done in an instant, ている says what has come of it, not what is going on.
    const verb = t.pick('verb', verbsWith(v => v.obj && !L.suits(v, ['forget', 'memorise', 'call', 'open', 'close', 'takeoff', 'borrow', 'lend', 'collect', 'show', 'post', 'giveback', 'hand', 'invitehome', 'askout', 'visit', 'welcome', 'throwaway', 'pick', 'send', 'praise', 'enjoy'])));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]));
    const subj = t.pick('subj', subjects(), subjectWeight);
    const place = t.pick('place', [NOTHING, ...placesFor(verb.at)], x => (x.none ? 2 : 1));
    if (outOfPlace(verb, obj, place) || (obj.own && !subj.me) || oneself(subj, obj)) throw NONE;
    const now = t.w({ ids: ['今', 'いま'] });
    return one(
      [subjectChunk(t, subj), now, place.none ? null : t.w(place) + 'で', t.w(obj) + 'を'],
      [verbIn(t, verb, 'te'), 'います'],
      join([subjectEn(subj), subj.me ? 'am' : 'is', doing(verb, obj), mine(obj.en), place.none ? '' : place.at, 'right now']) + '.',
      ['teiru'],
      [verbIn(t, verb, 'masu')],
    );
  },

  ever(t) {
    if (!taught('takotoga')) throw NONE;
    const never = t.pick('never', ['no', 'yes'], () => 1) === 'yes';
    const kind = t.pick('kind', ['do', 'go'], () => 1);
    const subj = t.pick('subj', subjects(), subjectWeight);
    const have = subj.me ? 'have' : 'has';
    const end = never ? 'ありません' : 'あります';
    const done = v => [verbIn(t, v, 'ta'), 'ことが', end];
    if (kind === 'go') {
      const sights = ['temple', 'museum', 'sea', 'mountain', 'shrine', 'zoo', 'lake', 'forest', 'inn', 'history', 'spa', 'harbour'];
      const dest = t.pick('dest', placesFor(Object.keys(L.PLACES).filter(k => L.PLACES[k].city || sights.includes(k))));
      return one(
        [subjectChunk(t, subj), t.w(dest) + 'に'], done(L.MOTION.go),
        join([subjectEn(subj), have, never ? 'never' : '', 'been', dest.to]) + '.',
        ['takotoga'], [verbIn(t, L.MOTION.go, 'te')],
      );
    }
    const verb = t.pick('verb', verbsWith(v => L.suits(v, ['eat', 'drink', 'read', 'watch', 'make', 'bake'])));
    // Nobody remarks on having once drunk water.
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal && !o.own && !EVERYDAY.includes(o.key)));
    const had = verb === L.VERBS.watch ? 'seen' : verb.en[4];
    return one(
      [subjectChunk(t, subj), t.w(obj) + 'を'], done(verb),
      join([subjectEn(subj), have, never ? 'never' : '', had, mine(named(obj, never)), 'before']) + '.',
      ['takotoga'], [verbIn(t, verb, 'te')],
    );
  },

  sequence(t) {
    const kinds = [...(taught('teconnect') ? ['after'] : []), ...(taught('maeato') ? ['before'] : [])];
    const kind = t.pick('kind', kinds, () => 1);
    const form = t.pick('form', forms(['masu', 'mashita']), formWeight);
    const past = form === 'mashita';
    const able = verbsWith(v => v !== L.VERBS.teach && ['food', 'drink', 'reading', 'watching', 'study', 'sound', 'dish', 'washable', 'tidyable'].includes(v.obj) || L.suits(v, ['getup', 'sleep']));
    const first = t.pick('first', able.filter(v => (kind === 'after' ? v !== L.VERBS.sleep : v !== L.VERBS.getup)));
    const firstObj = first.obj ? t.pick('firstObj', known(L.NOUNS[first.obj])) : NOTHING;
    const second = t.pick('second', able.filter(v => v !== first && v.obj && v.obj !== first.obj));
    const secondObj = t.pick('secondObj', known(L.NOUNS[second.obj]).filter(o => !o.meal));
    const a = join([verbFor(first, firstObj)[past ? 2 : 0], firstObj.none ? '' : mine(firstObj.en)]);
    const b = join([verbFor(second, secondObj)[past ? 2 : 0], mine(secondObj.en)]);
    const start = kind === 'after' ? [verbIn(t, first, 'te'), 'から'] : [verbIn(t, first, 'dict'), 'まえに'];
    return {
      clauses: [
        { free: firstObj.none ? [] : [t.w(firstObj) + 'を'], end: start },
        { free: [t.w(secondObj) + 'を'], end: verbIn(t, second, form) },
      ],
      en: `${kind === 'after' ? 'After' : 'Before'} I ${a}, I ${b}.`,
      grammar: [kind === 'after' ? 'teconnect' : 'maeato'],
      spare: [kind === 'after' ? verbIn(t, first, 'dict') : verbIn(t, first, 'te'), otherForm(t, second, form)],
    };
  },

  like(t) {
    if (!taught('gasuki')) throw NONE;
    const how = t.pick('how', ['like', 'not', 'love', 'good', 'bad'], () => 1);
    const subj = t.pick('subj', subjects(), subjectWeight);
    const skill = how === 'good' || how === 'bad';
    if (skill && subj.me && how === 'good') throw NONE;
    const thing = t.pick('thing', known(skill ? L.SKILLS : L.LIKES));
    const [jp, adj] = { like: [['好き', 'です'], 'like'], not: [['好き', 'じゃないです'], 'not'], love: [['大好き', 'です'], 'love'], good: [['上手', 'です'], 'good'], bad: [['下手', 'です'], 'bad'] }[how];
    const word = t.w({ ids: [jp[0]] });
    const s = subjectEn(subj);
    const en = skill ? `${s} ${subj.me ? 'am' : 'is'} ${adj} at ${thing.en}.`
      : how === 'not' ? `${s} ${subj.me ? 'don’t' : 'doesn’t'} like ${thing.en}.`
        : `${s} ${how}${subj.me ? '' : 's'} ${thing.en}.`;
    return one([subjectChunk(t, subj), t.w(thing) + 'が'], [word, jp[1]], en, ['gasuki'], [t.w(thing) + 'を']);
  },

  wish(t) {
    if (!taught('gahoshii')) throw NONE;
    const form = t.pick('form', ['pres', 'neg', 'past'], () => 1);
    const thing = t.pick('thing', known(L.WANTED));
    const word = t.w({ ids: ['欲しい'] });
    const head = { pres: 'I want', neg: 'I don’t want', past: 'I wanted' }[form];
    return one([t.w(thing) + 'が'], conjugate(word, 'i', form), `${head} ${thing.en}.`, ['gahoshii'], [t.w(thing) + 'を']);
  },

  describe(t) {
    const form = t.pick('form', ['pres', 'neg', 'past', 'pastneg'], () => 1);
    const thing = t.pick('thing', known(L.THINGS));
    const adj = t.pick('adj', known(thing.adj.map(a => L.ADJ[a])));
    const word = t.w(adj);
    const cls = classOf(met(adj));
    const grammar = cls === 'na' ? 'nakeiyoushi' : 'ikeiyoushi';
    if (!cls || !taught(grammar)) throw NONE;
    const dem = taught('kosoado') && known(L.DEMONSTRATIVES).length ? t.pick('dem', known(L.DEMONSTRATIVES), () => 1) : NOTHING;
    const be = { pres: 'is', neg: 'isn’t', past: 'was', pastneg: 'wasn’t' }[form];
    const subject = dem.none ? `The ${thing.en}` : dem.en === 'That distant' ? `That ${thing.en} over there` : `${dem.en} ${thing.en}`;
    return one(
      [], [dem.none ? null : t.w(dem), t.w(thing) + 'は', conjugate(word, cls, form)].filter(Boolean),
      `${subject} ${be} ${adj.en}.`, [grammar], [conjugate(word, cls, form === 'pres' ? 'past' : 'pres')],
    );
  },

  weather(t) {
    if (!taught('ikeiyoushi')) throw NONE;
    const form = t.pick('form', ['pres', 'neg', 'past', 'pastneg'], () => 1);
    const adj = t.pick('adj', known([L.ADJ.hot, L.ADJ.cold, L.ADJ.warm, L.ADJ.cool]));
    const past = form.startsWith('past');
    const day = t.w(past ? { ids: ['昨日'] } : { ids: ['今日', 'きょう'] });
    const be = { pres: 'is', neg: 'isn’t', past: 'was', pastneg: 'wasn’t' }[form];
    return one([day + 'は'], conjugate(t.w(adj), 'i', form), `It ${be} ${adj.en} ${past ? 'yesterday' : 'today'}.`, ['ikeiyoushi'], [conjugate(t.w(adj), 'i', past ? 'pres' : 'past')]);
  },

  there(t) {
    if (!taught('arimasu') || !taught('no')) throw NONE;
    const how = t.pick('how', ['yes', 'no', 'ask'], x => (x === 'yes' ? 3 : 1));
    const thing = t.pick('thing', known(L.FINDABLE));
    const pos = t.pick('pos', known(L.POSITIONS));
    const mark = t.pick('mark', known(L.LANDMARKS));
    // Nothing is kept on or under a door, and no child sits under the fridge.
    if (['上|うえ', '下|した'].includes(pos.key) && (mark.key === 'ドア' || thing.key === '子ども')) throw NONE;
    const have = thing.alive ? 'います' : 'あります';
    const not = thing.alive ? 'いません' : 'ありません';
    const where = `${pos.en} ${mark.en}`;
    const article = /^[aeiou]/.test(thing.en) ? 'an' : 'a';
    const en = how === 'yes' ? `There is ${article} ${thing.en} ${where}.` : how === 'no' ? `There is no ${thing.en} ${where}.` : `Is there ${article} ${thing.en} ${where}?`;
    return one([`${t.w(mark)}の${t.w(pos)}に`, t.w(thing) + 'が'], how === 'yes' ? have : how === 'no' ? not : have + 'か', en, ['arimasu'], [thing.alive ? 'あります' : 'います']);
  },

  because(t) {
    if (!taught('kara')) throw NONE;
    const ids = (...x) => ({ ids: x });
    const REASONS = [
      { key: 'hot', adj: ids('暑い', 'あつい'), en: ['it is hot', 'it was hot'], then: ['water', 'window', 'swim'] },
      { key: 'cold', adj: ids('寒い'), en: ['it is cold', 'it was cold'], then: ['shut', 'tea', 'coffee'] },
      { key: 'sleepy', adj: ids('眠い'), en: ['I am sleepy', 'I was sleepy'], then: ['bed', 'coffee'] },
      { key: 'fun', adj: ids('楽しい'), en: ['it is fun', 'it was fun'], then: ['study', 'read'] },
    ].filter(r => met(r.adj));
    const ACTIONS = {
      water: [['みず', 'を'], L.VERBS.drink, 'water'], tea: [['おちゃ', 'を'], L.VERBS.drink, 'green tea'], coffee: [['コーヒー', 'を'], L.VERBS.drink, 'coffee'],
      window: [['まど', 'を'], L.VERBS.open, 'the window'], shut: [['まど', 'を'], L.VERBS.close, 'the window'], swim: [['海|うみ', 'で'], L.VERBS.swim, 'in the sea'],
      bed: [['早く', ''], L.VERBS.sleep, 'early'], study: [['日本語', 'を'], L.VERBS.study, 'Japanese'], read: [['ほん', 'を'], L.VERBS.read, 'a book'],
    };
    const form = t.pick('form', forms(['masu', 'mashita']), formWeight);
    const past = form === 'mashita';
    const why = t.pick('why', REASONS, () => 1);
    const what = t.pick('what', why.then.filter(k => met({ ids: ACTIONS[k][0][0].split('|') }) && met(ACTIONS[k][1])), () => 1);
    const [[noun, particle], verb, obj] = ACTIONS[what];
    const adj = t.w(why.adj);
    return {
      clauses: [
        { free: [], end: [past ? adj.slice(0, -1) + 'かった' : adj, 'から'] },
        { free: [t.w({ ids: noun.split('|') }) + particle], end: verbIn(t, verb, form) },
      ],
      en: `Because ${why.en[past ? 1 : 0]}, I ${verb.en[past ? 2 : 0]} ${obj}.`,
      grammar: ['kara'],
      spare: [past ? adj : adj.slice(0, -1) + 'かった', otherForm(t, verb, form)],
    };
  },

  compare(t) {
    if (!taught('yori')) throw NONE;
    const set = t.pick('set', L.COMPARE.map((s, i) => ({ ...s, key: String(i) })).filter(s => known(s.things).length > 1), () => 1);
    const things = known(set.things);
    const more = t.pick('way', ['more', 'less'], () => 1) === 'more';
    const a = t.pick('a', more ? things.slice(0, -1) : things.slice(1));
    const at = things.indexOf(a);
    const b = t.pick('b', more ? things.slice(at + 1) : things.slice(0, at));
    const adj = t.pick('adj', known((more ? set.more : set.less).map(x => L.ADJ[x])), () => 1);
    const word = t.w(adj);
    const cls = classOf(met(adj));
    return one(
      [t.w(b) + 'より', t.w(a) + 'のほうが'], conjugate(word, cls ?? 'i', 'pres'),
      `${cap(a.en)} ${set.mass ? 'is' : 'are'} ${adj.er} than ${b.en}.`, ['yori'], [t.w(a) + 'より', t.w(b) + 'のほうが'],
    );
  },

  think(t) {
    if (!taught('toomou')) throw NONE;
    const neg = t.pick('neg', ['no', 'yes'], () => 1) === 'yes';
    const thing = t.pick('thing', known(L.THINGS));
    const adj = t.pick('adj', known(thing.adj.map(a => L.ADJ[a])));
    const word = t.w(adj);
    const cls = classOf(met(adj));
    const think = t.w({ ids: ['思う'] });
    if (!cls) throw NONE;
    return one(
      [], [`この${t.w(thing)}は`, conjugate(word, cls, neg ? 'plainneg' : 'plain') + 'と', conjugate(think, 'v5', 'masu')],
      `I think this ${thing.en} ${neg ? 'isn’t' : 'is'} ${adj.en}.`, ['toomou'], [conjugate(word, cls, neg ? 'plain' : 'plainneg') + 'と'],
    );
  },

  can(t) {
    const ways = [...(taught('n4-eru-rareru-potential') ? ['potential'] : []), ...(taught('n4-koto-ga-dekiru') ? ['koto'] : [])];
    const way = t.pick('way', ways, () => 1);
    const no = t.pick('no', ['no', 'yes'], () => 1) === 'yes';
    const verb = t.pick('verb', verbsWith(v => L.suits(v, ['eat', 'drink', 'read', 'write', 'speak', 'use', 'sing', 'instrument', 'sport', 'make', 'bake', 'fix'])));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal));
    const subj = t.pick('subj', subjects(), subjectWeight);
    if (obj.own && !subj.me) throw NONE;
    const en = join([subjectEn(subj), no ? 'can’t' : 'can', verbFor(verb, obj)[0], mine(named(obj, true))]) + '.';
    const end = no ? 'ません' : 'ます';
    if (way === 'koto') {
      return one(
        [subjectChunk(t, subj), t.w(obj) + 'を'], [verbIn(t, verb, 'dict'), 'ことが', 'でき' + end], en,
        ['n4-koto-ga-dekiru'], [verbIn(t, verb, 'te')],
      );
    }
    const able = verbIn(t, verb, 'potential').slice(0, -2);
    const out = one([subjectChunk(t, subj), t.w(obj) + 'が'], able + end, en, ['n4-eru-rareru-potential'], [verbIn(t, verb, no ? 'masen' : 'masu'), t.w(obj) + 'に']);
    out.also = [[t.w(obj) + 'が', t.w(obj) + 'を']];
    return out;
  },

  must(t) {
    const kinds = [...(taught('n5-nakereba-naranai-nakute-wa-ikenai') ? ['must'] : []), ...(taught('n5-nakute-mo-ii') ? ['neednt'] : [])];
    const kind = t.pick('kind', kinds, () => 1);
    const verb = t.pick('verb', verbsWith(v => v.obj && ['food', 'drink', 'reading', 'writing', 'language', 'study', 'words', 'tidyable', 'washable', 'lookup', 'returnable', 'deliverable'].includes(v.obj) && !L.suits(v, ['borrow', 'lend'])));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal && !o.adult));
    const subj = t.pick('subj', subjects(), subjectWeight);
    const time = t.pick('time', [NOTHING, ...timesFor(false).filter(x => x.when === 'future')], x => (x.none ? 2 : 1));
    if ((obj.own && !subj.me) || outOfPlace(verb, obj, NOTHING, time)) throw NONE;
    const stem = verbIn(t, verb, 'nai').slice(0, -1);
    const must = [stem + 'ければ', 'なりません'];
    const neednt = [stem + 'くても', 'いいです'];
    const head = kind === 'must' ? (subj.me ? 'have to' : 'has to') : subj.me ? 'don’t have to' : 'doesn’t have to';
    return one(
      [subjectChunk(t, subj), timeChunk(t, time), t.w(obj) + 'を'], kind === 'must' ? must : neednt,
      join([subjectEn(subj), head, verbFor(verb, obj)[0], mine(obj.en), time.en]) + '.',
      [kind === 'must' ? 'n5-nakereba-naranai-nakute-wa-ikenai' : 'n5-nakute-mo-ii'], kind === 'must' ? neednt : must,
    );
  },

  plan(t) {
    if (!taught('n4-you-to-omou')) throw NONE;
    const verb = t.pick('verb', verbsWith(v => v.obj && ['food', 'reading', 'writing', 'watching', 'language', 'study', 'sport', 'instrument', 'dish', 'shopping', 'lesson'].includes(v.obj)));
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal));
    const time = t.pick('time', [NOTHING, ...timesFor(false).filter(x => x.when === 'future')], x => (x.none ? 2 : 1));
    const place = t.pick('place', [NOTHING, ...placesFor(verb.at)], x => (x.none ? 2 : 1));
    if (outOfPlace(verb, obj, place, time)) throw NONE;
    const think = t.w({ ids: ['思う'] });
    return one(
      [timeChunk(t, time), place.none ? null : t.w(place) + 'で', t.w(obj) + 'を'],
      [verbIn(t, verb, 'volitional') + 'と', conjugate(think, 'v5', 'teiru')],
      join(['I’m thinking of', verbFor(verb, obj)[3], mine(obj.en), place.none ? '' : place.at, time.en]) + '.',
      ['n4-you-to-omou'], [verbIn(t, verb, 'dict') + 'と'],
    );
  },

  when(t) {
    if (!taught('n4-tara')) throw NONE;
    const START = [
      { key: 'home', verb: L.MOTION.back, to: L.PLACES.home, en: 'get home' },
      { key: 'up', verb: L.VERBS.getup, en: 'get up' },
      { key: 'park', verb: { ids: ['着く'] }, to: L.PLACES.park, en: 'get to the park', does: ['food', 'drink', 'reading'], food: PICNIC },
      { key: 'library', verb: { ids: ['着く'] }, to: L.PLACES.library, en: 'get to the library', does: ['reading'] },
      { key: 'station', verb: { ids: ['着く'] }, to: L.PLACES.station, en: 'get to the station', does: ['drink', 'reading'] },
      { key: 'office', verb: { ids: ['着く'] }, to: L.PLACES.office, en: 'get to the office', does: ['drink'] },
    ].filter(x => met(x.verb) && (!x.to || met(x.to)));
    const start = t.pick('start', START, () => 1);
    const verb = t.pick('verb', verbsWith(v => v.obj && (start.does ?? ['food', 'drink', 'reading', 'watching', 'sound']).includes(v.obj)));
    // A beer is for when one is home again.
    const obj = t.pick('obj', known(L.NOUNS[verb.obj]).filter(o => !o.meal && !o.outdoor && !(o.adult && start.key !== 'home') && (!start.food || verb.obj !== 'food' || start.food.includes(o.key))));
    const cls = classOf(met(start.verb));
    const word = t.w(start.verb);
    const before = start.to ? [t.w(start.to) + 'に'] : [];
    return {
      clauses: [
        { free: before, end: conjugate(word, cls, 'tara') },
        { free: [t.w(obj) + 'を'], end: verbIn(t, verb, 'masu') },
      ],
      en: `When I ${start.en}, I ${verbFor(verb, obj)[0]} ${mine(obj.en)}.`,
      grammar: ['n4-tara'],
      spare: [conjugate(word, cls, 'dict') + 'まえに', verbIn(t, verb, 'mashita')],
    };
  },

  this(t) {
    if (!taught('desu')) throw NONE;
    const how = t.pick('how', ['is', ...(taught('janai') ? ['not'] : []), ...(taught('ka') ? ['ask'] : []), ...(taught('mo') ? ['too'] : [])], x => (x === 'is' ? 2 : 1));
    const thing = t.pick('thing', known(L.OBJECTS));
    const owner = taught('no') && !L.PUBLIC.has(thing.key) ? t.pick('owner', [NOTHING, ...known(L.OWNERS)], x => (x.none ? 2 : 0.6)) : NOTHING;
    const pointer = t.pick('pointer', known(L.POINTERS), () => 1);
    const noun = [owner.none ? null : t.w(owner) + 'の', t.w(thing)].filter(Boolean);
    const en = owner.none ? thing.en : `${owner.en} ${thing.en.replace(/^an? /, '')}`;
    const p = cap(pointer.en);
    const [end, text] = {
      is: ['です', `${p} is ${en}.`], not: ['じゃないです', `${p} is not ${en}.`],
      ask: ['ですか', `Is ${pointer.en} ${en}?`], too: ['です', `${p} is ${en} too.`],
    }[how];
    return one([], [t.w(pointer) + (how === 'too' ? 'も' : 'は'), ...noun, end], text, ['desu'], [how === 'not' ? 'です' : 'じゃないです']);
  },

  order(t) {
    if (!taught('kudasai')) throw NONE;
    const thing = t.pick('thing', known(L.ORDERS));
    const count = thing.one ? t.pick('count', [NOTHING, ...known(L.NUMBERS)], x => (x.none ? 2 : 1)) : NOTHING;
    const please = t.w({ ids: ['ください'] });
    const single = thing.a ?? (thing.one ? `${/^[aeiou]/.test(thing.one[0]) ? 'An' : 'A'} ${thing.one[0]}` : cap(thing.en));
    const en = count.none ? `${single}, please.` : `${count.en} ${thing.one[count.n]}, please.`;
    return one([t.w(thing) + 'を'], [count.none ? null : t.w(count), please].filter(Boolean), en, ['kudasai'], [t.w(thing) + 'が']);
  },
};

/** The chunks of a clause, in the order the model sentence has them. */
export const chunksOf = c => [...c.free, ...[c.end].flat()];
const text = s => s.clauses.map(c => chunksOf(c).join('')).join('、');

function run(id, random, forced = {}) {
  const t = tools(random, forced);
  try {
    const s = FRAMES[id](t);
    return { ...s, id, jp: text(s), form: t.chosen.form in FORMS ? t.chosen.form : '', uses: [...t.uses.values()], chosen: t.chosen, offered: t.offered };
  } catch (err) {
    if (err === NONE) return null;
    throw err;
  }
}

/** English sentences that differ from this one in a single slot. */
function lookalikes(s, random, count = 3) {
  const out = new Set();
  // A different verb brings a different object with it, so other single changes are tried first.
  const slots = shuffle(Object.keys(s.offered).filter(k => s.offered[k].length > 1 && k !== 'ni'), random)
    .sort((a, b) => ['verb', 'kind', 'thing', 'why'].includes(a) - ['verb', 'kind', 'thing', 'why'].includes(b));
  for (let tries = 0; out.size < count && tries < 40 && slots.length; tries++) {
    const slot = slots[tries % slots.length];
    // A wrong answer changes or adds something; only leaving a detail out would be half right.
    const others = s.offered[slot].filter(x => keyOf(x) !== s.chosen[slot] && !x.none && !L.alsoTrue(keyOf(x), s.chosen[slot]) && !(s.chosen.how === 'too' && x === 'is'));
    if (!others.length) continue;
    const alt = others[Math.floor(random() * others.length)];
    const v = run(s.id, random, { ...s.chosen, [slot]: keyOf(alt) });
    if (v && v.en !== s.en) out.add(v.en);
  }
  return [...out];
}

const orders = list => (list.length < 2 ? [list] : list.flatMap((x, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [x, ...rest])));

/** Every order of the chunks that says the same thing. */
export function answersOf(clauses) {
  return clauses.reduce((heads, c) => heads.flatMap(head => orders(c.free).map(o => [...head, ...o, ...[c.end].flat()])), [[]]);
}

const I = '{私|わたし}は';
const hasTopic = c => c.free.some(x => x.endsWith('は'));

/** Everything a learner might rightly type for a composed sentence. */
export function acceptedFor(s) {
  const say = clauses => answersOf(clauses).map(x => x.join(''));
  let list = say(s.clauses);
  // "I" is usually left out, but may be said once: at the head of any clause, or among the
  // chunks that can move, as long as the clause has no other topic.
  if (s.mine) {
    for (const [i, c] of s.clauses.entries()) {
      const head = { free: [], end: [I] };
      list.push(...say([...s.clauses.slice(0, i), ...(hasTopic(c) ? [head, c] : [{ ...c, free: [I, ...c.free] }]), ...s.clauses.slice(i + 1)]));
    }
  }
  // Each pair is one whole tile said two ways (に or へ, が or を).
  for (const [a, b] of s.also ?? []) list = [...list, ...list.map(x => x.replace(a, b)), ...list.map(x => x.replace(b, a))];
  return [...new Set([s.jp, ...list])];
}

/** Is the speaker the one it is about, without the Japanese saying so? */
const isMine = s => /\bI\b/.test(s.en) && (s.chosen.subj ?? 'me') === 'me' && !s.jp.startsWith(I);

/** The patterns the learner can be given right now. */
export function available(random = Math.random) {
  return Object.keys(FRAMES).filter(id => {
    for (let i = 0; i < 4; i++) if (run(id, random)) return true;
    return false;
  });
}

const GRAMMAR_FRAMES = {
  desu: ['this'], janai: ['this'], ka: ['this'], mo: ['this'], no: ['this', 'there'], kosoado: ['this'], kudasai: ['order'],
  masu: ['act', 'go'], wodeni: ['act', 'go'], mashita: ['act', 'go'], arimasu: ['there'], heni: ['go'], deto: ['go'],
  ikeiyoushi: ['describe', 'weather'], nakeiyoushi: ['describe'], gasuki: ['like'], gahoshii: ['wish'], tai: ['want', 'go'], masenka: ['invite'],
  tekudasai: ['request'], naidekudasai: ['request'], teconnect: ['sequence'], maeato: ['sequence'], teiru: ['now'], temoii: ['may'],
  takotoga: ['ever'], kara: ['because'], yori: ['compare'], toomou: ['think'],
  'n4-eru-rareru-potential': ['can'], 'n4-koto-ga-dekiru': ['can'], 'n5-nakereba-naranai-nakute-wa-ikenai': ['must'], 'n5-nakute-mo-ii': ['must'],
  'n4-you-to-omou': ['plan'], 'n4-tara': ['when'],
};
// Later grammar is composed from tables (patterns.js): one pattern for each point.
const later = patterns({ L, conjugate, met, classOf: it => classOf(it), NONE, known, verbsWith, subjects, subjectWeight, subjectChunk, timeChunk, mine, verbFor, outOfPlace, join, NOTHING, taught });
for (const [id, frame] of Object.entries(later)) {
  FRAMES[id] = frame;
  GRAMMAR_FRAMES[id] = [...(GRAMMAR_FRAMES[id] ?? []), id];
}
export const covers = grammarId => !!GRAMMAR_FRAMES[grammarId.slice(2)];
export const patternIds = () => Object.keys(later);

// The points each pattern practises, looked up once.
const FRAME_GRAMMAR = {};
for (const [grammar, frames] of Object.entries(GRAMMAR_FRAMES)) for (const f of frames) (FRAME_GRAMMAR[f] ??= []).push(grammar);

// How much a pattern still needs work: new and shaky grammar comes up more.
function frameWeight(id) {
  const points = (FRAME_GRAMMAR[id] ?? []).map(g => course.items.get('g:' + g)).filter(g => g && srs.introduced(g));
  const weak = points.length ? Math.max(...points.map(g => 1 - srs.mastery(g))) : 0.2;
  return clamp(0.4 + weak * 2, 0.4, 2.4) * (['this', 'order'].includes(id) && points.length && taught('masu') ? 0.3 : 1);
}

/** Is there anything to compose yet? */
export const ready = () => Object.keys(FRAMES).some(id => run(id, Math.random) || run(id, Math.random));

/**
 * Make sentences. Each one is plain data: { jp, en, wrong, clauses, spare, words, grammar, form,
 * frame, mine, also }, small enough to keep in a saved sitting. Sentences shown lately are
 * avoided. grammar limits it to one point ('g:tai'); assume lets it be a point not yet practised.
 */
export function compose(count, { random = Math.random, grammar = '', frames, assume = false } = {}) {
  if (assume && grammar) assumed.add(grammar.slice(2));
  try {
    return make(count, random, grammar, frames);
  } finally {
    assumed.clear();
  }
}

const wordOf = it => it.id.slice(2);

function make(count, random, grammar, frames) {
  findFrontier();
  // A later pattern whose point is not taught yet is left out without being tried.
  let pool = [...(frames ?? (grammar ? GRAMMAR_FRAMES[grammar.slice(2)] ?? [] : Object.keys(FRAMES)))].filter(id => !later[id] || taught(id));
  const doubted = doubts.any();
  const weights = new Map(pool.map(id => [id, frameWeight(id) * (doubted ? doubts.ofPattern(id) : 1)]));
  const fails = new Map();
  const out = [];
  const used = new Set();
  let last = '';
  for (let tries = 0; out.length < count && tries < count * 25 && pool.length;) {
    const id = weighted(pool, f => weights.get(f) * (f === last && pool.length > 1 ? 0.1 : 1), random);
    const s = run(id, random);
    if (!s) {
      // A pattern that keeps coming up empty has nothing to say yet.
      fails.set(id, (fails.get(id) ?? 0) + 1);
      if (fails.get(id) >= 12) pool = pool.filter(f => f !== id);
      continue;
    }
    // Only failures in a row count: some patterns reject many draws and still have plenty to say.
    fails.delete(id);
    tries++;
    if (used.has(s.en) || used.has(s.jp) || (model.seenOn(plain(s.jp)) && tries < count * 18)) continue;
    if (doubted && tries < count * 18 && random() > doubts.ofWords(id, s.uses.map(wordOf))) continue;
    // A misread of the grammar (alt) comes first, then misread words.
    const wrong = [...new Set([...(s.alt ?? []), ...lookalikes(s, random)])].filter(x => x !== s.en).slice(0, 3);
    if (wrong.length < 2) continue;
    used.add(s.en).add(s.jp);
    last = id;
    out.push({
      jp: s.jp, en: s.en, wrong, frame: id, form: s.form, grammar: s.grammar, clauses: s.clauses,
      mine: isMine(s), also: s.also,
      spare: [...new Set(s.spare)].filter(x => x && !s.clauses.some(c => chunksOf(c).includes(x))),
      words: s.uses.map(wordOf),
    });
  }
  return out;
}

// ---------- verb forms ----------

/** Verbs the learner knows, with their type. */
export const knownVerbs = () => course.byType.word.filter(w => ['v1', 'v5', 'iku', 'suru', 'kuru'].includes(classOf(w)) && srs.introduced(w));

export const openForms = () => Object.keys(FORMS).filter(f => taught(FORMS[f][0]));

export const classOf = it => course.classes[it.id.slice(2)];

// 愛する and its like borrow half their forms from 愛す, and not all the same ones.
const SHORT_FORMS = ['masu', 'masen', 'mashita', 'masendeshita', 'te', 'ta', 'ba', 'tara'];
const PLAIN_FORMS = ['masu', 'masen', 'mashita', 'masendeshita', 'te', 'nai', 'ta', 'nakatta', 'ba', 'tara'];

/** The forms worth asking of a verb: nobody is asked to please be visible. */
export function formsFor(verb) {
  if (classOf(verb) === 'suru' && /^.する$/u.test(plain(verb.jp))) return SHORT_FORMS;
  return L.HAPPENS.has(wordOf(verb)) ? PLAIN_FORMS : Object.keys(FORMS);
}

/** Questions on changing a verb's ending, weakest forms and verbs most often. */
export function drills(count, { random = Math.random } = {}) {
  const verbs = knownVerbs();
  const open = openForms();
  if (verbs.length < 4 || !open.length) return [];
  const doubted = doubts.any();
  const shaky = new Map(verbs.map(v => [v, 1.35 - srs.mastery(v)]));
  const out = [];
  const used = new Set();
  for (let tries = 0; out.length < count && tries < count * 10; tries++) {
    const verb = weighted(verbs, v => shaky.get(v), random);
    const forms = open.filter(f => formsFor(verb).includes(f));
    if (!forms.length) continue;
    const form = weighted(forms, formWeight, random);
    if (doubted && random() > doubts.ofPattern('form-' + form) * doubts.ofWords('form-' + form, [wordOf(verb)])) continue;
    const answer = conjugate(verb.jp, classOf(verb), form);
    if (!answer || used.has(verb.id + form) || mistakes(verb.jp, classOf(verb), form).length < 2) continue;
    used.add(verb.id + form);
    // Once a form is mostly right, it has to be typed rather than picked.
    const a = model.accuracy('form:' + form);
    out.push({ item: verb.id, form, typed: a.n >= 3 && a.p > 0.8 });
  }
  return out;
}

// ---------- a made-up day ----------

const DRINKS = () => known(L.NOUNS.drink).filter(x => !x.adult);
const SNACKS = () => known(L.NOUNS.food).filter(x => !x.meal);
const OUT_FOOD = () => known(L.NOUNS.food).filter(x => PICNIC.includes(x.key));
const MENU = () => known(L.NOUNS.food).filter(x => ['すし', 'ラーメン', 'カレー', 'ピザ', 'そば', 'てんぷら', 'ステーキ', 'さかな'].includes(x.key));
const SERVED = () => DRINKS().filter(x => x.key !== 'みず');
/** The answers to offer beside the true one: none that would be true as well. */
const beside = (list, thing) => list.filter(x => !L.alsoTrue(x.key, thing.key)).map(x => x.en);
const EVENINGS = () => [{ verb: 'watch', obj: 'watching' }, { verb: 'listen', obj: 'sound' }, { verb: 'read', obj: 'reading' }]
  .filter(o => met(L.VERBS[o.verb]) && known(L.NOUNS[o.obj]).length);
const need = x => {
  if (!x) throw NONE;
};
/** Nearby places are reached without a plane or a boat. */
const nearby = place => known(L.TRANSPORT.filter(x => !x.far && !x.long && !(x.key === '地下鉄' && OPEN_AIR.includes(place))));
const by = (t, how) => `${t.w(how)}${how.bare ? '' : 'で'}`;

/** Home again, and something done there: the last line of most days. */
function evening(d, skip) {
  const { t, who, Who, home, line, ask } = d;
  const what = t.pick('evening', EVENINGS().filter(h => h.verb !== skip).map(h => ({ ...h, key: h.verb })), () => 1);
  const verb = L.VERBS[what.verb];
  const list = known(L.NOUNS[what.obj]).filter(x => !x.outdoor);
  const thing = t.pick('thing', list);
  const back = taught('teconnect') ? `${home}に${verbIn(t, L.MOTION.back, 'te')}、` : `${home}に${verbIn(t, L.MOTION.back, 'mashita')}。`;
  line(`${back}${t.w(thing)}を${verbIn(t, verb, 'mashita')}。`, `${Who} went home and ${verbFor(verb, thing)[2]} ${thing.en}.`);
  ask(`What did ${who.en} ${verbFor(verb, thing)[0]} after getting home?`, thing.en, beside(list, thing));
}

// Each is a differently shaped day. One that needs words not yet met is passed over.
const DAYS = [
  // Breakfast, somewhere to go, something done there, home.
  d => {
    const { t, who, name, home, they, line, ask } = d;
    const OUT = [
      { place: 'library', verb: 'read', obj: 'reading' }, { place: 'cafe', verb: 'drink', obj: 'drink' },
      { place: 'park', verb: 'sport', obj: 'sport' }, { place: 'restaurant', verb: 'eat', obj: 'food' }, { place: 'school', verb: 'study', obj: 'study' },
    ].filter(o => met(L.PLACES[o.place]) && met(L.VERBS[o.verb]) && known(L.NOUNS[o.obj]).length);
    const first = t.pick('breakfast', [{ key: 'eat', verb: 'eat', list: SNACKS() }, { key: 'drink', verb: 'drink', list: DRINKS() }].filter(x => x.list.length > 2), () => 1);
    const had = t.pick('had', first.list);
    const verb = L.VERBS[first.verb];
    line(`${t.w({ ids: ['昨日'] })}、${name}は${home}で${t.w(had)}を${verbIn(t, verb, 'mashita')}。`, `Yesterday ${who.en} ${verb.en[2]} ${had.en} at home.`);
    ask(`What did ${who.en} ${verb.en[0]} at home?`, had.en, beside(first.list, had));
    const out = t.pick('out', OUT.map(o => ({ ...o, key: o.place })), () => 1);
    const place = L.PLACES[out.place];
    const how = t.pick('how', nearby(), () => 1);
    line(`${by(t, how)}${t.w(place)}へ${verbIn(t, L.MOTION.go, 'mashita')}。`, `Then ${they} went ${place.to} ${how.en}.`);
    ask(`Where did ${who.en} go?`, cap(place.en), OUT.map(o => cap(L.PLACES[o.place].en)));
    ask(`How did ${who.en} get there?`, cap(how.en), nearby().map(x => cap(x.en)));
    const doingIt = L.VERBS[out.verb];
    const list = out.verb === 'eat' ? MENU() : out.verb === 'drink' ? SERVED() : known(L.NOUNS[out.obj]).filter(x => !x.meal && !x.inside);
    const done = t.pick('done', list);
    line(`${t.w(place)}で${t.w(done)}を${verbIn(t, doingIt, 'mashita')}。`, `There ${they} ${verbFor(doingIt, done)[2]} ${done.en}.`);
    ask(`What did ${who.en} ${doingIt.en[0]} ${place.at.replace(/^at a /, 'at the ')}?`, done.en, beside(list, done));
    evening(d, out.verb);
  },

  // A trip to the shops.
  d => {
    const { t, who, name, they, line, ask } = d;
    need(met(L.VERBS.buy));
    const shops = placesFor(['store', 'market']);
    const shop = t.pick('shop', shops, () => 1);
    const how = t.pick('how', nearby(), () => 1);
    line(`${t.w({ ids: ['昨日'] })}、${name}は${by(t, how)}${t.w(shop)}へ${verbIn(t, L.MOTION.go, 'mashita')}。`, `Yesterday ${who.en} went ${shop.to} ${how.en}.`);
    ask(`How did ${who.en} get there?`, cap(how.en), nearby().map(x => cap(x.en)));
    const goods = known(L.NOUNS.shopping);
    const bought = t.pick('bought', goods);
    line(`そこで${t.w(bought)}を${verbIn(t, L.VERBS.buy, 'mashita')}。`, `There ${they} bought ${bought.en}.`);
    ask(`What did ${who.en} buy?`, bought.en, beside(goods, bought));
    need(met(L.PLACES.cafe));
    const drink = t.pick('drink', SERVED());
    line(`それから、${t.w(L.PLACES.cafe)}で${t.w(drink)}を${verbIn(t, L.VERBS.drink, 'mashita')}。`, `After that ${they} drank ${drink.en} at a café.`);
    ask(`What did ${who.en} drink?`, drink.en, SERVED().map(x => x.en));
    evening(d, 'drink');
  },

  // Cooking for a visitor.
  d => {
    const { t, who, name, home, line, ask } = d;
    need(met(L.VERBS.make) && met(L.MOTION.come));
    const dishes = known(L.NOUNS.dish).filter(x => !x.meal);
    const dish = t.pick('dish', dishes);
    line(`${t.w({ ids: ['昨日'] })}、${name}は${home}で${t.w(dish)}を${verbIn(t, L.VERBS.make, 'mashita')}。`, `Yesterday ${who.en} made ${dish.en} at home.`);
    ask(`What did ${who.en} make?`, dish.en, beside(dishes, dish));
    const others = visitors().filter(x => x.en !== who.en);
    const guest = t.pick('guest', others, () => 1);
    const how = t.pick('how', nearby(), () => 1);
    line(`${t.w(guest)}が${by(t, how)}${verbIn(t, L.MOTION.come, 'mashita')}。`, `${cap(guest.en)} came round ${how.en}.`);
    ask(`Who came round?`, cap(guest.en), others.map(x => cap(x.en)));
    ask(`How did the visitor get there?`, cap(how.en), nearby().map(x => cap(x.en)));
    const drink = t.pick('drink', SERVED());
    line(`${t.w({ ids: ['一緒に', 'いっしょに'] })}${t.w(drink)}を${verbIn(t, L.VERBS.drink, 'mashita')}。`, `They drank ${drink.en} together.`);
    ask('What did they drink together?', drink.en, SERVED().map(x => x.en));
  },

  // A day out.
  d => {
    const { t, who, name, they, line, ask } = d;
    const spots = placesFor(['park', 'sea', 'mountain', 'temple', 'shrine', 'lake', 'zoo', 'forest']);
    const spot = t.pick('spot', spots, () => 1);
    const how = t.pick('how', nearby(spot), () => 1);
    line(`${t.w({ ids: ['日曜日'] })}に${name}は${by(t, how)}${t.w(spot)}へ${verbIn(t, L.MOTION.go, 'mashita')}。`, `On Sunday ${who.en} went ${spot.to} ${how.en}.`);
    ask(`Where did ${who.en} go?`, cap(spot.en), spots.map(x => cap(x.en)));
    const things = [
      { key: 'photos', obj: { ids: ['写真', 'しゃしん'] }, verb: L.VERBS.photo, en: 'took photos' },
      { key: 'book', obj: { ids: ['ほん'] }, verb: L.VERBS.read, en: 'read a book' },
      { key: 'song', obj: { ids: ['歌', 'うた'] }, verb: L.VERBS.sing, en: 'sang songs' },
      { key: 'letter', obj: { ids: ['てがみ'] }, verb: L.VERBS.write, en: 'wrote a letter' },
      { key: 'music', obj: { ids: ['音楽'] }, verb: L.VERBS.listen, en: 'listened to music' },
    ].filter(x => met(x.obj) && met(x.verb));
    // One takes photos at a temple or a zoo; singing there would be odd.
    const did = t.pick('did', at(spot, 'temple', 'shrine', 'zoo') ? things.filter(x => x.key === 'photos') : things, () => 1);
    line(`そこで${t.w(did.obj)}を${verbIn(t, did.verb, 'mashita')}。`, `There ${they} ${did.en}.`);
    ask(`What did ${who.en} do there?`, cap(did.en), things.map(x => cap(x.en)));
    const food = t.pick('food', OUT_FOOD());
    line(`それから、${t.w(food)}を${verbIn(t, L.VERBS.eat, 'mashita')}。`, `Then ${they} ate ${food.en}.`);
    ask(`What did ${who.en} eat?`, food.en, beside(OUT_FOOD(), food));
    evening(d, did.verb === L.VERBS.read ? 'read' : did.verb === L.VERBS.listen ? 'listen' : '');
  },
];

function aDay(shape, random) {
  const t = tools(random, {});
  const who = t.pick('who', known(L.PEOPLE));
  const lines = [];
  const asked = [];
  const line = (jp, en) => lines.push([jp, en]);
  // A question is about the line just told.
  const ask = (question, answer, others) => {
    const wrong = shuffle([...new Set(others.filter(x => x !== answer))], random).slice(0, 3);
    if (wrong.length >= 2) {
      const options = shuffle([answer, ...wrong], random);
      asked.push({ line: lines.length - 1, ask: question, options, answer: options.indexOf(answer) });
    }
  };
  shape({ t, who, name: t.w(who), home: t.w(L.PLACES.home), they: who.they ?? 'they', Who: cap(who.en), line, ask });
  if (asked.length < 3) return null;
  return { lines, questions: shuffle(asked, random).slice(0, 3).sort((a, b) => a.line - b.line), words: [...t.uses.keys()].map(id => id.slice(2)) };
}

/**
 * A few sentences about somebody's day, with questions on them: connected reading or listening
 * that is new every time.
 */
export function day(random = Math.random) {
  if (!['mashita', 'wodeni', 'heni', 'deto'].every(taught)) return null;
  findFrontier();
  for (const shape of shuffle(DAYS, random)) {
    try {
      const made = aDay(shape, random);
      if (made) return made;
    } catch (err) {
      if (err !== NONE) throw err;
    }
  }
  return null;
}
