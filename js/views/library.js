// The library: the stories, sentences within reach, and every word in the course.

import { h, clear, toast, shuffle } from '../util.js';
import { course } from '../content.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import * as sentences from '../sentences.js';
import * as ai from '../ai.js';
import { readStep, openedSide } from '../planner.js';
import { plain } from '../kana.js';
import { jp, sayButton, button } from '../ui.js';
import { canSpeak } from '../audio.js';
import { scene } from '../art.js';

const ready = unit => !!state.checkpoint(unit.id) || unit.lessonIds.every(state.lessonDone);

export function show(root, { go }) {
  const main = h('div', null, h('h1', null, 'Library'));
  const run = (title, steps) => {
    if (session.startWith([{ kind: 'input', title, steps }])) go('sitting');
    else toast('Nothing to show yet');
  };
  const listening = canSpeak() && !state.prefs().silent;

  // Sentences.
  const within = sentences.withinReach().length;
  const practise = listen => {
    const rows = sentences.choose(8, { maxUnknown: 1 });
    if (!rows.length) { toast('Learn a few more words first'); return; }
    run(listen ? 'Listen' : 'Read', rows.map(row => readStep(row, listen, Math.random)));
  };
  main.append(h('div', { class: 'card reach center' },
    h('p', null, h('strong', null, String(within)), h('br'), within === 1 ? 'real sentence uses only words you know' : 'real sentences use only words you know'),
    within ? h('div', { class: 'row' },
      button('Read some', () => practise(false)),
      listening ? button('Listen', () => practise(true), 'ghost') : '')
      : h('p', { class: 'note' }, 'Learn a few words and they show up here.')));

  main.append(h('button', { type: 'button', class: 'card', onclick: () => go('text') },
    h('h2', null, 'Your own text'),
    h('p', null, 'Paste a line from a show, a song or a message, and read it word by word.')));

  // Word finder.
  const results = h('ul', { class: 'items' });
  const heading = h('p', { class: 'note' });
  const box = h('input', { class: 'search', type: 'search', placeholder: 'Japanese, romaji or English', 'aria-label': 'Find a word', autocomplete: 'off' });
  const all = ['word', 'kanji', 'grammar', 'kana'].flatMap(type => course.byType[type]);
  const row = it => h('li', null,
    h('span', { class: 'itemjp' }, jp(it.jp, { ruby: 'always' })),
    h('span', { class: 'grow' }, it.type === 'kana' ? it.romaji : it.en),
    srs.introduced(it) ? h('meter', { min: 0, max: 1, low: 0.6, high: 0.85, optimum: 1, value: srs.mastery(it), 'aria-label': 'How well you know it' }) : '',
    it.type === 'kanji' || it.type === 'grammar' ? '' : sayButton(it.jp) ?? '');
  const search = () => {
    const q = box.value.trim().toLowerCase();
    let found;
    if (!q) {
      found = all.filter(srs.introduced)
        .sort((a, b) => srs.cardOf(b, srs.skillsOf(b)[0]).t - srs.cardOf(a, srs.skillsOf(a)[0]).t)
        .slice(0, 8);
      heading.textContent = found.length ? 'Lately' : 'Words you meet will show here.';
    } else {
      const startsWord = new RegExp('(^|[^a-z])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const rank = it => {
        const japanese = plain(it.jp);
        const meaning = (it.en ?? '').toLowerCase();
        if (japanese === q || it.kana === q || it.romaji === q || meaning === q) return 3;
        if (japanese.startsWith(q) || it.kana?.startsWith(q) || it.romaji?.startsWith(q)) return 2;
        return japanese.includes(q) || startsWord.test(meaning) ? 1 : 0;
      };
      found = all.map(it => [rank(it), it]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]).slice(0, 30);
      heading.textContent = found.length ? '' : 'Nothing found.';
    }
    clear(results).append(...found.map(row));
  };
  box.addEventListener('input', search);
  search();
  main.append(h('h2', null, 'Words'), box, heading, results);

  // Stories, in order. The ones ahead stay closed.
  const stories = course.units.filter(u => u.story);
  const open = stories.filter(ready);
  const next = stories.find(u => !ready(u));
  const book = u => h('button', { type: 'button', class: 'book', onclick: () => run('Story', [{ f: 'story', unit: u.id, listen: false }]) },
    scene(u.story.scene, u.story.time), h('span', null, u.story.title), state.lastSeen('story:' + u.id) ? '' : h('em', null, 'New'));
  const older = open.slice(0, -6).reverse();
  const more = h('button', { type: 'button', class: 'link', onclick: () => { shelf.append(...older.map(book)); more.remove(); } }, `Show ${older.length} earlier scenes`);
  let shelf;
  const longer = openedSide();
  main.append(h('h2', null, 'Stories'),
    h('p', { class: 'note' }, 'One continuing story, a little harder each time. Each scene opens when you finish its unit.'),
    shelf = h('div', { class: 'shelf' },
      // The latest few; the rest are one tap away.
      open.slice(-6).reverse().map(book),
      next ? h('button', { type: 'button', class: 'book', disabled: true }, scene(next.story.scene, next.story.time), h('span', null, `After “${next.title}”`)) : ''),
    older.length ? more : '',
    longer.length ? h('h3', null, 'Longer stories') : '',
    longer.length ? h('div', { class: 'shelf' }, longer.slice().reverse().map(s => h('button', { type: 'button', class: 'book', onclick: () => run('Story', [{ f: 'story', unit: s.id, listen: false }]) },
      scene(s.scene, s.time), h('span', null, s.title), state.lastSeen('story:' + s.id) ? '' : h('em', null, 'New')))) : '',
    stories.length - open.length > 1 ? h('p', { class: 'note' }, `${stories.length - open.length - (next ? 1 : 0)} more scenes further along.`) : '');

  // A new text written by the model, when that is switched on.
  if (ai.available()) {
    const out = h('div');
    const make = button('Write me one', () => freshStory(out, make), 'ghost');
    main.append(h('div', { class: 'card' },
      h('h2', null, 'Extra reading'),
      h('p', null, 'A short new text made from words you know, shuffled differently every time.'), make, out));
  }
  clear(root).append(main);
}

async function freshStory(out, trigger) {
  const known = new Set();
  const words = [];
  for (const it of course.items.values()) {
    if (!srs.introduced(it) || it.type === 'grammar') continue;
    for (const ch of plain(it.jp)) known.add(ch);
    if (it.type === 'word') words.push(plain(it.jp));
  }
  if (words.length < 20) { out.textContent = 'Learn about twenty words first.'; return; }
  trigger.disabled = true;
  out.textContent = 'Writing…';
  const grammar = course.byType.grammar.filter(srs.introduced).map(i => plain(i.pattern));
  const story = await ai.freshReading({ words: shuffle(words).slice(0, 80), known, grammar: grammar.slice(-15) });
  trigger.disabled = false;
  if (!story) { out.textContent = 'No text that fits your level came out. Try again later.'; return; }
  clear(out).append(
    h('h3', null, story.title),
    h('p', { class: 'note' }, 'Written by AI, so it may contain mistakes.'),
    h('ol', { class: 'story' }, story.lines.map(l => {
      const more = h('div', { class: 'en', hidden: true }, l.kana, h('br'), l.en);
      return h('li', null,
        h('button', { type: 'button', class: 'storyline', onclick: () => { more.hidden = !more.hidden; } }, jp(l.jp)),
        sayButton(l.jp) ?? '', more);
    })),
  );
}
