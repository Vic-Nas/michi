// Compares hand-drawn strokes with reference strokes from KanjiVG (109 x 109 grid).
// It judges stroke count, order, direction and rough shape. It does not judge beauty.

const N = 24;
export const TOLERANCE = { lenient: 0.23, normal: 0.17, strict: 0.12 };

/** Turn an SVG path (M, L, H, V, C, S, Q, T, Z) into a polyline. */
export function samplePath(d, perCurve = 12) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e-?\d+)?/g) ?? [];
  const points = [];
  let i = 0;
  let cmd = '';
  let x = 0, y = 0, startX = 0, startY = 0;
  let lastC = null, lastQ = null;
  const num = () => Number(tokens[i++]);
  const push = (px, py) => points.push({ x: px, y: py });
  const cubic = (x1, y1, x2, y2, ex, ey) => {
    for (let k = 1; k <= perCurve; k++) {
      const t = k / perCurve, u = 1 - t;
      push(u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * ex,
        u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * ey);
    }
    x = ex; y = ey;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    const c = cmd.toUpperCase();
    if (c === 'M' || c === 'L') {
      x = num() + ox; y = num() + oy;
      if (c === 'M') { startX = x; startY = y; cmd = rel ? 'l' : 'L'; }
      push(x, y);
      lastC = lastQ = null;
    } else if (c === 'H') { x = num() + (rel ? x : 0); push(x, y); lastC = lastQ = null; }
    else if (c === 'V') { y = num() + (rel ? y : 0); push(x, y); lastC = lastQ = null; }
    else if (c === 'C') {
      const a = num() + ox, b = num() + oy, e = num() + ox, f = num() + oy, g = num() + ox, k = num() + oy;
      lastC = { x: e, y: f }; lastQ = null;
      cubic(a, b, e, f, g, k);
    } else if (c === 'S') {
      const x1 = lastC ? 2 * x - lastC.x : x, y1 = lastC ? 2 * y - lastC.y : y;
      const e = num() + ox, f = num() + oy, g = num() + ox, k = num() + oy;
      lastC = { x: e, y: f }; lastQ = null;
      cubic(x1, y1, e, f, g, k);
    } else if (c === 'Q' || c === 'T') {
      let qx, qy;
      if (c === 'Q') { qx = num() + ox; qy = num() + oy; }
      else { qx = lastQ ? 2 * x - lastQ.x : x; qy = lastQ ? 2 * y - lastQ.y : y; }
      const ex = num() + ox, ey = num() + oy;
      lastQ = { x: qx, y: qy }; lastC = null;
      cubic(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey);
    } else if (c === 'Z') { x = startX; y = startY; push(x, y); }
    else break;
  }
  return points;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** N points evenly spaced along a polyline. */
export function resample(points, n = N) {
  if (points.length === 1) return Array(n).fill(points[0]);
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + dist(points[i - 1], points[i]));
  const total = lengths.at(-1);
  const out = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = total * k / (n - 1);
    while (j < points.length - 1 && lengths[j] < target) j++;
    const span = lengths[j] - lengths[j - 1];
    const t = span ? (target - lengths[j - 1]) / span : 0;
    out.push({
      x: points[j - 1].x + (points[j].x - points[j - 1].x) * t,
      y: points[j - 1].y + (points[j].y - points[j - 1].y) * t,
    });
  }
  return out;
}

/** Fit a drawing into a unit square, keeping its proportions. */
function fit(strokes) {
  const all = strokes.flat();
  const xs = all.map(p => p.x), ys = all.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const size = Math.max(maxX - minX, maxY - minY) || 1;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  return strokes.map(s => s.map(p => ({ x: (p.x - cx) / size + 0.5, y: (p.y - cy) / size + 0.5 })));
}

const scaleBy = (strokes, size) => strokes.map(s => s.map(p => ({ x: p.x / size, y: p.y / size })));

const meanDist = (a, b) => a.reduce((sum, p, i) => sum + dist(p, b[i]), 0) / a.length;

