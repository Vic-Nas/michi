// Your own Japanese: paste it, tap any word, and learn the ones that are new.

import { h, clear, toast } from '../util.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import * as ai from '../ai.js';
import { analyse } from '../text.js';
import { studySteps } from '../planner.js';
import * as dict from '../dict.js';
import { item as itemById } from '../content.js';
import { plain } from '../kana.js';
import { jp, sayButton, button } from '../ui.js';

const LIMIT = 1500;
const saved = () => state.getDoc('texts')?.list ?? [];
const keep = list => state.putDoc('texts', { list: list.slice(0, 20), u: Date.now() });
let current = '';

export function show(root, { go }) {
  const box = h('textarea', { class: 'answer', rows: 4, maxlength: LIMIT, lang: 'ja', placeholder: 'ここに日本語を貼ってください', 'aria-label': 'Japanese text' });
  box.value = current;
  const out = h('div');
  const older = h('div');

  const read = async () => {
    const text = box.value.trim().slice(0, LIMIT);
    if (!/[\u3041-\u30ff\u4e00-\u9fff]/.test(text)) { toast('Paste some Japanese first'); return; }
    current = text;
    keep([{ t: text, at: Date.now() }, ...saved().filter(s => s.t !== text)]);
    await dict.loadCommon();
    render(out, text, go);
    list();
  };

  const list = () => {
    const entries = saved().filter(s => s.t !== current);
    clear(older).append(entries.length ? h('h2', null, 'Earlier texts') : '', ...entries.map(s => h('div', { class: 'row saved' },
      h('button', { type: 'button', class: 'choice', lang: 'ja', onclick: () => { box.value = s.t; read(); scrollTo(0, 0); } }, s.t.split('\n')[0].slice(0, 40)),
      h('button', { type: 'button', class: 'link small', onclick: () => { keep(saved().filter(x => x.t !== s.t)); list(); } }, 'Remove'))));
  };

  clear(root).append(h('div', null,
    h('button', { type: 'button', class: 'link', onclick: () => go('library') }, '← Library'),
    h('h1', null, 'Your own text'),
    h('p', null, 'A line from a show, a song, a game or a message. Tap any word to see what it is.'),
    box, button('Read it', read), out, older));
  if (current) dict.loadCommon().then(() => render(out, current, go));
  list();
}

/** Study some dictionary or course words now. */
function study(defs, go) {
  const items = dict.learn(defs);
  if (session.startWith([{ kind: 'lesson', title: 'Words from your text', steps: studySteps(items) }])) go('sitting');
}

/** What the dictionary makes of text the quick reading could not place. */
function lookedUp(rest, go) {
  const box = h('div', null, h('p', { class: 'note' }, 'Looking it up…'));
  dict.longest(rest).then(hit => {
    clear(box).append(...(hit ? [h('p', { class: 'note' }, 'In the dictionary: ', h('span', { lang: 'ja' }, hit.text)), ...hit.entries.slice(0, 3).map(def => {
      const it = itemById('w:' + def[0]) ?? dict.asWord(def);
      return h('div', null, h('div', { class: 'big' }, jp(it.jp, { ruby: 'always' }), sayButton(it.jp) ?? ''),
        h('div', { class: 'meaning' }, def[2]),
        srs.introduced(it) ? h('p', { class: 'note' }, 'One of your words.') : h('button', { type: 'button', class: 'link small', onclick: () => study([def], go) }, 'Learn this word'));
    })] : [h('p', null, 'Not in the dictionary. It may be a name or slang.')]));
  });
  return box;
}

function render(out, text, go) {
  const lines = analyse(text);
  // A word already taken up has an item of its own, which knows how it is going.
  for (const { tokens } of lines) for (const t of tokens) if (t.item) t.item = itemById(t.item.id) ?? t.item;
  const words = new Map();
  for (const { tokens } of lines) for (const t of tokens) if (t.item) words.set(t.item.id, t.item);
  const fresh = [...words.values()].filter(w => !srs.introduced(w));

  const line = ({ line, tokens }) => {
    const detail = h('div', { class: 'detail', hidden: true });
    let open = null;
    const showDetail = (token, b) => {
      open?.classList.remove('on');
      if (open === b) { open = null; detail.hidden = true; return; }
      open = b;
      b.classList.add('on');
      detail.hidden = false;
      const it = token.item;
      clear(detail).append(
        it ? h('div', null, h('div', { class: 'big' }, jp(it.jp, { ruby: 'always' }), sayButton(it.jp) ?? ''),
          h('div', { class: 'meaning' }, it.en),
          token.notes?.length ? h('p', { class: 'note' }, `Here: ${token.text} (${token.notes.join(', ')})`) : '',
          token.guess ? h('p', { class: 'note' }, 'A best guess: written in kana, this could be another word.') : '',
          h('p', { class: 'note' }, srs.introduced(it) ? 'One of your words.' : 'New to you.'))
          : token.small ? h('div', null, h('div', { class: 'big', lang: 'ja' }, token.text), h('p', null, token.small))
            // Looked up from here on: an unplaced character is often the start of a longer word.
            : h('div', null, token.kanji ? h('p', null, `Kanji ${token.text}: ${token.kanji.en}`) : '', lookedUp(tokens.slice(tokens.indexOf(token)).map(t => t.text).join(''), go)));
    };
    const explanation = h('div');
    const explain = ai.available() ? h('button', { type: 'button', class: 'link small' }, 'Explain this line') : null;
    explain?.addEventListener('click', async () => {
      explain.disabled = true;
      explanation.textContent = 'Thinking…';
      const reply = await ai.explainLine(line);
      explain.disabled = false;
      if (!reply) { explanation.textContent = 'No explanation available right now.'; return; }
      clear(explanation).append(h('p', null, reply.en), h('ul', null, reply.notes.map(n => h('li', null, n))), h('p', { class: 'note' }, 'Written by AI, so it may be wrong.'));
    });
    return h('div', { class: 'textline' },
      h('div', { class: 'tokens', lang: 'ja' }, tokens.map(t => {
        if (t.plain) return h('span', null, t.text);
        const cls = t.item ? (srs.introduced(t.item) ? 'known' : 'new') : t.small ? 'small' : 'other';
        const b = h('button', { type: 'button', class: 'token ' + cls }, t.text);
        b.addEventListener('click', () => showDetail(t, b));
        return b;
      }), sayButton(line) ?? ''),
      detail, explain, explanation);
  };

  clear(out).append(
    h('p', { class: 'note' }, words.size ? `${words.size} words found here. You know ${words.size - fresh.length}.` : 'Tap a part to look it up.'),
    ...lines.map(line),
    fresh.length ? h('div', { class: 'card' },
      h('p', null, h('strong', null, 'New to you: '), h('span', { lang: 'ja' }, fresh.slice(0, 9).map(w => plain(w.jp)).join('、'))),
      button(`Learn ${Math.min(9, fresh.length)} of them`, () => study(fresh.slice(0, 9).map(w => [plain(w.jp), w.kana, w.en]), go))) : '');
}
