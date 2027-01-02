// The words the sentence composer may use, each with the English it needs, and which of them
// make sense together. A word is only ever used once the learner has met it in the course.
// `ids` are course words (kanji spelling first); {my} in English becomes "my" or "your".
//
// The later words are here so that composing keeps up with the learner. A verb and the things it
// is done to must make sense together in every sentence pattern that takes them, so check the
// composed sentences after adding either.

const W = (ids, en, more) => ({ ids: ids.split('|'), key: ids, en, ...more });

// gen: how a thing is spoken of in general ("I don't read books much"). mass: whether one can
// have "too much" or "too many" of it.
const plural = en => en.replace(/^(a|an) (.+)$/, (_, a, x) => (/[^aeiou]y$/.test(x) ? x.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/.test(x) ? x + 'es' : x + 's'));
const N = (ids, en, more) => W(ids, en, { gen: plural(en), ...more });
const much = (ids, en, more) => N(ids, en, { mass: 'much', ...more });
const many = (ids, en, more) => N(ids, en, { mass: 'many', ...more });
const mine = (ids, en, more) => N(ids, `{my} ${en}`, { own: true, ...more });

const letter = N('てがみ', 'a letter');
const postcard = N('葉書', 'a postcard');
const book = N('ほん', 'a book');
const documents = N('書類', 'the documents');
const present = N('プレゼント', 'a present');
const souvenir = N('お土産', 'a souvenir');
const umbrella = N('傘', 'an umbrella');
const camera = N('カメラ', 'a camera');
const dictionary = N('辞典', 'a dictionary');
const clothes = many('服', 'clothes');
const flowers = many('はな', 'flowers');
const sweets = many('お菓子', 'sweets');
const salad = much('サラダ', 'salad');
const sandwich = N('サンドイッチ', 'a sandwich');
const cake = N('ケーキ', 'cake', { gen: 'cake', mass: 'much' });
const wholeCake = N('ケーキ', 'a cake', { gen: 'cakes' });
const bread = much('パン', 'bread');
const curry = much('カレー', 'curry');

const friend = mine('友達|ともだち', 'friend');
const teacher = N('先生|せんせい', 'the teacher');
const mother = N('母', 'my mother', { own: true });
const father = N('父', 'my father', { own: true });
const senior = mine('先輩', 'senior');
const bestFriend = mine('親友', 'best friend');
const colleague = mine('同僚', 'colleague');
const brother = mine('弟', 'younger brother');
const sister = mine('妹', 'younger sister');

const LANGUAGES = [W('日本語', 'Japanese', { mass: 'much' }), W('英語', 'English', { mass: 'much' })];
const SUBJECTS = [
  W('漢字', 'kanji', { mass: 'much' }), W('文法', 'grammar', { mass: 'much' }), W('数学', 'maths', { mass: 'much' }), W('歴史', 'history', { mass: 'much' }), W('科学', 'science', { mass: 'much' }), W('経済', 'economics', { mass: 'much' }),
  W('法律', 'law', { mass: 'much' }), W('文学', 'literature', { mass: 'much' }), W('地理', 'geography', { mass: 'much' }), W('医学', 'medicine', { mass: 'much' }), W('政治', 'politics', { mass: 'much' }), W('化学', 'chemistry', { mass: 'much' }), W('物理', 'physics', { mass: 'much' }), W('哲学', 'philosophy', { mass: 'much' }),
];

