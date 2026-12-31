// Auto rickshaw on a Kerala road, seen from behind.
import { autoNew, autoStep, gearOf, gone, speed } from './rules.js';
import { label } from '../band.js';
import { circle, layer, limb, palm, path, sound } from './kit.js';
const W = 480, H = 640, SKY = 226, LANE = 108;
const see = (z) => 1 / (1 + z / 7);
const HOW = { hole: 'കുഴിയിൽ വീണു!', cow: 'പശുവിനെ മുട്ടി!', works: 'റോഡുപണിയിൽ കയറി!', bus: 'ബസ്സിൽ ഇടിച്ചു!' };

// Wide enough for a full screen.
const SIDE = 540, back = layer(W + 2 * SIDE, SKY + 4, (c) => {
  const w = W + 2 * SIDE, g = c.createLinearGradient(0, 0, 0, SKY); g.addColorStop(0, '#3f9fc4'); g.addColorStop(1, '#fbe3b0'); c.fillStyle = g; c.fillRect(0, 0, w, SKY + 4);
  circle(c, SIDE + 330, 104, 28, '#fff3c9');
  c.fillStyle = '#ffffffb0'; for (const [x, y, k] of [[120, 70, 1], [400, 44, 0.8], [SIDE + 60, 88, 0.9], [SIDE + 200, 70, 0.7], [SIDE + 640, 60, 1], [SIDE + 900, 90, 0.8]]) { c.beginPath(); c.ellipse(x, y, 44 * k, 11 * k, 0, 0, 7); c.ellipse(x + 14 * k, y - 9 * k, 24 * k, 13 * k, 0, 0, 7); c.fill(); }
  for (const [col, y, a, n] of [['#8fb9b4', 150, 34, 0.7], ['#5f9a87', 176, 26, 2.1], ['#3c7d5a', 200, 15, 4]]) { c.fillStyle = col; const p = [[0, SKY + 4]]; for (let x = 0; x <= w; x += 12) p.push([x, y - Math.sin(x / 61 + n) * a * 0.6 - Math.sin(x / 27 + n * 3) * a * 0.3]); p.push([w, SKY + 4]); path(c, p); }
  for (let x = 8; x < w; x += 37) palm(c, x, SKY + 6, 0.2 + (x % 5) * 0.02, '#4a5a3c', '#2b6b41', '#35794a');
});
const tree = layer(220, 320, (c) => palm(c, 96, 312, 1.15, '#7a5c3d', '#2c7a3a', '#48a047'));
const shop = layer(200, 170, (c) => {
  c.fillStyle = '#d9cdb4'; c.fillRect(18, 62, 164, 104); c.fillStyle = '#4b3324'; c.fillRect(30, 84, 140, 52); c.fillStyle = '#8a5a34'; c.fillRect(22, 130, 156, 36); c.fillStyle = '#a86f42'; c.fillRect(22, 130, 156, 8);
  for (let i = 0; i < 4; i++) { c.fillStyle = ['#e3b23c', '#c9dd7a', '#e8743b', '#f0e4c4'][i]; c.fillRect(38 + i * 33, 112, 20, 18); c.fillStyle = '#00000030'; c.fillRect(38 + i * 33, 112, 20, 4); }
  for (let i = 0; i < 6; i++) circle(c, 44 + i * 9, 92 + (i % 2) * 5, 6, '#e8c832');
  c.fillStyle = '#b5482f'; path(c, [[4, 70], [28, 28], [172, 28], [196, 70]]); c.fillStyle = '#d2603f'; path(c, [[4, 70], [28, 28], [100, 28], [98, 70]]);
  c.fillStyle = '#a80d23'; c.fillRect(56, 4, 88, 27); c.fillStyle = '#fff'; c.font = '800 19px Anek,sans-serif'; c.textAlign = 'center'; c.fillText('ചായക്കട', 100, 24);
});
const cow = layer(120, 110, (c) => {
  c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(60, 104, 48, 6, 0, 0, 7); c.fill();
  for (const x of [32, 44, 78, 90]) limb(c, [[x, 66], [x, 100]], 9, '#c9b69a'); c.fillStyle = '#f3ebdc'; c.beginPath(); c.ellipse(60, 54, 40, 24, 0, 0, 7); c.fill(); c.fillStyle = '#8c5a37'; c.beginPath(); c.ellipse(70, 48, 17, 13, 0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(44, 62, 10, 8, 0, 0, 7); c.fill();
  limb(c, [[99, 48], [107, 66], [103, 82]], 4, '#c9b69a'); c.fillStyle = '#f3ebdc'; c.beginPath(); c.ellipse(20, 38, 15, 18, 0.25, 0, 7); c.fill(); c.fillStyle = '#e3a99b'; c.beginPath(); c.ellipse(16, 51, 10, 7, 0.2, 0, 7); c.fill(); limb(c, [[11, 22], [5, 10]], 5, '#7b6a55'); limb(c, [[28, 21], [34, 9]], 5, '#7b6a55'); circle(c, 14, 36, 2.6, '#2a1c14'); circle(c, 25, 36, 2.6, '#2a1c14'); limb(c, [[30, 42], [36, 58]], 4, '#a80d23'); circle(c, 36, 62, 5, '#e3b23c');
});
const works = layer(120, 100, (c) => {
  limb(c, [[22, 40], [14, 96]], 7, '#5b5148'); limb(c, [[98, 40], [106, 96]], 7, '#5b5148'); c.fillStyle = '#fbf6e8'; c.fillRect(6, 28, 108, 32); c.save(); c.beginPath(); c.rect(6, 28, 108, 32); c.clip(); c.fillStyle = '#e2571e'; for (let x = -20; x < 130; x += 34) path(c, [[x, 60], [x + 17, 60], [x + 37, 28], [x + 20, 28]]); c.restore(); circle(c, 20, 20, 9, '#ffb02e'); circle(c, 100, 20, 9, '#ffb02e');
});
const bus = layer(200, 230, (c) => {
  c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(100, 222, 92, 8, 0, 0, 7); c.fill(); c.fillStyle = '#23201e'; c.fillRect(24, 196, 32, 28); c.fillRect(144, 196, 32, 28);
  c.fillStyle = '#b3202a'; c.beginPath(); c.roundRect(12, 10, 176, 198, 16); c.fill(); c.fillStyle = '#e9c44d'; c.fillRect(12, 122, 176, 26); c.fillStyle = '#8c141e'; c.fillRect(12, 182, 176, 26);
  c.fillStyle = '#1d3340'; c.beginPath(); c.roundRect(24, 50, 152, 66, 7); c.fill(); c.fillStyle = '#7db4c6'; path(c, [[34, 56], [84, 56], [56, 110], [34, 110]]); c.fillStyle = '#b3202a'; c.fillRect(97, 50, 6, 66);
  c.fillStyle = '#fff8df'; c.fillRect(40, 18, 120, 26); c.fillStyle = '#a80d23'; c.font = '800 18px Anek,sans-serif'; c.textAlign = 'center'; c.fillText('കോഴിക്കോട്', 100, 37); for (const x of [38, 162]) { circle(c, x, 166, 13, '#6b0f17'); circle(c, x, 166, 10, '#fff4c4'); } c.fillStyle = '#23201e'; c.fillRect(66, 158, 68, 18);
});
const hole = layer(140, 50, (c) => { c.fillStyle = '#8b8175'; c.beginPath(); c.ellipse(70, 26, 62, 20, 0, 0, 7); c.fill(); c.fillStyle = '#3d2c22'; c.beginPath(); c.ellipse(70, 27, 53, 15, 0, 0, 7); c.fill(); c.fillStyle = '#7d9aa3'; c.beginPath(); c.ellipse(74, 31, 38, 9, 0, 0, 7); c.fill(); c.fillStyle = '#c8dde0'; c.beginPath(); c.ellipse(62, 29, 13, 2.500, 0, 0, 7); c.fill(); });
const rick = layer(170, 180, (c) => {
  c.fillStyle = '#1c1a19'; for (const x of [20, 128]) { c.beginPath(); c.roundRect(x, 132, 22, 40, 6); c.fill(); }
  c.fillStyle = '#262322'; c.beginPath(); c.roundRect(14, 76, 142, 80, 14); c.fill(); c.fillStyle = '#383331'; c.beginPath(); c.roundRect(14, 76, 142, 16, 8); c.fill();
  c.fillStyle = '#f2b91d'; c.beginPath(); c.moveTo(24, 82); c.lineTo(32, 26); c.quadraticCurveTo(36, 8, 58, 8); c.lineTo(112, 8); c.quadraticCurveTo(134, 8, 138, 26); c.lineTo(146, 82); c.fill(); c.fillStyle = '#ffd552'; c.beginPath(); c.moveTo(32, 26); c.quadraticCurveTo(36, 8, 58, 8); c.lineTo(112, 8); c.quadraticCurveTo(134, 8, 138, 26); c.fill();
  c.fillStyle = '#33474f'; c.beginPath(); c.roundRect(50, 32, 70, 34, 7); c.fill(); c.fillStyle = '#9fc3cb'; path(c, [[56, 36], [82, 36], [68, 62], [56, 62]]);
  c.fillStyle = '#a80d23'; c.fillRect(14, 100, 142, 7); c.fillStyle = '#f6f0dc'; c.font = '800 15px Anek,sans-serif'; c.textAlign = 'center'; c.fillText('നാടൻ രാജ', 85, 123); c.fillStyle = '#f2b91d'; c.fillRect(56, 132, 58, 17); c.fillStyle = '#1c1a19'; c.font = '700 12px sans-serif'; c.fillText('KL 07 SE', 85, 145); for (const x of [28, 142]) { circle(c, x, 122, 8, '#e2321f'); circle(c, x - 1, 120, 3, '#ff9d86'); }
});

// A sponsor's name on a board over the back window, always with the word for advertisement.
const BOARD = { x: 24, y: 17, w: 122, h: 78 };
function board(c, ink) {
  const { x, y, w, h } = BOARD;
  c.fillStyle = '#00000040'; c.beginPath(); c.roundRect(x, y + 2, w, h, 5); c.fill(); c.fillStyle = '#fff6e2'; c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill(); c.strokeStyle = '#a80d23'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#1b1719'; c.font = '700 13px Anek,sans-serif'; c.textAlign = 'center'; c.fillText('പരസ്യം', x + w / 2, y + 16);
  if (ink) c.drawImage(ink, 157, 55, 710, 290, x + 3, y + 22, w - 6, (w - 6) * 290 / 710);
}

// Gear and speed, like a dashboard dial.
function dial(c, x, y, s, calm) {
  const kmh = Math.round(speed(s.t) * 1.6), hot = s.gear > 3, a = (k) => Math.PI * (0.75 + 1.5 * k), pop = calm ? 0 : Math.max(0, 1 - s.shift / 24);
  c.save(); c.translate(x, y); c.scale(1 + pop * 0.350, 1 + pop * 0.350); circle(c, 0, 0, 41, '#f8f1e3'); circle(c, 0, 0, 38, '#1b1719');
  c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#4b4346'; c.beginPath(); c.arc(0, 0, 31, a(0), a(1)); c.stroke(); c.strokeStyle = hot ? '#ff4b33' : '#ffd23f'; c.beginPath(); c.arc(0, 0, 31, a(0), a(Math.min(1, s.gear / 9))); c.stroke();
  c.textAlign = 'center'; c.fillStyle = hot ? '#ff7a5c' : '#ffd23f'; c.font = '800 36px Anek,sans-serif'; c.fillText(s.gear, 0, 9); c.fillStyle = '#f8f1e3'; c.font = '700 11px Anek,sans-serif'; c.fillText('ഗിയർ', 0, -19); c.fillText(`${kmh} km/h`, 0, 25); c.restore();
  if (s.shift < 60 && s.gear > 1) { c.save(); c.globalAlpha = Math.min(1, (60 - s.shift) / 20); c.textAlign = 'center'; c.lineJoin = 'round'; c.font = '800 34px Anek,sans-serif'; c.lineWidth = 9; c.strokeStyle = '#3a2208'; c.fillStyle = hot ? '#ff9a3d' : '#ffd23f'; const t = `ഗിയർ ${s.gear}!`; c.strokeText(t, 240, 190); c.fillText(t, 240, 190); c.restore(); }
}

export default {
  id: 'auto', title: 'ഓട്ടോ ഓട്ടം', unit: 'പോയിന്റ്', how: 'ഇടത്തോ വലത്തോ തൊട്ട് ഓട്ടോ മാറ്റുക. കുഴി, പശു, ബസ് എന്നിവ ഒഴിവാക്കി നാണയങ്ങൾ എടുക്കുക. ഒരു മിനിറ്റ് കഴിഞ്ഞാൽ ഗിയർ കയറിക്കൊണ്ടേയിരിക്കും!', keys: 'കമ്പ്യൂട്ടറിൽ: ← → കീകൾ',
  async sponsor(name) { const ink = name && await label(name, false); board(rick.getContext('2d'), ink); },
  start: (seed) => ({ ...autoNew(seed), seed, go: 0, dirs: [], moves: [], pos: 0, tilt: 0, gear: 1, shift: 99, pops: [], dead: 0, over: false, end: false }),
  act(s, dir) { if (!s.dead) { s.dirs.push(dir); sound.play('turn'); } },
  step(s) {
    if (s.dead) { s.dead++; if (s.dead > 70) s.over = true; return; }
    const d = s.dirs.shift() || 0; if (d) s.moves.push(s.t * 2 + (d > 0));
    const x = s.x; s.over = false; autoStep(s, d); s.pos = gone(s.t); if (gearOf(s.t) !== s.gear) { s.gear = gearOf(s.t); s.shift = 0; sound.play('gear'); } s.shift++; s.tilt += ((s.x - x) * 1.6 - s.tilt) * 0.300;
    if (s.told) { if (s.told.what === 'crash') { s.dead = 1; s.why = s.told.kind; s.over = false; sound.play('crash'); } else { s.pops.push({ t: 0, x: s.x, text: s.told.what === 'coin' ? '+20' : 'ഉഫ്! +5' }); sound.play(s.told.what); } }
    s.pops = s.pops.filter((p) => ++p.t < 42);
  },
  draw(c, s, calm, V = { l: 0, t: 0, r: W, b: H }) {
    const bend = Math.sin(s.pos / 130) * 95, X = (z, x) => { const k = see(z); return 240 + bend * Math.max(0, 1 - k) ** 2 + x * k; }, Y = (z) => SKY + 352 * see(z);
    const jolt = s.dead && s.dead < 16 && !calm ? Math.sin(s.dead * 2.500) * (16 - s.dead) * 0.700 : 0;
    c.save(); c.translate(jolt, jolt * 0.600);
    c.fillStyle = '#3f9fc4'; c.fillRect(V.l - 20, V.t - 20, V.r - V.l + 40, 30 - V.t); c.drawImage(back, -SIDE - bend * 0.300, 0, W + 2 * SIDE, SKY + 4);
    // paddy on the right, backwater on the left
    const g = c.createLinearGradient(0, SKY, 0, H); g.addColorStop(0, '#a9cf6a'); g.addColorStop(1, '#4f9a3c'); c.fillStyle = g; c.fillRect(V.l - 20, SKY, V.r - V.l + 40, V.b - SKY + 20);
    const q = c.createLinearGradient(0, SKY, 0, H); q.addColorStop(0, '#cfe6dc'); q.addColorStop(1, '#2f8f9b'); c.fillStyle = q; const bank = []; for (let z = 300; z > -3; z = z > 20 ? z * 0.8 : z - 1.500) bank.push([X(z, -290), Y(z)]); path(c, [[V.l - 20, SKY], ...bank, [V.l - 20, V.b + 20]]);
    const strip = (a, b, l, r, col) => { c.fillStyle = col; path(c, [[X(a, l), Y(a)], [X(a, r), Y(a)], [X(b, r), Y(b)], [X(b, l), Y(b)]]); };
    const STEP = 4, first = Math.floor(s.pos / STEP);
    for (let i = 46; i >= -1; i--) { const n = first + i, a = Math.max(-2.950, n * STEP - s.pos), b = Math.max(-2.950, n * STEP + STEP - s.pos); if (b <= a) continue; const odd = n % 2, e = a - 0.25; strip(b, e, 200, 1100, odd ? '#7fbb4b' : '#71af45'); strip(b, e, -232, 232, odd ? '#b9814e' : '#ad7544'); strip(b, e, -176, 176, odd ? '#5d5c60' : '#58575b'); strip(b, e, -174, -166, '#efe9da'); strip(b, e, 166, 174, '#efe9da'); if (odd) { strip(b, a, -57, -51, '#f3e6b8'); strip(b, a, 51, 57, '#f3e6b8'); } }
    // everything standing up, far to near
    const list = [], GAP = 9, base = Math.floor(s.pos / GAP);
    for (let i = 20; i >= 0; i--) { const n = base + i, z = n * GAP - s.pos; if (z < -2.600) continue; list.push({ z, pic: tree, x: -262 - (n * 37 % 40), w: 230, h: 335 }); if (n % 5 === 2) list.push({ z: z + 3, pic: shop, x: 318, w: 210, h: 178 }); else list.push({ z: z + 4, pic: tree, x: 268 + (n * 53 % 70), w: 220, h: 320 }); if (V.r > W + 60 && n % 2) list.push({ z: z + 1, pic: tree, x: 520 + (n * 71 % 240), w: 220, h: 320 }); }
    const ahead = [];
    for (let i = Math.max(0, s.row - 1); i < s.row + 12; i++) { const r = s.road(i), z = gone(r.at) - s.pos; if (z > 150) break; ahead.push([r, z, i]); }
    for (const [r, z, i] of ahead) {
      r.lanes.forEach((k, l) => { if (!k) return; const zz = k === 'bus' && z > 0 ? z * 1.600 : z; if (zz > -2.600) list.push({ z: zz, x: (l - 1) * LANE, pic: { hole, cow, works, bus }[k], ...{ hole: { w: 104, h: 37, flat: true }, cow: { w: 100, h: 92 }, works: { w: 104, h: 86 }, bus: { w: 118, h: 136 } }[k] }); });
      if (r.coin >= 0 && !(i < s.row) && z > -0.500) list.push({ z, x: (r.coin - 1) * LANE, coin: true });
    }
    const me = { z: 0.02, me: true }; list.push(me); list.sort((a, b) => b.z - a.z);
    for (const o of list) {
      const k = see(o.z), x = X(o.z, o.x || 0), y = Y(o.z);
      c.globalAlpha = Math.min(1, (165 - o.z) / 40);
      if (o.me) {
        c.globalAlpha = 1; const mx = 240 + (s.x - 1) * LANE, hop = calm ? 0 : Math.sin(s.t * 0.900) * 1.200, roll = s.dead ? Math.min(0.42, s.dead * 0.03) * (s.why === 'hole' ? 0.5 : 1) : s.tilt * 1.300;
        c.fillStyle = '#00000048'; c.beginPath(); c.ellipse(mx, 580, 60, 10, 0, 0, 7); c.fill(); c.save(); c.translate(mx, 582 + (s.dead && s.why === 'hole' ? 10 : 0)); c.rotate(roll); c.drawImage(rick, -63, -128 + hop, 126, 133); c.restore();
        if (s.dead) for (let i = 0; i < 7; i++) { const a = i * 0.900, d = Math.min(44, s.dead * 2.500); c.globalAlpha = Math.max(0, 0.8 - s.dead / 60); circle(c, mx + Math.cos(a) * d * 1.300, 540 - Math.abs(Math.sin(a)) * d, 15 + d * 0.300, '#e8dcc4'); } else if (!calm) for (let i = 0; i < 3; i++) { const a = (s.t + i * 7) % 21 / 21; c.globalAlpha = 0.260 * (1 - a); circle(c, mx + 40 + a * 12, 578 + a * 24, 5 + a * 9, '#e8dcc4'); }
      } else if (o.coin) { const r = 17 * k, turn = calm ? 1 : Math.abs(Math.cos(s.t * 0.090)); c.fillStyle = '#00000035'; c.beginPath(); c.ellipse(x, y, r, r * 0.300, 0, 0, 7); c.fill(); c.fillStyle = '#b87d10'; c.beginPath(); c.ellipse(x, y - r * 2.100, r * Math.max(0.2, turn), r, 0, 0, 7); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, y - r * 2.100, r * 0.780 * Math.max(0.18, turn), r * 0.780, 0, 0, 7); c.fill(); if (turn > 0.5 && k > 0.2) { c.fillStyle = '#8f5f08'; c.font = `800 ${r * 1.150}px sans-serif`; c.textAlign = 'center'; c.fillText('₹', x, y - r * 1.700); } } else c.drawImage(o.pic, x - o.w * k / 2, y - (o.flat ? o.h * k * 0.500 : o.h * k), o.w * k, o.h * k);
    }
    c.globalAlpha = 1; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const o of s.pops) { c.globalAlpha = 1 - (o.t / 42) ** 2; c.font = '800 30px Anek,sans-serif'; c.lineWidth = 7; c.strokeStyle = '#3a2208'; c.strokeText(o.text, 240 + (o.x - 1) * LANE, 432 - o.t); c.fillStyle = o.text === '+20' ? '#ffd23f' : '#fff'; c.fillText(o.text, 240 + (o.x - 1) * LANE, 432 - o.t); }
    c.restore(); c.globalAlpha = 1;
    if (s.dead) { c.textAlign = 'center'; c.lineJoin = 'round'; c.font = '800 42px Anek,sans-serif'; c.lineWidth = 11; c.strokeStyle = '#5a0713'; c.strokeText(HOW[s.why], 240, 320); c.fillStyle = '#fff'; c.fillText(HOW[s.why], 240, 320); }
    dial(c, V.r - 52, V.t + 112, s, calm);
  },
};
