// Sponsor spots (content/sponsors.json) and the "Advertise with us" page. Every sponsor is labelled പരസ്യം.
import { BANNERS } from './banners.mjs';
import { qrSvg } from './qr.mjs';
import { esc, safeUrl } from './text.mjs';
export const SPOTS = ['tea', 'cricket', 'gold', 'auto', 'radio', 'table'];
// The family notices and classifieds open once a payment number and all their prices are set.
export const noticesOn = (c) => /^\d{10}$/.test(c.adsPay || '') && ['birthday', 'wedding', 'obituary', 'memory', 'small'].every((k) => Number.isInteger(c.noticePrices?.[k]) && c.noticePrices[k] > 0);
const DAY = /^\d{4}-\d\d-\d\d$/;

// The sponsors whose time it is today: from sponsors.json, else from the bookings (content/booked.json). A faulty entry is left out and named in the log; it never stops the news.
export function sponsorsOn(file, today, warn = console.warn, booked = []) {
  const out = {};
  for (const id of SPOTS) for (const s of [file?.[id], ...booked.filter((b) => b?.spot === id)]) {
    if (!s || out[id]) continue;
    const name = typeof s.name === 'string' ? s.name.trim() : '';
    if (!name || name.length > 24 || !safeUrl(s.url) || !DAY.test(s.from) || !DAY.test(s.to) || s.from > s.to) { warn(`sponsors.json: "${id}" needs name (up to 24 letters), url, from and to`); continue; }
    if (s.from <= today && today <= s.to) out[id] = { name, url: safeUrl(s.url) };
  }
  return out;
}
const link = (s, cls, inner) => `<a class="${cls}" href="${esc(s.url)}" rel="sponsored noopener" target="_blank">${inner}</a>`;
// The card beside the tea. static/paper.js also prints its name on the glass.
export const teaAd = (s) => (s ? link(s, 'tag', `<small>പരസ്യം</small><b>${esc(s.name)}</b>`) : '');
// The name cut into the table; static/paper.js cuts it and lays this link over it. While the place is free, the table says that you can advertise here.
export const tableAd = (s) => (s ? `<a class="carved" href="${esc(s.url)}" rel="sponsored noopener" target="_blank" aria-label="പരസ്യം: ${esc(s.name)}" data-name="${esc(s.name)}" data-shop hidden></a>` : '<a class="carved" href="/advertise/" aria-label="ഇവിടെ പരസ്യം നൽകാം" data-name="ഇവിടെ പരസ്യം നൽകാം" hidden></a>');
// A line in the gold box, under the cricket and auto games or in the radio's panel: the sponsor, or an invitation while the place is free.
export const lineAd = (s) => (s ? `<p class="ad">${link(s, '', `<small>പരസ്യം</small><b>${esc(s.name)}</b>`)}</p>` : '<p class="ad free"><a href="/advertise/">ഇവിടെ നിങ്ങളുടെ സ്ഥാപനത്തിന്റെ പേര് വരാം</a></p>');

