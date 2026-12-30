// The "Advertise with us" page: tries a shop's name on the three places, and shows the visitor numbers.
import './book.js';
import { HIGH, WIDE, label, onBand } from './band.js';
const names = document.querySelectorAll('[data-name]'), form = document.querySelector('.try'), box = form.querySelector('input');
// The name on the glass bends with it: thin upright slices, each put where the 3D scene has that part of the band.
const cup = document.querySelector('.cup'), CAM = { m: [1, 0, 0, 0.045, 0, 0.82443, -0.56596, -0.52, 0, 0.56596, 0.82443, 0.74], f: 1.9444, t: [-0.15, -0.05, 0] };
const spot = (i, up) => { const p = onBand(CAM, i, up).map((v, k) => v - CAM.m[k * 4 + 3]), [x, y, z] = [0, 1, 2].map((k) => CAM.m[k] * p[0] + CAM.m[4 + k] * p[1] + CAM.m[8 + k] * p[2]); return [((CAM.f * x / -z * 0.5 + 0.5) * 1366 - 220) * 4, ((0.5 - CAM.f * 16 / 9 * y / -z * 0.5) * 768 - 275) * 4]; };
let turn = 0;
async function bend(name) {
  const mine = ++turn, ink = await label(name, false); if (mine !== turn) return;
  const g = cup.getContext('2d'), S = 128, w = WIDE / S; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cup.width, cup.height);
  for (let i = 0; i < S; i++) { const [a, b] = spot(i / S, 1), [c, d] = spot((i + 1) / S, 1), [e, f] = spot(i / S, 0); g.setTransform((c - a) / w, (d - b) / w, (e - a) / HIGH, (f - b) / HIGH, a, b); g.drawImage(ink, i * w, 0, w, HIGH, 0, 0, w, HIGH); }
}
const show = () => { const name = box.value.trim() || box.placeholder; for (const e of names) { e.textContent = name; fit(e); } bend(name); };
// A long name gets smaller letters, so that it stays inside its picture.
const fit = (e) => { e.style.fontSize = ''; const sign = e.parentElement, frame = sign.parentElement.clientWidth, over = Math.max(sign.offsetLeft + sign.offsetWidth, e.offsetLeft + e.offsetWidth) - frame * 0.94, w = e.offsetWidth; if (!sign.matches('.on-cricket') && over > 0) e.style.fontSize = `${parseFloat(getComputedStyle(e).fontSize) * (w - over) / w / frame * 100}cqw`; };
document.fonts.ready.then(show); form.hidden = false; form.addEventListener('submit', (e) => { e.preventDefault(); box.blur(); }); box.addEventListener('input', show); show();
try {
  const r = await (await fetch('/api/play/visitors')).json();
  if (Number.isInteger(r.week)) {
    for (const k of ['week', 'month']) document.querySelector(`[data-n=${k}]`).textContent = r[k].toLocaleString('en-IN');
    document.querySelector('.reach dl').hidden = false; document.querySelector('.soon').hidden = true;
  }
} catch { /* the numbers stay away */ }