// outdoor: not done or seen at home. away: nor at a hotel or an inn. inside: at home or nowhere
// in particular. small: a matter of seconds, so never what an evening is spent on.
export const NOUNS = {
  food: [much('すし', 'sushi'), bread, much('ラーメン', 'ramen'), curry, much('ピザ', 'pizza'), cake, much('にく', 'meat'), much('さかな', 'fish'), many('やさい', 'vegetables'), many('たまご', 'eggs'), much('そば', 'soba'), much('てんぷら', 'tempura'), much('果物', 'fruit'), much('チョコレート', 'chocolate'), much('メロン', 'melon'), many('もも', 'peaches'), many('えび', 'prawns'), many('トマト', 'tomatoes'), much('ハム', 'ham'),
    sandwich, salad, much('ステーキ', 'steak'), sweets, N('お弁当', 'a packed lunch', { gen: 'packed lunches' }), much('豚肉', 'pork'), much('牛肉', 'beef'), much('鶏肉', 'chicken'), many('ぶどう', 'grapes'), much('アイスクリーム', 'ice cream'), much('チーズ', 'cheese'), many('豆', 'beans'),
    W('朝ご飯', 'breakfast', { meal: 'morning' }), W('昼ご飯', 'lunch', { meal: 'noon' }), W('晩ご飯', 'dinner', { meal: 'evening' })],
  drink: [much('みず', 'water'), much('おちゃ', 'green tea'), much('コーヒー', 'coffee'), much('ぎゅうにゅう|ミルク', 'milk'), much('ジュース', 'juice'), much('ビール', 'beer', { adult: true }), much('ワイン', 'wine', { adult: true }), much('紅茶', 'black tea'), much('ココア', 'cocoa'), much('ウイスキー', 'whisky', { adult: true })],
  reading: [book, N('新聞', 'the newspaper'), N('ざっし', 'a magazine'), letter, N('小説', 'a novel'), N('漫画', 'a comic'), N('記事', 'an article'), N('論文', 'a paper'), postcard, N('詩', 'a poem'), N('物語', 'a story'), documents, N('教科書', 'the textbook')],
  writing: [letter, mine('なまえ', 'name', { small: true }), mine('住所', 'address', { small: true }), mine('日記', 'diary'), N('作文', 'a composition'), N('レポート', 'a report'), N('論文', 'a paper'), N('小説', 'a novel'), postcard, N('詩', 'a poem'), N('記事', 'an article')],
  watching: [N('映画', 'a film'), much('テレビ', 'TV'), many('写真|しゃしん', 'photos', { look: true }), N('絵', 'the picture', { look: true, gen: 'pictures' }), much('サッカー', 'football'),
    N('番組', 'a programme'), N('ドラマ', 'a drama'), N('試合', 'the match', { gen: 'matches' }), N('芝居', 'a play', { outdoor: true, away: true }), N('ビデオ', 'a video'), N('花火', 'the fireworks', { gen: 'fireworks', outdoor: true }), N('景色', 'the view', { look: true, gen: 'the scenery', outdoor: true }), N('絵画', 'the paintings', { look: true, gen: 'paintings', outdoor: true, away: true })],
  sound: [much('音楽', 'music'), many('歌|うた', 'songs'), N('ニュース', 'the news'), N('放送', 'the broadcast', { gen: 'broadcasts' }), N('講義', 'a lecture'), N('講演', 'a talk'), much('クラシック', 'classical music')],
  language: LANGUAGES,
  study: [...LANGUAGES, ...SUBJECTS],
  song: [N('歌|うた', 'a song')],
  photo: [N('写真|しゃしん', 'a photo')],
  tool: [N('じしょ', 'a dictionary'), N('ペン', 'a pen'), N('コンピューター', 'a computer'), N('はし', 'chopsticks'), N('えんぴつ', 'a pencil'), camera,
    N('パソコン', 'a computer'), N('道具', 'the tools', { gen: 'tools' }), N('ナイフ', 'a knife', { gen: 'knives' }), N('スプーン', 'a spoon'), N('鏡', 'a mirror'), N('はさみ', 'scissors'), N('万年筆', 'a fountain pen'), N('ボールペン', 'a ballpoint pen'), N('タオル', 'a towel')],
  showable: [N('写真|しゃしん', 'the photo', { gen: 'photos' }), mine('切符|きっぷ', 'ticket'), N('絵', 'the picture', { gen: 'pictures' }), mine('パスポート', 'passport')],
  openable: [N('ドア', 'the door', { gen: 'doors' }), N('まど', 'the window', { gen: 'windows' }), N('引き出し', 'the drawer', { gen: 'drawers' }), N('カーテン', 'the curtains', { gen: 'curtains' }), N('門', 'the gate', { gen: 'gates' })],
  clothes: [N('シャツ', 'a shirt'), N('セーター', 'a sweater'), N('コート', 'a coat'), N('上着', 'a jacket'), N('着物', 'a kimono'), N('背広', 'a business suit'), N('スーツ', 'a suit'), N('ドレス', 'a dress')],
  legwear: [many('ズボン', 'trousers'), N('スカート', 'a skirt'), many('靴下', 'socks'), many('スリッパ', 'slippers'), many('サンダル', 'sandals'), many('ジーンズ', 'jeans'), many('くつ', 'shoes')],
  removable: [mine('コート', 'coat'), mine('上着', 'jacket'), mine('靴下', 'socks'), mine('くつ', 'shoes'), mine('セーター', 'sweater')],
  belongings: [mine('傘', 'umbrella'), mine('かぎ', 'key'), mine('財布', 'wallet'), mine('かばん', 'bag'), mine('パスポート', 'passport'), mine('切符|きっぷ', 'ticket'), mine('眼鏡', 'glasses'), mine('手袋', 'gloves'), mine('荷物', 'luggage'), mine('宿題', 'homework'), mine('お弁当', 'packed lunch')],
  instrument: [N('ギター', 'the guitar', { gen: 'the guitar' }), N('ピアノ', 'the piano', { gen: 'the piano' })],
  sport: [much('テニス', 'tennis', { outdoor: true }), much('サッカー', 'football', { outdoor: true }), many('ゲーム', 'games', { inside: true })],
  goods: [many('ほん', 'books'), bread, flowers, many('やさい', 'vegetables'), much('果物', 'fruit'), many('お土産', 'souvenirs'), many('おもちゃ', 'toys'), many('人形', 'dolls'), many('きって', 'stamps'), much('家具', 'furniture')],
  shopping: [bread, book, flowers, many('やさい', 'vegetables'), much('果物', 'fruit'), souvenir, N('おもちゃ', 'a toy'), N('人形', 'a doll'), many('きって', 'stamps'), present, clothes, umbrella, N('時計', 'a watch'), N('パソコン', 'a computer'), much('家具', 'furniture'), N('指輪', 'a ring'), N('花瓶', 'a vase'), much('アクセサリー', 'jewellery'), N('ステレオ', 'a stereo'), dictionary, camera],
  someone: [friend, teacher, mother, father, senior, bestFriend, colleague, brother, sister],
  friendly: [friend, teacher, senior, bestFriend, colleague],
  praisable: [brother, sister, N('生徒', 'the pupil'), N('子供|子ども', 'the child', { gen: 'children' })],
  welcomable: [N('客', 'the guests', { gen: 'guests' }), friend, mother, father],
  words: [N('言葉', 'the words', { gen: 'words' }), N('歌|うた', 'the song', { gen: 'songs' }), N('なまえ', 'the name', { gen: 'names' }), N('漢字', 'the kanji', { gen: 'kanji' }), N('番号', 'the number', { gen: 'numbers' })],
  taxi: [N('タクシー', 'a taxi')],
  dish: [N('料理', 'a meal'), curry, salad, sandwich, N('お弁当', 'a packed lunch', { gen: 'packed lunches' }), sweets, wholeCake, much('すし', 'sushi'), much('てんぷら', 'tempura'), W('朝ご飯', 'breakfast', { meal: 'morning' }), W('晩ご飯', 'dinner', { meal: 'evening' })],
  baked: [bread, wholeCake],
  washable: [many('お皿', 'the dishes', { gen: 'dishes' }), many('服', 'the clothes', { gen: 'clothes' }), N('くるま|車', 'the car', { gen: 'cars' }), many('靴下', 'the socks', { gen: 'socks' }), many('タオル', 'the towels', { gen: 'towels' }), mine('髪', 'hair')],
  tidyable: [mine('部屋', 'room'), N('机', 'the desk', { gen: 'desks' }), N('本棚', 'the bookshelf', { gen: 'bookshelves' }), N('台所', 'the kitchen'), N('引き出し', 'the drawer', { gen: 'drawers' })],
  polishable: [mine('くつ', 'shoes'), N('鏡', 'the mirror', { gen: 'mirrors' })],
  fixable: [N('自転車|じてんしゃ', 'the bicycle', { gen: 'bicycles' }), N('時計', 'the clock', { gen: 'clocks' }), N('テレビ', 'the TV', { gen: 'TVs' }), N('机', 'the desk', { gen: 'desks' }), N('くるま|車', 'the car', { gen: 'cars' }), N('おもちゃ', 'the toy', { gen: 'toys' })],
  lookup: [N('意味', 'the meaning', { gen: 'meanings' }), N('言葉', 'the word', { gen: 'words' }), N('番号', 'the number', { gen: 'numbers' }), N('住所', 'the address', { gen: 'addresses' }), N('歴史', 'the history', { gen: 'history' }), N('原因', 'the cause', { gen: 'causes' })],
  collectable: [many('きって', 'stamps'), many('石', 'stones'), many('絵', 'pictures'), many('人形', 'dolls'), many('葉書', 'postcards')],
  choosable: [present, souvenir, clothes, book, wholeCake, flowers],
  borrowable: [book, dictionary, umbrella, N('自転車|じてんしゃ', 'a bicycle'), camera, N('漫画', 'a comic'), N('小説', 'a novel')],
  returnable: [N('ほん', 'the book', { gen: 'books' }), N('辞典', 'the dictionary', { gen: 'dictionaries' }), N('傘', 'the umbrella', { gen: 'umbrellas' }), N('自転車|じてんしゃ', 'the bicycle', { gen: 'bicycles' }), N('カメラ', 'the camera', { gen: 'cameras' }), N('漫画', 'the comic', { gen: 'comics' }), N('小説', 'the novel', { gen: 'novels' })],
  handover: [N('てがみ', 'the letter', { gen: 'letters' }), documents, N('プレゼント', 'the present', { gen: 'presents' }), N('切符|きっぷ', 'the ticket', { gen: 'tickets' })],
  carryable: [N('荷物', 'the luggage', { gen: 'luggage' }), N('箱', 'the box', { gen: 'boxes' }), many('いす|椅子', 'the chairs', { gen: 'chairs' }), N('机', 'the desk', { gen: 'desks' })],
  deliverable: [N('荷物', 'the parcel', { gen: 'parcels' }), N('てがみ', 'the letter', { gen: 'letters' }), documents, N('プレゼント', 'the present', { gen: 'presents' }), many('お土産', 'the souvenirs', { gen: 'souvenirs' })],
  sendable: [letter, postcard, N('荷物', 'a parcel'), many('写真|しゃしん', 'photos')],
  postable: [letter, postcard],
  pickup: [N('石', 'a stone'), much('ごみ', 'litter'), N('葉', 'a leaf', { gen: 'leaves' }), N('財布', 'a wallet')],
  trash: [much('ごみ', 'the rubbish', { gen: 'rubbish' }), N('ざっし', 'a magazine')],
  lesson: [N('ピアノ', 'the piano', { gen: 'the piano' }), N('ギター', 'the guitar', { gen: 'the guitar' }), ...LANGUAGES, N('料理', 'cooking'), N('水泳', 'swimming'), N('柔道', 'judo'), N('踊り', 'dancing', { gen: 'dancing' })],
  orderable: [N('コーヒー', 'a coffee'), N('ジュース', 'a juice'), N('紅茶', 'a black tea'), much('ステーキ', 'steak'), salad, sandwich, much('ラーメン', 'ramen'), curry],
  enjoyable: [N('料理', 'the food', { gen: 'food' }), much('音楽', 'music'), N('旅行', 'the trip', { gen: 'travel' }), N('景色', 'the view', { gen: 'the scenery' }), N('花火', 'the fireworks', { gen: 'fireworks' }), N('釣り|釣', 'fishing', { gen: 'fishing' })],
  ponder: [N('問題', 'the problem', { gen: 'problems' }), N('意味', 'the meaning', { gen: 'meanings' }), N('理由', 'the reason', { gen: 'reasons' }), N('方法', 'the method', { gen: 'methods' }), mine('将来', 'future')],
  growable: [flowers, many('やさい', 'vegetables')],
  plantable: [flowers, N('き', 'a tree')],
  wrappable: [N('プレゼント', 'the present', { gen: 'presents' }), N('お土産', 'the souvenir', { gen: 'souvenirs' }), N('お弁当', 'the packed lunch', { gen: 'packed lunches' })],
  arrangeable: [many('いす|椅子', 'the chairs', { gen: 'chairs' }), many('ほん', 'the books', { gen: 'books' }), many('お皿', 'the plates', { gen: 'plates' })],
};