const priced = (c) => /^\d{10}$/.test(c.adsPay || '') && SPOTS.every((id) => Number.isInteger(c.adPrices?.[id]) && c.adPrices[id] > 0);
const NAMES = { tea: 'ചായഗ്ലാസ്', cricket: 'ക്രിക്കറ്റ് ബൗണ്ടറി', gold: 'സ്വർണവില', auto: 'ഓട്ടോയുടെ പിന്നിൽ', radio: 'റേഡിയോ', table: 'മേശയിൽ കൊത്തിയ പേര്' };
const WHERE = { tea: 'ഒന്നാം പേജ് തുറക്കുമ്പോൾ ആദ്യം കാണുന്ന ഗ്ലാസിലും അടുത്തുള്ള കാർഡിലും.', cricket: 'കളിയിലെ ബൗണ്ടറി ബോർഡുകളിലും കളിക്കു താഴെയും.', gold: 'ഒന്നാം പേജിലെ സ്വർണം, വെള്ളി വിലയ്ക്കൊപ്പം.', auto: 'ഓട്ടോ ഓട്ടം കളിയിൽ ഓട്ടോയുടെ പിന്നിലും കളിക്കു താഴെയും.', radio: 'ഒന്നാം പേജിലെ റേഡിയോയിൽ ബ്രാൻഡ് പോലെ കൊത്തിയ പേര്. വാർത്തയ്ക്കു മുമ്പ് പേര് പറയും.', table: 'ഒന്നാം പേജ് തുറക്കുമ്പോൾ മേശപ്പുറത്ത് വലുതായി കൊത്തിയ അക്ഷരത്തിൽ.' };
const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;
// One QR code for each sum that can come up; static/book.js shows the right one.
export const codes = (c, sums = SPOTS.flatMap((id) => [1, 2, 4].map((w) => c.adPrices[id] * w)), note = 'Ad') => (/^[\w.-]+@[a-z]+$/i.test(c.adsUpi || '') ? `<div class="scan">${[...new Set(sums)].map((n) => `<figure data-code="${n}" hidden>${qrSvg(`upi://pay?pa=${c.adsUpi}&pn=South%20Express%20News&am=${n}.00&cu=INR&tn=${note}`)}<figcaption>സ്കാൻ ചെയ്താൽ ${rupees(n)} തനിയെ വരും</figcaption></figure>`).join('')}</div><p class="or">അല്ലെങ്കിൽ ഈ നമ്പറിലേക്ക് അയക്കാം. UPI ID: <b>${esc(c.adsUpi)}</b></p>` : '');
// How to pay, and the place for the payment number. Also used by the family notices and classifieds (notices.mjs).
export const payBox = (c, qrs) => `<div class="pay"><p>Google Pay, PhonePe, അല്ലെങ്കിൽ മറ്റേതെങ്കിലും UPI ആപ്പിൽ ${c.adsUpi ? 'പണം അയക്കുക:' : 'ഈ നമ്പറിലേക്ക് പണം അയക്കുക:'}</p>${qrs}<p class="sum"><b data-sum></b><span>${c.adsPay.slice(0, 5)} ${c.adsPay.slice(5)}</span><button type="button" class="copy" data-copy="${c.adsPay}">നമ്പർ പകർത്താം</button></p>
<label>UPI പേയ്മെന്റ് നമ്പർ (UTR)<small>പണമയച്ച ശേഷം ആപ്പിൽ കാണുന്ന 12 അക്കം. Google Pay-യിൽ “UPI transaction ID”</small><input name="utr" inputmode="numeric" maxlength="16" autocomplete="off" required></label></div>`;
// The booking form. It appears once adsPay and all adPrices are set in config.json.
const bookForm = (c, number) => `<section class="book" aria-labelledby="bk" data-prices="${esc(JSON.stringify(c.adPrices))}" data-whatsapp="${number}"><h2 id="bk">പരസ്യം ബുക്ക് ചെയ്യാം</h2><form hidden>
<fieldset><legend>സ്ഥലം</legend>${SPOTS.map((id, i) => `<label class="opt"><input type="radio" name="spot" value="${id}"${i ? '' : ' checked'}><span>${NAMES[id]}<b>${rupees(c.adPrices[id])} <small>/ ആഴ്ച</small></b></span></label>`).join('')}</fieldset>
<fieldset><legend>എത്ര നാൾ</legend>${[1, 2, 4].map((w, i) => `<label class="opt"><input type="radio" name="weeks" value="${w}"${i ? '' : ' checked'}><span>${w} ആഴ്ച</span></label>`).join('')}</fieldset>
<label>തുടങ്ങുന്ന ദിവസം<input type="date" name="from" required></label><p class="when" role="status"></p>
<label>സ്ഥാപനത്തിന്റെ പേര്<input name="name" maxlength="24" autocomplete="organization" required></label>
<label>വെബ്സൈറ്റ്, Instagram ലിങ്ക് അല്ലെങ്കിൽ WhatsApp നമ്പർ<small>പരസ്യത്തിൽ അമർത്തുമ്പോൾ തുറക്കുന്നത്</small><input name="url" maxlength="300" autocomplete="off" required></label>
<label>നിങ്ങളുടെ ഫോൺ നമ്പർ<small>ഞങ്ങൾക്കു വിളിക്കാൻ മാത്രം; പ്രസിദ്ധീകരിക്കില്ല</small><input name="phone" type="tel" maxlength="20" autocomplete="tel" required></label>
${payBox(c, codes(c))}
<p class="note">പണം കിട്ടിയെന്ന് ഉറപ്പാക്കി, പരസ്യം ചട്ടപ്രകാരമാണെന്ന് നോക്കിയ ശേഷമേ പ്രസിദ്ധീകരിക്കൂ. സ്വീകരിക്കാനായില്ലെങ്കിൽ പണം തിരികെ നൽകും.</p>
<p class="say" role="alert"></p><button class="go">ബുക്ക് ചെയ്യാം</button></form><noscript><p>ബുക്ക് ചെയ്യാൻ JavaScript വേണം. താഴെയുള്ള WhatsApp-ലും ചോദിക്കാം.</p></noscript></section>`;

