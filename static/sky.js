// Weather words and a small painted sky with drifting clouds, rain, sun, stars and lightning.
const WORDS = [[/thunder/, 'ഇടിയോടു കൂടിയ മഴ'], [/heavyrain/, 'ശക്തമായ മഴ'], [/lightrain/, 'ചാറ്റൽമഴ'], [/rain|sleet|snow/, 'മഴ'], [/fog/, 'മൂടൽമഞ്ഞ്'], [/^cloudy/, 'മേഘാവൃതം'], [/partly/, 'ഭാഗികമായി മേഘാവൃതം'], [/fair/, 'നേരിയ മേഘങ്ങൾ'], [/clear/, 'തെളിഞ്ഞ ആകാശം']];
export const say = (code) => WORDS.find(([r]) => r.test(code))?.[1] || '';
export const icon = (code) => (/thunder/.test(code) ? '⛈️' : /rain|sleet/.test(code) ? '🌧️' : /fog/.test(code) ? '🌫️' : /^cloudy/.test(code) ? '☁️' : /partly|fair/.test(code) ? (/night/.test(code) ? '☁️' : '⛅') : /night/.test(code) ? '🌙' : '☀️');
// The hour now, the hours after it, and the rain and range of the next 24 hours.
export function read(list, now = Date.now()) {
  const at = Math.floor(now / 36e5);
  let i = list.findIndex((h) => h[0] >= at);
  if (i < 0) return null;
  const day = list.slice(i, i + 24);
  if (day.length < 4) return null;
  const wet = day.find((h) => h[3] >= 0.2);
  return { now: day[0], next: [3, 6, 9, 12].map((n) => day[n]).filter(Boolean), hi: Math.max(...day.map((h) => h[1])), lo: Math.min(...day.map((h) => h[1])), mm: Math.round(day.reduce((s, h) => s + h[3], 0) * 10) / 10, wet: wet && wet !== day[0] ? wet[0] * 36e5 : null, raining: day[0][3] >= 0.2, hours: day.length };
}