const she = { they: 'she' };
const he = { they: 'he' };
export const PEOPLE = [W('友達|ともだち', 'my friend'), W('母', 'my mother', she), W('父', 'my father', he), W('弟', 'my younger brother', he), W('妹', 'my younger sister', she), W('先生|せんせい', 'the teacher'), W('あに', 'my older brother', he), W('あね', 'my older sister', she),
  W('先輩', 'my senior'), W('親友', 'my best friend'), W('同僚', 'my colleague'), W('恋人', 'my partner'), W('夫', 'my husband', he), W('妻', 'my wife', she), W('息子', 'my son', he), W('娘', 'my daughter', she), W('社長', 'the company president'), W('部長', 'the department head'), W('課長', 'the section manager')];

const P = (ids, name, at, to, more) => W(ids, name, { at: at ?? `at ${name}`, to: to ?? `to ${name}`, ...more });
// walk: inside a building or beside the house, so nobody takes a train there.
const inside = { walk: true };
export const PLACES = {
  home: P('うち', 'home', 'at home', 'home'),
  library: P('図書館', 'the library'),
  school: P('学校|がっこう', 'school'),
  office: P('会社|かいしゃ', 'the office'),
  restaurant: P('レストラン', 'a restaurant'),
  cafe: P('喫茶店|カフェ', 'a café'),
  park: P('公園', 'the park'),
  sea: P('海|うみ', 'the sea'),
  mountain: P('やま', 'the mountains', 'in the mountains'),
  room: P('部屋', 'the room', 'in the room'),
  hotel: P('ホテル', 'the hotel'),
  store: P('デパート', 'the department store'),
  cinema: P('映画館', 'the cinema'),
  station: P('駅|えき', 'the station'),
  university: P('大学', 'university'),
  post: P('郵便局', 'the post office'),
  bank: P('ぎんこう', 'the bank'),
  hospital: P('病院|びょういん', 'the hospital'),
  museum: P('美術館', 'the art museum'),
  temple: P('お寺|てら', 'the temple'),
  garden: P('庭', 'the garden', 'in the garden', 'into the garden', inside),
  canteen: P('食堂', 'the dining hall', 'in the dining hall', 'to the dining hall', inside),
  classroom: P('教室', 'the classroom', 'in the classroom', 'to the classroom', inside),
  lab: P('研究室', 'the lab', 'in the lab', 'to the lab', inside),
  meeting: P('会議室', 'the meeting room', 'in the meeting room', 'to the meeting room', inside),
  rooftop: P('屋上', 'the roof', 'on the roof', 'up to the roof', inside),
  inn: P('旅館', 'the inn'),
  shrine: P('神社', 'the shrine'),
  zoo: P('動物園', 'the zoo'),
  lake: P('湖', 'the lake'),
  forest: P('森', 'the forest', 'in the forest', 'into the forest'),
  coast: P('海岸', 'the coast', 'on the coast'),
  harbour: P('港', 'the harbour'),
  history: P('博物館', 'the museum'),
  airport: P('空港', 'the airport'),
  market: P('市場', 'the market'),
  spa: P('温泉', 'the hot springs', undefined, undefined, { far: true }),
  country: P('田舎', 'the countryside', 'in the countryside', 'to the countryside', { far: true }),
  kyoto: P('京都', 'Kyoto', 'in Kyoto', 'to Kyoto', { city: true, far: true }),
  tokyo: P('東京|とうきょう', 'Tokyo', 'in Tokyo', 'to Tokyo', { city: true, far: true }),
  japan: P('にほん', 'Japan', 'in Japan', 'to Japan', { city: true, far: true, abroad: true }),
  france: P('フランス', 'France', 'in France', 'to France', { city: true, far: true, abroad: true }),
  italy: P('イタリア', 'Italy', 'in Italy', 'to Italy', { city: true, far: true, abroad: true }),
  america: P('アメリカ', 'America', 'in America', 'to America', { city: true, far: true, abroad: true }),
  china: P('ちゅうごく', 'China', 'in China', 'to China', { city: true, far: true, abroad: true }),
  germany: P('ドイツ', 'Germany', 'in Germany', 'to Germany', { city: true, far: true, abroad: true }),
};

// long: only worth taking for somewhere far off.
export const TRANSPORT = [W('バス', 'by bus'), W('電車|でんしゃ', 'by train'), W('自転車|じてんしゃ', 'by bicycle', { near: true }), W('タクシー', 'by taxi', { near: true }), W('地下鉄', 'by underground', { near: true }), W('くるま|車', 'by car'), W('飛行機', 'by plane', { far: true }), W('船', 'by boat', { far: true }), W('歩いて', 'on foot', { near: true, bare: true }),
  W('オートバイ', 'by motorbike'), W('特急', 'by express train', { long: true })];

