// Reads any Japanese the learner pastes: splits it into words, undoes the common verb and
// adjective endings, and looks each one up in the course and the dictionary. It never guesses
// silently: what it does not know is left unmarked.

import { course, item } from './content.js';
import * as dict from './dict.js';
import { plain, isKanji, SPELLINGS } from './kana.js';

const SMALL = {
  は: 'marks the topic: “as for…”', が: 'marks the subject', を: 'marks the object', に: 'to, at, in', で: 'at, by, with', と: 'and, with; also quotes', も: 'too, also', の: 'of, ’s', へ: 'towards', や: 'and, among others', か: 'makes a question', ね: 'right? isn’t it', よ: 'I’m telling you', わ: 'gentle emphasis', な: 'joins a な-adjective to a noun; at the end, “don’t” or “how…”', ぞ: 'strong emphasis', さ: 'casual emphasis',
  から: 'from; because', まで: 'until, as far as', より: 'than', ので: 'because', のに: 'even though', けど: 'but', けれど: 'but', だけ: 'only', しか: 'only (with a negative)', など: 'and so on', くらい: 'about', ぐらい: 'about', って: 'quoting, or “as for”',
  だ: 'is (plain)', です: 'is (polite)', だった: 'was (plain)', でした: 'was (polite)', じゃない: 'is not', じゃありません: 'is not (polite)', ではありません: 'is not (polite)', でしょう: 'probably', だろう: 'probably (plain)',
  いる: 'is …ing', います: 'is …ing (polite)', いた: 'was …ing', いました: 'was …ing (polite)', いない: 'is not …ing', いません: 'is not …ing (polite)', てる: 'is …ing (casual)', ください: 'please', しまう: 'ends up', しまった: 'ended up, sadly', みる: 'try …ing', ん: 'explaining', たち: 'makes a group', ように: 'so that; in a way like', ような: 'like, such as', ようだ: 'it seems', みたい: 'like, seems', んだ: 'explains or stresses', んです: 'explains (polite)', お: 'makes a word polite', じゃ: 'well then; is (casual)', なら: 'if it is', ちゃう: 'ends up (casual)', なきゃ: 'must (casual)', お前: 'you (rough)', あんた: 'you (blunt)', くれ: 'do it for me (casual)', じゃん: 'isn’t it (casual)', ぜ: 'rough emphasis', かな: 'I wonder', なかった: 'was not; there was not', さん: 'Mr, Ms', ちゃん: 'affectionate name ending', くん: 'friendly name ending',
};

// Helpers that mean this only after a て-form. Elsewhere they are ordinary verbs (猫がいます).
const HELPERS = new Set(['いる', 'います', 'いた', 'いました', 'いない', 'いません', 'みる', 'しまう', 'しまった', 'くれ']);
const PLAIN_VERB = { いる: 'there is (a living thing)', います: 'there is (a living thing, polite)', いた: 'there was (a living thing)', いました: 'there was (polite)', いない: 'there is not', いません: 'there is not (polite)', みる: 'to see, to look', しまう: 'to put away', しまった: 'oh no; put away', くれ: 'give me (rough)' };

// Forms of する and 来る that the ending rules would take for some other verb.
const IRREGULAR = {
  しました: ['する', 'polite past'], しません: ['する', 'polite negative'], しませんでした: ['する', 'polite, past, negative'], しましょう: ['する', 'let’s'],
  しよう: ['する', 'let’s'], しなければ: ['する', 'if not'], しなくて: ['する', 'not, and'], しなかった: ['する', 'past negative'], しないで: ['する', 'without doing'],
  しなさい: ['する', 'order (to a child)'], したい: ['する', 'wants to'], したくない: ['する', 'does not want to'], しながら: ['する', 'while doing'], しなきゃ: ['する', 'has to (casual)'],
  きました: ['来る', 'polite past'], きません: ['来る', 'polite negative'],
  した: ['する', 'past'], して: ['する', 'て-form'], したら: ['する', 'if, when'], しない: ['する', 'negative'], します: ['する', 'polite'], しろ: ['する', 'order'],
  きた: ['来る', 'past'], きて: ['来る', 'て-form'], こない: ['来る', 'negative'], きます: ['来る', 'polite'], こい: ['来る', 'order'],
};

const I_ROW = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
const A_ROW = { わ: 'う', か: 'く', が: 'ぐ', さ: 'す', た: 'つ', な: 'ぬ', ば: 'ぶ', ま: 'む', ら: 'る' };
const E_ROW = { え: 'う', け: 'く', げ: 'ぐ', せ: 'す', て: 'つ', ね: 'ぬ', べ: 'ぶ', め: 'む', れ: 'る' };
const O_ROW = { お: 'う', こ: 'く', ご: 'ぐ', そ: 'す', と: 'つ', の: 'ぬ', ぼ: 'ぶ', も: 'む', ろ: 'る' };

