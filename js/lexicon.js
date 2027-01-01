// The words the sentence composer may use, each with the English it needs, and which of them
// make sense together. A word is only ever used once the learner has met it in the course.
// `ids` are course words (kanji spelling first); {my} in English becomes "my" or "your".

const W = (ids, en, more) => ({ ids: ids.split('|'), key: ids, en, ...more });

export const NOUNS = {
  food: [W('すし', 'sushi'), W('パン', 'bread'), W('ラーメン', 'ramen'), W('カレー', 'curry'), W('ピザ', 'pizza'), W('ケーキ', 'cake'), W('にく', 'meat'), W('さかな', 'fish'), W('やさい', 'vegetables'), W('たまご', 'eggs'), W('そば', 'soba'), W('てんぷら', 'tempura'), W('果物', 'fruit'), W('チョコレート', 'chocolate'), W('メロン', 'melon'), W('もも', 'peaches'), W('えび', 'prawns'), W('トマト', 'tomatoes'), W('ハム', 'ham'),
    W('朝ご飯', 'breakfast', { meal: 'morning' }), W('昼ご飯', 'lunch', { meal: 'noon' }), W('晩ご飯', 'dinner', { meal: 'evening' })],
  drink: [W('みず', 'water'), W('おちゃ', 'green tea'), W('コーヒー', 'coffee'), W('ぎゅうにゅう|ミルク', 'milk'), W('ジュース', 'juice'), W('ビール', 'beer'), W('ワイン', 'wine'), W('紅茶', 'black tea'), W('ココア', 'cocoa')],
  reading: [W('ほん', 'a book'), W('新聞', 'the newspaper'), W('ざっし', 'a magazine'), W('てがみ', 'a letter')],
  writing: [W('てがみ', 'a letter'), W('なまえ', '{my} name', { own: true })],
  watching: [W('映画', 'a film'), W('テレビ', 'TV'), W('写真|しゃしん', 'photos', { look: true }), W('絵', 'the picture', { look: true }), W('サッカー', 'football')],
  sound: [W('音楽', 'music'), W('歌|うた', 'songs'), W('ニュース', 'the news')],
  language: [W('日本語', 'Japanese'), W('英語', 'English')],
  song: [W('歌|うた', 'a song')],
  photo: [W('写真|しゃしん', 'a photo')],
  tool: [W('じしょ', 'a dictionary'), W('ペン', 'a pen'), W('コンピューター', 'a computer'), W('はし', 'chopsticks'), W('えんぴつ', 'a pencil'), W('カメラ', 'a camera')],
  showable: [W('写真|しゃしん', 'the photo'), W('切符|きっぷ', '{my} ticket', { own: true }), W('絵', 'the picture')],
  openable: [W('ドア', 'the door'), W('まど', 'the window')],
  clothes: [W('シャツ', 'a shirt'), W('セーター', 'a sweater')],
  belongings: [W('傘', '{my} umbrella', { own: true }), W('かぎ', '{my} key', { own: true }), W('財布', '{my} wallet', { own: true }), W('かばん', '{my} bag', { own: true })],
  instrument: [W('ギター', 'the guitar'), W('ピアノ', 'the piano')],
  sport: [W('テニス', 'tennis', { outdoor: true }), W('サッカー', 'football', { outdoor: true }), W('ゲーム', 'games')],
  goods: [W('ほん', 'books'), W('パン', 'bread'), W('はな', 'flowers')],
  someone: [W('友達|ともだち', '{my} friend', { own: true }), W('先生|せんせい', 'the teacher'), W('母', 'my mother', { own: true })],
  words: [W('言葉', 'the words'), W('歌|うた', 'the song'), W('なまえ', 'the name')],
  taxi: [W('タクシー', 'a taxi')],
};

const she = { they: 'she' };
const he = { they: 'he' };
export const PEOPLE = [W('友達|ともだち', 'my friend'), W('母', 'my mother', she), W('父', 'my father', he), W('弟', 'my younger brother', he), W('妹', 'my younger sister', she), W('先生|せんせい', 'the teacher'), W('あに', 'my older brother', he), W('あね', 'my older sister', she)];