const length = s => s.slice(1).reduce((sum, p, i) => sum + dist(s[i], p), 0);
const height = s => s.reduce((sum, p) => sum + p.y, 0) / s.length;
const topOf = s => Math.min(...s.map(p => p.y));
// How far left of stroke b the start of stroke a lies, level with it.
const leftOf = (a, b) => {
  const near = b.reduce((best, p) => (Math.abs(p.y - a[0].y) < Math.abs(best.y - a[0].y) ? p : best));
  return near.x - a[0].x;
};

// Characters that differ in one thing only: which line is longer, whether a stroke sticks out,
// whether two strokes touch. The overall shape cannot tell them apart, so that one thing is
// checked. Each row: the two characters, what is true of the first, and what to say for each.
const TWINS = [
  ['土', '士', s => length(s[2]) > length(s[0]) * 1.05, 'In 土 the bottom line is the longer one.', 'In 士 the top line is the longer one.'],
  ['未', '末', s => length(s[0]) < length(s[1]), 'In 未 the top line is the shorter one.', 'In 末 the top line is the longer one.'],
  ['刀', '力', s => s[1][0].y - topOf(s[0]) > -0.06, 'In 刀 the left stroke starts at the top line.', 'In 力 the left stroke sticks out above the top.'],
  ['午', '牛', s => s[3][0].y - height(s[1]) > -0.11, 'In 午 the upright does not stick out at the top.', 'In 牛 the upright sticks out above the first line.'],
  ['天', '夫', s => s[2][0].y - height(s[0]) > -0.11, 'In 天 the long stroke starts at the top line.', 'In 夫 the long stroke sticks out above the top line.'],
  ['入', '八', s => Math.min(...s[1].map(p => dist(s[0][0], p))) < 0.1, 'In 入 the two strokes touch.', 'In 八 the two strokes stay apart.'],
  ['わ', 'れ', s => s.at(-1).at(-1).x < s.at(-1).at(-4).x, 'わ ends curving back to the left.', 'れ ends flicking out to the right.'],
  ['大', '丈', s => leftOf(s[2], s[1]) < 0.09, 'In 大 the last stroke starts on the one before.', 'In 丈 the last two strokes cross.'],
];

/** The look-alike a drawing is closer to than to the character asked for, or null. */
export function twinOf(char, strokes) {
  for (const [a, b, isA, sayA, sayB] of TWINS) {
    if (char !== a && char !== b) continue;
    if (isA(strokes) !== (char === a)) return { type: 'twin', twin: char === a ? b : a, hint: char === a ? sayA : sayB };
  }
  return null;
}

// How much closer a drawing must be to another character before it is taken for that one.
const CLEARLY = 0.5;
// Two characters nearer to each other than this are drawn alike (力 and カ).
const ALIKE = 0.035;

/** Another character this drawing is clearly nearer to than to the one asked for, or null. */
function rivalOf(u, r, rivals) {
  const worst = (a, b) => Math.max(...a.map((s, i) => meanDist(s, b[i])));
  const sum = (a, b, enough) => {
    let total = 0;
    for (let i = 0; i < a.length && total < enough; i++) total += meanDist(a[i], b[i]);
    return total;
  };
  const own = sum(u, r, Infinity);
  let best = null;
  let least = own * CLEARLY;
  for (const [other, strokes] of rivals) {
    const o = fit(strokes.map(s => resample(s)));
    const cost = sum(u, o, least);
    if (cost < least && worst(r, o) > ALIKE) { least = cost; best = other; }
  }
  return best && { type: 'twin', twin: best, hint: 'Compare it with the model.' };
}

/**
 * user: strokes drawn on a square of side `box`. ref: strokes on the 109 grid. char, when given,
 * is the character asked for, and rivals the others with as many strokes: [character, strokes].
 * Returns { pass, score, issues: [{type, stroke}] } with 1-based stroke numbers.
 */
