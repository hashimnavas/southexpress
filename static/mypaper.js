// The fun front page: the form, the photo and sharing. Names and photos never leave this browser.
import { openPhoto } from './shrink.js';
import { countOf, ERRORS, FUN, nameOf, OCCASIONS } from './mypaper-words.js';
import { draw, H, loadFonts, W } from './mypaper-draw.js';

const form = document.querySelector('.mine-form'), f = form.elements, canvas = document.querySelector('.mine-view canvas');
const say = document.querySelector('.mine-view .say'), shareBtn = document.querySelector('.mine-share'), saveBtn = document.querySelector('.mine-save');
const SAMPLE = { birthday: ['നിങ്ങളുടെ പേര്'], wedding: ['വധു', 'വരൻ'], anniversary: ['നിങ്ങൾ', 'പ്രിയപ്പെട്ടയാൾ'] };
const link = `${location.origin}/mypaper/`;
let logo = null, photo = null, file = null, turn = 0;

const kind = () => f.kind.value;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
f.date.value = today();

function heads() {
  const o = OCCASIONS[kind()];
  f.head.replaceChildren(...o.heads.map(([t], i) => new Option(t, i)));
  form.querySelector('.second').hidden = !o.couple;
  form.querySelector('.count').hidden = !o.unit;
  if (o.unit) { form.querySelector('.count span').textContent = o.count; f.count.max = o.max; }
  f.count.value = '';
}
// Shows what is wrong beside each field and returns the names, or null.
function names(strict) {
  const list = [f.name1, ...(OCCASIONS[kind()].couple ? [f.name2] : []), f.from].map((el) => {
    const r = nameOf(el.value), optional = el === f.from, bad = r.error && !(r.error === 'empty' && (optional || !strict));
    el.setAttribute('aria-invalid', !!bad); document.getElementById(`${el.id}-e`).textContent = bad ? ERRORS[r.error] : '';
    return { el, name: r.name, bad, optional };
  });
  return list;
}
function render(strict = false) {
  const list = names(strict), people = list.filter((x) => !x.optional), o = OCCASIONS[kind()];
  const ready = !list.some((x) => x.bad) && people.every((x) => x.name);
  const date = f.date.value ? new Date(`${f.date.value}T12:00:00+05:30`) : new Date();
  draw(canvas, { kind: kind(), head: +f.head.value, names: people.map((x, i) => x.name || SAMPLE[kind()][i]), from: list.at(-1).name, count: o.unit ? countOf(f.count.value, o.max) : null, place: f.place.value, date, photo, logo });
  canvas.setAttribute('aria-label', `${FUN}. ${o.name}: ${people.map((x) => x.name || '').join(', ')}`);
  // The file is made ahead: phones allow sharing only straight after a tap.
  file = null; const mine = ++turn;
  shareBtn.disabled = saveBtn.disabled = false; say.textContent = '';
  if (ready) canvas.toBlob((b) => { if (b && mine === turn) file = new File([b], 'south-express-fun-page.jpg', { type: 'image/jpeg' }); }, 'image/jpeg', 0.92);
  return list.find((x) => x.bad)?.el || (ready ? null : people.find((x) => !x.name).el);
}
let wait; const soon = () => { clearTimeout(wait); wait = setTimeout(render, 60); };

form.addEventListener('submit', (e) => e.preventDefault());
form.addEventListener('input', (e) => {
  if (e.target === f.photo) return;
  if (e.target.name === 'kind') heads();
  if (photo && e.target.closest('.crop')) Object.assign(photo, { zoom: +f.zoom.value, x: +f.px.value, y: +f.py.value });
  soon();
});
f.photo.addEventListener('change', async () => {
  const [pic] = f.photo.files, note = form.querySelector('.photo-e');
  note.textContent = '';
  if (!pic) return;
  try {
    const full = await openPhoto(pic, () => { note.textContent = 'ഐഫോൺ ഫോട്ടോ തുറക്കുന്നു. കുറച്ചു സെക്കൻഡ് കാത്തിരിക്കൂ…'; }), k = Math.min(1, 2000 / Math.max(full.width, full.height));
    note.textContent = '';
    // A smaller copy keeps the sliders smooth on phones.
    const img = document.createElement('canvas'); img.width = Math.round(full.width * k); img.height = Math.round(full.height * k);
    img.getContext('2d').drawImage(full, 0, 0, img.width, img.height); full.close();
    f.zoom.value = 1; f.px.value = 0.5; f.py.value = 0.3;
    photo = { img, zoom: 1, x: 0.5, y: 0.3 };
  } catch { photo = null; note.textContent = 'ഈ ഫോട്ടോ തുറക്കാനായില്ല. JPG അല്ലെങ്കിൽ PNG നോക്കൂ.'; }
  form.querySelector('.crop').hidden = !photo; render();
});
form.querySelector('.drop').addEventListener('click', () => { photo = null; f.photo.value = ''; form.querySelector('.crop').hidden = true; render(); });

// Waits for the picture, or points at the field that still needs a name.
function check() {
  clearTimeout(wait);
  const wrong = names(true).find((x) => x.bad)?.el;
  if (!wrong) { if (file) return true; render(); say.textContent = 'ചിത്രം തയ്യാറാകുന്നു. ഒന്നുകൂടി അമർത്തൂ.'; return false; }
  say.textContent = 'ആദ്യം പേര് ശരിയായി എഴുതൂ.'; wrong.focus(); wrong.scrollIntoView({ block: 'center' });
  return false;
}
function save() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
saveBtn.addEventListener('click', () => { if (check()) { save(); say.textContent = 'ചിത്രം ഫോണിലോ കമ്പ്യൂട്ടറിലോ സേവ് ചെയ്തു.'; } });
shareBtn.addEventListener('click', async () => {
  if (!check()) return;
  const data = { files: [file], text: `നിങ്ങളുടെ പേരും പത്രത്തിൽ കാണണോ? ${link}` };
  if (!navigator.canShare?.(data)) { save(); say.textContent = 'ഇവിടെ നേരിട്ട് പങ്കിടാനാവില്ല. ചിത്രം സേവ് ചെയ്തു; അത് WhatsApp-ൽ അയക്കാം.'; return; }
  try { await navigator.share(data); } catch (e) { if (e.name !== 'AbortError') { save(); say.textContent = 'പങ്കിടാനായില്ല. ചിത്രം സേവ് ചെയ്തു; അത് WhatsApp-ൽ അയക്കാം.'; } }
});

canvas.width = W; canvas.height = H;
heads();
const im = new Image(); im.src = '/logo-ink.png';
await Promise.allSettled([loadFonts(), im.decode().then(() => { logo = im; })]);
render();
