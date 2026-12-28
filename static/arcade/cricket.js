// Cricket, seen from behind the batter.
import { ballOf, LATE, REST, RUN, shot } from './rules.js';
import { circle, layer, limb, palm, path, sound } from './kit.js';
const W = 480, H = 640, AFTER = 74;
const SAY = { six: 'സിക്സർ!', four: 'ഫോർ!', run: 'റൺ!', edge: 'രക്ഷപ്പെട്ടു!', left: 'നന്നായി വിട്ടു', miss: 'തൊട്ടില്ല', bowled: 'ബൗൾഡ്!', caught: 'ക്യാച്ച്!' };
// Depth 0 is the bowler's hand, 1 the bat.
const at = (u, x = 0, h = 0) => { const s = 1 / (1 + 4 * (1 - u)); return { s, x: 245 + x * s, y: 245 + 345 * s - h * s }; };

const ground = layer(W, H, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, '#123a5c'); sky.addColorStop(0.65, '#e58a4e'); sky.addColorStop(1, '#f8c777');
  c.fillStyle = sky; c.fillRect(0, 0, W, 250);
  circle(c, 372, 132, 26, '#ffe9b0');
  c.fillStyle = '#2b4a4a'; path(c, [[0, 175], [70, 140], [150, 168], [240, 136], [330, 166], [420, 142], [480, 165], [480, 250], [0, 250]]);
  for (const [x, y, k] of [[18, 190, 0.5], [60, 196, 0.42], [424, 192, 0.5], [462, 198, 0.42]]) palm(c, x, y, k, '#17302f', '#1d3d38');
  // stands, full of people
  c.fillStyle = '#20313d'; path(c, [[0, 168], [480, 168], [480, 262], [0, 262]]);
  c.fillStyle = '#37505f'; path(c, [[0, 158], [480, 158], [480, 170], [0, 170]]);
  const col = ['#f2c14e', '#e8593c', '#f5f0e2', '#3f8fc5', '#2f9c6a', '#f08a9b'];
  let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let y = 178; y < 246; y += 8) for (let x = (y / 8 % 2) * 4; x < W; x += 8) { circle(c, x, y + r() * 2, 2.6, ['#6b4230', '#8a5a3e', '#4d2f22'][Math.floor(r() * 3)]); c.fillStyle = col[Math.floor(r() * 6)]; c.fillRect(x - 3, y + 3, 6, 5); }
  // floodlights
  for (const x of [92, 392]) { c.fillStyle = '#14242e'; c.fillRect(x - 3, 58, 6, 112); c.fillRect(x - 30, 38, 60, 26); for (let i = 0; i < 8; i++) circle(c, x - 22 + (i % 4) * 14.6, 45 + Math.floor(i / 4) * 12, 4.6, '#fff6d6'); }
  // boards and grass
  c.fillStyle = '#f5f0e2'; c.fillRect(0, 246, W, 18); c.fillStyle = '#a80d23'; c.font = '800 13px Anek,sans-serif'; c.textAlign = 'center'; for (let x = 80; x < W; x += 160) c.fillText('സൗത്ത് എക്സ്പ്രസ്സ്', x, 259.500);
  const g = c.createLinearGradient(0, 264, 0, H); g.addColorStop(0, '#4c9a45'); g.addColorStop(1, '#2c7536'); c.fillStyle = g; c.fillRect(0, 264, W, H);
  for (let i = -6; i < 7; i += 2) { c.fillStyle = '#ffffff12'; path(c, [[245 + i * 34, 264], [245 + (i + 1) * 34, 264], [245 + (i + 1) * 190, H], [245 + i * 190, H]]); }
  c.strokeStyle = '#ffffffd0'; c.lineWidth = 3; c.beginPath(); c.ellipse(240, 470, 420, 196, 0, Math.PI, 2 * Math.PI); c.stroke();
  const a = at(-0.12, -118), b = at(-0.12, 118), d = at(1.09, 118), e = at(1.09, -118), p = c.createLinearGradient(0, a.y, 0, H); p.addColorStop(0, '#d9b982'); p.addColorStop(1, '#c39a5e'); c.fillStyle = p; path(c, [[a.x, a.y], [b.x, b.y], [d.x, H], [e.x, H]]);
  c.strokeStyle = '#fff'; for (const u of [0.02, 0.965]) { const l = at(u, -118), m = at(u, 118); c.lineWidth = 4.500 * l.s; c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(m.x, m.y); c.stroke(); }
});