// when: which tense the time fits. ni: takes に (days). topic: said with は when it is a habit.
export const TIMES = [
  W('昨日', 'yesterday', { when: 'past' }), W('ゆうべ', 'last night', { when: 'past', night: true }), W('先週', 'last week', { when: 'past', wide: true }), W('一昨日', 'the day before yesterday', { when: 'past' }),
  W('明日|あした', 'tomorrow', { when: 'future' }), W('来週', 'next week', { when: 'future', wide: true }), W('週末', 'this weekend', { when: 'future' }),
  W('まいにち', 'every day', { when: 'habit' }), W('毎朝', 'every morning', { when: 'habit', morning: true }), W('日曜日', 'on Sundays', { when: 'habit', topic: true }),
  W('去年', 'last year', { when: 'past', big: true }), W('来年', 'next year', { when: 'future', big: true }),
  W('今朝', 'this morning', { when: 'past', morning: true }), W('さっき', 'a little while ago', { when: 'past' }), W('このあいだ', 'the other day', { when: 'past' }), W('先月', 'last month', { when: 'past', wide: true }),
  W('今夜', 'tonight', { when: 'future', night: true }), W('あさって', 'the day after tomorrow', { when: 'future' }), W('来月', 'next month', { when: 'future', wide: true }),
  W('毎晩', 'every night', { when: 'habit', night: true }), W('毎週', 'every week', { when: 'habit', wide: true }),
];

