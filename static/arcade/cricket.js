// Cricket, seen from behind the batter. Five overs, one wicket.
import { BALLS, ballOf, EDGE, FOUR, LATE, ONE, REST, shot, SIX, TWO } from './rules.js';
import { circle, layer, limb, palm, path, sound } from './kit.js';
const W = 480, H = 640, HOLD = { six: 112, four: 84, out: 92 }, PARTY = 230;
const SAY = { six: 'സിക്സർ!', four: 'ഫോർ!', edge: 'എഡ്ജ്!', left: 'വിട്ടു', miss: 'ബീറ്റൺ!', bowled: 'ബൗൾഡ്!', caught: 'ക്യാച്ച്!' };
// The shirt carries the player's nickname, and the number of letters in it.
export function shirt(nick) {
  const name = (nick || '').trim() || 'KERALA';
  return { name, number: [...new Intl.Segmenter('ml', { granularity: 'grapheme' }).segment(name)].filter((g) => /\p{L}/u.test(g.segment)).length };
}
let wear = shirt();
const F = (n, w = 800) => `${w} ${n}px Anek,sans-serif`;
// Depth 0 is the bowler's hand, 1 the bat. x and h are pixels at the bat.
const at = (u, x = 0, h = 0) => { const s = 1 / (1 + 2.6 * (1 - Math.min(u, 1.24))); return { s, x: 245 + x * s, y: 245 + 345 * s - h * s }; };
// The same field by size: s is 1 at the bat, about 0.084 at the far rope.
const spot = (s, x = 0, h = 0) => ({ s, x: 245 + x * s, y: 245 + 345 * s - h * s });

// The ground reaches far past the picture, so that a full screen has no edges.
const L = -560, T = -340, R = W + 560, B = 830;
// The boards along the boundary. A sponsor's name takes turns with the word for advertisement.
function boards(c, texts, wide = 160) {
  c.fillStyle = '#f5f0e2'; c.fillRect(L, 246, R - L, 18); c.fillStyle = '#a80d23'; c.font = F(13); c.textAlign = 'center';
  for (let x = L + 80, i = 0; x < R; x += wide, i++) c.fillText(texts[i % texts.length], x, 260, wide - 8);
}
const ground = layer(R - L, B - T, (c) => {
  c.translate(-L, -T);
  const sky = c.createLinearGradient(0, -120, 0, 230); sky.addColorStop(0, '#0d2c49'); sky.addColorStop(0.7, '#e58a4e'); sky.addColorStop(1, '#f8c777');
  c.fillStyle = sky; c.fillRect(L, T, R - L, 260 - T);
  circle(c, 418, 150, 22, '#ffe9b0');
  c.fillStyle = '#2b4a4a'; const hills = [[L, 262]]; for (let x = L; x <= R; x += 20) hills.push([x, 156 - Math.sin(x / 47) * 13 - Math.sin(x / 90 + 1) * 12]); hills.push([R, 262]); path(c, hills);
  for (let x = L + 30; x < R; x += 1) if (x % 97 === 18 || x % 131 === 60) palm(c, x, 194, 0.46, '#17302f', '#1d3d38');
  c.fillStyle = '#20313d'; c.fillRect(L, 168, R - L, 94); c.fillStyle = '#37505f'; c.fillRect(L, 158, R - L, 12);
  const col = ['#f2c14e', '#e8593c', '#f5f0e2', '#3f8fc5', '#2f9c6a', '#f08a9b'];
  let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let y = 178; y < 246; y += 8) for (let x = L + (y / 8 % 2) * 4; x < R; x += 8) { circle(c, x, y + r() * 2, 2.6, ['#6b4230', '#8a5a3e', '#4d2f22'][Math.floor(r() * 3)]); c.fillStyle = col[Math.floor(r() * 6)]; c.fillRect(x - 3, y + 3, 6, 5); }
  for (const x of [-360, -130, 74, 406, 610, 840]) { c.fillStyle = '#14242e'; c.fillRect(x - 3, 58, 6, 112); c.fillRect(x - 26, 40, 52, 24); for (let i = 0; i < 8; i++) circle(c, x - 19 + (i % 4) * 12.6, 46 + Math.floor(i / 4) * 11, 4.2, '#fff6d6'); }
  c.fillStyle = '#14242e'; c.fillRect(150, 150, 8, 20); c.fillRect(322, 150, 8, 20);
  boards(c, ['സൗത്ത് എക്സ്പ്രസ്സ്']);
  const g = c.createLinearGradient(0, 264, 0, H); g.addColorStop(0, '#4c9a45'); g.addColorStop(1, '#2c7536'); c.fillStyle = g; c.fillRect(L, 264, R - L, B - 264);
  for (let i = -30; i < 31; i += 2) { c.fillStyle = '#ffffff12'; path(c, [[245 + i * 34, 264], [245 + (i + 1) * 34, 264], [245 + (i + 1) * 290, B], [245 + i * 290, B]]); }
  c.strokeStyle = '#ffffffe0'; c.lineWidth = 4; c.beginPath(); c.ellipse(240, 470, 660, 196, 0, Math.PI, 2 * Math.PI); c.stroke();
  const a = at(-0.12, -118), b = at(-0.12, 118), d = at(1.15, 118), e = at(1.15, -118), p = c.createLinearGradient(0, a.y, 0, H); p.addColorStop(0, '#d9b982'); p.addColorStop(1, '#c39a5e'); c.fillStyle = p; path(c, [[a.x, a.y], [b.x, b.y], [d.x, d.y], [e.x, e.y]]);
  c.strokeStyle = '#fff'; for (const u of [0.02, 0.965]) { const l = at(u, -118), m = at(u, 118); c.lineWidth = 4.500 * l.s; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(m.x, m.y); c.stroke(); }
}, 1.5);