const P = (ids, name, at, to, more) => W(ids, name, { at: at ?? `at ${name}`, to: to ?? `to ${name}`, ...more });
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
  room: P('部屋', 'my room', 'in my room'),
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
  kyoto: P('京都', 'Kyoto', 'in Kyoto', 'to Kyoto', { city: true, far: true }),
  tokyo: P('東京|とうきょう', 'Tokyo', 'in Tokyo', 'to Tokyo', { city: true, far: true }),
  japan: P('にほん', 'Japan', 'in Japan', 'to Japan', { city: true, far: true, abroad: true }),
  france: P('フランス', 'France', 'in France', 'to France', { city: true, far: true, abroad: true }),
  italy: P('イタリア', 'Italy', 'in Italy', 'to Italy', { city: true, far: true, abroad: true }),
  america: P('アメリカ', 'America', 'in America', 'to America', { city: true, far: true, abroad: true }),
  china: P('ちゅうごく', 'China', 'in China', 'to China', { city: true, far: true, abroad: true }),
  germany: P('ドイツ', 'Germany', 'in Germany', 'to Germany', { city: true, far: true, abroad: true }),
};

export const TRANSPORT = [W('バス', 'by bus'), W('電車|でんしゃ', 'by train'), W('自転車|じてんしゃ', 'by bicycle', { near: true }), W('タクシー', 'by taxi', { near: true }), W('地下鉄', 'by underground', { near: true }), W('くるま|車', 'by car'), W('飛行機', 'by plane', { far: true }), W('船', 'by boat', { far: true }), W('歩いて', 'on foot', { near: true, bare: true })];

// when: which tense the time fits. ni: takes に (days). topic: said with は when it is a habit.
export const TIMES = [
  W('昨日', 'yesterday', { when: 'past' }), W('ゆうべ', 'last night', { when: 'past', night: true }), W('先週', 'last week', { when: 'past' }), W('一昨日', 'the day before yesterday', { when: 'past' }),
  W('明日|あした', 'tomorrow', { when: 'future' }), W('来週', 'next week', { when: 'future' }), W('週末', 'this weekend', { when: 'future' }),
  W('まいにち', 'every day', { when: 'habit' }), W('毎朝', 'every morning', { when: 'habit', morning: true }), W('日曜日', 'on Sundays', { when: 'habit', topic: true }),
  W('去年', 'last year', { when: 'past', big: true }), W('来年', 'next year', { when: 'future', big: true }),
];

