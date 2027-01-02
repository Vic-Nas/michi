// Kana conversion, furigana markup and answer normalisation.
//
// Japanese text in the course content is written with inline readings, like
// "{私|わたし}は{学生|がくせい}です". plain() gives the written form, reading() the kana form.

const MARK = /\{([^|{}]+)\|([^|{}]+)\}/g;

export const plain = s => s.replace(MARK, '$1');
export const reading = s => s.replace(MARK, '$2');

/** Split marked-up text into [{t, r}] chunks, r is null where no furigana applies. */
export function chunks(s) {
  const out = [];
  let last = 0;
  for (const m of s.matchAll(MARK)) {
    if (m.index > last) out.push({ t: s.slice(last, m.index), r: null });
    out.push({ t: m[1], r: m[2] });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last), r: null });
  return out;
}

export const isKanji = ch => /[\u3400-\u9fff々]/.test(ch);

export const toHiragana = s =>
  s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

const ROWS = [
  ['', 'あ い う え お', 'a i u e o'],
  ['k', 'か き く け こ', 'ka ki ku ke ko'],
  ['g', 'が ぎ ぐ げ ご', 'ga gi gu ge go'],
  ['s', 'さ し す せ そ', 'sa shi su se so'],
  ['z', 'ざ じ ず ぜ ぞ', 'za ji zu ze zo'],
  ['t', 'た ち つ て と', 'ta chi tsu te to'],
  ['d', 'だ ぢ づ で ど', 'da ji zu de do'],
  ['n', 'な に ぬ ね の', 'na ni nu ne no'],
  ['h', 'は ひ ふ へ ほ', 'ha hi fu he ho'],
  ['b', 'ば び ぶ べ ぼ', 'ba bi bu be bo'],
  ['p', 'ぱ ぴ ぷ ぺ ぽ', 'pa pi pu pe po'],
  ['m', 'ま み む め も', 'ma mi mu me mo'],
  ['y', 'や ゆ よ', 'ya yu yo'],
  ['r', 'ら り る れ ろ', 'ra ri ru re ro'],
  ['w', 'わ を', 'wa wo'],
];

const TO_ROMAJI = new Map();
for (const [, kana, roma] of ROWS) {
  const r = roma.split(' ');
  kana.split(' ').forEach((k, i) => TO_ROMAJI.set(k, r[i]));
}
TO_ROMAJI.set('ん', 'n');

// Combined sounds (きゃ, しゅ, ちょ and friends).
const Y = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
for (const base of 'きぎしじちにひびぴみり') {
  const stem = TO_ROMAJI.get(base).slice(0, -1);
  for (const [small, vowel] of Object.entries(Y)) {
    const glide = ['し', 'じ', 'ち'].includes(base) ? '' : 'y';
    TO_ROMAJI.set(base + small, stem + glide + vowel);
  }
}
// Sounds used in loan words.
Object.entries({
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di', でゅ: 'dyu',
  とぅ: 'tu', どぅ: 'du', うぃ: 'wi', うぇ: 'we', うぉ: 'wo', しぇ: 'she', じぇ: 'je',
  ちぇ: 'che', ゔ: 'vu', ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo', つぁ: 'tsa',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
}).forEach(([k, r]) => TO_ROMAJI.set(k, r));

const TO_KANA = new Map();
for (const [k, r] of TO_ROMAJI) if (!TO_KANA.has(r)) TO_KANA.set(r, k);
// Other common spellings.
Object.entries({
  si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'でぃ', du: 'づ', wo: 'を', ji: 'じ', zu: 'ず',
  sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  thi: 'てぃ', dhi: 'でぃ', nn: 'ん', "n'": 'ん', la: 'ら', li: 'り', lu: 'る', le: 'れ', lo: 'ろ',
}).forEach(([r, k]) => TO_KANA.set(r, k));

