// A square drawing surface for writing characters with a finger, plus stroke-order playback.

import { h } from '../util.js';

const NS = 'http://www.w3.org/2000/svg';

function svg(tag, attrs) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/** The reference character as SVG. With animate, strokes are drawn one after another. */
export function model(paths, { animate = false, cls = 'model' } = {}) {
  const root = svg('svg', { viewBox: '0 0 109 109', class: cls, 'aria-hidden': 'true' });
  paths.forEach((d, i) => {
    const p = svg('path', { d, pathLength: '1' });
    if (animate) {
      p.classList.add('draw');
      p.style.animationDelay = `${i * 0.7}s`;
    }
    root.append(p);
    if (animate) {
      const m = d.match(/^[Mm]\s*([\d.]+)[,\s]+([\d.]+)/);
      if (m) {
        const n = svg('text', { x: Number(m[1]) - 4, y: Number(m[2]) - 2 });
        n.textContent = String(i + 1);
        n.style.animationDelay = `${i * 0.7}s`;
        root.append(n);
      }
    }
  });
  return root;
}

export function createPad({ onStroke } = {}) {
  const canvas = h('canvas', { class: 'pad', 'aria-label': 'Writing area' });
  const ghost = h('div', { class: 'padghost' });
  const wrap = h('div', { class: 'padwrap' }, ghost, canvas);
  let strokes = [];
  let current = null;
  let finger = null; // the pointer that is writing: a palm or a second finger is ignored
  let size = 0;
  let locked = false;

  const ctx = () => canvas.getContext('2d');

  function paint() {
    const g = ctx();
    const dpr = globalThis.devicePixelRatio || 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = Math.max(5, size * 0.028);
    g.strokeStyle = getComputedStyle(canvas).color;
    for (const s of strokes) {
      g.beginPath();
      s.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      if (s.length === 1) g.lineTo(s[0].x + 0.1, s[0].y);
      g.stroke();
    }
  }

  function fitCanvas() {
    const w = canvas.clientWidth;
    if (!w || w === size) return;
    const scale = size ? w / size : 1;
    strokes = strokes.map(s => s.map(p => ({ x: p.x * scale, y: p.y * scale })));
    size = w;
    const dpr = globalThis.devicePixelRatio || 1;
    canvas.width = canvas.height = Math.round(w * dpr);
    paint();
  }

  const point = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (locked || finger !== null) return;
    finger = e.pointerId;
    fitCanvas();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* not supported */ }
    current = [point(e)];
    strokes.push(current);
    paint();
  });
  canvas.addEventListener('pointermove', e => {
    if (!current || e.pointerId !== finger) return;
    current.push(point(e));
    paint();
  });
  const lift = e => {
    if (!current || e.pointerId !== finger) return;
    current = null;
    finger = null;
    onStroke?.(strokes.length);
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  if (globalThis.ResizeObserver) new ResizeObserver(fitCanvas).observe(canvas);

  return {
    el: wrap,
    strokes: () => strokes.map(s => s.slice()),
    box: () => size,
    lock() { locked = true; },
    undo() { if (!locked) { strokes.pop(); paint(); onStroke?.(strokes.length); } },
    clear() { if (!locked) { strokes = []; paint(); onStroke?.(0); } },
    /** Show a faint model behind the writing area, or remove it with null. */
    ghost(paths, { animate = false } = {}) {
      ghost.replaceChildren();
      if (!paths) return;
      ghost.append(model(paths, { cls: 'model faint' }));
      if (animate) ghost.append(model(paths, { cls: 'model lead', animate }));
    },
  };
}
