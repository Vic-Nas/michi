// Ear training: pairs of real words that differ by one sound. The groups are the ones learners
// mix up, weighted by first language and by this learner's own answers.

import * as model from './model.js';
import { shuffle } from './util.js';
import { kanaAll, introduced } from './srs.js';
import { course } from './content.js';

const pairs = text => text.split(';').map(p => p.split('|').map(w => w.split('=')));

export const GROUPS = {
  long: {
    title: 'Long and short vowels',
    tip: 'Holding a vowel for two beats instead of one changes the word. Count the beats.',
    weight: { fr: 3, en: 3 },
    pairs: pairs('おばさん=aunt|おばあさん=grandmother;おじさん=uncle|おじいさん=grandfather;ゆき=snow|ゆうき=courage;ビル=building|ビール=beer;ここ=here|こうこう=high school;とる=to take|とおる=to pass through;くき=stem|くうき=air;ちず=map|チーズ=cheese;そこ=there|そうこ=warehouse;とり=bird|とおり=street;いえ=house|いいえ=no;え=picture|ええ=yes;しゅじん=husband|しゅうじん=prisoner;よやく=booking|ようやく=at last;かど=corner|カード=card;セル=cell|セール=sale'),
  },
  stop: {
    title: 'The small っ',
    tip: 'A small っ is a silent beat: the mouth gets ready and waits. Listen for the gap.',
    weight: { fr: 3, en: 2.5 },
    pairs: pairs('きて=come (here)|きって=a stamp;いた=was there|いった=went;おと=a sound|おっと=husband;ねこ=cat|ねっこ=root;まち=town|マッチ=match;した=below|しった=found out;もと=origin|もっと=more;そと=outside|そっと=gently;ぶか=junior colleague|ぶっか=prices;かた=shoulder|かった=bought;さか=slope|さっか=writer;はけん=dispatch|はっけん=discovery'),
  },
  breath: {
    title: 'With and without h',
    tip: 'French leaves the h silent. Japanese sounds it: a soft breath before the vowel.',
    weight: { fr: 2.5, en: 0.2 },
    pairs: pairs('はし=chopsticks|あし=foot;ひと=person|いと=thread;はる=spring|ある=there is;ひる=noon|いる=to be (there);はね=feather|あね=older sister;ほか=other|おか=hill;はれ=fine weather|あれ=that'),
  },
  glide: {
    title: 'きょ or きよ',
    tip: 'With a small ょ, ゃ or ゅ it is one beat. With the full-size kana it is two.',
    weight: { fr: 1.5, en: 2 },
    pairs: pairs('びょういん=hospital|びよういん=hair salon;きゃく=customer|きやく=rules;じゅう=ten|じゆう=freedom;りょう=dormitory|りよう=use;きょう=today|きよう=skilful;ひゃく=hundred|ひやく=a leap'),
  },
  nasal: {
    title: 'The beat of ん',
    tip: 'ん takes a whole beat of its own, even when you barely hear it.',
    weight: { fr: 2, en: 1 },
    pairs: pairs('きんえん=no smoking|きねん=commemoration;こんな=this kind of|こな=powder;かんじ=kanji|かじ=a fire;きんし=forbidden|きし=knight;こんや=tonight|こや=hut;ぶんか=culture|ぶか=junior colleague;てんき=weather|てき=enemy;しんや=late at night|しや=field of view'),
  },
};

export const nativeLang = prefs => prefs.native
  || ((globalThis.navigator?.languages ?? []).some(l => l.toLowerCase().startsWith('fr')) ? 'fr' : 'en');

// A group needs a few pairs in characters already met.
const FEW = 3;
const legible = key => {
  // っ is taught with the first words that have it.
  const small = course.byType.word.some(w => w.kana.includes('っ') && introduced(w));
  return GROUPS[key].pairs.flatMap((pair, n) => (pair.every(([w]) => kanaAll(w) && (small || !w.includes('っ'))) ? [n] : []));
};
/** Can both words of this question be read by now? */
export const readable = step => GROUPS[step.group].pairs[step.n].every(([w]) => kanaAll(w));
export const ready = () => Object.keys(GROUPS).some(key => legible(key).length >= FEW);

/** The group that most deserves practice now, with some chance for the others. */
export function chooseGroup(prefs, random = Math.random) {
  const lang = nativeLang(prefs) === 'fr' ? 'fr' : 'en';
  const open = Object.entries(GROUPS).filter(([key]) => legible(key).length >= FEW);
  const scored = (open.length ? open : Object.entries(GROUPS)).map(([key, group]) => {
    const a = model.accuracy('ear:' + key);
    const need = a.n ? 0.15 + 2.5 * (1 - a.p) : 0.8;
    return [key, group.weight[lang] * need * (0.5 + random())];
  });
  return scored.sort((a, b) => b[1] - a[1])[0][0];
}

export function round(prefs, random = Math.random, group = chooseGroup(prefs, random), count = 10) {
  const met = legible(group);
  const list = shuffle(met.length >= FEW ? met : [...GROUPS[group].pairs.keys()], random);
  return Array.from({ length: count }, (_, i) => ({
    f: 'ears', group, n: list[i % list.length], which: random() < 0.5 ? 0 : 1, first: i === 0,
  }));
}
