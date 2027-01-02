// Later grammar, composed: endings, joinings and set shapes applied to everyday clauses, so each
// point can be practised in sentences that were never written down. maker.js supplies the words.
//
// In Japanese text, + separates the tiles of an ending. In English templates {S} is the subject,
// {V} {Vs} {Ved} {Ving} {Vpp} the verb with its object in each form, {T} the time.
//
// A pattern that fills in words at random is only as good as its limits: which verbs it takes,
// which things, and who may say it. Where a point only sounds right with particular words, it is
// a set shape with its sentences paired by hand. Read what is composed after changing either.

// ---------- one clause with an ending ----------
// Verbs that suit a pattern, by their key in the lexicon or by "@tag".
const ACT = ['@act'];
const DUTY = ['@duty'];
const OFFER = ['@offer'];
const HABIT = ['eat', 'drink', 'read', 'write', 'watch', 'listen', 'speak', 'study', 'teach', 'sing', 'photo', 'instrument', 'sport', 'buy', 'make', 'bake', 'wash', 'fix', 'collect', 'borrow', 'lend', 'send', 'grow'];
// Things one can be said to do day after day; nobody buys or lends something every morning.
const ROUTINE = HABIT.filter(v => !['buy', 'lend', 'borrow', 'send', 'grow'].includes(v));
const TALK = ['read', 'write', 'speak', 'study', 'memorise', 'sing', 'instrument', 'eat', 'drink', 'make', 'fix'];
const LEARN = ['study', 'read', 'memorise', 'speak', 'learn', 'studydeep'];
const TREAT = ['eat', 'drink', 'watch'];

// Which things a pattern may be about.
const sober = o => !o.adult;
const treats = ['チョコレート', 'ケーキ', 'お菓子', 'アイスクリーム', 'ビール', 'ワイン', 'ウイスキー', 'コーヒー', 'ジュース', 'テレビ'];
const treat = o => treats.includes(o.key);
const countless = o => !!o.mass;
// What a child is told to study, and what a notice at school asks for.
const SCHOOLWORK = ['漢字', '数学', '英語', '日本語', '歴史', '科学'];
const schoolwork = (o, v) => v.obj !== 'study' || SCHOOLWORK.includes(o.key);
const RULES = { words: ['言葉', '漢字'], writing: ['レポート', '作文'], washable: ['お皿'] };
const rule = (o, v) => !RULES[v.obj] || RULES[v.obj].includes(o.key);
const SIGNS = { openable: ['ドア', '門'], trash: ['ごみ'] };
const sign = (o, v) => !SIGNS[v.obj] || SIGNS[v.obj].includes(o.key);
const toRead = o => ['ほん', '小説', '物語', '教科書', '歌|うた'].includes(o.key);