// en: present, he-form, past, -ing, past participle. obj: what it takes. at: where it makes sense.
const V = (ids, en, more) => W(ids, en, more);
const ANYWHERE = ['home', 'restaurant', 'cafe', 'park', 'school', 'sea'];
export const VERBS = {
  eat: V('食べる|たべる', ['eat', 'eats', 'ate', 'eating', 'eaten'], { obj: 'food', at: ANYWHERE }),
  drink: V('のむ', ['drink', 'drinks', 'drank', 'drinking', 'drunk'], { obj: 'drink', at: ANYWHERE }),
  read: V('読む|よむ', ['read', 'reads', 'read', 'reading', 'read'], { obj: 'reading', at: ['home', 'library', 'cafe', 'park', 'room'] }),
  write: V('書く', ['write', 'writes', 'wrote', 'writing', 'written'], { obj: 'writing', at: ['home', 'library', 'cafe', 'room', 'school'] }),
  watch: V('見る|みる', ['watch', 'watches', 'watched', 'watching', 'watched'], { obj: 'watching', at: ['home', 'room', 'hotel'] }),
  listen: V('聞く', ['listen to', 'listens to', 'listened to', 'listening to', 'listened to'], { obj: 'sound', at: ['home', 'room', 'cafe', 'park'] }),
  speak: V('話す', ['speak', 'speaks', 'spoke', 'speaking', 'spoken'], { obj: 'language', at: ['school', 'university', 'office', 'home'] }),
  study: V('勉強する', ['study', 'studies', 'studied', 'studying', 'studied'], { obj: 'language', at: ['school', 'university', 'library', 'home', 'cafe'] }),
  teach: V('教える', ['teach', 'teaches', 'taught', 'teaching', 'taught'], { obj: 'language', at: ['school', 'university', 'home'] }),
  sing: V('歌う', ['sing', 'sings', 'sang', 'singing', 'sung'], { obj: 'song', at: ['room', 'park', 'home'] }),
  photo: V('撮る', ['take', 'takes', 'took', 'taking', 'taken'], { obj: 'photo', at: ['park', 'sea', 'mountain', 'temple', 'kyoto'] }),
  use: V('使う', ['use', 'uses', 'used', 'using', 'used'], { obj: 'tool', at: ['library', 'school', 'home', 'office'] }),
  show: V('見せる', ['show', 'shows', 'showed', 'showing', 'shown'], { obj: 'showable', at: ['school', 'home', 'station'] }),
  open: V('開ける', ['open', 'opens', 'opened', 'opening', 'opened'], { obj: 'openable', at: [] }),
  close: V('閉める', ['close', 'closes', 'closed', 'closing', 'closed'], { obj: 'openable', at: [] }),
  wear: V('着る', ['put on', 'puts on', 'put on', 'putting on', 'put on'], { obj: 'clothes', at: ['home', 'room'] }),
  forget: V('忘れる', ['forget', 'forgets', 'forgot', 'forgetting', 'forgotten'], { obj: 'belongings', at: ['station', 'cafe', 'library', 'office'] }),
  instrument: V('ひく', ['play', 'plays', 'played', 'playing', 'played'], { obj: 'instrument', at: ['home', 'room', 'school'] }),
  sport: V('する', ['play', 'plays', 'played', 'playing', 'played'], { obj: 'sport', at: ['park', 'school', 'home'] }),
  sell: V('売る', ['sell', 'sells', 'sold', 'selling', 'sold'], { obj: 'goods', at: ['store'] }),
  wait: V('待つ', ['wait for', 'waits for', 'waited for', 'waiting for', 'waited for'], { obj: 'someone', at: ['station', 'cafe', 'park', 'school'] }),
  help: V('手伝う', ['help', 'helps', 'helped', 'helping', 'helped'], { obj: 'someone', at: ['home', 'school', 'office'] }),
  call: V('呼ぶ', ['call', 'calls', 'called', 'calling', 'called'], { obj: 'taxi', at: ['hotel', 'station', 'restaurant'] }),
  memorise: V('覚える', ['memorise', 'memorises', 'memorised', 'memorising', 'memorised'], { obj: 'words', at: ['school', 'library', 'home'] }),
  // Without an object.
  work: V('働く', ['work', 'works', 'worked', 'working', 'worked'], { at: ['office', 'bank', 'post', 'store', 'hospital', 'library', 'school', 'hotel', 'restaurant', 'museum'] }),
  rest: V('休む', ['rest', 'rests', 'rested', 'resting', 'rested'], { at: ['home', 'park', 'cafe', 'room'] }),
  swim: V('泳ぐ', ['swim', 'swims', 'swam', 'swimming', 'swum'], { at: ['sea'] }),
  play: V('遊ぶ', ['play', 'plays', 'played', 'playing', 'played'], { at: ['park', 'home', 'sea'] }),
  sleep: V('寝る', ['go to bed', 'goes to bed', 'went to bed', 'going to bed', 'gone to bed'], { at: [] }),
  getup: V('起きる', ['get up', 'gets up', 'got up', 'getting up', 'got up'], { at: [] }),
  sit: V('座る', ['sit', 'sits', 'sat', 'sitting', 'sat'], { at: [] }),
};

export const MOTION = {
  go: V('行く', ['go', 'goes', 'went', 'going', 'gone']),
  back: V('帰る', ['go home', 'goes home', 'went home', 'going home', 'gone home']),
  come: V('来る', ['come', 'comes', 'came', 'coming', 'come']),
};

// Verbs that happen to you rather than being done: nobody wants to, or is asked to.
export const HAPPENS = ['ある', '降る', '始まる', '終わる', 'わかる', 'つづく', '疲れる'];
export const LOOK = ['look at', 'looks at', 'looked at', 'looking at', 'looked at'];

// Adjectives: how to say it of a thing, and the comparative.
const A = (ids, en, er) => W(ids, en, { er: er ?? `more ${en}` });
export const ADJ = {
  tasty: A('おいしい', 'tasty', 'tastier'), expensive: A('たかい', 'expensive'), cheap: A('やすい', 'cheap', 'cheaper'),
  sweet: A('甘い', 'sweet', 'sweeter'), spicy: A('辛い', 'spicy', 'spicier'), good: A('いい', 'good', 'better'),
  interesting: A('おもしろい', 'interesting'), old: A('ふるい', 'old', 'older'), famous: A('有名', 'famous'),
  quiet: A('静か', 'quiet', 'quieter'), lively: A('にぎやか', 'lively', 'livelier'), useful: A('便利', 'convenient'),
  wide: A('広い', 'spacious', 'more spacious'), narrow: A('狭い', 'cramped'), pretty: A('きれい', 'beautiful'),
  bright: A('明るい', 'bright', 'brighter'), dark: A('暗い', 'dark', 'darker'), fast: A('速い', 'fast', 'faster'),
  slow: A('遅い', 'slow', 'slower'), big: A('おおきい', 'big', 'bigger'), small: A('ちいさい', 'small', 'smaller'),
  white: A('しろい', 'white'), black: A('くろい|黒い', 'black'),
  hot: A('暑い|あつい', 'hot', 'hotter'), cold: A('寒い', 'cold', 'colder'), warm: A('暖かい', 'warm', 'warmer'), cool: A('すずしい', 'cool', 'cooler'),
};

