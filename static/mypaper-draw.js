// Draws the fun front page on a canvas, 1080 x 1350. Everything happens in the reader's browser.
import { FUN, OCCASIONS } from './mypaper-words.js';
import { gregorian, kollavarsham } from './calendar.js';

export const W = 1080, H = 1350;
const INK = '#1b1719', RED = '#a80d23', PAPER = '#ece6da', M = 48;
const sans = (size, weight = 700) => `${weight} ${size}px Anek, "Noto Sans Malayalam", sans-serif`;
const serif = (size, weight = 400) => `${weight} ${size}px SerifMl, "Noto Serif Malayalam", serif`;

export const loadFonts = () => Promise.all([sans(40, 800), sans(40, 600), serif(30), serif(30, 700)].flatMap((f) => ['അ', 'A'].map((t) => document.fonts.load(f, t))));

function lines(g, text, width) {
  const out = [];
  let row = '';
  for (const w of text.split(' ')) { const next = row ? `${row} ${w}` : w; if (row && g.measureText(next).width > width) { out.push(row); row = w; } else row = next; }
  return [...out, row];
}
// The largest size at which the text fits on one line.
function fit(g, text, width, most, font) { g.font = font(100); return Math.min(most, Math.floor(100 * width / g.measureText(text).width)); }
function rule(g, y, h = 2, x = M, w = W - 2 * M) { g.fillStyle = INK; g.fillRect(x, y, w, h); }

let grain;
function paper(g) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  if (!grain) {
    grain = document.createElement('canvas'); grain.width = grain.height = 180;
    const c = grain.getContext('2d'), d = c.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 70; d.data[i + 1] = 55; d.data[i + 2] = 40; d.data[i + 3] = Math.random() * 26; }
    c.putImageData(d, 0, 0);
  }
  g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H);
}