// [grammar, when, form, ending, English, options]
const SIMPLE = [
  ['n5-deshou', 'future', 'dict', 'でしょう', '{S} will probably {V}{T}.', { who: 'other', g: 'may' }],
  ['n5-nai', 'none', 'nai', '', '{S} {do} {V}. (plain)', { g: 'neg', gen: true }],
  ['n5-ta', 'past', 'ta', '', '{S} {Ved}{T}. (plain)'],
  ['n5-mashou-ka', 'none', 'stem', 'ましょうか', 'Shall I {toYou}?', { who: 'me', g: 'offer', v: OFFER, noOwn: true }],
  ['n5-te-wa-ikenai', 'none', 'te', 'は+いけません', 'You must not {V}.', { you: true, g: 'neg', gen: true, v: ['eat', 'drink', 'photo', 'sing', 'sport', 'use', 'open', 'throwaway', 'watch'] }],
  ['n5-mada-te-inai', 'none', 'te', 'いません', '{S} {have}n’t {Vpp} yet.', { pre: 'まだ', g: 'neg' }],
  ['n5-mou-ta', 'none', 'mashita', '', '{S} {have} already {Vpp}.', { pre: 'もう', g: 'done' }],
  ['n5-amari-nai', 'none', 'masen', '', '{S} {do} {V} much.', { pre: 'あまり', g: 'neg', gen: true, v: HABIT, noOwn: true }],
  ['n5-zenzen-nai', 'none', 'masen', '', '{S} {do} {V} at all.', { pre: '{全然|ぜんぜん}', g: 'neg', gen: true, v: HABIT, noOwn: true }],
  ['n5-dake', 'none', 'masu', '', '{S} only {Vs}{T}.', { ob: 'だけ', gen: true, v: ROUTINE, noOwn: true }],
  ['n4-te-shimau-chau', 'past', 'te', 'しまいました', '{S} ended up {Ving}{T}.', { g: 'done', v: ['eat', 'drink', 'buy', 'lend', 'throwaway', 'sell', 'watch'] }],
  ['n4-te-oku', 'future', 'te', 'おきます', '{S} will {V}{T}, ready for later.', { v: ['read', 'write', 'study', 'memorise', 'buy', 'make', 'wash', 'lookup', 'tidy', 'arrange', 'wrap', 'choose'] }],
  ['n4-te-miru', 'future', 'te', 'みます', '{S} will try {Ving}{T}.', { g: 'try', v: ['eat', 'drink', 'read', 'write', 'watch', 'listen', 'speak', 'study', 'sing', 'instrument', 'sport', 'make', 'bake', 'fix', 'learn', 'use'] }],
  ['n4-sugiru', 'past', 'stem', 'すぎました', '{S} {ved} too {m} {go}{T}.', { v: ['eat', 'drink', 'watch', 'listen', 'study', 'buy'], only: countless }],
  ['n4-tsumori', 'future', 'dict', 'つもり+です', '{S} {intend} to {V}{T}.', { g: 'want' }],
  ['n4-yotei', 'future', 'dict', '{予定|よてい}+です', '{S} {be} due to {V}{T}.', { v: ['study', 'teach', 'speak', 'sing', 'instrument', 'sport', 'giveback', 'deliver', 'hand', 'visit', 'welcome', 'learn', 'photo', 'send', 'post'] }],
  ['n4-koto-ni-suru', 'past', 'dict', 'ことに+しました', '{S} decided{T} to {V}.'],
  ['n4-koto-ni-naru', 'none', 'dict', 'ことに+なりました', 'It has been decided that {s} will {V}.', { g: 'must', v: ['teach', 'study', 'sing', 'instrument', 'sport', 'speak', 'deliver', 'welcome', 'learn', 'studydeep'] }],
  ['n4-nasai', 'none', 'stem', 'なさい', '{V}, now. (to a child)', { you: true, bare: true, v: ['eat', 'study', 'wash', 'tidy', 'giveback'], only: schoolwork }],
  ['n4-na-prohibition', 'none', 'dict', 'な', 'Don’t {V}! (blunt)', { you: true, g: 'neg', v: ['eat', 'drink', 'watch', 'photo', 'sing', 'sport', 'open', 'close', 'throwaway', 'use'] }],
  ['n3-koto-instruction', 'none', 'dict', 'こと', '{V}. (a written rule)', { you: true, bare: true, v: ['memorise', 'write', 'wash', 'giveback', 'tidy'], only: rule }],
  ['n1-bekarazu-bekarazaru', 'none', 'dict', 'べからず', 'Do not {V}. (old style sign)', { you: true, bare: true, g: 'neg', v: ['photo', 'open', 'throwaway'], only: sign, gen: true }],
  ['n4-tara-dou', 'none', 'tara', 'どうですか', 'Why don’t you {V}?', { you: true, v: [...DUTY, 'eat', 'drink', 'listen', 'plant'] }],
  ['n4-hou-ga-ii', 'none', 'ta', 'ほうが+いいです', 'You had better {V}.', { you: true, g: 'must', v: [...DUTY, 'eat', 'drink'], only: sober }],
  ['n4-te-kuremasen-ka-te-itadakemasen-ka', 'none', 'te', 'いただけませんか', 'Could you possibly {forMe}?', { you: true, v: ['read', 'write', 'sing', 'teach', 'carry', 'wash', 'fix', 'lookup', 'lend', 'deliver', 'send', 'wrap', 'bake', 'make', 'photo'] }],
  ['n4-sasete-kudasai', 'none', 'causTe', 'ください', 'Please let me {V}.', { who: 'me', v: OFFER }],
  ['n4-rashii', 'future', 'dict', 'らしいです', 'Apparently {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-sou-da-hearsay', 'past', 'ta', 'そうです', 'I hear that {s} {Ved}{T}.', { who: 'other', g: 'may' }],
  ['n4-you-da', 'future', 'dict', 'ようです', 'It seems {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-mitai', 'past', 'ta', 'みたいです', 'It looks as if {s} {Ved}{T}.', { who: 'other', g: 'may' }],
  ['n3-to-iu-koto-da', 'future', 'dict', 'ということです', 'I’m told that {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n3-toka-hearsay', 'past', 'ta', 'とか', 'Someone said {s} {Ved}{T}, or something.', { who: 'other', g: 'may' }],
  ['n3-tte', 'past', 'ta', 'って', 'They say {s} {Ved}{T}. (casual)', { who: 'other', g: 'may' }],
  ['n4-kamo-shirenai', 'future', 'dict', 'かもしれません', '{S} might {V}{T}.', { g: 'may' }],
  ['n4-darou', 'future', 'dict', 'だろう', '{S} will probably {V}{T}. (plain)', { who: 'other', g: 'may' }],
  ['n4-kana-kashira', 'future', 'dict', 'かな', 'I wonder if {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-hazu-da', 'future', 'dict', 'はず+です', 'I expect {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-hazu-ga-nai', 'none', 'dict', 'はずが+ありません', 'There is no way {s} {Vs}.', { who: 'other', g: 'neg', gen: true, v: HABIT }],
  ['n3-wake-ga-nai', 'none', 'dict', 'わけが+ありません', 'It is impossible that {s} {Vs}.', { who: 'other', g: 'neg', gen: true, v: HABIT }],
  ['n3-wake-de-wa-nai', 'none', 'dict', 'わけでは+ありません', 'It’s not as if {s} {Vs}.', { g: 'neg', gen: true, v: HABIT }],
  ['n3-wake-da', 'none', 'dict', 'わけです', 'So that is why {s} {Vs}.', { gen: true, v: ROUTINE }],
  ['n3-ni-chigai-nai', 'past', 'ta', 'に+{違|ちが}いありません', '{S} must have {Vpp}{T}.', { who: 'other', g: 'may' }],
  ['n2-ni-soui-nai', 'future', 'dict', 'に+{相違|そうい}ありません', 'There is no doubt {s} will {V}{T}.', { who: 'other' }],
  ['n3-ni-kimatte-iru', 'future', 'dict', 'に+{決|き}まっています', 'Of course {s} will {V}{T}.', { who: 'other' }],
  ['n3-ki-ga-suru', 'future', 'dict', '{気|き}が+します', 'I have a feeling {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-ka-dou-ka', 'future', 'dict', 'かどうか+わかりません', 'I don’t know whether {s} will {V}{T}.', { who: 'other', g: 'may', ga: true }],
  ['n4-to-omou', 'future', 'dict', 'と+{思|おも}います', 'I think {s} will {V}{T}.', { who: 'other', g: 'may' }],
  ['n4-to-iu-say', 'future', 'dict', 'と+{言|い}っていました', '{S} said {r} would {V}{T}.', { who: 'other' }],
  ['n4-shika-nai', 'none', 'masen', '', '{S} only ever {Vs}{T}.', { ob: 'しか', gen: true, v: ROUTINE, noOwn: true }],
  ['n3-shika-nai-no-choice', 'future', 'dict', 'しかない', 'There is nothing for it: {s} will have to {V}{T}.', { g: 'must', v: DUTY }],
  ['n2-hoka-nai', 'none', 'dict', 'ほか+ありません', '{S} {have} no other option than to {V}.', { g: 'must', v: DUTY }],
  ['n2-zaru-o-enai', 'none', 'zstem', 'ざるを+{得|え}ません', '{S} {have} no choice but to {V}.', { g: 'must', v: DUTY }],
  ['n4-nai-to-ikenai-nakucha', 'future', 'nstem', 'なくちゃ', '{S} {have} to {V}{T}. (casual)', { g: 'must', v: DUTY }],
  ['n4-ta-bakari', 'none', 'ta', 'ばかり+です', '{S} {have} only just {Vpp}.', { g: 'done' }],
  ['n4-tokoro-da', 'none', 'dict', 'ところ+です', '{S} {be} just about to {V}.'],
  ['n4-n-desu-no-desu', 'past', 'ta', 'んです', 'The thing is, {s} {Ved}{T}.'],
  ['n4-te-mo-kamawanai', 'none', 'te', 'も+{構|かま}いません', 'It is fine if you {V}.', { you: true, v: ['eat', 'drink', 'photo', 'use', 'read', 'open', 'close', 'borrow', 'sing', 'watch'] }],
  ['n1-te-mo-sashitsukae-nai', 'none', 'te', 'も+さしつかえありません', 'It is perfectly acceptable for you to {V}.', { you: true, v: ['eat', 'drink', 'photo', 'use', 'read', 'open', 'close', 'borrow', 'sing', 'watch'] }],
  ['n4-bakari', 'habit', 'masu', '', '{S} {Vs}{T}, and nothing else.', { ob: 'ばかり', gen: true, v: ROUTINE, noOwn: true }],
  ['n3-te-bakari-iru', 'none', 'te', 'ばかり+います', '{S} {be} always {Ving} and doing nothing else.', { v: ['eat', 'drink', 'read', 'watch', 'listen', 'sport', 'instrument', 'sing', 'buy', 'collect'], gen: true, noOwn: true }],
  ['n4-hajimeru-owaru-tsuzukeru', 'past', 'stem', '{始|はじ}めました', '{S} started {Ving}{T}.', { v: ['read', 'write', 'study', 'sing', 'instrument', 'sport', 'speak', 'watch', 'listen', 'collect', 'grow', 'learn', 'make'] }],
  ['n4-dasu', 'none', 'stem', 'だしました', '{S} suddenly started {Ving}.', { past: true, bare: true, v: ['eat', 'drink', 'sing', 'read', 'study', 'tidy', 'wash', 'instrument'] }],
  ['n3-kakeru', 'none', 'stem', 'かけました', '{S} began to {V} but didn’t finish.', { past: true, bare: true, v: ['eat', 'drink', 'read', 'write'] }],
  ['n3-naosu', 'future', 'stem', '{直|なお}します', '{S} will {V} again{T}, from the start.', { v: ['read', 'write', 'study', 'sing', 'make'] }],
  ['n3-kiru-kirenai', 'past', 'stem', 'きりました', '{S} {ved} {o} right to the end{T}.', { v: ['read'], only: toRead, bare: true }],
  ['n2-nuku', 'past', 'stem', 'ぬきました', '{S} managed to {V} right to the end{T}.', { v: ['read', 'sing'], only: toRead }],
  ['n3-gachi', 'none', 'stem', 'がち+です', '{S} {tend} to {v} {go} more than {r} should.', { v: TREAT, only: treat, gen: true }],
  ['n1-kirai-ga-aru', 'none', 'stem', 'すぎる+きらいが+あります', '{S} {have} a bad habit of {ving} too {m} {go}.', { who: 'other', v: TREAT, only: treat, gen: true }],
  ['n2-kanenai', 'none', 'stem', 'すぎ+かねません', '{S} could well {v} too {m} {go}, which would be a worry.', { who: 'other', g: 'may', v: TREAT, only: treat, gen: true }],
  ['n2-you-ga-nai', 'none', 'stem', 'ようが+ありません', 'There is simply no way for {them} to {V}.', { g: 'neg', v: ['read', 'write', 'study', 'speak', 'memorise', 'teach', 'fix', 'lookup', 'wash', 'send', 'deliver'] }],
  ['n2-kko-nai', 'none', 'pot', 'っこ+ありません', '{S} can’t possibly {V}. (casual)', { ob: 'が', g: 'neg', v: ['read', 'write', 'memorise', 'speak', 'sing', 'instrument', 'fix', 'make'] }],
  ['n2-zu-ni-wa-irarenai', 'none', 'zstem', 'ずには+いられません', '{S} can’t help {Ving}.', { who: 'me', bare: true, v: ['eat', 'drink', 'sing', 'watch', 'listen', 'read', 'buy'], gen: true }],
  ['n2-te-wa-irarenai', 'none', 'te', 'は+いられません', '{S} can’t afford to keep {Ving}.', { who: 'me', bare: true, g: 'neg', v: ['watch', 'sport', 'listen', 'read', 'sing'], gen: true }],
  ['n2-zu-ni-sumu-naide-sumu', 'none', 'zstem', 'ずに+{済|す}みました', '{S} got away without {Ving}.', { g: 'neg', past: true, v: DUTY }],
  ['n1-zu-ni-wa-sumanai-nai-de-wa-sumanai', 'none', 'zstem', 'ずには+{済|す}みません', '{S} can’t get out of {Ving}.', { g: 'must', v: DUTY }],
  ['n1-zu-jimai', 'none', 'zstem', 'ずじまい+でした', '{S} never did get round to {Ving}.', { g: 'neg', past: true }],
  ['n2-mai', 'none', 'dict', 'まい', 'I will never {V} again.', { who: 'me', pre: 'もう{二度|にど}と', g: 'neg', v: ['drink', 'lend'], only: (o, v) => o.adult || v.obj === 'borrowable', noOwn: true, bare: true }],
  ['n2-you-de-wa-nai-ka', 'none', 'vol', 'では+ありませんか', 'Come, let us {V}!', { who: 'me', v: ['eat', 'drink', 'sing', 'study', 'sport', 'watch'], noOwn: true }],
  ['n2-mono-ka', 'none', 'dict', 'ものか', 'As if I would ever {V}!', { who: 'me', g: 'neg', v: ['eat', 'drink', 'read', 'watch', 'listen', 'sing', 'buy', 'lend', 'instrument'], noOwn: true }],
  ['n2-ni-koshita-koto-wa-nai', 'none', 'dict', 'に+{越|こ}したことはありません', 'It is best to {V}, if you can.', { you: true, bare: true, v: ['study', 'tidy', 'memorise'], gen: true }],
  ['n3-mono-da', 'past', 'ta', 'ものです', '{S} often used to {V} back then.', { still: true, pre: 'よく', v: ROUTINE, gen: true, noOwn: true, bare: true }],
  ['n3-mono-mon', 'none', 'dict', 'んだもん', 'Because {s} {Vs}, that’s why. (casual)', { lead: 'だって', v: ROUTINE, gen: true }],
  ['n3-koto-da', 'none', 'dict', 'ことです', 'My advice is to {V}.', { you: true, bare: true, v: DUTY, only: sober }],
  ['n3-koto-wa-nai', 'none', 'dict', 'ことは+ありません', 'There is no need for you to {V}.', { you: true, g: 'neg', v: DUTY }],
  ['n1-made-mo-nai', 'none', 'dict', 'までも+ありません', 'There is not even any need to {V}.', { you: true, bare: true, g: 'neg', v: DUTY }],
  ['n3-beki-da-beki-de-wa-nai', 'none', 'dict', 'べき+です', '{S} ought to {V}.', { g: 'must', v: DUTY, only: sober }],
  ['n3-ba-ii', 'none', 'ba', 'いいです', 'All you have to do is {V}.', { you: true, bare: true, v: [...DUTY, 'eat', 'drink'], only: sober }],
  ['n3-koto-ni-shite-iru', 'habit', 'dict', 'ことに+しています', '{S} {make} it a rule to {V}{T}.', { v: ROUTINE, gen: true, noOwn: true }],
  ['n4-you-ni-suru', 'habit', 'dict', 'ように+しています', '{S} {make} a point of {Ving}{T}.', { g: 'try', v: ROUTINE, gen: true, noOwn: true }],
  ['n3-koto-ni-natte-iru', 'none', 'dict', 'ことに+なっています', 'The arrangement is that {s} {Vs}.', { g: 'must', v: ['teach', 'study', 'sing', 'instrument', 'speak', 'learn', 'welcome', 'deliver', 'giveback'] }],
  ['n4-koto-ga-aru', 'none', 'dict', 'ことが+あります', '{S} sometimes {Vs}.', { pre: 'ときどき', v: ROUTINE, gen: true, noOwn: true }],
  ['n4-you-ni-naru', 'none', 'potd', 'ように+なりました', '{S} can {V} now.', { v: ['speak', 'read', 'write', 'instrument', 'sing', 'fix', 'make', 'bake'], g: 'can', small: true, gen: true, noOwn: true, bare: true }],
  ['n3-sae', 'none', 'pot', 'ません', '{S} can’t even {V}.', { ob: 'さえ', v: TALK, g: 'neg', small: true, only: sober }],
  ['n1-sura', 'none', 'pot', 'ませんでした', '{S} couldn’t so much as {V}.', { ob: 'すら', v: TALK, g: 'neg', small: true, only: sober }],
  ['n3-nanka-nante', 'none', 'masen', '', '{S} {do} {V}. Nothing of that sort! (dismissive)', { ob: 'なんて', g: 'neg', v: HABIT, gen: true, noOwn: true }],
  ['n3-sou-ni-nai-sou-mo-nai', 'none', 'pot', 'そうに+ありません', 'It doesn’t look as if {s} will be able to {V}.', { g: 'neg', v: TALK }],
  ['n3-masu-you-ni', 'none', 'pot', 'ますように', 'May {s} be able to {V}!', { who: 'me', bare: true, g: 'want', v: ['speak', 'read', 'write', 'instrument', 'sing', 'make', 'fix'] }],
  ['n2-sei-ka', 'none', 'pot', 'ません', 'Perhaps because of tiredness, {s} can’t {V}.', { lead: '{疲|つか}れたせいか', g: 'neg', bare: true, v: TALK }],
  ['n3-you-to-suru', 'past', 'vol', 'と+しました', '{S} tried to {V}{T}.', { g: 'try' }],
  ['n3-furi-o-suru', 'past', 'ta', 'ふりを+しました', '{S} pretended to have {Vpp}{T}.'],
  ['n4-ba-yokatta', 'none', 'ba', 'よかったです', '{S} wish {s} had {Vpp}.', { who: 'me', g: 'want', v: [...LEARN, 'buy', 'lookup', 'giveback', 'photo', 'visit', 'write'] }],
  ['n1-mono-o', 'none', 'ba', 'よかったものを', 'If only {s} had {Vpp}! What a pity.', { who: 'other', v: [...LEARN, 'buy', 'lookup', 'giveback', 'photo', 'visit', 'write'] }],
  ['n3-kke', 'past', 'ta', 'っけ', 'Did {s} {V}{T}? I forget.', { who: 'other' }],
  ['n3-koso', 'none', 'masu', '', 'This year, for certain, {s} will {V}.', { who: 'me', bare: true, lead: '{今年|ことし}こそ', v: [...LEARN, 'instrument', 'write', 'sport', 'grow'], noOwn: true }],
  ['n1-o-ki-ni', 'none', 'vol', 'と+{思|おも}います', 'Taking this chance, {s} {be} going to {V}.', { who: 'me', lead: 'これを{機|き}に', v: ['study', 'instrument', 'sport', 'read', 'learn', 'grow', 'collect'], noOwn: true }],
  ['n1-o-kagiri-ni', 'none', 'dict', 'のを+やめます', 'As of today, {s} {be} giving up {Ving}.', { who: 'me', bare: true, lead: '{今日|きょう}を{限|かぎ}りに', v: TREAT, only: treat, gen: true }],
  ['n1-made-da-made-no-koto-da', 'none', 'dict', 'までです', 'If that fails, {s} will simply {V}.', { who: 'me', lead: 'だめなら', v: ['study', 'read', 'memorise', 'write', 'sing', 'fix', 'lookup'] }],
  ['n2-kara-ni-wa', 'none', 'dict', 'からには+がんばります', 'Since {s} {be} going to {V}, {s} will give it everything.', { who: 'me', v: ['study', 'sing', 'instrument', 'sport', 'teach', 'memorise', 'learn', 'studydeep'] }],
  ['n2-ijou-wa', 'none', 'dict', 'と+{言|い}った+{以上|いじょう}、+やります', 'Having said {s} would {V}, {s} will go through with it.', { who: 'me', v: DUTY, noOwn: true }],
  ['n1-tada-nomi', 'none', 'dict', 'のみです', 'All that remains is to {V}.', { who: 'me', pre: 'ただ', v: ['study', 'memorise', 'sing', 'instrument', 'read', 'studydeep', 'learn'] }],
  ['n1-shimatsu-da', 'none', 'dict', 'しまつ+です', '{S} even ended up {Ving}, to everyone’s dismay.', { who: 'other', v: ['drink', 'sing'], only: o => o.adult || o.key === '歌|うた' }],
  ['n1-nai-mono-de-mo-nai', 'none', 'nai', 'ものでも+ありません', '{S} wouldn’t altogether refuse to {V}.'],
  ['n1-nai-to-mo-kagiranai', 'none', 'nai', 'とも+{限|かぎ}りません', 'You never know, {s} might not {V}.', { who: 'other', g: 'neg' }],
  ['n2-to-wa-kagiranai', 'none', 'dict', 'とは+{限|かぎ}りません', '{S} {do} necessarily {V}.', { who: 'other', g: 'neg', v: HABIT, gen: true }],
  ['n3-nai-koto-wa-nai', 'none', 'pot', 'ないことは+ありません', 'It’s not that {s} can’t {V}.', { g: 'can', v: TALK }],
  ['n1-te-shikaru-beki-da', 'none', 'te', 'しかるべき+です', 'It is only right that {s} should {V}.', { who: 'other', g: 'must', v: ['giveback'] }],
];