const swap = (stem, table) => (table[stem.at(-1)] ? [stem.slice(0, -1) + table[stem.at(-1)]] : []);
const masu = s => [...(s.endsWith('降り') ? [s.slice(0, -1) + 'る'] : []), s + 'る', ...swap(s, I_ROW), ...(s.endsWith('し') ? [s.slice(0, -1) + 'する'] : []), ...(s === 'き' || s === '来' ? ['来る', 'くる'] : [])];
const nai = s => [s + 'る', ...swap(s, A_ROW), ...(s.endsWith('し') ? [s.slice(0, -1) + 'する'] : []), ...(s === 'こ' || s === '来' ? ['来る', 'くる'] : [])];
const small = s => [...(s === '行' || s === 'い' ? [s + 'く'] : []), s + 'う', s + 'つ', s + 'る'];
const add = (...ends) => s => ends.map(e => s + e);

const RULES = [
  ['なきゃ', 'has to (casual)', nai], ['なくちゃ', 'has to (casual)', nai], ['なければ', 'if not', nai],
  ['ろ', 'order (blunt)', add('る'), 'last'], ['げ', 'order (blunt)', add('ぐ'), 'last'], ['け', 'order (blunt)', add('く'), 'last'], ['せ', 'order (blunt)', add('す'), 'last'], ['め', 'order (blunt)', add('む'), 'last'], ['え', 'order (blunt)', add('う'), 'last'],
  ['ませんでした', 'polite, past, negative', masu], ['ました', 'polite past', masu], ['ません', 'polite negative', masu], ['ましょう', 'let’s', masu], ['ます', 'polite', masu],
  ['なさい', 'order (to a child)', masu], ['たくない', 'does not want to', masu], ['たかった', 'wanted to', masu], ['たい', 'wants to', masu], ['ながら', 'while doing', masu], ['すぎる', 'too much', masu],
  ['なかった', 'past negative', nai], ['なくて', 'not, and', nai], ['ないで', 'without doing', nai], ['ない', 'negative', nai],
  ['くなかった', 'was not', add('い'), 'last'], ['くない', 'not', add('い'), 'last'], ['かった', 'past', add('い'), 'last'], ['くて', '…and (joins)', add('い'), 'last'], ['く', 'as an adverb', add('い'), 'last'],
  ['って', 'て-form', small], ['った', 'past', small], ['いて', 'て-form', add('く')], ['いた', 'past', add('く')], ['いで', 'て-form', add('ぐ')], ['いだ', 'past', add('ぐ')],
  ['して', 'て-form', add('す', 'する')], ['した', 'past', add('す', 'する')], ['んで', 'て-form', add('む', 'ぶ', 'ぬ')], ['んだ', 'past', add('む', 'ぶ', 'ぬ')],
  ['っちゃった', 'ended up (casual)', small], ['んじゃった', 'ended up (casual)', add('む', 'ぶ', 'ぬ')], ['いちゃった', 'ended up (casual)', add('く')], ['しちゃった', 'ended up (casual)', add('す', 'する')], ['ちゃった', 'ended up (casual)', add('る')], ['ちゃう', 'ends up (casual)', add('る')],
  ['ったら', 'if, when', small], ['たら', 'if, when', add('る')],
  ['て', 'て-form', add('る')], ['た', 'past', add('る')],
  ['られる', 'can be, or is done', add('る')], ['れる', 'is done to', s => swap(s, A_ROW)], ['せる', 'makes or lets do', s => swap(s, A_ROW)],
  ['る', 'can do', s => swap(s, E_ROW)],
  ['よう', 'let’s', add('る')], ['う', 'let’s', s => swap(s, O_ROW)],
  ['ければ', 'if', add('い'), 'last'], ['ば', 'if', s => swap(s, E_ROW)],
  ['そう', 'looks like', s => [...masu(s), s + 'い']],
];


let built = { size: -1 };
function dictionary() {
  const words = course.byType.word;
  const more = dict.commonWords();
  if (built.size === words.length && built.more === more.length) return built;
  const written = new Map();
  const read = new Map();
  for (const w of words) {
    const key = plain(w.jp).replace(/^[〜～]|[〜～]$/g, '');
    if (key && !written.has(key)) written.set(key, w);
  }
  for (const w of words) {
    if (w.kana.length >= 2 && !written.has(w.kana) && !read.has(w.kana)) read.set(w.kana, w);
  }
  for (const pair of SPELLINGS.split(';')) {
    const [kanji, kana] = pair.split('=');
    const word = written.get(kana);
    if (word && !written.has(kanji)) written.set(kanji, word);
  }
  if (written.has('いい')) written.set('よい', written.get('いい'));
  // Then the dictionary's common words, by spelling only: by sound alone they would be guesses.
  for (const def of more) {
    // Spelled as usual, and in the kanji of a word that is more often left in kana.
    for (const spelling of [def[0], def[3]]) if (spelling && !written.has(spelling)) written.set(spelling, dict.asWord(def));
  }
  built = { size: words.length, more: more.length, written, read };
  return built;
}

