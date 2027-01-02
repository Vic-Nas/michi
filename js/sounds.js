// What a line should sound like, sound by sound, and how what the speech model heard compares.
// The sounds are named as the model names them (Open JTalk's phones). Nothing here runs the
// model: js/hear.js does that.

import { toHiragana } from './kana.js';

const table = text => Object.fromEntries(text.split(',').map(pair => {
  const [kana, ...phones] = pair.trim().split(' ');
  return [kana, phones];
}));

const SOUNDS = table(`あ a,い i,う u,え e,お o,か k a,き k i,く k u,け k e,こ k o,が g a,ぎ g i,ぐ g u,げ g e,ご g o,
さ s a,し sh i,す s u,せ s e,そ s o,ざ z a,じ j i,ず z u,ぜ z e,ぞ z o,た t a,ち ch i,つ ts u,て t e,と t o,
だ d a,ぢ j i,づ z u,で d e,ど d o,な n a,に n i,ぬ n u,ね n e,の n o,は h a,ひ h i,ふ f u,へ h e,ほ h o,
ば b a,び b i,ぶ b u,べ b e,ぼ b o,ぱ p a,ぴ p i,ぷ p u,ぺ p e,ぽ p o,ま m a,み m i,む m u,め m e,も m o,
や y a,ゆ y u,よ y o,ら r a,り r i,る r u,れ r e,ろ r o,わ w a,ゐ i,ゑ e,を o,ん N,ゔ v u,っ cl,
ぁ a,ぃ i,ぅ u,ぇ e,ぉ o,ゃ y a,ゅ y u,ょ y o,
きゃ ky a,きゅ ky u,きょ ky o,ぎゃ gy a,ぎゅ gy u,ぎょ gy o,しゃ sh a,しゅ sh u,しぇ sh e,しょ sh o,
じゃ j a,じゅ j u,じぇ j e,じょ j o,ちゃ ch a,ちゅ ch u,ちぇ ch e,ちょ ch o,ぢゃ j a,ぢゅ j u,ぢょ j o,
にゃ ny a,にゅ ny u,にょ ny o,ひゃ hy a,ひゅ hy u,ひょ hy o,びゃ by a,びゅ by u,びょ by o,ぴゃ py a,ぴゅ py u,ぴょ py o,
みゃ my a,みゅ my u,みょ my o,りゃ ry a,りゅ ry u,りょ ry o,ふぁ f a,ふぃ f i,ふぇ f e,ふぉ f o,ふゅ fy u,
てぃ t i,でぃ d i,でゅ dy u,とぅ t u,どぅ d u,うぃ w i,うぇ w e,うぉ w o,つぁ ts a,つぃ ts i,つぇ ts e,つぉ ts o,
ゔぁ v a,ゔぃ v i,ゔぇ v e,ゔぉ v o,いぇ i e,くぁ kw a,ぐぁ gw a`);

// The kana for a run of phones, to say what was heard.
const KANA = new Map();
for (const [kana, phones] of Object.entries(SOUNDS)) if (!KANA.has(phones.join(' '))) KANA.set(phones.join(' '), kana);

const VOWELS = 'aiueo';

const known = b => b === 'ー' || !!SOUNDS[toHiragana(b)];

/** The beats of a line of kana as written, punctuation and spaces left out. */
export const beats = kana => (kana.match(/.[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]?/gu) ?? [])
  .flatMap(b => (known(b) ? [b] : [...b].filter(known)));

/**
 * The sounds a line asks for, in order: each { beat, any, optional }. `any` lists the phones
 * that count, since は, へ and を may be the particle, and おう and えい are usually long vowels.
 */