function stumps(c, u, broken = 0, side = 1) {
  const p = at(u), h = 118 * p.s;
  c.lineCap = 'round';
  for (const i of [-1, 0, 1]) {
    c.save(); c.translate(p.x + i * 15 * p.s, p.y); if (broken) { c.translate(side * i * broken * 14, -broken * 16 * (i ? 1 : 0.300)); c.rotate(i * broken * 0.500 + side * broken * 0.220); }
    c.strokeStyle = '#8a6128'; c.lineWidth = 8 * p.s; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke(); c.strokeStyle = '#f4d58c'; c.lineWidth = 4 * p.s; c.beginPath(); c.moveTo(-p.s, 0); c.lineTo(-p.s, -h); c.stroke(); c.restore();
  }
  if (!broken) { c.strokeStyle = '#d8453a'; c.lineWidth = 5 * p.s; c.beginPath(); c.moveTo(p.x - 17 * p.s, p.y - h); c.lineTo(p.x + 17 * p.s, p.y - h); c.stroke(); } else for (const i of [-1, 1]) { c.save(); c.translate(p.x + i * broken * 46, p.y - h - broken * 60 + broken ** 2 * 50); c.rotate(broken * 5 * i); c.fillStyle = '#ff6a55'; c.fillRect(-8, -2.500, 16, 5); c.restore(); }
}
// The five bowlers look and move differently. k: 0 to 1 through the run-up; after: steps since the ball left the hand.
const LOOK = { fast: { skin: '#7a4c33', band: '#fff', far: 0.3 }, left: { skin: '#a56c48', hair: '#3a2418', far: 0.3 }, medium: { skin: '#8f5d40', cap: '#127a4b', far: 0.24 }, leg: { skin: '#b57a52', cap: '#f5f0e2', far: 0.13 }, off: { skin: '#6d432d', hair: '#17110e', beard: true, far: 0.13 } };
function bowler(c, by, k, after) {
  const o = LOOK[by.id], slow = by.run < 50, p = at(-0.02 - o.far * (1 - k)), s = p.s * 1.3, w = after < 0 ? Math.sin(k * (slow ? 17 : 30)) : Math.max(0, 1 - after / 26) * 0.8, leap = after < 0 && k > 0.86 ? Math.sin((k - 0.86) / 0.14 * Math.PI) * 16 : 0;
  c.save(); c.translate(p.x - by.arm * 34 * p.s, p.y - (after < 0 ? Math.abs(w) * 4 * s : 0)); c.scale(s * by.arm, s);
  c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(0, 4, 48, 9, 0, 0, 7); c.fill(); c.translate(0, -leap);
  limb(c, [[-8, -92], [-12 - w * 20, -48], [-14 - w * 34, 0]], 21, '#f4c430'); limb(c, [[8, -92], [12 + w * 20, -48], [14 + w * 34, 0]], 21, '#dcab1c');
  const bow = after < 0 ? 0 : Math.min(0.5, after / 24) * Math.max(0, 1 - after / 60); c.translate(0, -92); c.rotate(bow * 0.4); c.translate(0, 92);
  limb(c, [[0, -160], [0, -96]], 44, '#f4c430'); c.fillStyle = '#127a4b'; c.fillRect(-22, -122, 44, 9);
  // The bowling arm swings right over; the other one pulls down.
  const turn = after >= 0 ? 0.35 + Math.min(1, after / 12) * 2.2 : k > 0.74 ? -3.6 + (k - 0.74) / 0.26 * 3.75 : w * 0.8 + Math.PI, up = after < 0 && k > 0.74 && k < 0.95;
  limb(c, up ? [[-20, -160], [-32, -196], [-26, -226]] : [[-20, -160], [-40, -128], [-26, -104]], 14, o.skin);
  c.save(); c.translate(20, -162); c.rotate(turn); limb(c, [[0, 0], [5, -34], [3, -68]], 14, o.skin); if (after < 0) ball(c, 3, -80, 10, k * 9); c.restore();
  circle(c, 0, -196, 20, o.skin); c.fillStyle = o.cap || o.hair || '#17110e'; c.beginPath(); c.arc(0, -200, 21, Math.PI, 0); c.fill(); if (o.cap) c.fillRect(-23, -204, 46, 7); if (o.band) { c.fillStyle = o.band; c.fillRect(-20, -207, 40, 6); }
  if (o.beard) { c.beginPath(); c.arc(0, -192, 19, 0.3, Math.PI - 0.3); c.fill(); } circle(c, -7, -196, 2.4, '#1b1719'); circle(c, 7, -196, 2.4, '#1b1719'); c.restore();
}
// Text made small enough for its place.
function fit(c, text, x, y, px, room) { c.font = F(px); const w = c.measureText(text).width; if (w > room) c.font = F(px * room / w); c.fillText(text, x, y); }
const POSE = [[-1, 0.420], [0, 0.420], [0.18, -0.700], [0.46, 0.500], [0.7, 2.500], [1, 3.700]];
function batter(c, k, idle, step) { // k: 0 to 1 through the swing; step: how far across the batter goes to reach the ball
  c.save(); c.translate(step, 0);
  let a = POSE.at(-1)[1]; for (let i = 1; i < POSE.length; i++) if (k <= POSE[i][0]) { const [x, m] = POSE[i - 1], [y, n] = POSE[i]; a = m + (n - m) * (k - x) / (y - x); break; }
  if (k <= 0) a += Math.sin(idle * 0.12) * 0.050;
  const lean = Math.max(0, Math.sin(Math.min(1, k) * Math.PI)) * 9;
  c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(150, 612, 84, 13, 0, 0, 7); c.fill();
  for (const [x, f, t] of [[122, 108, '#e9e4d6'], [172, 184, '#fbf7ea']]) { limb(c, [[x + 6 + lean, 498], [f + 4, 552], [f, 604]], 36, t); c.strokeStyle = '#b9b19c'; c.lineWidth = 2; for (const d of [-7, 1, 9]) { c.beginPath(); c.moveTo(f + d + 4, 548); c.lineTo(f + d, 598); c.stroke(); } limb(c, [[f - 6, 608], [f + 16, 608]], 17, '#f8f8f4'); }
  const bat = () => { c.save(); c.translate(172 + lean, 424); c.rotate(-a); limb(c, [[-12, 0], [10, 30], [0, 62]], 21, '#1f5fae'); limb(c, [[14, 4], [22, 34], [2, 64]], 19, '#2a74cc'); circle(c, 0, 68, 14, '#f7f4ea'); circle(c, 2, 82, 13, '#e6e0ce'); c.fillStyle = '#7a1f22'; c.fillRect(-5, 88, 10, 26); c.beginPath(); c.moveTo(-9, 112); c.lineTo(9, 112); c.quadraticCurveTo(18, 118, 18, 130); c.lineTo(17, 206); c.quadraticCurveTo(0, 220, -17, 206); c.lineTo(-18, 130); c.quadraticCurveTo(-18, 118, -9, 112); c.fillStyle = '#e8c68a'; c.fill(); c.fillStyle = '#c99c58'; c.fillRect(8, 122, 7, 84); c.fillStyle = '#a80d23'; c.fillRect(-13, 146, 19, 26); c.restore(); };
  const front = k > 0.55; if (front) bat();
  c.fillStyle = '#1f5fae'; c.beginPath(); c.moveTo(108 + lean, 410); c.quadraticCurveTo(150 + lean, 388, 194 + lean, 410); c.lineTo(188 + lean, 512); c.quadraticCurveTo(150, 526, 112 + lean, 512); c.fill(); c.fillStyle = '#184d90'; c.beginPath(); c.moveTo(108 + lean, 410); c.lineTo(130 + lean, 402); c.lineTo(132 + lean, 518); c.lineTo(112 + lean, 512); c.fill();
  c.fillStyle = '#ffb02e'; c.font = F(44); c.textAlign = 'center'; c.fillText(wear.number, 148 + lean, 468); c.fillStyle = '#fff'; const [one, ...more] = wear.name.split(' '); if (more.length && wear.name.length > 9) { fit(c, one, 149 + lean, 489, 18, 70); fit(c, more.join(' '), 149 + lean, 507, 18, 70); } else fit(c, wear.name, 149 + lean, 497, 22, 70);
  if (!front) bat();
  circle(c, 156 + lean, 374, 28, '#17427d'); c.fillStyle = '#0f3160'; c.beginPath(); c.arc(156 + lean, 374, 28, 2, 4.300); c.fill(); c.fillStyle = '#17427d'; c.fillRect(170 + lean, 366, 25, 8); c.strokeStyle = '#c9ccd2'; c.lineWidth = 2.500; for (const y of [380, 388]) { c.beginPath(); c.moveTo(176 + lean, y); c.lineTo(193 + lean, y); c.stroke(); }
  c.restore();
}
// A red ball with a white rim and a seam that turns, so it can be seen on grass, pitch and crowd alike.
function ball(c, x, y, r, spin) {
  circle(c, x, y, r + Math.max(1.200, r * 0.14), '#fff'); circle(c, x, y, r, '#d1122a'); circle(c, x - r * 0.3, y - r * 0.35, r * 0.28, '#ff8b86');
  c.save(); c.translate(x, y); c.rotate(spin); c.strokeStyle = '#ffe9d8'; c.lineWidth = Math.max(1, r * 0.17); c.beginPath(); c.ellipse(0, 0, r * 0.3, r * 0.94, 0, 0, 7); c.stroke(); c.restore();
}
const size = (s) => 4.600 + 10.500 * s;
// Where the ball is on its way to the bat (u: 0 hand, 1 bat).
function coming(b, u) {
  const n = Math.min(1, u / b.bounce), m = b.bounce < 1 ? Math.max(0, (u - b.bounce) / (1 - b.bounce)) : 0, hand = b.by.arm * -16;
  const x = hand + (b.line - hand) * Math.min(1, u) + b.swing * Math.sin(n * Math.PI) + b.turn * m, h = u < b.bounce ? 215 * (1 - n ** 2) + b.loop * Math.sin(n * Math.PI) + 9 : 9 + b.loft * Math.sin(Math.min(1.25, m) * 1.5) / Math.sin(1.5);
  return { ...at(u, x, h), g: at(u, x), side: x, h };
}
// Fielders: size and place. A hit goes to one of them, or between them.
const MEN = [[0.2, -700], [0.17, 760], [0.115, -1500], [0.115, 1350], [0.1, 420], [0.1, -560], [0.26, 640]];
// Where a hit goes: to the side that was tapped. With the space bar, early shots go left and late ones right.
function going(b, res, off, side) {
  const d = side || Math.sign(off) || b.side, start = coming(b, 1), from = { x: start.side, h: Math.max(30, start.h) };
  if (res.how === 'six') return { from, s: 0.07, x: d * (1850 + b.luck * 700), h: 900, up: 880, time: 74 };
  if (res.how === 'four') return { from, s: 0.083, x: d * (900 + b.luck * 700), h: 0, up: 0, time: 62, hop: 5 };
  const man = res.how === 'edge' ? null : d < 0 ? (b.luck < 0.5 ? 0 : 2) : b.luck < 0.5 ? 1 : 6;
  if (!man && man !== 0) return { from, s: 0.55, x: d * 420, h: 0, up: 60, time: 40, hop: 2 };
  const [s, x] = MEN[man]; return res.how === 'caught' ? { from, s, x, h: 215, up: 900, time: 58, man } : { from, s, x, h: 0, up: 0, time: 42, hop: 3, man };
}
function along(w, k) {
  const s = 1 / (1 + (1 / w.s - 1) * k), x = w.from.x * (1 - k) + w.x * k, h = w.from.h * (1 - k) + w.h * k + 4 * k * (1 - k) * w.up + (w.hop ? Math.abs(Math.sin(k * w.hop * Math.PI)) * 60 * (1 - k) : 0);
  return { ...spot(s, x, h), g: spot(s, x) };
}
function fielder(c, s, x, pose, t) {
  const p = spot(s, x); c.save(); c.translate(p.x, p.y); c.scale(s * 1.150, s * 1.150); const run = pose === 'run' ? Math.sin(t * 0.7) * 26 : 0;
  c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(0, 2, 40, 8, 0, 0, 7); c.fill();
  limb(c, [[-8, -90], [-14 - run, 0]], 22, '#f4c430'); limb(c, [[8, -90], [14 + run, 0]], 22, '#dcab1c'); limb(c, [[0, -158], [0, -96]], 44, '#f4c430');
  for (const d of [-1, 1]) limb(c, pose === 'catch' ? [[d * 20, -156], [d * 26, -196], [d * 6, -216]] : [[d * 20, -156], [d * 36, -120], [d * 24, -96]], 14, '#8a5a3e');
  circle(c, 0, -190, 18, '#8a5a3e'); c.fillStyle = '#127a4b'; c.beginPath(); c.arc(0, -194, 19, Math.PI, 0); c.fill(); c.restore();
}
// Dancers at the rope after a six.
function dancer(c, x, y, k, t, n) {
  const beat = t * 0.26, b = Math.sin(beat), hop = Math.abs(b) * 9, d = n % 2 ? -1 : 1, move = Math.floor(t / 37) % 3, skin = ['#a86f4b', '#8a5638', '#c08a63'][n % 3];
  c.save(); c.translate(x, y); c.scale(k * d, k); c.fillStyle = '#00000035'; c.beginPath(); c.ellipse(0, 2, 30, 6, 0, 0, 7); c.fill(); c.translate(0, -hop);
  const kick = move === 2 && b > 0; limb(c, [[-7, -62], [-10 - b * 4, -32], [-10, 0]], 11, '#1b2f57'); limb(c, kick ? [[7, -62], [30, -62], [54, -72 - b * 14]] : [[7, -62], [11 + b * 4, -32], [11, 0]], 11, '#1b2f57');
  circle(c, -9, 0, 6.500, '#fff'); if (kick) circle(c, 56, -73 - b * 14, 6.500, '#fff'); else circle(c, 12, 0, 6.500, '#fff');
  c.fillStyle = '#d1122a'; path(c, [[-13, -84], [13, -84], [25 + b * 4, -52], [-25 + b * 4, -52]]); c.fillStyle = '#ffd23f'; path(c, [[-25 + b * 4, -56], [25 + b * 4, -56], [25 + b * 4, -51], [-25 + b * 4, -51]]);
  c.fillStyle = '#d1122a'; c.beginPath(); c.roundRect(-14, -118, 28, 38, 8); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(-14, -88, 28, 5);
  const arms = move === 0 ? [[-1, -0.5 + b * 0.9], [1, -0.5 - b * 0.9]] : move === 1 ? [[-1, -1.2 + Math.abs(b) * 0.5], [1, -1.2 + Math.abs(b) * 0.5]] : [[-1, b * 0.5], [1, -0.9]];
  for (const [e, a] of arms) { const X = e * (14 + Math.cos(a) * 34), Y = -112 + Math.sin(a) * 38; limb(c, [[e * 13, -112], [X, Y]], 8, skin); for (let i = 0; i < 7; i++) circle(c, X + Math.cos(i * 0.9 + beat) * 8, Y + Math.sin(i * 0.9 + beat) * 8, 6, i % 2 ? '#ffd23f' : '#ff5a3d'); circle(c, X, Y, 7, '#fff0a8'); }
  c.fillStyle = '#1d130f'; c.beginPath(); c.ellipse(-13 - b * 4, -134, 7, 17, 0.4 + b * 0.35, 0, 7); c.fill(); circle(c, 0, -139, 14.500, '#1d130f'); circle(c, 1, -136, 12.500, skin); c.fillStyle = '#1d130f'; c.beginPath(); c.arc(1, -140, 13, Math.PI, 0); c.fill();
  circle(c, -3, -136, 1.700, '#1b1719'); circle(c, 6, -136, 1.700, '#1b1719'); c.strokeStyle = '#fff'; c.lineWidth = 2.400; c.beginPath(); c.arc(1.500, -132.500, 4.500, 0.2, Math.PI - 0.2); c.stroke(); c.restore();
}
// Big hands clapping for a four.
function hands(c, x, y, k, t, col) {
  const g = Math.abs(Math.sin(t * 0.33)) * 15; c.save(); c.translate(x, y); c.scale(k, k);
  for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.translate(g + 2, 0); c.rotate(g * 0.028); limb(c, [[8, 34], [10, 62]], 17, d > 0 ? '#1f5fae' : '#b3202a'); c.fillStyle = col; c.beginPath(); c.roundRect(-1, 2, 19, 34, 8); c.fill(); for (let i = 0; i < 4; i++) limb(c, [[3 + i * 4.600, 8], [2 + i * 5, -14 - [4, 8, 7, 1][i]]], 4.800, col); limb(c, [[2, 20], [-6 + g * 0.2, 6]], 5.500, col); c.restore(); }
  if (g < 4) { c.strokeStyle = '#fff6d6'; c.lineWidth = 3; for (const a of [-2.3, -1.9, -1.57, -1.2, -0.85]) { c.beginPath(); c.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); c.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); c.stroke(); } } c.restore();
}
// Fifty: the bat goes up, with a smile. Hundred: the helmet comes off, and a tear or two.
function party(c, s, calm, V) {
  const t = s.party, big = s.mark === 100, k = Math.min(1, t / 16), out = Math.min(1, (PARTY - t) / 14), b = calm ? 0 : Math.sin(t * 0.09), skin = '#b27850', dark = '#96603d';
  c.save(); c.globalAlpha = Math.min(k, out); c.save(); c.translate(240, 320); c.scale(2.3, 2.3); c.translate(-240, -214); c.drawImage(ground, L, T, R - L, B - T); c.restore(); c.fillStyle = '#0c1c2c70'; c.fillRect(V.l - 20, V.t - 20, V.r - V.l + 40, V.b - V.t + 40);
  if (!calm) for (let i = 0; i < 60; i++) { const x = V.l + (i * 137.5) % (V.r - V.l), y = V.t + ((i * 71 + t * (2 + i % 3)) % (V.b - V.t)); c.save(); c.translate(x, y); c.rotate(t * 0.08 + i); c.fillStyle = ['#ffd23f', '#ff5a3d', '#fff', '#3fa7e0'][i % 4]; c.fillRect(-4, -6, 8, 12); c.restore(); }
  c.translate(240, 660 + (1 - k) * 90 + b * 4); c.scale(1.12, 1.12);
  // the raised bat, or the bat held low and the helmet up
  const arm = (d, lift, hold) => { const X = d * (142 + lift * 10), Y = -190 - lift * 190 + b * 5; limb(c, [[d * 92, -205], [d * (150 - lift * 12), -190 - lift * 70]], 52, '#1f5fae'); limb(c, [[d * (150 - lift * 12), -190 - lift * 70], [X - d * 14, Y]], 34, skin); hold(X - d * 14, Y); };
  const glove = (x, y) => { circle(c, x, y, 25, '#f7f4ea'); for (let i = 0; i < 4; i++) { c.fillStyle = '#cfc7b2'; c.fillRect(x - 20, y - 15 + i * 8, 40, 2.500); } };
  const bat = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#7a1f22'; c.fillRect(-7, -62, 14, 90); c.fillStyle = '#e8c68a'; c.beginPath(); c.roundRect(-25, -238, 50, 182, 12); c.fill(); c.fillStyle = '#c99c58'; c.fillRect(12, -232, 9, 170); c.fillStyle = '#a80d23'; c.fillRect(-18, -170, 28, 50); c.restore(); };
  const helmet = (x, y, a, worn) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#17427d'; c.beginPath(); c.arc(0, 0, 70, Math.PI * 0.98, Math.PI * 2.02); c.quadraticCurveTo(76, 26, 64, 40); c.lineTo(52, 8); c.lineTo(-52, 8); c.lineTo(-64, 40); c.quadraticCurveTo(-76, 26, -70, 0); c.fill(); c.fillStyle = '#0f3160'; c.beginPath(); c.roundRect(-66, -10, 132, 17, 8); c.fill(); circle(c, 0, -40, 13, '#ffb02e'); if (!worn) { c.strokeStyle = '#c9ccd2'; c.lineWidth = 4; for (const g of [26, 42]) { c.beginPath(); c.moveTo(-58, g - 6); c.quadraticCurveTo(0, g + 14, 58, g - 6); c.stroke(); } } c.restore(); };
  c.fillStyle = '#1f5fae'; c.beginPath(); c.moveTo(-124, 260); c.lineTo(-112, -190); c.quadraticCurveTo(-60, -238, 0, -232); c.quadraticCurveTo(60, -238, 112, -190); c.lineTo(124, 260); c.fill(); c.fillStyle = '#ffb02e'; path(c, [[-112, -120], [112, -120], [113, -108], [-113, -108]]); c.textAlign = 'center'; c.font = F(46); c.fillText(wear.number, 0, -72); c.fillStyle = '#fff'; fit(c, wear.name, 0, -134, 36, 176);
  if (big) { arm(-1, 1, (x, y) => { helmet(x + 2, y - 26, -0.25 + b * 0.05); glove(x, y); }); arm(1, 0.86, (x, y) => { bat(x, y, 0.3 + b * 0.05); glove(x, y); }); } else { arm(1, 1, (x, y) => { bat(x, y, 0.14 + b * 0.11); glove(x, y); }); limb(c, [[-92, -205], [-140, -120], [-98, -52]], 50, '#1f5fae'); glove(-94, -46); }
  limb(c, [[0, -250], [0, -222]], 50, dark); c.save(); c.translate(0, -300); c.rotate(big ? -0.05 + b * 0.02 : b * 0.04);
  for (const d of [-1, 1]) { c.fillStyle = dark; c.beginPath(); c.ellipse(d * 61, 4, 11, 18, 0, 0, 7); c.fill(); }
  c.fillStyle = skin; c.beginPath(); c.moveTo(-60, -20); c.bezierCurveTo(-64, 60, -30, 84, 0, 84); c.bezierCurveTo(30, 84, 64, 60, 60, -20); c.bezierCurveTo(56, -78, -56, -78, -60, -20); c.fill();
  c.fillStyle = '#2a1a13d0'; c.beginPath(); c.moveTo(-60, 14); c.bezierCurveTo(-60, 64, -30, 86, 0, 86); c.bezierCurveTo(30, 86, 60, 64, 60, 14); c.bezierCurveTo(50, 42, 38, 26, 0, 25); c.bezierCurveTo(-38, 26, -50, 42, -60, 14); c.fill();
  if (big) { c.fillStyle = '#1b110d'; c.beginPath(); c.moveTo(-64, -6); c.bezierCurveTo(-76, -86, -30, -96, 0, -92); c.bezierCurveTo(34, -98, 76, -84, 64, -6); c.bezierCurveTo(56, -46, 30, -52, 0, -48); c.bezierCurveTo(-30, -52, -56, -46, -64, -6); c.fill(); for (let i = 0; i < 9; i++) circle(c, -56 + i * 14, -66 - Math.sin(i / 8 * Math.PI) * 24, 13, '#1b110d'); }
  c.strokeStyle = '#1b110d'; c.lineCap = 'round'; c.lineWidth = 6; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 40, big ? -24 : -30); c.quadraticCurveTo(d * 27, big ? -36 : -40, d * 13, big ? -34 : -30); c.stroke(); }
  // eyes on the reader; for the hundred they are wet and close now and then
  const blink = big ? (t % 70 > 44 ? 0.12 : 0.72) : t % 80 > 75 ? 0.1 : 1; for (const d of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(d * 26, -10, 13, 9 * blink, 0, 0, 7); c.fill(); if (blink > 0.3) { circle(c, d * 26, -9, 6.500 * Math.min(1, blink + 0.1), '#3a2116'); circle(c, d * 26 + 2, -12, 2.200, '#fff'); } else { c.strokeStyle = '#1b110d'; c.lineWidth = 4; c.beginPath(); c.arc(d * 26, -16, 13, 0.4, Math.PI - 0.4); c.stroke(); } if (big) { c.strokeStyle = '#d8efff'; c.lineWidth = 3; c.beginPath(); c.arc(d * 26, -8, 12, 0.5, Math.PI - 0.5); c.stroke(); } }
  c.strokeStyle = dark; c.lineWidth = 5; c.beginPath(); c.moveTo(2, -4); c.quadraticCurveTo(11, 14, 0, 18); c.stroke();
  const m = big ? 17 + b * 2 : 27; c.fillStyle = '#5a1518'; c.beginPath(); c.moveTo(-m, 38); c.quadraticCurveTo(0, big ? 44 : 40, m, 38); c.quadraticCurveTo(m * 0.6, big ? 56 : 66, 0, big ? 57 : 67); c.quadraticCurveTo(-m * 0.6, big ? 56 : 66, -m, 38); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-m + 4, 40); c.quadraticCurveTo(0, big ? 45 : 42, m - 4, 40); c.quadraticCurveTo(0, big ? 53 : 57, -m + 4, 40); c.fill();
  if (big) for (const [d, o] of [[-1, 0], [1, 46]]) { const q = ((t + o) % 92) / 92, y = 2 + q * 62, x = d * (31 + q * 5); c.globalAlpha = Math.min(k, out) * (q > 0.85 ? (1 - q) / 0.15 : 1) * 0.92; c.strokeStyle = '#cfeaff90'; c.lineWidth = 3; c.beginPath(); c.moveTo(d * 31, 0); c.lineTo(x, y); c.stroke(); circle(c, x, y, 5, '#cfeaff'); c.fillStyle = '#cfeaff'; path(c, [[x - 4, y - 1], [x, y - 12], [x + 4, y - 1]]); c.globalAlpha = Math.min(k, out); }
  c.restore(); if (!big) { helmet(0, -326, b * 0.04, true); c.strokeStyle = '#c9ccd2'; c.lineWidth = 4; c.beginPath(); c.moveTo(-60, -292); c.quadraticCurveTo(-58, -224, 0, -210); c.quadraticCurveTo(58, -224, 60, -292); c.stroke(); }
  c.restore(); c.save(); c.globalAlpha = Math.min(k, out); c.textAlign = 'center'; c.lineJoin = 'round'; c.font = F(76); c.lineWidth = 16; c.strokeStyle = '#5a0713'; c.fillStyle = '#ffd23f'; const word = big ? 'സെഞ്ച്വറി!' : s.mark === 50 ? 'അർധസെഞ്ച്വറി!' : '150!'; if (word.length > 11) c.font = F(56); c.strokeText(word, 240, 628); c.fillText(word, 240, 628); c.restore();
}
// The big screen between the lights: score of the over, the bowler, then the result.
function screen(c, s) {
  const r = s.res, b = s.ball; c.save(); c.fillStyle = '#0b141b'; c.beginPath(); c.roundRect(122, 62, 236, 92, 6); c.fill(); c.strokeStyle = '#4e6675'; c.lineWidth = 3; c.stroke(); c.textAlign = 'center';
  if (r && !(s.t > 60 && !r.out)) {
    const good = r.runs >= 4, t = r.how === 'run' ? `${r.runs} റൺസ്`.replace('1 റൺസ്', '1 റൺ') : SAY[r.how]; c.fillStyle = r.out ? '#ff6a57' : r.runs === 6 ? '#ffd23f' : '#fff'; if (good && s.t % 16 > 11) c.globalAlpha = 0.45; c.font = F(good || r.out ? 47 : 36); c.fillText(t, 240, good || r.out ? 122 : 114); c.globalAlpha = 1; c.fillStyle = '#9fd0e6'; c.font = F(15, 700); c.fillText(`${b.name} · ${b.kph} km/h`, 240, 145);
  } else {
    c.fillStyle = '#fff'; c.font = F(21); c.fillText(`ഓവർ ${Math.floor(s.i / 6)}.${s.i % 6} / 5`, 240, 87); c.fillStyle = '#9fd0e6'; c.font = F(16, 700); c.fillText(b.by.title, 240, 108);
    const over = s.log.slice(Math.floor(s.i / 6) * 6); for (let k = 0; k < 6; k++) { const x = 160 + k * 32, v = over[k]; circle(c, x, 132, 12.500, v === undefined ? '#22333f' : v === 6 ? '#ffd23f' : v === 4 ? '#3fae6a' : '#e9e4d6'); if (v !== undefined) { c.fillStyle = '#1b1719'; c.font = F(16); c.fillText(v || '•', x, 138); } }
  } c.restore();
}
// How well the shot was timed. The pointer runs with the ball and stops where the bat came down.
const PX = 6;
function gauge(c, s, V) {
  const y = Math.min(V.b - 26, H - 16 + (V.b - H) * 0.55), x = 240, off = s.off ?? (s.phase === 'fly' ? s.t - s.ball.steps : s.res ? 99 : -99), w = 21 * PX;
  c.save(); c.fillStyle = '#1b1719d8'; c.beginPath(); c.roundRect(x - w - 6, y - 13, 2 * w + 12, 26, 13); c.fill(); c.beginPath(); c.roundRect(x - w, y - 8, 2 * w, 16, 8); c.clip();
  for (const [n, col] of [[21, '#8c1626'], [EDGE, '#d1482f'], [ONE, '#e9a23b'], [TWO, '#e8d25a'], [FOUR, '#4fb768'], [SIX, '#ffffff']]) { c.fillStyle = col; const h = (n + 0.5) * PX; c.fillRect(x - h, y - 8, 2 * h, 16); } c.restore();
  c.save(); c.textAlign = 'center'; c.fillStyle = '#1b1719'; c.font = F(15); c.fillText('6', x, y + 5); c.font = F(12); for (const d of [-1, 1]) { c.fillText('4', x + d * 4 * PX, y + 4); c.fillText('2', x + d * 7 * PX, y + 4); c.fillText('1', x + d * 10 * PX, y + 4); }
  if (Math.abs(off) <= 21) { const X = x + off * PX; c.fillStyle = '#fff'; c.strokeStyle = '#1b1719'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X, y - 5); c.lineTo(X - 9, y - 22); c.lineTo(X + 9, y - 22); c.closePath(); c.stroke(); c.fill(); if (s.off !== null) { c.strokeStyle = '#1b1719'; c.lineWidth = 3; c.beginPath(); c.moveTo(X, y - 8); c.lineTo(X, y + 8); c.stroke(); } } c.restore();
}

