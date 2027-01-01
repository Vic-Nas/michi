// Later grammar, composed: endings, joinings and set shapes applied to everyday clauses, so each
// point can be practised in sentences that were never written down. maker.js supplies the words.
//
// In Japanese text, + separates the tiles of an ending. In English templates {S} is the subject,
// {V} {Vs} {Ved} {Ving} {Vpp} the verb with its object in each form, {T} the time.

// ---------- one clause with an ending ----------
// [grammar, when, form, ending, English, options]
const SIMPLE = [
  ['n5-deshou', 'future', 'dict', 'でしょう', '{S} will probably {V}{T}.', { g: 'may' }],
  ['n5-nai', 'none', 'nai', '', '{S} {do} {V}. (plain)', { g: 'neg' }],
  ['n5-ta', 'past', 'ta', '', '{S} {Ved}{T}. (plain)'],
  ['n5-mashou-ka', 'none', 'stem', 'ましょうか', 'Shall I {V}?', { who: 'me', g: 'offer' }],
  ['n5-te-wa-ikenai', 'none', 'te', 'は+いけません', '{S} must not {V}.', { g: 'neg' }],
  ['n5-mada-te-inai', 'none', 'te', 'いません', '{S} {have}n’t {Vpp} yet.', { pre: 'まだ', g: 'neg' }],
  ['n5-mou-ta', 'none', 'mashita', '', '{S} {have} already {Vpp}.', { pre: 'もう', g: 'done' }],
  ['n5-amari-nai', 'none', 'masen', '', '{S} {do} {V} much.', { pre: 'あまり', g: 'neg' }],
  ['n5-zenzen-nai', 'none', 'masen', '', '{S} {do} {V} at all.', { pre: '{全然|ぜんぜん}', g: 'neg' }],
  ['n5-dake', 'habit', 'masu', '', '{S} only {Vs}{T}.', { ob: 'だけ' }],
  ['n4-te-shimau-chau', 'past', 'te', 'しまいました', '{S} ended up {Ving}{T}.', { g: 'done' }],
  ['n4-te-oku', 'future', 'te', 'おきます', '{S} will {V}{T}, ready for later.', { v: ['read', 'write', 'study', 'memorise'] }],
  ['n4-te-miru', 'future', 'te', 'みます', '{S} will try {Ving}{T}.', { g: 'try' }],
  ['n4-sugiru', 'past', 'stem', 'すぎました', '{S} {ved} {o} too much{T}.', { v: ['eat', 'drink', 'read', 'watch', 'listen', 'study'] }],
  ['n4-tsumori', 'future', 'dict', 'つもり+です', '{S} {intend} to {V}{T}.', { g: 'want' }],
  ['n4-yotei', 'future', 'dict', '{予定|よてい}+です', '{S} {be} due to {V}{T}.'],
  ['n4-koto-ni-suru', 'past', 'dict', 'ことに+しました', '{S} decided{T} to {V}.'],
  ['n4-koto-ni-naru', 'none', 'dict', 'ことに+なりました', 'It has been decided that {s} will {V}.'],
  ['n4-nasai', 'none', 'stem', 'なさい', '{V}, now. (to a child)', { you: true }],
  ['n4-na-prohibition', 'none', 'dict', 'な', 'Don’t {V}! (blunt)', { you: true, g: 'neg' }],
  ['n3-koto-instruction', 'none', 'dict', 'こと', '{V}. (a written rule)', { you: true }],
  ['n1-bekarazu-bekarazaru', 'none', 'dict', 'べからず', 'Do not {V}. (old style sign)', { you: true, g: 'neg' }],
  ['n4-tara-dou', 'none', 'tara', 'どうですか', 'Why don’t you {V}?', { you: true }],
  ['n4-hou-ga-ii', 'none', 'ta', 'ほうが+いいです', 'You had better {V}.', { you: true, g: 'must' }],
  ['n4-te-kuremasen-ka-te-itadakemasen-ka', 'none', 'te', 'いただけませんか', 'Could you possibly {V} for me?', { you: true, v: ['read', 'write', 'sing', 'speak', 'teach'] }],
  ['n4-sasete-kudasai', 'none', 'causTe', 'ください', 'Please let me {V}.', { who: 'me' }],
  ['n4-rashii', 'future', 'dict', 'らしいです', 'Apparently {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-sou-da-hearsay', 'past', 'ta', 'そうです', 'I hear that {s} {Ved}{T}.', { who: 'other', g: 'may' }],
  ['n4-you-da', 'none', 'dict', 'ようです', 'It seems that {s} {Vs}.', { who: 'other', g: 'may' }],
  ['n4-mitai', 'past', 'ta', 'みたいです', 'It looks as if {s} {Ved}{T}.', { who: 'other', g: 'may' }],
  ['n3-to-iu-koto-da', 'future', 'dict', 'ということです', 'I’m told that {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n3-toka-hearsay', 'past', 'ta', 'とか', 'Someone said {s} {Ved}{T}, or something.', { who: 'other', g: 'may' }],
  ['n3-tte', 'past', 'ta', 'って', 'They say {s} {Ved}{T}. (casual)', { who: 'other', g: 'may' }],
  ['n4-kamo-shirenai', 'future', 'dict', 'かもしれません', '{S} might {V}{T}.', { g: 'may' }],
  ['n4-darou', 'future', 'dict', 'だろう', '{S} will probably {V}{T}. (plain)', { who: 'other', g: 'may' }],
  ['n4-kana-kashira', 'future', 'dict', 'かな', 'I wonder if {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-hazu-da', 'future', 'dict', 'はず+です', 'I expect {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-hazu-ga-nai', 'none', 'dict', 'はずが+ありません', 'There is no way {s} {Vs}.', { who: 'other', g: 'neg' }],
  ['n3-wake-ga-nai', 'none', 'dict', 'わけが+ありません', 'It is impossible that {s} {Vs}.', { who: 'other', g: 'neg' }],
  ['n3-wake-de-wa-nai', 'none', 'dict', 'わけでは+ありません', 'It’s not that {s} {Vs}.', { g: 'neg' }],
  ['n3-wake-da', 'none', 'dict', 'わけです', 'So that is why {s} {Vs}.'],
  ['n3-ni-chigai-nai', 'past', 'ta', 'に+{違|ちが}いありません', '{S} must have {Vpp}{T}.', { who: 'other', g: 'may' }],
  ['n2-ni-soui-nai', 'future', 'dict', 'に+{相違|そうい}ありません', 'There is no doubt {s} will {V}{T}.', { who: 'other' }],
  ['n3-ni-kimatte-iru', 'future', 'dict', 'に+{決|き}まっています', 'Of course {s} will {V}{T}.', { who: 'other' }],
  ['n3-ki-ga-suru', 'future', 'dict', '{気|き}が+します', 'I have a feeling {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-ka-dou-ka', 'future', 'dict', 'かどうか+わかりません', 'I don’t know whether {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-ka-embedded-question', 'past', 'ta', 'か+{知|し}っていますか', 'Do you know whether {s} {Ved}{T}?', { who: 'other' }],
  ['n4-to-omou', 'future', 'dict', 'と+{思|おも}います', 'I think {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-to-iu-say', 'future', 'dict', 'と+{言|い}っていました', '{S} said {r} would {V}{T}.', { who: 'other' }],
  ['n4-shika-nai', 'habit', 'masen', '', '{S} only ever {Vs}{T}.', { ob: 'しか' }],
  ['n3-shika-nai-no-choice', 'future', 'dict', 'しかない', 'There is nothing for it: {s} will have to {V}{T}.', { g: 'must' }],
  ['n2-hoka-nai', 'none', 'dict', 'ほか+ありません', '{S} {have} no other option than to {V}.', { g: 'must' }],
  ['n2-zaru-o-enai', 'none', 'zstem', 'ざるを+{得|え}ません', '{S} {have} no choice but to {V}.', { g: 'must' }],
  ['n4-nai-to-ikenai-nakucha', 'future', 'nstem', 'なくちゃ', '{S} {have} to {V}{T}. (casual)', { g: 'must' }],
  ['n4-ta-bakari', 'none', 'ta', 'ばかり+です', '{S} {have} only just {Vpp}.', { g: 'done' }],
  ['n4-tokoro-da', 'none', 'dict', 'ところ+です', '{S} {be} just about to {V}.'],
  ['n4-n-desu-no-desu', 'past', 'ta', 'んです', 'The thing is, {s} {Ved}{T}.'],
  ['n4-te-mo-kamawanai', 'none', 'te', 'も+{構|かま}いません', 'It is fine if {s} {Vs}.'],
  ['n1-te-mo-sashitsukae-nai', 'none', 'te', 'も+さしつかえありません', 'It is perfectly acceptable for {s} to {V}.'],
  ['n4-bakari', 'habit', 'masu', '', '{S} {Vs}{T}, and nothing else.', { ob: 'ばかり' }],
  ['n3-te-bakari-iru', 'none', 'te', 'ばかり+います', '{S} {be} always {Ving} and doing nothing else.'],
  ['n4-hajimeru-owaru-tsuzukeru', 'past', 'stem', '{始|はじ}めました', '{S} started {Ving}{T}.'],
  ['n4-dasu', 'past', 'stem', 'だしました', '{S} suddenly started {Ving}{T}.'],
  ['n3-kakeru', 'past', 'stem', 'かけました', '{S} began to {V}{T} but didn’t finish.', { v: ['eat', 'drink', 'read', 'write'] }],
  ['n3-naosu', 'future', 'stem', '{直|なお}します', '{S} will {V} again{T}, to get it right.', { v: ['read', 'write', 'study', 'sing'] }],
  ['n3-kiru-kirenai', 'past', 'stem', 'きりました', '{S} {ved} {o} right to the end{T}.', { v: ['eat', 'drink', 'read'], bare: true }],
  ['n2-nuku', 'past', 'stem', 'ぬきました', '{S} managed to {V} right to the end{T}.'],
  ['n3-gachi', 'none', 'stem', 'がち+です', '{S} {tend} to {V} too readily.'],
  ['n1-kirai-ga-aru', 'none', 'dict', 'きらいが+あります', '{S} {have} a bad tendency to {V}.', { who: 'other' }],
  ['n2-kanenai', 'none', 'stem', 'かねません', '{S} could well {V}, which would be a worry.', { who: 'other', g: 'may' }],
  ['n2-kaneru', 'none', 'stem', 'かねます', 'I’m afraid I am unable to {V}.', { who: 'me', g: 'neg' }],
  ['n2-you-ga-nai', 'none', 'stem', 'ようが+ありません', 'There is simply no way for {s} to {V}.', { g: 'neg' }],
  ['n2-kko-nai', 'none', 'stem', 'っこ+ありません', '{S} can’t possibly {V}. (casual)', { g: 'neg' }],
  ['n2-zu-ni-wa-irarenai', 'none', 'zstem', 'ずには+いられません', '{S} can’t help {Ving}.'],
  ['n2-te-wa-irarenai', 'none', 'te', 'は+いられません', '{S} can’t afford to keep {Ving}.', { g: 'neg' }],
  ['n2-zu-ni-sumu-naide-sumu', 'past', 'zstem', 'ずに+{済|す}みました', '{S} got away without {Ving}{T}.'],
  ['n1-zu-ni-wa-sumanai-nai-de-wa-sumanai', 'none', 'zstem', 'ずには+{済|す}みません', '{S} can’t get out of {Ving}.', { g: 'must' }],
  ['n1-zu-jimai', 'past', 'zstem', 'ずじまい+でした', '{S} never did get round to {Ving}{T}.'],
  ['n2-mai', 'none', 'dict', 'まい', 'I will never {V} again.', { who: 'me', pre: 'もう{二度|にど}と', g: 'neg' }],
  ['n2-you-de-wa-nai-ka', 'none', 'vol', 'では+ありませんか', 'Come, let us {V}!', { who: 'me' }],
  ['n2-mono-ka', 'none', 'dict', 'ものか', 'As if I would ever {V}!', { who: 'me', g: 'neg' }],
  ['n2-ni-koshita-koto-wa-nai', 'none', 'dict', 'に+{越|こ}したことはありません', 'It is best to {V}, if you can.', { you: true }],
  ['n3-mono-de-wa-nai', 'none', 'dict', 'ものでは+ありません', 'One really shouldn’t {V}.', { you: true, g: 'neg' }],
  ['n3-mono-da', 'past', 'ta', 'ものです', '{S} often {Ved} back then.'],
  ['n3-mono-mon', 'none', 'dict', 'もん', 'Because {s} {Vs}, that’s why. (casual)'],
  ['n3-koto-da', 'none', 'dict', 'ことです', 'My advice is to {V}.', { you: true }],
  ['n3-koto-wa-nai', 'none', 'dict', 'ことは+ありません', 'There is no need for you to {V}.', { you: true, g: 'neg' }],
  ['n1-made-mo-nai', 'none', 'dict', 'までも+ありません', 'It goes without saying; no need even to {V}.', { you: true, g: 'neg' }],
  ['n3-beki-da-beki-de-wa-nai', 'none', 'dict', 'べき+です', '{S} ought to {V}.', { g: 'must' }],
  ['n3-ba-ii', 'none', 'ba', 'いいです', 'All you have to do is {V}.', { you: true }],
  ['n3-koto-ni-shite-iru', 'habit', 'dict', 'ことに+しています', '{S} {make} it a rule to {V}{T}.'],
  ['n4-you-ni-suru', 'habit', 'dict', 'ように+しています', '{S} {make} a point of {Ving}{T}.', { g: 'try' }],
  ['n3-koto-ni-natte-iru', 'none', 'dict', 'ことに+なっています', 'The arrangement is that {s} {Vs}.'],
  ['n4-koto-ga-aru', 'none', 'dict', 'ことが+あります', '{S} sometimes {Vs}.', { pre: 'ときどき' }],
  ['n4-you-ni-naru', 'none', 'potd', 'ように+なりました', '{S} can {V} now.', { v: ['speak', 'read', 'write', 'eat', 'drink', 'instrument', 'sing'], g: 'can' }],
  ['n3-sae', 'none', 'pot', 'ません', '{S} can’t even {V}.', { ob: 'さえ', v: ['read', 'write', 'eat', 'drink', 'instrument', 'sing', 'speak'], g: 'neg' }],
  ['n1-sura', 'none', 'pot', 'ませんでした', '{S} couldn’t so much as {V}.', { ob: 'すら', v: ['read', 'write', 'eat', 'drink', 'instrument', 'sing', 'speak'], g: 'neg' }],
  ['n3-nanka-nante', 'none', 'masen', '', '{S} {do} {V}. Nothing of that sort! (dismissive)', { ob: 'なんて', g: 'neg' }],
  ['n3-sou-ni-nai-sou-mo-nai', 'none', 'pot', 'そうに+ありません', 'It doesn’t look as if {s} will be able to {V}.', { g: 'neg' }],
  ['n3-masu-you-ni', 'none', 'pot', 'ますように', 'May {s} be able to {V}!', { g: 'want' }],
  ['n2-sei-ka', 'none', 'pot', 'ません', 'Perhaps because of tiredness, {s} can’t {V}.', { lead: '{疲|つか}れたせいか', g: 'neg' }],
  ['n3-you-to-suru', 'past', 'vol', 'と+しました', '{S} tried to {V}{T}.', { g: 'try' }],
  ['n3-furi-o-suru', 'past', 'ta', 'ふりを+しました', '{S} pretended to have {Vpp}{T}.'],
  ['n3-tokoro-datta', 'past', 'dict', 'ところ+でした', '{S} very nearly {Ved}{T}.', { pre: 'もう{少|すこ}しで' }],
  ['n4-ba-yokatta', 'none', 'ba', 'よかったです', '{S} wish {s} had {Vpp}.', { who: 'me', g: 'want' }],
  ['n1-mono-o', 'none', 'ba', 'よかったものを', 'If only {s} had {Vpp}! What a pity.', { who: 'other' }],
  ['n3-kke', 'past', 'ta', 'っけ', 'Did {s} {V}{T}? I forget.', { who: 'other' }],
  ['n3-koso', 'none', 'masu', '', 'This year, for certain, {s} will {V}.', { who: 'me', lead: '{今年|ことし}こそ' }],
  ['n1-o-ki-ni', 'none', 'vol', 'と+{思|おも}います', 'Taking this chance, {s} {be} going to {V}.', { who: 'me', lead: 'これを{機|き}に' }],
  ['n1-o-kagiri-ni', 'none', 'dict', 'のを+やめます', 'As of today, {s} {be} giving up {Ving}.', { who: 'me', lead: '{今日|きょう}を{限|かぎ}りに' }],
  ['n1-made-da-made-no-koto-da', 'none', 'dict', 'までです', 'If that fails, {s} will simply {V}.', { who: 'me', lead: 'だめなら' }],
  ['n2-kara-ni-wa', 'none', 'dict', 'からには+がんばります', 'Since {s} {be} going to {V}, {s} will give it everything.', { who: 'me' }],
  ['n2-ijou-wa', 'none', 'dict', 'と+{言|い}った+{以上|いじょう}、+やります', 'Having said {s} would {V}, {s} will go through with it.', { who: 'me' }],
  ['n1-tada-nomi', 'none', 'dict', 'のみです', 'All that remains is to {V}.', { who: 'me', pre: 'ただ' }],
  ['n1-shimatsu-da', 'none', 'dict', 'しまつ+です', '{S} even ended up {Ving}, to everyone’s dismay.', { who: 'other' }],
  ['n1-nai-mono-de-mo-nai', 'none', 'nai', 'ものでも+ありません', '{S} wouldn’t altogether refuse to {V}.'],
  ['n1-nai-to-mo-kagiranai', 'none', 'nai', 'とも+{限|かぎ}りません', 'You never know, {s} might not {V}.', { who: 'other', g: 'neg' }],
  ['n2-to-wa-kagiranai', 'none', 'dict', 'とは+{限|かぎ}りません', '{S} {do} necessarily {V}.', { who: 'other', g: 'neg' }],
  ['n3-nai-koto-wa-nai', 'none', 'pot', 'ないことは+ありません', 'It’s not that {s} can’t {V}.', { g: 'can' }],
  ['n1-te-shikaru-beki-da', 'none', 'te', 'しかるべき+です', 'It is only right that {s} should {V}.', { who: 'other', g: 'must' }],
];