export function expected(kana) {
  const slots = [];
  let vowel = '';
  beats(toHiragana(kana)).forEach((beat, i) => {
    const add = (any, optional = false) => {
      // A whispered i or u is still right.
      const all = any.flatMap(p => (p === 'i' ? ['i', 'I'] : p === 'u' ? ['u', 'U'] : [p]));
      slots.push({ beat: i, any: all, optional });
    };
    if (beat === 'は') { add(['h', 'w']); add(['a']); }
    else if (beat === 'へ') { add(['h'], true); add(['e']); }
    else if (beat === 'を') { add(['w'], true); add(['o']); }
    else if (beat === 'ー') add([vowel || 'a']);
    else if (beat === 'う' && vowel === 'o') add(['o', 'u']);
    else if (beat === 'い' && vowel === 'e') add(['e', 'i']);
    else (SOUNDS[beat] ?? []).forEach(p => add([p]));
    const last = slots.at(-1)?.any[0];
    vowel = last && VOWELS.includes(last) ? last : '';
  });
  return slots;
}

/**
 * The phones in the model's output, one per run of frames. `logp` holds `vocab.length` log
 * probabilities for each frame; number 0 stands for "no new sound".
 */
export function decode(logp, vocab) {
  const width = vocab.length;
  const heard = [];
  let before = 0;
  for (let t = 0; t * width < logp.length; t++) {
    let best = 0;
    for (let v = 1; v < width; v++) if (logp[t * width + v] > logp[t * width + best]) best = v;
    const p = vocab[best];
    const real = best && !['UNK', 'SOS', 'EOS', 'pau', 'sil'].includes(p);
    if (real && best === before) heard.at(-1).end = t;
    else if (real) heard.push({ p, at: t, end: t });
    before = best;
  }
  return heard;
}

// The cheapest way to pair what was asked with what was heard.
function pair(slots, heard) {
  const n = slots.length, m = heard.length;
  const cost = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  const skip = i => (slots[i].optional ? 0 : 1);
  const swap = (i, j) => (slots[i].any.includes(heard[j].p) ? 0 : 1.2);
  for (let i = 1; i <= n; i++) cost[i][0] = cost[i - 1][0] + skip(i - 1);
  for (let j = 1; j <= m; j++) cost[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      cost[i][j] = Math.min(cost[i - 1][j - 1] + swap(i - 1, j - 1), cost[i - 1][j] + skip(i - 1), cost[i][j - 1] + 1);
    }
  }
  const got = new Array(n).fill(null);
  const extra = [];
  for (let i = n, j = m; i || j;) {
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + swap(i - 1, j - 1)) { got[--i] = heard[--j]; }
    else if (i && cost[i][j] === cost[i - 1][j] + skip(i - 1)) i--;
    else extra.push({ ...heard[--j], after: i - 1 });
  }
  return { got, extra: extra.reverse() };
}

/** The best judged of several right lines; the first one given wins a tie. */
export function closest(forms, judged) {
  const worth = r => r.score - r.notes.length / r.beats.length;
  return forms.map((kana, form) => ({ ...judged(kana), form })).reduce((best, r) => (worth(r) > worth(best) ? r : best));
}

/**
 * Compare a recording's phones with what the line asks for. Returns the beats, each marked ok or
 * not, short notes on what differed, the share of sounds that came through, and where in the
 * recording (in frames) each beat sits.
 */