// Things that can be described, one of each, with the adjectives that suit them.
const D = (ids, en, adj) => W(ids, en, { adj });
const TASTE = ['tasty', 'expensive', 'cheap', 'sweet', 'spicy', 'good'];
const PLACEY = ['quiet', 'lively', 'famous', 'pretty', 'wide', 'narrow', 'old'];
export const THINGS = [
  D('すし', 'sushi', TASTE), D('ラーメン', 'ramen', TASTE), D('カレー', 'curry', TASTE), D('ピザ', 'pizza', TASTE), D('ケーキ', 'cake', TASTE), D('パン', 'bread', ['tasty', 'expensive', 'cheap', 'sweet', 'good']),
  D('コーヒー', 'coffee', ['tasty', 'expensive', 'cheap', 'sweet', 'good']), D('ワイン', 'wine', ['tasty', 'expensive', 'cheap', 'sweet', 'good']),
  D('ほん', 'book', ['interesting', 'old', 'good', 'expensive', 'famous']), D('映画', 'film', ['interesting', 'old', 'good', 'famous']),
  D('公園', 'park', PLACEY), D('町', 'town', PLACEY), D('レストラン', 'restaurant', ['quiet', 'lively', 'famous', 'expensive', 'cheap', 'good']), D('ホテル', 'hotel', ['quiet', 'famous', 'expensive', 'cheap', 'useful', 'old', 'pretty']),
  D('部屋', 'room', ['wide', 'narrow', 'bright', 'dark', 'quiet', 'pretty']), D('くるま|車', 'car', ['fast', 'slow', 'old', 'big', 'small', 'white', 'black', 'expensive']),
  D('自転車|じてんしゃ', 'bicycle', ['fast', 'useful', 'old', 'cheap', 'white', 'black']), D('いぬ', 'dog', ['big', 'small', 'white', 'black']), D('ねこ', 'cat', ['big', 'small', 'white', 'black']),
];

export const COMPARE = [
  { adj: ['fast', 'slow', 'useful', 'expensive'], things: [W('電車|でんしゃ', 'trains'), W('バス', 'buses'), W('自転車|じてんしゃ', 'bicycles'), W('飛行機', 'planes'), W('くるま|車', 'cars'), W('船', 'boats')] },
  { adj: ['tasty', 'expensive', 'cheap'], things: [W('すし', 'sushi'), W('ラーメン', 'ramen'), W('カレー', 'curry'), W('ピザ', 'pizza'), W('パン', 'bread'), W('ケーキ', 'cake')] },
  { adj: ['big', 'small'], things: [W('いぬ', 'dogs'), W('ねこ', 'cats'), W('とり', 'birds')] },
];

export const LIKES = [W('いぬ', 'dogs'), W('ねこ', 'cats'), W('とり', 'birds'), W('音楽', 'music'), W('映画', 'films'), W('旅行', 'travelling'), W('料理', 'cooking'), W('テニス', 'tennis'), W('サッカー', 'football'), W('海|うみ', 'the sea'), W('やま', 'the mountains'), W('すし', 'sushi'), W('ラーメン', 'ramen'), W('コーヒー', 'coffee'), W('おちゃ', 'green tea'), W('果物', 'fruit'), W('やさい', 'vegetables'), W('歌|うた', 'songs'), W('絵', 'pictures'), W('ゲーム', 'games'), W('ダンス', 'dancing')];
export const SKILLS = [W('テニス', 'tennis'), W('サッカー', 'football'), W('料理', 'cooking'), W('歌|うた', 'singing'), W('絵', 'drawing'), W('ピアノ', 'the piano'), W('ギター', 'the guitar'), W('日本語', 'Japanese'), W('英語', 'English'), W('ダンス', 'dancing'), W('スキー', 'skiing')];
export const WANTED = [W('くるま|車', 'a car'), W('カメラ', 'a camera'), W('コンピューター', 'a computer'), W('いぬ', 'a dog'), W('ねこ', 'a cat'), W('じしょ', 'a dictionary'), W('かばん', 'a bag'), W('ぼうし', 'a hat'), W('ギター', 'a guitar'), W('自転車|じてんしゃ', 'a bicycle'), W('セーター', 'a sweater'), W('傘', 'an umbrella'), W('財布', 'a wallet')];