// ---------- two actions by the same person ----------
// [grammar, form of the first, joining, English, options]  A is the first action, B the second.
const LINKS = [
  ['n5-nagara', 'stem', 'ながら', '{S} {Bs} while {Ag}.', { a: ['listen', 'watch'] }],
  ['n2-tsutsu-tsutsu-mo', 'stem', 'つつ', '{S} {Bs} while {Ag}. (formal)', { a: ['listen', 'watch'] }],
  ['n5-ato-de', 'ta', '{後|あと}で', 'After {Ag}, {s} {Bs}.'],
  ['n2-ue-de', 'ta', '{上|うえ}で', 'Having first {Aed}, {s} then {Bs}.'],
  ['n5-tari-tari-suru', 'ta', 'り', '{S} {Bs}, {As}, and that sort of thing.', { bForm: 'ta', tail: 'り+します' }],
  ['n4-toki', 'dict', 'とき', 'When {s} {As}, {s} {Bs}.'],
  ['n4-aida-aida-ni', 'te', 'いる+{間|あいだ}に', 'While {s} {be} {Ag}, {s} {Bs}.', { a: ['listen', 'watch'] }],
  ['n3-tabi-ni', 'dict', 'たびに', 'Every time {s} {As}, {s} {Bs}.'],
  ['n3-kawari-ni', 'dict', '{代|か}わりに', 'Instead of {Ag}, {s} {Bs}.'],
  ['n4-naide', 'nai', 'で', 'Without {Ag}, {s} {Bs}.'],
  ['n3-zu-ni', 'zstem', 'ずに', '{S} {Bs} without {Ag}.'],
  ['n2-koto-naku', 'dict', 'ことなく', '{S} {Bs} without ever {Ag}.'],
  ['n1-koto-nashi-ni', 'dict', 'ことなしに', '{S} {Bs} without so much as {Ag}.'],
  ['n3-tsuide-ni', 'ta', 'ついでに', 'While {Ag}, {s} also {Bd}.', { bForm: 'mashita' }],
  ['n2-kurai-nara-gurai-nara', 'dict', 'くらいなら', '{S} would rather {Bb} than {Ab}.', { bForm: 'dict', tail: 'ほうがいいです' }],
];

// ---------- a circumstance, then what is done about it ----------
// a and s are "it is so now" before a noun and at the end of a clause; d and da are "whenever or
// if it is so"; p past, t joining, vol volitional.
const weather = (key, sky, C, Cd, Cp) => ({
  key, mood: 'in', a: sky + '+{降|ふ}っている', s: sky + '+{降|ふ}っている', d: sky + '+{降|ふ}る', da: sky + '+{降|ふ}る',
  p: sky + '+{降|ふ}った', t: sky + '+{降|ふ}って', vol: sky + '+{降|ふ}ろう', C, Cd, Cp,
});
const plainly = (key, mood, a, s, p, t, C, Cd, Cp, da = a) => ({ key, mood, a, s, d: s, da, p, t, C, Cd, Cp });
const CIRCUMSTANCES = [
  weather('rain', '{雨|あめ}が', 'it’s raining', 'it rains', 'it rained'),
  weather('snow', '{雪|ゆき}が', 'it’s snowing', 'it snows', 'it snowed'),
  plainly('cold', 'in', '{寒|さむ}い', '{寒|さむ}い', '{寒|さむ}かった', '{寒|さむ}くて', 'it’s cold', 'it’s cold', 'it was cold'),
  plainly('hot', 'in', '{暑|あつ}い', '{暑|あつ}い', '{暑|あつ}かった', '{暑|あつ}くて', 'it’s hot', 'it’s hot', 'it was hot'),
  plainly('busy', 'in', '{忙|いそが}しい', '{忙|いそが}しい', '{忙|いそが}しかった', '{忙|いそが}しくて', 'I’m busy', 'I’m busy', 'I was busy'),
  plainly('free', 'out', '{暇|ひま}な', '{暇|ひま}だ', '{暇|ひま}だった', '{暇|ひま}で', 'I’m free', 'I’m free', 'I was free'),
  plainly('fine', 'out', '{天気|てんき}が+いい', '{天気|てんき}が+いい', '{天気|てんき}が+よかった', '{天気|てんき}が+よくて', 'the weather is nice', 'the weather is nice', 'the weather was nice'),
  plainly('dayoff', 'out', '{休|やす}みな', '{休|やす}みだ', '{休|やす}みだった', '{休|やす}みで', 'it’s my day off', 'it’s my day off', 'it was my day off', '{休|やす}みの'),
];
// [grammar, which shape, joining, English, options]
const CIRCS = [
  ['n4-node', 'a', 'ので', 'Since {C}, {s} {Bs}.'],
  ['n4-noni-although', 'a', 'のに', 'Even though {C}, {s} {Bs}. (and it surprises me)'],
  ['n4-te-mo-de-mo', 't', 'も', 'Even if {Cd}, {s} will {Bb}.'],
  ['n4-kedo-keredomo', 's', 'けど', '{C}, but {s} {Bs}.'],
  ['n4-shi', 's', 'し', '{C}, for one thing, so {s} {Bs}.'],
  ['n4-te-reason', 't', '', '{C}, so {s} {Bs}.'],
  ['n4-to', 'd', 'と', 'Whenever {Cd}, {s} {Bs}.'],
  ['n2-mono-no', 'a', 'ものの', 'Admittedly {C}, yet {s} {Bs}.'],
  ['n2-ni-mo-kakawarazu', 'p', 'にもかかわらず', 'Despite the fact that {Cp}, {s} {Bd}.', { bForm: 'mashita' }],
  ['n3-mono-dakara-mono-de', 'a', 'ものだから', '{C}, you see, so {s} {Bs}.'],
  ['n2-kara-koso', 's', 'からこそ', 'It is precisely because {C} that {s} {Bs}.'],
  ['n3-baai-wa', 'da', '{場合|ばあい}は', 'In the event that {Cd}, {s} will {Bb}.'],
  ['n2-tatoe-te-mo', 't', 'も', 'Even supposing {Cd}, {s} will still {Bb}.', { pre: 'たとえ' }],
  ['n3-to-shite-mo', 'd', 'としても', 'Even assuming {Cd}, {s} will {Bb}.'],
  ['n3-to-sureba-to-shitara', 'd', 'としたら', 'Supposing {Cd}, {s} will {Bb}.'],
  ['n1-you-ga-you-to', 'vol', 'が', 'No matter how much {Cd}, {s} will {Bb}.'],
  ['n1-you-ga-mai-ga-you-to-mai-to', 'vol', 'が+{降|ふ}るまいが', 'Whether {Cd} or not, {s} will {Bb}.'],
  ['n1-to-wa-ie', 's', 'とはいえ', 'Granted that {C}, {s} still {Bs}.'],
  ['n3-uchi-ni', 'da', 'うちに', 'While {C}, {s} will {Bb}.', { moods: ['out'] }],
  ['n3-okage-de', 'p', 'おかげで', 'Thanks to the fact that {Cp}, {s} could {Bb}.', { bForm: 'pot', tail: 'ました', moods: ['out'] }],
];

