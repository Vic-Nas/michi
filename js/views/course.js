import { h, clear, toast } from '../util.js';
import { course, unitById } from '../content.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import { checkpointSteps, lessonSteps, leapSteps } from '../planner.js';
import { jp, sayButton, button, prose, topbar } from '../ui.js';
import { scene, stageScene, icon } from '../art.js';
import { shuffle, hash } from '../util.js';

export function show(root, { go }) {
  const current = srs.currentUnit();
  const main = h('div', null, h('h1', null, 'The road'));
  course.stages.forEach((stage, n) => {
    const units = course.units.filter(u => u.stage === n);
    const passed = units.filter(u => state.checkpoint(u.id)).length;
    const section = h('details', { class: 'stage', open: current?.stage === n },
      h('summary', null,
        scene(stageScene(n)),
        h('span', { class: 'grow' }, h('strong', null, `${n}. ${stage.title}`), h('small', null, stage.about)),
        h('span', { class: 'count' }, units.length ? `${passed}/${units.length}` : '')));
    const own = units.length ? 0 : state.ownWords().length;
    if (!units.length) section.append(h('p', { class: 'note' }, stage.later ?? 'Opens as the course grows.'),
      own ? h('p', null, `${own} word${own > 1 ? 's' : ''} learned beyond the course.`) : '');
    else {
      section.append(h('ol', { class: 'path' }, units.map((unit, i) => {
        const done = !!state.checkpoint(unit.id);
        const here = unit === current && !done;
        const kind = done ? ' passed' : here ? ' here' : srs.unitOpen(unit) ? '' : ' locked';
        return h('li', null, h('button', { type: 'button', class: 'stop' + kind, 'aria-current': here ? 'step' : null, onclick: () => go('unit', unit.id) },
          h('b', null, done ? icon('tick') : String(i + 1)), h('span', { class: 'grow' }, unit.title)));
      })));
    }
    main.append(section);
  });
  clear(root).append(main);
  main.querySelector('.stop.here')?.scrollIntoView({ block: 'center' });
}

export function showUnit(root, { go, param }) {
  const unit = unitById(param);
  if (!unit) { go('course'); return; }
  const open = srs.unitOpen(unit);
  const passed = !!state.checkpoint(unit.id);
  const allDone = unit.lessonIds.every(id => state.lessonDone(id));
  const main = h('div', null,
    topbar('', () => go('course')),
    h('h1', null, unit.title),
    h('section', { class: 'card part' },
      h('h2', null, passed ? 'You can' : 'After this unit you can'),
      h('ul', null, (unit.cando ?? []).map(c => prose(c, 'li')))),
  );

  const actions = h('div', { class: 'actions' });
  const run = blocks => {
    if (session.startWith(blocks)) go('sitting');
    else toast('Nothing to practise yet');
  };
  if (passed || unit.lessonIds.some(id => state.lessonDone(id))) {
    actions.append(button('Practise this unit', () => run([{ kind: 'practice', title: unit.title, steps: practiceSteps(unit) }]), 'ghost'));
  }
  if (open && !passed && allDone) {
    actions.append(button('Take the checkpoint', () => run([{ kind: 'check', title: `Checkpoint: ${unit.title}`, steps: checkpointSteps(unit) }])));
  }
  const at = srs.currentUnit();
  if (!passed && at && unit.order >= at.order) {
    actions.append(button(unit === at ? 'I already know this' : 'I know everything up to here',
      () => run([{ kind: 'leap', title: 'Skip ahead', steps: leapSteps(at.order, unit.order - at.order + 1) }]), 'ghost'));
  }
  if (passed) {
    actions.append(button('Learn it again from the start', () => {
      if (!confirm('Take this unit’s lessons and checkpoint again?')) return;
      state.reopen(unit.id);
      go('unit', unit.id);
    }, 'ghost'));
  }
  main.append(actions);
  if (!open) main.append(h('p', { class: 'note' }, 'Opens after the unit before it. You can look around.'));

  const lessons = h('div', { class: 'group' });
  main.append(h('h2', { class: 'grouptitle' }, 'Lessons'), lessons);
  unit.lessonIds.forEach(id => {
    const lesson = course.lessons.get(id);
    const done = state.lessonDone(id);
    const body = h('details', { class: 'lesson' },
      h('summary', null, h('span', { class: done ? 'mark done' : 'mark' }, done ? icon('tick') : ''), prose(lesson.title, 'span')),
      lesson.notes.map(p => prose(p)),
      h('ul', { class: 'items' }, lesson.items.filter(i => i.type !== 'grammar').map(i => h('li', null,
        h('span', { class: 'itemjp' }, jp(i.jp, { ruby: 'always' })),
        h('span', { class: 'grow' }, i.type === 'kana' ? i.romaji : i.en),
        srs.introduced(i) ? h('meter', { min: 0, max: 1, low: 0.6, high: 0.85, optimum: 1, value: srs.mastery(i), 'aria-label': 'How well you know it' }) : '',
        i.type === 'kanji' ? '' : sayButton(i.jp) ?? ''))),
      lesson.items.filter(i => i.type === 'grammar').map(g => h('div', { class: 'grammar' },
        h('h3', { lang: 'ja' }, jp(g.pattern, { ruby: 'always' })), h('p', null, g.title), (g.explain ?? []).map(p => prose(p)),
        h('ul', { class: 'examples' }, (g.examples ?? []).map(([s, en]) => h('li', null, jp(s), sayButton(s) ?? '', h('div', { class: 'en' }, en)))))),
      done && open ? button('Go through this lesson again', () => run([{ kind: 'lesson', title: lesson.title, steps: lessonSteps(lesson) }]), 'ghost') : '',
    );
    lessons.append(body);
  });

  if (unit.story && (passed || allDone)) {
    main.append(button(`Story: ${unit.story.title}`, () => run([{ kind: 'input', title: 'Story', steps: [{ f: 'story', unit: unit.id, listen: false }] }]), 'ghost'));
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
