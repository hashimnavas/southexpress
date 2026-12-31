// The pages for family notices (/family/) and classifieds (/classifieds/), and their place on the front page. static/notices.js fills them.
import { KINDS, WEEKS, of, priceOf } from '../../static/notice-kinds.js';
import { codes, payBox } from './ads.mjs';
import { esc } from './text.mjs';
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
const ICONS = {
  birthday: '<path d="M4 21h16v-8a2 2 0 00-2-2H6a2 2 0 00-2 2zM4 16c2.500 2 3.500-1 5.300 0s3.200 1 5.200 0 3.500 1.500 5.500 0M12 11V7M12 4.200c1 1 1 2.300 0 2.800-1-.5-1-1.800 0-2.800z"/>',
  wedding: '<circle cx="9" cy="14" r="5.500"/><circle cx="15" cy="14" r="5.500"/><path d="M7.500 5l1.500 3 1.500-3z"/>',
  obituary: '<path d="M6 21h12M8 21c0-3 1-4 4-4s4 1 4 4M12 17v-4M12 4c3 3 3.500 6 0 9-3.500-3-3-6 0-9z"/>',
  memory: '<circle cx="12" cy="9" r="2"/><path d="M12 7c-2-4 2-4 0 0M14 9c4-2 4 2 0 0M12 11c2 4-2 4 0 0M10 9c-4 2-4-2 0 0M12 13v8M12 18c2-3 4-3 5-3-.5 2-2 3-5 3z"/>',
  room: '<path d="M3 11l9-7 9 7M5 10v11h14V10M10 21v-6h4v6"/>',
  job: '<path d="M3 8h18v12H3zM9 8V5h6v3M3 13h18"/>',
  land: '<path d="M12 21s7-6.500 7-11.500a7 7 0 00-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  vehicle: '<path d="M3 16v-4l2-5h12l4 5v4zM3 12h18"/><circle cx="7.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>',
};
const icon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;
const path = { family: '/family/', small: '/classifieds/' };
const tiles = (page, prices) => `<ul class="nt-tiles">${of(page).map(([id, k]) => `<li><a href="${path[page]}?new=${id}">${icon(id)}<b>${k.name}</b><span>${rupees(priceOf(id, prices))}${page === 'small' ? ' / ആഴ്ച' : ''}</span></a></li>`).join('')}</ul>`;
const TEXT = {
  family: { title: 'കുടുംബ അറിയിപ്പുകൾ', send: 'അറിയിപ്പ് നൽകാം', lead: 'പിറന്നാൾ, വിവാഹം, ചരമം, ഓർമ്മദിനം: നാട്ടിലും ഗൾഫിലുമുള്ളവരെ അറിയിക്കാം. ഏഴു ദിവസം പത്രത്തിൽ, ഒപ്പം WhatsApp-ൽ പങ്കിടാൻ സ്വന്തം പേജും.' },
  small: { title: 'ചെറുപരസ്യങ്ങൾ', send: 'പരസ്യം നൽകാം', lead: 'വാടകവീട്, ജോലി, സ്ഥലം, വാഹനം. കാണുന്നവർക്ക് നിങ്ങളെ നേരിട്ട് വിളിക്കാം.' },
};
// Paid content always says so.
const PAID = { family: 'പണമടച്ചുള്ളത്', small: 'പരസ്യം' };
// On the front page: today's notices, or the invitation when there are none.
export const noticesBox = (c) => ['family', 'small'].map((page) => `<section class="sec nt nt-${page}" id="${page}" data-page="${page}" aria-labelledby="nt-${page}"><h2 id="nt-${page}"><span>${TEXT[page].title} <small>${PAID[page]}</small></span><a href="${path[page]}">${TEXT[page].send}</a></h2><div class="nt-show"><p class="nt-lead">${TEXT[page].lead}</p>${tiles(page, c.noticePrices)}</div></section>`).join('\n');
const RULES = {
  family: '<ul><li>പണവും വിവരവും ഉറപ്പാക്കിയ ശേഷമേ പ്രസിദ്ധീകരിക്കൂ. ചരമ അറിയിപ്പാണെങ്കിൽ ഞങ്ങൾ നിങ്ങളെ വിളിക്കും.</li><li>വീട്ടുവിലാസം, ഫോൺ നമ്പർ, കുട്ടിയുടെ സ്കൂൾ എന്നിവ എഴുതരുത്.</li><li>തെറ്റുണ്ടെങ്കിൽ അറിയിക്കുക; ഉടൻ നീക്കാം.</li></ul>',
  small: '<ul><li>പണവും പരസ്യവും പരിശോധിച്ച ശേഷമേ പ്രസിദ്ധീകരിക്കൂ.</li><li>ജോലിക്ക് അപേക്ഷകരോട് പണം വാങ്ങുന്ന പരസ്യം സ്വീകരിക്കില്ല.</li><li>കേരളത്തിലെ ജോലികൾ മാത്രം. വിദേശജോലി പരസ്യം സ്വീകരിക്കില്ല.</li><li>ഫ്ലാറ്റ്, പ്ലോട്ട് പദ്ധതികൾ ഇവിടെ സ്വീകരിക്കില്ല.</li><li>വാതുവയ്പ്, മദ്യം, പുകയില, വായ്പ, വ്യാജ ചികിത്സ എന്നിവ പാടില്ല.</li></ul>',
};
// The paper's own job poster (housePoster in config.json). Not a paid notice; it stays until the line is taken out.
const housePoster = (c, h = c.housePoster) => (h ? `<section class="nt-house" id="job" aria-labelledby="hp"><a class="nt-poster" href="/house/${h.image}-big.jpg"><img src="/house/${h.image}.jpg" srcset="/house/${h.image}.jpg 720w, /house/${h.image}-big.jpg 1440w" sizes="(max-width:700px) 92vw, 420px" width="720" height="960" alt="${esc(h.title)}. ${esc(h.words)} ${c.email}"></a><div><p class="nt-paid"><small>ജോലി · സൗത്ത് എക്സ്പ്രസ്സിൽ</small></p><h2 id="hp">${esc(h.title)}</h2><p>${esc(h.words)}</p><p class="nt-cv">CV അയയ്ക്കൂ: <b>${c.email}</b></p><p class="nt-share"><a class="nt-b" href="mailto:${c.email}?subject=${encodeURIComponent(h.subject)}">ഇമെയിൽ അയയ്ക്കാം</a><a class="nt-b" href="https://wa.me/?text=${encodeURIComponent(`${h.title}\n${c.url}/classifieds/#job`)}" target="_blank" rel="noopener">WhatsApp-ൽ പങ്കിടാം</a></p></div></section>` : '');
export function noticesPage(c, page) {
  const kinds = of(page), t = TEXT[page], number = String(c.adsWhatsapp || '').replace(/\D/g, ''), sums = kinds.flatMap(([id]) => (page === 'small' ? WEEKS : [1]).map((w) => priceOf(id, c.noticePrices) * w));
  const options = c.districts.map((d) => `<option value="${d.id}">${d.name}</option>`).join('');
  return `<div class="nt nt-page nt-${page}" data-page="${page}" data-prices="${esc(JSON.stringify(c.noticePrices))}" data-whatsapp="${number}" data-email="${c.email}" data-districts="${esc(JSON.stringify(Object.fromEntries(c.districts.map((d) => [d.id, d.name]))))}">
<div class="nt-one" hidden></div>
<header class="nt-top"><h1 class="ptitle">${t.title}</h1><p class="nt-paid"><small>${PAID[page]}</small></p><p class="nt-lead">${t.lead}</p>${tiles(page, c.noticePrices)}</header>
${page === 'small' ? housePoster(c) : ''}
${page === 'small' ? `<div class="nt-find" hidden><div class="nt-chips" role="group" aria-label="തരം"></div><label>ജില്ല<select><option value="">എല്ലാം</option>${options}</select></label></div><p class="nt-warn"><b>സൂക്ഷിക്കുക:</b> നേരിൽ കാണാതെ മുൻകൂർ പണമോ OTP-യോ നൽകരുത്. ജോലി തരാൻ പണം ചോദിക്കുന്നത് തട്ടിപ്പാണ്.</p>` : ''}
<div class="nt-show" aria-live="polite"></div>
<section class="book nt-new" id="new" aria-labelledby="nw"><h2 id="nw">${t.send}</h2><form hidden novalidate><div class="nt-in">
<fieldset class="nt-kinds"><legend>എന്ത് അറിയിപ്പ്?</legend>${kinds.map(([id, k], i) => `<label class="opt"><input type="radio" name="kind" value="${id}"${i ? '' : ' checked'}><span>${k.name}<b>${rupees(priceOf(id, c.noticePrices))}</b></span></label>`).join('')}</fieldset>
<div class="nt-fields"></div>
${page === 'small' ? `<label>ജില്ല<select name="district"><option value="">തിരഞ്ഞെടുക്കൂ</option>${options}</select></label>
<fieldset><legend>എത്ര നാൾ</legend>${WEEKS.map((w, i) => `<label class="opt"><input type="radio" name="weeks" value="${w}"${i ? '' : ' checked'}><span>${w} ആഴ്ച</span></label>`).join('')}</fieldset>` : '<label class="nt-when"><span></span><input type="date" name="from"></label>'}
<label class="nt-photo">ഫോട്ടോ<small>വേണമെങ്കിൽ മതി.</small><input type="file" name="photo" accept="image/*"></label><p class="nt-note" role="status" hidden></p><button type="button" class="copy nt-drop" hidden>ഫോട്ടോ ഒഴിവാക്കാം</button></div>
<div class="nt-view"><p>പത്രത്തിൽ ഇങ്ങനെ കാണും</p><div></div></div>
<div class="nt-pay">${page === 'family' ? '<label>നിങ്ങളുടെ പേര്<small>ഞങ്ങൾക്ക് അറിയാൻ മാത്രം; പ്രസിദ്ധീകരിക്കില്ല</small><input name="sender" maxlength="60" autocomplete="name"></label>' : ''}
<label>നിങ്ങളുടെ ഫോൺ നമ്പർ<small>${page === 'family' ? 'ഉറപ്പാക്കാൻ വിളിക്കാൻ മാത്രം; പ്രസിദ്ധീകരിക്കില്ല' : 'പരസ്യത്തിൽ കാണിക്കും. ആളുകൾ ഇതിലേക്ക് വിളിക്കും.'}</small><input name="phone" type="tel" maxlength="20" autocomplete="tel"></label>
<label class="nt-tick"><input type="checkbox" name="agreed"><span></span></label>
${payBox(c, codes(c, sums))}
<p class="nt-cash" hidden>എഡിറ്റർ: പണം നേരിട്ട് വാങ്ങിയെങ്കിൽ UTR ഒഴിച്ചിടാം.</p>
<p class="say" role="alert"></p><button class="go">അയക്കാം</button></div></form>
<div class="nt-rules">${RULES[page]}</div><noscript><p>ഇതിന് JavaScript വേണം.</p></noscript></section></div>`;
}
export const NOTICE_PAGES = Object.entries(TEXT).map(([page, t]) => ({ page, path: path[page], title: t.title, about: t.lead }));