export function judge(kana, logp, vocab) {
  const slots = expected(kana);
  const list = beats(kana);
  const heard = decode(logp, vocab);
  const { got, extra } = pair(slots, heard);
  const width = vocab.length;
  const frames = logp.length / width;
  // How likely the model found any of these phones, anywhere between two frames.
  const likely = (any, from, to) => {
    let most = 0;
    for (let t = Math.max(0, from); t <= Math.min(frames - 1, to); t++) {
      let sum = 0;
      for (const p of any) { const v = vocab.indexOf(p); if (v > 0) sum += Math.exp(logp[t * width + v]); }
      most = Math.max(most, sum);
    }
    return most;
  };
  // How long this speaker takes over one beat.
  const starts = list.map((_, b) => got.find((h, i) => h && slots[i].beat === b)?.at);
  const lengths = starts.map((at, b) => starts[b + 1] - at).filter(x => x > 0).sort((a, b) => a - b);
  const usual = lengths[lengths.length >> 1] ?? 8;

  // A vowel held over several beats is often written down once. Judge it by how long it lasted.
  const held = i => {
    const vowel = slots[i].any[0];
    if (!VOWELS.includes(vowel)) return null;
    const same = j => slots[j] && (slots[j].any.includes(vowel) || slots[j].optional);
    let from = i, to = i;
    while (same(from - 1)) from--;
    while (same(to + 1)) to++;
    const count = slots.slice(from, to + 1).filter(x => !x.optional).length;
    if (count < 2) return null;
    const before = got.slice(0, from).findLast(Boolean);
    const inside = got.slice(from, to + 1).find(Boolean);
    const after = got.slice(to + 1).find(Boolean);
    const span = (after?.at ?? frames) - (inside?.at ?? (before?.end ?? -1) + 1);
    return { enough: span >= usual * 0.7 * count, from: slots[from].beat, count };
  };

  const wrong = slots.map((slot, i) => {
    if (got[i] && slot.any.includes(got[i].p)) return false;
    if (slot.optional) return false;
    const prev = got.slice(0, i).findLast(Boolean);
    const next = got.slice(i + 1).find(Boolean);
    if (!got[i]) {
      const long = held(i);
      if (long) return !long.enough;
    }
    // Give the benefit of the doubt where the model itself was unsure.
    const from = got[i] ? got[i].at : (prev?.end ?? -1) + 1;
    const to = got[i] ? got[i].end : (next?.at ?? frames) - 1;
    return likely(slot.any, from, to) < 0.15;
  });

  const name = phones => KANA.get(phones.join(' ')) ?? KANA.get(phones.at(-1)) ?? phones.join('');
  const result = list.map(kanaOfBeat => ({ kana: kanaOfBeat, ok: true }));
  const notes = [];
  slots.forEach((slot, i) => {
    if (!wrong[i]) return;
    const beat = result[slot.beat];
    if (!beat.ok) return;
    beat.ok = false;
    const mine = slots.map((s, j) => (s.beat === slot.beat && got[j] ? got[j].p : null)).filter(Boolean);
    const wanted = slot.any[0];
    const before = list[slot.beat - 1];
    const long = !got[i] && held(i);
    if (long) notes.push(`Hold ${list[long.from]} for ${long.count === 2 ? 'two' : 'three'} beats.`);
    else if (wanted === 'cl') notes.push(`Stop for a beat at the small っ${before ? `, after ${before}` : ''}.`);
    else if (wanted === 'N' && !got[i]) notes.push('The ん got lost.');
    else if (!got[i]) notes.push(`${beat.kana} did not come through.`);
    else notes.push(`${beat.kana} sounded like ${name(mine)}.`);
  });
  // Sounds nobody asked for, inside the line.
  let stray = 0;
  for (const e of extra) {
    // The same vowel right before or after it means one drawn out, not a sound of its own.
    const twin = VOWELS.includes(e.p) ? [e.after, e.after + 1].find(j => slots[j]?.any.includes(e.p)) : undefined;
    // Noises before the line do not count, nor does a trailing vowel, which speech often draws out.
    if (e.after >= slots.length - 1 || (e.after < 0 && twin === undefined)) continue;
    const slot = slots[twin ?? e.after];
    const beat = result[slot.beat];
    // A breath or a click is no mistake: only sounds the model was sure of.
    if (likely([e.p], e.at, e.end) < 0.6) continue;
    stray++;
    if (!beat.ok) continue;
    const drawn = twin !== undefined;
    beat.ok = false;
    notes.push(drawn ? `${beat.kana} was held too long.` : e.p === 'cl' ? `There was a stop after ${beat.kana} that should not be there.` : `An extra sound slipped in after ${beat.kana}.`);
  }

  const needed = slots.filter(s => !s.optional).length || 1;
  const end = got.findLast(Boolean)?.end ?? 0;
  return {
    beats: result, notes, heard: heard.map(h => h.p),
    score: Math.max(0, 1 - (wrong.filter(Boolean).length + stray) / needed),
    spans: starts.map((at, b) => (at === undefined ? null : [at, starts.slice(b + 1).find(x => x !== undefined) ?? end + usual])),
  };
}