const conjugates = (word, base) => /^to |; to /.test(word.en) || (base.endsWith('い') && plain(word.jp).endsWith('い')) || base.endsWith('る') && /^be /.test(word.en);

/** The dictionary entry behind a form, with the endings that were taken off. */
function lookup(form, depth = 2) {
  const { written, read } = dictionary();
  const odd = IRREGULAR[form];
  if (odd) {
    const word = written.get(odd[0]) ?? read.get(odd[0]);
    if (word) return { item: word, notes: [odd[1]] };
  }
  if (written.has(form)) return { item: written.get(form), notes: [] };
  if (depth < 2 && read.has(form)) return { item: read.get(form), notes: [] };
  if (!depth) return null;
  for (const [end, note, bases, only] of RULES) {
    // An adjective ending closes a word: nothing else can have been added after it.
    if (!form.endsWith(end) || (only === 'last' && depth < 2)) continue;
    for (const base of bases(form.slice(0, -end.length))) {
      const found = base !== form && lookup(base, depth - 1);
      // Only verbs and い-adjectives take endings: 春 is not a verb because はる looks like one.
      if (found && conjugates(found.item, base)) return { item: found.item, notes: [...found.notes, note] };
    }
  }
  return null;
}

function match(piece) {
  const { written, read } = dictionary();
  const size = piece.length * piece.length;
  // Particles before words: に is far more often “to” than the word for two.
  if (SMALL[piece]) return { score: size + 1.2, small: SMALL[piece] };
  if (written.has(piece)) return { score: size + 1, item: written.get(piece), notes: [] };
  const found = lookup(piece);
  // A form worked out from its ending, in kana only, may be some other word: say so.
  if (found) return { score: size + 0.3, guess: ![...piece].some(isKanji), ...found };
  // A word usually written in kanji, found in kana only: the weakest kind of evidence.
  if (read.has(piece)) return { score: piece.length > 2 ? size - 3 : 2.9, item: read.get(piece), notes: [], guess: true };
  return null;
}

/** Helpers are only helpers after a て-form; otherwise show them as the verbs they are. */
function settleHelpers(tokens) {
  tokens.forEach((token, i) => {
    if (!token.small || !HELPERS.has(token.text)) return;
    const before = tokens[i - 1];
    if (before && !before.small && (before.notes?.includes('て-form') || /[てで]$/.test(before.text))) return;
    const found = lookup(token.text);
    if (found) Object.assign(token, { small: undefined, ...found });
    else token.small = PLAIN_VERB[token.text];
  });
  return tokens;
}

/** Best split of one run of Japanese, preferring long known words. */
function split(run) {
  const best = Array(run.length + 1);
  best[run.length] = { score: 0 };
  for (let i = run.length - 1; i >= 0; i--) {
    for (let j = i + 1; j <= Math.min(run.length, i + 14); j++) {
      const text = run.slice(i, j);
      const found = match(text);
      if (!found && j > i + 1) continue;
      const score = (found?.score ?? 0) + best[j].score;
      // On equal scores the longer word wins: 来て is a verb, not 来 and 手.
      if (!best[i] || score >= best[i].score) best[i] = { score, next: j, token: { ...found, text, score: undefined } };
    }
  }
  const out = [];
  for (let i = 0; i < run.length; i = best[i].next) {
    const token = best[i].token;
    const unknown = !token.item && !token.small;
    const kanji = unknown && isKanji(token.text) ? item('j:' + token.text) : null;
    const last = out.at(-1);
    if (kanji) out.push({ ...token, kanji });
    else if (unknown && last && !last.item && !last.small && !last.kanji && !last.plain && !isKanji(token.text)) last.text += token.text;
    else out.push(token);
  }
  return settleHelpers(out);
}

const JAPANESE = /[\u3041-\u309f\u30a1-\u30ff\u3400-\u9fff々]/;
const RUNS = /([\u3041-\u309f\u30a1-\u30fa\u30fc\u3400-\u9fff々]+)/;

/** Lines of tokens. A token is { text, item?, small?, kanji?, notes?, plain? }. */
export function analyse(text) {
  return text.split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 300).map(line => ({
    line,
    tokens: line.split(RUNS).filter(Boolean).flatMap(part => (JAPANESE.test(part) ? split(part) : [{ text: part, plain: true }])),
  }));
}