// en: present, he-form, past, -ing, past participle. obj: what it takes. at: where it makes sense.
// tags say which sentence patterns the verb suits: act = an ordinary thing one chooses to do,
// offer = something one may offer to do for another, duty = something one may have to do.
const V = (ids, en, more) => W(ids, en, more);
const ANYWHERE = ['home', 'restaurant', 'cafe', 'park', 'school', 'sea', 'canteen', 'garden', 'inn', 'rooftop'];
export const VERBS = {
  eat: V('食べる|たべる', ['eat', 'eats', 'ate', 'eating', 'eaten'], { obj: 'food', at: ANYWHERE, tags: 'act' }),
  drink: V('のむ', ['drink', 'drinks', 'drank', 'drinking', 'drunk'], { obj: 'drink', at: ANYWHERE, tags: 'act' }),
  read: V('読む|よむ', ['read', 'reads', 'read', 'reading', 'read'], { obj: 'reading', at: ['home', 'library', 'cafe', 'park', 'room', 'garden', 'inn', 'classroom'], tags: 'act offer duty' }),
  write: V('書く', ['write', 'writes', 'wrote', 'writing', 'written'], { obj: 'writing', at: ['home', 'library', 'cafe', 'room', 'school', 'classroom'], tags: 'act offer duty' }),
  watch: V('見る|みる', ['watch', 'watches', 'watched', 'watching', 'watched'], { obj: 'watching', at: ['home', 'room', 'hotel', 'inn'], tags: 'act' }),
  listen: V('聞く', ['listen to', 'listens to', 'listened to', 'listening to', 'listened to'], { obj: 'sound', at: ['home', 'room', 'cafe', 'park', 'garden'], tags: 'act' }),
  speak: V('話す', ['speak', 'speaks', 'spoke', 'speaking', 'spoken'], { obj: 'language', at: ['school', 'university', 'office', 'home', 'classroom', 'meeting'], tags: 'act duty' }),
  study: V('勉強する', ['study', 'studies', 'studied', 'studying', 'studied'], { obj: 'study', at: ['school', 'university', 'library', 'home', 'cafe', 'classroom', 'lab'], tags: 'act duty' }),
  teach: V('教える', ['teach', 'teaches', 'taught', 'teaching', 'taught'], { obj: 'study', at: ['school', 'university', 'home', 'classroom'], tags: 'act offer duty' }),
  sing: V('歌う', ['sing', 'sings', 'sang', 'singing', 'sung'], { obj: 'song', at: ['room', 'park', 'home', 'garden'], tags: 'act offer' }),
  photo: V('撮る', ['take', 'takes', 'took', 'taking', 'taken'], { obj: 'photo', at: ['park', 'sea', 'mountain', 'temple', 'kyoto', 'shrine', 'zoo', 'lake', 'forest', 'coast', 'harbour'], tags: 'act offer' }),
  use: V('使う', ['use', 'uses', 'used', 'using', 'used'], { obj: 'tool', at: ['home'] }),
  show: V('見せる', ['show', 'shows', 'showed', 'showing', 'shown'], { obj: 'showable', at: ['school', 'home', 'station', 'airport'] }),
  open: V('開ける', ['open', 'opens', 'opened', 'opening', 'opened'], { obj: 'openable', at: [], tags: 'offer' }),
  close: V('閉める', ['close', 'closes', 'closed', 'closing', 'closed'], { obj: 'openable', at: [], tags: 'offer' }),
  wear: V('着る', ['put on', 'puts on', 'put on', 'putting on', 'put on'], { obj: 'clothes', at: ['home', 'room'], worn: true }),
  forget: V('忘れる', ['forget', 'forgets', 'forgot', 'forgetting', 'forgotten'], { obj: 'belongings', at: ['station', 'cafe', 'library', 'office'] }),
  instrument: V('ひく', ['play', 'plays', 'played', 'playing', 'played'], { obj: 'instrument', at: ['home', 'room', 'school'], tags: 'act' }),
  sport: V('する', ['play', 'plays', 'played', 'playing', 'played'], { obj: 'sport', at: ['park', 'school', 'home'], tags: 'act' }),
  sell: V('売る', ['sell', 'sells', 'sold', 'selling', 'sold'], { obj: 'goods', at: ['store', 'market'] }),
  wait: V('待つ', ['wait for', 'waits for', 'waited for', 'waiting for', 'waited for'], { obj: 'someone', at: ['station', 'cafe', 'park', 'school', 'airport'] }),
  help: V('手伝う', ['help', 'helps', 'helped', 'helping', 'helped'], { obj: 'someone', at: ['home', 'school', 'office'] }),
  call: V('呼ぶ', ['call', 'calls', 'called', 'calling', 'called'], { obj: 'taxi', at: ['hotel', 'station', 'restaurant', 'inn'] }),
  memorise: V('覚える', ['memorise', 'memorises', 'memorised', 'memorising', 'memorised'], { obj: 'words', at: ['school', 'library', 'home'], tags: 'act duty' }),
  // Learnt from the third stage on.
  buy: V('買う', ['buy', 'buys', 'bought', 'buying', 'bought'], { obj: 'shopping', at: ['store', 'market'], tags: 'act duty' }),
  make: V('作る', ['make', 'makes', 'made', 'making', 'made'], { obj: 'dish', at: ['home'], tags: 'act offer duty' }),
  bake: V('焼く', ['bake', 'bakes', 'baked', 'baking', 'baked'], { obj: 'baked', at: ['home'], tags: 'act offer' }),
  wash: V('洗う', ['wash', 'washes', 'washed', 'washing', 'washed'], { obj: 'washable', at: ['home'], tags: 'act offer duty' }),
  tidy: V('片付ける', ['tidy', 'tidies', 'tidied', 'tidying', 'tidied'], { obj: 'tidyable', at: [], tags: 'act offer duty' }),
  polish: V('磨く', ['polish', 'polishes', 'polished', 'polishing', 'polished'], { obj: 'polishable', at: ['home'], tags: 'act duty' }),
  fix: V('直す', ['repair', 'repairs', 'repaired', 'repairing', 'repaired'], { obj: 'fixable', at: ['home'], tags: 'act offer duty' }),
  lookup: V('調べる', ['look up', 'looks up', 'looked up', 'looking up', 'looked up'], { obj: 'lookup', at: ['library', 'school', 'home', 'office', 'university'], tags: 'act offer duty' }),
  collect: V('集める', ['collect', 'collects', 'collected', 'collecting', 'collected'], { obj: 'collectable', at: [] }),
  choose: V('選ぶ', ['choose', 'chooses', 'chose', 'choosing', 'chosen'], { obj: 'choosable', at: ['store'], tags: 'act offer' }),
  borrow: V('借りる', ['borrow', 'borrows', 'borrowed', 'borrowing', 'borrowed'], { obj: 'borrowable', at: [], tags: 'act' }),
  giveback: V('返す', ['return', 'returns', 'returned', 'returning', 'returned'], { obj: 'returnable', at: [], tags: 'act duty' }),
  lend: V('貸す', ['lend', 'lends', 'lent', 'lending', 'lent'], { obj: 'borrowable', at: [], tags: 'act offer' }),
  hand: V('渡す', ['hand over', 'hands over', 'handed over', 'handing over', 'handed over'], { obj: 'handover', at: ['school', 'office', 'station'], tags: 'act duty' }),
  carry: V('運ぶ', ['carry', 'carries', 'carried', 'carrying', 'carried'], { obj: 'carryable', at: ['home', 'office', 'station', 'hotel'], tags: 'act offer' }),
  deliver: V('届ける', ['deliver', 'delivers', 'delivered', 'delivering', 'delivered'], { obj: 'deliverable', at: [], tags: 'act offer duty' }),
  send: V('送る', ['send', 'sends', 'sent', 'sending', 'sent'], { obj: 'sendable', at: [], tags: 'act offer' }),
  post: V('出す', ['post', 'posts', 'posted', 'posting', 'posted'], { obj: 'postable', at: ['post'], tags: 'act duty' }),
  pick: V('拾う', ['pick up', 'picks up', 'picked up', 'picking up', 'picked up'], { obj: 'pickup', at: ['park', 'sea', 'coast', 'forest'], tags: 'act' }),
  throwaway: V('捨てる', ['throw away', 'throws away', 'threw away', 'throwing away', 'thrown away'], { obj: 'trash', at: [], tags: 'act' }),
  learn: V('習う', ['learn', 'learns', 'learnt', 'learning', 'learnt'], { obj: 'lesson', at: ['school'], tags: 'act duty' }),
  studydeep: V('学ぶ', ['study', 'studies', 'studied', 'studying', 'studied'], { obj: 'study', at: ['school', 'university', 'library'], tags: 'act duty' }),
  order: V('頼む', ['order', 'orders', 'ordered', 'ordering', 'ordered'], { obj: 'orderable', at: ['restaurant', 'cafe', 'canteen'], tags: 'act' }),
  enjoy: V('楽しむ', ['enjoy', 'enjoys', 'enjoyed', 'enjoying', 'enjoyed'], { obj: 'enjoyable', at: [] }),
  ponder: V('考える', ['think about', 'thinks about', 'thought about', 'thinking about', 'thought about'], { obj: 'ponder', at: ['home', 'school', 'office', 'cafe'], tags: 'act duty' }),
  grow: V('育てる', ['grow', 'grows', 'grew', 'growing', 'grown'], { obj: 'growable', at: ['home', 'garden'] }),
  plant: V('植える', ['plant', 'plants', 'planted', 'planting', 'planted'], { obj: 'plantable', at: ['park', 'garden'], tags: 'act' }),
  wrap: V('包む', ['wrap', 'wraps', 'wrapped', 'wrapping', 'wrapped'], { obj: 'wrappable', at: ['home'], tags: 'act offer' }),
  arrange: V('並べる', ['set out', 'sets out', 'set out', 'setting out', 'set out'], { obj: 'arrangeable', at: ['home', 'school', 'office', 'classroom'], tags: 'act offer' }),
  legs: V('はく', ['put on', 'puts on', 'put on', 'putting on', 'put on'], { obj: 'legwear', at: ['home', 'room'], worn: true }),
  takeoff: V('脱ぐ', ['take off', 'takes off', 'took off', 'taking off', 'taken off'], { obj: 'removable', at: ['home', 'room'] }),
  welcome: V('迎える', ['welcome', 'welcomes', 'welcomed', 'welcoming', 'welcomed'], { obj: 'welcomable', at: ['station', 'airport'], tags: 'act' }),
  praise: V('ほめる', ['praise', 'praises', 'praised', 'praising', 'praised'], { obj: 'praisable', at: ['school', 'home'], tags: 'act' }),
  invitehome: V('招く', ['invite', 'invites', 'invited', 'inviting', 'invited'], { obj: 'friendly', at: [], tags: 'act' }),
  askout: V('誘う', ['ask along', 'asks along', 'asked along', 'asking along', 'asked along'], { obj: 'friendly', at: ['school', 'office'], tags: 'act' }),
  visit: V('訪ねる', ['visit', 'visits', 'visited', 'visiting', 'visited'], { obj: 'friendly', at: [], tags: 'act' }),
  // Without an object.
  work: V('働く', ['work', 'works', 'worked', 'working', 'worked'], { at: ['office', 'bank', 'post', 'store', 'hospital', 'library', 'school', 'hotel', 'restaurant', 'museum'] }),
  rest: V('休む', ['rest', 'rests', 'rested', 'resting', 'rested'], { at: ['home', 'park', 'cafe', 'room'] }),
  swim: V('泳ぐ', ['swim', 'swims', 'swam', 'swimming', 'swum'], { at: ['sea'] }),
  play: V('遊ぶ', ['play', 'plays', 'played', 'playing', 'played'], { at: ['park', 'home', 'sea'] }),
  sleep: V('寝る', ['go to bed', 'goes to bed', 'went to bed', 'going to bed', 'gone to bed'], { at: [] }),
  getup: V('起きる', ['get up', 'gets up', 'got up', 'getting up', 'got up'], { at: [] }),
  sit: V('座る', ['sit', 'sits', 'sat', 'sitting', 'sat'], { at: [] }),
};

/** Is the verb one of those named, by its key above or as "@tag". */
export const suits = (verb, names) => names.some(k => (k[0] === '@' ? (verb.tags ?? '').split(' ').includes(k.slice(1)) : VERBS[k] === verb));

export const MOTION = {
  go: V('行く', ['go', 'goes', 'went', 'going', 'gone']),
  back: V('帰る', ['go home', 'goes home', 'went home', 'going home', 'gone home']),
  come: V('来る', ['come', 'comes', 'came', 'coming', 'come']),
};