// Early units teach some words in kana. These are how they are usually written.
export const SPELLINGS = '鮭=さけ;入り口=いりぐち;海老=えび;蕎麦=そば;天ぷら=てんぷら;蛸=たこ;愛=あい;家=いえ;上=うえ;青=あお;絵=え;顔=かお;木=き;駅=えき;声=こえ;池=いけ;鯉=こい;赤い=あかい;青い=あおい;大きい=おおきい;秋=あき;柿=かき;寿司=すし;朝=あさ;椅子=いす;酒=さけ;席=せき;美味しい=おいしい;手=て;口=くち;月=つき;歌=うた;靴=くつ;外=そと;下=した;明日=あした;高い=たかい;小さい=ちいさい;暑い=あつい;熱い=あつい;猫=ねこ;犬=いぬ;夏=なつ;何=なに;肉=にく;花=はな;星=ほし;船=ふね;人=ひと;魚=さかな;箸=はし;塩=しお;兄=あに;姉=あね;雨=あめ;海=うみ;町=まち;虫=むし;桃=もも;目=め;山=やま;雪=ゆき;夢=ゆめ;読む=よむ;休み=やすみ;安い=やすい;飲む=のむ;毎日=まいにち;名前=なまえ;店=みせ;耳=みみ;野菜=やさい;空=そら;春=はる;車=くるま;私=わたし;日本=にほん;本=ほん;先生=せんせい;白い=しろい;黒い=くろい;桜=さくら;寺=てら;夜=よる;古い=ふるい;見る=みる;分かる=わかる;面白い=おもしろい;綺麗=きれい;鳥=とり;簡単=かんたん;鍵=かぎ;元気=げんき;右=みぎ;銀行=ぎんこう;ご飯=ごはん;風=かぜ;水=みず;地図=ちず;数=かず;時間=じかん;涼しい=すずしい;誰=だれ;窓=まど;左=ひだり;電話=でんわ;出口=でぐち;入口=いりぐち;体=からだ;卵=たまご;続く=つづく;食べる=たべる;鞄=かばん;帽子=ぼうし;全部=ぜんぶ;多分=たぶん;鉛筆=えんぴつ;散歩=さんぽ;乾杯=かんぱい;心配=しんぱい;食べ物=たべもの;飲み物=のみもの;豚=ぶた;手紙=てがみ;お茶=おちゃ;今日=きょう;電車=でんしゃ;自転車=じてんしゃ;会社=かいしゃ;写真=しゃしん;旅行=りょこう;料理=りょうり;牛乳=ぎゅうにゅう;病院=びょういん;病気=びょうき;辞書=じしょ;授業=じゅぎょう;趣味=しゅみ;金魚=きんぎょ;学校=がっこう;切手=きって;雑誌=ざっし;切符=きっぷ;一緒に=いっしょに;お母さん=おかあさん;お父さん=おとうさん;学生=がくせい;東京=とうきょう;医者=いしゃ;日本人=にほんじん;沢山=たくさん;友達=ともだち;今=いま;中国=ちゅうごく;家=うち;歌う=うたう;弾く=ひく;喉=のど';

const VOWEL_KANA = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' };
const MACRONS = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'ou', â: 'aa', î: 'ii', û: 'uu', ê: 'ee', ô: 'ou' };

/** Kana that sound the same, reduced to one spelling, so a listening question stays fair. */
export const soundOf = kana => toHiragana(kana).replace(/を/g, 'お').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず');

/** "うし.ろ" means the character reads うし and ろ is written after it. */
export const withEnding = reading => reading.replace(/\.(.+)$/, '($1)');

export function toRomaji(kana) {
  // In these two greetings the final は is said wa.
  const s = toHiragana(kana).replace(/(こんにち|こんばん)は/g, '$1わ');
  let out = '';
  let double = false;
  for (let i = 0; i < s.length; i++) {
    const pair = s.slice(i, i + 2);
    if (s[i] === 'っ') { double = true; continue; }
    if (s[i] === 'ー') { out += out.slice(-1); continue; }
    let r = TO_ROMAJI.get(pair);
    if (r) i++;
    else if (s[i] === 'ん' && /[あいうえおやゆよ]/.test(s[i + 1] ?? '')) r = "n'";
    else r = TO_ROMAJI.get(s[i]) ?? s[i];
    if (double) { r = r[0] + r; double = false; }
    out += r;
  }
  return out;
}

export function romajiToKana(input) {
  const s = input.toLowerCase().replace(/[āīūēōâîûêô]/g, c => MACRONS[c]);
  let out = '';
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === '-') { out += 'ー'; i++; continue; }
    // "shimbun", "sempai": ん is often written m before b and p.
    if (c === 'm' && (s[i + 1] === 'b' || s[i + 1] === 'p')) { out += 'ん'; i++; continue; }
    if (!/[a-z']/.test(c)) { out += c; i++; continue; }
    // "kk", "tt" and similar make a small tsu. "nn" is the syllable ん.
    if (c !== 'n' && c === s[i + 1] && !'aiueo'.includes(c)) { out += 'っ'; i++; continue; }
    if (c === 't' && s[i + 1] === 'c' && s[i + 2] === 'h') { out += 'っ'; i++; continue; }
    if (c === 'n') {
      const next = s[i + 1];
      if (next === "'") { out += 'ん'; i += 2; continue; }
      if (next === 'n') {
        // "konnichiwa": ん followed by に. A final or pre-consonant "nn" is one ん.
        const after = s[i + 2];
        out += 'ん';
        i += after && 'aiueoy'.includes(after) ? 1 : 2;
        continue;
      }
      if (!next || !'aiueoy'.includes(next)) { out += 'ん'; i++; continue; }
    }
    let hit = null;
    for (const len of [3, 2, 1]) {
      const kana = TO_KANA.get(s.slice(i, i + len));
      if (kana) { hit = [kana, len]; break; }
    }
    if (hit) { out += hit[0]; i += hit[1]; }
    else { out += c; i++; }
  }
  return out;
}

/** Turn ー into the vowel it lengthens, so コーヒー and "koohii" compare equal. */
function expandLong(s) {
  let out = '';
  for (const c of s) {
    if (c === 'ー' && out) {
      const roma = toRomaji(out.slice(-2));
      out += VOWEL_KANA[roma.slice(-1)] ?? 'ー';
    } else out += c;
  }
  return out;
}

