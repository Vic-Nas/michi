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
export const isHiragana = ch => /[\u3041-\u309f]/.test(ch);
export const isKatakana = ch => /[\u30a1-\u30fc]/.test(ch);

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

/**
 * Does a typed answer match one of the accepted Japanese forms?
 * Forms may contain furigana markup. Kana, kanji and romaji input are all accepted.
 * Romaji cannot tell は from わ in particles, so those are forgiven for romaji only.
 */
export function matchesJapanese(given, accepted) {
  const typedRomaji = /[a-zāīūēōâîûêô]/i.test(given);
  const loose = s => (typedRomaji ? s.replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お').replace(/おう/g, 'おお') : s);
  let tries = [given];
  if (typedRomaji) {
    const particles = given.replace(/(?<=\s)wa(?=\s|$)/g, 'ha').replace(/(?<=\s)e(?=\s|$)/g, 'he').replace(/(?<=\s)o(?=\s|$)/g, 'wo');
    // Keyboards take "nn" for ん even before a vowel or y (konnya for こんや).
    tries = [romajiToKana(particles), romajiToKana(particles.replace(/nn(?=[aiueoy])/gi, "n'"))];
  }
  return tries.map(t => loose(normalise(t))).some(mine => !!mine
    && accepted.some(form => [plain(form), reading(form)].some(v => loose(normalise(v)) === mine)));
}

/** English answers: ignore case, articles and bracketed notes, accept any listed meaning. */
export function matchesEnglish(given, meaning) {
  const norm = s => s.toLowerCase().replace(/\([^)]*\)/g, '').replace(/\b(to|a|an|the)\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const mine = norm(given);
  return !!mine && meaning.split(/[;,/]/).some(m => norm(m) === mine);
}