export function grade(user, ref, { box = 109, strict = 'normal', char = '', rivals = [] } = {}) {
  const tol = TOLERANCE[strict] ?? TOLERANCE.normal;
  if (!user.length) return { pass: false, score: 0, issues: [{ type: 'count', stroke: 0 }] };
  const sameCount = user.length === ref.length;
  // With the right number of strokes, forgive size and position. Otherwise compare in place.
  let u = user.map(s => resample(s));
  let r = ref.map(s => resample(s));
  if (sameCount) { u = fit(u); r = fit(r); }
  else { u = scaleBy(u, box); r = scaleBy(r, 109); }

  const forward = (i, j) => meanDist(u[i], r[j]);
  const backward = (i, j) => meanDist(u[i], [...r[j]].reverse());
  const issues = [];
  let cost = 0;
  // The drawing as it is compared with look-alikes: where order and direction are forgiven, each
  // stroke in the place and direction of the model's.
  let settled = u;

  if (sameCount && strict === 'lenient') {
    // Gentle forgives order and direction, but every stroke of the character must still be there:
    // each drawn stroke is paired with a different stroke of the model.
    const pairs = u.flatMap((_, i) => r.map((_, j) => [Math.min(forward(i, j), backward(i, j)), i, j])).sort((a, b) => a[0] - b[0]);
    const drawn = new Set(), used = new Set(), far = [];
    for (const [c, i, j] of pairs) {
      if (drawn.has(i) || used.has(j)) continue;
      drawn.add(i);
      used.add(j);
      if (settled === u) settled = [...u];
      settled[j] = backward(i, j) < forward(i, j) ? [...u[i]].reverse() : u[i];
      cost += c;
      if (c > tol) far.push(i);
    }
    far.sort((a, b) => a - b).forEach(i => issues.push({ type: 'shape', stroke: i + 1 }));
  } else if (sameCount) {
    u.forEach((_, i) => {
      const straight = forward(i, i), reversed = backward(i, i);
      cost += Math.min(straight, reversed);
      // A short stroke drawn backwards still lies close to the model, so compare the two ways.
      if (reversed < straight * 0.8 && reversed <= tol) { issues.push({ type: 'direction', stroke: i + 1 }); return; }
      // Two strokes that each sit clearly better in the other's place were drawn in the wrong order.
      if (r.some((_, j) => j !== i && forward(i, j) < straight * 0.5 && forward(j, i) < forward(j, j) * 0.9)) {
        issues.push({ type: 'order', stroke: i + 1 });
        return;
      }
      if (straight <= tol) return;
      const other = r.findIndex((_, j) => j !== i && forward(i, j) <= tol);
      issues.push({ type: other >= 0 ? 'order' : 'shape', stroke: i + 1 });
    });
  } else {
    issues.push({ type: 'count', stroke: user.length });
    const taken = new Set();
    u.forEach((_, i) => {
      let best = -1, bestCost = Infinity;
      r.forEach((_, j) => {
        const c = Math.min(forward(i, j), backward(i, j));
        if (!taken.has(j) && c < bestCost) { best = j; bestCost = c; }
      });
      if (best >= 0) { taken.add(best); cost += bestCost; } else cost += tol * 2;
    });
    cost += (Math.abs(ref.length - user.length)) * tol * 2;
  }

  if (char && sameCount && !issues.length) {
    const twin = twinOf(char, settled) ?? rivalOf(settled, r, rivals);
    if (twin) issues.push(twin);
  }
  // One stroke has nothing to be compared with: a tick or a speck must not pass for it.
  if (ref.length === 1 && user.length === 1 && !issues.length) {
    const reach = s => { const xs = s.map(p => p.x), ys = s.map(p => p.y); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); };
    if (reach(user[0]) / box < reach(ref[0].length ? ref[0] : [{ x: 0, y: 0 }]) / 109 * 0.4) issues.push({ type: 'small', stroke: 1 });
  }

  const score = Math.max(0, 1 - cost / Math.max(user.length, ref.length) / (tol * 2));
  return { pass: issues.length === 0, score, issues };
}

export function describe(issue, ref) {
  if (issue.type === 'twin') return `That looks like ${issue.twin}. ${issue.hint}`;
  if (issue.type === 'small') return 'Draw it larger, filling more of the square.';
  if (issue.type === 'count') return `It takes ${ref.length} stroke${ref.length === 1 ? '' : 's'}, you drew ${issue.stroke}.`;
  if (issue.type === 'order') return `Stroke ${issue.stroke} was drawn out of order.`;
  if (issue.type === 'direction') return `Stroke ${issue.stroke} goes the other way.`;
  return `The shape of stroke ${issue.stroke} is off.`;
}