// The same confetti every time, so the picture does not jump while somebody types.
function confetti(g, x, y, w, h, colours) {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    g.save(); g.translate(x + r() * w, y + r() * h); g.rotate(r() * 6.3); g.fillStyle = colours[i % colours.length];
    if (i % 3) g.fillRect(-9, -4, 18, 8); else { g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }
    g.restore();
  }
}
function cake(g, cx, base, u) {
  const tier = (w, h, y, body, cream) => {
    g.fillStyle = body; g.beginPath(); g.roundRect(cx - w / 2, y - h, w, h, [16, 16, 6, 6]); g.fill();
    g.fillStyle = cream; g.beginPath(); g.moveTo(cx - w / 2, y - h + 16); g.arcTo(cx - w / 2, y - h, cx, y - h, 16); g.arcTo(cx + w / 2, y - h, cx + w / 2, y, 16);
    const n = Math.round(w / 44), step = w / n;
    g.lineTo(cx + w / 2, y - h + 30);
    for (let i = 0; i < n; i++) { const x = cx + w / 2 - i * step, deep = i % 2 ? 26 : 48; g.bezierCurveTo(x, y - h + 30 + deep, x - step, y - h + 30 + deep, x - step, y - h + 30); }
    g.closePath(); g.fill();
  };
  g.fillStyle = '#8d8580'; g.beginPath(); g.ellipse(cx, base, 250 * u, 20 * u, 0, 0, 7); g.fill();
  g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(cx, base - 7, 244 * u, 17 * u, 0, 0, 7); g.fill();
  tier(400 * u, 150 * u, base - 8, '#a80d23', '#fff5e6'); tier(270 * u, 120 * u, base - 8 - 150 * u, '#e0a11b', '#fff5e6');
  const top = base - 8 - 270 * u;
  [-88, -44, 0, 44, 88].forEach((dx, i) => {
    const x = cx + dx * u, c = 78 * u;
    g.fillStyle = i % 2 ? '#0c5a63' : '#1d3f72'; g.fillRect(x - 7 * u, top - c, 14 * u, c + 3);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x, top - c); g.lineTo(x, top - c - 10 * u); g.stroke();
    for (const [k, col] of [[1, '#e8590c'], [.55, '#ffe08a']]) { const b = top - c - 6 * u, f = 46 * u * k; g.fillStyle = col; g.beginPath(); g.moveTo(x, b - f); g.bezierCurveTo(x + 24 * u * k, b - f * .35, x + 13 * u * k, b, x, b); g.bezierCurveTo(x - 13 * u * k, b, x - 24 * u * k, b - f * .35, x, b - f); g.fill(); }
  });
}
function flower(g, x, y, r, petal, heart) {
  g.fillStyle = petal; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.ellipse(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .55, r * .36, a, 0, 7); g.fill(); }
  g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * .28, 0, 7); g.fill();
}
function rings(g, cx, cy, r) {
  const ring = (x, from, to) => { for (const [w, c] of [[r * .24, '#8a5a0a'], [r * .19, '#e0a11b'], [r * .06, '#ffe9a8']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, cy, r, from, to); g.stroke(); } };
  const a = cx - r * .62, b = cx + r * .62;
  ring(a, 0, 7); ring(b, 0, 7); ring(a, -1.25, -.45);
  const s = r * .3, top = cy - r * 1.02;
  g.fillStyle = '#fff'; g.strokeStyle = '#1d3f72'; g.lineWidth = 4; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(b - s, top - s); g.lineTo(b - s * .5, top - s * 1.5); g.lineTo(b + s * .5, top - s * 1.5); g.lineTo(b + s, top - s); g.lineTo(b, top + s * .2); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(b - s, top - s); g.lineTo(b + s, top - s); g.moveTo(b - s * .4, top - s); g.lineTo(b, top + s * .2); g.lineTo(b + s * .4, top - s); g.stroke();
}
function garland(g, x, y, w) {
  for (let k = 0; k < 2; k++) for (let i = 0; i <= 13; i++) { const t = i / 13, px = x + w / 2 * (k + t), py = y + Math.sin(Math.PI * t) * 96; flower(g, px, py, i % 4 === 2 ? 25 : 21, i % 4 === 2 ? '#e8590c' : '#fffdf6', i % 4 === 2 ? '#a80d23' : '#e0a11b'); }
}
function art(g, kind, x, y, w, h) {
  g.fillStyle = kind === 'birthday' ? '#f4cf6b' : '#7c1328'; g.fillRect(x, y, w, h);
  if (kind === 'birthday') { confetti(g, x, y, w, h * .62, ['#a80d23', '#0c5a63', '#1d3f72', '#fffdf6']); cake(g, x + w / 2, y + h - 56, Math.min(1.12, h / 520)); }
  else { garland(g, x, y + 22, w); rings(g, x + w / 2, y + h * .6, Math.min(w * .21, h * .24)); }
}
// The photo fills its frame. zoom 1 to 3; x and y from 0 to 1 say which part shows.
function photo(g, p, x, y, w, h) {
  const k = Math.max(w / p.img.width, h / p.img.height) * p.zoom, sw = w / k, sh = h / k;
  g.drawImage(p.img, (p.img.width - sw) * p.x, (p.img.height - sh) * p.y, sw, sh, x, y, w, h);
}

