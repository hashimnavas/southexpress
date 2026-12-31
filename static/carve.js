// A name cut into wood: into the table and the top of the old radio on the front page (paper.js), and the same on the "Advertise with us" page (ads.js). The auto in the game uses the fitted letters too.
const font = (s) => `800 ${s}px Anek`;
export const fonts = () => Promise.allSettled([document.fonts.load(font(90), 'കേരളം'), document.fonts.load(font(90), 'News 1')]);
// Fits a name into a box, in one line or in two when that makes it much bigger. The real edges of the letters are measured, because Malayalam signs reach far up and down. Gives back a function that prints it, moved by dx and dy.
export function letters(g, name, [x, y, w, h], two = true) {
  g.textAlign = 'center'; g.font = font(100);
  const words = name.trim().split(/\s+/), ways = [[words.join(' ')], ...(two ? words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]) : [])];
  const best = ways.map((l) => { const k = l.map((t) => { const q = g.measureText(t); return { t, w: q.actualBoundingBoxLeft + q.actualBoundingBoxRight, up: q.actualBoundingBoxAscent, down: q.actualBoundingBoxDescent }; }), gap = 14 * (k.length - 1); return { k, s: Math.min(w / Math.max(...k.map((q) => q.w)), h / k.reduce((n, q) => n + q.up + q.down, gap)), gap }; }).sort((a, b) => b.s / b.k.length ** 0.45 - a.s / a.k.length ** 0.45)[0];
  const top = y + (h - best.s * best.k.reduce((n, q) => n + q.up + q.down, best.gap)) / 2;
  return (c, dx = 0, dy = 0) => { c.textAlign = 'center'; c.font = font(100 * best.s); let at = top; for (const q of best.k) { c.fillText(q.t, x + w / 2 + dx, at + q.up * best.s + dy); at += (q.up + q.down + 14) * best.s; } };
}
// The cut letters on a clear picture of w x h pixels. pale: dark polished wood shows its light inside. ad: with the small word for advertisement above the name, or left of it.
export async function carve(name, w, h, { pale = false, ad = '', two = true } = {}) {
  await fonts();
  const paper = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, [out, g] = paper(), [deep, d] = paper();
  const e = Math.max(1.5, h / 90), m = 4 * e, over = ad === 'over' ? h * 0.2 : 0, side = ad === 'side' ? w * 0.13 : 0;
  const parts = [letters(g, name, [m + side, m + over, w - 2 * m - side, h - 2 * m - over], two)];
  if (ad) parts.push(letters(g, 'പരസ്യം', over ? [m, m, w - 2 * m, over * 0.8] : [m, h * 0.3, side * 0.85, h * 0.4], false));
  const print = (c, x, y) => parts.forEach((p) => p(c, x, y));
  g.fillStyle = '#fff0d8'; g.globalAlpha = pale ? 0.35 : 0.6; print(g, e, e); g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; print(g); g.globalCompositeOperation = 'source-over';
  g.fillStyle = pale ? '#d2a673e0' : '#2a1206e0'; print(g);
  // the shadow of the upper edge inside the letters
  d.fillStyle = pale ? '#2a1206' : '#120602'; d.globalAlpha = 0.85; d.fillRect(0, 0, w, h); d.globalAlpha = 1; d.globalCompositeOperation = 'destination-out'; d.filter = `blur(${e * 0.8}px)`; print(d, e * 1.4, e * 1.6); d.filter = 'none'; d.globalCompositeOperation = 'destination-in'; print(d);
  g.drawImage(deep, 0, 0); return out;
}
// Lays a picture into four corners (upper left, upper right, lower left, lower right) in thin columns that overlap a little.
export function lay(g, ink, [a, b, c, d]) {
  const N = 160, w = ink.width / N, mix = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  for (let i = 0; i < N; i++) { const p = mix(a, b, i / N), q = mix(a, b, (i + 1) / N), r = mix(c, d, i / N); g.setTransform((q[0] - p[0]) / w, (q[1] - p[1]) / w, (r[0] - p[0]) / ink.height, (r[1] - p[1]) / ink.height, p[0], p[1]); g.drawImage(ink, i * w, 0, w, ink.height, 0, 0, w, ink.height); }
  g.setTransform(1, 0, 0, 1, 0, 0);
}
// The top of the radio in its two pictures, as parts of their width and height.
export const BRAND = { wide: [[0.150, 0.318], [0.676, 0.240], [0.142, 0.390], [0.690, 0.306]], tall: [[0.216, 0.088], [0.776, 0.132], [0.203, 0.160], [0.784, 0.198]] };
// Four corners on the table: middle, turn, width and height in metres.
export function corners([[x, y], turn, w, h]) {
  const C = Math.cos(turn), S = Math.sin(turn);
  return [[-w, h], [w, h], [-w, -h], [w, -h]].map(([u, v]) => [x + (u * C - v * S) / 2, y + (u * S + v * C) / 2]);
}
// Where the name is cut into the table on phones, wide screens (left of the glass) and narrower ones, clear of the glass, the paper and every festival table.
export const CUT = [[[0.186, -0.297], -0.03, 0.215, 0.085], [[-0.297, -0.074], 0.03, 0.18, 0.064], [[-0.148, -0.128], 0.03, 0.21, 0.07]];
