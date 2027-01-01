// Everyday tasks, generated fresh each time: prices, clock times, dates, menus, signs and
// departure boards. Every answer is checked exactly.

import * as state from './state.js';
import { unitById } from './content.js';
import { shuffle, pick } from './util.js';
import { canSpeak } from './audio.js';

const ONES = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const HUNDREDS = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];
const THOUSANDS = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
const HOURS = ['', 'いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ'];
const MINUTES = {
  0: '', 5: 'ごふん', 10: 'じゅっぷん', 15: 'じゅうごふん', 20: 'にじゅっぷん', 25: 'にじゅうごふん', 30: 'はん',
  35: 'さんじゅうごふん', 40: 'よんじゅっぷん', 45: 'よんじゅうごふん', 50: 'ごじゅっぷん', 55: 'ごじゅうごふん',
};
const MONTH_KANA = ['', 'いちがつ', 'にがつ', 'さんがつ', 'しがつ', 'ごがつ', 'ろくがつ', 'しちがつ', 'はちがつ', 'くがつ', 'じゅうがつ', 'じゅういちがつ', 'じゅうにがつ'];
const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const FIRST_DAYS = ['', 'ついたち', 'ふつか', 'みっか', 'よっか', 'いつか', 'むいか', 'なのか', 'ようか', 'ここのか', 'とおか'];

export function numberKana(n) {
  const man = Math.floor(n / 10000);
  const rest = n % 10000;
  const tens = Math.floor(rest / 10) % 10;
  return (man ? numberKana(man) + 'まん' : '')
    + THOUSANDS[Math.floor(rest / 1000)]
    + HUNDREDS[Math.floor(rest / 100) % 10]
    + (tens ? (tens > 1 ? ONES[tens] : '') + 'じゅう' : '')
    + ONES[rest % 10];
}

export function dayKana(d) {
  if (d <= 10) return FIRST_DAYS[d];
  const special = { 14: 'じゅうよっか', 17: 'じゅうしちにち', 19: 'じゅうくにち', 20: 'はつか', 24: 'にじゅうよっか', 27: 'にじゅうしちにち', 29: 'にじゅうくにち' };
  return special[d] ?? numberKana(d) + 'にち';
}

export const timeKana = (hour, minute) => HOURS[hour] + MINUTES[minute];

const rows = text => text.split(';').map(r => r.split('='));
const SIGNS = rows('{出口|でぐち}=Exit;{入口|いりぐち}=Entrance;{禁煙|きんえん}=No smoking;{非常口|ひじょうぐち}=Emergency exit;{営業中|えいぎょうちゅう}=Open for business;{準備中|じゅんびちゅう}=Closed, getting ready;{押|お}す=Push;{引|ひ}く=Pull;お{手洗|てあら}い=Restroom;{止|と}まれ=Stop;{危険|きけん}=Danger;{立入禁止|たちいりきんし}=No entry;{撮影禁止|さつえいきんし}=No photographs;{切符売|きっぷう}り{場|ば}=Ticket counter;{受付|うけつけ}=Reception;{無料|むりょう}=Free of charge;{有料|ゆうりょう}=Paid, there is a fee;{割引|わりびき}=Discount;{税込|ぜいこみ}=Tax included;{定休日|ていきゅうび}=Regular closing day;{故障中|こしょうちゅう}=Out of order;{使用中|しようちゅう}=Occupied;{空|あ}き=Vacant;{注意|ちゅうい}=Caution;{土足禁止|どそくきんし}=No shoes beyond here;{足元注意|あしもとちゅうい}=Watch your step;{満席|まんせき}=No seats left;{駐車禁止|ちゅうしゃきんし}=No parking;{案内所|あんないじょ}=Information desk;{本日休業|ほんじつきゅうぎょう}=Closed today');
// Name, English, then the lowest and highest believable price in steps of 50 yen.
const DRINKS = rows('コーヒー=coffee=5=12;{紅茶|こうちゃ}=black tea=5=11;ジュース=juice=3=8;ビール=beer=8=14;お{茶|ちゃ}=green tea=3=7;{牛乳|ぎゅうにゅう}=milk=3=6;コーラ=cola=3=7');
const DISHES = rows('ラーメン=ramen=13=22;うどん=udon=8=18;そば=soba=8=18;カレー=curry=12=22;おにぎり=rice ball=2=5;ケーキ=cake=7=13;サンドイッチ=sandwich=6=14;ぎょうざ=dumplings=6=11;アイスクリーム=ice cream=3=8;{味噌汁|みそしる}=miso soup=2=5;{天丼|てんどん}=tempura rice bowl=16=28');
const CITIES = rows('{東京|とうきょう}=Tokyo;{京都|きょうと}=Kyoto;{大阪|おおさか}=Osaka;{奈良|なら}=Nara;{横浜|よこはま}=Yokohama;{神戸|こうべ}=Kobe;{名古屋|なごや}=Nagoya;{札幌|さっぽろ}=Sapporo;{広島|ひろしま}=Hiroshima');