// ---------- two actions by the same person ----------
// [grammar, form of the first, joining, English, options]  A is the first action, B the second.
// a and b are the verbs that make sense in each place.
const OCCUPIED = ['listen', 'watch']; // what can go on while something else is done
// One can eat or drink in front of the television, but hardly study, nor read with the news on.
const WITH_MUSIC = ['音楽', 'クラシック', '歌|うた'];
const AROUND = [...WITH_MUSIC, 'ニュース', 'テレビ', '映画', 'ドラマ', '番組', '試合', 'ビデオ'];
const HANDS = ['food', 'drink', 'washable', 'tidyable', 'dish'];
const meanwhile = (a, b) => AROUND.includes(a.obj.key) && !b.obj.adult
  && (WITH_MUSIC.includes(a.obj.key) || (a.verb.obj === 'watching' ? ['food', 'drink'] : HANDS).includes(b.verb.obj));
const alongside = (a, b) => !b.obj.adult && (b.verb.obj !== 'sound' || WITH_MUSIC.includes(b.obj.key));
const LINKS = [
  ['n5-nagara', 'stem', 'ながら', '{S} {Bs} while {Ag}.', { a: OCCUPIED, b: ['eat', 'drink', 'read', 'write', 'study', 'wash', 'tidy', 'make'], fit: meanwhile }],
  ['n2-tsutsu-tsutsu-mo', 'stem', 'つつ', '{S} {Bs} while {Ag}. (formal)', { a: OCCUPIED, b: ['eat', 'drink', 'read', 'write', 'study', 'wash', 'tidy', 'make'], fit: meanwhile }],
  ['n5-ato-de', 'ta', '{後|あと}で', 'After {Ag}, {s} {Bs}.', { a: ['eat', 'read', 'write', 'study', 'sport', 'wash', 'tidy', 'make'], b: ['drink', 'watch', 'listen', 'instrument', 'read', 'study'] }],
  ['n5-tari-tari-suru', 'ta', 'り', '{S} {As}, {Bs}, and that sort of thing.', { a: ACT, b: ACT, bForm: 'ta', tail: 'り+します' }],
  ['n4-toki', 'dict', 'とき', 'When {s} {As}, {s} {Bs}.', { a: ['eat', 'read', 'study', 'write', 'make', 'wash', 'tidy'], b: ['listen', 'drink'], fit: alongside }],
  ['n4-aida-aida-ni', 'te', 'いる+{間|あいだ}に', 'While {s} {be} {Ag}, {s} {Bs}.', { a: OCCUPIED, b: ['eat', 'drink', 'read', 'write', 'study'], fit: meanwhile }],
  ['n3-tabi-ni', 'dict', 'たびに', 'Every time {s} {As}, {s} {Bs}.', { a: ['read', 'study', 'write', 'make', 'wash', 'tidy'], b: ['drink', 'listen'], fit: alongside }],
  ['n3-kawari-ni', 'dict', '{代|か}わりに', 'Instead of {Ag}, {s} {Bs}.', { a: ['watch', 'listen', 'sport', 'instrument'], b: ['read', 'study', 'write', 'sport', 'instrument', 'tidy', 'wash'] }],
];

// ---------- a circumstance, then what is done about it ----------
// a and s are "it is so now" before a noun and at the end of a clause; d and da are "whenever or
// if it is so"; p past, t joining, vol volitional.
const weather = (key, sky, C, Cd, Cp) => ({
  key, mood: 'bad', a: sky + '+{降|ふ}っている', s: sky + '+{降|ふ}っている', d: sky + '+{降|ふ}る', da: sky + '+{降|ふ}る',
  p: sky + '+{降|ふ}った', t: sky + '+{降|ふ}って', vol: sky + '+{降|ふ}ろう', C, Cd, Cp,
});
const plainly = (key, mood, a, s, p, t, C, Cd, Cp, da = a) => ({ key, mood, a, s, d: s, da, p, t, C, Cd, Cp });
const CIRCUMSTANCES = [
  weather('rain', '{雨|あめ}が', 'it’s raining', 'it rains', 'it rained'),
  weather('snow', '{雪|ゆき}が', 'it’s snowing', 'it snows', 'it snowed'),
  plainly('cold', 'bad', '{寒|さむ}い', '{寒|さむ}い', '{寒|さむ}かった', '{寒|さむ}くて', 'it’s cold', 'it’s cold', 'it was cold'),
  plainly('hot', 'hot', '{暑|あつ}い', '{暑|あつ}い', '{暑|あつ}かった', '{暑|あつ}くて', 'it’s hot', 'it’s hot', 'it was hot'),
  plainly('busy', 'busy', '{忙|いそが}しい', '{忙|いそが}しい', '{忙|いそが}しかった', '{忙|いそが}しくて', 'I’m busy', 'I’m busy', 'I was busy'),
  plainly('free', 'good', '{暇|ひま}な', '{暇|ひま}だ', '{暇|ひま}だった', '{暇|ひま}で', 'I’m free', 'I’m free', 'I was free'),
  plainly('fine', 'good', '{天気|てんき}が+いい', '{天気|てんき}が+いい', '{天気|てんき}が+よかった', '{天気|てんき}が+よくて', 'the weather is nice', 'the weather is nice', 'the weather was nice'),
  plainly('dayoff', 'good', '{休|やす}みな', '{休|やす}みだ', '{休|やす}みだった', '{休|やす}みで', 'it’s my day off', 'it’s my day off', 'it was my day off', '{休|やす}みの'),
];

// What can be said to follow from a circumstance depends on how the two are joined, so each
// joining names what goes with each kind of circumstance.
const OUTDOORS = { verbs: ['sport', 'photo'], places: ['park', 'sea', 'cafe'] };
const INDOORS = { verbs: ['read', 'watch', 'listen', 'study'], places: ['home', 'room'] };
const LEISURE = { verbs: ['watch', 'listen', 'read', 'instrument', 'sport'], places: ['home', 'room'] };
const WORK = { verbs: ['study', 'read', 'write'], places: ['home', 'library', 'school', 'cafe'] };
const by = moods => c => moods[c.mood];
const BECAUSE = by({ bad: INDOORS, hot: INDOORS, good: OUTDOORS });
const DESPITE = by({ bad: OUTDOORS, hot: OUTDOORS, busy: LEISURE, good: WORK });
// Studying although one is free is no contradiction; studying on a day off is.
const ALTHOUGH = c => (c.key === 'free' ? null : DESPITE(c));
const REGARDLESS = by({ bad: OUTDOORS, hot: OUTDOORS, busy: WORK });
const PRECISELY = by({ bad: INDOORS, busy: WORK, good: OUTDOORS });
const WHILE = c => (c.mood !== 'good' ? null : c.key === 'fine' ? OUTDOORS : WORK);
const THANKS = by({ good: OUTDOORS });