// Verbs that happen to you rather than being done, and deeds nobody should be invited to:
// nobody wants to, or is asked to.
export const HAPPENS = new Set(`
  ある 降る 始まる 終わる わかる 分かる かかる 曇る 閉まる 要る 亡くなる 困る なる 決まる 鳴る 下がる 見つかる
  治る 光る 直る 無くなる 起こる 当たる 至る 凍る 積もる 減る 劣る 腐る 異なる 広がる 捕まる 散る 纏まる 転がる
  溜まる 流行る 固まる 足る 繋がる 載る 余る 映る 刺さる 仕上がる 茂る 静まる 迫る 助かる 濁る 塞がる ぶつかる
  混ざる 儲かる 重なる 湿る 散らかる 突き当たる 伝わる 詰まる 照る 出来上がる 尖る 留まる 挟まる
  深まる 混じる 実る 蘇る 暖まる あてはまる 写る 片寄る 透き通る 反る 引っ掛かる 引っ繰り返る 交ざる 交じる
  はまる 広まる 受かる 備わる 募る 治まる 嵩張る 高まる 鈍る 捗る 盛り上がる 弱まる 改まる 収まる 返る 定まる
  染まる 強まる 遠ざかる 滞る 漏る 弱る ダブる 埋まる 上回る 植わる 納まる 偏る 煙る 差し掛かる 障る 縮まる
  連なる 隔たる 気になる 手に入る 罹る 居る 消える 晴れる 見える 聞こえる 過ぎる 落ちる 壊れる 似る 増える
  足りる 汚れる 倒れる 冷える 焼ける 割れる ぬれる 暮れる 揺れる 折れる 通じる 流れる 切れる 取れる 燃える 溺れる
  欠ける 優れる 生じる 解ける 抜ける 伸びる 震える 満ちる 明ける 売れる 外れる 枯れる 逸れる あふれる しびれる
  冷める 生える 分かれる 売り切れる 崩れる 砕ける こぼれる 錆びる 更ける 恵まれる くたびれる 潰れる 溶ける 破れる
  焦げる 凍える ずれる 縮れる 煮える 延びる 放れる 殖える 染みる 絶える 紛れる 尽きる 途絶える 剥げる 乱れる
  持てる 漏れる 老いる 衰える 帯びる かぶれる 冴える 栄える 聳える 果てる 腫れる ばてる 膨れる 老ける 綻びる
  ぼやける 揉める 涸れる 朽ちる 拗れる 裂ける 差し支える 湿気る 萎びる 廃れる 擦れる 跡切れる とろける 捻じれる
  映える 経る 滅びる 知れる ばれる くれる 疲れる できる 遅れる 飢える 飽きる つづく 続く 鳴く 違う 咲く 吹く
  込む 付く 役に立つ 済む すく 空く 乾く 沸く 似合う 届く 育つ 効く 基づく 経つ 狂う 輝く 浮く 匂う 片付く
  傾く 渇く しぼむ 澄む 建つ 縮む 長引く 響く 膨らむ 湧く 凹む 痛む 成り立つ 及ぶ 霞む 叶う 混む 漂う
  賑わう 役立つ 富む 懐く 軋む 食い違う 病む 歪む 揺らぐ 赤らむ 潤う 嵩む 傷付く 弛む 似通う 滲む 弾む 緩む
  気がつく 気付く 驚く 目立つ
  降り出す 止む 開く 合う 限る 生まれる 乗り遅れる 覚める 目覚める 垂れる 占める 超える 準じる 気に入る あきれる 怯える 切らす
  寝過ごす 無くす 失う 亡くす 懲りる 見掛ける 転じる びっくりする けがする 寝落ちする 含む 増す 整う 揃う 遭う くっつく
  落ち込む 沈む 浮かぶ 点く つく 射す 及ぼす もたらす 損なう 大きくなる 大人になる 生き残る 絡む しくじる 見落とす 見逃す 誤る
  間違う 出くわす 通り掛かる すれちがう 思い込む 沿う 欠く 勝る 群がる つまずく 転ぶ こぼす 焦がす 酔う 釣り合う 溶け込む
  結び付く 照り返す 囀る 伴う 次ぐ 勤まる 物語る まごつく 突っ張る 悔やむ
  死ぬ 殺す 盗む 奪う 轢く 刺す 斬る 撃つ 襲う 犯す さらう 脅す なぐる 欺く 滅ぼす`.trim().split(/\s+/));
export const LOOK = ['look at', 'looks at', 'looked at', 'looking at', 'looked at'];

// Adjectives: how to say it of a thing, and the comparative.
const A = (ids, en, er) => W(ids, en, { er: er ?? `more ${en}` });
export const ADJ = {
  tasty: A('おいしい', 'tasty', 'tastier'), expensive: A('たかい', 'expensive'), cheap: A('やすい', 'cheap', 'cheaper'),
  sweet: A('甘い', 'sweet', 'sweeter'), spicy: A('辛い', 'spicy', 'spicier'), good: A('いい', 'good', 'better'),
  interesting: A('おもしろい', 'interesting'), old: A('ふるい', 'old', 'older'), famous: A('有名', 'famous'),
  quiet: A('静か', 'quiet', 'quieter'), lively: A('にぎやか', 'lively', 'livelier'), useful: A('便利', 'convenient'),
  wide: A('広い', 'spacious', 'more spacious'), narrow: A('狭い', 'cramped'), broad: A('広い', 'wide', 'wider'), slim: A('狭い', 'narrow', 'narrower'), pretty: A('きれい', 'beautiful'),
  bright: A('明るい', 'bright', 'brighter'), dark: A('暗い', 'dark', 'darker'), fast: A('速い', 'fast', 'faster'),
  slow: A('遅い', 'slow', 'slower'), big: A('おおきい', 'big', 'bigger'), small: A('ちいさい', 'small', 'smaller'),
  white: A('しろい', 'white'), black: A('くろい|黒い', 'black'),
  hot: A('暑い|あつい', 'hot', 'hotter'), cold: A('寒い', 'cold', 'colder'), warm: A('暖かい', 'warm', 'warmer'), cool: A('すずしい', 'cool', 'cooler'),
  // Later words.
  new: A('新しい', 'new', 'newer'), long: A('長い', 'long', 'longer'), heavy: A('重い', 'heavy', 'heavier'), light: A('軽い', 'light', 'lighter'),
  dirty: A('汚い', 'dirty', 'dirtier'), sturdy: A('丈夫', 'sturdy', 'sturdier'), splendid: A('りっぱ|立派', 'splendid'), wonderful: A('すばらしい', 'wonderful'),
  rare: A('珍しい', 'unusual'), simple: A('簡単|かんたん', 'simple', 'simpler'), complicated: A('複雑', 'complicated'), difficult: A('難しい', 'difficult'),
  easy: A('易しい', 'easy', 'easier'), deep: A('深い', 'deep', 'deeper'), thick: A('厚い', 'thick', 'thicker'), thin: A('薄い', 'thin', 'thinner'),
  cute: A('かわいい', 'cute', 'cuter'), soft: A('柔らかい', 'soft', 'softer'), chilled: A('冷たい', 'cold', 'colder'), bitter: A('苦い', 'bitter'),
};