// The banner places, for /rates/ (with rates) and /advertise/ (without: Hashim keeps the main rates off public pages).
const head = (ml, en, cls = '') => `<th scope="col"${cls && ` class="${cls}"`}>${ml} <span lang="en">${en}</span></th>`;
const sizeOf = (b) => `${b.w} x ${b.h} px${b.tall ? '<br>1200 x 1700 px' : ''}`;
const bannerTable = (last, price) => `<table class="main"><thead><tr>${head('പരസ്യ സ്ഥാനം', 'Position')}${head('കാണുന്ന സ്ഥലം', 'Where It Shows', 'wide')}${head('വലിപ്പം', 'Size', 'wide')}${head(...last)}</tr></thead><tbody>${Object.entries(BANNERS).map(([id, b], i) => `<tr><th scope="row">${i + 1}. ${b.ml} <span lang="en">${b.en}</span><span class="narrow">${b.where}</span><span class="narrow">${sizeOf(b)}</span></th><td class="wide">${b.where}</td><td class="wide px">${sizeOf(b)}</td><td>${price(id)}</td></tr>`).join('')}</tbody></table>`;
const MAPS = `<div class="maps"><figure><img src="/tariff/front.webp" alt="ഒന്നാം പേജിൽ 1, 2, 7 ബാനറുകൾ" width="800" height="1500" loading="lazy" decoding="async"><figcaption><b>ഒന്നാം പേജ്</b>1, 2, 7</figcaption></figure><figure><img src="/tariff/story.webp" alt="വാർത്താ പേജിൽ 1, 3, 4, 5, 6, 7 ബാനറുകൾ" width="800" height="1500" loading="lazy" decoding="async"><figcaption><b>വാർത്താ പേജ്</b>1, 3, 4, 5, 6, 7</figcaption></figure></div><p class="sample">നമ്പറിട്ട പെട്ടികൾ മാതൃക മാത്രം.</p>`;
const bannerPlaces = (number) => {
  const ask = number ? `<a href="https://wa.me/${number}?text=${encodeURIComponent('സൗത്ത് എക്സ്പ്രസ്സിലെ ബാനർ പരസ്യങ്ങളുടെ നിരക്ക് അറിയണം.')}" rel="noopener">അന്വേഷിക്കുക</a>` : 'അന്വേഷിക്കുക';
  return `<section class="tariff" aria-labelledby="bn"><h2 id="bn">ബാനർ പരസ്യങ്ങൾ</h2><p>കൂടുതൽ വലിയ പരസ്യങ്ങൾക്ക് മാസക്കണക്കിൽ ഏഴ് സ്ഥലങ്ങൾ. നിരക്ക് അറിയാൻ ഞങ്ങളെ ബന്ധപ്പെടുക.</p>${bannerTable(['നിരക്ക്', 'Enquiry for rates'], () => ask)}${MAPS}</section>
`;
};

