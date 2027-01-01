// Five action games on one canvas. Each gets questions ({id, show, options}) and tells what was right or wrong.
import { ITEMS } from './items.js';
import { fx } from './sound.js';
const pics = new Map();
export function pic(name) { if (!pics.has(name)) { const i = new Image(); i.src = `/grade1/p/${name}.svg`; pics.set(name, i); } return pics.get(name); }
export const fontOf = (x, px) => `600 ${px}px ${x.l === 'ar' ? 'Naskh' : 'NotoMl'}, sans-serif`;
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;

const SCENES = {
  balloon: {
    start(g) { const k = g.opts.length, w = g.W / k; g.r = Math.min(w * 0.4, g.H * 0.17); g.opts.forEach((o, i) => { o.x = w * (i + 0.5); o.y = g.H + g.r * (1.4 + rnd(0, 1.1)); o.v = g.H * rnd(0.13, 0.17); o.p = rnd(0, 6); o.c = ['#ff5d5d', '#ffb02e', '#3ccf6e', '#a06bff', '#ff7ac6'][(i + g.round) % 5]; o.gone = false; }); },
    step(g, dt) { for (const o of g.opts) { if (o.gone) continue; o.y -= o.v * dt * (g.over ? 2.2 : 1); o.p += dt * 2; if (o.y < -g.r * 1.3 && !g.over) o.y = g.H + g.r * 1.4; } },
    back(g, c) { g.sky('#58c7ff', '#c9f0ff'); g.hills('#7ad36b', '#5fbf57'); },
    draw(g, c) {
      for (const o of g.opts) { if (o.gone) continue; const x = o.x + Math.sin(o.p) * g.r * 0.15, r = g.r; o.dx = x;
        c.strokeStyle = '#ffffffcc'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, o.y + r * 1.15); c.quadraticCurveTo(x + Math.sin(o.p) * 14, o.y + r * 1.6, x, o.y + r * 2.1); c.stroke();
        c.fillStyle = o.c; c.beginPath(); c.ellipse(x, o.y, r, r * 1.15, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - r * 0.13, o.y + r * 1.27); c.lineTo(x + r * 0.13, o.y + r * 1.27); c.lineTo(x, o.y + r * 1.1); c.fill();
        c.fillStyle = '#ffffff66'; c.beginPath(); c.ellipse(x - r * 0.5, o.y - r * 0.72, r * 0.2, r * 0.11, -0.7, 0, TAU); c.fill();
        c.fillStyle = '#fffffff2'; c.beginPath(); c.arc(x, o.y, r * 0.74, 0, TAU); c.fill(); g.thing(o, x, o.y, r * 1.02); }
    },
    tap(g, x, y) { const o = g.opts.find((k) => !k.gone && Math.hypot(k.dx - x, (k.y - y) / 1.15) < g.r * 1.1); if (!o) return; if (o.ok) { o.gone = true; fx.pop(); g.right(o.dx, o.y, o.c); } else g.wrong(o); },
  },
  auto: {
    lanes: 3,
    start(g) { g.t = -0.12; g.lane ??= 1; g.carX ??= 1; },
    road(g, t) { const s = 0.2 + 0.8 * t * t, y = g.H * 0.3 + (g.H * 0.82 - g.H * 0.3) * t * t; return { s, y, w: Math.min(g.W * 0.31, g.H * 0.42) * s }; },
    step(g, dt) {
      g.carX += (g.lane - g.carX) * Math.min(1, dt * 9); g.far = (g.far || 0) + dt;
      if (g.over) return; g.t += dt / (g.round < 2 ? 5.6 : 4.6);
      if (g.t >= 0.97) { const o = g.opts[g.lane], p = this.road(g, 1); if (o.ok) { g.right(g.W / 2 + (g.lane - 1) * p.w, p.y - p.w * 0.6, '#ffd21f'); } else { g.wrong(o); g.opts.sort(() => Math.random() - 0.5); g.t = -0.2; } }
    },
    back(g, c) {
      g.sky('#58c7ff', '#d8f5ff'); const H = g.H, W = g.W, a = this.road(g, 0), b = this.road(g, 1.3);
      c.fillStyle = '#6fca5d'; c.fillRect(0, H * 0.3, W, H);
      c.fillStyle = '#5b6472'; c.beginPath(); c.moveTo(W / 2 - a.w * 1.6, a.y); c.lineTo(W / 2 + a.w * 1.6, a.y); c.lineTo(W / 2 + b.w * 1.6, b.y); c.lineTo(W / 2 - b.w * 1.6, b.y); c.fill();
      c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const t = ((i / 9 + (g.far || 0) * 0.2) % 1) * 1.3, p = this.road(g, t), q = this.road(g, t + 0.05); for (const l of [-0.5, 0.5]) { c.beginPath(); c.moveTo(W / 2 + l * p.w * 1.02 - 3 * p.s, p.y); c.lineTo(W / 2 + l * p.w * 1.02 + 3 * p.s, p.y); c.lineTo(W / 2 + l * q.w * 1.02 + 3 * q.s, q.y); c.lineTo(W / 2 + l * q.w * 1.02 - 3 * q.s, q.y); c.fill(); } }
      for (let i = 0; i < 6; i++) { const t = ((i / 6 + (g.far || 0) * 0.2) % 1) * 1.3, p = this.road(g, t), k = p.s * H * 0.34; for (const l of [-1, 1]) g.img(i % 2 ? 'palm' : 'tree', W / 2 + l * (p.w * 1.7 + k * 0.5), p.y - k * 0.45, k); }
    },
    draw(g, c) {
      const p = this.road(g, Math.max(0, g.t)), car = this.road(g, 1);
      if (!g.over || g.t < 1) g.opts.forEach((o, i) => { const x = g.W / 2 + (i - 1) * p.w, k = p.w * 0.9; c.fillStyle = '#e5322d'; c.fillRect(x - k * 0.5, p.y - k * 1.02, k * 0.07, k * 1.02); c.fillRect(x + k * 0.43, p.y - k * 1.02, k * 0.07, k * 1.02); g.card(o, x, p.y - k * 1.0, k, k * 0.86); });
      g.img('auto', g.W / 2 + (g.carX - 1) * car.w, g.H * 0.86 + Math.sin(g.clock * 22) * 2, car.w * 0.82);
    },
    tap(g, x) { const w = this.road(g, 1).w, l = clamp(Math.round((x - g.W / 2) / w) + 1, 0, 2); if (l !== g.lane) { g.lane = l; fx.tap(); } },
  },
  coconut: {
    start(g) { const k = g.opts.length, w = g.W / k; g.r = Math.min(w * 0.36, g.H * 0.13); g.bx ??= g.W / 2; const order = g.opts.map((_, i) => i).sort(() => Math.random() - 0.5); g.opts.forEach((o, i) => { o.x = w * (i + 0.5); o.y = -g.r - order[i] * g.H * 0.3; o.gone = false; }); },
    step(g, dt) {
      if (g.over) return; const by = g.H * 0.86;
      for (const o of g.opts) { if (o.gone) { if ((o.wait -= dt) < 0) { o.gone = false; o.y = -g.r; } continue; } const was = o.y; o.y += g.H * 0.25 * dt;
        if (was < by - g.r * 0.5 && o.y >= by - g.r * 0.5 && Math.abs(o.x - g.bx) < g.r * 1.25) { if (o.ok) { o.gone = true; o.wait = 99; g.right(o.x, by - g.r, '#ffd21f'); return; } g.wrong(o); o.gone = true; o.wait = 1.5; }
        else if (o.y > g.H + g.r) o.y = -g.r - rnd(0, g.H * 0.2); }
    },
    back(g) { g.sky('#3fb8f5', '#fff0c2'); const c = g.c; c.fillStyle = '#2fa7d9'; c.fillRect(0, g.H * 0.68, g.W, g.H * 0.14); c.fillStyle = '#f6d58a'; c.fillRect(0, g.H * 0.8, g.W, g.H * 0.2); g.img('palm', g.W * 0.06, g.H * 0.58, g.H * 0.52); g.img('palm', g.W * 0.95, g.H * 0.6, g.H * 0.46); g.img('sun', g.W * 0.82, g.H * 0.16, g.H * 0.16); },
    draw(g, c) {
      for (const o of g.opts) { if (o.gone) continue; c.fillStyle = '#7a4a24'; c.beginPath(); c.arc(o.x, o.y, g.r, 0, TAU); c.fill(); c.strokeStyle = '#55300f'; c.lineWidth = g.r * 0.09; c.stroke(); c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(o.x, o.y, g.r * 0.8, 0, TAU); c.fill(); g.thing(o, o.x, o.y, g.r * 1.12); }
      g.img('basket', g.bx, g.H * 0.88, g.r * 2.3);
    },
    tap(g, x) { g.bx = x; }, move(g, x) { if (!g.over) g.bx = clamp(x, g.r, g.W - g.r); },
  },
  penalty: {
    place(g) { const k = g.opts.length, w = Math.min(g.W * 0.94, g.H * 1.7), cw = Math.min(w / k * 0.86, g.H * 0.3); g.cw = cw; g.opts.forEach((o, i) => { o.x = g.W / 2 + (i - (k - 1) / 2) * (w / k); o.y = g.H * 0.36; }); g.goal = w; },
    start(g) { g.fly = null; this.place(g); g.keep = 0; },
    step(g, dt) {
      const f = g.fly; if (!f) { g.keep = Math.sin(g.clock * 1.6) * g.goal * 0.25; return; } if (f.t >= 1) return; f.t = Math.min(1, f.t + dt * 2.1); g.keep += (f.keep - g.keep) * Math.min(1, dt * 7);
      if (f.t >= 1) { if (f.o.ok) g.right(f.o.x, f.o.y, '#fff'); else { g.wrong(f.o); setTimeout(() => { if (!g.ended) g.fly = null; }, 700); } }
    },
    back(g, c) { g.sky('#67c8ff', '#dff6ff'); const W = g.W, H = g.H; c.fillStyle = '#d5dbe6'; c.fillRect(0, H * 0.1, W, H * 0.48); for (let i = 0; i < 90; i++) { c.fillStyle = ['#ff8a80', '#ffd180', '#80d8ff', '#b388ff', '#a5d6a7'][i % 5]; c.beginPath(); c.arc((i * 83.7) % W, H * (0.13 + (i % 9) * 0.045) + Math.sin(g.clock * 5 + i) * (g.over ? 6 : 1.5), H * 0.017, 0, TAU); c.fill(); }
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#4fb84a' : '#5cc957'; c.fillRect(0, H * (0.56 + i * 0.075), W, H * 0.08); } },
    draw(g, c) {
      this.place(g); const x0 = g.W / 2 - g.goal / 2, top = g.H * 0.17, bottom = g.H * 0.58; c.fillStyle = '#ffffff40'; c.fillRect(x0, top, g.goal, bottom - top); c.strokeStyle = '#ffffff99'; c.lineWidth = 1.5; c.beginPath(); for (let x = x0; x <= x0 + g.goal; x += g.goal / 24) { c.moveTo(x, top); c.lineTo(x, bottom); } for (let y = top; y < bottom; y += g.H * 0.045) { c.moveTo(x0, y); c.lineTo(x0 + g.goal, y); } c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = g.H * 0.02; c.strokeRect(x0, top, g.goal, bottom - top + 4);
      for (const o of g.opts) g.card(o, o.x, o.y, g.cw, g.cw * 0.95);
      g.img('gloves', g.W / 2 + g.keep, g.H * 0.57, g.H * 0.15);
      const f = g.fly, t = f ? f.t : 0, x = f ? g.W / 2 + (f.o.x - g.W / 2) * t : g.W / 2, y = f ? g.H * 0.88 + (f.o.y - g.H * 0.88) * t - Math.sin(t * Math.PI) * g.H * 0.12 : g.H * 0.88;
      c.fillStyle = '#0002'; c.beginPath(); c.ellipse(x, g.H * 0.95 - t * g.H * 0.33, g.H * 0.06 * (1 - t * 0.4), g.H * 0.014, 0, 0, TAU); c.fill(); g.img('ball', x, y, g.H * 0.15 * (1 - t * 0.45), t * 9);
    },
    tap(g, x, y) { if (g.fly) return; const o = g.opts.find((k) => Math.abs(k.x - x) < g.cw * 0.52 && Math.abs(k.y - y) < g.cw * 0.52); if (!o) return; fx.kick(); const other = g.opts.find((k) => k !== o); g.fly = { o, t: 0, keep: (o.ok ? other.x : o.x) - g.W / 2 }; },
  },
  croc: {
    place(g) { const k = g.opts.length, w = Math.min(g.W * 0.96, g.H * 1.8); g.cw = Math.min(w / k * 0.84, g.H * 0.28); g.opts.forEach((o, i) => { o.hx = g.W / 2 + (i - (k - 1) / 2) * (w / k); o.hy = g.H * 0.3 + (i % 2) * g.H * 0.05; }); },
    start(g) { g.fly = null; g.bite = 0; g.shake = 0; this.place(g); for (const o of g.opts) o.gone = false; },
    step(g, dt) { g.bite = Math.max(0, g.bite - dt); g.shake = Math.max(0, g.shake - dt); const f = g.fly; if (!f) return; f.t += dt * (f.home ? -2 : 2); if (f.t >= 1 && !f.home) { if (f.o.ok) { f.o.gone = true; g.fly = null; g.bite = 0.8; fx.chomp(); g.right(g.W / 2, g.H * 0.66, '#8ef08a'); } else { f.home = true; g.shake = 0.7; g.wrong(f.o); } } else if (f.t <= 0) g.fly = null; },
    back(g, c) { g.sky('#8fe3c0', '#e4ffe9'); const W = g.W, H = g.H; for (let i = 0; i < 7; i++) g.img('tree', W * (i / 6), H * 0.3, H * 0.34); c.fillStyle = '#3aa9d6'; c.fillRect(0, H * 0.46, W, H); c.strokeStyle = '#8fdcf5'; c.lineWidth = 4; for (let r = 0; r < 6; r++) { c.beginPath(); for (let x = 0; x <= W; x += 18) c.lineTo(x, H * (0.53 + r * 0.085) + Math.sin(x / 42 + g.clock * 2 + r) * 5); c.stroke(); } },
    draw(g, c) {
      this.place(g); const b = Math.abs(Math.sin(g.bite * 16)) * 0.13, k = Math.min(g.H * 0.44, g.W * 0.5); g.img('crocodile', g.W / 2 + Math.sin(g.shake * 30) * g.shake * 24, g.H * 0.77 + Math.sin(g.clock * 2) * 5, k * (1 + b));
      for (const o of g.opts) { if (o.gone) continue; const t = g.fly?.o === o ? clamp(g.fly.t, 0, 1) : 0, x = o.hx + (g.W / 2 - o.hx) * t, y = o.hy + (g.H * 0.66 - o.hy) * t + (t ? 0 : Math.sin(g.clock * 2 + o.hx) * 4), s = g.cw * (1 - t * 0.6); g.card(o, x, y, s, s); }
    },
    tap(g, x, y) { if (g.fly) return; const o = g.opts.find((k) => !k.gone && Math.abs(k.hx - x) < g.cw * 0.54 && Math.abs(k.hy - y) < g.cw * 0.56); if (o) { fx.tap(); g.fly = { o, t: 0 }; } },
  },
};

