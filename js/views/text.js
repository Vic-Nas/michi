// Your own Japanese: paste it, tap any word, and learn the ones that are new.

import { h, clear, toast } from '../util.js';
import * as state from '../state.js';
import * as srs from '../srs.js';
import * as session from '../session.js';
import * as ai from '../ai.js';
import { analyse } from '../text.js';
import { studySteps } from '../planner.js';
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

  const read = () => {
    const text = box.value.trim().slice(0, LIMIT);
    if (!/[\u3041-\u30ff\u4e00-\u9fff]/.test(text)) { toast('Paste some Japanese first'); return; }
    current = text;
    keep([{ t: text, at: Date.now() }, ...saved().filter(s => s.t !== text)]);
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
  if (current) render(out, current, go);
  list();
}

function render(out, text, go) {
  const lines = analyse(text);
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
            : token.kanji ? h('div', null, h('div', { class: 'big', lang: 'ja' }, token.text), h('p', null, `Kanji: ${token.kanji.en}`))
              : h('p', null, 'Not in the course. It may be a name or slang.'));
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

  const learn = () => {
    session.abandon();
    const batch = fresh.slice(0, 9);
    if (session.startWith([{ kind: 'lesson', title: 'Words from your text', steps: studySteps(batch) }])) go('sitting');
  };

  clear(out).append(
    h('p', { class: 'note' }, words.size ? `${words.size} words from the course here. You know ${words.size - fresh.length}.` : 'No course words found here.'),
    ...lines.map(line),
    fresh.length ? h('div', { class: 'card' },
      h('p', null, h('strong', null, 'New to you: '), h('span', { lang: 'ja' }, fresh.slice(0, 9).map(w => plain(w.jp)).join('、'))),
      button(`Learn ${Math.min(9, fresh.length)} of them`, learn)) : '');
}