const PUNCT = /[\s。、．，.,!！?？「」『』・:：;；()（）~〜"'’“”]/g;

export function normalise(s) {
  return expandLong(toHiragana(s.normalize('NFKC').replace(PUNCT, '')));
}

/** Every way of writing a marked-up form: each word in kanji or in kana. */
function writings(marked) {
  let out = [''];
  for (const { t, r } of chunks(marked)) {
    if (out.length > 64) return [plain(marked), reading(marked)];
    out = out.flatMap(head => (r ? [head + t, head + r] : [head + t]));
  }
  return out;
}

const DIGITS = '〇一二三四五六七八九';
function kanjiNumber(n) {
  let out = '';
  for (const [size, unit] of [[1000, '千'], [100, '百'], [10, '十']]) {
    const q = Math.floor(n / size);
    if (q) out += (q > 1 ? DIGITS[q] : '') + unit;
    n %= size;
  }
  return out + (n ? DIGITS[n] : '');
}

// Keyboards offer kanji for words the course still writes in kana.
const AS_KANA = SPELLINGS.split(';').map(p => p.split('=')).sort((a, b) => b[0].length - a[0].length);
const inKana = s => AS_KANA.reduce((out, [kanji, kana]) => out.split(kanji).join(kana), s);
// The same for their other forms: 飲みます, 面白かった. Only the part before the ending is swapped,
// and not inside another word (飲 in 飲食).
const STEMS = AS_KANA.filter(([kanji, kana]) => kana.length > 1 && /[うくぐすつぬぶむるい]$/.test(kanji) && kanji.at(-1) === kana.at(-1) && isKanji(kanji[0]))
  .map(([kanji, kana]) => [new RegExp(`(?<![\\u3400-\\u9fff々])${kanji.slice(0, -1)}(?=[\\u3041-\\u309f])`, 'g'), kana.slice(0, -1)]);
const stemsInKana = s => STEMS.reduce((out, [stem, kana]) => out.replace(stem, kana), inKana(s));

const I_AM = /^(わたし|私|ぼく|僕)は/;
// Romaji typing has turned that particle into わ by the time it is compared.
const I_AM_ROMAJI = /^(わたし|私|ぼく|僕)わ/;

/**
 * Does a typed answer match one of the accepted Japanese forms?
 * Forms may contain furigana markup. Kana, kanji and romaji input are all accepted.
 * Romaji cannot tell は from わ in particles, so those are forgiven for romaji only.
 */
export function matchesJapanese(given, accepted) {
  const typedRomaji = /[a-zāīūēōâîûêô]/i.test(given);
  const loose = s => (typedRomaji ? s.replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お').replace(/([おこそとのほもよろごぞどぼぽょ])う/g, '$1お') : s);
  let tries = [given];
  if (typedRomaji) {
    const particles = given.replace(/(?<=\s)wa(?=\s|$)/g, 'ha').replace(/(?<=\s)e(?=\s|$)/g, 'he').replace(/(?<=\s)o(?=\s|$)/g, 'wo');
    // Keyboards take "nn" for ん even before a vowel or y (konnya for こんや).
    tries = [romajiToKana(particles), romajiToKana(particles.replace(/nn(?=[aiueoy])/gi, "n'"))];
  }
  tries = tries.flatMap(t => {
    const digits = t.normalize('NFKC').replace(/\d{1,4}/g, d => kanjiNumber(Number(d)) || d);
    return [t, digits, inKana(digits), stemsInKana(digits)];
  });
  const mine = new Set(tries.map(t => loose(normalise(t))).filter(Boolean));
  const theirs = accepted.flatMap(writings).map(v => loose(normalise(v)));
  // "I" may be said or left out, whichever the model sentence does.
  const without = v => v.replace(typedRomaji ? I_AM_ROMAJI : I_AM, '') || v;
  if (typedRomaji) {
    // The spelling the app itself shows is always right: tsuzuku, paatii.
    const sounds = new Set([given.toLowerCase().replace(PUNCT, ''), ...tries.map(t => toRomaji(normalise(t)))]);
    if (accepted.some(form => sounds.has(toRomaji(normalise(reading(form)))))) return true;
  }
  return theirs.some(form => mine.has(form)) || theirs.some(form => [...mine].some(m => without(m) === without(form) && without(m).length > 2));
}

/** Length of the longest run of characters the two share, in order, gaps allowed. */
function shared(a, b) {
  let row = Array(b.length + 1).fill(0);
  for (const c of a) {
    const next = [0];
    for (let j = 1; j <= b.length; j++) next[j] = c === b[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]);
    row = next;
  }
  return row[b.length];
}

/** How much of a sentence came through in what a phone wrote down, 0 to 1. */
export function likeness(given, target) {
  const digits = given.normalize('NFKC').replace(/\d{1,4}/g, d => kanjiNumber(Number(d)) || d);
  let best = 0;
  for (const mine of [given, digits, inKana(digits), stemsInKana(digits)].map(normalise)) {
    for (const theirs of writings(target).map(normalise)) {
      best = Math.max(best, shared(mine, theirs) / Math.max(mine.length, theirs.length, 1));
    }
  }
  return best;
}