export function adsPage(c) {
  const number = String(c.adsWhatsapp || '').replace(/\D/g, ''), hello = encodeURIComponent('സൗത്ത് എക്സ്പ്രസ്സിൽ പരസ്യം നൽകാൻ താൽപര്യമുണ്ട്.');
  const shot = (id, w, h, name, text) => `<figure class="shot-${id}"><div><img src="/ads/${id}.webp" alt="" width="${w}" height="${h}" decoding="async">${id === 'tea' ? '<canvas class="cup" width="1440" height="1080" aria-hidden="true"></canvas>' : ''}${['auto', 'radio', 'table'].includes(id) ? `<canvas class="cup cut-${id}" width="1440" height="1080" aria-hidden="true"></canvas>` : `<span class="on-${id}"><small>പരസ്യം</small><b data-name></b></span>`}</div><figcaption><b>${name}</b>${text}</figcaption></figure>`;
  return `<article class="adpage"><h1 class="ptitle">പരസ്യങ്ങൾ നൽകാൻ</h1><p class="lead-in">വായനക്കാർ കാണുകയും കേൾക്കുകയും ചെയ്യുന്ന ആറിടത്ത് നിങ്ങളുടെ സ്ഥാപനത്തിന്റെ പേര്. ഓരോ സ്ഥലത്തും ഒരു സമയം ഒരു പരസ്യം മാത്രം.</p>
<form class="try" hidden><label for="shop">സ്ഥാപനത്തിന്റെ പേര് എഴുതി നോക്കൂ</label><input id="shop" maxlength="24" autocomplete="off" placeholder="നിങ്ങളുടെ കട"><small>മാതൃക മാത്രം. എഴുതുന്നത് എവിടേക്കും അയക്കില്ല.</small></form>
<div class="shots">${SPOTS.map((id) => shot(id, 720, 540, NAMES[id], WHERE[id])).join('')}</div>
${priced(c) ? bookForm(c, number) : ''}${bannerPlaces(number)}${noticesOn(c) ? '<section aria-labelledby="nt"><h2 id="nt">കുടുംബ അറിയിപ്പും ചെറുപരസ്യവും</h2><p class="reach-us"><a class="go" href="/family/">ജന്മദിനം, വിവാഹം, ചരമം, ഓർമ്മദിനം</a><a class="go" href="/classifieds/">വാടക, ജോലി, സ്ഥലം, വാഹനം</a></p></section>' : ''}<section aria-labelledby="ac"><h2 id="ac">ബന്ധപ്പെടാൻ</h2><p class="reach-us">${number ? `<a class="go" href="https://wa.me/${number}?text=${hello}" rel="noopener">WhatsApp-ൽ ചോദിക്കാം</a>` : ''}<a class="${number ? 'mail' : 'go'}" href="mailto:${c.email}?subject=${encodeURIComponent('പരസ്യം')}">ഇമെയിൽ: ${c.email}</a></p><p>സ്ഥാപനത്തിന്റെ പേര്, ഇഷ്ടമുള്ള സ്ഥലം, എത്ര നാളത്തേക്ക് എന്നിവ എഴുതുക.${priced(c) ? '' : ' നിരക്ക് മറുപടിയിൽ അറിയിക്കാം.'}</p></section>
<section aria-labelledby="ar"><h2 id="ar">ഞങ്ങളുടെ ചട്ടം</h2><ul><li>എല്ലാ പരസ്യത്തിലും “പരസ്യം” എന്ന് എഴുതിയിരിക്കും.</li><li>പരസ്യം നൽകുന്നവർക്ക് വാർത്തകളിൽ സ്വാധീനമില്ല.</li><li>ചൂതാട്ടം, മദ്യം, പുകയില, വ്യാജ ചികിത്സ എന്നിവയുടെ പരസ്യം സ്വീകരിക്കില്ല.</li><li>പരസ്യങ്ങൾ വായനക്കാരെ പിന്തുടരില്ല.</li></ul></section></article>`;
}