// Things that can be described, one of each, with the adjectives that suit them.
const D = (ids, en, adj) => W(ids, en, { adj });
const PRICED = ['tasty', 'expensive', 'cheap'];
const PLACEY = ['quiet', 'lively', 'famous', 'pretty', 'old'];
export const THINGS = [
  D('すし', 'sushi', PRICED), D('ラーメン', 'ramen', [...PRICED, 'spicy']), D('カレー', 'curry', [...PRICED, 'spicy']), D('ピザ', 'pizza', PRICED), D('ケーキ', 'cake', [...PRICED, 'sweet', 'soft']), D('パン', 'bread', [...PRICED, 'sweet', 'soft']),
  D('コーヒー', 'coffee', [...PRICED, 'sweet', 'bitter', 'chilled']), D('ワイン', 'wine', [...PRICED, 'sweet']),
  D('ほん', 'book', ['interesting', 'old', 'good', 'expensive', 'famous', 'new', 'thick', 'thin', 'difficult']), D('映画', 'film', ['interesting', 'old', 'good', 'famous', 'new', 'long', 'wonderful']),
  D('公園', 'park', [...PLACEY, 'wide']), D('町', 'town', PLACEY), D('レストラン', 'restaurant', ['quiet', 'lively', 'famous', 'expensive', 'cheap', 'good', 'new']), D('ホテル', 'hotel', ['quiet', 'famous', 'expensive', 'cheap', 'useful', 'old', 'pretty', 'new', 'splendid']),
  D('部屋', 'room', ['wide', 'narrow', 'bright', 'dark', 'quiet', 'pretty', 'new', 'dirty']), D('くるま|車', 'car', ['fast', 'slow', 'old', 'big', 'small', 'white', 'black', 'expensive', 'new', 'sturdy']),
  D('自転車|じてんしゃ', 'bicycle', ['fast', 'useful', 'old', 'cheap', 'white', 'black', 'new', 'light', 'sturdy']), D('いぬ', 'dog', ['big', 'small', 'white', 'black', 'cute']), D('ねこ', 'cat', ['big', 'small', 'white', 'black', 'cute']),
  D('建物', 'building', ['new', 'old', 'big', 'small', 'pretty', 'splendid', 'famous']), D('時計', 'clock', ['new', 'old', 'expensive', 'cheap', 'pretty', 'heavy', 'rare']),
  D('荷物', 'luggage', ['heavy', 'light', 'big', 'small']), D('コート', 'coat', ['warm', 'new', 'long', 'heavy', 'expensive', 'dirty', 'thick', 'thin']),
  D('橋', 'bridge', ['long', 'old', 'new', 'slim', 'famous', 'sturdy']), D('川', 'river', ['broad', 'slim', 'deep', 'long', 'pretty', 'dirty']),
  D('道', 'road', ['broad', 'slim', 'long', 'dark', 'quiet', 'new']), D('番組', 'programme', ['interesting', 'long', 'good', 'famous', 'new']),
  D('試合', 'match', ['interesting', 'long', 'good', 'wonderful']), D('宿題', 'homework', ['difficult', 'easy', 'interesting']),
  D('問題', 'problem', ['difficult', 'easy', 'complicated', 'interesting']), D('料理', 'dish', [...PRICED, 'spicy', 'rare', 'wonderful']),
  D('湖', 'lake', ['deep', 'pretty', 'quiet', 'famous', 'big']), D('庭', 'garden', ['wide', 'narrow', 'pretty', 'quiet', 'small', 'wonderful']),
  D('辞典', 'dictionary', ['thick', 'heavy', 'useful', 'new', 'old', 'expensive']), D('景色', 'view', ['pretty', 'wonderful', 'famous', 'rare']),
  D('人形', 'doll', ['cute', 'old', 'rare', 'pretty', 'expensive']), D('布団', 'futon', ['warm', 'soft', 'thick', 'light', 'new']),
  D('パソコン', 'computer', ['new', 'old', 'fast', 'slow', 'light', 'expensive']), D('アパート', 'flat', ['new', 'old', 'quiet', 'bright', 'narrow', 'cheap', 'expensive']),
];

// Comparisons that are simply true. The things are in order: the first has most of it, so "more"
// adjectives are said of the earlier one and "less" adjectives of the later one.
export const COMPARE = [
  { more: ['fast'], less: ['slow'], things: [W('飛行機', 'planes'), W('電車|でんしゃ', 'trains'), W('バス', 'buses'), W('自転車|じてんしゃ', 'bicycles')] },
  { more: ['expensive'], less: ['cheap'], things: [W('飛行機', 'planes'), W('バス', 'buses'), W('くるま|車', 'cars'), W('自転車|じてんしゃ', 'bicycles')] },
  { more: ['expensive'], less: ['cheap'], mass: true, things: [W('すし', 'sushi'), W('ピザ', 'pizza'), W('ラーメン', 'ramen'), W('パン', 'bread')] },
  { more: ['big'], less: ['small'], things: [W('象', 'elephants'), W('馬', 'horses'), W('いぬ', 'dogs'), W('ねこ', 'cats'), W('鼠', 'mice')] },
];

// What is also true when the narrower thing is, so it is never offered as a wrong answer to it.
const BROADER = {
  果物: ['もも', 'メロン', 'ぶどう'], にく: ['豚肉', '牛肉', '鶏肉', 'ステーキ', 'ハム'], 音楽: ['クラシック', '歌|うた'],
  ほん: ['小説', '漫画', '教科書', '物語', '辞典', 'じしょ'], 物語: ['小説'], 番組: ['ドラマ', 'ニュース'], テレビ: ['番組', 'ドラマ'], 試合: ['サッカー'], 絵: ['絵画'],
  放送: ['ニュース'], 講演: ['講義'], 講義: ['講演'], お菓子: ['チョコレート', 'ケーキ', 'アイスクリーム'], 科学: ['物理', '化学', '医学'],
  ペン: ['万年筆', 'ボールペン'], おもちゃ: ['人形'], アクセサリー: ['指輪'], プレゼント: ['お土産'],
  料理: ['カレー', 'サラダ', 'サンドイッチ', 'お弁当', 'ケーキ', 'すし', 'てんぷら'],
  まいにち: ['毎朝', '毎晩'], 毎週: ['日曜日'], このあいだ: ['昨日', 'ゆうべ', '一昨日', '先週'], '友達|ともだち': ['親友'],
  動物: ['いぬ', 'ねこ', 'とり'], 建物: ['いえ', 'てら|お寺', 'みせ', 'がっこう|学校', 'ホテル', 'レストラン', '神社', 'えき|駅'], みせ: ['レストラン'],
};
export const alsoTrue = (broad, narrow) => (BROADER[broad] ?? []).includes(narrow);

export const LIKES = [W('いぬ', 'dogs'), W('ねこ', 'cats'), W('とり', 'birds'), W('音楽', 'music'), W('映画', 'films'), W('旅行', 'travelling'), W('料理', 'cooking'), W('テニス', 'tennis'), W('サッカー', 'football'), W('海|うみ', 'the sea'), W('やま', 'the mountains'), W('すし', 'sushi'), W('ラーメン', 'ramen'), W('コーヒー', 'coffee'), W('おちゃ', 'green tea'), W('果物', 'fruit'), W('やさい', 'vegetables'), W('歌|うた', 'songs'), W('絵', 'pictures'), W('ゲーム', 'games'), W('ダンス', 'dancing'),
  W('はな', 'flowers'), W('漫画', 'comics'), W('小説', 'novels'), W('歴史', 'history'), W('温泉', 'hot springs'), W('花火', 'fireworks'), W('動物', 'animals'), W('お祭り', 'festivals'), W('景色', 'beautiful views')];