// One of each, for "this is a …".
export const OBJECTS = [
  ['ねこ', 'a cat'], ['いぬ', 'a dog'], ['ほん', 'a book'], ['くるま|車', 'a car'], ['いす|椅子', 'a chair'], ['かばん', 'a bag'], ['ぼうし', 'a hat'], ['えんぴつ', 'a pencil'], ['ペン', 'a pen'], ['カメラ', 'a camera'], ['テレビ', 'a TV'], ['ドア', 'a door'], ['まど', 'a window'], ['はな', 'a flower'], ['き', 'a tree'], ['とり', 'a bird'], ['さかな', 'a fish'], ['えき|駅', 'a station'], ['いえ', 'a house'], ['てら|お寺', 'a temple'], ['みせ', 'a shop'], ['がっこう|学校', 'a school'], ['ホテル', 'a hotel'], ['レストラン', 'a restaurant'], ['ノート', 'a notebook'], ['セーター', 'a sweater'], ['シャツ', 'a shirt'], ['てがみ', 'a letter'], ['ざっし', 'a magazine'], ['じしょ', 'a dictionary'], ['きって', 'a stamp'], ['きっぷ|切符', 'a ticket'], ['でんしゃ|電車', 'a train'], ['じてんしゃ|自転車', 'a bicycle'], ['バス', 'a bus'], ['タクシー', 'a taxi'], ['コンピューター', 'a computer'], ['ギター', 'a guitar'], ['ピアノ', 'a piano'], ['アルバム', 'an album'], ['トマト', 'a tomato'], ['レモン', 'a lemon'], ['メロン', 'a melon'], ['たまご', 'an egg'],
].map(([ids, en]) => W(ids, en));

export const OWNERS = [W('友達|ともだち', 'my friend’s'), W('先生|せんせい', 'the teacher’s'), W('母|おかあさん', 'my mother’s'), W('父|おとうさん', 'my father’s'), W('わたし|私', 'my')];
export const POINTERS = [W('これ', 'this'), W('それ', 'that'), W('あれ', 'that over there')];
export const DEMONSTRATIVES = [W('この', 'This'), W('その', 'That'), W('あの', 'That distant')];
export const ORDERS = [W('コーヒー', 'coffee', { one: ['coffee', 'coffees'] }), W('ケーキ', 'cake', { one: ['cake', 'cakes'] }), W('パン', 'bread'), W('ラーメン', 'ramen', { one: ['bowl of ramen', 'bowls of ramen'] }), W('みず', 'water'), W('ジュース', 'juice', { one: ['juice', 'juices'] }), W('ビール', 'beer', { one: ['beer', 'beers'] }), W('きって', 'stamp', { a: 'A stamp' }), W('きっぷ|切符', 'ticket', { a: 'A ticket' }), W('たまご', 'egg', { one: ['egg', 'eggs'] }), W('メロン', 'melon', { one: ['melon', 'melons'] }), W('ノート', 'notebook', { one: ['notebook', 'notebooks'] })];
export const NUMBERS = [W('ひとつ', 'One', { n: 0 }), W('ふたつ', 'Two', { n: 1 }), W('みっつ', 'Three', { n: 1 })];

export const POSITIONS = [W('上|うえ', 'on'), W('下|した', 'under'), W('前', 'in front of'), W('後ろ', 'behind'), W('隣', 'next to')];
export const LANDMARKS = [W('机', 'the desk'), W('椅子|いす', 'the chair'), W('箱', 'the box'), W('テーブル', 'the table'), W('ドア', 'the door')];
export const FINDABLE = [W('ほん', 'book'), W('かぎ', 'key'), W('かばん', 'bag'), W('傘', 'umbrella'), W('写真|しゃしん', 'photo'), W('じしょ', 'dictionary'), W('ペン', 'pen'), W('切符|きっぷ', 'ticket'), W('財布', 'wallet'), W('いぬ', 'dog', { alive: true }), W('ねこ', 'cat', { alive: true }), W('子ども', 'child', { alive: true })];
