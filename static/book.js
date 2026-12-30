// The booking form on the "Advertise with us" page. The server checks everything again and works out the price.
import { api, make } from './player.js';
const part = document.querySelector('.book');
if (part) {
  const form = part.querySelector('form'), f = form.elements, say = form.querySelector('.say'), when = form.querySelector('.when'), prices = JSON.parse(part.dataset.prices);
  const add = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), nice = (d) => d.split('-').reverse().join('-');
  const today = new Date(Date.now() + 198e5).toISOString().slice(0, 10), money = (n) => `₹${n.toLocaleString('en-IN')}`;
  const SAY = { name: 'പേര് 2 മുതൽ 24 വരെ അക്ഷരം വേണം.', url: 'വെബ്സൈറ്റ് ലിങ്കോ WhatsApp നമ്പറോ ശരിയായി എഴുതൂ.', phone: 'ഫോൺ നമ്പർ ശരിയായി എഴുതൂ.', from: 'തുടങ്ങുന്ന ദിവസം നാളെ മുതൽ 60 ദിവസത്തിനുള്ളിലാകണം.', utr: 'UTR 12 അക്കമാണ്. പണമയച്ച ശേഷം UPI ആപ്പിൽ നോക്കൂ.', taken: 'ഈ ദിവസങ്ങൾ മറ്റൊരാൾ ബുക്ക് ചെയ്തു. മറ്റൊരു ദിവസം തിരഞ്ഞെടുത്ത് വീണ്ടും അമർത്തൂ. പണം അയച്ചെങ്കിൽ വീണ്ടും അയക്കേണ്ട; അതേ UTR മതി.', used: 'ഈ UTR ഉപയോഗിച്ചു കഴിഞ്ഞു.', rest: 'ഇന്ന് കൂടുതൽ ബുക്കിങ് എടുക്കാനാവില്ല. WhatsApp-ൽ അറിയിക്കൂ.' };
  let taken = [];
  const weeks = () => Number(f.weeks.value), end = (from) => add(from, weeks() * 7 - 1);
  const clash = (from) => taken.find((x) => x.spot === f.spot.value && x.from <= end(from) && from <= x.to);
  const free = () => { let d = add(today, 1), x; while ((x = clash(d))) d = add(x.to, 1); return d; };
  const show = () => {
    form.querySelector('[data-sum]').textContent = money(prices[f.spot.value] * weeks());
    for (const q of form.querySelectorAll('[data-code]')) q.hidden = Number(q.dataset.code) !== prices[f.spot.value] * weeks();
    const d = f.from.value, bad = d && clash(d);
    when.classList.toggle('bad', !!bad);
    when.textContent = !d ? '' : bad ? `ഈ ദിവസങ്ങളിൽ ഒഴിവില്ല. ${nice(free())} മുതൽ ഒഴിവുണ്ട്.` : `${nice(d)} മുതൽ ${nice(end(d))} വരെ`;
  };
  const first = () => { const d = free(); f.from.value = d <= f.from.max ? d : ''; show(); };
  f.from.min = add(today, 1); f.from.max = add(today, 60);
  form.addEventListener('change', (e) => (['spot', 'weeks'].includes(e.target.name) && (!f.from.value || clash(f.from.value)) ? first() : show()));
  // The name tried on the pictures above is also the name in the form, until the shop changes it there.
  const tried = document.querySelector('#shop'); let own = false;
  tried.addEventListener('input', () => { if (!own) f.name.value = tried.value; }); f.name.addEventListener('input', () => { own = true; });
  const copy = form.querySelector('.copy');
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'പകർത്തി'; } catch { /* the number is there to read */ } });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); say.textContent = '';
    if (clash(f.from.value)) { say.textContent = SAY.taken; return; }
    const go = form.querySelector('.go'); go.disabled = true;
    const sent = { spot: f.spot.value, weeks: weeks(), from: f.from.value, name: f.name.value, url: f.url.value, phone: f.phone.value, utr: f.utr.value }, r = await api('book', sent);
    go.disabled = false;
    if (!r.ok) { say.textContent = SAY[r.error] || 'നടന്നില്ല. അല്പം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കൂ. വീണ്ടും പണം അയക്കരുത്.'; f[r.error]?.focus?.(); if (r.error === 'taken') await look(); return; }
    const done = make('div', 'booked'), tell = make('a', 'go', 'WhatsApp-ൽ അറിയിക്കാം'), spot = form.querySelector('[name=spot]:checked + span').firstChild.textContent;
    tell.href = `https://wa.me/${part.dataset.whatsapp}?text=${encodeURIComponent(`പരസ്യം ബുക്ക് ചെയ്തു.\n${sent.name}\n${spot}, ${nice(r.from)} – ${nice(r.to)}\n${money(r.amount)}, UTR ${sent.utr}`)}`; tell.rel = 'noopener'; tell.target = '_blank';
    const yes = make('p', 'yes', 'ബുക്കിങ് കിട്ടി. നന്ദി!'); yes.tabIndex = -1;
    done.append(yes, make('p', '', `${sent.name}: ${spot}, ${nice(r.from)} മുതൽ ${nice(r.to)} വരെ. പണം ഉറപ്പാക്കിയ ശേഷം പരസ്യം പ്രസിദ്ധീകരിക്കും. വേഗം നോക്കാൻ WhatsApp-ലും അറിയിക്കൂ.`), ...(part.dataset.whatsapp ? [tell] : []));
    form.replaceWith(done); yes.focus();
  });
  // The free days, asked again when the shop comes back from its payment app.
  async function look() { const r = await api('ads'); if (Array.isArray(r.taken)) { taken = r.taken; if (!f.from.value || !own && !f.utr.value && clash(f.from.value)) first(); else show(); } }
  form.hidden = false; first(); await look();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && form.isConnected) look(); });
}
