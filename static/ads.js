// The "Advertise with us" page: tries a shop's name on the six places.
import './book.js';
import { BRAND, CUT, carve, corners, lay, letters } from './carve.js';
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
// The names on the auto, the radio and the table, as in the game (arcade/auto.js) and on the front page (paper.js).
const [auto, radio, table] = ['auto', 'radio', 'table'].map((x) => document.querySelector(`.cut-${x}`).getContext('2d')); let last = 0;
const AUTO = [485, 623, 469, 131]; // where the name is in the picture of the auto
async function cut(name) {
  const mine = ++last, brand = await carve(name, 1500, 150, { two: false, ad: 'side' }), big = await carve(name, 1440, 512, { ad: 'over' }); if (mine !== last) return;
  for (const g of [auto, radio, table]) g.clearRect(0, 0, 1440, 1080);
  auto.fillStyle = '#ffe9a8'; letters(auto, name, AUTO)(auto);
  lay(radio, brand, BRAND.wide.map(([x, y]) => [(286.9 + 382.5 * x - 204.9) * 1440 / 382.5, (38.4 + 261.1 * y - 42.35) * 1440 / 382.5]));
  lay(table, big, corners(CUT[1]).map(([x, y]) => view([x, y, 0.001], 0, 240, 1440 / 440)));
}
const show = () => { const name = box.value.trim() || box.placeholder; for (const e of names) { e.textContent = name; fit(e); } bend(name); cut(name); };
// A long name gets smaller letters, so that it stays inside its picture.
const fit = (e) => { e.style.fontSize = ''; const sign = e.parentElement, frame = sign.parentElement.clientWidth, over = Math.max(sign.offsetLeft + sign.offsetWidth, e.offsetLeft + e.offsetWidth) - frame * 0.94, w = e.offsetWidth; if (!sign.matches('.on-cricket') && over > 0) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * (w - over) / w / frame * 100}cqw`; };
document.fonts.ready.then(show); form.hidden = false; form.addEventListener('submit', (e) => { e.preventDefault(); box.blur(); }); box.addEventListener('input', show); show();
