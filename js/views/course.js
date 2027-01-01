import { h, clear, toast } from '../util.js';
import { course, unitById } from '../content.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import * as ai from '../ai.js';
import { checkpointSteps, lessonSteps } from '../planner.js';
import { plain } from '../kana.js';
import { jp, sayButton, button, prose } from '../ui.js';
import { shuffle, hash } from '../util.js';

export function show(root, { go }) {
  const current = srs.currentUnit();
  const main = h('div', null, h('h1', null, 'The road'));
  course.stages.forEach((stage, n) => {
    const units = course.units.filter(u => u.stage === n);
    const passed = units.filter(u => state.checkpoint(u.id)).length;
    const section = h('details', { class: 'stage', open: current?.stage === n },
      h('summary', null,
        h('span', { class: 'stageno' }, String(n)),
        h('span', { class: 'grow' }, h('strong', null, stage.title), h('small', null, stage.about)),
        h('span', { class: 'count' }, units.length ? `${passed}/${units.length}` : '')));
    if (!units.length) section.append(h('p', { class: 'note' }, stage.later ?? 'Opens as the course grows.'));
    for (const unit of units) {
      const mark = state.checkpoint(unit.id) ? '✓' : unit === current ? '●' : '○';
      section.append(h('button', { type: 'button', class: 'unitrow' + (srs.unitOpen(unit) ? '' : ' locked'), onclick: () => go('unit', unit.id) },
        h('span', { class: 'mark' }, mark), h('span', { class: 'grow' }, unit.title)));
    }
    main.append(section);
  });
  const extra = h('div', { class: 'card' },
    h('h2', null, 'Extra reading'),
    h('p', null, 'A short new text made from what you already know.'));
  const out = h('div');
  const make = button('Write me one', () => freshStory(out, make), 'ghost');
  extra.append(ai.available() ? make : h('p', { class: 'note' }, ai.blockedBy()), out);
  main.append(extra);
  clear(root).append(main);
}

async function freshStory(out, trigger) {
  const known = new Set();
  const words = [];
  for (const it of course.items.values()) {
    if (!srs.introduced(it)) continue;
    if (it.type === 'grammar') continue;
    for (const ch of plain(it.jp)) known.add(ch);
    if (it.type === 'word') words.push(plain(it.jp));
  }
  if (words.length < 20) { out.textContent = 'Learn about twenty words first.'; return; }
  trigger.disabled = true;
  out.textContent = 'Writing…';
  const grammar = [...course.items.values()].filter(i => i.type === 'grammar' && srs.introduced(i)).map(i => plain(i.pattern));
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

export function showUnit(root, { go, param }) {
  const unit = unitById(param);
  if (!unit) { go('course'); return; }
  const open = srs.unitOpen(unit);
  const passed = !!state.checkpoint(unit.id);
  const allDone = unit.lessonIds.every(id => state.lessonDone(id));
  const main = h('div', null,
    h('button', { type: 'button', class: 'link', onclick: () => go('course') }, '← The road'),
    h('h1', null, unit.title),
    h('h3', null, passed ? 'You can' : 'After this unit you can'),
    h('ul', null, (unit.cando ?? []).map(c => h('li', null, c))),
  );

  const actions = h('div', { class: 'row' });
  const run = blocks => {
    session.abandon();
    if (session.startWith(blocks)) go('sitting');
    else toast('Nothing to practise yet');
  };
  if (passed || unit.lessonIds.some(id => state.lessonDone(id))) {
    actions.append(button('Practise this unit', () => run([{ kind: 'practice', title: unit.title, steps: practiceSteps(unit) }]), 'ghost'));
  }
  if (open && !passed && allDone) {
    actions.append(button('Take the checkpoint', () => run([{ kind: 'check', title: `Checkpoint: ${unit.title}`, steps: checkpointSteps(unit) }])));
  }
  main.append(actions);
  if (!open) main.append(h('p', { class: 'note' }, 'Opens after the unit before it. You can look around.'));

  unit.lessonIds.forEach(id => {
    const lesson = course.lessons.get(id);
    const done = state.lessonDone(id);
    const body = h('details', { class: 'lesson' },
      h('summary', null, h('span', { class: 'mark' }, done ? '✓' : '○'), h('span', { class: 'grow' }, lesson.title)),
      lesson.notes.map(p => prose(p)),
      h('ul', { class: 'items' }, lesson.items.filter(i => i.type !== 'grammar').map(i => h('li', null,
        h('span', { class: 'itemjp' }, jp(i.jp, { ruby: 'always' })),
        h('span', { class: 'grow' }, i.type === 'kana' ? i.romaji : i.en),
        srs.introduced(i) ? h('meter', { min: 0, max: 1, low: 0.6, high: 0.85, optimum: 1, value: srs.mastery(i) }) : '',
        i.type === 'kanji' ? '' : sayButton(i.jp) ?? ''))),
      lesson.items.filter(i => i.type === 'grammar').map(g => h('div', { class: 'grammar' },
        h('h3', { lang: 'ja' }, jp(g.pattern, { ruby: 'always' })), h('p', null, g.title), (g.explain ?? []).map(p => prose(p)),
        h('ul', { class: 'examples' }, (g.examples ?? []).map(([s, en]) => h('li', null, jp(s), sayButton(s) ?? '', h('div', { class: 'en' }, en)))))),
      done && open ? button('Go through this lesson again', () => run([{ kind: 'lesson', title: lesson.title, steps: lessonSteps(lesson) }]), 'ghost') : '',
    );
    main.append(body);
  });

  if (unit.story && (passed || allDone)) {
    main.append(h('div', { class: 'row' },
      button(`Story: ${unit.story.title}`, () => run([{ kind: 'input', title: 'Story', steps: [{ f: 'story', unit: unit.id, listen: false }] }]), 'ghost')));
  }
  clear(root).append(main);
}

function practiceSteps(unit) {
  const items = unit.items.filter(srs.introduced);
  return shuffle(items).slice(0, 20).flatMap(it => {
    const skills = srs.openSkills(it).filter(s => srs.possible(s));
    if (!skills.length) return [];
    const skill = skills[Math.floor(Math.random() * skills.length)];
    const f = skill === 'write' ? 'draw' : skill === 'build' ? 'build' : skill === 'make' ? 'make' : 'choose';
    return [{ f, item: it.id, skill, seed: hash(it.id + Date.now()) }];
  });
}