function stumps(c, u, broken = 0, side = 1) {
  const p = at(u), h = 118 * p.s;
  c.lineCap = 'round';
  for (const i of [-1, 0, 1]) {
    c.save(); c.translate(p.x + i * 15 * p.s, p.y); if (broken) { c.translate(side * i * broken * 14, -broken * 16 * (i ? 1 : 0.300)); c.rotate(i * broken * 0.500 + side * broken * 0.220); }
    c.strokeStyle = '#8a6128'; c.lineWidth = 8 * p.s; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke(); c.strokeStyle = '#f4d58c'; c.lineWidth = 4 * p.s; c.beginPath(); c.moveTo(-p.s, 0); c.lineTo(-p.s, -h); c.stroke(); c.restore();
  }
  if (!broken) { c.strokeStyle = '#d8453a'; c.lineWidth = 5 * p.s; c.beginPath(); c.moveTo(p.x - 17 * p.s, p.y - h); c.lineTo(p.x + 17 * p.s, p.y - h); c.stroke(); } else for (const i of [-1, 1]) { c.save(); c.translate(p.x + i * broken * 46, p.y - h - broken * 60 + broken ** 2 * 50); c.rotate(broken * 5 * i); c.fillStyle = '#ff6a55'; c.fillRect(-8, -2.500, 16, 5); c.restore(); }
}
function bowler(c, k, thrown) { // k: 0 to 1 through the run-up
  const p = at(-0.16 + k * 0.140), s = p.s * 1.180, w = Math.sin(k * 26);
  c.save(); c.translate(p.x - 34 * p.s, p.y - (thrown ? 0 : Math.abs(w) * 4)); c.scale(s, s);
  c.fillStyle = '#00000030'; c.beginPath(); c.ellipse(0, 4, 48, 9, 0, 0, 7); c.fill();
  limb(c, [[-8, -92], [-12 - w * 20, -48], [-14 - w * 34, 0]], 21, '#f4c430'); limb(c, [[8, -92], [12 + w * 20, -48], [14 + w * 34, 0]], 21, '#dcab1c');
  limb(c, [[0, -160], [0, -96]], 44, '#f4c430'); c.fillStyle = '#127a4b'; c.fillRect(-22, -122, 44, 9);
  const arm = thrown ? 0.900 : k > 0.780 ? -2.600 + (k - 0.780) / 0.220 * 2.600 : w * 0.8;
  limb(c, [[-20, -160], [-40, -128], [-26, -104]], 14, '#8a5a3e');
  c.save(); c.translate(20, -162); c.rotate(arm); limb(c, [[0, 0], [6, -34], [4, -68]], 14, '#8a5a3e'); if (!thrown && k > 0.2) circle(c, 4, -78, 9, '#f5f3ea'); c.restore();
  circle(c, 0, -196, 19, '#8a5a3e'); c.fillStyle = '#127a4b'; c.beginPath(); c.arc(0, -200, 20, Math.PI, 0); c.fill(); c.fillRect(-22, -203, 44, 6); c.restore();
}
const POSE = [[-1, 0.420], [0, 0.420], [0.18, -0.700], [0.46, 0.500], [0.7, 2.500], [1, 3.700]];
function batter(c, k, idle) { // k: 0 to 1 through the swing
  let a = POSE.at(-1)[1]; for (let i = 1; i < POSE.length; i++) if (k <= POSE[i][0]) { const [x, m] = POSE[i - 1], [y, n] = POSE[i]; a = m + (n - m) * (k - x) / (y - x); break; }
  if (k <= 0) a += Math.sin(idle * 0.12) * 0.050;
  const lean = Math.max(0, Math.sin(Math.min(1, k) * Math.PI)) * 9;
  c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(150, 612, 84, 13, 0, 0, 7); c.fill();
  for (const [x, f, t] of [[122, 108, '#e9e4d6'], [172, 184, '#fbf7ea']]) { limb(c, [[x + 6 + lean, 498], [f + 4, 552], [f, 604]], 36, t); c.strokeStyle = '#b9b19c'; c.lineWidth = 2; for (const d of [-7, 1, 9]) { c.beginPath(); c.moveTo(f + d + 4, 548); c.lineTo(f + d, 598); c.stroke(); } limb(c, [[f - 6, 608], [f + 16, 608]], 17, '#f8f8f4'); }
  const bat = () => { c.save(); c.translate(172 + lean, 424); c.rotate(-a); limb(c, [[-12, 0], [10, 30], [0, 62]], 21, '#1f5fae'); limb(c, [[14, 4], [22, 34], [2, 64]], 19, '#2a74cc'); circle(c, 0, 68, 14, '#f7f4ea'); circle(c, 2, 82, 13, '#e6e0ce'); c.fillStyle = '#7a1f22'; c.fillRect(-5, 88, 10, 26); c.beginPath(); c.moveTo(-9, 112); c.lineTo(9, 112); c.quadraticCurveTo(18, 118, 18, 130); c.lineTo(17, 206); c.quadraticCurveTo(0, 220, -17, 206); c.lineTo(-18, 130); c.quadraticCurveTo(-18, 118, -9, 112); c.fillStyle = '#e8c68a'; c.fill(); c.fillStyle = '#c99c58'; c.fillRect(8, 122, 7, 84); c.fillStyle = '#a80d23'; c.fillRect(-13, 146, 19, 26); c.restore(); };
  const front = k > 0.55; if (front) bat();
  c.fillStyle = '#1f5fae'; c.beginPath(); c.moveTo(108 + lean, 410); c.quadraticCurveTo(150 + lean, 388, 194 + lean, 410); c.lineTo(188 + lean, 512); c.quadraticCurveTo(150, 526, 112 + lean, 512); c.fill(); c.fillStyle = '#184d90'; c.beginPath(); c.moveTo(108 + lean, 410); c.lineTo(130 + lean, 402); c.lineTo(132 + lean, 518); c.lineTo(112 + lean, 512); c.fill();
  c.fillStyle = '#ffb02e'; c.font = '800 44px Anek,sans-serif'; c.textAlign = 'center'; c.fillText('7', 156 + lean, 476);
  if (!front) bat();
  circle(c, 156 + lean, 374, 28, '#17427d'); c.fillStyle = '#0f3160'; c.beginPath(); c.arc(156 + lean, 374, 28, 2, 4.300); c.fill(); c.fillStyle = '#17427d'; c.fillRect(170 + lean, 366, 25, 8); c.strokeStyle = '#c9ccd2'; c.lineWidth = 2.500; for (const y of [380, 388]) { c.beginPath(); c.moveTo(176 + lean, y); c.lineTo(193 + lean, y); c.stroke(); }
}
function ball(c, x, y, r, spin) { circle(c, x, y, r, '#f7f5ec'); c.strokeStyle = '#a9a48f'; c.lineWidth = Math.max(1, r * 0.160); c.beginPath(); c.ellipse(x, y, r * 0.350, r * 0.900, spin, 0, 7); c.stroke(); }

