// Reads any Japanese the learner pastes: splits it into words, undoes the common verb and
// adjective endings, and looks each one up in the course. It works offline and never guesses
// silently: what it does not know is left unmarked.

import { course, item } from './content.js';
import { plain, isKanji } from './kana.js';

const SMALL = {
  は: 'marks the topic: “as for…”', が: 'marks the subject', を: 'marks the object', に: 'to, at, in', で: 'at, by, with', と: 'and, with; also quotes', も: 'too, also', の: 'of, ’s', へ: 'towards', や: 'and, among others', か: 'makes a question', ね: 'right? isn’t it', よ: 'I’m telling you', わ: 'gentle emphasis', な: 'joins a な-adjective to a noun; at the end, “don’t” or “how…”', ぞ: 'strong emphasis', さ: 'casual emphasis',
  から: 'from; because', まで: 'until, as far as', より: 'than', ので: 'because', のに: 'even though', けど: 'but', けれど: 'but', だけ: 'only', しか: 'only (with a negative)', など: 'and so on', くらい: 'about', ぐらい: 'about', って: 'quoting, or “as for”',
  だ: 'is (plain)', です: 'is (polite)', だった: 'was (plain)', でした: 'was (polite)', じゃない: 'is not', じゃありません: 'is not (polite)', ではありません: 'is not (polite)', でしょう: 'probably', だろう: 'probably (plain)',
  いる: 'is …ing', います: 'is …ing (polite)', いた: 'was …ing', いました: 'was …ing (polite)', いない: 'is not …ing', いません: 'is not …ing (polite)', てる: 'is …ing (casual)', ください: 'please', しまう: 'ends up', しまった: 'ended up, sadly', みる: 'try …ing', ん: 'explaining', たち: 'makes a group', ように: 'so that; in a way like', ような: 'like, such as', ようだ: 'it seems', みたい: 'like, seems', んだ: 'explains or stresses', んです: 'explains (polite)', お: 'makes a word polite', じゃ: 'well then; is (casual)', なら: 'if it is', ちゃう: 'ends up (casual)', なきゃ: 'must (casual)', さん: 'Mr, Ms', ちゃん: 'affectionate name ending', くん: 'friendly name ending',
};

// Helpers that mean this only after a て-form. Elsewhere they are ordinary verbs (猫がいます).
const HELPERS = new Set(['いる', 'います', 'いた', 'いました', 'いない', 'いません', 'みる', 'しまう', 'しまった']);
const PLAIN_VERB = { いる: 'there is (a living thing)', います: 'there is (a living thing, polite)', いた: 'there was (a living thing)', いました: 'there was (polite)', いない: 'there is not', いません: 'there is not (polite)', みる: 'to see, to look', しまう: 'to put away', しまった: 'oh no; put away' };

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
  ['ませんでした', 'polite, past, negative', masu], ['ました', 'polite past', masu], ['ません', 'polite negative', masu], ['ましょう', 'let’s', masu], ['ます', 'polite', masu],
  ['たくない', 'does not want to', masu], ['たかった', 'wanted to', masu], ['たい', 'wants to', masu], ['ながら', 'while doing', masu], ['すぎる', 'too much', masu],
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

// Early units teach some words in kana. These are how they are usually written.
const SPELLINGS = '愛=あい;家=いえ;上=うえ;青=あお;絵=え;顔=かお;木=き;駅=えき;声=こえ;池=いけ;鯉=こい;赤い=あかい;青い=あおい;大きい=おおきい;秋=あき;柿=かき;寿司=すし;朝=あさ;椅子=いす;酒=さけ;席=せき;美味しい=おいしい;手=て;口=くち;月=つき;歌=うた;靴=くつ;外=そと;下=した;明日=あした;高い=たかい;小さい=ちいさい;暑い=あつい;熱い=あつい;猫=ねこ;犬=いぬ;夏=なつ;何=なに;肉=にく;花=はな;星=ほし;船=ふね;人=ひと;魚=さかな;箸=はし;塩=しお;兄=あに;姉=あね;雨=あめ;海=うみ;町=まち;虫=むし;桃=もも;目=め;山=やま;雪=ゆき;夢=ゆめ;読む=よむ;休み=やすみ;安い=やすい;飲む=のむ;毎日=まいにち;名前=なまえ;店=みせ;耳=みみ;野菜=やさい;空=そら;春=はる;車=くるま;私=わたし;日本=にほん;本=ほん;先生=せんせい;白い=しろい;黒い=くろい;桜=さくら;寺=てら;夜=よる;古い=ふるい;見る=みる;分かる=わかる;面白い=おもしろい;綺麗=きれい;鳥=とり;簡単=かんたん;鍵=かぎ;元気=げんき;右=みぎ;銀行=ぎんこう;ご飯=ごはん;風=かぜ;水=みず;地図=ちず;数=かず;時間=じかん;涼しい=すずしい;誰=だれ;窓=まど;左=ひだり;電話=でんわ;出口=でぐち;入口=いりぐち;体=からだ;卵=たまご;続く=つづく;食べる=たべる;鞄=かばん;帽子=ぼうし;全部=ぜんぶ;多分=たぶん;鉛筆=えんぴつ;散歩=さんぽ;乾杯=かんぱい;心配=しんぱい;食べ物=たべもの;飲み物=のみもの;豚=ぶた;手紙=てがみ;お茶=おちゃ;今日=きょう;電車=でんしゃ;自転車=じてんしゃ;会社=かいしゃ;写真=しゃしん;旅行=りょこう;料理=りょうり;牛乳=ぎゅうにゅう;病院=びょういん;病気=びょうき;辞書=じしょ;授業=じゅぎょう;趣味=しゅみ;金魚=きんぎょ;学校=がっこう;切手=きって;雑誌=ざっし;切符=きっぷ;一緒に=いっしょに;お母さん=おかあさん;お父さん=おとうさん;学生=がくせい;東京=とうきょう;医者=いしゃ;日本人=にほんじん;沢山=たくさん;友達=ともだち;今=いま;中国=ちゅうごく;家=うち;歌う=うたう;弾く=ひく;喉=のど';

let built = { size: -1 };
function dictionary() {
  const words = course.byType.word;
  if (built.size === words.length) return built;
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
  built = { size: words.length, written, read };
  return built;
}

/** The dictionary entry behind a form, with the endings that were taken off. */
function lookup(form, depth = 2) {
  const { written, read } = dictionary();
  if (written.has(form)) return { item: written.get(form), notes: [] };
  if (depth < 2 && read.has(form)) return { item: read.get(form), notes: [] };
  if (!depth) return null;
  for (const [end, note, bases, only] of RULES) {
    // An adjective ending closes a word: nothing else can have been added after it.
    if (!form.endsWith(end) || (only === 'last' && depth < 2)) continue;
    for (const base of bases(form.slice(0, -end.length))) {
      const found = base !== form && lookup(base, depth - 1);
      if (found) return { item: found.item, notes: [...found.notes, note] };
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
  if (found) return { score: size + 0.3, ...found };
  // A word usually written in kanji, found in kana only: the weakest kind of evidence.
  if (read.has(piece)) return { score: piece.length > 2 ? size - 3 : 2.9, item: read.get(piece), notes: [] };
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
  return text.split(/\n+/).map(l => l.trim()).filter(Boolean).slice(0, 40).map(line => ({
    line,
    tokens: line.split(RUNS).filter(Boolean).flatMap(part => (JAPANESE.test(part) ? split(part) : [{ text: part, plain: true }])),
  }));
}
