// One screen per kind of step. Each renderer fills `host` and reports through `ctx`:
//   ctx.grade(itemId, skill, grade, format)  record one memory rating
//   ctx.done(result)                          finish the step: { correct, counted }
//   ctx.elapsed()                             time on this step, 0 if the app was left
//   ctx.drop(reason)                          leave out this kind of step for today

import { h, clear, shuffle, rng, toast, scrollPage } from '../util.js';
import { item as itemById, unitById, course, storyOf } from '../content.js';
import { plain, reading, matchesJapanese, likeness, toRomaji, withEnding } from '../kana.js';
import { jp, romaji, sayButton, button, autoplay, feedback, prose, saidLine } from '../ui.js';
import * as pitch from '../pitch.js';
import * as hear from '../hear.js';
import * as heardView from './heard.js';
import { speak, autoSpeak, quiet, stopSpeaking, canSpeak, canRecord, record, canRecognise, recognise } from '../audio.js';
import { scene, portrait, icon, maru, batsu } from '../art.js';
import { chime } from '../sfx.js';
import { strokes as loadStrokes, rivals } from '../strokes.js';
import * as fluency from '../fluency.js';
import { grade as gradeStrokes, describe, samplePath } from '../grading/handwriting.js';
import { createPad, model as strokeModel } from './pad.js';
import * as q from './questions.js';
import { GROUPS } from '../ears.js';
import * as model from '../model.js';
import * as sentences from '../sentences.js';
import * as doubts from '../doubts.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as ai from '../ai.js';
import { acceptedFor } from '../maker.js';
import { report } from '../report.js';

const SLOW_MS = 20000;

// How each character sounds: pitch, and which of the phone's voices.
const CAST = {
  Hana: { pitch: 1.15, speaker: 0 }, Haru: { pitch: 1.3, speaker: 0 }, Midori: { pitch: 1, speaker: 0 },
  Mother: { pitch: 0.95, speaker: 0 }, Teacher: { pitch: 1.05, speaker: 0 }, Ken: { pitch: 0.85, speaker: 1 },
  Sato: { pitch: 0.65, speaker: 1 }, Tanaka: { pitch: 0.8, speaker: 1 }, Priest: { pitch: 0.7, speaker: 1 },
  Shop: { pitch: 0.95, speaker: 2 }, Father: { pitch: 0.75, speaker: 1 }, Mochi: { pitch: 1.5, speaker: 0 },
  Narrator: { pitch: 1, speaker: 2 },
  Mori: { pitch: 0.9, speaker: 1 }, Aoki: { pitch: 1.2, speaker: 0 }, Kobayashi: { pitch: 1.1, speaker: 2 }, Nomura: { pitch: 0.75, speaker: 2 },
};
const voiceOf = who => CAST[who] ?? {};

/** Grade from correctness and time: an answer that took very long was a hesitant one. */
const rate = (correct, ms) => (!correct ? 1 : ms > SLOW_MS ? 2 : 3);

const input = (props = {}) => h('input', {
  type: 'text', class: 'answer', lang: 'ja', autocomplete: 'off', autocorrect: 'off',
  autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'done', ...props,
});

const skipRow = (ctx, label, reason) => h('button', { type: 'button', class: 'link muted block', onclick: () => ctx.drop(reason) }, label);

export function render(host, step, ctx) {
  clear(host);
  const fn = renderers[step.f];
  if (!fn) { ctx.done({ counted: false }); return null; }
  return fn(host, step, ctx) ?? null;
}

