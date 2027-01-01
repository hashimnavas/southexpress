// Recorded words (/grade1/s/) and small effects made on the spot.
let ctx = null, voice = null, out = null; const kept = new Map();
export function wake() {
  // On an iPad the game should be heard even when the silent switch is on.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not needed */ }
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
async function load(id) {
  if (!kept.has(id)) kept.set(id, fetch(`/grade1/s/${id}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => new Promise((ok, no) => { ctx.decodeAudioData(b, ok, no); })));
  try { return await kept.get(id); } catch { kept.delete(id); return null; }
}
let turn = 0;
export const hush = () => { turn++; try { voice?.stop(); } catch { /* already over */ } voice = null; };
// Plays sounds one after the other; a newer call stops an older one. Gives true when it was heard to the end.
export async function say(...ids) {
  hush(); const mine = turn; if (!ctx) return false;
  for (const id of ids) {
    const b = await load(id); if (mine !== turn) return false; if (!b) continue;
    await new Promise((done) => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.onended = done; voice = s; s.start(); setTimeout(done, b.duration * 1000 + 400); });
    if (mine !== turn) return false;
  }
  return true;
}
export const ahead = (ids) => { if (ctx) for (const id of ids) load(id); };
function tone(f, at, len, type = 'sine', to = f, v = 1) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
export const fx = {
  right: () => { tone(660, 0, 0.14); tone(880, 0.1, 0.14); tone(1320, 0.2, 0.28); }, wrong: () => tone(230, 0, 0.3, 'triangle', 130), pop: () => tone(520, 0, 0.09, 'square', 1500, 0.5), tap: () => tone(700, 0, 0.06, 'sine', 900, 0.5),
  kick: () => tone(160, 0, 0.14, 'sine', 50, 1.6), chomp: () => { tone(300, 0, 0.08, 'sawtooth', 120, 0.6); tone(300, 0.14, 0.08, 'sawtooth', 120, 0.6); }, hit: () => { tone(200, 0, 0.2, 'sawtooth', 50, 0.8); tone(900, 0, 0.1, 'square', 300, 0.3); },
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.24, 'triangle')), sad: () => [392, 349, 311].forEach((f, i) => tone(f, i * 0.2, 0.28, 'triangle')),
};
