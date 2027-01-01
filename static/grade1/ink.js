// Checks handwriting: is what he wrote close enough to the printed letter or word? It compares shapes, so the order of the strokes does not matter.
const N = 72; // the size of the small picture in which shapes are compared
// A thick printed shape becomes a line as thin as a pen (Zhang and Suen's method).
function thin(a, w, h) {
  for (let changed = true; changed;) {
    changed = false;
    for (const step of [0, 1]) {
      const out = [];
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x; if (!a[i]) continue;
        const p = [a[i - w], a[i - w + 1], a[i + 1], a[i + w + 1], a[i + w], a[i + w - 1], a[i - 1], a[i - w - 1]];
        const n = p.reduce((s, v) => s + v, 0); if (n < 2 || n > 6) continue;
        let turns = 0; for (let k = 0; k < 8; k++) if (!p[k] && p[(k + 1) % 8]) turns++;
        if (turns !== 1) continue;
        if (step ? p[0] * p[2] * p[6] || p[0] * p[4] * p[6] : p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) continue;
        out.push(i);
      }
      for (const i of out) a[i] = 0;
      if (out.length) changed = true;
    }
  }
  return a;
}
// Moves points to the middle and gives them one size. Width and height both count, so that a flat line is never taken for a long word.
const box = (points) => { const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
const sizeOf = (points) => { const [x0, x1, y0, y1] = box(points); return Math.sqrt(Math.max(1, x1 - x0) * Math.max(1, y1 - y0)); };
function fit(points) {
  const [x0, x1, y0, y1] = box(points), s = sizeOf(points);
  return points.map(([x, y]) => [(x - (x0 + x1) / 2) / s, (y - (y0 + y1) / 2) / s]);
}
// A hundred or so points are enough to compare, and quick on an old tablet.
const few = (points, most = 110) => { const k = points.length / most; return k <= 1 ? points : Array.from({ length: most }, (_, i) => points[Math.floor(i * k)]); };
const known = new Map();
// The middle line of a printed text. font: a font for the canvas with the size PX in it.
export function shape(text, font) {
  const key = `${font}|${text}`; if (known.has(key)) return known.get(key);
  const c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true }); k.font = font.replace('PX', String(N));
  const m = k.measureText(text), w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 8, h = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 8;
  c.width = w; c.height = h; k.font = font.replace('PX', String(N)); k.textAlign = 'left'; k.fillText(text, 4 + m.actualBoundingBoxLeft, 4 + m.actualBoundingBoxAscent);
  const d = k.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  thin(a, w, h); const points = []; for (let i = 0; i < a.length; i++) if (a[i]) points.push([i % w, Math.floor(i / w)]);
  const r = { points: few(fit(points)), length: points.length * 1.12 / sizeOf(points) }; known.set(key, r); return r;
}
// Strokes as evenly spaced points.
export function even(strokes, most = 110) {
  const all = strokes.flat(), b = box(all.length ? all : [[0, 0]]), long = Math.max(b[1] - b[0], b[3] - b[2]), s = sizeOf(all.length ? all : [[0, 0]]), gap = long / 60, points = []; let length = 0;
  if (long < 20) return { points, length }; // a dot
  for (const line of strokes) for (let i = 0; i < line.length; i++) {
    const [x, y] = line[i], [px, py] = line[i - 1] || line[i], d = Math.hypot(x - px, y - py), n = Math.max(1, Math.ceil(d / gap)); length += d / s;
    for (let j = 1; j <= n; j++) points.push([px + (x - px) * j / n, py + (y - py) * j / n]);
  }
  return { points: few(fit(points), most), length };
}
const mean = (from, to) => { let s = 0; for (const [x, y] of from) { let b = 9; for (const [u, v] of to) { const d = (x - u) ** 2 + (y - v) ** 2; if (d < b) b = d; } s += Math.sqrt(b); } return s / from.length; };
// How far two shapes are apart: 0 is the same. Missing parts and extra lines both count.
export const apart = (a, b) => { const x = mean(a, b), y = mean(b, a); return Math.max(x, y) * 0.7 + (x + y) * 0.15; };
// A child writes tilted, slanted, too wide or too narrow. Each of these is set right as well as it can be before the shapes are compared.
function best(points, target) {
  let now = points, far = apart(now, target);
  const bend = { turn: (k) => ([x, y]) => [x * Math.cos(k) - y * Math.sin(k), x * Math.sin(k) + y * Math.cos(k)], slant: (k) => ([x, y]) => [x + y * k, y], wide: (k) => ([x, y]) => [x * (1 + k), y / (1 + k)] };
  for (const step of [0.12, 0.06]) for (const f of Object.values(bend)) for (const k of [-step, step]) { const next = now.map(f(k)), d = apart(next, target); if (d < far) { far = d; now = next; } }
  return far;
}
export const NEAR = 0.07;
export const distances = (strokes, texts, font) => { const { points } = even(strokes); return texts.map((t) => best(points, shape(t, font).points)); };
// Arabic letters differ by their dots. Two dots may be one short dash, and three may hang together.
const DOTS = Object.fromEntries([...'بجخذزضظغفن'].map((t) => [t, [1]]).concat([...'تقي'].map((t) => [t, [1, 2]]), [...'ثش'].map((t) => [t, [1, 2, 3]]), [...'احدرسصطعلمهو'].map((t) => [t, [0]])));
// Small separate pieces of what was written.
export function dots(strokes) {
  const { points } = even(strokes, 999), left = new Set(points.keys()), parts = [];
  while (left.size) { const first = left.values().next().value, part = [first], todo = [first]; left.delete(first); while (todo.length) { const [x, y] = points[todo.pop()]; for (const i of left) if (Math.hypot(points[i][0] - x, points[i][1] - y) < 0.075) { left.delete(i); part.push(i); todo.push(i); } } parts.push(box(part.map((i) => points[i]))); }
  return parts.filter(([a, b, c, d]) => Math.max(b - a, d - c) < 0.3).length;
}
// want: what he should write. others: letters that it must not look more like. easy: more patience, for words and for practice.
export function check(strokes, want, others, font, easy = 1) {
  const { points, length } = even(strokes); if (points.length < 12) return { ok: false, far: 9 };
  // Alif is only a line from top to bottom.
  if (want === 'ا') { const [a, b, c, d] = box(strokes.flat()); return { ok: d - c > 3 * (b - a) && length < 1.6 * (d - c) / sizeOf(strokes.flat()), far: 0 }; }
  const target = shape(want, font), far = best(points, target.points);
  const rival = Math.min(9, ...others.filter((t) => t !== want).map((t) => best(points, shape(t, font).points)));
  // Scribbling all over the page covers every letter, but takes far too much ink.
  return { ok: (!DOTS[want] || DOTS[want].includes(dots(strokes))) && far < NEAR * easy && far < rival * 1.03 && length < target.length * 2.2, far, rival, length, line: target.length };
}