// ---------- something interrupts ----------
const EVENTS = [
  { key: 'friend', jp: ['{友達|ともだち}が', '{来|き}ました'], en: 'a friend turned up' },
  { key: 'phone', jp: ['{電話|でんわ}が', '{鳴|な}りました'], en: 'the phone rang' },
  { key: 'rain', jp: ['{雨|あめ}が', '{降|ふ}りだしました'], en: 'it started to rain' },
  { key: 'light', jp: ['{電気|でんき}が', '{消|き}えました'], en: 'the lights went out' },
];
const INTERRUPTS = [
  ['n3-saichuu-ni', 'te', 'いる+{最中|さいちゅう}に', 'Right while {s} was {Ag}, {E}.'],
  ['n3-ta-totan-ta-totan-ni', 'ta', 'とたん', 'The moment {s} had {App}, {E}.'],
  ['n1-ya-ina-ya', 'dict', 'や{否|いな}や', 'No sooner had {s} started to {Ab} than {E}.'],
  ['n1-ga-hayai-ka', 'dict', 'が{早|はや}いか', 'Hardly had {s} started to {Ab} when {E}.'],
  ['n2-ka-nai-ka-no-uchi-ni', 'dict', 'か', '{S} had barely begun to {Ab} when {E}.', { twice: 'かのうちに' }],
];

// ---------- shapes with a few words swapped in ----------
// A choice is [Japanese, English]. % in the Japanese stands for the chosen Japanese.
const P = (jp, en) => ({ key: en, jp, en });
const Q = (jp, en, other) => ({ key: en, jp, en, other });
const WHO = [P('{友達|ともだち}', 'my friend'), P('{母|はは}', 'my mother'), P('{父|ちち}', 'my father'), P('{先生|せんせい}', 'the teacher'), P('{弟|おとうと}', 'my younger brother'), P('{妹|いもうと}', 'my younger sister')];
const GIFT = [P('{本|ほん}', 'a book'), P('{花|はな}', 'flowers'), P('{時計|とけい}', 'a watch'), P('かばん', 'a bag'), P('お{菓子|かし}', 'sweets'), P('{写真|しゃしん}', 'a photo')];
const BAD = [P('{雨|あめ}', 'the rain'), P('{雪|ゆき}', 'the snow'), P('{台風|たいふう}', 'the typhoon'), P('{仕事|しごと}', 'work'), P('{風邪|かぜ}', 'a cold')];
const FOOD = [P('すし', 'sushi'), P('ラーメン', 'ramen'), P('てんぷら', 'tempura'), P('そば', 'soba'), P('カレー', 'curry')];
const CROWD = [P('{週末|しゅうまつ}', 'the weekend'), P('{夏休|なつやす}み', 'the summer holidays'), P('お{祭|まつ}り', 'the festival'), P('お{正月|しょうがつ}', 'New Year')];
const SPOT = [P('{公園|こうえん}', 'the park'), P('{駅|えき}', 'the station'), P('{神社|じんじゃ}', 'the shrine'), P('{図書館|としょかん}', 'the library')];
const EVENT = [P('{試験|しけん}', 'the exam'), P('{大会|たいかい}', 'the contest'), P('{旅行|りょこう}', 'the trip'), P('{発表|はっぴょう}', 'the presentation')];

