// Shared drawing helpers and small sounds made in the browser.
export const circle = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, 7); c.fill(); };
export const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
export const limb = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
export function layer(w, h, draw, k = 2) { const e = document.createElement('canvas'); e.width = w * k; e.height = h * k; const c = e.getContext('2d'); c.scale(k, k); draw(c); return e; }
// A coconut palm standing at x, y. Height about 200 at size 1.
export function palm(c, x, y, k, trunk = '#6d5136', leaf = '#2f7a3d', light = leaf) {
  c.save(); c.translate(x, y); c.scale(k, k);
  c.strokeStyle = trunk; c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12; c.lineWidth = 15 - i * 0.7; c.beginPath(); c.moveTo(26 * a ** 2, -a * 180); c.lineTo(26 * b ** 2, -b * 180); c.stroke(); }
  c.translate(26, -182);
  [[-2.95, 92], [-2.5, 98], [-2.05, 88], [-1.55, 84], [-1.05, 90], [-0.6, 98], [-0.15, 92], [0.35, 74], [2.8, 74]].forEach(([a, l], i) => { const ex = Math.cos(a) * l, ey = Math.sin(a) * l * 0.62 + 34, mx = Math.cos(a) * l * 0.55, my = Math.sin(a) * l * 0.8 - 16; c.fillStyle = i % 2 ? leaf : light; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(mx, my - 9, ex, ey); c.quadraticCurveTo(mx * 0.95, my + 19, 0, 6); c.fill(); });
  for (const [a, b] of [[-7, 8], [5, 11], [-1, 15]]) circle(c, a, b, 7, '#8a7a2c'); c.restore();
}
let ctx, off = false;
const tone = (f, to, len, type, vol, wait = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len); };
const hiss = (len, freq, vol, slow = 0, q = 0.7, wait = 0) => { const n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + wait; s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(slow ? 0.001 : vol, t); if (slow) g.gain.linearRampToValueAtTime(vol, t + slow); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f).connect(g).connect(ctx.destination); s.start(t); };
const MAKE = {
  swish: () => hiss(0.16, 1500, 0.12), bounce: () => tone(150, 70, 0.07, 'sine', 0.25), crack: () => { hiss(0.07, 2400, 0.7, 0, 1.2); tone(720, 190, 0.09, 'triangle', 0.5); },
  cheer: (n) => { hiss(n === 6 ? 1.7 : 1.1, 900, 0.32, 0.14, 0.5); hiss(1.2, 2100, 0.1, 0.2, 0.8); }, wicket: () => { hiss(0.1, 900, 0.8); for (const [f, w] of [[520, 0], [410, 0.06], [610, 0.12]]) tone(f, f * 0.6, 0.12, 'square', 0.12, w); hiss(1, 420, 0.25, 0.15); }, groan: () => { hiss(1.1, 420, 0.3, 0.18); tone(240, 130, 0.8, 'triangle', 0.12); },
  clap: () => { for (let i = 0; i < 9; i++) for (const d of [0, 0.03]) hiss(0.05, 1300 + (i % 3) * 260, 0.4, 0, 1.4, i * 0.13 + d); hiss(1.1, 900, 0.14, 0.12, 0.5); },
  dance: () => { hiss(1.8, 900, 0.3, 0.12, 0.5); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.13, 'square', 0.05, 0.12 + i * 0.16)); for (let i = 0; i < 8; i++) tone(i % 2 ? 170 : 90, 45, 0.12, 'sine', 0.3, 0.12 + i * 0.16); },
  fifty: () => { hiss(2.6, 800, 0.34, 0.2, 0.5); [392, 523, 659, 784].forEach((f, i) => tone(f, f, i > 2 ? 0.7 : 0.16, 'triangle', 0.16, i * 0.15)); },
  hundred: () => { hiss(4, 800, 0.36, 0.4, 0.5); [523, 659, 784, 1047, 988, 784, 880, 1047].forEach((f, i) => tone(f, f, i > 6 ? 1.2 : 0.34, 'triangle', 0.13, i * 0.28)); },
  gear: () => { hiss(0.07, 500, 0.3); tone(110, 190, 0.35, 'sawtooth', 0.09, 0.05); },
  coin: () => { tone(988, 988, 0.07, 'square', 0.07); tone(1319, 1319, 0.16, 'square', 0.07, 0.07); }, turn: () => hiss(0.1, 700, 0.07), close: () => { tone(415, 400, 0.12, 'sawtooth', 0.09); tone(523, 505, 0.12, 'sawtooth', 0.09); }, crash: () => { hiss(0.5, 380, 0.9); tone(170, 40, 0.4, 'sawtooth', 0.3); },
};
export const sound = {
  wake() { try { ctx ??= new AudioContext(); ctx.resume(); } catch { /* silent */ } },
  mute(v) { off = v; },
  play(name, x) { if (!off && ctx?.state === 'running') try { MAKE[name](x); } catch { /* silent */ } },
};
