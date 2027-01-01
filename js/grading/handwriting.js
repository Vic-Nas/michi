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

/**
 * user: strokes drawn on a square of side `box`. ref: strokes on the 109 grid.
 * Returns { pass, score, issues: [{type, stroke}] } with 1-based stroke numbers.
 */
export function grade(user, ref, { box = 109, strict = 'normal' } = {}) {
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

  if (sameCount) {
    u.forEach((_, i) => {
      const straight = forward(i, i);
      cost += Math.min(straight, backward(i, i));
      if (straight <= tol) return;
      if (backward(i, i) <= tol) { issues.push({ type: 'direction', stroke: i + 1 }); return; }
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

  const score = Math.max(0, 1 - cost / Math.max(user.length, ref.length) / (tol * 2));
  const blocking = strict === 'lenient' ? issues.filter(x => x.type !== 'order' && x.type !== 'direction') : issues;
  return { pass: blocking.length === 0, score, issues };
}

export function describe(issue, ref) {
  if (issue.type === 'count') return `It takes ${ref.length} stroke${ref.length === 1 ? '' : 's'}, you drew ${issue.stroke}.`;
  if (issue.type === 'order') return `Stroke ${issue.stroke} was drawn out of order.`;
  if (issue.type === 'direction') return `Stroke ${issue.stroke} goes the other way.`;
  return `The shape of stroke ${issue.stroke} is off.`;
}