let seed = 7;
const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (a - b) * (seed / 2147483647); };
function cloud(w, dark) {
  const c = document.createElement('canvas'); c.width = w; c.height = w * 0.64;
  const g = c.getContext('2d');
  const puff = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.6})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const spots = Array.from({ length: 46 }, () => { const x = rnd(0.84, 0.16), top = 1 - Math.abs(x - 0.5) * 2.1; return [x * w, w * (0.36 - top * rnd(0.2)), w * rnd(0.12, 0.06)]; });
  for (const [x, y, r] of spots) puff(x, y + r * 0.45, r * 1.15, dark ? '58,66,80' : '150,165,186', 0.35);
  for (const [x, y, r] of spots) puff(x, y, r, dark ? '118,128,143' : '255,255,255', 0.4);
  for (const [x, y, r] of spots) puff(x - r * 0.25, y - r * 0.35, r * 0.6, dark ? '165,173,186' : '255,255,255', 0.4);
  return c;
}
export function paint(canvas, calm) {
  const g = canvas.getContext('2d');
  let state, clouds = [], drops = [], stars = [], flash = 0, last = 0, running = false;
  const W = () => canvas.width, H = () => canvas.height;
  function setup(code) {
    const night = /night/.test(code), thunder = /thunder/.test(code), wet = /heavy/.test(code) ? 3 : /light/.test(code) ? 1 : /rain|sleet/.test(code) ? 2 : 0;
    const many = wet || /^cloudy|fog/.test(code) ? 7 : /partly/.test(code) ? 4 : /fair/.test(code) ? 2 : 0;
    seed = 11;
    state = { night, thunder, wet, many, fog: /fog/.test(code), sun: !night && many < 7 };
    canvas.width = canvas.clientWidth * Math.min(2, devicePixelRatio || 1); canvas.height = canvas.clientHeight * Math.min(2, devicePixelRatio || 1);
    clouds = Array.from({ length: many }, (_, i) => { const near = rnd(1, 0.45); return { im: cloud(Math.round(W() * near * 0.85), wet > 0 || night), x: (i / many) * 1.5 - 0.3, y: rnd(many > 5 ? 0.12 : 0.26, -0.12), v: 0.008 + near * 0.014 }; }).sort((a, b) => a.im.width - b.im.width);
    drops = Array.from({ length: wet * 60 }, () => ({ x: rnd(1.2), y: rnd(), z: rnd(1, 0.4) }));
    stars = night && many < 7 ? Array.from({ length: 60 }, () => [rnd(), rnd(0.8), rnd(1.5, 0.4), rnd(6)]) : [];
  }
  function draw(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    const w = W(), h = H(), q = g.createLinearGradient(0, 0, 0, h);
    const [a, b] = state.night ? ['#0b1430', '#33416b'] : state.wet ? ['#56677c', '#a3b1bd'] : state.many > 5 ? ['#7f95ab', '#c9d5de'] : ['#2f7fc9', '#b5dcf3'];
    q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (const [x, y, r, p] of stars) { g.globalAlpha = 0.45 + 0.5 * Math.sin(t / 700 + p) ** 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(x * w, y * h, r * w / 420, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (state.sun || stars.length) {
      const x = w * 0.8, y = h * 0.3, r = h * 0.13;
      const glow = g.createRadialGradient(x, y, r * 0.5, x, y, r * (state.sun ? 5 + 0.25 * Math.sin(t / 1300) : 2.6));
      glow.addColorStop(0, state.sun ? '#fff6cf' : '#f4f1dcaa'); glow.addColorStop(0.18, state.sun ? '#ffe48bb0' : '#cfd8f033'); glow.addColorStop(1, '#ffffff00');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      g.fillStyle = state.sun ? '#fffbe6' : '#f6f2de'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (!state.sun) { g.fillStyle = '#d9d3b855'; for (const [dx, dy, s] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16], [0.3, -0.3, 0.12]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, s * r, 0, 7); g.fill(); } }
    }
    for (const c of clouds) { c.x += c.v * dt; if (c.x > 1.1) c.x = -c.im.width / w - 0.05; g.globalAlpha = state.night ? 0.75 : 0.95; g.drawImage(c.im, c.x * w, c.y * h); }
    g.globalAlpha = 1;
    if (state.fog) for (let i = 0; i < 4; i++) { const y = h * (0.45 + i * 0.14), f = g.createLinearGradient(0, y - h * 0.12, 0, y + h * 0.12), k = 0.35 + 0.15 * Math.sin(t / 2400 + i * 2); f.addColorStop(0, '#fff0'); f.addColorStop(0.5, `rgba(240,244,247,${k})`); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.fillRect(0, y - h * 0.12, w, h * 0.24); }
    g.strokeStyle = '#e8f1fa'; g.lineCap = 'round';
    for (const d of drops) {
      d.y += dt * (1.1 + d.z * 1.2); d.x -= dt * 0.12;
      if (d.y > 0.97) { g.globalAlpha = 0.5; g.lineWidth = w / 600; g.beginPath(); g.ellipse(d.x * w, h * 0.975, w * 0.012 * d.z, h * 0.008, 0, 0, 7); g.stroke(); }
      if (d.y > 1) { d.y = -0.1; d.x = Math.random() * 1.2; }
      g.globalAlpha = 0.25 + d.z * 0.4; g.lineWidth = d.z * w / 380; g.beginPath(); g.moveTo(d.x * w, d.y * h); g.lineTo(d.x * w - w * 0.006, d.y * h + h * 0.07 * d.z); g.stroke();
    }
    g.globalAlpha = 1;
    // One soft flash every ten seconds or so, never a rapid flicker.
    if (state.thunder && !calm) { if (flash <= 0 && Math.random() < dt / 10) flash = 1; if (flash > 0) { g.fillStyle = `rgba(235,240,255,${flash * 0.45})`; g.fillRect(0, 0, w, h); flash -= dt * 1.6; } }
  }
  const loop = (t) => { if (!running) return; draw(t); requestAnimationFrame(loop); };
  return {
    show(code) { setup(code); last = performance.now(); draw(last); },
    run(on) { const go = on && !calm; if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) running = false; },
  };
}