export default function patterns(h) {
  const { L, conjugate, met, classOf, NONE, known, verbsWith, subjects, subjectWeight, subjectChunk, timeChunk, mine, verbFor, indoors, join, NOTHING, taught } = h;

  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fill = (tpl, words) => cap(tpl.replace(/\{(\w+)\}/g, (_, k) => words[k]));
  const tiles = text => text.split('+').filter(Boolean);
  const ACTIVE = ['eat', 'drink', 'read', 'write', 'watch', 'listen', 'speak', 'study', 'teach', 'sing', 'photo', 'instrument', 'sport', 'memorise'];

  /** The forms of a known verb by short name. */
  function formsOf(t, verb) {
    const word = t.w(verb);
    const cls = classOf(met(verb));
    const f = name => {
      const out = cls && conjugate(word, cls, name);
      if (!out) throw NONE;
      return out;
    };
    const cut = text => text.slice(0, -2);
    return name => {
      if (name === 'dict') return word;
      if (name === 'stem') return cut(f('masu'));
      if (name === 'nstem') return cut(f('nai'));
      if (name === 'zstem') return cls === 'suru' ? cut(f('nai')).replace(/し$/, 'せ') : cut(f('nai'));
      if (name === 'vol') return f('volitional');
      if (name === 'pot') return cut(f('potential'));
      if (name === 'potd') return cut(f('potential')) + 'る';
      if (name === 'causTe') return cut(f('causative')) + 'て';
      return f(name);
    };
  }

  /** Who does what to what, and perhaps when and where. */
  function activity(t, { who = 'any', when = 'none', verbs = ACTIVE, slot = '', place = true, places, subject, noOwn = false } = {}) {
    const verb = t.pick('verb' + slot, verbsWith(v => verbs.some(k => L.VERBS[k] === v) && (!places || v.at.some(k => places.includes(k)))));
    const obj = t.pick('obj' + slot, known(L.NOUNS[verb.obj]).filter(o => !o.meal));
    const subj = subject ?? t.pick('subj', subjects().filter(x => who === 'any' || (who === 'me') === !!x.me), subjectWeight);
    if (obj.own && (!subj.me || noOwn)) throw NONE;
    const time = when === 'none' ? NOTHING : t.pick('time', [NOTHING, ...known(L.TIMES.filter(x => x.when === when && !x.big))], x => (x.none ? 2 : 1));
    const spots = known((places ? verb.at.filter(k => places.includes(k)) : verb.at).map(k => L.PLACES[k]));
    const at = !place ? NOTHING : t.pick('place' + slot, places ? spots : [NOTHING, ...spots], x => (x.none ? 3 : 1));
    if (indoors(obj, at)) throw NONE;
    const [base, he, past, ing, pp] = verbFor(verb, obj);
    const o = join([mine(obj.en), at.none ? '' : at.at]);
    return { verb, obj, subj, time, at, v: formsOf(t, verb), o, base, he, past, ing, pp };
  }

  function wordsOf(a) {
    const me = !!a.subj.me;
    const s = me ? 'I' : a.subj.en;
    const with_ = verb => join([verb, a.o]);
    return {
      s, S: cap(s), be: me ? 'am' : 'is', have: me ? 'have' : 'has', do: me ? 'don’t' : 'doesn’t', intend: me ? 'intend' : 'intends',
      make: me ? 'make' : 'makes', tend: me ? 'tend' : 'tends', want: me ? 'want' : 'wants',
      V: with_(a.base), Vs: with_(me ? a.base : a.he), Ved: with_(a.past), Ving: with_(a.ing), Vpp: with_(a.pp),
      v: a.base, ved: a.past, o: a.o, T: a.time.en ? ' ' + a.time.en : '',
    };
  }

  const need = id => {
    if (!taught(id)) throw NONE;
  };
  const objectTile = (t, a, particle = 'を') => t.w(a.obj) + particle;
  const where = (t, a) => (a.at.none ? null : t.w(a.at) + 'で');
  const result = (id, clauses, en, spare = [], alt = []) => ({ clauses, en, grammar: [id], spare, alt });
  const clause = (free, end) => ({ free: free.filter(Boolean), end });

  // Wrong readings of the grammar itself, to sit beside the wrong readings of the words.
  const ALT = { neg: '{S} {do} {V}{T}.', must: '{S} {have} to {V}{T}.', can: '{S} can {V}{T}.', done: '{S} {have} just {Vpp}{T}.', want: '{S} {want} to {V}{T}.', try: '{S} will try {Ving}{T}.' };
  const ALT_PAST = { neg: '{S} didn’t {V}{T}.', must: '{S} had to {V}{T}.', can: '{S} could {V}{T}.', want: '{S} wanted to {V}{T}.' };

  const frames = {};
  const add = (id, build) => {
    frames[id] = t => {
      need(id);
      return build(t);
    };
  };

  for (const [id, when, form, end, en, opts = {}] of SIMPLE) {
    add(id, t => {
      const a = activity(t, {
        who: opts.you ? 'me' : opts.who, when, noOwn: opts.you, place: !opts.bare,
        ...(opts.v ? { verbs: opts.v } : {}),
      });
      const words = { ...wordsOf(a), r: a.subj.me ? 'I' : a.subj.they ?? 'they' };
      const text = fill(en, words);
      const table = when === 'past' ? ALT_PAST : ALT;
      const alts = Object.entries(table).filter(([g]) => g !== opts.g).map(([, tpl]) => fill(tpl, words));
      const verb = a.v(form);
      const main = clause(
        [subjectChunk(t, a.subj), timeChunk(t, a.time), where(t, a), opts.pre, objectTile(t, a, opts.ob)],
        [verb, ...tiles(end)],
      );
      return result(id, opts.lead ? [clause([], [opts.lead]), main] : [main], text, [a.v(form === 'dict' ? 'ta' : 'dict'), a.v(form === 'te' ? 'dict' : 'te')], opts.you ? [] : [alts[Math.floor(t.random() * alts.length)]]);
    });
  }

  for (const [id, form, joint, en, opts = {}] of LINKS) {
    add(id, t => {
      const a = activity(t, { verbs: opts.a ?? ACTIVE, slot: 'A', place: false });
      const b = activity(t, { verbs: (opts.b ?? ACTIVE).filter(k => L.VERBS[k] !== a.verb), subject: a.subj, slot: 'B', place: false });
      if (a.obj === b.obj || a.verb.obj === b.verb.obj) throw NONE;
      const A = wordsOf(a);
      const B = wordsOf(b);
      // The second mention of someone is a pronoun where one is known.
      const r = a.subj.me ? 'I' : a.subj.they ?? a.subj.en;
      let mentions = 0;
      const tpl = en.replace(/\{s\}/g, () => (mentions++ ? '{r}' : '{s}'));
      const words = { ...A, r, Ab: A.V, As: A.Vs, Ag: A.Ving, Aed: A.Vpp, Ado: A.do, Bb: B.V, Bs: B.Vs, Bd: B.Ved };
      const bForm = opts.bForm ?? 'masu';
      const end = [b.v(bForm), ...tiles(opts.tail ?? '')];
      return result(id, [
        clause([subjectChunk(t, a.subj), objectTile(t, a)], [a.v(form), ...tiles(joint)]),
        clause([objectTile(t, b, bForm === 'pot' ? 'が' : 'を')], end),
      ], fill(tpl, words), [a.v(form === 'dict' ? 'te' : 'dict')]);
    });
  }

  const MOODS = { in: ['watch', 'read', 'listen', 'study'], out: ['sport', 'photo', 'read', 'listen'] };
  const PLACED = { in: ['home', 'room'], out: ['park', 'sea', 'cafe'] };
  for (const [id, shape, joint, en, opts = {}] of CIRCS) {
    add(id, t => {
      const use = opts.shape ?? shape;
      const list = CIRCUMSTANCES.filter(c => c[use] && (!opts.moods || opts.moods.includes(c.mood)));
      const c = t.pick('why', list, () => 1);
      const b = activity(t, { who: 'me', verbs: MOODS[c.mood], places: PLACED[c.mood], slot: 'B' });
      const B = wordsOf(b);
      const bForm = opts.bForm ?? 'masu';
      const words = { ...B, C: c.C, Cd: c.Cd, Cp: c.Cp, Bs: B.Vs, Bb: B.V, Bd: B.Ved };
      return result(id, [
        clause([], [...(opts.pre ? [opts.pre] : []), ...tiles(c[use]), ...tiles(joint)]),
        clause([where(t, b), objectTile(t, b, bForm === 'pot' ? 'が' : 'を')], [b.v(bForm), ...tiles(opts.tail ?? '')]),
      ], fill(en, words), [b.v('te')]);
    });
  }

  for (const [id, form, joint, en, opts = {}] of INTERRUPTS) {
    add(id, t => {
      const a = activity(t, { who: 'me', slot: 'A', place: false });
      const event = t.pick('what', EVENTS, () => 1);
      const A = wordsOf(a);
      const words = { ...A, Ab: A.V, Ag: A.Ving, App: A.Vpp, E: event.en };
      const end = [a.v(form), ...tiles(joint), ...(opts.twice ? [a.v('nai'), opts.twice] : [])];
      return result(id, [clause([objectTile(t, a)], end), clause([event.jp[0]], event.jp[1])], fill(en, words), [a.v('te')]);
    });
  }

  // ----- set shapes -----

  const put = (jp, x) => jp.replace('%', x.jp);
  /** A sentence of fixed shape: slots are {name: choices}; parts and English are built from them. Its tiles keep their order. */
  function shape(id, slots, parts, en) {
    add(id, t => {
      const got = Object.fromEntries(Object.entries(slots).map(([name, list]) => [name, t.pick(name, list, () => 1)]));
      return result(id, [clause([], parts(got).flatMap(x => (x ? tiles(x) : [])))], cap(en(got)));
    });
  }

  shape('n4-ageru-kureru-morau', {
    way: [
      { key: 'gave', to: 'に', verb: 'あげました', en: g => `I gave ${g.who.en} ${g.what.en}.` },
      { key: 'got', to: 'に', verb: 'もらいました', en: g => `I got ${g.what.en} from ${g.who.en}.` },
      { key: 'given', to: 'が', verb: 'くれました', en: g => `${g.who.en} gave me ${g.what.en}.` },
    ], who: WHO, what: GIFT,
  }, g => [g.who.jp + g.way.to, g.what.jp + 'を', g.way.verb], g => g.way.en(g));
  const NEEDS = [
    ['{練習|れんしゅう}しない', '{練習|れんしゅう}して', 'practise', 'ピアノは+ひけません', 'play the piano'],
    ['{漢字|かんじ}を+{覚|おぼ}えない', '{漢字|かんじ}を+{覚|おぼ}えて', 'learn the kanji', '{新聞|しんぶん}は+{読|よ}めません', 'read the newspaper'],
    ['お{金|かね}を+ためない', 'お{金|かね}を+ためて', 'save money', '{旅行|りょこう}に+{行|い}けません', 'go travelling'],
    ['{宿題|しゅくだい}を+しない', '{宿題|しゅくだい}を+して', 'do my homework', '{遊|あそ}びに+{行|い}けません', 'go out to play'],
  ].map(([nai, te, doing, jp, can]) => ({ key: doing, nai, te, doing, jp, can }));
  shape('n2-nai-koto-ni-wa', { pair: NEEDS }, g => [g.pair.nai + 'ことには、', g.pair.jp], g => `Unless I ${g.pair.doing}, I can’t ${g.pair.can}.`);
  shape('n2-nai-kagiri', { pair: NEEDS }, g => [g.pair.nai + '{限|かぎ}り、', g.pair.jp], g => `As long as I don’t ${g.pair.doing}, I can’t ${g.pair.can}.`);
  shape('n2-te-kara-de-nai-to', { pair: NEEDS }, g => [g.pair.te + 'からでないと、', g.pair.jp], g => `Not until I ${g.pair.doing} can I ${g.pair.can}.`);

  const FAVOUR = [Q('てがみを+{書|か}いて', 'wrote a letter', 'write a letter'), Q('{歌|うた}を+{歌|うた}って', 'sang a song', 'sing a song'), Q('{料理|りょうり}を+{作|つく}って', 'cooked a meal', 'cook a meal'), Q('{荷物|にもつ}を+{持|も}って', 'carried the bags', 'carry the bags'), Q('{部屋|へや}を+{掃除|そうじ}して', 'cleaned the room', 'clean the room'), Q('コーヒーを+いれて', 'made coffee', 'make coffee')];
  shape('n4-te-ageru', { who: WHO, deed: FAVOUR }, g => [g.who.jp + 'に', g.deed.jp + '+あげました'], g => `I ${g.deed.en} for ${g.who.en}.`);
  shape('n4-te-kureru', { who: WHO, deed: FAVOUR }, g => [g.who.jp + 'が', g.deed.jp + '+くれました'], g => `${g.who.en} ${g.deed.en} for me.`);
  shape('n4-te-morau', { who: WHO, deed: FAVOUR }, g => [g.who.jp + 'に', g.deed.jp + '+もらいました'], g => `I had ${g.who.en} ${g.deed.other} for me.`);
  shape('n4-te-kudasaru-te-itadaku', {
    way: [{ key: 'kudasaru', to: 'が', verb: 'くださいました' }, { key: 'itadaku', to: 'に', verb: 'いただきました' }], deed: FAVOUR,
  }, g => ['{先生|せんせい}' + g.way.to, g.deed.jp + '+' + g.way.verb], g => `The teacher very kindly ${g.deed.en} for me.`);
  shape('n4-te-aru', {
    thing: [P('{窓|まど}が+{開|あ}けて', 'the window has been opened and left so'), P('ドアが+{閉|し}めて', 'the door has been shut ready'), P('{名前|なまえ}が+{書|か}いて', 'a name has been written on it'), P('{花|はな}が+{飾|かざ}って', 'flowers have been put out'), P('{料理|りょうり}が+{作|つく}って', 'a meal has been made ready'), P('{地図|ちず}が+{貼|は}って', 'a map has been put up')],
  }, g => [g.thing.jp + '+あります'], g => `${g.thing.en}.`);
  const LEARN = [P('すしの+{作|つく}り{方|かた}', 'make sushi'), P('{漢字|かんじ}の+{読|よ}み{方|かた}', 'read the kanji'), P('はしの+{使|つか}い{方|かた}', 'use chopsticks'), P('{駅|えき}までの+{行|い}き{方|かた}', 'get to the station'), P('この{字|じ}の+{書|か}き{方|かた}', 'write this character')];
  shape('n4-kata', { how: LEARN }, g => [g.how.jp + 'を', '{教|おし}えてください'], g => `Please show me how to ${g.how.en}.`);
  shape('n5-ni-iku', {
    who: WHO, deed: [P('{映画|えいが}を+{見|み}に', 'see a film'), P('すしを+{食|た}べに', 'eat sushi'), P('{本|ほん}を+{買|か}いに', 'buy a book'), P('{花|はな}を+{見|み}に', 'look at the flowers'), P('{泳|およ}ぎに', 'swim')],
  }, g => [g.who.jp + 'と', g.deed.jp + '+{行|い}きます'], g => `I’m going with ${g.who.en} to ${g.deed.en}.`);
  shape('n5-ni-suru', { what: [...FOOD, P('コーヒー', 'coffee'), P('お{茶|ちゃ}', 'tea')], size: [P('', ''), P('{私|わたし}は+', ' for me')] },
    g => [...tiles(g.size.jp), g.what.jp + 'に', 'します'], g => `I’ll have the ${g.what.en}${g.size.en}.`);
  const PAIRS = [...FOOD, P('パン', 'bread'), P('{肉|にく}', 'meat'), P('{魚|さかな}', 'fish'), P('{果物|くだもの}', 'fruit')];
  const pair = (id, jp, en) => shape(id, { x: PAIRS, y: PAIRS, who: [P('', 'I'), P('{母|はは}は', 'my mother'), P('{父|ちち}は', 'my father')] },
    g => {
      if (g.x === g.y) throw NONE;
      return [g.who.jp || null, ...jp(g), '{食|た}べます'].filter(Boolean);
    }, g => en(g, g.who.en === 'I' ? 'eat' : 'eats'));
  pair('n5-ka-or', g => [g.x.jp + 'か', g.y.jp + 'を'], (g, eat) => `${g.who.en} ${eat} ${g.x.en} or ${g.y.en}.`);
  pair('n4-toka-toka', g => [g.x.jp + 'とか', g.y.jp + 'とかを'], (g, eat) => `${g.who.en} ${eat} things like ${g.x.en} and ${g.y.en}.`);
  pair('n1-dano-dano', g => [g.x.jp + 'だの', g.y.jp + 'だの', 'いろいろ'], (g, eat) => `${g.who.en} ${eat} all sorts: ${g.x.en}, ${g.y.en}, you name it.`);
  pair('n4-nado', g => [g.x.jp + 'や', g.y.jp + 'などを'], (g, eat) => `${g.who.en} ${eat} ${g.x.en}, ${g.y.en} and so on.`);
  pair('n3-dake-de-naku', g => [g.x.jp + 'だけでなく、', g.y.jp + 'も'], (g, eat) => `${g.who.en} ${eat} not only ${g.x.en} but also ${g.y.en}.`);
  pair('n3-bakari-de-naku', g => [g.x.jp + 'ばかりでなく、', g.y.jp + 'も'], (g, eat) => `${g.who.en} ${eat} ${g.y.en} as well as ${g.x.en}.`);
  pair('n2-bakari-ka', g => [g.x.jp + 'ばかりか、', g.y.jp + 'まで'], (g, eat) => `${g.who.en} ${eat} ${g.x.en}, and on top of that even ${g.y.en}.`);
  pair('n2-wa-mochiron-wa-motoyori', g => [g.x.jp + 'はもちろん、', g.y.jp + 'も'], (g, eat) => `${g.who.en} ${eat} ${g.y.en}, to say nothing of ${g.x.en}.`);
  pair('n2-ni-kagirazu', g => [g.x.jp + 'に{限|かぎ}らず、', g.y.jp + 'も'], (g, eat) => `${g.who.en} ${eat} not just ${g.x.en} but ${g.y.en} too.`);
  pair('n1-nomi-narazu', g => [g.x.jp + 'のみならず、', g.y.jp + 'も'], (g, eat) => `${g.who.en} ${eat} not merely ${g.x.en} but ${g.y.en} as well.`);
  pair('n1-ni-todomarazu', g => [g.x.jp + 'にとどまらず、', g.y.jp + 'まで'], (g, eat) => `${g.who.en} ${eat} more than ${g.x.en}: even ${g.y.en}.`);
  pair('n1-mo-saru-koto-nagara', g => [g.x.jp + 'もさることながら、', g.y.jp + 'もよく'], (g, eat) => `${g.who.en} ${eat} plenty of ${g.x.en}, but also a lot of ${g.y.en}.`);
  shape('n4-de-mo-suggestion', { what: [P('お{茶|ちゃ}', 'tea'), P('コーヒー', 'a coffee'), P('{映画|えいが}', 'a film'), P('{散歩|さんぽ}', 'a walk'), P('{食事|しょくじ}', 'a meal')] },
    g => [g.what.jp + 'でも', 'どうですか'], g => `How about ${g.what.en} or something?`);

  const ADJ = [Q('{寒|さむ}', 'cold', 'colder'), Q('{暑|あつ}', 'hot', 'hotter'), Q('{忙|いそが}し', 'busy', 'busier'), Q('{高|たか}', 'expensive', 'more expensive'), Q('{安|やす}', 'cheap', 'cheaper'), Q('{楽|たの}し', 'fun', 'more fun'), Q('{難|むずか}し', 'difficult', 'more difficult')];
  const TOPIC = [P('{外|そと}は', 'outside'), P('{最近|さいきん}は', 'lately')];
  shape('n5-ku-naru-ni-naru', { when: TOPIC, how: ADJ }, g => [g.when.jp, g.how.jp + 'くなりました'], g => `${g.when.en}, it has become ${g.how.en}.`);
  shape('n2-you-ni-yotte-wa', { way: [P('{考|かんが}えよう', 'how you look at it'), P('やりよう', 'how you go about it'), P('{使|つか}いよう', 'how you use it')], thing: [P('この{仕事|しごと}は', 'this job'), P('この{町|まち}は', 'this town'), P('この{道具|どうぐ}は', 'this tool')], how: ADJ },
    g => [g.way.jp + 'によっては、', g.thing.jp, g.how.jp + 'いです'], g => `Depending on ${g.way.en}, ${g.thing.en} can be ${g.how.en}.`);
  shape('n1-ni-mo-mashite', { when: [P('{以前|いぜん}', 'before'), P('{去年|きょねん}', 'last year')], how: ADJ },
    g => [g.when.jp + 'にもまして、', g.how.jp + 'くなりました'], g => `It has become even ${g.how.other} than ${g.when.en}.`);
  shape('n3-ni-kurabete', { than: [P('{昨日|きのう}', 'yesterday'), P('{去年|きょねん}', 'last year'), P('{東京|とうきょう}', 'Tokyo')], how: ADJ },
    g => [g.than.jp + 'に{比|くら}べて', g.how.jp + 'いです'], g => `Compared with ${g.than.en}, it is ${g.how.other}.`);
  shape('n4-sou-da-appearance', { what: FOOD, how: [P('おいしそう', 'looks delicious'), P('{辛|から}そう', 'looks spicy'), P('{熱|あつ}そう', 'looks very hot'), P('{高|たか}そう', 'looks expensive')] },
    g => ['この' + g.what.jp + 'は', g.how.jp + 'です'], g => `This ${g.what.en} ${g.how.en}.`);
  shape('n2-ue-ni', { what: FOOD, how: [P('{安|やす}い{上|うえ}に、+おいしい', 'cheap, and tasty into the bargain'), P('{高|たか}い{上|うえ}に、+まずい', 'expensive, and on top of that bad'), P('{早|はや}い{上|うえ}に、+{安|やす}い', 'quick, and cheap as well')] },
    g => ['この{店|みせ}の' + g.what.jp + 'は', g.how.jp + 'です'], g => `The ${g.what.en} here is ${g.how.en}.`);

  const TALK = [P('{日本|にほん}', 'Japan'), P('{仕事|しごと}', 'work'), P('{音楽|おんがく}', 'music'), P('{映画|えいが}', 'films'), P('{家族|かぞく}', 'family'), P('{料理|りょうり}', 'cooking')];
  const SAY = [P('{話|はな}しました', 'talked'), P('{調|しら}べました', 'did some research'), P('{書|か}きました', 'wrote'), P('{聞|き}きました', 'asked')];
  shape('n3-ni-tsuite', { who: WHO, topic: TALK, did: SAY }, g => [g.who.jp + 'と', g.topic.jp + 'について', g.did.jp], g => `With ${g.who.en}, I ${g.did.en} about ${g.topic.en}.`);
  shape('n3-ni-kanshite-ni-kansuru', { topic: TALK, did: [P('{本|ほん}を+{読|よ}みました', 'read a book'), P('{話|はなし}を+{聞|き}きました', 'listened to a talk'), P('{記事|きじ}を+{書|か}きました', 'wrote an article')] },
    g => [g.topic.jp + 'に{関|かん}する', g.did.jp], g => `I ${g.did.en} concerning ${g.topic.en}.`);
  shape('n3-ni-yoru-to-ni-yoreba', { source: [P('ニュース', 'the news'), P('{天気予報|てんきよほう}', 'the forecast'), P('{友達|ともだち}の{話|はなし}', 'my friend')], what: [P('{雨|あめ}が+{降|ふ}る', 'it will rain'), P('{雪|ゆき}が+{降|ふ}る', 'it will snow'), P('{暑|あつ}くなる', 'it will get hot'), P('{寒|さむ}くなる', 'it will get cold')] },
    g => [g.source.jp + 'によると、', '{明日|あした}は', g.what.jp + '+そうです'], g => `According to ${g.source.en}, ${g.what.en} tomorrow.`);
  shape('n2-osore-ga-aru', { when: [P('{今夜|こんや}は', 'tonight'), P('{明日|あした}は', 'tomorrow'), P('{週末|しゅうまつ}は', 'this weekend')], what: [P('{大雨|おおあめ}になる', 'heavy rain'), P('{雪|ゆき}が{降|ふ}る', 'snow'), P('{台風|たいふう}が{来|く}る', 'a typhoon')] },
    g => [g.when.jp, g.what.jp, 'おそれが+あります'], g => `There is a risk of ${g.what.en} ${g.when.en}.`);
  shape('n2-ni-hanshite', { against: [P('{天気予報|てんきよほう}', 'the forecast'), P('{予想|よそう}', 'expectations'), P('{期待|きたい}', 'hopes')], what: [P('{雨|あめ}が+{降|ふ}りました', 'it rained'), P('{雪|ゆき}が+{降|ふ}りました', 'it snowed'), P('{試合|しあい}に+{負|ま}けました', 'we lost the match'), P('{試合|しあい}に+{勝|か}ちました', 'we won the match')] },
    g => [g.against.jp + 'に{反|はん}して、', g.what.jp], g => `Contrary to ${g.against.en}, ${g.what.en}.`);
  shape('n1-o-yogi-naku-sareru', { why: BAD.slice(0, 3), what: [P('{試合|しあい}は', 'the match'), P('お{祭|まつ}りは', 'the festival'), P('{旅行|りょこう}は', 'the trip'), P('コンサートは', 'the concert')] },
    g => [g.why.jp + 'のため、', g.what.jp, '{中止|ちゅうし}を+{余儀|よぎ}なくされました'], g => `Because of ${g.why.en}, ${g.what.en} had to be cancelled.`);
  shape('n3-sei-de', { why: BAD, what: [P('{出|で}かけられませんでした', 'couldn’t go out'), P('{眠|ねむ}れませんでした', 'couldn’t sleep'), P('{約束|やくそく}に+{遅|おく}れました', 'was late for the appointment'), P('{旅行|りょこう}に+{行|い}けませんでした', 'couldn’t go on the trip')] },
    g => [g.why.jp + 'のせいで、', g.what.jp], g => `Because of ${g.why.en}, I ${g.what.en}.`);
  shape('n1-o-mono-tomo-sezu', { why: BAD.slice(0, 3), what: [P('{出|で}かけました', 'went out'), P('{走|はし}り{続|つづ}けました', 'kept running'), P('{会社|かいしゃ}へ+{行|い}きました', 'went to the office'), P('{山|やま}に+{登|のぼ}りました', 'climbed the mountain')] },
    g => [g.why.jp + 'をものともせず、', g.what.jp], g => `Undeterred by ${g.why.en}, I ${g.what.en}.`);
  shape('n3-ni-taishite', { who: [P('{客|きゃく}', 'customers'), P('{先生|せんせい}', 'the teacher'), P('{両親|りょうしん}', 'my parents')], how: [P('{丁寧|ていねい}に+{話|はな}します', 'speak politely'), P('いつも+{親切|しんせつ}です', 'am always kind'), P('うそを+{言|い}いません', 'don’t tell lies')] },
    g => [g.who.jp + 'に{対|たい}して', g.how.jp], g => `Towards ${g.who.en}, I ${g.how.en}.`);

  const AIM = [P('{日本|にほん}へ+{行|い}く', 'go to Japan'), P('{車|くるま}を+{買|か}う', 'buy a car'), P('{大学|だいがく}に+{入|はい}る', 'get into university'), P('{家|いえ}を+{建|た}てる', 'build a house')];
  shape('n4-tame-ni', { aim: AIM, means: [P('お{金|かね}を+ためています', 'saving money'), P('{毎日|まいにち}+{働|はたら}いています', 'working every day'), P('{一生|いっしょう}+{懸命|けんめい}+がんばっています', 'doing everything I can')] },
    g => [g.aim.jp + '+ために、', g.means.jp], g => `I am ${g.means.en} in order to ${g.aim.en}.`);
  const ABLE = [P('{日本語|にほんご}が+{話|はな}せる', 'speak Japanese'), P('{漢字|かんじ}が+{読|よ}める', 'read kanji'), P('ピアノが+ひける', 'play the piano'), P('{上手|じょうず}に+{泳|およ}げる', 'swim well'), P('おいしい{料理|りょうり}が+{作|つく}れる', 'cook good food')];
  const DAILY = [P('{毎日|まいにち}+{練習|れんしゅう}しています', 'practise every day'), P('{毎朝|まいあさ}+{早|はや}く+{起|お}きています', 'get up early every morning'), P('{週末|しゅうまつ}も+{勉強|べんきょう}しています', 'work at it at weekends too')];
  shape('n4-you-ni', { aim: ABLE, means: DAILY }, g => [g.aim.jp + '+ように、', g.means.jp], g => `So that I can ${g.aim.en}, I ${g.means.en}.`);
  shape('n1-beku', { aim: AIM, means: DAILY }, g => [g.aim.jp + '+べく、', g.means.jp], g => `With a view to being able to ${g.aim.en}, I ${g.means.en}.`);

  const AFTER = [P('{日本|にほん}に+{来|き}て', 'coming to Japan'), P('{一人|ひとり}で+{住|す}んで', 'living on my own'), P('{大人|おとな}になって', 'growing up'), P('{病気|びょうき}になって', 'falling ill')];
  const FOUND = [P('{料理|りょうり}の{大切|たいせつ}さが+わかりました', 'understand why cooking matters'), P('{家族|かぞく}の{大切|たいせつ}さを+{知|し}りました', 'learn what family is worth'), P('{自分|じぶん}で+{掃除|そうじ}しました', 'do my own cleaning'), P('お{金|かね}の{大切|たいせつ}さに+{気|き}がつきました', 'realise the value of money')];
  shape('n3-te-hajimete', { after: AFTER, found: FOUND }, g => [g.after.jp, 'はじめて', g.found.jp], g => `Only after ${g.after.en} did I ${g.found.en}.`);
  shape('n1-te-kara-to-iu-mono', { after: AFTER, now: [P('{毎日|まいにち}が+{楽|たの}しいです', 'every day is fun'), P('{朝|あさ}+{早|はや}く+{起|お}きています', 'I have been getting up early'), P('よく+{料理|りょうり}しています', 'I have been cooking a lot')] },
    g => [g.after.jp + 'からというもの、', g.now.jp], g => `Ever since ${g.after.en}, ${g.now.en}.`);
  const SINCE = [P('{日本|にほん}に+{来|き}て', 'I came to Japan'), P('{大学|だいがく}を+{出|で}て', 'I left university'), P('{引|ひ}っ{越|こ}して', 'I moved house'), P('{結婚|けっこん}して', 'I got married')];
  shape('n2-te-irai', { since: SINCE, now: [P('{一度|いちど}も+{会|あ}っていません', 'I haven’t seen them once'), P('ずっと+{忙|いそが}しいです', 'I have been busy the whole time'), P('{毎朝|まいあさ}+{走|はし}っています', 'I have been running every morning')] },
    g => [g.since.jp + '{以来|いらい}、', g.now.jp], g => `Since ${g.since.en}, ${g.now.en}.`);

  shape('n3-buri', { gap: [P('{三年|さんねん}', 'three years'), P('{半年|はんとし}', 'six months'), P('{一週間|いっしゅうかん}', 'a week'), P('{十年|じゅうねん}', 'ten years')], did: [P('{国|くに}に+{帰|かえ}りました', 'went home to my country'), P('{映画|えいが}を+{見|み}ました', 'saw a film'), P('{泳|およ}ぎました', 'swam'), P('{祖母|そぼ}に+{会|あ}いました', 'saw my grandmother')] },
    g => [g.gap.jp + 'ぶりに', g.did.jp], g => `I ${g.did.en} for the first time in ${g.gap.en}.`);
  const HOURS = [P('{三時間|さんじかん}', 'three hours'), P('{二日間|ふつかかん}', 'two days'), P('{一週間|いっしゅうかん}', 'a week'), P('{半年|はんとし}', 'six months')];
  shape('n2-ni-watatte', { time: HOURS, did: [P('{会議|かいぎ}が+{続|つづ}きました', 'the meeting went on'), P('{雨|あめ}が+{降|ふ}り{続|つづ}きました', 'the rain kept falling'), P('{工事|こうじ}が+{行|おこな}われました', 'the works were carried out')] },
    g => [g.time.jp + 'にわたって', g.did.jp], g => `For ${g.time.en} on end, ${g.did.en}.`);
  shape('n2-o-nozoite', { day: [P('{日曜日|にちようび}', 'Sunday'), P('{土曜日|どようび}', 'Saturday'), P('{月曜日|げつようび}', 'Monday')], did: [P('{働|はたら}いています', 'work'), P('{走|はし}っています', 'run'), P('{勉強|べんきょう}しています', 'study'), P('{店|みせ}を+{開|あ}けています', 'open the shop')] },
    g => [g.day.jp + 'を{除|のぞ}いて', '{毎日|まいにち}', g.did.jp], g => `I ${g.did.en} every day except ${g.day.en}.`);
  shape('n2-o-kikkake-ni', { spark: [P('アニメ', 'anime'), P('{旅行|りょこう}', 'a trip'), P('{歌|うた}', 'a song'), P('{友達|ともだち}の{話|はなし}', 'something a friend said')], did: [P('{日本語|にほんご}を+{勉強|べんきょう}し{始|はじ}めました', 'started studying Japanese'), P('{料理|りょうり}を+{始|はじ}めました', 'took up cooking'), P('{絵|え}を+かき{始|はじ}めました', 'started drawing')] },
    g => [g.spark.jp + 'をきっかけに、', g.did.jp], g => `Prompted by ${g.spark.en}, I ${g.did.en}.`);
  shape('n2-ni-mukete', { aim: EVENT, did: [P('{毎日|まいにち}+{準備|じゅんび}しています', 'getting ready every day'), P('{練習|れんしゅう}しています', 'practising'), P('{計画|けいかく}を+{立|た}てています', 'making plans')] },
    g => [g.aim.jp + 'に{向|む}けて', g.did.jp], g => `With ${g.aim.en} in view, I am ${g.did.en}.`);
  shape('n2-no-moto-de-no-moto-ni', { who: [P('{有名|ゆうめい}な{先生|せんせい}', 'a famous teacher'), P('{祖父|そふ}', 'my grandfather'), P('プロの{料理人|りょうりにん}', 'a professional chef')], did: [P('{料理|りょうり}を+{習|なら}っています', 'learning to cook'), P('{書道|しょどう}を+{習|なら}っています', 'learning calligraphy'), P('ピアノを+{練習|れんしゅう}しています', 'practising the piano')] },
    g => [g.who.jp + 'のもとで', g.did.jp], g => `I am ${g.did.en} under ${g.who.en}.`);
  shape('n2-nuki-de-nuki-ni', { what: [P('{朝|あさ}ごはん', 'breakfast'), P('{昼|ひる}ごはん', 'lunch'), P('{休|やす}み', 'a break')], did: [P('{働|はたら}きました', 'worked'), P('{勉強|べんきょう}しました', 'studied'), P('{歩|ある}き{続|つづ}けました', 'kept walking')] },
    g => [g.what.jp + '{抜|ぬ}きで', g.did.jp], g => `I ${g.did.en} without ${g.what.en}.`);
  shape('n2-o-komete', { what: [P('てがみを+{書|か}きました', 'wrote a letter'), P('{歌|うた}を+{歌|うた}いました', 'sang a song'), P('お{弁当|べんとう}を+{作|つく}りました', 'made a packed lunch')], who: WHO },
    g => [g.who.jp + 'に', '{心|こころ}をこめて', g.what.jp], g => `With all my heart, I ${g.what.en} for ${g.who.en}.`);
  shape('n2-o-tsuujite-o-tooshite', { way: [P('{旅行|りょこう}', 'travel'), P('{仕事|しごと}', 'work'), P('スポーツ', 'sport'), P('{料理|りょうり}', 'cooking')], got: [P('{友達|ともだち}が+できました', 'I made friends'), P('いろいろなことを+{学|まな}びました', 'I learnt all sorts of things'), P('{自信|じしん}が+つきました', 'I gained confidence')] },
    g => [g.way.jp + 'を{通|とお}して', g.got.jp], g => `Through ${g.way.en}, ${g.got.en}.`);
  shape('n2-sai-ni', { when: [P('{帰|かえ}る', 'leave for home'), P('{出|で}かける', 'go out'), P('{寝|ね}る', 'go to bed')], what: [P('{窓|まど}を+{閉|し}めて', 'shut the window'), P('{電気|でんき}を+{消|け}して', 'turn off the light'), P('かぎを+かけて', 'lock the door')] },
    g => [g.when.jp + '{際|さい}は、', g.what.jp + '+ください'], g => `When you ${g.when.en}, please ${g.what.en}.`);
  shape('n2-shidai', { when: [P('{着|つ}き', 'I arrive'), P('{終|お}わり', 'it finishes'), P('{帰|かえ}り', 'I get home'), P('わかり', 'I find out')], who: WHO },
    g => [g.when.jp + '{次第|しだい}、', g.who.jp + 'に', '{連絡|れんらく}します'], g => `As soon as ${g.when.en}, I’ll get in touch with ${g.who.en}.`);
  const LOST = [P('かぎ', 'my key'), P('{財布|さいふ}', 'my wallet'), P('{傘|かさ}', 'my umbrella'), P('{切符|きっぷ}', 'my ticket')];
  shape('n2-bakari-ni', { what: LOST, so: [P('うちに+{帰|かえ}らなければなりませんでした', 'had to go back home'), P('{約束|やくそく}に+{遅|おく}れました', 'was late'), P('{大変|たいへん}な{目|め}に+あいました', 'had a dreadful time')] },
    g => [g.what.jp + 'を', '{忘|わす}れたばかりに、', g.so.jp], g => `All because I forgot ${g.what.en}, I ${g.so.en}.`);
  const CHOSE = [P('{赤|あか}いのを+{買|か}いました', 'bought the red one'), P('{京都|きょうと}へ+{行|い}くことにしました', 'decided to go to Kyoto'), P('{仕事|しごと}を+{辞|や}めました', 'left my job'), P('{何|なに}も+{買|か}いませんでした', 'bought nothing')];
  shape('n2-ageku', { what: CHOSE, first: [P('{迷|まよ}った', 'dithering'), P('{考|かんが}えた', 'thinking'), P('{調|しら}べた', 'looking into it')] },
    g => ['さんざん', g.first.jp + 'あげく、', g.what.jp], g => `After no end of ${g.first.en}, I ${g.what.en} in the end.`);
  shape('n2-sue-ni', { what: CHOSE, first: [P('{相談|そうだん}した', 'discussing it'), P('{考|かんが}えた', 'thinking'), P('{比|くら}べた', 'comparing')] },
    g => ['よく', g.first.jp + '{末|すえ}に、', g.what.jp], g => `After ${g.first.en} carefully, I finally ${g.what.en}.`);
  shape('n2-kiri', { what: [P('{本|ほん}', 'a book'), P('{傘|かさ}', 'an umbrella'), P('お{金|かね}', 'some money'), P('ペン', 'a pen')], who: WHO },
    g => [g.who.jp + 'に', g.what.jp + 'を', '{借|か}りたきり、', '{返|かえ}していません'], g => `I borrowed ${g.what.en} from ${g.who.en} and still haven’t given it back.`);
  shape('n2-dokoro-ka', {
    gap: [P('{漢字|かんじ}どころか、+ひらがなも+{読|よ}めません', 'read even hiragana, never mind kanji'), P('{手紙|てがみ}どころか、+{名前|なまえ}も+{書|か}けません', 'write even my name, never mind a letter'), P('{料理|りょうり}どころか、+お{茶|ちゃ}も+いれられません', 'so much as make tea, never mind cook'), P('{旅行|りょこう}どころか、+{散歩|さんぽ}も+できません', 'even go for a walk, never mind travel')],
    why: [P('まだ', 'yet'), P('{実|じつ}は', 'in fact')],
  }, g => [g.why.jp, g.gap.jp], g => `I can’t ${g.gap.en} (${g.why.en}).`);
  shape('n1-wa-oroka', {
    gap: [Q('{漢字|かんじ}はおろか、+ひらがなも+{読|よ}めません', 'I can’t read hiragana, let alone kanji', 'my brother can’t read hiragana, let alone kanji'),
      Q('{海外|かいがい}はおろか、+{隣|となり}の{町|まち}にも+{行|い}ったことがありません', 'I have never even been to the next town, let alone abroad', 'my brother has never even been to the next town, let alone abroad'),
      Q('{車|くるま}はおろか、+{自転車|じてんしゃ}も+{持|も}っていません', 'I don’t own so much as a bicycle, let alone a car', 'my brother doesn’t own so much as a bicycle, let alone a car')],
    lead: [P('{私|わたし}は', 'me'), P('{弟|おとうと}は', 'my brother')],
  }, g => [g.lead.jp, g.gap.jp], g => `${g.lead.en === 'me' ? g.gap.en : g.gap.other}.`);
  shape('n2-dokoro-de-wa-nai', { why: [P('{忙|いそが}しくて、', 'busy'), P('{心配|しんぱい}で、', 'worried'), P('{疲|つか}れていて、', 'tired')], what: [P('{映画|えいが}', 'a film'), P('{旅行|りょこう}', 'a trip'), P('ゲーム', 'games'), P('{飲|の}み{会|かい}', 'a night out')] },
    g => [g.why.jp, g.what.jp + 'どころでは', 'ありません'], g => `I am too ${g.why.en} even to think about ${g.what.en}.`);
  shape('n2-to-itte-mo', { claim: [P('{日本語|にほんご}が+{話|はな}せる', 'speak Japanese'), P('{料理|りょうり}が+できる', 'cook'), P('ピアノが+ひける', 'play the piano'), P('{車|くるま}が+{運転|うんてん}できる', 'drive')], but: [P('{少|すこ}しだけです', 'only a little'), P('{下手|へた}です', 'badly')] },
    g => [g.claim.jp + '+といっても、', g.but.jp], g => `I say I can ${g.claim.en}, but ${g.but.en}.`);
  shape('n2-ni-kakawarazu', { what: [P('{天気|てんき}', 'the weather'), P('{季節|きせつ}', 'the season'), P('{曜日|ようび}', 'the day of the week')], did: [P('{毎朝|まいあさ}+{走|はし}ります', 'go running every morning'), P('{自転車|じてんしゃ}で+{通|かよ}います', 'go by bicycle'), P('{窓|まど}を+{開|あ}けます', 'open the window')] },
    g => [g.what.jp + 'にかかわらず、', g.did.jp], g => `Whatever ${g.what.en}, I ${g.did.en}.`);
  shape('n2-ni-kagiru', { season: [P('{夏|なつ}', 'in summer'), P('{冬|ふゆ}', 'in winter'), P('{疲|つか}れた{日|ひ}', 'after a tiring day')], what: [P('ビール', 'a beer'), P('お{風呂|ふろ}', 'a hot bath'), P('ラーメン', 'ramen'), P('アイスクリーム', 'ice cream')] },
    g => [g.season.jp + 'は', g.what.jp + 'に', '{限|かぎ}ります'], g => `${g.season.en}, nothing beats ${g.what.en}.`);
  shape('n2-ni-shiro-ni-seyo', { act: [P('{行|い}く', 'go', 'go'), P('{来|く}る', 'come'), P('{参加|さんか}する', 'take part'), P('{手伝|てつだ}う', 'help')], so: [P('{連絡|れんらく}してください', 'let me know'), P('{早|はや}く+{決|き}めてください', 'decide soon')] },
    g => {
      const no = { go: '{行|い}かない', come: '{来|こ}ない', 'take part': '{参加|さんか}しない', help: '{手伝|てつだ}わない' }[g.act.en];
      return [g.act.jp + 'にしろ', no + 'にしろ、', g.so.jp];
    }, g => `Whether you ${g.act.en} or not, ${g.so.en}.`);

  shape('n1-gatera', { walk: [P('{散歩|さんぽ}', 'a walk'), P('{買|か}い{物|もの}', 'the shopping'), P('ドライブ', 'a drive')], errand: [P('{花|はな}を+{見|み}に', 'look at the flowers'), P('パンを+{買|か}いに', 'buy some bread'), P('{図書館|としょかん}へ+{本|ほん}を+{返|かえ}しに', 'return a book to the library')] },
    g => [g.walk.jp + 'がてら、', g.errand.jp, '{行|い}きます'], g => `While I’m out for ${g.walk.en}, I’ll go and ${g.errand.en}.`);
  shape('n1-katawara', { job: [P('{会社|かいしゃ}で+{働|はたら}く', 'working at a company'), P('{学校|がっこう}で+{教|おし}える', 'teaching at a school'), P('{子供|こども}を+{育|そだ}てる', 'raising children')], side: [P('{小説|しょうせつ}を+{書|か}いています', 'writing a novel'), P('{大学|だいがく}で+{学|まな}んでいます', 'studying at university'), P('{畑|はたけ}を+{作|つく}っています', 'growing vegetables')] },
    g => [g.job.jp + 'かたわら、', g.side.jp], g => `Alongside ${g.job.en}, I am ${g.side.en}.`);
  shape('n1-tara-saigo-ga-saigo', { what: [P('この{本|ほん}を+{読|よ}み', 'reading this book'), P('このゲームを+し', 'playing this game'), P('このお{菓子|かし}を+{食|た}べ', 'eating these sweets'), P('この{歌|うた}を+{聞|き}き', 'listening to this song')], end: [P('やめられません', 'can’t stop'), P('{寝|ね}られません', 'can’t get to sleep')] },
    g => [g.what.jp + '{始|はじ}めたら', '{最後|さいご}、', g.end.jp], g => `Once you start ${g.what.en}, that’s it: you ${g.end.en}.`);
  shape('n1-tomo-naru-to-tomo-nareba', { when: CROWD, place: SPOT }, g => [g.when.jp + 'ともなると、', g.place.jp + 'は', '{人|ひと}で+いっぱいになります'], g => `Come ${g.when.en}, ${g.place.en} fills up with people.`);
  shape('n1-to-atte', { when: CROWD, place: SPOT }, g => [g.when.jp + 'とあって、', g.place.jp + 'は', '{大|おお}にぎわいです'], g => `It being ${g.when.en}, ${g.place.en} is packed.`);
  shape('n1-you-mono-nara', { slip: [P('{約束|やくそく}を+{忘|わす}れよう', 'forget a promise'), P('{母|はは}の{誕生日|たんじょうび}を+{忘|わす}れよう', 'forget my mother’s birthday'), P('{仕事|しごと}に+{遅|おく}れよう', 'turn up late for work')], then: [P('{大変|たいへん}です', 'there is serious trouble'), P('ひどく+{怒|おこ}られます', 'I get a real telling off')] },
    g => [g.slip.jp + 'ものなら、', g.then.jp], g => `If I so much as ${g.slip.en}, ${g.then.en}.`);
  shape('n1-soba-kara', { what: [P('{単語|たんご}を+{覚|おぼ}える', 'words as fast as I learn them'), P('{人|ひと}の{名前|なまえ}を+{聞|き}く', 'names as soon as I hear them'), P('{番号|ばんごう}を+{聞|き}く', 'numbers the moment I hear them')], how: [P('{忘|わす}れます', 'forget'), P('{忘|わす}れてしまいます', 'completely forget')] },
    g => [g.what.jp + 'そばから', g.how.jp], g => `I ${g.how.en} ${g.what.en}.`);
  shape('n1-tari-tomo', { what: [P('{勉強|べんきょう}を+{休|やす}んだ', 'skipping study'), P('{家族|かぞく}のことを+{忘|わす}れた', 'forgetting my family'), P('{練習|れんしゅう}を+しなかった', 'not practising')], unit: [P('{一日|いちにち}', 'for a single day'), P('{一度|いちど}', 'on a single occasion')] },
    g => [g.what.jp + 'ことは', g.unit.jp + 'たりとも', 'ありません'], g => `Not ${g.unit.en} have I been guilty of ${g.what.en}.`);
  shape('n1-o-oite', { skill: [P('この{仕事|しごと}ができる', 'do this job'), P('この{料理|りょうり}が{作|つく}れる', 'make this dish'), P('{日本語|にほんご}を{教|おし}えられる', 'teach Japanese')], who: WHO },
    g => [g.skill.jp + '{人|ひと}は、', g.who.jp + 'をおいて', 'ほかにいません'], g => `There is nobody but ${g.who.en} who can ${g.skill.en}.`);
  shape('n1-ni-iwasereba', { who: WHO, what: FOOD }, g => [g.who.jp + 'に{言|い}わせれば、', g.what.jp + 'が', '{一番|いちばん}おいしいです'], g => `If you ask ${g.who.en}, ${g.what.en} is the best thing there is.`);
  shape('n1-ni-kamakete', { busy: [P('{仕事|しごと}', 'work'), P('ゲーム', 'games'), P('{趣味|しゅみ}', 'my hobby')], left: [P('{掃除|そうじ}を+していません', 'haven’t done any cleaning'), P('{親|おや}に+{電話|でんわ}していません', 'haven’t phoned my parents'), P('{全然|ぜんぜん}+{運動|うんどう}していません', 'haven’t taken any exercise')] },
    g => [g.busy.jp + 'にかまけて、', g.left.jp], g => `Wrapped up in ${g.busy.en}, I ${g.left.en}.`);
  shape('n1-to-iedomo', { day: [P('{日曜日|にちようび}', 'on a Sunday'), P('お{正月|しょうがつ}', 'at New Year'), P('{大雨|おおあめ}の{日|ひ}', 'on a day of heavy rain')], did: [P('{働|はたら}きます', 'work'), P('{走|はし}ります', 'go running'), P('{早|はや}く+{起|お}きます', 'get up early')] },
    g => [g.day.jp + 'といえども、', g.did.jp], g => `Even ${g.day.en}, I ${g.did.en}.`);
  shape('n1-de-are-de-are-de-are', { both: [P('{雨|あめ}であれ+{雪|ゆき}であれ、', 'rain or snow'), P('{夏|なつ}であれ+{冬|ふゆ}であれ、', 'summer or winter'), P('{平日|へいじつ}であれ+{休日|きゅうじつ}であれ、', 'weekday or holiday')], did: [P('{毎朝|まいあさ}+{歩|ある}きます', 'walk every morning'), P('{店|みせ}を+{開|あ}けます', 'open the shop'), P('{六時|ろくじ}に+{起|お}きます', 'get up at six')] },
    g => [g.both.jp, g.did.jp], g => `Be it ${g.both.en}, I ${g.did.en}.`);
  shape('n1-ka-to-omoikiya', { guess: [P('{雨|あめ}が{降|ふ}る', 'it would rain', '{晴|は}れました'), P('{試合|しあい}に{負|ま}ける', 'we would lose', '{勝|か}ちました'), P('テストは{難|むずか}しい', 'the test would be hard', '{簡単|かんたん}でした'), P('{店|みせ}は{休|やす}み', 'the shop would be shut', '{開|あ}いていました')], lead: [P('', ''), P('てっきり', 'quite')] },
    g => {
      const after = { 'it would rain': '{晴|は}れました', 'we would lose': '{勝|か}ちました', 'the test would be hard': '{簡単|かんたん}でした', 'the shop would be shut': '{開|あ}いていました' }[g.guess.en];
      return [g.lead.jp || null, g.guess.jp + 'かと{思|おも}いきや、', after].filter(Boolean);
    }, g => {
      const after = { 'it would rain': 'it cleared up', 'we would lose': 'we won', 'the test would be hard': 'it was easy', 'the shop would be shut': 'it was open' }[g.guess.en];
      return `I ${g.lead.en ? 'was quite sure' : 'thought'} ${g.guess.en}, but ${after}.`;
    });
  shape('n1-nashi-ni-wa', { without: [P('{辞書|じしょ}', 'a dictionary', '{読|よ}めません'), P('めがね', 'glasses'), P('{先生|せんせい}の{助|たす}け', 'the teacher’s help')], what: [P('この{本|ほん}は', 'this book'), P('{新聞|しんぶん}は', 'the newspaper'), P('この{手紙|てがみ}は', 'this letter')] },
    g => [g.without.jp + 'なしには、', g.what.jp, '{読|よ}めません'], g => `Without ${g.without.en}, I can’t read ${g.what.en}.`);
  shape('n3-ba-hodo', { what: [P('{日本語|にほんご}は+{勉強|べんきょう}すれば+{勉強|べんきょう}する', 'study Japanese'), P('この{本|ほん}は+{読|よ}めば+{読|よ}む', 'read this book'), P('この{歌|うた}は+{聞|き}けば+{聞|き}く', 'listen to this song'), P('{料理|りょうり}は+{作|つく}れば+{作|つく}る', 'cook')], how: [P('{面白|おもしろ}くなります', 'more interesting it gets'), P('{好|す}きになります', 'more I come to like it')] },
    g => [g.what.jp + 'ほど', g.how.jp], g => `The more I ${g.what.en}, the ${g.how.en}.`);
  shape('n2-koto-wa-ga', { did: [P('この{本|ほん}は+{読|よ}むことは+{読|よ}みました', 'read this book'), P('{説明|せつめい}は+{聞|き}くことは+{聞|き}きました', 'hear the explanation'), P('{単語|たんご}は+{覚|おぼ}えることは+{覚|おぼ}えました', 'learn the words')], but: [P('よく+わかりませんでした', 'didn’t really understand'), P('もう+{忘|わす}れました', 'have already forgotten it all')] },
    g => [g.did.jp + 'が、', g.but.jp], g => `I did ${g.did.en}, yes, but I ${g.but.en}.`);
  shape('n2-mono-nara', { wish: [P('{日本|にほん}へ+{行|い}けるものなら、+{行|い}きたい', 'go to Japan'), P('ピアノが+ひけるものなら、+ひきたい', 'play the piano'), P('{昔|むかし}に+{戻|もど}れるものなら、+{戻|もど}りたい', 'go back to the old days'), P('{空|そら}が+{飛|と}べるものなら、+{飛|と}びたい', 'fly')], how: [P('です', 'love'), P('ものです', 'so love')] },
    g => [g.wish.jp + g.how.jp], g => `If only I could, I would ${g.how.en} to ${g.wish.en}.`);
  shape('n2-kara-miru-to-kara-mireba', { who: WHO, view: [P('{簡単|かんたん}な{仕事|しごと}です', 'an easy job'), P('{不思議|ふしぎ}な{話|はなし}です', 'a strange story'), P('{高|たか}い{買|か}い{物|もの}です', 'an expensive purchase')] },
    g => [g.who.jp + 'から{見|み}ると', g.view.jp], g => `As ${g.who.en} sees it, this is ${g.view.en}.`);
  shape('n2-to-ieba-to-iu-to', { word: [P('{夏|なつ}', 'summer', '{祭|まつ}り'), P('{冬|ふゆ}', 'winter'), P('{京都|きょうと}', 'Kyoto'), P('{日本|にほん}の{春|はる}', 'spring in Japan')] },
    g => {
      const thing = { summer: 'やはりお{祭|まつ}りです', winter: 'やはり{雪|ゆき}です', Kyoto: 'やはりお{寺|てら}です', 'spring in Japan': 'やはり{桜|さくら}です' }[g.word.en];
      return [g.word.jp + 'といえば、', thing];
    }, g => `Speaking of ${g.word.en}, it has to be ${{ summer: 'festivals', winter: 'snow', Kyoto: 'temples', 'spring in Japan': 'cherry blossom' }[g.word.en]}.`);
  shape('n4-o-ni-naru', { who: [P('{先生|せんせい}は', 'the teacher'), P('{社長|しゃちょう}は', 'the company president'), P('お{客様|きゃくさま}は', 'the customer')], did: [P('もうお{帰|かえ}り', 'already gone home'), P('こちらをお{使|つか}い', 'used this one'), P('{新聞|しんぶん}をお{読|よ}み', 'read the newspaper'), P('てがみをお{書|か}き', 'written a letter')] },
    g => [g.who.jp, g.did.jp + 'に', 'なりました'], g => `${g.who.en} has ${g.did.en}. (respectful)`);
  shape('n4-sonkeigo', { who: [P('{先生|せんせい}は', 'the teacher'), P('{社長|しゃちょう}は', 'the company president')], did: [P('いらっしゃいました', 'came'), P('そうおっしゃいました', 'said so'), P('{召|め}し{上|あ}がりました', 'ate'), P('ご{覧|らん}になりました', 'looked')] },
    g => [g.who.jp, g.did.jp], g => `${g.who.en} ${g.did.en}. (respectful)`);
  shape('n4-o-suru', {
    when: [P('あとで', 'later'), P('すぐ', 'right away'), P('{明日|あした}', 'tomorrow')],
    did: [P('お{待|ま}ちします', 'wait for you'), P('お{手伝|てつだ}いします', 'help you'), P('{荷物|にもつ}を+お{持|も}ちします', 'carry your bags'), P('お{送|おく}りします', 'send it to you')],
  }, g => [g.when.jp, g.did.jp], g => `I will ${g.did.en} ${g.when.en}. (humble)`);
  shape('n4-kenjougo', { to: [P('{先生|せんせい}に', 'the teacher'), P('{社長|しゃちょう}に', 'the company president'), P('お{客様|きゃくさま}に', 'the customer')], did: [P('お{目|め}にかかりました', 'met'), P('{申|もう}し{上|あ}げました', 'told it to'), P('うかがいました', 'called on')] },
    g => [g.to.jp, g.did.jp], g => `I ${g.did.en} ${g.to.en}. (humble)`);
  shape('n4-de-gozaimasu', { what: [P('こちらは{受付|うけつけ}', 'this is the reception desk'), P('お{手洗|てあら}いは{二階|にかい}', 'the toilets are on the first floor'), P('{次|つぎ}は{東京|とうきょう}', 'next is Tokyo'), P('{本日|ほんじつ}は{休|やす}み', 'today is the closing day')], lead: [P('', ''), P('はい、', 'certainly: ')] },
    g => [g.lead.jp || null, g.what.jp + 'で', 'ございます'].filter(Boolean), g => `${g.lead.en}${g.what.en}. (very polite)`);

  shape('n3-ni-kawatte', {
    absent: [P('{社長|しゃちょう}', 'the president'), P('{先生|せんせい}', 'the teacher'), P('{父|ちち}', 'my father'), P('{母|はは}', 'my mother')],
    does: [P('{私|わたし}が+{話|はな}します', 'I will speak'), P('{私|わたし}が+{行|い}きます', 'I will go'), P('{兄|あに}が+{出|で}ます', 'my brother will attend')],
  }, g => [g.absent.jp + 'に{代|か}わって、', g.does.jp], g => `${g.does.en} in place of ${g.absent.en}.`);

  // Wanting someone else to do something.
  shape('n4-te-hoshii', { who: WHO, deed: [P('{早|はや}く+{帰|かえ}って', 'come home early'), P('{手伝|てつだ}って', 'help me'), P('{一緒|いっしょ}に+{来|き}て', 'come with me'), P('{静|しず}かにして', 'be quiet')] },
    g => [g.who.jp + 'に', g.deed.jp + '+ほしいです'], g => `I want ${g.who.en} to ${g.deed.en}.`);
  shape('n3-you-ni-iu-you-ni-tanomu', { who: WHO, deed: [P('{早|はや}く+{帰|かえ}る', 'come home early'), P('{電話|でんわ}する', 'phone'), P('{窓|まど}を+{閉|し}める', 'shut the window'), P('{静|しず}かにする', 'be quiet')] },
    g => [g.who.jp + 'に', g.deed.jp + '+ように', '{頼|たの}みました'], g => `I asked ${g.who.en} to ${g.deed.en}.`);
  shape('n4-tagaru', { who: WHO, deed: [P('{帰|かえ}り', 'go home'), P('{外|そと}で{遊|あそ}び', 'play outside'), P('{新|あたら}しい{靴|くつ}を{買|か}い', 'buy new shoes'), P('{旅行|りょこう}に{行|い}き', 'go on a trip')] },
    g => [g.who.jp + 'は', g.deed.jp + 'たがって+います'], g => `${g.who.en} is eager to ${g.deed.en}.`);
  shape('n3-te-tamaranai', { feel: [P('うれしくて', 'happy'), P('{眠|ねむ}くて', 'sleepy'), P('{暑|あつ}くて', 'hot'), P('{寂|さび}しくて', 'lonely')], when: [P('{今日|きょう}は', 'today'), P('{朝|あさ}から', 'since this morning')] },
    g => [g.when.jp, g.feel.jp, 'たまりません'], g => `I have been unbearably ${g.feel.en} ${g.when.en}.`);
  shape('n3-te-shou-ga-nai-te-shikata-ga-nai', { want: [P('{家族|かぞく}に{会|あ}いたくて', 'to see my family'), P('すしが{食|た}べたくて', 'for some sushi'), P('{海|うみ}へ{行|い}きたくて', 'to go to the sea'), P('{結果|けっか}が{気|き}になって', 'to know the result')], when: [P('', ''), P('{最近|さいきん}', ' lately')] },
    g => [g.when.jp || null, g.want.jp, 'しかたが+ありません'].filter(Boolean), g => `I have been dying ${g.want.en}${g.when.en}.`);
  shape('n2-te-naranai', { feel: [P('{心配|しんぱい}で', 'worried'), P('{残念|ざんねん}で', 'disappointed'), P('{不思議|ふしぎ}で', 'puzzled')], about: [P('{試験|しけん}の{結果|けっか}が', 'the exam result'), P('{弟|おとうと}のことが', 'my brother'), P('あの{話|はなし}が', 'that story')] },
    g => [g.about.jp, g.feel.jp, 'なりません'], g => `I can’t help being ${g.feel.en} about ${g.about.en}.`);
  shape('n1-te-yamanai', { who: WHO, what: [P('{幸|しあわ}せを', 'happiness'), P('{成功|せいこう}を', 'success'), P('{健康|けんこう}を', 'good health')] },
    g => [g.who.jp + 'の', g.what.jp, '{願|ねが}って+やみません'], g => `I sincerely wish ${g.who.en} ${g.what.en}.`);
  shape('n1-nari', { did: [P('うちに{帰|かえ}る', 'got home'), P('ソファに{座|すわ}る', 'sat down on the sofa'), P('{本|ほん}を{開|ひら}く', 'opened the book')], who: [P('{父|ちち}は', 'my father'), P('{弟|おとうと}は', 'my younger brother'), P('{妹|いもうと}は', 'my younger sister')] },
    g => [g.who.jp, g.did.jp + 'なり、', '{寝|ね}てしまいました'], g => `The moment ${g.who.en} ${g.did.en}, sleep took over.`);
  shape('n1-nari-ni-nari-no', { who: [Q('{私|わたし}', 'I', 'my'), Q('{弟|おとうと}', 'my brother', 'his'), Q('{子供|こども}', 'the child', 'their')], did: [P('{考|かんが}えました', 'thought it over'), P('がんばりました', 'made an effort'), P('{準備|じゅんび}しました', 'got ready')] },
    g => [g.who.jp + 'は', g.who.jp + 'なりに', g.did.jp], g => `${g.who.en} ${g.did.en}, in ${g.who.other} own way.`);
  shape('n1-n-bakari', { like: [P('{泣|な}き{出|だ}さんばかりの', 'about to burst into tears'), P('{飛|と}び{上|あ}がらんばかりの', 'ready to jump for joy'), P('{倒|たお}れんばかりの', 'about to collapse')], who: WHO },
    g => [g.who.jp + 'は', g.like.jp, '{顔|かお}でした'], g => `${g.who.en} looked ${g.like.en}.`);

  return frames;
}