const renderers = {
  note(host, step, ctx) {
    const lesson = course.lessons.get(step.lesson);
    host.append(
      prose(lesson.title, 'h2'),
      ...lesson.notes.map(p => prose(p)),
      button('Continue', () => ctx.done({ counted: false })),
    );
  },

  intro(host, step, ctx) {
    const it = itemById(step.item);
    const card = h('div', { class: 'card intro' }, h('div', { class: 'tag' }, step.again ? 'Once more' : 'New'));
    if (it.type === 'kana') {
      card.append(h('div', { class: 'huge', lang: 'ja' }, it.jp), h('div', { class: 'reading' }, it.romaji), sayButton(it.jp) ?? '');
      if (it.hint) card.append(h('p', { class: 'hint' }, it.hint));
      autoplay(it.jp);
    } else if (it.type === 'word') {
      card.append(
        h('div', { class: 'big' }, jp(it.jp, { ruby: state.prefs().furigana === 'never' ? 'never' : 'always' })),
        romaji(it.jp, it.order) ?? '',
        h('div', { class: 'meaning' }, it.en),
        sayButton(it.jp) ?? '',
      );
      autoplay(it.kana);
    } else if (it.type === 'kanji') {
      const w = q.wordWith(it);
      card.append(
        h('div', { class: 'huge', lang: 'ja' }, it.jp),
        h('div', { class: 'meaning' }, it.en),
        it.on.length ? h('div', { class: 'readings' }, 'On: ', h('span', { lang: 'ja' }, it.on.join('、'))) : '',
        it.kun.length ? h('div', { class: 'readings' }, 'Kun: ', h('span', { lang: 'ja' }, it.kun.map(withEnding).join('、'))) : '',
        w ? h('div', { class: 'example' }, jp(w.jp, { ruby: 'always' }), ' ', w.en, sayButton(w.jp) ?? '') : '',
        it.hint ? h('p', { class: 'hint' }, it.hint) : '',
      );
    } else {
      card.append(
        h('h2', { class: 'pattern', lang: 'ja' }, jp(it.pattern, { ruby: 'always' })),
        h('div', { class: 'meaning' }, it.title),
        ...(it.explain ?? []).map(p => prose(p)),
        h('ul', { class: 'examples' }, (it.examples ?? []).map(([s, en]) =>
          h('li', null, h('div', null, jp(s), sayButton(s) ?? ''), h('div', { class: 'en' }, en)))),
      );
    }
    const unmet = !srs.introduced(it);
    host.append(card, button('Got it', () => ctx.done({ counted: false, learned: unmet })), reportLink(it.id));
  },

  choose(host, step, ctx) {
    const data = q.build(step);
    if (!data) return ctx.done({ counted: false });
    const after = h('div');
    const prompt = h('div', { class: 'prompt' }, h('div', { class: 'ask' }, data.ask));
    if (data.audio) {
      if (!canSpeak() || quiet()) return ctx.done({ counted: false });
      prompt.append(h('button', { type: 'button', class: 'play', onclick: () => speak(data.audio) }, icon('volume'), 'Play'));
      autoSpeak(data.audio);
    } else if (data.sentence) {
      prompt.append(h('div', { class: 'big' }, jp(data.sentence)), data.sub ? h('div', { class: 'en' }, data.sub) : '');
    } else {
      prompt.append(h('div', { class: /[\u3040-\u9fff]/.test(data.big) && data.big.length < 3 ? 'huge' : 'big' }, jp(data.big)));
      if (data.sub) prompt.append(h('div', { class: 'en' }, data.sub));
    }
    const grid = h('div', { class: 'options' });
    let answered = false;
    // opt is null when the learner says they do not know, which beats a lucky guess.
    const answer = (opt, btn) => {
      if (answered) return;
      answered = true;
      const correct = !!opt?.correct;
      if (step.probe && !opt) return ctx.done({ correct: false, counted: true });
      const ms = ctx.elapsed();
      if (opt && !correct && opt.id && !step.probe) ctx.confused(data.item.id, opt.id);
      btn?.classList.add(correct ? 'right' : 'wrong');
      [...grid.children].forEach((c, i) => { c.disabled = true; if (data.options[i].correct) c.classList.add('right'); });
      dontKnow.hidden = true;
      if (data.say) autoSpeak(data.say);
      const finish = () => {
        ctx.grade(data.item.id, data.skill, rate(correct, ms), 'choose');
        ctx.done({ correct, counted: true });
      };
      if (correct) {
        feedback(after, { correct: true, model: data.model, say: data.say, onContinue: finish });
      } else {
        feedback(after, { correct: false, model: data.model, say: data.say, note: leechNote(data), onContinue: finish, extra: opt ? explainButton(data, opt.label) : '' });
      }
    };
    for (const opt of data.options) {
      const btn = h('button', { type: 'button', class: 'option' }, jp(opt.label));
      btn.addEventListener('click', () => answer(opt, btn));
      grid.append(btn);
    }
    const dontKnow = button('I don’t know', () => answer(null), 'ghost');
    host.append(prompt, grid, dontKnow, data.audio ? skipRow(ctx, "Can't listen now", 'listen') : '', after);
  },

  leap(host, step, ctx) {
    const { right, total } = ctx.probeScore();
    const passed = total > 0 && right / total >= 0.85;
    const units = step.units.map(unitById);
    const names = units.length > 3 ? `${units.length} units` : units.map(u => u.title).join(', ');
    host.append(h('div', { class: 'card' },
      h('h2', null, passed ? 'You know this' : step.span > 1 ? 'Looking a little closer' : 'This is your level'),
      h('p', null, `${right} of ${total} right.`),
      h('p', null, passed ? `Skipped: ${names}. It will be checked in your reviews, and taught if it does not hold.`
        : step.span > 1 ? 'Some of that was new, so a smaller step is tried.' : `Lessons carry on from “${units[0].title}”.`),
    ));
    // Nothing goes further than the learner asks.
    const move = further => () => {
      ctx.leap(passed, further);
      if (passed) sentences.load(srs.bankStage());
      ctx.done({ counted: false });
    };
    // Going on is the natural next press while nothing has been missed.
    const clean = total > 0 && right === total;
    if (passed) host.append(button('Test further ahead', move(true), clean ? '' : 'ghost'), button('Stop here', move(false), clean ? 'ghost' : ''));
    else if (step.span > 1) host.append(button('Try a smaller step', move(true)), button('Stop here', move(false), 'ghost'));
    else host.append(button('Continue', move(false)));
  },

  read(host, step, ctx) {
    const data = q.build(step);
    const after = h('div');
    const listen = step.listen && canSpeak() && !quiet();
    const text = plain(data.sentence);
    model.noteSeen(text);
    const line = h('div', { class: 'sentence' }, jp(data.sentence), sayButton(data.sentence) ?? '');
    const words = h('div', { class: 'gloss' });
    const chip = (w, open) => {
      const meaning = h('span', { class: 'en', hidden: !open }, w.en);
      return h('button', { type: 'button', class: 'word', onclick: () => { meaning.hidden = !meaning.hidden; } }, jp(w.jp), meaning);
    };
    words.append(...data.words.map(w => chip(w, false)));
    const prompt = h('div', { class: 'prompt' }, h('div', { class: 'ask' }, listen ? 'What did you hear?' : 'What does it mean?'));
    if (listen) {
      line.hidden = true;
      words.hidden = true;
      prompt.append(h('div', { class: 'row' },
        button([icon('volume'), 'Play'], () => speak(text), 'ghost'),
        button([icon('slow'), 'Slower'], () => speak(text, { rate: 0.6 }), 'ghost'),
        button('Show text', () => { line.hidden = false; words.hidden = false; }, 'ghost')));
      autoSpeak(text);
    }
    prompt.append(line, words);
    const grid = h('div', { class: 'options long' });
    let answered = false;
    for (const opt of data.options) {
      const btn = h('button', { type: 'button', class: 'option' }, opt.label);
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        btn.classList.add(opt.correct ? 'right' : 'wrong');
        [...grid.children].forEach((c, i) => { c.disabled = true; if (data.options[i].correct) c.classList.add('right'); });
        line.hidden = false;
        words.hidden = false;
        clear(words).append(...data.words.map(w => chip(w, true)));
        ctx.understood(opt.correct, step.row, listen);
        // How fast a sentence is read and understood is the other half of fluency.
        const ms = ctx.elapsed();
        const speed = !listen && opt.correct && ms > 500 && ms < 60000 ? { read: fluency.beats(reading(data.sentence)), readMs: ms } : undefined;
        feedback(after, { correct: opt.correct, flag: flagFor(step, data.sentence, data.model), onContinue: () => ctx.done({ correct: opt.correct, counted: true, measured: speed }) });
      });
      grid.append(btn);
    }
    host.append(prompt, grid, listen ? skipRow(ctx, "Can't listen now", 'listen') : '', after);
  },

  cloze(host, step, ctx) {
    const data = q.build(step);
    if (!data) return ctx.done({ counted: false });
    const after = h('div');
    const grid = h('div', { class: 'options two' });
    let answered = false;
    for (const opt of data.options) {
      const btn = h('button', { type: 'button', class: 'option' }, jp(opt.label));
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const ms = ctx.elapsed();
        if (!opt.correct && opt.id && !step.probe) ctx.confused(data.item.id, opt.id);
        btn.classList.add(opt.correct ? 'right' : 'wrong');
        [...grid.children].forEach((c, i) => { c.disabled = true; if (data.options[i].correct) c.classList.add('right'); });
        autoSpeak(plain(data.model));
        feedback(after, {
          correct: opt.correct, model: data.model, say: data.model, flag: flagFor(step, step.row?.[0] ?? data.model, data.sub),
          onContinue: () => {
            ctx.grade(data.item.id, data.skill, rate(opt.correct, ms), 'cloze');
            ctx.done({ correct: opt.correct, counted: true });
          },
        });
      });
      grid.append(btn);
    }
    host.append(h('div', { class: 'prompt' }, h('div', { class: 'ask' }, data.ask), h('div', { class: 'sentence' }, jp(data.sentence)), h('div', { class: 'en' }, data.sub)), grid, after);
  },

  type(host, step, ctx) {
    const data = q.build(step);
    const after = h('div');
    const box = input({ placeholder: data.romaji ? 'romaji' : 'romaji or kana', 'aria-label': data.ask });
    const form = h('form', { class: 'typing' }, box, h('button', { class: 'btn primary', type: 'submit' }, 'Check'), showMe(box));
    let answered = false;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const given = box.value.trim();
      if (answered || (!given && !box.dataset.gaveUp)) return;
      answered = true;
      box.disabled = true;
      const correct = q.checkTyped(data, given);
      const ms = ctx.elapsed();
      if (data.say) autoSpeak(plain(data.say));
      feedback(after, {
        correct, model: data.model, say: data.say, override: !!given, note: correct || !given ? null : `You typed: ${given}`,
        onContinue: overridden => {
          const ok = correct || overridden;
          ctx.grade(data.item.id, data.skill, overridden ? 2 : rate(ok, ms), 'type');
          ctx.done({ correct: ok, counted: true });
        },
      });
    });
    host.append(
      h('div', { class: 'prompt' }, h('div', { class: 'ask' }, data.ask), h('div', { class: 'big' }, jp(data.big)), data.sub ? h('div', { class: 'en' }, data.sub) : ''),
      form, after,
    );
    box.focus();
  },

  build(host, step, ctx) {
    const data = q.build(step);
    const after = h('div');
    const line = h('div', { class: 'line', 'aria-label': 'Your sentence' });
    const bank = h('div', { class: 'tiles' });
    const chosen = [];
    let answered = false;
    const check = button('Check', () => {
      if (answered || !chosen.length) return;
      answered = true;
      const correct = q.checkOrder(data, chosen.map(c => c.t));
      const ms = ctx.elapsed();
      autoSpeak(plain(data.model));
      feedback(after, {
        correct, model: data.model, say: data.model, flag: flagFor(step, data.model, data.prompt),
        onContinue: () => {
          tally(ctx, step, data, 'build', correct, rate(correct, ms));
          ctx.done({ correct, counted: true });
        },
      });
    });
    check.classList.add('once');
    const paint = () => {
      clear(line);
      chosen.forEach((tile, at) => line.append(h('button', { type: 'button', class: 'tile', onclick: () => { if (!answered) { chosen.splice(at, 1); paint(); } } }, jp(tile.t))));
      clear(bank);
      data.tiles.filter(t => !chosen.includes(t)).forEach(t => bank.append(h('button', { type: 'button', class: 'tile', onclick: () => { if (!answered) { chosen.push(t); paint(); } } }, jp(t.t))));
    };
    paint();
    if (step.gen) model.noteSeen(plain(data.model));
    host.append(h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'Build the sentence'), h('div', { class: 'big-en' }, data.prompt)), line, bank, check, after);
  },

  make(host, step, ctx) {
    const data = q.build(step);
    const after = h('div');
    const box = input({ placeholder: 'kana or romaji', 'aria-label': 'Your sentence' });
    const form = h('form', { class: 'typing' }, box, h('button', { class: 'btn primary', type: 'submit' }, 'Check'), showMe(box));
    let answered = false;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const given = box.value.trim();
      if (answered || (!given && !box.dataset.gaveUp)) return;
      answered = true;
      box.disabled = true;
      const correct = matchesJapanese(given, data.accept);
      autoSpeak(plain(data.model));
      feedback(after, {
        correct, model: data.model, say: data.model, override: !!given, flag: flagFor(step, data.model, data.prompt),
        note: correct || !given ? null : 'If yours means the same and is correct, use "I was right".',
        extra: correct || !given ? null : aiWritingButton(data.prompt, given),
        onContinue: overridden => {
          const ok = correct || overridden;
          tally(ctx, step, data, 'make', ok, overridden ? 2 : ok ? 3 : 1);
          ctx.done({ correct: ok, counted: true });
        },
      });
    });
    if (step.gen) model.noteSeen(plain(data.model));
    host.append(h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'Write it in Japanese'), h('div', { class: 'big-en' }, data.prompt)), form, after);
    box.focus();
  },

  form(host, step, ctx) {
    const data = q.build(step);
    if (!data) return ctx.done({ counted: false });
    const after = h('div');
    let answered = false;
    const settle = (correct, more = {}) => {
      autoSpeak(data.say);
      feedback(after, {
        correct, model: data.model, say: data.say, ...more,
        flag: reportLink(`form:${step.form}:${step.item}`, { keys: doubts.keysOf(data.say, 'form-' + step.form, [step.item.slice(2)]), en: data.ask }),
        onContinue: overridden => {
          const ok = correct || overridden === true;
          model.noteAnswer('form:' + step.form, ok);
          ctx.done({ correct: ok, counted: true });
        },
      });
    };
    let answer;
    if (data.options) {
      answer = h('div', { class: 'options two' });
      for (const opt of data.options) {
        const btn = h('button', { type: 'button', class: 'option' }, jp(opt.label));
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          btn.classList.add(opt.correct ? 'right' : 'wrong');
          [...answer.children].forEach((c, i) => { c.disabled = true; if (data.options[i].correct) c.classList.add('right'); });
          settle(opt.correct);
        });
        answer.append(btn);
      }
    } else {
      const box = input({ placeholder: 'kana or romaji', 'aria-label': data.ask });
      answer = h('form', { class: 'typing' }, box, h('button', { class: 'btn primary', type: 'submit' }, 'Check'), showMe(box));
      answer.addEventListener('submit', e => {
        e.preventDefault();
        const given = box.value.trim();
        if (answered || (!given && !box.dataset.gaveUp)) return;
        answered = true;
        box.disabled = true;
        const correct = matchesJapanese(given, data.accept);
        settle(correct, { override: !!given, note: correct || !given ? null : `You typed: ${given}` });
      });
    }
    host.append(
      h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'Change the verb'), h('div', { class: 'big' }, jp(data.item.jp, { ruby: 'always' })), h('div', { class: 'en' }, data.item.en)),
      h('p', { class: 'ask center' }, 'Into: ', h('strong', null, data.ask)),
      answer, after,
    );
    if (!data.options) answer.querySelector('input').focus();
  },

  day(host, step, ctx) {
    const listen = step.listen && canSpeak() && !quiet();
    const whole = step.lines.map(([text]) => plain(text)).join('');
    step.lines.forEach(([text]) => model.noteSeen(plain(text)));
    let revealed = !listen;
    const list = h('ol', { class: 'story' });
    const paint = () => clear(list).append(...step.lines.map(([text, en]) => {
      const translation = h('div', { class: 'en', hidden: true }, en);
      return h('li', null,
        revealed ? h('button', { type: 'button', class: 'storyline', onclick: () => { translation.hidden = !translation.hidden; } }, jp(text))
          : h('p', { class: 'note' }, 'Listen.'),
        sayButton(text) ?? '', translation);
    }));
    paint();
    const show = listen ? button('Show the text', () => { revealed = true; paint(); show.remove(); }, 'ghost') : '';
    const questions = h('div');
    const random = rng(step.seed ?? 7);
    let right = 0;
    let answered = 0;
    step.questions.forEach(({ ask, options, answer }) => {
      const grid = h('div', { class: 'options two' });
      let locked = false;
      shuffle(options.map((label, i) => ({ label, correct: i === answer })), random).forEach(opt => {
        const b = h('button', { type: 'button', class: 'option' }, opt.label);
        b.addEventListener('click', () => {
          if (locked) return;
          locked = true;
          answered++;
          if (opt.correct) right++;
          chime(opt.correct ? 'right' : 'wrong');
          b.classList.add(opt.correct ? 'right' : 'wrong');
          [...grid.children].forEach(c => { c.disabled = true; if (c.textContent === options[answer]) c.classList.add('right'); });
          grid.after(saidLine(opt.correct, options[answer]));
          if (answered < step.questions.length) return;
          revealed = true;
          paint();
          if (show) show.remove();
          const total = answered;
          ctx.understood(right === total, [null, null, step.words], listen);
          questions.append(
            h('p', null, `${right} of ${total} right. Tap a line above for its meaning.`),
            button('Continue', () => ctx.done({ correct: right === total, counted: true, n: total, ok: right })));
        });
        grid.append(b);
      });
      questions.append(h('p', { class: 'q' }, ask), grid);
    });
    host.append(
      h('h2', null, 'Someone’s day'),
      canSpeak() && !quiet() ? button([icon('volume'), listen ? 'Play' : 'Read it to me'], () => speak(whole), 'ghost') : '',
      show, list, listen ? skipRow(ctx, "Can't listen now", 'listen') : '', questions, reportLink('day:' + whole),
    );
    if (listen) autoSpeak(whole);
  },

  draw(host, step, ctx) {
    const it = itemById(step.item);
    if (state.prefs().noDraw) return ctx.done({ counted: false });
    const after = h('div');
    const pad = createPad();
    const prompt = h('div', { class: 'prompt' });
    if (step.trace) {
      prompt.append(h('div', { class: 'ask' }, 'Trace it, in the order shown'), h('div', { class: 'big', lang: 'ja' }, it.jp));
    } else {
      prompt.append(
        h('div', { class: 'ask' }, it.type === 'kanji' ? 'Write the character meaning' : 'Write the kana for'),
        h('div', { class: 'big-en' }, it.type === 'kanji' ? it.en : it.romaji),
        // Two kana share each of these sounds, so a word says which is meant.
        RARE_KANA[it.jp] ? h('div', { class: 'en' }, RARE_KANA[it.jp]) : ['じ', 'ず', 'ジ', 'ズ'].includes(it.jp) ? h('div', { class: 'en' }, 'the usual one') : '',
        it.type === 'kana' ? (sayButton(it.jp) ?? '') : h('div', { class: 'en', lang: 'ja' }, [...it.kun.map(withEnding), ...it.on].slice(0, 3).join('、')),
        /[\u30a1-\u30fc]/.test(it.jp) ? h('div', { class: 'en' }, 'in katakana') : it.type === 'kana' ? h('div', { class: 'en' }, 'in hiragana') : '',
      );
    }
    const replay = h('div', { class: 'replay' });
    const tools = h('div', { class: 'row once' },
      button('Undo', () => pad.undo(), 'ghost'),
      button('Clear', () => pad.clear(), 'ghost'),
    );
    const check = button('Check', () => {}, 'primary once');
    check.disabled = true;
    host.append(prompt, pad.el, replay, tools, check, skipRow(ctx, "Can't draw now", 'draw'), after);

    Promise.all([loadStrokes(it.jp), rivals(it.jp)]).then(([paths, others]) => {
      if (!paths) {
        // No stroke data (offline the first time): show the character and let the learner judge.
        clear(after).append(h('p', { class: 'note' }, 'Stroke data is not available offline yet. Compare with the model and judge yourself.'));
        check.disabled = false;
        check.onclick = () => {
          check.disabled = true;
          clear(after).append(h('div', { class: 'huge', lang: 'ja' }, it.jp), h('div', { class: 'row' },
            button('Mine matched', () => { ctx.grade(it.id, 'write', 3, 'draw'); ctx.done({ correct: true, counted: true }); }),
            button('It did not', () => { ctx.grade(it.id, 'write', 1, 'draw'); ctx.done({ correct: false, counted: true }); }, 'ghost')));
        };
        return;
      }
      const ref = paths.map(d => samplePath(d));
      const like = others.map(([ch, ds]) => [ch, ds.map(d => samplePath(d, 5))]);
      // While tracing, the order plays inside the square, so the Check button stays on screen.
      const show = () => (step.trace && !answered ? pad.ghost(paths, { animate: true }) : replay.replaceChildren(strokeModel(paths, { animate: true })));
      let answered = false;
      if (step.trace) { show(); tools.append(button('Show order', show, 'ghost')); }
      check.disabled = false;
      let tries = 0;
      check.onclick = () => {
        if (answered || !pad.strokes().length) return;
        const result = gradeStrokes(pad.strokes(), ref, { box: pad.box(), strict: state.prefs().strict, char: it.jp, rivals: like });
        const problems = result.issues.map(i => describe(i, ref)).slice(0, 3).join(' ');
        if (!result.pass && step.trace && tries < 1) {
          tries++;
          clear(after).append(h('p', { class: 'note', role: 'status' }, problems + ' Try once more.'));
          pad.clear();
          show();
          return;
        }
        answered = true;
        pad.lock();
        check.disabled = true;
        pad.ghost(paths);
        show();
        autoSpeak(it.type === 'kana' ? it.jp : it.kun[0]?.replace(/[.\-]/g, '') ?? it.on[0] ?? it.jp);
        const ms = ctx.elapsed();
        feedback(after, {
          correct: result.pass, override: true, note: problems || null,
          onContinue: overridden => {
            const ok = result.pass || overridden;
            // A traced copy is practice, not proof of memory.
            if (!step.trace) ctx.grade(it.id, 'write', overridden ? 2 : rate(ok, ms - 10000), 'draw');
            ctx.done({ correct: ok, counted: !step.trace });
          },
        });
      };
    });
  },

  dictate(host, step, ctx) {
    const line = step.gen ? [null, step.gen.jp, step.gen.en] : unitById(step.unit)?.story?.lines[step.n];
    const it = step.item ? itemById(step.item) : null;
    const target = line ? line[1] : it?.jp;
    if (!target || !canSpeak() || quiet()) return ctx.done({ counted: false });
    if (step.gen) model.noteSeen(plain(target));
    const after = h('div');
    const box = input({ placeholder: 'what you heard', 'aria-label': 'What you heard' });
    const form = h('form', { class: 'typing' }, box, h('button', { class: 'btn primary', type: 'submit' }, 'Check'), showMe(box));
    let answered = false;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const given = box.value.trim();
      if (answered || (!given && !box.dataset.gaveUp)) return;
      answered = true;
      box.disabled = true;
      const correct = matchesJapanese(given, [target]);
      feedback(after, {
        correct, model: target, say: target, override: !!given, note: line ? line[2] : it?.en, flag: flagFor(step, target, line ? line[2] : it?.en),
        onContinue: overridden => {
          if (it) ctx.grade(it.id, step.skill ?? 'hear', correct || overridden ? (overridden ? 2 : 3) : 1, 'dictate');
          if (step.gen) ctx.composed(correct || overridden === true, step.gen, 'hear');
          ctx.done({ correct: correct || overridden, counted: true });
        },
      });
    });
    const text = plain(target);
    host.append(
      h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'Type what you hear'),
        h('div', { class: 'row' },
          button([icon('volume'), 'Play'], () => speak(text), 'ghost'),
          button([icon('slow'), 'Slower'], () => speak(text, { rate: 0.6 }), 'ghost'))),
      form, skipRow(ctx, "Can't listen now", 'listen'), after,
    );
    autoSpeak(text);
  },

  story(host, step, ctx) {
    const story = storyOf(step.unit);
    const listen = step.listen && canSpeak() && !quiet();
    const last = story.lines.length - 1;
    let at = 0;
    let playing = false;
    let stopped = false;
    let revealed = !listen;

    const theatre = h('div', { class: 'theatre' }, scene(story.scene, story.time));
    const actor = h('div', { class: 'actor' });
    const bubble = h('div', { class: 'bubble' });
    const dots = h('div', { class: 'dots' }, story.lines.map(() => h('i')));
    const round = (name, label, onclick, cls = '') => h('button', { type: 'button', class: 'round ' + cls, 'aria-label': label, onclick }, icon(name));
    const back = round('prev', 'Previous line', () => { playing = false; show(at - 1, true); });
    const again = round('play', 'Play this line', () => { playing = false; show(at, true); }, 'main');
    const ahead = round('next', 'Next line', () => { playing = false; show(at + 1, true); });
    const all = button('Play the whole scene', () => { playing = true; show(0, true); }, 'ghost');
    const ask = button('Questions', () => showQuestions(), 'primary');
    ask.hidden = true;
    // With sound off there is nothing to play, so the buttons that would are not there.
    const mute = !canSpeak() || quiet();
    again.hidden = all.hidden = mute;

    function show(index, voice) {
      at = Math.max(0, Math.min(last, index));
      const [who, text, en] = story.lines[at];
      clear(actor).append(portrait(who), h('strong', null, who));
      const meaning = h('div', { class: 'en', hidden: true }, en);
      clear(bubble).append(
        revealed ? h('div', null, jp(text)) : h('p', { class: 'note' }, 'Listen.'),
        meaning,
        revealed ? h('button', { type: 'button', class: 'link small', onclick: () => { meaning.hidden = !meaning.hidden; } }, 'Meaning')
          : h('button', { type: 'button', class: 'link small', onclick: () => { revealed = true; show(at, false); } }, 'Show the text'),
      );
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i <= at));
      back.disabled = at === 0;
      ahead.disabled = at === last;
      if (at === last) ask.hidden = false;
      if (!voice || !canSpeak() || quiet()) return;
      const line = at;
      const cast = voiceOf(who);
      actor.classList.add('speaking');
      speak(plain(text), cast).then(() => {
        if (stopped || line !== at) return;
        actor.classList.remove('speaking');
        if (playing && at < last) setTimeout(() => { if (!stopped && playing && line === at) show(at + 1, true); }, 350);
        else playing = false;
      });
    }

    const questions = h('div');
    const showQuestions = () => {
      // Only now has it been heard: one left at the first line is still new.
      state.see('story:' + step.unit);
      playing = false;
      stopSpeaking();
      stage.hidden = true;
      const random = rng(step.seed ?? 7);
      let right = 0;
      let answered = 0;
      clear(questions).append(scene(story.scene, story.time), h('h3', null, 'Did you get it?'));
      story.questions.forEach(([question, answer, wrong]) => {
        const grid = h('div', { class: 'options' });
        let locked = false;
        shuffle([answer, ...wrong], random).forEach(label => {
          const b = h('button', { type: 'button', class: 'option' }, label);
          b.addEventListener('click', () => {
            if (locked) return;
            locked = true;
            answered++;
            if (label === answer) right++;
            chime(label === answer ? 'right' : 'wrong');
            b.classList.add(label === answer ? 'right' : 'wrong');
            [...grid.children].forEach(c => { c.disabled = true; if (c.textContent === answer) c.classList.add('right'); });
            grid.after(saidLine(label === answer, answer));
            if (answered === story.questions.length) {
              questions.append(
                h('p', null, `${right} of ${answered} right. The scene, line by line:`),
                h('ol', { class: 'story' }, story.lines.map(([who, text, en]) => {
                  const translation = h('div', { class: 'en', hidden: true }, en);
                  return h('li', null,
                    h('button', { type: 'button', class: 'storyline', onclick: () => { translation.hidden = !translation.hidden; } },
                      h('span', { class: 'who' }, who), jp(text)),
                    sayButton(text) ?? '', translation);
                })),
                button('Continue', () => ctx.done({ correct: right === answered, counted: true, n: answered, ok: right })),
              );
            }
          });
          grid.append(b);
        });
        questions.append(h('p', { class: 'q' }, question), grid);
      });
      scrollPage();
    };

    const stage = h('div', null,
      theatre, actor, bubble,
      h('div', { class: 'controls' }, back, again, ahead), dots,
      canSpeak() && !state.prefs().silent ? all : '',
      listen ? skipRow(ctx, "Can't listen now", 'listen') : '',
      ask);
    host.append(h('h2', null, story.title), stage, questions, reportLink('story:' + step.unit));
    show(0, true);
    return () => { stopped = true; };
  },

  shadow(host, step, ctx) {
    const line = step.gen ? [null, step.gen.jp, step.gen.en] : step.unit ? unitById(step.unit)?.story?.lines[step.n] : null;
    const it = step.item ? itemById(step.item) : null;
    const target = line ? line[1] : it?.jp;
    if (!target) return ctx.done({ counted: false });
    const text = plain(target);
    if (step.gen) model.noteSeen(text);
    return speakingScreen(host, ctx, {
      ask: canSpeak() ? 'Listen, then say it the same way' : 'Read it aloud',
      shown: h('div', null, h('div', { class: text.length > 10 ? 'big long' : 'big' }, jp(target, { ruby: 'always' })), h('div', { class: 'en' }, line ? line[2] : it.en)),
      target,
      // Without a Japanese voice there is nothing these could play.
      before: canSpeak() ? h('div', { class: 'row' },
        button([icon('volume'), 'Model'], () => speak(text), 'ghost'), button([icon('slow'), 'Slower'], () => speak(text, { rate: 0.6 }), 'ghost')) : null,
      reveal: false,
      word: it?.type === 'word',
      flag: line ? flagFor(step, target, line[2]) : reportLink(it.id),
    });
  },

  talk(host, step, ctx) {
    const [en, accept] = step.gen ? [step.gen.en, step.gen.clauses ? acceptedFor(step.gen) : step.gen.accept ?? [step.gen.jp]] : unitById(step.unit).talk[step.n];
    if (step.gen) model.noteSeen(plain(step.gen.jp));
    return speakingScreen(host, ctx, {
      ask: 'Say this in Japanese, out loud',
      shown: h('div', { class: 'big-en' }, en),
      target: accept[0],
      accept,
      en,
      reveal: true,
      flag: flagFor(step, accept[0], en),
    });
  },

  freewrite(host, step, ctx) {
    const unit = unitById(step.unit);
    const [task, example, checks] = unit.prompt;
    state.see('write:' + unit.id);
    const box = h('textarea', { rows: '4', lang: 'ja', class: 'answer', 'aria-label': plain(task), placeholder: 'write here' });
    const after = h('div');
    const done = button('Compare with a model', () => {
      if (!box.value.trim()) return toast('Write something first');
      box.readOnly = true;
      done.remove();
      clear(after).append(
        h('h3', null, 'A model answer'),
        h('p', null, jp(example), sayButton(example) ?? ''),
        checks?.length ? h('div', null, h('p', null, 'Check your own:'),
          h('ul', { class: 'checks' }, checks.map(c => h('li', null, h('label', null, h('input', { type: 'checkbox' }), ' ', prose(c, 'span')))))) : '',
        aiWritingButton(plain(task), box.value) ?? '',
        button('Continue', () => ctx.done({ counted: true, correct: true, ungraded: true })),
      );
    });
    host.append(h('div', { class: 'prompt' }, h('div', { class: 'ask' }, 'Write freely'), h('div', { class: 'big-en' }, prose(task, 'span'))), box, done, after);
  },

  speed(host, step, ctx) {
    const pool = [...course.items.values()].filter(i => ['word', 'kana', 'kanji'].includes(i.type) && srs.mastery(i) > 0.5);
    const random = rng(step.seed);
    const label = i => (i.type === 'kana' ? i.romaji : i.en);
    let left = 45, right = 0, total = 0, timer = null;
    const area = h('div', { class: 'center' });
    const clock = h('div', { class: 'clock' }, '45 s');
    const stop = () => { clearInterval(timer); timer = null; };
    const next = () => {
      const it = pool[Math.floor(random() * pool.length)];
      const wrong = q.distractors(it, label, 1, random)[0];
      const opts = shuffle([{ t: label(it), ok: true }, { t: wrong ? label(wrong) : '?', ok: false }], random);
      clear(area).append(h('div', { class: 'huge' }, jp(it.jp)), h('div', { class: 'options two' }, opts.map(o =>
        h('button', { type: 'button', class: 'option', onclick: () => { total++; if (o.ok) right++; next(); } }, o.t))));
    };
    const finish = () => {
      stop();
      const score = Math.max(0, right - (total - right));
      const best = state.profile()?.best ?? 0;
      if (score > best) state.setProfile({ best: score });
      clear(area).append(
        h('h3', null, `${right} right out of ${total}`),
        h('p', null, score > best ? 'Your best so far.' : `Your best score is ${best}.`),
        button('Continue', () => ctx.done({ counted: true, ungraded: true, n: total, ok: right })),
      );
    };
    const start = button('Start', () => {
      start.remove();
      next();
      timer = setInterval(() => {
        if (document.hidden) return;
        left--;
        clock.textContent = `${left} s`;
        if (left <= 0) finish();
      }, 1000);
    });
    host.append(h('h2', null, 'Speed round'), h('p', null, 'Answer as fast as you can for 45 seconds. Nothing here can hurt your progress.'), clock, area, start);
    return stop;
  },

  ears(host, step, ctx) {
    if (!canSpeak() || quiet()) return ctx.done({ counted: false });
    const group = GROUPS[step.group];
    const pair = group.pairs[step.n];
    const heard = pair[step.which][0];
    const roman = state.prefs().romaji !== 'never';
    const after = h('div');
    let locked = false;
    const options = h('div', { class: 'options two' }, pair.map(([kana, meaning], i) => {
      const b = h('button', { type: 'button', class: 'option' },
        h('span', { class: 'reading', lang: 'ja' }, kana), roman ? h('small', null, toRomaji(kana)) : '', h('small', { class: 'en' }, meaning));
      b.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        const correct = i === step.which;
        model.noteAnswer('ear:' + step.group, correct);
        chime(correct ? 'right' : 'wrong');
        b.classList.add(correct ? 'right' : 'wrong');
        options.children[step.which].classList.add('right');
        after.append(
          h('div', { class: 'verdict-line' }, correct ? maru() : batsu(), h('span', null, 'Hear them side by side:')),
          h('div', { class: 'row' }, pair.map(([k]) => button(k, () => speak(k, { rate: 0.75 }), 'ghost'))),
          button('Continue', () => ctx.done({ correct, counted: true })));
      });
      return b;
    }));
    host.append(
      h('p', { class: 'ask center' }, 'Which did you hear?'),
      step.first ? h('p', { class: 'hint' }, group.tip) : '',
      button([icon('volume'), 'Play again'], () => speak(heard), 'ghost'),
      options, after,
      skipRow(ctx, "Can't listen now", 'listen'));
    autoSpeak(heard);
  },

  quiz(host, step, ctx) {
    const after = h('div');
    let locked = false;
    const options = h('div', { class: 'options two' }, step.options.map((label, i) => {
      const b = h('button', { type: 'button', class: 'option' }, label);
      b.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        const correct = i === step.answer;
        model.noteAnswer(step.skill, correct);
        b.classList.add(correct ? 'right' : 'wrong');
        options.children[step.answer].classList.add('right');
        feedback(after, { correct, model: step.note, say: step.note, onContinue: () => ctx.done({ correct, counted: true }) });
      });
      return b;
    }));
    const task = heardOrRead(step);
    host.append(h('p', { class: 'ask center' }, task.ask), ...prompt(task), options, after);
    if (task.say) { autoSpeak(task.say); host.append(skipRow(ctx, "Can't listen now", 'listen')); }
  },

  number(host, step, ctx) {
    const after = h('div');
    const box = input({ inputmode: 'numeric', lang: 'en', placeholder: '¥', 'aria-label': 'Number of yen' });
    let locked = false;
    const form = h('form', { class: 'typing' }, box, h('button', { type: 'submit', class: 'btn primary' }, 'Check'), showMe(box));
    form.addEventListener('submit', event => {
      event.preventDefault();
      const given = Number(box.value.normalize('NFKC').replace(/[^0-9]/g, ''));
      if (locked || (!box.value.trim() && !box.dataset.gaveUp)) return;
      locked = true;
      const correct = !box.dataset.gaveUp && given === step.answer;
      model.noteAnswer(step.skill, correct);
      feedback(after, { correct, model: step.note, say: step.note, note: `¥${step.answer.toLocaleString('en-US')}`, onContinue: () => ctx.done({ correct, counted: true }) });
    });
    const task = heardOrRead(step);
    host.append(h('p', { class: 'ask center' }, task.ask), ...prompt(task), form, after);
    if (task.say) { autoSpeak(task.say); host.append(skipRow(ctx, "Can't listen now", 'listen')); }
  },

  done(host, step, ctx) {
    const lesson = course.lessons.get(step.lesson);
    state.markLesson(step.lesson);
    host.append(
      h('div', { class: 'card' }, h('h2', null, 'Lesson done'), prose(lesson.title),
        h('ul', null, lesson.items.slice(0, 12).map(i => h('li', null, jp(i.jp, { ruby: 'always' }), ' ', i.type === 'kana' ? i.romaji : i.en)))),
      button('Continue', () => ctx.done({ counted: false })),
    );
  },

  verdict(host, step, ctx) {
    const { right, total } = ctx.checkScore();
    const score = total ? right / total : 0;
    const passed = total > 0 && score >= 0.8;
    const unit = unitById(step.unit);
    if (passed) {
      state.markCheckpoint(step.unit, Math.round(score * 100));
      sentences.load(srs.bankStage());
    }
    host.append(h('div', { class: 'card' },
      h('h2', null, passed ? 'Unit passed' : 'Not yet'),
      h('p', null, `${right} of ${total} right (${Math.round(score * 100)}%). Passing takes 80%.`),
      passed
        ? h('div', null, h('p', null, 'You can now:'), h('ul', null, (unit.cando ?? []).map(c => prose(c, 'li'))))
        : h('p', null, 'What you missed will come back in your reviews. You can try again in your next sitting.'),
    ), button('Continue', () => ctx.done({ counted: false })));
  },
};

