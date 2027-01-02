// Japanese verb and adjective forms. Only the kana at the end of a word ever changes (and the
// reading of 来る), so the furigana markup of the dictionary form can be worked on directly.

// dictionary ending -> [a, i, e, o row, て, た]
const GODAN = {
  う: ['わ', 'い', 'え', 'お', 'って', 'った'], く: ['か', 'き', 'け', 'こ', 'いて', 'いた'],
  ぐ: ['が', 'ぎ', 'げ', 'ご', 'いで', 'いだ'], す: ['さ', 'し', 'せ', 'そ', 'して', 'した'],
  つ: ['た', 'ち', 'て', 'と', 'って', 'った'], ぬ: ['な', 'に', 'ね', 'の', 'んで', 'んだ'],
  ぶ: ['ば', 'び', 'べ', 'ぼ', 'んで', 'んだ'], む: ['ま', 'み', 'め', 'も', 'んで', 'んだ'],
  る: ['ら', 'り', 'れ', 'ろ', 'って', 'った'],
};

/** The stems every verb form is made from. */
function stems(word, cls) {
  if (cls === 'suru') {
    const base = word.slice(0, -2);
    return { i: base + 'し', a: base + 'し', te: base + 'して', ta: base + 'した', pot: base + 'でき', pass: base + 'され', caus: base + 'させ', vol: base + 'しよう', ba: base + 'すれば' };
  }
  if (cls === 'kuru') {
    // {来|く}る keeps its kanji while the reading changes.
    const as = sound => (word.includes('|く}') ? word.slice(0, -1).replace('|く}', `|${sound}}`) : word.slice(0, -2) + sound);
    return { i: as('き'), a: as('こ'), te: as('き') + 'て', ta: as('き') + 'た', pot: as('こ') + 'られ', pass: as('こ') + 'られ', caus: as('こ') + 'させ', vol: as('こ') + 'よう', ba: as('く') + 'れば' };
  }
  const base = word.slice(0, -1);
  if (cls === 'v1') {
    return { i: base, a: base, te: base + 'て', ta: base + 'た', pot: base + 'られ', pass: base + 'られ', caus: base + 'させ', vol: base + 'よう', ba: base + 'れば' };
  }
  const row = GODAN[word.at(-1)];
  if (!row) return null;
  const [a, i, e, o] = row;
  // 問う, 請う and 給う keep their う: 問うて.
  const [te, ta] = /[問請給](\|[^}]*\})?う$/.test(word) ? ['うて', 'うた'] : row.slice(4);
  const iku = cls === 'iku';
  return {
    i: base + i, a: base + a, te: base + (iku ? 'って' : te), ta: base + (iku ? 'った' : ta),
    pot: base + e, pass: base + a + 'れ', caus: base + a + 'せ', vol: base + o + 'う', ba: base + e + 'ば',
  };
}

const VERB = {
  dict: (s, w) => w,
  masu: s => s.i + 'ます', masen: s => s.i + 'ません', mashita: s => s.i + 'ました', masendeshita: s => s.i + 'ませんでした',
  mashou: s => s.i + 'ましょう', masenka: s => s.i + 'ませんか',
  tai: s => s.i + 'たいです', takunai: s => s.i + 'たくないです', takatta: s => s.i + 'たかったです',
  // ある has no ない form of its own.
  nai: (s, w) => (w === 'ある' ? 'ない' : s.a + 'ない'), nakatta: (s, w) => (w === 'ある' ? 'なかった' : s.a + 'なかった'),
  ta: s => s.ta, te: s => s.te, tara: s => s.ta + 'ら', ba: s => s.ba, volitional: s => s.vol,
  teiru: s => s.te + 'います',
  tekudasai: s => s.te + 'ください', temoii: s => s.te + 'もいいですか',
  naidekudasai: s => s.a + 'ないでください', nakereba: s => s.a + 'なければなりません',
  takotoga: s => s.ta + 'ことがあります',
  potential: s => s.pot + 'ます',
  passive: s => s.pass + 'ます', causative: s => s.caus + 'ます', causpass: s => s.caus + 'られます',
};

const ADJECTIVE = {
  i: { pres: w => w + 'です', neg: w => w.slice(0, -1) + 'くないです', past: w => w.slice(0, -1) + 'かったです', pastneg: w => w.slice(0, -1) + 'くなかったです', plain: w => w, plainneg: w => w.slice(0, -1) + 'くない', te: w => w.slice(0, -1) + 'くて' },
  na: { pres: w => w + 'です', neg: w => w + 'じゃないです', past: w => w + 'でした', pastneg: w => w + 'じゃなかったです', plain: w => w + 'だ', plainneg: w => w + 'じゃない', te: w => w + 'で' },
};

/**
 * One form of a word. cls: v1, v5, iku, suru, kuru for verbs; i, ii (いい), na for adjectives.
 * Returns null when the word cannot take that form.
 */
export function conjugate(word, cls, form) {
  if (cls === 'i' || cls === 'na' || cls === 'ii') {
    // いい borrows its other forms from よい.
    const base = cls === 'ii' && !['pres', 'plain'].includes(form) ? 'よい' : word;
    return ADJECTIVE[cls === 'na' ? 'na' : 'i'][form]?.(base) ?? null;
  }
  const s = stems(word, cls);
  return s && VERB[form] ? VERB[form](s, word) : null;
}

/** Wrong forms a learner could plausibly write: another verb type's rule, or a near-miss ending. */
export function mistakes(word, cls, form) {
  const right = conjugate(word, cls, form);
  const out = new Set();
  const others = cls === 'v1' ? ['v5'] : cls === 'suru' || cls === 'kuru' ? ['v1', 'v5'] : ['v1'];
  for (const other of others) {
    const x = conjugate(word, other, form);
    if (x) out.add(x);
  }
  if (cls === 'v5' || cls === 'iku') {
    const base = word.slice(0, -1);
    const past = ['ta', 'tara', 'takotoga'].includes(form);
    if (past || ['te', 'teiru', 'tekudasai', 'temoii'].includes(form)) {
      const tail = right.slice(conjugate(word, cls, past ? 'ta' : 'te').length);
      for (const [, , , , te, ta] of Object.values(GODAN)) out.add(base + (past ? ta : te) + tail);
      if (cls === 'iku') out.add(base + (past ? 'いた' : 'いて') + tail);
    }
  }
  const near = { masu: ['mashita', 'masen'], masen: ['masendeshita', 'masu'], mashita: ['masu', 'masendeshita'], masendeshita: ['masen', 'mashita'], tai: ['takunai', 'takatta'], takunai: ['tai', 'masen'], nai: ['nakatta'], nakatta: ['nai'], potential: ['passive', 'causative'], passive: ['causative', 'potential', 'causpass'], causative: ['passive', 'causpass'], causpass: ['causative', 'passive'], tekudasai: ['naidekudasai'], naidekudasai: ['tekudasai'], ta: ['te'], te: ['ta'],
    mashou: ['masen', 'mashita'], masenka: ['masen', 'masendeshita'], takatta: ['tai', 'takunai'], volitional: ['nai', 'ta'], ba: ['nai', 'ta'], nakereba: ['nai', 'naidekudasai'], tara: ['ta', 'te'], teiru: ['masu', 'mashita'], temoii: ['tekudasai', 'naidekudasai'], takotoga: ['ta', 'teiru'] }[form] ?? [];
  const extra = near.map(f => conjugate(word, cls, f));
  out.delete(right);
  return [...out, ...extra.filter(x => x && x !== right && !out.has(x))];
}
