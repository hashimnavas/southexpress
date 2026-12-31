// Draws one family notice or classified as it looks in the paper. The same card is the preview in the form and on /approve/.
import { nth } from './letters.js';
import { make } from './player.js';
import { KINDS, years } from './notice-kinds.js';
const NS = 'http://www.w3.org/2000/svg';
const draw = (cls, box, d) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); for (const [c, p] of d) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', p); e.setAttribute('class', c); s.append(e); } return s; };
export const lamp = () => draw('nt-lamp', '0 0 40 48', [['flame', 'M20 3c7 8 8 15 0 21-8-6-7-13 0-21z'], ['heart', 'M20 12c3 4 3 7 0 10-3-3-3-6 0-10z'], ['oil', 'M5 26h30c-1 7-6 10-11 10v4h6v4H10v-4h6v-4C11 36 6 33 5 26z']]);
const heart = () => draw('nt-heart', '0 0 24 22', [['', 'M12 21C5 15.500 1 11.500 1 7a5.700 5.700 0 0111-2.400A5.700 5.700 0 0123 7c0 4.500-4 8.500-11 14z']]);
const nice = (d) => new Intl.DateTimeFormat('ml-IN-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d));
const photo = (n, src) => { const i = make('img', 'nt-pic'); i.src = src || `/api/play/noticepic?id=${n.id}`; if (n.w) { i.width = n.w; i.height = n.h; } i.alt = [n.name, n.name2].filter(Boolean).join(', ') || n.title || ''; if (!src) i.loading = 'lazy'; return i; };
export const phoneLink = (p) => (p.length === 10 ? `+91${p}` : `+${p}`);
const done = new Set((() => { try { return JSON.parse(localStorage.getItem('wishes') || '[]'); } catch { return []; } })());

// `src`: the photo in the form's preview. `send`: what a tap on the wish button does; without it there are no buttons.
export function familyCard(n, { src, send, link, h = 'h3' } = {}) {
  const k = KINDS[n.kind], a = make('article', `nt-card nt-k-${n.kind}`), name = make(h, 'nt-name');
  if (n.kind === 'wedding') name.append(make('span', '', n.name), heart(), make('span', '', n.name2)); else name.textContent = n.name;
  if (link) { const l = make('a'); l.href = `/family/?n=${n.id}`; l.append(...name.childNodes); name.append(l); }
  let head = k.head;
  if (n.kind === 'memory' && n.date) { const y = years(n.date, n.from); if (y > 0) head = `${nth(y)} ചരമവാർഷികം`; }
  a.append(make('p', 'nt-head', head));
  if (src || n.w) a.append(photo(n, src));
  if (n.kind === 'memory') a.append(lamp());
  a.append(name);
  const line = (cls, t) => t && a.append(make('p', cls, t));
  if (n.kind === 'obituary') { line('nt-sub', [n.age > 0 && `${n.age} വയസ്സ്`, n.place].filter(Boolean).join(', ')); line('nt-line', n.date && `അന്തരിച്ചത് ${nice(n.date)}`); if (n.rites) { const p = make('p', 'nt-rites'); p.append(make('b', '', 'സംസ്കാരം: '), n.rites); a.append(p); } }
  if (n.kind === 'wedding') { line('nt-sub', n.date && nice(n.date)); line('nt-line', n.place); }
  if (n.kind === 'memory') { line('nt-sub', n.place); line('nt-line', n.date && nice(n.date)); }
  line('nt-words', n.words);
  if (n.by) { const p = make('p', 'nt-by'); p.append(make('span', '', { birthday: 'ആശംസകളോടെ', wedding: 'അറിയിക്കുന്നത്', memory: 'സ്മരണയോടെ' }[n.kind]), ` ${n.by}`); a.append(p); }
  if (send) {
    const b = make('button', 'nt-wish'), t = make('span', '', k.wish), c = make('b', '', n.votes ? String(n.votes) : ''); b.type = 'button';
    b.append(['obituary', 'memory'].includes(n.kind) ? lamp() : heart(), t, c);
    const lit = () => { b.disabled = true; b.classList.add('on'); };
    if (done.has(n.id)) lit();
    b.addEventListener('click', async () => { b.disabled = true; const r = await send(n.id); if (r.votes === undefined) { b.disabled = false; t.textContent = 'നടന്നില്ല. വീണ്ടും ശ്രമിക്കൂ'; return; } t.textContent = k.wish; c.textContent = r.votes; lit(); done.add(n.id); try { localStorage.setItem('wishes', JSON.stringify([...done].slice(-300))); } catch { /* private window */ } });
    a.append(b);
  }
  return a;
}
export function smallCard(n, districts, { src, calls = true, link, h = 'h3' } = {}) {
  const a = make('article', `nt-ad nt-k-${n.kind}`), title = make(h, 'nt-name', link ? undefined : n.title), box = make('div', 'nt-text');
  if (link) { const l = make('a', '', n.title); l.href = `/classifieds/?n=${n.id}`; title.append(l); }
  box.append(make('p', 'nt-tag', KINDS[n.kind].name), title);
  if (n.price) box.append(make('p', 'nt-price', n.price));
  if (n.firm) box.append(make('p', 'nt-firm', n.firm));
  box.append(make('p', 'nt-at', [n.place, n.district === 'abroad' ? 'വിദേശം' : districts[n.district]].filter(Boolean).join(', ')));
  if (n.words) box.append(make('p', 'nt-words', n.words));
  if (n.licence) box.append(make('p', 'nt-lic', `eMigrate നമ്പർ: ${n.licence}`));
  if (src || n.w) a.append(photo(n, src));
  a.append(box);
  if (calls && n.phone) {
    const p = make('p', 'nt-calls'), call = make('a', 'nt-call', 'വിളിക്കാം'), wa = make('a', '', 'WhatsApp'), to = phoneLink(n.phone);
    call.href = `tel:${to}`; wa.href = `https://wa.me/${to.slice(1)}?text=${encodeURIComponent(`സൗത്ത് എക്സ്പ്രസ്സിൽ കണ്ടു: ${n.title}`)}`; wa.rel = 'noopener nofollow'; wa.target = '_blank'; p.append(call, wa); a.append(p);
  }
  return a;
}