// Runs a game until every question is answered. ask(question) says the word; miss(id) remembers a mistake; round(n) shows how far he is.
export function run(canvas, name, questions, { ask, miss = () => {}, round = () => {}, done }) {
  const c = canvas.getContext('2d'), scene = SCENES[name], g = { c, W: 1, H: 1, round: 0, over: false, ended: false, clock: 0, bits: [], opts: [], bad: null };
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), was = g.W; g.W = Math.max(1, r.width); g.H = Math.max(1, r.height); canvas.width = g.W * d; canvas.height = g.H * d; c.setTransform(d, 0, 0, d, 0, 0); if (was > 1 && g.opts.length && !g.over) scene.start(g); };
  Object.assign(g, {
    sky(a, b) { const k = c.createLinearGradient(0, 0, 0, g.H); k.addColorStop(0, a); k.addColorStop(1, b); c.fillStyle = k; c.fillRect(0, 0, g.W, g.H); },
    hills(a, b) { for (const [col, y, n] of [[a, 0.83, 0], [b, 0.9, 2]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, g.H); for (let x = 0; x <= g.W + 20; x += 20) c.lineTo(x, g.H * y + Math.sin(x / g.W * 7 + n) * g.H * 0.035); c.lineTo(g.W, g.H); c.fill(); } },
    img(n, x, y, s, turn = 0) { const i = pic(n); if (!i.complete || !i.naturalWidth) return; if (turn) { c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(i, -s / 2, -s / 2, s, s); c.restore(); } else c.drawImage(i, x - s / 2, y - s / 2, s, s); },
    thing(o, x, y, s) { const it = o.item; if (it.kind === 'letter') { c.fillStyle = '#1d2b53'; c.font = fontOf(it, s * 0.72); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const m = c.measureText(it.t), k = Math.min(1, s * 0.98 / m.width); c.save(); c.translate(x, y); c.scale(k, k); c.fillText(it.t, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); c.restore(); } else g.img(it.pic, x, y, s * 0.94); },
    card(o, x, y, w, h) { const r = w * 0.16, bad = g.bad === o; c.fillStyle = '#0002'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2 + w * 0.04, w, h, r); c.fill(); c.fillStyle = bad ? '#ffd6d6' : '#fff'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r); c.fill(); c.strokeStyle = bad ? '#e5322d' : '#ffb02e'; c.lineWidth = w * 0.045; c.stroke(); g.thing(o, x, y, Math.min(w, h) * 0.86); },
    right(x, y, col) { if (g.over) return; g.over = true; fx.right(); for (let i = 0; i < 34; i++) { const a = rnd(0, TAU), v = rnd(0.2, 0.9) * g.H; g.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - g.H * 0.25, c: [col, '#ffd21f', '#ff5d5d', '#58c7ff', '#3ccf6e'][i % 5], t: rnd(0.5, 1.1), s: rnd(4, 10) }); } round(g.round + 1); setTimeout(next, 1150); },
    wrong(o) { g.bad = o; fx.wrong(); miss(questions[g.round].id); setTimeout(() => { if (g.ended) return; g.bad = null; if (!g.over) ask(questions[g.round]); }, 650); },
  });
  function begin() { const q = questions[g.round]; let ids = q.options; if (scene.lanes && ids.length > scene.lanes) { ids = [q.id, ...ids.filter((i) => i !== q.id).slice(0, scene.lanes - 1)].sort(() => Math.random() - 0.5); } g.opts = ids.map((id) => ({ id, item: ITEMS[id], ok: id === q.id })); while (scene.lanes && g.opts.length < scene.lanes) g.opts.push({ ...g.opts.find((o) => !o.ok) }); g.over = false; g.bad = null; scene.start(g); ask(q); }
  function next() { if (g.ended) return; g.round++; if (g.round >= questions.length) { stop(); done(); } else begin(); }
  let last = 0, frame = 0;
  const loop = (t) => { if (g.ended) return; frame = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; g.clock += dt; scene.step(g, dt); scene.back(g, c); scene.draw(g, c); g.bits = g.bits.filter((b) => (b.t -= dt) > 0); for (const b of g.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += g.H * 1.4 * dt; c.fillStyle = b.c; c.fillRect(b.x, b.y, b.s, b.s); } };
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e) => { e.preventDefault(); if (!g.over && !g.bad) scene.tap(g, ...at(e)); }, move = (e) => { scene.move?.(g, ...at(e)); };
  const watch = new ResizeObserver(size);
  function stop() { g.ended = true; cancelAnimationFrame(frame); watch.disconnect(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); size(); watch.observe(canvas); begin(); frame = requestAnimationFrame(loop);
  return { stop, state: g };
}