export function draw(canvas, d) {
  const g = canvas.getContext('2d'), o = OCCASIONS[d.kind], [kicker, deck] = o.heads[d.head] || o.heads[0];
  g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0);
  g.textBaseline = 'alphabetic'; paper(g);

  const lw = 560, lh = lw * 347 / 1434;
  if (d.logo) g.drawImage(d.logo, (W - lw) / 2, 26, lw, lh);
  rule(g, 176); rule(g, 218);
  g.font = sans(23, 600); g.fillStyle = INK; g.textAlign = 'left';
  g.fillText([d.place, gregorian(d.date)].filter(Boolean).join(', '), M, 206);
  g.textAlign = 'right'; g.fillText(`കൊല്ലവർഷം ${kollavarsham(d.date).text}`, W - M, 206);

  // The mark that this is not news stands under the name of the paper, on the picture and at the foot.
  g.fillStyle = RED; g.fillRect(M, 228, W - 2 * M, 50);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = sans(29, 750); g.fillText(FUN, W / 2, 263);

  g.fillStyle = RED; g.font = sans(fit(g, kicker, W - 2 * M, 58, (s) => sans(s, 750)), 750); g.fillText(kicker, W / 2, 345);
  g.fillStyle = INK;
  const width = W - 2 * M, big = (s) => sans(s, 800);
  let y = 345;
  const one = d.names.join(' & '), size = fit(g, one, width, 124, big);
  for (const t of d.names.length > 1 && size < 74 ? [`${d.names[0]} &`, d.names[1]] : [one]) {
    const s = fit(g, t, width, d.names.length > 1 && size < 74 ? 84 : 124, big);
    y += s * 1.16; g.font = big(s); g.fillText(t, W / 2, y);
  }
  y += 62; g.font = serif(fit(g, deck, width, 33, (s) => serif(s, 700)), 700); g.fillText(deck, W / 2, y);
  y += 30; rule(g, y, 3);

  // The picture on the left, three small columns on the right.
  const top = y + 20, foot = H - 116, pw = 610, ph = foot - top, rx = M + pw + 30, rw = W - M - rx;
  g.save(); g.beginPath(); g.rect(M, top, pw, ph); g.clip();
  if (d.photo) photo(g, d.photo, M, top, pw, ph); else art(g, d.kind, M, top, pw, ph);
  g.fillStyle = RED; g.fillRect(M, foot - 44, pw, 44); g.fillStyle = '#fff'; g.font = sans(25, 700); g.fillText(FUN, M + pw / 2, foot - 13);
  g.restore(); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(M, top, pw, ph);

  let ry = top;
  g.textAlign = 'left';
  if (d.count && o.unit) {
    g.fillStyle = INK; g.fillRect(rx, ry, rw, 124);
    g.fillStyle = '#ffd766'; g.font = sans(104, 800); const n = String(d.count), nw = g.measureText(n).width; g.font = sans(40, 700); const uw = g.measureText(o.unit).width;
    const left = rx + (rw - nw - uw - 16) / 2; g.fillText(o.unit, left + nw + 16, ry + 96); g.font = sans(104, 800); g.fillText(n, left, ry + 96);
    ry += 146;
  }
  // The columns take the largest letters that fit, and share what space is left.
  const set = (size) => { g.font = serif(size); const rows = o.boxes.map(([, t]) => lines(g, t, rw)); return { size, rows, high: rows.reduce((n, r) => n + 58 + r.length * size * 1.45, 0) }; };
  let col = set(30); while (col.high > foot - ry && col.size > 18) col = set(col.size - 1);
  const gap = Math.max(0, foot - ry - col.high) / 3;
  o.boxes.forEach(([h], i) => {
    rule(g, ry, 5, rx, rw); g.fillStyle = RED; g.font = sans(31, 800); g.fillText(h, rx, ry + 40);
    g.fillStyle = INK; g.font = serif(col.size); col.rows[i].forEach((l, n) => g.fillText(l, rx, ry + 46 + col.size * 1.45 * (n + .8)));
    ry += 58 + col.rows[i].length * col.size * 1.45 + gap;
  });

  rule(g, foot + 16, 3);
  g.textAlign = 'center'; g.fillStyle = INK;
  const wish = d.from ? `ആശംസകളോടെ, ${d.from}` : 'ഹൃദയം നിറഞ്ഞ ആശംസകൾ';
  g.font = sans(fit(g, wish, width, 36, (s) => sans(s, 750)), 750); g.fillText(wish, W / 2, foot + 60);
  g.fillStyle = '#544c4d'; g.font = sans(23, 600); g.fillText('വായനക്കാർ സ്വയം ഉണ്ടാക്കുന്ന പേജ്: southexpressnews.com/mypaper', W / 2, foot + 96);
}