const heardOrRead = step => (step.say && (quiet() || !canSpeak()) ? { ...step, say: null, big: step.say } : step);

/** "Show me": give up on a typed answer without having to type something wrong. */
const showMe = box => button('Show me', () => { box.value = ''; box.dataset.gaveUp = '1'; box.form.requestSubmit(); }, 'ghost showme');

const RARE_KANA = {
  ぢ: 'the rare one, as in はな＿ (a nosebleed)', づ: 'the rare one, as in つ＿く (to continue)',
  ヂ: 'the rare one, almost only in old spellings', ヅ: 'the rare one, almost only in compound words',
};

/** Count a sentence against its grammar card when it has one, and credit what else it used. */
function tally(ctx, step, data, skill, correct, grade) {
  if (data.item) ctx.grade(data.item.id, skill, grade, skill);
  if (step.gen) ctx.composed(correct, step.gen, skill, !!data.item);
}

/** What a real-life task shows: something to hear, a line, a sign or a board. */
function prompt(step) {
  return [
    step.say ? button([icon('volume'), 'Play again'], () => speak(step.say), 'ghost') : '',
    step.big ? h('div', { class: 'big center' + (plain(step.big).length > 8 ? ' long' : '') }, jp(step.big, { ruby: 'always' })) : '',
    step.sign ? h('div', { class: 'signboard' }, jp(step.sign)) : '',
    step.hint ? h('details', { class: 'pattern-hint' }, h('summary', null, 'How dates are said'), h('p', null, step.hint)) : '',
    step.board ? h('table', { class: 'board' }, h('tbody', null, step.board.map(([left, right]) => h('tr', null,
      h('td', null, jp(left)), h('td', null, jp(right)))))) : '',
  ];
}