// [grammar, which shape, joining, English, what follows, options]
const CIRCS = [
  ['n4-node', 'a', 'ので', 'Since {C}, {s} will {Bb}.', BECAUSE],
  ['n4-noni-although', 'a', 'のに', 'Even though {C}, {s} will {Bb}!', ALTHOUGH],
  ['n4-te-mo-de-mo', 't', 'も', 'Even if {Cd}, {s} will {Bb}.', REGARDLESS],
  ['n4-kedo-keredomo', 's', 'けど', '{C}, but {s} will {Bb}.', ALTHOUGH],
  ['n4-shi', 's', 'し', '{C}, for one thing, so {s} will {Bb}.', BECAUSE],
  ['n4-to', 'd', 'と', 'Whenever {Cd}, {s} {Bs}.', BECAUSE, { gen: true }],
  ['n2-mono-no', 'a', 'ものの', 'Admittedly {C}, yet {s} will {Bb}.', ALTHOUGH, { formal: true }],
  ['n2-ni-mo-kakawarazu', 'p', 'にもかかわらず', 'Despite the fact that {Cp}, {s} {Bd}.', ALTHOUGH, { bForm: 'mashita' }],
  ['n3-mono-dakara-mono-de', 'a', 'ものだから', '{C}, you see, so {s} will {Bb}.', BECAUSE],
  ['n2-kara-koso', 's', 'からこそ', 'It is precisely because {C} that {s} will {Bb}.', PRECISELY],
  ['n3-baai-wa', 'da', '{場合|ばあい}は', 'In the event that {Cd}, {s} will {Bb}.', BECAUSE],
  ['n2-tatoe-te-mo', 't', 'も', 'Even supposing {Cd}, {s} will still {Bb}.', REGARDLESS, { pre: 'たとえ' }],
  ['n3-to-shite-mo', 'd', 'としても', 'Even assuming {Cd}, {s} will {Bb}.', REGARDLESS],
  ['n3-to-sureba-to-shitara', 'd', 'としたら', 'Supposing {Cd}, {s} will {Bb}.', BECAUSE],
  ['n1-you-ga-you-to', 'vol', 'が', 'No matter how much {Cd}, {s} will {Bb}.', REGARDLESS],
  ['n1-you-ga-mai-ga-you-to-mai-to', 'vol', 'が+{降|ふ}るまいが', 'Whether {Cd} or not, {s} will {Bb}.', REGARDLESS],
  ['n1-to-wa-ie', 's', 'とはいえ', 'Granted that {C}, {s} will still {Bb}.', ALTHOUGH],
  ['n3-uchi-ni', 'da', 'うちに', 'While {C}, {s} will {Bb}.', WHILE],
  ['n3-okage-de', 'p', 'おかげで', 'Thanks to the fact that {Cp}, {s} could {Bb}.', THANKS, { bForm: 'pot', tail: 'ました' }],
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
  ['n3-ta-totan-ta-totan-ni', 'stem', '{終|お}わった+とたん', 'The moment {s} had finished {Ag}, {E}.'],
  ['n1-ya-ina-ya', 'stem', '{始|はじ}める+や{否|いな}や', 'No sooner had {s} started to {Ab} than {E}.'],
  ['n1-ga-hayai-ka', 'stem', '{始|はじ}める+が{早|はや}いか', 'Hardly had {s} started to {Ab} when {E}.'],
  ['n2-ka-nai-ka-no-uchi-ni', 'stem', '{始|はじ}めるか+{始|はじ}めないかのうちに', '{S} had barely begun to {Ab} when {E}.'],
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
  const { L, conjugate, met, classOf, NONE, known, verbsWith, subjects, subjectWeight, subjectChunk, timeChunk, mine, verbFor, outOfPlace, join, NOTHING, taught } = h;

  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fill = (tpl, words) => cap(tpl.replace(/\{(\w+)\}/g, (_, k) => words[k]));
  const tiles = text => text.split('+').filter(Boolean);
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

  /** Who does what to what, and perhaps when and where. only narrows which things. */
  function activity(t, { who = 'any', when = 'none', verbs = ACT, slot = '', place = true, places, subject, noOwn = false, only, small = false } = {}) {
    // Nobody spends an evening writing an address.
    const fits = (o, v) => !o.meal && (small || !o.small) && (!only || only(o, v));
    const verb = t.pick('verb' + slot, verbsWith(v => L.suits(v, verbs) && (!places || v.at.some(k => places.includes(k))) && known(L.NOUNS[v.obj]).some(o => fits(o, v))));
    const subj = subject ?? t.pick('subj', subjects().filter(x => who === 'any' || (who === 'me') === !!x.me), subjectWeight);
    // "My key" is only mine to lose when I am the one doing it.
    const obj = t.pick('obj' + slot, known(L.NOUNS[verb.obj]).filter(o => fits(o, verb) && (!o.own || (subj.me && !noOwn))));
    const time = when === 'none' ? NOTHING : t.pick('time', [NOTHING, ...known(L.TIMES.filter(x => x.when === when && !x.big))], x => (x.none ? 2 : 1));
    const spots = known((places ? verb.at.filter(k => places.includes(k)) : verb.at).map(k => L.PLACES[k]));
    const at = !place ? NOTHING : t.pick('place' + slot, places ? spots : [NOTHING, ...spots], x => (x.none ? 3 * Math.max(1, spots.length) : 1));
    if (outOfPlace(verb, obj, at, time) || (!subj.me && obj.key === subj.key)) throw NONE;
    const [base, he, past, ing, pp] = verbFor(verb, obj);
    return { verb, obj, subj, time, at, v: formsOf(t, verb), base, he, past, ing, pp };
  }

  /** The English pieces of an activity. general: "I don't read books", not "a book". */
  function wordsOf(a, general = false) {
    const me = !!a.subj.me;
    const s = me ? 'I' : a.subj.en;
    const noun = mine((general && a.obj.gen) || a.obj.en);
    const o = join([noun, a.at.none ? '' : a.at.at]);
    const with_ = verb => join([verb, o]);
    // "too much chocolate", "too many books": the thing is spoken of without its article.
    const go = join([mine(a.obj.gen ?? a.obj.en), a.at.none ? '' : a.at.at]);
    const forMe = L.suits(a.verb, ['teach', 'lend']) ? join([a.base, 'me', o]) : join([a.base, o, 'for me']);
    const toYou = L.suits(a.verb, ['teach', 'lend', 'send', 'show']) ? join([a.base, 'you', o]) : with_(a.base);
    return {
      s, S: cap(s), them: me ? 'me' : s, be: me ? 'am' : 'is', have: me ? 'have' : 'has', do: me ? 'don’t' : 'doesn’t', intend: me ? 'intend' : 'intends',
      make: me ? 'make' : 'makes', tend: me ? 'tend' : 'tends', want: me ? 'want' : 'wants',
      V: with_(a.base), Vs: with_(me ? a.base : a.he), Ved: with_(a.past), Ving: with_(a.ing), Vpp: with_(a.pp),
      v: a.base, ved: a.past, ving: a.ing, o, go, m: a.obj.mass ?? 'much', forMe, toYou, T: a.time.en ? ' ' + a.time.en : '',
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
        who: opts.you ? 'me' : opts.who, when: opts.still ? 'none' : when, noOwn: opts.you || opts.noOwn, place: !opts.bare, only: opts.only, small: opts.small,
        ...(opts.v ? { verbs: opts.v } : {}),
      });
      const words = { ...wordsOf(a, opts.gen), r: a.subj.me ? 'I' : a.subj.they ?? 'they' };
      const text = fill(en, words);
      const table = when === 'past' || opts.past ? ALT_PAST : ALT;
      const alts = Object.entries(table).filter(([g]) => g !== opts.g && !(g === 'done' && a.time.en)).map(([, tpl]) => fill(tpl, words));
      const verb = a.v(form);
      const main = clause(
        [opts.ga ? t.w(a.subj) + 'が' : subjectChunk(t, a.subj), timeChunk(t, a.time), where(t, a), opts.pre, objectTile(t, a, opts.ob)],
        [verb, ...tiles(end)],
      );
      return result(id, opts.lead ? [clause([], [opts.lead]), main] : [main], text, [a.v(form === 'dict' ? 'ta' : 'dict'), a.v(form === 'te' ? 'dict' : 'te')], opts.you ? [] : [alts[Math.floor(t.random() * alts.length)]]);
    });
  }

  // Said of habits, so things are spoken of in general.
  for (const [id, form, joint, en, opts = {}] of LINKS) {
    add(id, t => {
      const a = activity(t, { verbs: opts.a, slot: 'A', place: false });
      const fit = opts.fit ?? (() => true);
      const b = activity(t, { verbs: opts.b, subject: a.subj, slot: 'B', place: false });
      if (a.verb === b.verb || a.obj === b.obj || a.verb.obj === b.verb.obj || !fit(a, b)) throw NONE;
      const A = wordsOf(a, true);
      const B = wordsOf(b, true);
      // The second mention of someone is a pronoun: "they" where nothing says he or she.
      const r = a.subj.me ? 'I' : a.subj.they ?? 'they';
      const again = !a.subj.me && !a.subj.they && en.split('{s}').length > 2;
      let mentions = 0;
      const tpl = en.replace(/\{s\}/g, () => (mentions++ ? '{r}' : '{s}'));
      const words = { ...A, r, Ab: A.V, As: A.Vs, Ag: A.Ving, Aed: A.Vpp, Ado: A.do, Bb: B.V, Bs: again ? B.V : B.Vs, Bd: B.Ved };
      const bForm = opts.bForm ?? 'masu';
      const end = [b.v(bForm), ...tiles(opts.tail ?? '')];
      return result(id, [
        clause([subjectChunk(t, a.subj), objectTile(t, a)], [a.v(form), ...tiles(joint)]),
        clause([objectTile(t, b, bForm === 'pot' ? 'が' : 'を')], end),
      ], fill(tpl, words), [a.v(form === 'dict' ? 'te' : 'dict')]);
    });
  }

  for (const [id, shape, joint, en, follows, opts = {}] of CIRCS) {
    add(id, t => {
      const list = CIRCUMSTANCES.filter(c => c[shape] && follows(c));
      const c = t.pick('why', list, () => 1);
      const what = follows(c);
      const b = activity(t, { who: 'me', verbs: what.verbs, places: what.places, slot: 'B' });
      const B = wordsOf(b, opts.gen);
      const bForm = opts.bForm ?? 'masu';
      const words = { ...B, C: c.C, Cd: c.Cd, Cp: c.Cp, Bs: B.Vs, Bb: B.V, Bd: B.Ved };
      return result(id, [
        // {休|やす}みなものの is not said; である stands in for the な.
        clause([], [...(opts.pre ? [opts.pre] : []), ...tiles(opts.formal && c.key === 'dayoff' ? '{休|やす}みである' : c[shape]), ...tiles(joint)]),
        clause([where(t, b), objectTile(t, b, bForm === 'pot' ? 'が' : 'を')], [b.v(bForm), ...tiles(opts.tail ?? '')]),
      ], fill(en, words), [b.v('te')]);
    });
  }

  for (const [id, form, joint, en] of INTERRUPTS) {
    add(id, t => {
      // All done indoors, where the lights can go out and the rain be noticed.
      const a = activity(t, { who: 'me', slot: 'A', place: false, only: o => !o.outdoor && o.key !== 'くるま|車', verbs: ['eat', 'drink', 'read', 'write', 'watch', 'listen', 'study', 'sing', 'instrument', 'wash', 'tidy', 'make', 'polish'] });
      const event = t.pick('what', EVENTS, () => 1);
      const A = wordsOf(a);
      const words = { ...A, Ab: A.V, Ag: A.Ving, App: A.Vpp, E: event.en };
      const end = [a.v(form), ...tiles(joint)];
      return result(id, [clause([objectTile(t, a)], end), clause([event.jp[0]], event.jp[1])], fill(en, words), [a.v('te')]);
    });
  }

  // ----- set shapes -----

  const put = (jp, x) => jp.replace('%', x.jp);
  /** A sentence of fixed shape: slots are {name: choices}; parts and English are built from them. Its tiles keep their order. */
  function shape(id, slots, parts, en) {
    add(id, t => {
      const got = Object.fromEntries(Object.entries(slots).map(([name, list]) => [name, t.pick(name, list, () => 1)]));
      const said = cap(en(got));
      return result(id, [clause([], parts(got).flatMap(x => (x ? tiles(x) : [])))], /[.!?)]$/.test(said) ? said : said + '.');
    });
  }

  /** Whole sentences written by hand, for points that only sound right with their own words. */
  const fixed = (id, rows) => shape(id, { line: rows.map(([jp, en]) => P(jp, en)) }, g => [g.line.jp], g => g.line.en);

  shape('n4-ageru-kureru-morau', {
    way: [
      { key: 'gave', to: 'に', verb: 'あげました', en: g => `I gave ${g.who.en} ${g.what.en}.` },
      { key: 'got', to: 'に', verb: 'もらいました', en: g => `I got ${g.what.en} from ${g.who.en}.` },
      { key: 'given', to: 'が', verb: 'くれました', en: g => `${g.who.en} gave me ${g.what.en}.` },
    ], who: WHO, what: GIFT,
  }, g => [g.who.jp + g.way.to, g.what.jp + 'を', g.way.verb], g => g.way.en(g));
  fixed('n4-ka-embedded-question', [
    ['だれが+{来|く}るか+{知|し}っていますか', 'Do you know who is coming?'],
    ['{駅|えき}が+どこに+あるか+{知|し}っていますか', 'Do you know where the station is?'],
    ['{会議|かいぎ}が+いつ+{始|はじ}まるか+{教|おし}えてください', 'Please tell me when the meeting starts.'],
    ['{昨日|きのう}+{何|なに}を+{食|た}べたか+{忘|わす}れました', 'I forgot what I ate yesterday.'],
    ['どうして+{弟|おとうと}が+{泣|な}いているか+わかりません', 'I don’t know why my younger brother is crying.'],
    ['この{本|ほん}が+いくらか+わかりません', 'I don’t know how much this book is.'],
    ['{先生|せんせい}が+{何時|なんじ}に+{帰|かえ}ったか+{知|し}っていますか', 'Do you know what time the teacher went home?'],
    ['どの{電車|でんしゃ}に+{乗|の}るか+{調|しら}べました', 'I looked up which train to take.'],
  ]);
  fixed('n4-naide', [
    ['{朝|あさ}ご{飯|はん}を+{食|た}べないで、+{学校|がっこう}へ+{行|い}きました', 'I went to school without eating breakfast.'],
    ['{傘|かさ}を+{持|も}たないで、+{出|で}かけました', 'I went out without taking an umbrella.'],
    ['{電気|でんき}を+{消|け}さないで、+{寝|ね}ました', 'I went to bed without turning the light off.'],
    ['{辞書|じしょ}を+{使|つか}わないで、+{手紙|てがみ}を+{書|か}きました', 'I wrote the letter without using a dictionary.'],
    ['{砂糖|さとう}を+{入|い}れないで、+コーヒーを+{飲|の}みます', 'I drink coffee without putting sugar in.'],
    ['{窓|まど}を+{閉|し}めないで、+{出|で}かけました', 'I went out without closing the window.'],
  ]);
  fixed('n3-zu-ni', [
    ['{何|なに}も+{言|い}わずに、+{帰|かえ}りました', 'They went home without saying anything.'],
    ['{昨日|きのう}は+{何|なに}も+{食|た}べずに、+{寝|ね}ました', 'Yesterday I went to bed without eating anything.'],
    ['{辞書|じしょ}を+{使|つか}わずに、+{新聞|しんぶん}を+{読|よ}みました', 'I read the newspaper without using a dictionary.'],
    ['{朝|あさ}ご{飯|はん}を+{食|た}べずに、+{会社|かいしゃ}へ+{行|い}きました', 'I went to work without eating breakfast.'],
    ['ノックを+せずに、+{部屋|へや}に+{入|はい}りました', 'They came into the room without knocking.'],
    ['{切符|きっぷ}を+{買|か}わずに、+{電車|でんしゃ}に+{乗|の}りました', 'I got on the train without buying a ticket.'],
  ]);
  fixed('n2-koto-naku', [
    ['{一度|いちど}も+{休|やす}むことなく、+{三年間|さんねんかん}+{働|はたら}きました', 'I worked for three years without once taking a day off.'],
    ['{雨|あめ}は+やむことなく、+{三日間|みっかかん}+{降|ふ}り{続|つづ}けました', 'The rain kept falling for three days without ever stopping.'],
    ['{彼|かれ}は+{諦|あきら}めることなく、+{練習|れんしゅう}を+{続|つづ}けました', 'He kept practising without ever giving up.'],
    ['{彼女|かのじょ}は+{振|ふ}り{返|かえ}ることなく、+{駅|えき}へ+{歩|ある}いて+いきました', 'She walked off to the station without looking back.'],
    ['{二人|ふたり}は+{迷|まよ}うことなく、+{出発|しゅっぱつ}しました', 'The two of them set off without hesitating.'],
  ]);
  fixed('n1-koto-nashi-ni', [
    ['{努力|どりょく}することなしに、+{成功|せいこう}は+できません', 'You cannot succeed without making an effort.'],
    ['{間違|まちが}えることなしに、+{言葉|ことば}は+{覚|おぼ}えられません', 'You cannot learn a language without making mistakes.'],
    ['{人|ひと}と+{話|はな}すことなしに、+{人|ひと}の+{気持|きも}ちは+わかりません', 'You cannot understand how people feel without talking to them.'],
    ['{練習|れんしゅう}することなしに、+{上手|じょうず}には+なれません', 'You cannot get good without practising.'],
    ['{危険|きけん}を+{冒|おか}すことなしに、+{山|やま}の+{頂上|ちょうじょう}には+{立|た}てません', 'You cannot stand on the summit without taking risks.'],
  ]);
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
  // あげる of a favour is rude towards a teacher, and so is asking one to clean.
  const FRIENDS = WHO.filter(w => w.en !== 'the teacher');
  // Cleaning a room or carrying bags is done for someone without に, so those stay out of this one.
  shape('n4-te-ageru', { who: FRIENDS, deed: FAVOUR.filter(x => !/room|bags/.test(x.en)) }, g => [g.who.jp + 'に', g.deed.jp + '+あげました'], g => `I ${g.deed.en} for ${g.who.en}.`);
  shape('n4-te-kureru', { who: WHO, deed: FAVOUR }, g => [g.who.jp + 'が', g.deed.jp + '+くれました'], g => `${g.who.en} ${g.deed.en} for me.`);
  shape('n4-te-morau', { who: FRIENDS, deed: FAVOUR }, g => [g.who.jp + 'に', g.deed.jp + '+もらいました'], g => `I had ${g.who.en} ${g.deed.other} for me.`);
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
  shape('n5-ni-suru', { what: [...FOOD, P('コーヒー', 'coffee'), P('お{茶|ちゃ}', 'tea')] },
    g => [g.what.jp + 'に', 'します'], g => `I’ll have the ${g.what.en}.`);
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
  fixed('n5-ku-naru-ni-naru', [
    ['{外|そと}は+{寒|さむ}くなりました', 'Outside, it has become cold'],
    ['{外|そと}は+{暑|あつ}くなりました', 'Outside, it has become hot'],
    ['{最近|さいきん}+{忙|いそが}しくなりました', 'I have become busy lately'],
    ['{最近|さいきん}+{野菜|やさい}が+{高|たか}くなりました', 'Vegetables have become expensive lately'],
    ['パンが+{安|やす}くなりました', 'Bread has become cheaper'],
    ['{仕事|しごと}が+{楽|たの}しくなりました', 'Work has become fun'],
    ['{日本語|にほんご}の{勉強|べんきょう}が+{難|むずか}しくなりました', 'Japanese study has become difficult'],
  ]);
  fixed('n2-you-ni-yotte-wa', [
    ['{考|かんが}えようによっては、+この{仕事|しごと}は+{楽|たの}しいです', 'Depending on how you look at it, this job is fun'],
    ['やりようによっては、+この{仕事|しごと}は+{楽|らく}になります', 'Depending on how you go about it, this job gets easier'],
    ['{使|つか}いようによっては、+この{道具|どうぐ}は+{危|あぶ}ないです', 'Depending on how you use it, this tool is dangerous'],
    ['{考|かんが}えようによっては、+この{町|まち}は+{便利|べんり}です', 'Depending on how you look at it, this town is convenient'],
    ['{言|い}いようによっては、+{失礼|しつれい}になります', 'Depending on how you put it, it can be rude'],
  ]);
  shape('n1-ni-mo-mashite', { when: [P('{以前|いぜん}', 'before'), P('{去年|きょねん}', 'last year')], how: ADJ },
    g => [g.when.jp + 'にもまして、', g.how.jp + 'くなりました'], g => `It has become even ${g.how.other} than ${g.when.en}.`);
  fixed('n3-ni-kurabete', [
    ['{昨日|きのう}に{比|くら}べて、+{今日|きょう}は+{寒|さむ}いです', 'Compared with yesterday, today is cold'],
    ['{昨日|きのう}に{比|くら}べて、+{今日|きょう}は+{暑|あつ}いです', 'Compared with yesterday, today is hot'],
    ['{去年|きょねん}に{比|くら}べて、+{今年|ことし}は+{雨|あめ}が+{多|おお}いです', 'Compared with last year, there is a lot of rain this year'],
    ['{東京|とうきょう}に{比|くら}べて、+この{町|まち}は+{静|しず}かです', 'Compared with Tokyo, this town is quiet'],
    ['{去年|きょねん}に{比|くら}べて、+{野菜|やさい}が+{高|たか}いです', 'Compared with last year, vegetables are expensive'],
    ['{兄|あに}に{比|くら}べて、+{弟|おとうと}は+{背|せ}が+{高|たか}いです', 'Compared with my older brother, my younger brother is tall'],
  ]);
  fixed('n4-sou-da-appearance', [
    ['このすしは+おいしそうです', 'This sushi looks delicious'],
    ['このすしは+{高|たか}そうです', 'This sushi looks expensive'],
    ['このラーメンは+おいしそうです', 'This ramen looks delicious'],
    ['このラーメンは+{辛|から}そうです', 'This ramen looks spicy'],
    ['このラーメンは+{熱|あつ}そうです', 'This ramen looks very hot'],
    ['このてんぷらは+おいしそうです', 'This tempura looks delicious'],
    ['このてんぷらは+{熱|あつ}そうです', 'This tempura looks very hot'],
    ['このてんぷらは+{高|たか}そうです', 'This tempura looks expensive'],
    ['このそばは+おいしそうです', 'This soba looks delicious'],
    ['このそばは+{熱|あつ}そうです', 'This soba looks very hot'],
    ['このカレーは+おいしそうです', 'This curry looks delicious'],
    ['このカレーは+{辛|から}そうです', 'This curry looks spicy'],
    ['このカレーは+{熱|あつ}そうです', 'This curry looks very hot'],
  ]);
  shape('n2-ue-ni', { what: FOOD, how: [P('{安|やす}い{上|うえ}に、+おいしい', 'cheap, and tasty into the bargain'), P('{高|たか}い{上|うえ}に、+まずい', 'expensive, and on top of that bad'), P('{早|はや}い{上|うえ}に、+{安|やす}い', 'quick, and cheap as well')] },
    g => ['この{店|みせ}の' + g.what.jp + 'は', g.how.jp + 'です'], g => `The ${g.what.en} here is ${g.how.en}.`);

  const TALK = [P('{日本|にほん}', 'Japan'), P('{仕事|しごと}', 'work'), P('{音楽|おんがく}', 'music'), P('{映画|えいが}', 'films'), P('{家族|かぞく}', 'family'), P('{料理|りょうり}', 'cooking')];
  const SAY = [P('{話|はな}しました', 'talked'), P('{調|しら}べました', 'did some research'), P('{考|かんが}えました', 'thought')];
  shape('n3-ni-tsuite', { who: WHO, topic: TALK, did: SAY }, g => [g.who.jp + 'と', g.topic.jp + 'について', g.did.jp], g => `I ${g.did.en} about ${g.topic.en} with ${g.who.en}.`);
  shape('n3-ni-kanshite-ni-kansuru', { topic: TALK, did: [P('{本|ほん}を+{読|よ}みました', 'read a book'), P('{話|はなし}を+{聞|き}きました', 'listened to a talk'), P('{記事|きじ}を+{書|か}きました', 'wrote an article')] },
    g => [g.topic.jp + 'に{関|かん}する', g.did.jp], g => `I ${g.did.en} concerning ${g.topic.en}.`);
  shape('n3-ni-yoru-to-ni-yoreba', { source: [P('ニュース', 'the news'), P('{天気予報|てんきよほう}', 'the forecast'), P('{友達|ともだち}の{話|はなし}', 'my friend')], what: [P('{雨|あめ}が+{降|ふ}る', 'it will rain'), P('{雪|ゆき}が+{降|ふ}る', 'it will snow'), P('{暑|あつ}くなる', 'it will get hot'), P('{寒|さむ}くなる', 'it will get cold')] },
    g => [g.source.jp + 'によると、', '{明日|あした}は', g.what.jp + '+そうです'], g => `According to ${g.source.en}, ${g.what.en} tomorrow.`);
  shape('n2-osore-ga-aru', { when: [P('{今夜|こんや}は', 'tonight'), P('{明日|あした}は', 'tomorrow'), P('{週末|しゅうまつ}は', 'this weekend')], what: [P('{大雨|おおあめ}になる', 'heavy rain'), P('{雪|ゆき}が{降|ふ}る', 'snow'), P('{台風|たいふう}が{来|く}る', 'a typhoon')] },
    g => [g.when.jp, g.what.jp, 'おそれが+あります'], g => `There is a risk of ${g.what.en} ${g.when.en}.`);
  fixed('n2-ni-hanshite', [
    ['{天気予報|てんきよほう}に{反|はん}して、+{雨|あめ}が+{降|ふ}りました', 'Contrary to the forecast, it rained'],
    ['{天気予報|てんきよほう}に{反|はん}して、+{雪|ゆき}が+{降|ふ}りました', 'Contrary to the forecast, it snowed'],
    ['{予想|よそう}に{反|はん}して、+{試合|しあい}に+{勝|か}ちました', 'Contrary to expectations, we won the match'],
    ['{予想|よそう}に{反|はん}して、+テストは+{簡単|かんたん}でした', 'Contrary to expectations, the test was easy'],
    ['{期待|きたい}に{反|はん}して、+{試合|しあい}に+{負|ま}けました', 'Contrary to hopes, we lost the match'],
    ['{親|おや}の{希望|きぼう}に{反|はん}して、+{歌手|かしゅ}になりました', 'Against my parents’ wishes, I became a singer'],
  ]);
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
  fixed('n4-you-ni', [
    ['{日本語|にほんご}が+{話|はな}せるように、+{毎日|まいにち}+{練習|れんしゅう}しています', 'So that I can speak Japanese, I practise every day'],
    ['{漢字|かんじ}が+{読|よ}めるように、+{毎日|まいにち}+{勉強|べんきょう}しています', 'So that I can read kanji, I study every day'],
    ['ピアノが+ひけるように、+{毎日|まいにち}+{練習|れんしゅう}しています', 'So that I can play the piano, I practise every day'],
    ['{上手|じょうず}に+{泳|およ}げるように、+{週末|しゅうまつ}も+{練習|れんしゅう}しています', 'So that I can swim well, I practise at weekends too'],
    ['{早|はや}く+{起|お}きられるように、+{早|はや}く+{寝|ね}ています', 'So that I can get up early, I go to bed early'],
    ['{忘|わす}れないように、+ノートに+{書|か}いています', 'So that I won’t forget, I write it in a notebook'],
  ]);
  fixed('n1-beku', [
    ['{日本|にほん}へ+{行|い}くべく、+{日本語|にほんご}を+{勉強|べんきょう}しています', 'With a view to going to Japan, I am studying Japanese'],
    ['{車|くるま}を+{買|か}うべく、+お{金|かね}を+ためています', 'With a view to buying a car, I am saving money'],
    ['{大学|だいがく}に+{入|はい}るべく、+{毎日|まいにち}+{勉強|べんきょう}しています', 'With a view to getting into university, I study every day'],
    ['{家|いえ}を+{建|た}てるべく、+{毎日|まいにち}+{働|はたら}いています', 'With a view to building a house, I work every day'],
    ['{試合|しあい}に+{勝|か}つべく、+{毎朝|まいあさ}+{走|はし}っています', 'With a view to winning the match, I run every morning'],
  ]);

  const AFTER = [P('{日本|にほん}に+{来|き}て', 'coming to Japan'), P('{一人|ひとり}で+{住|す}んで', 'living on my own'), P('{大人|おとな}になって', 'growing up'), P('{病気|びょうき}になって', 'falling ill')];
  const FOUND = [P('{料理|りょうり}の{大切|たいせつ}さが+わかりました', 'understand why cooking matters'), P('{家族|かぞく}の{大切|たいせつ}さを+{知|し}りました', 'learn what family is worth'), P('{自分|じぶん}で+{掃除|そうじ}しました', 'do my own cleaning'), P('お{金|かね}の{大切|たいせつ}さに+{気|き}がつきました', 'realise the value of money')];
  fixed('n3-te-hajimete', [
    ['{日本|にほん}に+{来|き}て+はじめて、+すしを+{食|た}べました', 'Only after coming to Japan did I eat sushi'],
    ['{一人|ひとり}で+{住|す}んで+はじめて、+{家族|かぞく}の{大切|たいせつ}さを+{知|し}りました', 'Only after living on my own did I learn what family is worth'],
    ['{一人|ひとり}で+{住|す}んで+はじめて、+{自分|じぶん}で+{掃除|そうじ}しました', 'Only after living on my own did I do my own cleaning'],
    ['{大人|おとな}になって+はじめて、+お{金|かね}の{大切|たいせつ}さに+{気|き}がつきました', 'Only after growing up did I realise the value of money'],
    ['{病気|びょうき}になって+はじめて、+{健康|けんこう}の{大切|たいせつ}さが+わかりました', 'Only after falling ill did I understand the value of health'],
  ]);
  fixed('n1-te-kara-to-iu-mono', [
    ['{日本|にほん}に+{来|き}てからというもの、+{毎日|まいにち}が+{楽|たの}しいです', 'Ever since coming to Japan, every day has been fun'],
    ['{一人|ひとり}で+{住|す}んでからというもの、+よく+{料理|りょうり}しています', 'Ever since living on my own, I have been cooking a lot'],
    ['{子供|こども}が+{生|う}まれてからというもの、+{朝|あさ}+{早|はや}く+{起|お}きています', 'Ever since the child was born, I have been getting up early'],
    ['{病気|びょうき}になってからというもの、+お{酒|さけ}を+{飲|の}んでいません', 'Ever since falling ill, I have not drunk any alcohol'],
    ['{犬|いぬ}を+{飼|か}ってからというもの、+{毎朝|まいあさ}+{歩|ある}いています', 'Ever since getting a dog, I have been walking every morning'],
  ]);
  const SINCE = [P('{日本|にほん}に+{来|き}て', 'I came to Japan'), P('{大学|だいがく}を+{出|で}て', 'I left university'), P('{引|ひ}っ{越|こ}して', 'I moved house'), P('{結婚|けっこん}して', 'I got married')];
  fixed('n2-te-irai', [
    ['{日本|にほん}に+{来|き}て{以来|いらい}、+{家族|かぞく}に+{一度|いちど}も+{会|あ}っていません', 'Since coming to Japan, I haven’t seen my family once'],
    ['{大学|だいがく}を+{出|で}て{以来|いらい}、+{先生|せんせい}に+{一度|いちど}も+{会|あ}っていません', 'Since leaving university, I haven’t seen my teacher once'],
    ['{引|ひ}っ{越|こ}して{以来|いらい}、+{毎朝|まいあさ}+{走|はし}っています', 'Since moving house, I have been running every morning'],
    ['{結婚|けっこん}して{以来|いらい}、+{料理|りょうり}をしています', 'Since getting married, I have been cooking'],
    ['この{会社|かいしゃ}に+{入|はい}って{以来|いらい}、+ずっと+{忙|いそが}しいです', 'Since joining this company, I have been busy the whole time'],
  ]);

  const GAPS = { week: P('{一週間|いっしゅうかん}', 'a week'), half: P('{半年|はんとし}', 'six months'), three: P('{三年|さんねん}', 'three years'), ten: P('{十年|じゅうねん}', 'ten years') };
  // A gap only fits what one would otherwise do more often than that.
  const AGO = [
    [P('{国|くに}に+{帰|かえ}りました', 'went home to my country'), ['three', 'ten']],
    [P('{映画|えいが}を+{見|み}ました', 'saw a film'), ['half', 'three']],
    [P('{泳|およ}ぎました', 'swam'), ['week', 'half', 'three', 'ten']],
    [P('{祖母|そぼ}に+{会|あ}いました', 'saw my grandmother'), ['half', 'three', 'ten']],
  ].flatMap(([did, gaps]) => gaps.map(k => ({ key: did.en + k, did, gap: GAPS[k] })));
  shape('n3-buri', { time: AGO }, g => [g.time.gap.jp + 'ぶりに', g.time.did.jp], g => `I ${g.time.did.en} for the first time in ${g.time.gap.en}.`);
  const HOURS = [P('{三時間|さんじかん}', 'three hours'), P('{二日間|ふつかかん}', 'two days'), P('{一週間|いっしゅうかん}', 'a week'), P('{半年|はんとし}', 'six months')];
  fixed('n2-ni-watatte', [
    ['{三時間|さんじかん}にわたって、+{会議|かいぎ}が+{続|つづ}きました', 'For three hours on end, the meeting went on'],
    ['{二日間|ふつかかん}にわたって、+{雨|あめ}が+{降|ふ}り{続|つづ}きました', 'For two days on end, the rain kept falling'],
    ['{半年|はんとし}にわたって、+{工事|こうじ}が+{行|おこな}われました', 'For six months on end, the works were carried out'],
    ['{一週間|いっしゅうかん}にわたって、+{試験|しけん}が+{行|おこな}われました', 'For a week on end, the exams were held'],
  ]);
  shape('n2-o-nozoite', { day: [P('{日曜日|にちようび}', 'Sunday'), P('{土曜日|どようび}', 'Saturday'), P('{月曜日|げつようび}', 'Monday')], did: [P('{働|はたら}いています', 'work'), P('{走|はし}っています', 'run'), P('{勉強|べんきょう}しています', 'study'), P('{店|みせ}を+{開|あ}けています', 'open the shop')] },
    g => [g.day.jp + 'を{除|のぞ}いて', '{毎日|まいにち}', g.did.jp], g => `I ${g.did.en} every day except ${g.day.en}.`);
  shape('n2-o-kikkake-ni', { spark: [P('アニメ', 'anime'), P('{旅行|りょこう}', 'a trip'), P('{歌|うた}', 'a song'), P('{友達|ともだち}の{話|はなし}', 'something a friend said')], did: [P('{日本語|にほんご}を+{勉強|べんきょう}し{始|はじ}めました', 'started studying Japanese'), P('{料理|りょうり}を+{始|はじ}めました', 'took up cooking'), P('{絵|え}を+かき{始|はじ}めました', 'started drawing')] },
    g => [g.spark.jp + 'をきっかけに、', g.did.jp], g => `Prompted by ${g.spark.en}, I ${g.did.en}.`);
  fixed('n2-ni-mukete', [
    ['{試験|しけん}に{向|む}けて、+{毎日|まいにち}+{勉強|べんきょう}しています', 'With the exam in view, I am studying every day'],
    ['{大会|たいかい}に{向|む}けて、+{練習|れんしゅう}しています', 'With the contest in view, I am practising'],
    ['{旅行|りょこう}に{向|む}けて、+お{金|かね}を+ためています', 'With the trip in view, I am saving money'],
    ['{発表|はっぴょう}に{向|む}けて、+{準備|じゅんび}しています', 'With the presentation in view, I am getting ready'],
    ['{試合|しあい}に{向|む}けて、+{毎朝|まいあさ}+{走|はし}っています', 'With the match in view, I am running every morning'],
  ]);
  fixed('n2-no-moto-de-no-moto-ni', [
    ['{有名|ゆうめい}な{先生|せんせい}のもとで、+ピアノを+{習|なら}っています', 'I am learning the piano under a famous teacher'],
    ['{祖父|そふ}のもとで、+{書道|しょどう}を+{習|なら}っています', 'I am learning calligraphy under my grandfather'],
    ['プロの{料理人|りょうりにん}のもとで、+{料理|りょうり}を+{習|なら}っています', 'I am learning to cook under a professional chef'],
    ['{田中|たなか}{先生|せんせい}のもとで、+{経済|けいざい}を+{勉強|べんきょう}しています', 'I am studying economics under Professor Tanaka'],
  ]);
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
  shape('n2-sue-ni', { what: CHOSE, first: [P('{相談|そうだん}した', 'discussing it'), P('{考|かんが}えた', 'thinking')] },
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
  fixed('n2-ni-kagiru', [
    ['{夏|なつ}は+ビールに+{限|かぎ}ります', 'In summer, nothing beats a beer'],
    ['{夏|なつ}は+アイスクリームに+{限|かぎ}ります', 'In summer, nothing beats ice cream'],
    ['{冬|ふゆ}は+お{風呂|ふろ}に+{限|かぎ}ります', 'In winter, nothing beats a hot bath'],
    ['{冬|ふゆ}は+ラーメンに+{限|かぎ}ります', 'In winter, nothing beats ramen'],
    ['{疲|つか}れた{日|ひ}は+お{風呂|ふろ}に+{限|かぎ}ります', 'After a tiring day, nothing beats a hot bath'],
    ['{疲|つか}れた{日|ひ}は+ビールに+{限|かぎ}ります', 'After a tiring day, nothing beats a beer'],
  ]);
  shape('n2-ni-shiro-ni-seyo', { act: [P('{行|い}く', 'go', 'go'), P('{来|く}る', 'come'), P('{参加|さんか}する', 'take part'), P('{手伝|てつだ}う', 'help')], so: [P('{連絡|れんらく}してください', 'let me know'), P('{早|はや}く+{決|き}めてください', 'decide soon')] },
    g => {
      const no = { go: '{行|い}かない', come: '{来|こ}ない', 'take part': '{参加|さんか}しない', help: '{手伝|てつだ}わない' }[g.act.en];
      return [g.act.jp + 'にしろ', no + 'にしろ、', g.so.jp];
    }, g => `Whether you ${g.act.en} or not, ${g.so.en}.`);

  shape('n1-gatera', { walk: [P('{散歩|さんぽ}', 'a walk'), P('ドライブ', 'a drive')], errand: [P('{花|はな}を+{見|み}に', 'look at the flowers'), P('パンを+{買|か}いに', 'buy some bread'), P('{図書館|としょかん}へ+{本|ほん}を+{返|かえ}しに', 'return a book to the library')] },
    g => [g.walk.jp + 'がてら、', g.errand.jp, '{行|い}きます'], g => `While I’m out for ${g.walk.en}, I’ll go and ${g.errand.en}.`);
  shape('n1-katawara', { job: [P('{会社|かいしゃ}で+{働|はたら}く', 'working at a company'), P('{学校|がっこう}で+{教|おし}える', 'teaching at a school'), P('{子供|こども}を+{育|そだ}てる', 'raising children')], side: [P('{小説|しょうせつ}を+{書|か}いています', 'writing a novel'), P('{大学|だいがく}で+{学|まな}んでいます', 'studying at university'), P('{畑|はたけ}を+{作|つく}っています', 'growing vegetables')] },
    g => [g.job.jp + 'かたわら、', g.side.jp], g => `Alongside ${g.job.en}, I am ${g.side.en}.`);
  fixed('n1-tara-saigo-ga-saigo', [
    ['この{本|ほん}を+{読|よ}み{始|はじ}めたら+{最後|さいご}、+{寝|ね}られません', 'Once you start reading this book, that’s it: you can’t get to sleep'],
    ['このゲームを+し{始|はじ}めたら+{最後|さいご}、+やめられません', 'Once you start playing this game, that’s it: you can’t stop'],
    ['このお{菓子|かし}を+{食|た}べ{始|はじ}めたら+{最後|さいご}、+やめられません', 'Once you start eating these sweets, that’s it: you can’t stop'],
    ['あの{人|ひと}が+{話|はな}し{始|はじ}めたら+{最後|さいご}、+{帰|かえ}れません', 'Once that person starts talking, that’s it: you can’t go home'],
  ]);
  const OUTING = SPOT.filter(x => x.en !== 'the library');
  shape('n1-tomo-naru-to-tomo-nareba', { when: CROWD, place: OUTING }, g => [g.when.jp + 'ともなると、', g.place.jp + 'は', '{人|ひと}で+いっぱいになります'], g => `Come ${g.when.en}, ${g.place.en} fills up with people.`);
  shape('n1-to-atte', { when: CROWD, place: OUTING }, g => [g.when.jp + 'とあって、', g.place.jp + 'は', '{大|おお}にぎわいです'], g => `It being ${g.when.en}, ${g.place.en} is packed.`);
  shape('n1-you-mono-nara', { slip: [P('{約束|やくそく}を+{忘|わす}れよう', 'forget a promise'), P('{母|はは}の{誕生日|たんじょうび}を+{忘|わす}れよう', 'forget my mother’s birthday'), P('{仕事|しごと}に+{遅|おく}れよう', 'turn up late for work')], then: [P('{大変|たいへん}です', 'there is serious trouble'), P('ひどく+{怒|おこ}られます', 'I get a real telling off')] },
    g => [g.slip.jp + 'ものなら、', g.then.jp], g => `If I so much as ${g.slip.en}, ${g.then.en}.`);
  shape('n1-soba-kara', { what: [P('{単語|たんご}を+{覚|おぼ}える', 'words as fast as I learn them'), P('{人|ひと}の{名前|なまえ}を+{聞|き}く', 'names as soon as I hear them'), P('{番号|ばんごう}を+{聞|き}く', 'numbers the moment I hear them')] },
    g => [g.what.jp + 'そばから', '{忘|わす}れてしまいます'], g => `I forget ${g.what.en}.`);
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
  fixed('n1-ka-to-omoikiya', [
    ['{雨|あめ}が{降|ふ}るかと{思|おも}いきや、+{晴|は}れました', 'I thought it would rain, but it cleared up'],
    ['{試合|しあい}に{負|ま}けるかと{思|おも}いきや、+{勝|か}ちました', 'I thought we would lose, but we won'],
    ['テストは{難|むずか}しいかと{思|おも}いきや、+{簡単|かんたん}でした', 'I thought the test would be hard, but it was easy'],
    ['{店|みせ}は{休|やす}みかと{思|おも}いきや、+{開|あ}いていました', 'I thought the shop would be shut, but it was open'],
  ]);
  shape('n1-nashi-ni-wa', { without: [P('{辞書|じしょ}', 'a dictionary', '{読|よ}めません'), P('めがね', 'glasses'), P('{先生|せんせい}の{助|たす}け', 'the teacher’s help')], what: [P('この{本|ほん}は', 'this book'), P('{新聞|しんぶん}は', 'the newspaper'), P('この{手紙|てがみ}は', 'this letter')] },
    g => [g.without.jp + 'なしには、', g.what.jp, '{読|よ}めません'], g => `Without ${g.without.en}, I can’t read ${g.what.en}.`);
  shape('n3-ba-hodo', { what: [P('{日本語|にほんご}は+{勉強|べんきょう}すれば+{勉強|べんきょう}する', 'study Japanese'), P('この{本|ほん}は+{読|よ}めば+{読|よ}む', 'read this book'), P('この{歌|うた}は+{聞|き}けば+{聞|き}く', 'listen to this song'), P('{料理|りょうり}は+{作|つく}れば+{作|つく}る', 'cook')], how: [P('{面白|おもしろ}くなります', 'more interesting it gets'), P('{好|す}きになります', 'more I come to like it')] },
    g => [g.what.jp + 'ほど', g.how.jp], g => `The more I ${g.what.en}, the ${g.how.en}.`);
  fixed('n2-koto-wa-ga', [
    ['この{本|ほん}は+{読|よ}むことは+{読|よ}みましたが、+よく+わかりませんでした', 'I did read this book, yes, but I didn’t really understand it'],
    ['{説明|せつめい}は+{聞|き}くことは+{聞|き}きましたが、+よく+わかりませんでした', 'I did hear the explanation, yes, but I didn’t really understand it'],
    ['{単語|たんご}は+{覚|おぼ}えることは+{覚|おぼ}えましたが、+もう+{忘|わす}れました', 'I did learn the words, yes, but I have already forgotten them'],
    ['{彼|かれ}は+{来|く}ることは+{来|き}ましたが、+すぐ+{帰|かえ}りました', 'He did come, yes, but he went straight home again'],
  ]);
  fixed('n2-mono-nara', [
    ['{日本|にほん}へ+{行|い}けるものなら、+{行|い}きたいです', 'If only I could go to Japan, I would'],
    ['ピアノが+ひけるものなら、+ひきたいです', 'If only I could play the piano, I would'],
    ['{昔|むかし}に+{戻|もど}れるものなら、+{戻|もど}りたいです', 'If only I could go back to the old days, I would'],
    ['{空|そら}が+{飛|と}べるものなら、+{飛|と}びたいです', 'If only I could fly, I would'],
  ]);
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
    did: [P('お{手伝|てつだ}いします', 'help you'), P('{荷物|にもつ}を+お{持|も}ちします', 'carry your bags'), P('お{送|おく}りします', 'send it to you')],
  }, g => [g.when.jp, g.did.jp], g => `I will ${g.did.en} ${g.when.en}. (humble)`);
  fixed('n4-kenjougo', [
    ['{先生|せんせい}に+お{目|め}にかかりました', 'I met the teacher. (humble)'],
    ['{社長|しゃちょう}に+{申|もう}し{上|あ}げました', 'I told the company president. (humble)'],
    ['{先生|せんせい}のお{宅|たく}に+うかがいました', 'I visited the teacher’s home. (humble)'],
    ['お{客様|きゃくさま}に+お{名前|なまえ}を+うかがいました', 'I asked the customer’s name. (humble)'],
    ['{社長|しゃちょう}から+お{土産|みやげ}を+いただきました', 'I received a souvenir from the company president. (humble)'],
  ]);
  shape('n4-de-gozaimasu', { what: [P('こちらは{受付|うけつけ}', 'this is the reception desk'), P('お{手洗|てあら}いは{二階|にかい}', 'the toilets are upstairs'), P('{次|つぎ}は{東京|とうきょう}', 'next is Tokyo'), P('{本日|ほんじつ}は{休|やす}み', 'today is the closing day')] },
    g => [g.what.jp + 'で', 'ございます'], g => `${g.what.en}. (very polite)`);

  fixed('n3-ni-kawatte', [
    ['{社長|しゃちょう}に{代|か}わって、+{私|わたし}が+{話|はな}します', 'I will speak in place of the president'],
    ['{先生|せんせい}に{代|か}わって、+{私|わたし}が+{話|はな}します', 'I will speak in place of the teacher'],
    ['{母|はは}に{代|か}わって、+{私|わたし}が+{行|い}きます', 'I will go in place of my mother'],
    ['{父|ちち}に{代|か}わって、+{兄|あに}が+{来|き}ました', 'My older brother came in place of my father'],
  ]);

  // ----- points that were composed from any verb, and only sound right with certain ones -----

  fixed('n4-te-reason', [
    ['{雨|あめ}が+{降|ふ}って、+テニスが+できませんでした', 'It rained, so I couldn’t play tennis'],
    ['{雪|ゆき}が+{降|ふ}って、+{電車|でんしゃ}が+{止|と}まりました', 'It snowed, so the trains stopped'],
    ['{忙|いそが}しくて、+テレビが+{見|み}られません', 'I’m so busy that I can’t watch TV'],
    ['{寒|さむ}くて、+{泳|およ}げません', 'It’s so cold that I can’t swim'],
    ['{暑|あつ}くて、+{寝|ね}られませんでした', 'It was so hot that I couldn’t sleep'],
    ['{風邪|かぜ}を+ひいて、+{学校|がっこう}を+{休|やす}みました', 'I caught a cold, so I stayed away from school'],
    ['{疲|つか}れて、+{早|はや}く+{寝|ね}ました', 'I was tired, so I went to bed early'],
  ]);
  fixed('n2-ue-de', [
    ['よく+{考|かんが}えた{上|うえ}で、+{決|き}めます', 'Having thought it over carefully, I will then decide'],
    ['{説明|せつめい}を+{聞|き}いた{上|うえ}で、+{申|もう}し{込|こ}みます', 'Having heard the explanation, I will then apply'],
    ['{家族|かぞく}と+{相談|そうだん}した{上|うえ}で、+{返事|へんじ}します', 'Having talked it over with my family, I will then reply'],
    ['{値段|ねだん}を+{調|しら}べた{上|うえ}で、+{買|か}います', 'Having checked the price, I will then buy it'],
  ]);
  shape('n3-tsuide-ni', {
    out: [P('{買|か}い{物|もの}に+{行|い}った', 'I was out shopping'), P('{散歩|さんぽ}した', 'I was out for a walk'), P('{駅|えき}まで+{行|い}った', 'I was going to the station'), P('{図書館|としょかん}に+{行|い}った', 'I was at the library')],
    also: [P('{手紙|てがみ}を+{出|だ}しました', 'posted a letter'), P('パンを+{買|か}いました', 'bought some bread'), P('{写真|しゃしん}を+{撮|と}りました', 'took some photos'), P('{友達|ともだち}に+{会|あ}いました', 'saw my friend')],
  }, g => [g.out.jp + 'ついでに、', g.also.jp], g => `While ${g.out.en}, I also ${g.also.en}.`);
  fixed('n2-kurai-nara-gurai-nara', [
    ['{雨|あめ}の{中|なか}を+{歩|ある}くくらいなら、+タクシーに+{乗|の}るほうがいいです', 'I’d rather take a taxi than walk in the rain'],
    ['まずい{料理|りょうり}を+{食|た}べるくらいなら、+{何|なに}も+{食|た}べないほうがいいです', 'I’d rather eat nothing than eat bad food'],
    ['{長|なが}い{列|れつ}に+{並|なら}ぶくらいなら、+{帰|かえ}るほうがいいです', 'I’d rather go home than stand in a long queue'],
    ['{込|こ}んだ{電車|でんしゃ}に+{乗|の}るくらいなら、+{歩|ある}くほうがいいです', 'I’d rather walk than take a crowded train'],
  ]);
  fixed('n2-kaneru', [
    ['その{質問|しつもん}には+お{答|こた}えしかねます', 'I’m afraid I am unable to answer that question'],
    ['{返品|へんぴん}は+お{受|う}けしかねます', 'I’m afraid we are unable to accept returns'],
    ['お{客様|きゃくさま}の{住所|じゅうしょ}は+お{教|おし}えしかねます', 'I’m afraid we are unable to give out a customer’s address'],
    ['{予約|よやく}の{変更|へんこう}は+いたしかねます', 'I’m afraid we are unable to change reservations'],
  ]);
  fixed('n3-mono-de-wa-nai', [
    ['{人|ひと}の{手紙|てがみ}を+{読|よ}むものでは+ありません', 'One really shouldn’t read other people’s letters'],
    ['{食|た}べ{物|もの}を+{残|のこ}すものでは+ありません', 'One really shouldn’t leave food uneaten'],
    ['{人|ひと}の{悪口|わるぐち}を+{言|い}うものでは+ありません', 'One really shouldn’t speak ill of others'],
    ['{夜中|よなか}に+{大|おお}きな{声|こえ}で+{歌|うた}うものでは+ありません', 'One really shouldn’t sing loudly in the middle of the night'],
  ]);
  fixed('n3-tokoro-datta', [
    ['もう{少|すこ}しで+{電車|でんしゃ}に+{遅|おく}れるところでした', 'I very nearly missed the train'],
    ['もう{少|すこ}しで+{財布|さいふ}を+{忘|わす}れるところでした', 'I very nearly forgot my wallet'],
    ['もう{少|すこ}しで+{階段|かいだん}で+{転|ころ}ぶところでした', 'I very nearly fell on the stairs'],
    ['もう{少|すこ}しで+{約束|やくそく}を+{忘|わす}れるところでした', 'I very nearly forgot the appointment'],
  ]);

  // Wanting someone else to do something.
  shape('n4-te-hoshii', { who: WHO, deed: [P('{早|はや}く+{帰|かえ}って', 'come home early'), P('{手伝|てつだ}って', 'help me'), P('{一緒|いっしょ}に+{来|き}て', 'come with me'), P('{静|しず}かにして', 'be quiet')] },
    g => [g.who.jp + 'に', g.deed.jp + '+ほしいです'], g => `I want ${g.who.en} to ${g.deed.en}.`);
  shape('n3-you-ni-iu-you-ni-tanomu', { who: WHO, deed: [P('{早|はや}く+{帰|かえ}る', 'come home early'), P('{電話|でんわ}する', 'phone'), P('{窓|まど}を+{閉|し}める', 'shut the window'), P('{静|しず}かにする', 'be quiet')] },
    g => [g.who.jp + 'に', g.deed.jp + '+ように', '{頼|たの}みました'], g => `I asked ${g.who.en} to ${g.deed.en}.`);
  fixed('n4-tagaru', [
    ['{弟|おとうと}は+{外|そと}で{遊|あそ}びたがって+います', 'My younger brother is eager to play outside'],
    ['{妹|いもうと}は+{新|あたら}しい{靴|くつ}を{買|か}いたがって+います', 'My younger sister is eager to buy new shoes'],
    ['{子供|こども}は+{帰|かえ}りたがって+います', 'The child is eager to go home'],
    ['{友達|ともだち}は+{旅行|りょこう}に{行|い}きたがって+います', 'My friend is eager to go on a trip'],
    ['{母|はは}は+{私|わたし}の{話|はなし}を{聞|き}きたがって+います', 'My mother is eager to hear my story'],
  ]);
  shape('n3-te-tamaranai', { feel: [P('うれしくて', 'happy'), P('{眠|ねむ}くて', 'sleepy'), P('{暑|あつ}くて', 'hot'), P('{寂|さび}しくて', 'lonely')], when: [P('{今日|きょう}は', 'today'), P('{朝|あさ}から', 'since this morning')] },
    g => [g.when.jp, g.feel.jp, 'たまりません'], g => `I have been unbearably ${g.feel.en} ${g.when.en}.`);
  shape('n3-te-shou-ga-nai-te-shikata-ga-nai', { want: [P('{家族|かぞく}に{会|あ}いたくて', 'to see my family'), P('すしが{食|た}べたくて', 'for some sushi'), P('{海|うみ}へ{行|い}きたくて', 'to go to the sea'), P('{結果|けっか}が{気|き}になって', 'to know the result')], when: [{ ...P('', ''), none: true }, P('{最近|さいきん}', ' lately')] },
    g => [g.when.jp || null, g.want.jp, 'しかたが+ありません'].filter(Boolean), g => `I have been dying ${g.want.en}${g.when.en}.`);
  shape('n2-te-naranai', { feel: [P('{心配|しんぱい}で', 'worried'), P('{残念|ざんねん}で', 'disappointed'), P('{不思議|ふしぎ}で', 'puzzled')], about: [P('{試験|しけん}の{結果|けっか}が', 'the exam result'), P('{弟|おとうと}のことが', 'my brother'), P('あの{話|はなし}が', 'that story')] },
    g => [g.about.jp, g.feel.jp, 'なりません'], g => `I can’t help being ${g.feel.en} about ${g.about.en}.`);
  shape('n1-te-yamanai', { who: WHO, what: [P('{幸|しあわ}せを', 'happiness'), P('{成功|せいこう}を', 'success'), P('{健康|けんこう}を', 'good health')] },
    g => [g.who.jp + 'の', g.what.jp, '{願|ねが}って+やみません'], g => `I sincerely wish ${g.who.en} ${g.what.en}.`);
  shape('n1-nari', { did: [P('うちに{帰|かえ}る', 'got home'), P('ソファに{座|すわ}る', 'sat down on the sofa'), P('{本|ほん}を{開|ひら}く', 'opened the book')], who: [P('{父|ちち}は', 'my father'), P('{弟|おとうと}は', 'my younger brother'), P('{妹|いもうと}は', 'my younger sister')] },
    g => [g.who.jp, g.did.jp + 'なり、', '{寝|ね}てしまいました'], g => `The moment ${g.who.en} ${g.did.en}, sleep took over.`);
  shape('n1-nari-ni-nari-no', { who: [Q('{私|わたし}', 'I', 'my'), Q('{弟|おとうと}', 'my brother', 'his'), Q('{子供|こども}', 'the child', 'their')], did: [P('{考|かんが}えました', 'thought it over'), P('がんばりました', 'made an effort'), P('{準備|じゅんび}しました', 'got ready')] },
    g => [g.who.jp + 'は', g.who.jp + 'なりに', g.did.jp], g => `${g.who.en} ${g.did.en}, in ${g.who.other} own way.`);
  shape('n1-n-bakari', { like: [P('{泣|な}き{出|だ}さんばかりの', 'about to burst into tears'), P('{飛|と}び{上|あ}がらんばかりの', 'ready to jump for joy')], who: WHO },
    g => [g.who.jp + 'は', g.like.jp, '{顔|かお}でした'], g => `${g.who.en} looked ${g.like.en}.`);

  return frames;
}