export const SKILLS = [W('テニス', 'tennis'), W('サッカー', 'football'), W('料理', 'cooking'), W('歌|うた', 'singing'), W('絵', 'drawing'), W('ピアノ', 'the piano'), W('ギター', 'the guitar'), W('日本語', 'Japanese'), W('英語', 'English'), W('ダンス', 'dancing'), W('スキー', 'skiing'),
  W('柔道', 'judo'), W('水泳', 'swimming'), W('運転', 'driving'), W('数学', 'maths')];
export const WANTED = [W('くるま|車', 'a car'), W('カメラ', 'a camera'), W('コンピューター', 'a computer'), W('いぬ', 'a dog'), W('ねこ', 'a cat'), W('じしょ', 'a dictionary'), W('かばん', 'a bag'), W('ぼうし', 'a hat'), W('ギター', 'a guitar'), W('自転車|じてんしゃ', 'a bicycle'), W('セーター', 'a sweater'), W('傘', 'an umbrella'), W('財布', 'a wallet'),
  W('時計', 'a watch'), W('パソコン', 'a computer'), W('辞典', 'a dictionary'), W('コート', 'a coat'), W('手袋', 'gloves'), W('人形', 'a doll'), W('指輪', 'a ring'), W('ステレオ', 'a stereo'), W('オートバイ', 'a motorbike'), W('鏡', 'a mirror'), W('自由', 'freedom')];

// One of each, for "this is a …".
export const OBJECTS = [
  ['ねこ', 'a cat'], ['いぬ', 'a dog'], ['ほん', 'a book'], ['くるま|車', 'a car'], ['いす|椅子', 'a chair'], ['かばん', 'a bag'], ['ぼうし', 'a hat'], ['えんぴつ', 'a pencil'], ['ペン', 'a pen'], ['カメラ', 'a camera'], ['テレビ', 'a TV'], ['ドア', 'a door'], ['まど', 'a window'], ['はな', 'a flower'], ['き', 'a tree'], ['とり', 'a bird'], ['さかな', 'a fish'], ['えき|駅', 'a station'], ['いえ', 'a house'], ['てら|お寺', 'a temple'], ['みせ', 'a shop'], ['がっこう|学校', 'a school'], ['ホテル', 'a hotel'], ['レストラン', 'a restaurant'], ['ノート', 'a notebook'], ['セーター', 'a sweater'], ['シャツ', 'a shirt'], ['てがみ', 'a letter'], ['ざっし', 'a magazine'], ['じしょ', 'a dictionary'], ['きって', 'a stamp'], ['きっぷ|切符', 'a ticket'], ['でんしゃ|電車', 'a train'], ['じてんしゃ|自転車', 'a bicycle'], ['バス', 'a bus'], ['タクシー', 'a taxi'], ['コンピューター', 'a computer'], ['ギター', 'a guitar'], ['ピアノ', 'a piano'], ['アルバム', 'an album'], ['トマト', 'a tomato'], ['レモン', 'a lemon'], ['メロン', 'a melon'], ['たまご', 'an egg'],
  ['時計', 'a clock'], ['花瓶', 'a vase'], ['封筒', 'an envelope'], ['ハンカチ', 'a handkerchief'], ['ナイフ', 'a knife'], ['スプーン', 'a spoon'], ['石', 'a stone'], ['鏡', 'a mirror'], ['人形', 'a doll'], ['おもちゃ', 'a toy'], ['カレンダー', 'a calendar'], ['布団', 'a futon'], ['葉書', 'a postcard'], ['建物', 'a building'], ['橋', 'a bridge'], ['湖', 'a lake'], ['神社', 'a shrine'],
].map(([ids, en]) => W(ids, en));

// Nobody owns these, or not so that one would say so.
export const PUBLIC = new Set(['えき|駅', 'てら|お寺', 'がっこう|学校', 'みせ', 'レストラン', 'ホテル', 'バス', 'でんしゃ|電車', 'タクシー', '建物', '橋', '湖', '神社', 'き', 'まど', 'ドア']);

export const OWNERS = [W('友達|ともだち', 'my friend’s'), W('先生|せんせい', 'the teacher’s'), W('母|おかあさん', 'my mother’s'), W('父|おとうさん', 'my father’s'), W('わたし|私', 'my'), W('先輩', 'my senior’s'), W('社長', 'the company president’s')];
export const POINTERS = [W('これ', 'this'), W('それ', 'that'), W('あれ', 'that over there')];
export const DEMONSTRATIVES = [W('この', 'This'), W('その', 'That'), W('あの', 'That distant')];
export const ORDERS = [W('コーヒー', 'coffee', { one: ['coffee', 'coffees'] }), W('ケーキ', 'cake', { one: ['cake', 'cakes'] }), W('パン', 'bread'), W('ラーメン', 'ramen', { one: ['bowl of ramen', 'bowls of ramen'] }), W('みず', 'water'), W('ジュース', 'juice', { one: ['juice', 'juices'] }), W('ビール', 'beer', { one: ['beer', 'beers'] }), W('きって', 'stamp', { a: 'A stamp' }), W('きっぷ|切符', 'ticket', { a: 'A ticket' }), W('たまご', 'egg', { one: ['egg', 'eggs'] }), W('メロン', 'melon', { one: ['melon', 'melons'] }), W('ノート', 'notebook', { one: ['notebook', 'notebooks'] }),
  W('サンドイッチ', 'sandwich', { one: ['sandwich', 'sandwiches'] }), W('サラダ', 'salad', { one: ['salad', 'salads'] }), W('ステーキ', 'steak', { one: ['steak', 'steaks'] })];
export const NUMBERS = [W('ひとつ', 'One', { n: 0 }), W('ふたつ', 'Two', { n: 1 }), W('みっつ', 'Three', { n: 1 })];

export const POSITIONS = [W('上|うえ', 'on'), W('下|した', 'under'), W('前', 'in front of'), W('後ろ', 'behind'), W('隣', 'next to')];
export const LANDMARKS = [W('机', 'the desk'), W('椅子|いす', 'the chair'), W('箱', 'the box'), W('テーブル', 'the table'), W('ドア', 'the door'), W('本棚', 'the bookshelf'), W('ベンチ', 'the bench'), W('冷蔵庫', 'the fridge'), W('ソファー', 'the sofa')];
export const FINDABLE = [W('ほん', 'book'), W('かぎ', 'key'), W('かばん', 'bag'), W('傘', 'umbrella'), W('写真|しゃしん', 'photo'), W('じしょ', 'dictionary'), W('ペン', 'pen'), W('切符|きっぷ', 'ticket'), W('財布', 'wallet'), W('いぬ', 'dog', { alive: true }), W('ねこ', 'cat', { alive: true }), W('子ども', 'child', { alive: true }),
  W('時計', 'clock'), W('指輪', 'ring'), W('人形', 'doll'), W('ハンカチ', 'handkerchief'), W('パスポート', 'passport'), W('葉書', 'postcard')];
