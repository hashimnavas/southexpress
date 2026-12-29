// The paper band round the tea glass: its shape in the 3D scene and the name printed on it.
// The front page (paper.js) and the sample on the "Advertise with us" page (ads.js) both use it, so they look the same.
const GLASS = { foot: 0.026, rim: 0.033, tall: 0.085, low: 0.03, high: 0.074 }, SPAN = 2.5;
export const WIDE = 1024, HIGH = 400;
// A point on the band. i: 0 to 1 from left to right; up: 0 lower edge, 1 upper edge.
export function onBand({ m, t: [x, y, z] }, i, up) {
  const a = (Math.atan2(m[7] - y, m[3] - x) - Math.PI / 2) / 2 + (i - 0.5) * SPAN, h = GLASS.low + (GLASS.high - GLASS.low) * up, r = GLASS.foot + (GLASS.rim - GLASS.foot) * h / GLASS.tall;
  return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + h];
}
// The name, always inside the white between the red lines: in one line, or in two when that makes it much bigger. The real edges of the letters are measured, because Malayalam signs reach far up and down.
export async function label(name, paper = true) {
  const font = (s) => `800 ${s}px Anek`, ROOM = 660, TALL = 270;
  await Promise.allSettled([document.fonts.load(font(90), 'കേരളം'), document.fonts.load(font(90), 'News 1')]);
  const c = document.createElement('canvas'); c.width = WIDE; c.height = HIGH; const g = c.getContext('2d');
  if (paper) { g.fillStyle = '#fff6e2'; g.fillRect(0, 0, WIDE, HIGH); }
  g.fillStyle = '#b50f26'; if (paper) { g.fillRect(0, 16, WIDE, 14); g.fillRect(0, 370, WIDE, 14); }
  g.textAlign = 'center'; g.font = font(100);
  const words = name.trim().split(/\s+/), ways = [[words.join(' ')], ...words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])];
  const best = ways.map((l) => { const k = l.map((x) => { const q = g.measureText(x); return { x, w: q.actualBoundingBoxLeft + q.actualBoundingBoxRight, up: q.actualBoundingBoxAscent, down: q.actualBoundingBoxDescent }; }), gap = 14 * (k.length - 1); return { k, gap, s: Math.min(1.7, ROOM / Math.max(...k.map((q) => q.w)), TALL / (k.reduce((n, q) => n + q.up + q.down, gap))) }; }).sort((a, b) => b.s / b.k.length ** 0.45 - a.s / a.k.length ** 0.45)[0];
  g.font = font(100 * best.s);
  let y = HIGH / 2 - best.s * (best.k.reduce((n, q) => n + q.up + q.down, best.gap)) / 2;
  for (const q of best.k) { g.fillText(q.x, WIDE / 2, y + q.up * best.s); y += (q.up + q.down + 14) * best.s; }
  return c;
}