export default {
  id: 'cricket', title: 'ക്രിക്കറ്റ്', unit: 'റൺസ്', how: '5 ഓവർ, 5 ബൗളർമാർ, ഒറ്റ വിക്കറ്റ്. പന്ത് ബാറ്റിലെത്തുമ്പോൾ തൊടുക: സൂചി നടുവിലെങ്കിൽ സിക്സർ! വലത്തു തൊട്ടാൽ പന്ത് വലത്തോട്ട്, ഇടത്തു തൊട്ടാൽ ഇടത്തോട്ട്. സ്റ്റമ്പിനു പുറത്തേക്കുള്ള പന്ത് വിടാം.', keys: 'ക്ലിക്ക് അല്ലെങ്കിൽ ← → · P നിർത്താൻ · F മുഴുവൻ സ്ക്രീൻ',
  start: (seed) => ({ seed, i: 0, phase: 'run', t: 0, clock: 0, off: null, side: 0, swung: -1, score: 0, moves: [], log: [], res: null, way: null, party: 0, mark: 0, ball: ballOf(seed, 0), over: false }),
  last: (s) => (s.res?.out ? '' : '5 ഓവർ പൂർത്തിയാക്കി!'),
  sponsor(name) { boards(ground.getContext('2d'), [`പരസ്യം · ${name}`], 200); },
  wear(nick) { wear = shirt(nick); },
  act(s, side) { if (s.phase === 'party') { if (s.party > 40) s.party = Math.max(s.party, PARTY - 14); } else if (s.phase === 'fly' && s.off === null) { s.off = s.t - s.ball.steps; s.swung = 0; s.side = side; sound.play('swish'); } },
  step(s) {
    s.clock++; s.t++; if (s.swung >= 0) s.swung++;
    const next = () => { if (s.res.out || s.i + 1 >= BALLS) { s.over = true; return; } s.i++; s.ball = ballOf(s.seed, s.i); s.phase = 'run'; s.t = 0; s.off = null; s.swung = -1; s.res = s.way = null; };
    if (s.phase === 'run' && s.t >= s.ball.by.run) { s.phase = 'fly'; s.t = 0; } else if (s.phase === 'fly') {
      const b = s.ball, done = s.off !== null ? s.t >= Math.max(b.steps, b.steps + s.off) : s.t >= b.steps + LATE;
      if (s.t === Math.round(b.steps * b.bounce)) sound.play('bounce');
      if (done) {
        const was = s.score, r = s.res = shot(b, s.off); s.moves.push(s.off); s.score += r.runs; s.log.push(r.out ? 'W' : r.runs); s.phase = 'res'; s.t = 0; s.mark = [50, 100, 150].find((n) => was < n && s.score >= n) || 0;
        const touch = r.runs || ['edge', 'caught'].includes(r.how); if (touch) { s.way = going(b, r, s.off, s.side); sound.play('crack'); } if (r.runs === 6) sound.play('dance'); if (r.runs === 4) sound.play('clap'); if (r.out) sound.play(r.how === 'bowled' ? 'wicket' : 'groan');
      }
    } else if (s.phase === 'res' && s.t >= (s.res.out ? HOLD.out : HOLD[s.res.how] || REST + 14)) {
      if (s.mark) { s.phase = 'party'; s.party = 0; sound.play(s.mark === 100 ? 'hundred' : 'fifty'); } else next();
    } else if (s.phase === 'party' && ++s.party >= PARTY) { s.mark = 0; next(); }
  },
  draw(c, s, calm, V = { l: 0, t: 0, r: W, b: H }) {
    const r = s.res, b = s.ball, big = r?.runs >= 4, shake = r?.runs === 6 && s.t < 12 && !calm ? Math.sin(s.t * 2.600) * (12 - s.t) * 0.450 : 0;
    c.save(); c.fillStyle = '#0d2c49'; c.fillRect(V.l - 20, V.t - 20, V.r - V.l + 40, 40); c.translate(shake, 0); c.drawImage(ground, L, T, R - L, B - T);
    if (big && !calm) for (let x = V.l; x < V.r; x += 11) { const i = Math.round(x / 11), y = 236 - ((i * 53 % 58) + 58) % 58 - Math.abs(Math.sin(s.t * 0.250 + i)) * 13; circle(c, x, y, 3.2, ['#f2c14e', '#fff', '#e8593c'][((i % 3) + 3) % 3]); }
    screen(c, s);
    const w = s.way, done = w ? Math.min(1, s.t / w.time) : 0;
    MEN.forEach(([z, x], i) => { const mine = w?.man === i; fielder(c, z, mine && r.how === 'run' ? x + (1 - done) * 160 * (x < 0 ? -1 : 1) : x, mine ? (r.how === 'caught' ? 'catch' : done < 1 ? 'run' : 'stand') : big && s.t < 40 ? 'run' : 'stand', s.clock); });
    stumps(c, 0.01);
    bowler(c, b.by, s.phase === 'run' ? s.t / b.by.run : 1, s.phase === 'run' ? -1 : s.phase === 'fly' ? s.t : 60);
    const u = s.phase === 'fly' ? s.t / b.steps : 0, turn = s.t * (b.by.run < 50 ? 0.55 * (b.turn < 0 ? -1 : 1) : 0.16);
    const drawBall = () => {
      if (s.phase === 'fly') {
        if (u > 1.23) return; // past the camera
        const p = coming(b, u); c.fillStyle = '#00000060'; c.beginPath(); c.ellipse(p.x, p.g.y, 14 * p.s + 2, 5 * p.s + 1, 0, 0, 7); c.fill();
        if (!calm) for (let i = 5; i; i--) { const q = coming(b, Math.max(0, u - i * 0.03)); c.globalAlpha = 0.09 * (6 - i); circle(c, q.x, q.y, size(q.s) * (1 - i * 0.09), '#fff'); } c.globalAlpha = 1;
        if (b.bounce < 1 && u > b.bounce && u < b.bounce + 0.12) { const q = coming(b, b.bounce), z = (u - b.bounce) / 0.12; c.strokeStyle = '#fff3d8'; c.globalAlpha = 1 - z; c.lineWidth = 3; c.beginPath(); c.ellipse(q.x, q.g.y, (8 + 26 * z) * q.s + 3, (4 + 9 * z) * q.s + 1, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
        ball(c, p.x, p.y, size(p.s), turn);
      } else if (w) {
        const k = done, p = along(w, k); if (!calm) { c.lineCap = 'round'; for (let i = 1; i < 22; i++) { const a = along(w, Math.max(0, k - i * 0.018)), z = along(w, Math.max(0, k - (i - 1) * 0.018)); c.globalAlpha = 0.6 * (1 - i / 22); c.strokeStyle = r.runs === 6 ? '#ffd23f' : '#fff'; c.lineWidth = Math.max(1.500, size(a.s) * 1.100 * (1 - i / 26)); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(z.x, z.y); c.stroke(); } c.globalAlpha = 1; }
        c.fillStyle = '#00000055'; if (r.runs !== 6 || k < 0.8) { c.beginPath(); c.ellipse(p.g.x, p.g.y, 12 * p.s + 3, 4 * p.s + 1.500, 0, 0, 7); c.fill(); } ball(c, p.x, p.y, size(p.s), s.t * 0.5);
        if (k === 1 && big && s.t < w.time + 14) { const z = (s.t - w.time) / 14; c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.globalAlpha = 1 - z; c.beginPath(); c.arc(p.x, p.y, 8 + z * 26, 0, 7); c.stroke(); c.globalAlpha = 1; }
      } else if (r?.how === 'bowled') { const p = coming(b, 1), k = Math.min(1, s.t / 40); ball(c, p.x + b.side * k * 50, p.y + (p.g.y - p.y + 8) * k ** 0.6, size(1), s.t * 0.3); } else if (r) { const v = 1 + (s.off === null ? LATE : Math.max(0, s.off)) / b.steps + s.t / b.steps; if (v < 1.24) { const p = coming(b, v); ball(c, p.x, p.y, size(p.s), turn); } }
    };
    const front = s.phase === 'fly' ? u > 0.9 : !w || done < 0.06; if (!front) drawBall();
    stumps(c, 0.985, r?.how === 'bowled' ? Math.min(1, s.t / 26) : 0, b.side);
    const reach = Math.max(-14, Math.min(52, (b.line + b.turn) * 0.62)), go = s.swung < 0 ? 0 : Math.min(1, s.swung / 5) * (s.swung > 40 ? Math.max(0, 1 - (s.swung - 40) / 20) : 1);
    batter(c, s.swung < 0 ? 0 : Math.min(1, 0.4 + s.swung / 17), s.clock, reach * go);
    if (front) drawBall();
    if (r?.runs && s.t < 9) { const p = coming(b, 1); c.strokeStyle = '#fff'; c.lineWidth = 4; for (let i = 0; i < 9; i++) { const a = i * 0.700; c.beginPath(); c.moveTo(p.x + Math.cos(a) * (12 + s.t * 3), p.y + Math.sin(a) * (12 + s.t * 3)); c.lineTo(p.x + Math.cos(a) * (22 + s.t * 5), p.y + Math.sin(a) * (22 + s.t * 5)); c.stroke(); } }
    if (r?.runs === 6) for (const [x, n] of [[34, 0], [316, 1], [382, 2], [448, 3], ...(V.r > W + 90 ? [[-34, 4], [516, 5], [-104, 1], [586, 0]] : [])]) { const up = Math.min(1, s.t / 10, (HOLD.six - s.t) / 9); dancer(c, x, Math.min(V.b, H + 60) - 26 - (n % 2) * 12 + (1 - up) * 240, 1.35, calm ? 6 : s.t, n); }
    if (r?.runs === 4) { const n = V.r > W + 90 ? 9 : 5, up = Math.min(1, s.t / 9, (HOLD.four - s.t) / 9); for (let i = 0; i < n; i++) hands(c, 240 + (i - (n - 1) / 2) * 104, V.b - 72 + (1 - up) * 150 - (i % 2) * 20, 1.15, (calm ? 12 : s.t) + i * 3, ['#a86f4b', '#7f5136', '#c08a63'][i % 3]); }
    c.restore();
    if (s.phase === 'party') party(c, s, calm, V); else if (!big) gauge(c, s, V);
  },
};
