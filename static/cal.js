// The sponsor's calendar sheet that lies on the table: the shop's name on top, today and this month below.
// The front page (paper.js) and the sample on the "Advertise with us" page (ads.js) both use it, so they look the same.
import { label } from './band.js';
export const SHEET = { w: 0.19, h: 0.128 }; // metres on the table
export const PAD = 60; // room for the shadow, in pixels
const K = 5400; // pixels to a metre
export async function calendar(name, now = Date.now()) {
  const ink = await label(name, false), W = SHEET.w * K, H = SHEET.h * K, c = document.createElement('canvas'); c.width = W + 2 * PAD; c.height = H + 2 * PAD;
  const g = c.getContext('2d'), T = H * 0.52, d = new Date(now + 198e5), day = d.getUTCDate(), y = d.getUTCFullYear(), m = d.getUTCMonth();
  g.translate(PAD, PAD); g.shadowColor = '#000000a0'; g.shadowBlur = 34; g.shadowOffsetX = 14; g.shadowOffsetY = 16; g.fillStyle = '#fbf5e6'; g.fillRect(0, 0, W, H); g.shadowColor = 'transparent';
  g.fillStyle = '#b50f26'; g.fillRect(0, 0, W, 22); g.fillRect(0, T, W, 5);
  g.fillStyle = '#1b1719'; g.textAlign = 'left'; g.font = '700 34px Anek'; g.fillText('പരസ്യം', 24, 62);
  const h = T - 78, w = Math.min(W - 40, h * 710 / 290); g.drawImage(ink, 157, 55, 710, 290, (W - w) / 2, 66, w, w * 290 / 710);
  g.textAlign = 'center'; g.fillStyle = '#b50f26'; g.font = '800 190px Anek'; g.fillText(day, W * 0.2, T + 178); g.fillStyle = '#1b1719'; g.font = '700 48px Anek'; g.fillText(`${new Intl.DateTimeFormat('ml', { month: 'long', timeZone: 'UTC' }).format(d)} ${y}`, W * 0.2, T + 252, W * 0.36);
  const first = new Date(Date.UTC(y, m, 1)).getUTCDay(), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), rows = Math.ceil((first + days) / 7), x0 = W * 0.42, cw = W * 0.55 / 7, rh = (H - T - 24) / rows;
  g.font = `700 ${Math.min(38, rh * 0.8)}px Anek`;
  for (let n = 1; n <= days; n++) { const i = first + n - 1, x = x0 + (i % 7 + 0.5) * cw, b = T + 14 + (Math.floor(i / 7) + 0.78) * rh; if (n === day) { g.fillStyle = '#b50f26'; g.fillRect(x - cw * 0.42, b - rh * 0.72, cw * 0.84, rh * 0.94); g.fillStyle = '#fff'; } else g.fillStyle = i % 7 ? '#1b1719' : '#b50f26'; g.fillText(n, x, b); }
  return c;
}
// Where the picture (sheet and shadow) lies: its corners, upper left, upper right, lower left, lower right, for a middle point, a turn and a size.
export function corners([x, y], turn, k = 1) {
  const a = k * (SHEET.w / 2 + PAD / K), b = k * (SHEET.h / 2 + PAD / K), C = Math.cos(turn), S = Math.sin(turn);
  return [[-a, b], [a, b], [-a, -b], [a, -b]].map(([u, v]) => [x + u * C - v * S, y + u * S + v * C]);
}