const taught = id => {
  const unit = unitById(id);
  return !!unit && (!!state.checkpoint(unit.id) || unit.lessonIds.every(state.lessonDone));
};

/** Numbers and times are taught in the first unit of the daily basics. */
export const ready = () => taught('n1');

// 円, 千 and 万 arrive in unit n9, so anything with prices or large numbers waits for it.
const LATER = ['price', 'menu', 'date'];
export const kinds = () => Object.keys(TASKS).filter(k => !LATER.includes(k) || taught('n9'));

const DATE_HINT = 'A month is its number and がつ (4月 しがつ, 7月 しちがつ, 9月 くがつ). The first ten days have their own names: '
  + FIRST_DAYS.slice(1).join('、') + '. The 14th is じゅうよっか, the 20th はつか, the 24th にじゅうよっか. Other days are the number and にち.';

const int = (random, lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
const yen = n => `¥${n.toLocaleString('en-US')}`;
const clockText = ([h, m]) => `${h}:${String(m).padStart(2, '0')}`;

/** Four distinct choices with the right one among them. */
function choices(random, right, make) {
  const set = new Set([right]);
  for (let i = 0; set.size < 4 && i < 60; i++) set.add(make());
  const options = shuffle([...set], random);
  return { options, answer: options.indexOf(right) };
}

const quiz = fields => ({ f: 'quiz', skill: 'life', ...fields });

const TASKS = {
  price(random, listen) {
    const n = int(random, 1, 5) < 5 ? int(random, 5, 99) * 10 : int(random, 10, 98) * 100;
    const text = `${numberKana(n)}えんです。`;
    return { f: 'number', skill: 'life', ask: 'How much is it? Type the number of yen.', say: listen ? text : null, big: listen ? null : text, answer: n, note: text };
  },

  time(random, listen) {
    const minutes = Object.keys(MINUTES).map(Number);
    const time = [int(random, 1, 12), pick(minutes, random)];
    const text = `${timeKana(...time)}です。`;
    const near = () => clockText(random() < 0.5
      ? [int(random, 1, 12), time[1]] : [time[0], pick(minutes, random)]);
    return quiz({ ask: 'What time is it?', say: listen ? text : null, big: listen ? null : text, note: text, ...choices(random, clockText(time), near) });
  },

  date(random, listen) {
    const month = int(random, 1, 12);
    const day = int(random, 1, 28);
    const text = `${MONTH_KANA[month]}${dayKana(day)}です。`;
    const near = () => (random() < 0.5 ? `${MONTHS[month]} ${int(random, 1, 28)}` : `${MONTHS[int(random, 1, 12)]} ${day}`);
    return quiz({ ask: 'Which date is it?', hint: DATE_HINT, say: listen ? text : null, big: listen ? null : text, note: text, ...choices(random, `${MONTHS[month]} ${day}`, near) });
  },

  menu(random) {
    const list = [...shuffle(DISHES, random).slice(0, 3), ...shuffle(DRINKS, random).slice(0, 2)]
      .map(([jp, en, low, high]) => [jp, en, int(random, Number(low), Number(high)) * 50]);
    const [a, b] = shuffle(list, random);
    const two = random() < 0.4;
    const total = two ? a[2] + b[2] : a[2];
    return quiz({
      ask: two ? `You order the ${a[1]} and the ${b[1]}. How much altogether?` : `How much is the ${a[1]}?`,
      board: list.map(([jp, , price]) => [jp, `${price}円`]),
      note: two ? `${a[0]}と${b[0]}` : a[0],
      ...choices(random, yen(total), () => {
        const other = two ? total + int(random, -6, 6) * 50 : pick(list, random)[2] + (random() < 0.3 ? 50 : 0);
        return yen(other > 0 ? other : total + 100);
      }),
    });
  },

  sign(random) {
    const [jp, en] = pick(SIGNS, random);
    return quiz({ ask: 'What does this sign say?', sign: jp, note: jp, ...choices(random, en, () => pick(SIGNS, random)[1]) });
  },

  train(random) {
    const cities = shuffle(CITIES, random).slice(0, 4);
    let minutes = int(random, 7, 20) * 60;
    const trains = cities.map(([jp, en]) => {
      minutes += int(random, 2, 9) * 5;
      return [jp, en, clockText([Math.floor(minutes / 60), minutes % 60])];
    });
    const one = pick(trains, random);
    const board = trains.map(([jp, , at]) => [at, jp]);
    return random() < 0.5
      ? quiz({ ask: `When does the train to ${one[1]} leave?`, board, note: one[0], ...choices(random, one[2], () => pick(trains, random)[2]) })
      : quiz({ ask: `Where does the ${one[2]} train go?`, board, note: one[0], ...choices(random, one[1], () => pick(trains, random)[1]) });
  },
};

export function round(prefs, random = Math.random, count = 8, only = kinds()) {
  const listen = canSpeak() && !prefs.silent;
  const order = shuffle(only, random);
  return Array.from({ length: count }, (_, i) => TASKS[order[i % order.length]](random, listen));
}
