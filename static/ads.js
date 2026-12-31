// The "Advertise with us" page: tries a shop's name on the six places.
import './book.js';
import { calendar, corners, PAD } from './cal.js';
import { HIGH, WIDE, label, onBand } from './band.js';
const names = document.querySelectorAll('[data-name]'), form = document.querySelector('.try'), box = form.querySelector('input');
// The name on the glass bends with it: thin upright slices, each put where the 3D scene has that part of the band.
const cup = document.querySelector('.cup'), CAM = { m: [1, 0, 0, 0.045, 0, 0.82443, -0.56596, -0.52, 0, 0.56596, 0.82443, 0.74], f: 1.9444, t: [-0.15, -0.05, 0] };
// Where a point of the scene is in a picture that begins at X, Y of the 1366 x 768 view and is S times bigger.
const view = (at, X, Y, S) => { const p = at.map((v, k) => v - CAM.m[k * 4 + 3]), [x, y, z] = [0, 1, 2].map((k) => CAM.m[k] * p[0] + CAM.m[4 + k] * p[1] + CAM.m[8 + k] * p[2]); return [((CAM.f * x / -z * 0.5 + 0.5) * 1366 - X) * S, ((0.5 - CAM.f * 16 / 9 * y / -z * 0.5) * 768 - Y) * S]; };
const spot = (i, up) => view(onBand(CAM, i, up), 220, 275, 4);
let turn = 0;
async function bend(name) {
  const mine = ++turn, ink = await label(name, false); if (mine !== turn) return;
  const g = cup.getContext('2d'), S = 128, w = WIDE / S; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cup.width, cup.height);
  for (let i = 0; i < S; i++) { const [a, b] = spot(i / S, 1), [c, d] = spot((i + 1) / S, 1), [e, f] = spot(i / S, 0); g.setTransform((c - a) / w, (d - b) / w, (e - a) / HIGH, (f - b) / HIGH, a, b); g.drawImage(ink, i * w, 0, w, HIGH, 0, 0, w, HIGH); }
}
// The board on the auto, drawn like the one in the game (arcade/auto.js).
const sign = document.querySelector('canvas.on-auto'); let last = 0;
async function paint(name) { const mine = ++last, ink = await label(name, false); if (mine !== last) return; const g = sign.getContext('2d'); g.clearRect(0, 0, 710, 290); g.drawImage(ink, -157, -55); }
// The calendar lies on the table as on the front page (CAL in paper.js), drawn in thin rows.
const table = document.querySelector('.sheet'); let turned = 0;
async function lay(name) {
  const mine = ++turned, ink = await calendar(name); if (mine !== turned) return;
  const g = table.getContext('2d'), R = 90, h = ink.height / R, at = corners([-0.272, -0.052], 0.07, 0.74), mid = (a, b, k) => view([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0.001], 60, 240, 1440 / 420);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, table.width, table.height);
  // Thin rows leave faint seams, so the paper itself, which has no soft edge, is drawn a second time with rows that overlap.
  for (const [side, more] of [[0, 0], [PAD + 1, 3]]) for (let i = 0; i < R; i++) {
    const a = mid(at[0], at[2], i / R), b = mid(at[1], at[3], i / R), c = mid(at[0], at[2], (i + 1) / R), y = Math.max(i * h, side), tall = Math.min(i * h + h + more, ink.height - side) - y, w = ink.width - 2 * side; if (tall <= 0) continue;
    g.setTransform((b[0] - a[0]) / ink.width, (b[1] - a[1]) / ink.width, (c[0] - a[0]) / h, (c[1] - a[1]) / h, a[0], a[1]); g.drawImage(ink, side, y, w, tall, side, y - i * h, w, tall);
  }
}
const show = () => { const name = box.value.trim() || box.placeholder; for (const e of names) { e.textContent = name; fit(e); } bend(name); paint(name); lay(name); };
// A long name gets smaller letters, so that it stays inside its picture.
const fit = (e) => { e.style.fontSize = ''; const sign = e.parentElement, frame = sign.parentElement.clientWidth, over = Math.max(sign.offsetLeft + sign.offsetWidth, e.offsetLeft + e.offsetWidth) - frame * 0.94, w = e.offsetWidth; if (!sign.matches('.on-cricket') && over > 0) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * (w - over) / w / frame * 100}cqw`; };
document.fonts.ready.then(show); form.hidden = false; form.addEventListener('submit', (e) => { e.preventDefault(); box.blur(); }); box.addEventListener('input', show); show();