// A sentence that would not come out comes back another time.
function remember(accept, en, said) {
  if (!en) return;
  model.noteSaid(accept, en, said);
}

// Times in a row that recording went fine and recognition heard nothing: some phones cannot do
// both at once, and then the check matters more than the recording.
let deaf = 0;

// The sound check failed to run here: do not keep trying during this visit.
let earFailed = false;

// The expected melody as dots, high or low, and the learner's own drawn over it. It is advice:
// nothing is graded on it.
function melodyCard({ beats, k, values, verdict, best }) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (name, attrs, ...kids) => {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    node.append(...kids);
    return node;
  };
  const x = i => 30 + i * 52;
  const shape = pitch.pattern(beats.length, k);
  // Only the shape matters, so the line is centred on the dots.
  const heard = values.filter(v => v !== null);
  const average = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
  const level = average(heard), middle = average(shape.map(high => (high ? 20 : 68)));
  const got = values.map((v, i) => (v === null ? null : [x(i), Math.max(6, Math.min(82, middle - (v - level) * 10))]));
  const svg = el('svg', { viewBox: `0 0 ${beats.length * 52 + 8} 104`, class: 'melody', role: 'img', 'aria-label': 'Your melody and the expected one', style: `max-width:${beats.length * 52 + 8}px;width:100%` },
    ...shape.map((high, i) => el('circle', { cx: x(i), cy: high ? 20 : 68, r: 9, fill: 'currentColor', opacity: '.25' })),
    el('polyline', { points: got.filter(Boolean).map(p => p.join(',')).join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
    ...beats.map((beat, i) => el('text', { x: x(i), y: 98, 'text-anchor': 'middle', fill: 'currentColor', 'font-size': '16' }, beat)));
  const said = verdict === 'good' ? 'Melody: that’s it.'
    : verdict === 'flat' ? `Melody: your voice stayed level. ${pitch.describe(beats, k)}`
    : verdict === 'other' ? `Melody: not quite. ${pitch.describe(beats, k)}`
    : 'Melody: too little came through to compare.';
  return h('div', { class: 'card' }, h('p', null, h('strong', null, said)), svg,
    h('p', { class: 'note' }, 'Dots are the melody to aim for, the line is yours. This check is new and can be wrong.'));
}

// Record, and check what was said: sound by sound with the model on the phone when it is there,
// else by what the phone's speech recognition writes down. The learner can overrule either.
// Timing is measured and graded for flow.
function speakingScreen(host, ctx, { ask, shown, target, accept = [target], en, before, reveal, word, flag }) {
  const after = h('div');
  const text = plain(target);
  const opened = Date.now();
  let waited = 0;
  let recording = null;
  let listening = null;
  let gone = false;
  let ears = false;
  let heardAt = null;

  const answer = () => h('div', null, h('p', null, 'One way to say it:'), h('div', { class: 'big' }, jp(target, { ruby: 'always' })), sayButton(target) ?? '');
  const judge = (measured, fluency) => h('div', { class: 'row' },
    button('That was close', () => { remember(accept, en, true); ctx.done({ counted: true, ungraded: true, correct: true, measured: measured && { ...measured, close: 1 }, fluency }); }),
    button('Not yet', () => { remember(accept, en, false); ctx.done({ counted: true, ungraded: true, correct: false, measured, fluency }); }, 'ghost'));

  // Without a microphone: say it, then look, then judge. The answer is never withheld.
  const unrecorded = why => {
    const show = button('I said it, show me', () => {
      show.remove();
      clear(after).append(reveal ? answer() : '', h('p', null, 'How close were you?'), judge(null, null));
      if (reveal) autoSpeak(text);
    });
    return h('div', null, h('p', { class: 'note' }, why), show);
  };

  const checking = () => !ears && canRecognise() && state.prefs().recognise;
  const label = (name, text) => clear(mic).append(icon(name), text);
  const live = () => { label('stop', 'Stop'); mic.classList.add('live'); };

  const mic = button([icon('talk'), 'Record'], async () => {
    if (recording || listening) return finish();
    waited = Date.now() - opened;
    if (checking() && state.prefs().recogniseAlone) {
      // No recording alongside: this phone cannot do both.
      listening = recognise();
      if (listening) return live();
    }
    mic.disabled = true;
    try {
      recording = await record();
    } catch {
      if (mic.isConnected) mic.replaceWith(unrecorded('The microphone is not available. To allow it, open your browser’s settings for this site. Say it aloud anyway.'));
      return;
    }
    mic.disabled = false;
    if (gone) { recording.cancel(); return; }
    listening = checking() ? recognise() : null;
    live();
  });

  async function finish() {
    const rec = recording;
    recording = null;
    mic.disabled = true;
    label('talk', 'Record');
    mic.classList.remove('live');
    const result = rec ? await rec.stop() : null;
    // Only the last recording is kept, and none once this is over.
    if (heardAt) URL.revokeObjectURL(heardAt);
    heardAt = result?.url ?? null;
    const tried = !!listening;
    const heard = tried ? await listening.stop() : [];
    listening = null;
    if (tried && result?.heard) {
      deaf = heard.length ? 0 : deaf + 1;
      if (deaf >= 2) state.setPrefs({ recogniseAlone: true });
    }
    const player = result ? h('audio', { controls: true, src: result.url }) : '';
    let sounds = null;
    if (ears && result?.heard) {
      const status = h('p', { class: 'note' }, 'Listening closely…');
      clear(after).append(player, status);
      try {
        await hear.load((got, total) => { status.textContent = heardView.progress(got, total); });
        status.textContent = 'Listening closely…';
        sounds = await hear.listen(result.blob, accept.map(reading));
      } catch (err) {
        console.warn('Sound check', err);
        earFailed = true;
        ears = false;
      }
      if (gone) return;
    }
    // There can be several right ways to say it: compare with the one that was said.
    const near = form => Math.max(0, ...heard.map(x => (matchesJapanese(x, [form]) ? 1 : likeness(x, form))));
    const came = Math.max(...accept.map(near));
    const said = sounds ? accept[sounds.form] : accept.find(form => near(form) === came);
    const flow = result && fluency.attempt(reading(said), result, waited);
    const measured = flow && { said: flow.beats, saidMs: flow.ms, startMs: flow.start, pauses: flow.pauses, tries: 1 };
    const facts = !result ? [] : !result.heard ? ['No sound was picked up.'] : flow ? [
      `${flow.rate.toFixed(1)} sounds a second (everyday speech is about ${fluency.NATIVE})`,
      `started after ${(flow.start / 1000).toFixed(1)} s`,
      flow.pauses ? `${flow.pauses} pause${flow.pauses > 1 ? 's' : ''}` : 'no pauses',
    ] : [`${(result.totalMs / 1000).toFixed(1)} s`, 'too short to judge the flow'];
    const understood = came >= 0.9;
    const own = () => [h('p', null, result ? 'Compare the two. How close were you?' : 'How close were you?'), judge(measured, result?.heard ? result : null)];
    const verdict = h('div');
    const melody = h('div');
    if (word && sounds) {
      const m = pitch.compare(sounds.samples, 16000, target, sounds.spans);
      if (m) melody.append(melodyCard(m));
    } else if (word && result?.heard) {
      pitch.analyse(result.blob, target).then(m => { if (m) melody.append(melodyCard(m)); });
    }
    // Continue on the checker's word, unless the learner says it got them wrong.
    const passed = title => {
      const onward = button('Continue', () => { remember(accept, en, true); ctx.done({ counted: true, ungraded: true, correct: true, measured: measured && { ...measured, close: 1 }, fluency: result?.heard ? result : null }); });
      const overrule = button('That is not what I said', () => clear(verdict).append(...own()), 'ghost');
      verdict.append(h('p', null, h('strong', null, title)), h('div', { class: 'row' }, onward, overrule));
    };
    if (sounds) {
      if (sounds.score < 0.5) verdict.append(h('p', null, 'That did not sound like this line. Try again, or judge for yourself.'), ...own());
      else {
        verdict.append(heardView.found(sounds));
        if (!sounds.notes.length && sounds.score >= 0.9) passed('Every sound came through.');
        else verdict.append(h('p', { class: 'note' }, 'Try again, or judge for yourself.'), ...own());
      }
    } else if (understood) {
      passed('Your phone understood you.');
    } else {
      verdict.append(
        heard.length ? h('p', null, came >= 0.6 ? 'Most of it came through. ' : 'Not understood yet. ', 'It heard: ', h('span', { lang: 'ja' }, heard[0])) : '',
        tried && !heard.length ? h('p', { class: 'note' }, 'Your phone did not catch any words.') : '',
        heard.length ? h('p', { class: 'note' }, 'Try again, or judge for yourself.') : '',
        ...own(),
      );
    }
    clear(after).append(
      reveal ? answer() : '',
      player,
      flow ? h('p', null, 'Flow: ', h('strong', null, flow.level)) : '',
      melody,
      facts.length ? h('p', { class: 'note' }, facts.join(' · ')) : '',
      verdict,
      result ? aiSpeechButton(result.blob, said) ?? '' : '',
    );
    mic.disabled = false;
  }

  // Asked once, where it matters, not left to be found among the settings.
  const offers = h('div');
  const askRecognition = () => {
    if (!canRecognise() || state.prefs().recognise || state.prefs().recogniseAsked) return;
    const card = h('div', { class: 'card' },
      h('p', null, h('strong', null, 'Should your phone check what you say?')),
      h('p', { class: 'note' }, 'It uses your phone’s speech recognition, which sends your voice to Apple or Google. You can change this in settings.'),
      h('div', { class: 'row' },
        button('Yes, check me', () => { state.setPrefs({ recognise: true, recogniseAsked: true }); card.remove(); }),
        button('No thanks', () => { state.setPrefs({ recogniseAsked: true }); card.remove(); }, 'ghost')));
    offers.append(card);
  };
  if (canRecord()) {
    hear.installed().then(there => {
      if (gone) return;
      if (there && hear.crashed()) {
        offers.append(h('p', { class: 'note' }, 'The sound check stopped this page twice on this phone, so it is off. You can try it again in settings.'));
        askRecognition();
      } else if (there) {
        ears = !earFailed;
        // Ready the model while the learner reads the line.
        if (ears) hear.load().catch(() => {});
      } else if (hear.canHear() && !heardView.asked()) {
        offers.append(heardView.offer(yes => { if (yes) ears = true; else askRecognition(); }));
      } else askRecognition();
    });
  }

  host.append(
    h('div', { class: 'prompt' }, h('div', { class: 'ask' }, ask), shown),
    before ?? '',
    offers,
    canRecord() ? mic : unrecorded('This browser cannot record. Say it aloud anyway.'),
    skipRow(ctx, "Can't talk now", 'speak'),
    after,
    flag ?? '',
  );
  return () => { gone = true; listening?.stop(); recording?.cancel(); if (heardAt) URL.revokeObjectURL(heardAt); };
}

function leechNote(data) {
  if (!data.skill || !srs.isLeech(data.item, data.skill)) return null;
  const mine = state.hook(data.item.id);
  const box = h('input', { type: 'text', value: mine, placeholder: 'a picture, a sound, a story', 'aria-label': 'Your memory hook', onchange: () => state.setHook(data.item.id, box.value) });
  return h('label', { class: 'hookbox' }, 'This one keeps slipping. Write your own way to remember it:', box);
}

function explainButton(data, chosen) {
  if (!ai.available()) return null;
  const out = h('div', { class: 'ai' });
  const b = button('Why?', async () => {
    b.disabled = true;
    out.textContent = 'Asking…';
    const reply = await ai.explain(data, chosen);
    out.textContent = reply ?? 'No explanation available right now.';
  }, 'ghost');
  return h('div', null, b, out);
}

function aiWritingButton(task, text) {
  if (!ai.available()) return null;
  const out = h('div', { class: 'ai' });
  const b = button('Ask AI to look at it', async () => {
    b.disabled = true;
    out.textContent = 'Asking…';
    showAi(out, await ai.writingFeedback(task, text));
  }, 'ghost');
  return h('div', null, b, out);
}

function aiSpeechButton(blob, target) {
  if (!ai.available()) return null;
  const out = h('div', { class: 'ai' });
  const b = button('Ask AI to listen', async () => {
    b.disabled = true;
    out.textContent = 'Listening…';
    showAi(out, await ai.speechFeedback(blob, plain(target)));
  }, 'ghost');
  return h('div', null, b, out);
}

function showAi(out, reply) {
  if (!reply) { out.textContent = 'AI feedback is not available right now.'; return; }
  clear(out).append(
    h('p', null, h('strong', null, 'AI comment (it can be wrong): '), reply.comment),
    reply.better ? h('p', null, 'Suggested: ', h('span', { lang: 'ja' }, reply.better)) : '',
    reply.points?.length ? h('ul', null, reply.points.map(p => h('li', null, p))) : '',
  );
}

/**
 * "Report a mistake": one tap to open, one to say what is wrong, nothing to write. With keys
 * (doubts.js), sentences like this one come up less from then on.
 */
function reportLink(target, { keys = [], en = '' } = {}) {
  const box = h('div', { class: 'reportbox' });
  const wrong = (why, label) => button(label, () => {
    report('content', { target: target.slice(0, 300), why, en: en.slice(0, 300), keys, stage: srs.currentUnit()?.stage ?? course.stages.length });
    if (keys.length) doubts.flag(keys);
    const thanks = h('p', { class: 'note center', role: 'status', tabindex: -1 }, keys.length ? 'Thank you. You will see less like this.' : 'Thank you.');
    clear(box).append(thanks);
    thanks.focus({ preventScroll: true });
  }, 'ghost');
  box.append(h('button', {
    type: 'button', class: 'link muted block', onclick: () => {
      clear(box).append(h('div', { class: 'row', role: 'group', 'aria-label': 'What is wrong?' },
        wrong('japanese', 'Odd Japanese'), wrong('english', 'Wrong translation')));
      box.scrollIntoView({ block: 'nearest' });
      box.querySelector('button').focus({ preventScroll: true });
    },
  }, 'Report a mistake'));
  return box;
}

/** The report link for a sentence of a step: composed, from the bank, or written for the course. */
function flagFor(step, text, en) {
  const made = step.gen?.frame ? step.gen : step.frame ? { frame: step.frame, words: step.row[2] } : null;
  const keys = made ? doubts.keysOf(text, made.frame, made.words) : step.row || step.gen ? doubts.keysOf(text) : undefined;
  return reportLink('sentence:' + plain(text), { keys, en });
}