// The tariff at /rates/, a short link to send to advertisers: first the main banners by the month, then the six small places by the week. It prints on three A4 sheets.
// The main rates are private: they come from the repository secret AD_TARIFF, never from a file here. The contact person is "adsEditor" in config.json; the small rates are adPrices, so they always agree with the booking form.
const ENGLISH = { tea: 'Tea Glass', cricket: 'Cricket Boundary', gold: 'Gold Price Box', auto: 'Back of the Auto', radio: 'Radio News', table: 'Engraved on the Table' };
// scripts/ratespdf.mjs prints the page and puts the button here. Without a PDF there is no button.
const PDF_SPOT = '<!--pdf-->';
export const RATES_PDF = '/rates/South-Express-Ad-Rates.pdf';
export const withPdf = (html) => html.replace(PDF_SPOT, `<a href="${RATES_PDF}" download>PDF ഡൗൺലോഡ് ചെയ്യാം</a>`);
// AD_TARIFF is seven whole numbers with commas between them, in the order of BANNERS.
export function readTariff(text) {
  const n = String(text || '').split(',').map((x) => Number(x.trim())), ids = Object.keys(BANNERS);
  return n.length === ids.length && n.every((x) => Number.isInteger(x) && x > 0) ? Object.fromEntries(ids.map((id, i) => [id, n[i]])) : null;
}
const tariffed = (c) => priced(c) && Object.keys(BANNERS).every((id) => Number.isInteger(c.tariff?.[id]) && c.tariff[id] > 0);
export const ratesText = (c) => `ബാനർ പരസ്യങ്ങൾ മാസം ${rupees(Math.min(...Object.keys(BANNERS).map((id) => c.tariff[id])))} മുതൽ. ചെറിയ പരസ്യങ്ങൾ ആഴ്ചയ്ക്ക് ${rupees(Math.min(...SPOTS.map((id) => c.adPrices[id])))} മുതൽ.`;
export function ratesPage(c) {
  if (!tariffed(c)) return '';
  const number = String(c.adsWhatsapp || '').replace(/\D/g, ''), hello = encodeURIComponent('പരസ്യ നിരക്ക് കണ്ടു. സൗത്ത് എക്സ്പ്രസ്സിൽ പരസ്യം നൽകാൻ താൽപര്യമുണ്ട്.');
  const ask = number ? `<a class="go" href="https://wa.me/${number}?text=${hello}" rel="noopener">WhatsApp-ൽ ചോദിക്കാം</a>` : '';
  const e = c.adsEditor, sign = e ? `<address lang="en"><b>${esc(e.name)}</b>${esc(e.role)}<br><a href="tel:${e.phone.replace(/[^+\d]/g, '')}">${esc(e.phone)}</a><br>${e.address.map(esc).join('<br>')}</address>` : '';
  return `<article class="tariff"><h1>പരസ്യ നിരക്കുകൾ<span lang="en">Advertisement Tariff (Digital Portal)</span></h1>
${bannerTable(['നിരക്ക് / മാസം', 'Rate / Month'], (id) => rupees(c.tariff[id]))}
<p class="terms">ഓരോ സ്ഥലത്തും ഒരു സമയം ഒരു പരസ്യം മാത്രം. പരസ്യത്തിൽ അമർത്തിയാൽ നിങ്ങളുടെ വെബ്സൈറ്റോ WhatsApp-ഓ തുറക്കും. ചിത്രം JPG അല്ലെങ്കിൽ PNG ആയി അയക്കുക. ഫോണിലും കമ്പ്യൂട്ടറിലും അതേ ചിത്രം തനിയെ പാകത്തിലാകും.</p>
<p class="act">${ask}<a href="mailto:${c.email}?subject=${encodeURIComponent('പരസ്യം')}">ഇമെയിൽ അയക്കാം</a>${PDF_SPOT}</p>
<p class="reach">${number ? `WhatsApp: +${number.slice(0, -10)} ${number.slice(-10, -5)} ${number.slice(-5)}<br>` : ''}ഇമെയിൽ: ${c.email}</p>${sign}
<p class="terms">എല്ലാ പരസ്യത്തിലും “പരസ്യം” എന്ന് എഴുതിയിരിക്കും. ചൂതാട്ടം, മദ്യം, പുകയില, വ്യാജ ചികിത്സ എന്നിവയുടെ പരസ്യം സ്വീകരിക്കില്ല.</p>
<section class="map" aria-labelledby="mp"><h2 id="mp">ബാനറുകൾ കാണുന്ന സ്ഥലങ്ങൾ<span lang="en">Where the Banners Show</span></h2>${MAPS}</section>
<section aria-labelledby="sm"><h2 id="sm">ചെറിയ പരസ്യങ്ങൾ<span lang="en">Small Ads, by the week</span></h2>
<table><thead><tr>${head('പരസ്യ സ്ഥാനം', 'Position')}${[1, 2, 4].map((w) => head(`${w} ആഴ്ച`, `${w} week${w > 1 ? 's' : ''}`)).join('')}</tr></thead><tbody>${SPOTS.map((id) => `<tr><th scope="row">${NAMES[id]} <span lang="en">${ENGLISH[id]}</span></th>${[1, 2, 4].map((w) => `<td>${rupees(c.adPrices[id] * w)}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="intro">വായനക്കാർ കാണുകയും കേൾക്കുകയും ചെയ്യുന്ന ആറിടത്ത് നിങ്ങളുടെ സ്ഥാപനത്തിന്റെ പേര് നൽകാം. പേരിൽ അമർത്തിയാൽ നിങ്ങളുടെ വെബ്സൈറ്റോ Instagram പേജോ WhatsApp-ഓ തുറക്കും. ഓരോ സ്ഥലത്തും ഒരു സമയം ഒരു പരസ്യം മാത്രം.</p>
<div class="places">${SPOTS.map((id) => `<figure><img src="/ads/${id}-sample.webp" alt="" width="720" height="540" loading="lazy" decoding="async"><figcaption><b>${NAMES[id]}</b>${WHERE[id]}</figcaption></figure>`).join('')}</div><p class="sample">ചിത്രങ്ങളിലെ പേര് മാതൃക മാത്രം.</p>
<p class="act"><a class="go" href="/advertise/">പേര് എഴുതി നോക്കാം, ബുക്ക് ചെയ്യാം</a></p><p class="reach">ബുക്കിങ്: ${c.url.replace('https://', '')}/advertise</p></section></article>`;
}
