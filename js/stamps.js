// Milestones, worked out from what is already saved, so nothing extra has to be stored or synced.

import { course } from './content.js';
import * as state from './state.js';
import * as srs from './srs.js';
import * as sentences from './sentences.js';

const passed = ids => ids.every(id => state.checkpoint(id));

export function stamps() {
  const met = type => course.byType[type].filter(srs.introduced).length;
  const words = met('word');
  const kanji = met('kanji');
  const days = state.days().filter(([, t]) => t.n > 0).length;
  const readable = sentences.readable(0).length;
  const stories = course.units.filter(u => u.story && state.lastSeen('story:' + u.id)).length;
  const stage = n => course.units.filter(u => u.stage === n).map(u => u.id);
  const list = [
    ['first', '一', 'First step', 'Finish a lesson', course.units.some(u => u.lessonIds.some(state.lessonDone))],
    ['gate', '門', 'First gate', 'Pass a checkpoint', course.units.some(u => state.checkpoint(u.id))],
    ['hira', 'あ', 'Hiragana', 'Pass the hiragana stage', passed(stage(0))],
    ['kata', 'ア', 'Katakana', 'Pass the katakana stage', passed(stage(1))],
    ['tale', '話', 'A tale', 'Hear your first story', stories >= 1],
    ['teller', '物語', 'The whole tale', 'Finish all the stories', stories >= course.units.filter(u => u.story).length],
    ['week', '週', 'Seven days', 'Practise on seven days', days >= 7],
    ['month', '月', 'Thirty days', 'Practise on thirty days', days >= 30],
    ['hundredDays', '百日', 'A hundred days', 'Practise on a hundred days', days >= 100],
    ['w100', '百', '100 words', 'Meet a hundred words', words >= 100],
    ['w1000', '千', '1,000 words', 'Meet a thousand words', words >= 1000],
    ['w5000', '万', '5,000 words', 'Meet five thousand words', words >= 5000],
    ['k1', '字', 'First kanji', 'Meet a kanji', kanji >= 1],
    ['k300', '漢', '300 kanji', 'Meet three hundred kanji', kanji >= 300],
    ['k2000', '漢字', '2,000 kanji', 'Meet two thousand kanji', kanji >= 2000],
    ['read50', '文', '50 sentences', 'Have 50 sentences within reach', readable >= 50],
    ['read500', '本', '500 sentences', 'Have 500 sentences within reach', readable >= 500],
    ['read3000', '道', '3,000 sentences', 'Have 3,000 sentences within reach', readable >= 3000],
  ];
  return list.map(([id, mark, title, how, earned]) => ({ id, mark, title, how, earned: !!earned }));
}