export default {
  id: 'cricket', title: 'ക്രിക്കറ്റ്', unit: 'റൺസ്', how: 'പന്ത് ബാറ്റിനടുത്ത് എത്തുമ്പോൾ തൊടുക. കൃത്യസമയത്ത് അടിച്ചാൽ സിക്സർ. സ്റ്റമ്പിന് പുറത്തേക്കു പോകുന്ന പന്ത് വെറുതെ വിടാം.', keys: 'കമ്പ്യൂട്ടറിൽ: സ്പേസ് അല്ലെങ്കിൽ ക്ലിക്ക്',
  start: (seed) => ({ seed, i: 0, phase: 'run', t: 0, clock: 0, off: null, swung: -1, score: 0, sixes: 0, moves: [], res: null, ball: ballOf(seed, 0), over: false }),
  act(s) { if (s.phase === 'fly' && s.off === null) { s.off = s.t - s.ball.steps; s.swung = 0; sound.play('swish'); } },
  step(s) {
    s.clock++; s.t++; if (s.swung >= 0) s.swung++;
    if (s.phase === 'run' && s.t >= RUN) { s.phase = 'fly'; s.t = 0; } else if (s.phase === 'fly') {
      const b = s.ball, done = s.off !== null ? s.t >= Math.max(b.steps, b.steps + s.off) : s.t >= b.steps + LATE;
      if (s.t === Math.round(b.steps * 0.640)) sound.play('bounce');
      if (done) {
        s.res = shot(b, s.off); s.moves.push(s.off); s.score += s.res.runs; s.phase = 'res'; s.t = 0; if (s.res.runs === 6) s.sixes++;
        const touch = s.res.runs || ['edge', 'caught'].includes(s.res.how); if (touch) sound.play('crack'); if (s.res.runs >= 4) sound.play('cheer', s.res.runs); if (s.res.out) sound.play(s.res.how === 'bowled' ? 'wicket' : 'groan');
      }
    } else if (s.phase === 'res' && s.t >= (s.res.out ? 84 : s.res.runs >= 4 ? AFTER : REST)) {
      if (s.res.out) { s.over = true; return; }
      s.i++; s.ball = ballOf(s.seed, s.i); s.phase = 'run'; s.t = 0; s.off = null; s.swung = -1; s.res = null;
    }
  },
  draw(c, s, calm) {
    const r = s.res, big = r?.runs >= 4, shake = r && r.runs === 6 && s.t < 12 && !calm ? Math.sin(s.t * 2.600) * (12 - s.t) * 0.450 : 0;
    c.save(); c.translate(shake, 0); c.drawImage(ground, 0, 0, W, H);
    if (big && !calm) for (let i = 0; i < 46; i++) { const x = (i * 97 + 13) % W, y = 236 - ((i * 53) % 58) - Math.abs(Math.sin(s.t * 0.250 + i)) * 13; circle(c, x, y, 3.2, ['#f2c14e', '#fff', '#e8593c'][i % 3]); }
    stumps(c, 0.01);
    bowler(c, s.phase === 'run' ? s.t / RUN : 1, s.phase !== 'run');
    const b = s.ball, X = b.wide ? 92 : 0, u = s.phase === 'fly' ? s.t / b.steps : r ? 1 + Math.max(0, s.off ?? 18) / b.steps : 0;
    const fly = (u) => { const B = 0.640, drift = b.kind === 'spin' ? b.side * 34 * Math.sin(Math.min(1, u) * Math.PI) : 0, h = u < B ? 215 * (1 - (u / B) ** 2) + 9 : 9 + 100 * Math.sin((u - B) / (1 - B) * 1.500); return { ...at(Math.min(u, 1.080), X * Math.min(1, u) + 14 + drift, h), g: at(Math.min(u, 1.080), X * Math.min(1, u) + 14 + drift) }; };
    const drawBall = () => {
      if (s.phase === 'fly') { const p = fly(u); c.fillStyle = '#00000045'; c.beginPath(); c.ellipse(p.x, p.g.y, 13 * p.s, 5 * p.s, 0, 0, 7); c.fill(); if (b.kind === 'fast' && s.t > 2 && !calm) for (let i = 3; i; i--) { const q = fly(Math.max(0, u - i * 0.035)); c.globalAlpha = 0.120 * (4 - i); circle(c, q.x, q.y, 13 * q.s, '#fff'); c.globalAlpha = 1; } ball(c, p.x, p.y, 15 * p.s, s.t * 0.4); } else if (r) {
        const p = fly(Math.min(u, 1)), k = Math.min(1, s.t / 46), d = b.side;
        if (r.how === 'six') { const y = p.y - 480 * Math.sin(k * 2.100) - k * 40 * (1 - k); ball(c, p.x + d * 150 * k, k < 0.8 ? y : y, 15 * (1 - k * 0.780), s.t * 0.5); } else if (r.how === 'four') ball(c, p.x + d * 235 * k ** 0.9, p.y + 40 * k + (268 - p.y) * k ** 0.500, 15 * (1 - k * 0.700), s.t * 0.5); else if (r.how === 'run' || r.how === 'edge') { const j = 1 - (1 - k) ** 2; ball(c, p.x + d * 120 * j, p.y + (r.how === 'run' ? -130 : 30) * j, 15 * (1 - j * 0.500), s.t * 0.300); } else if (r.how === 'caught') { const j = Math.min(1, s.t / 40); ball(c, p.x + d * 90 * j, p.y - 280 * Math.sin(j * 2.500) - 45 * j, 15 * (1 - j * 0.600), s.t * 0.500); } else if (r.how !== 'bowled') { if (s.t < 10) ball(c, p.x + s.t * 2, p.y + s.t * 9, 15 + s.t * 0.800, 0); } else ball(c, p.x + d * k * 40, p.y + k * 90, 15, s.t * 0.300);
      }
    };
    if (r?.how === 'caught') { const f = at(0.300, b.side * 180); c.save(); c.translate(f.x, f.y); c.scale(0.420, 0.420); limb(c, [[-12, -90], [-16, 0]], 22, '#f4c430'); limb(c, [[12, -90], [16, 0]], 22, '#dcab1c'); limb(c, [[0, -160], [0, -96]], 44, '#f4c430'); limb(c, [[-20, -156], [-24, -206]], 14, '#8a5a3e'); limb(c, [[20, -156], [14, -206]], 14, '#8a5a3e'); circle(c, 0, -190, 18, '#8a5a3e'); c.restore(); }
    const far = r && !['bowled', 'miss', 'left'].includes(r.how); if (far) drawBall();
    stumps(c, 0.985, r?.how === 'bowled' ? Math.min(1, s.t / 26) : 0, b.side);
    batter(c, s.swung < 0 ? 0 : Math.min(1, 0.200 + s.swung / 15), s.clock);
    if (!far) drawBall();
    if (r && r.runs && s.t < 9) { c.strokeStyle = '#fff'; c.lineWidth = 4; const p = fly(1); for (let i = 0; i < 9; i++) { const a = i * 0.700; c.beginPath(); c.moveTo(p.x + Math.cos(a) * (12 + s.t * 3), p.y + Math.sin(a) * (12 + s.t * 3)); c.lineTo(p.x + Math.cos(a) * (22 + s.t * 5), p.y + Math.sin(a) * (22 + s.t * 5)); c.stroke(); } }
    c.restore();
    if (r) { const pop = calm ? 1 : Math.min(1, s.t / 7), z = 1 + (1 - pop) * 0.800, small = !big && !r.out; c.save(); c.translate(W / 2, 330); c.scale(z, z); c.globalAlpha = pop; c.textAlign = 'center'; c.font = `800 ${small ? 34 : 66}px Anek,sans-serif`; c.lineJoin = 'round'; c.lineWidth = small ? 8 : 13; c.strokeStyle = r.out ? '#5a0713' : '#12302a'; const t = r.how === 'run' ? `${r.runs} ${SAY.run}` : SAY[r.how]; c.strokeText(t, 0, 0); c.fillStyle = r.runs === 6 ? '#ffd23f' : '#fff'; c.fillText(t, 0, 0); if (s.off !== null && !big) { c.font = '700 22px Anek,sans-serif'; c.lineWidth = 6; const w = s.off < 0 ? 'നേരത്തെ അടിച്ചു' : 'വൈകിപ്പോയി'; c.strokeText(w, 0, 36); c.fillStyle = '#fff'; c.fillText(w, 0, 36); } c.restore(); }
  },
};
