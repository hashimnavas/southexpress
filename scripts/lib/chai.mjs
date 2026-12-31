// "Buy us a chai": the page /chai/, its box on the front page and the line under a story. static/chai.js runs them.
import { CUPS, FRIEND } from '../../static/chai-cups.js';
import { codes } from './ads.mjs';
// Opens once a payment number and a price are set in config.json.
export const chaiOn = (c) => /^\d{10}$/.test(c.adsPay || '') && Number.isInteger(c.chaiPrice) && c.chaiPrice > 0;
const GLASS = '<svg class="ch-glass" viewBox="0 0 120 170" aria-hidden="true"><g class="ch-steam"><path d="M46 40c-9-10 9-16 0-28"/><path d="M62 36c-9-10 9-16 0-28"/><path d="M78 40c-9-10 9-16 0-28"/></g><path class="ch-tea" d="M28 72h64l-7 82q-1 6-7 6H42q-6 0-7-6z"/><path class="ch-foam" d="M27.500 64h65l-1 13q-8 6-16 0-8 6-16 0-8 6-16 0-8 5-15.500 0z"/><path class="ch-rim" d="M24 50h72l-9 105q-1 8-9 8H42q-8 0-9-8z"/><path class="ch-shine" d="M37 84l5 62"/></svg>';
const LEAD = 'വാർത്ത ഇഷ്ടമായോ? ഒരു ചായയുടെ പണം തന്ന് പത്രത്തെ പിന്തുണയ്ക്കാം. വായന എന്നും സൗജന്യം തന്നെ.';
export const CHAI = { path: '/chai/', title: 'ഞങ്ങൾക്കൊരു ചായ', about: LEAD };
const button = (c) => `ഒരു ചായ വാങ്ങിത്തരാം, ₹${c.chaiPrice}`;
export const chaiBox = (c) => `<section class="sec chai" id="chai" aria-labelledby="ch"><h2 id="ch">${CHAI.title}</h2><div class="ch-promo">${GLASS}<div><p>${LEAD}</p><a class="ch-go" href="/chai/">${button(c)}</a><div class="ch-names" hidden><h3>ചായ വാങ്ങിത്തന്നവർ</h3><ul></ul></div></div></div></section>`;
export const chaiLine = (c) => `<p class="ch-line"><a href="/chai/">വാർത്ത ഇഷ്ടമായോ? <b>${button(c)}</b></a></p>`;
export function chaiPage(c) {
  const number = c.adsPay;
  return `<div class="chai ch-page" data-price="${c.chaiPrice}"><header>${GLASS}<div><h1 class="ptitle">${CHAI.title}</h1><p>${LEAD}</p></div></header>
<div class="book"><form hidden novalidate>
<fieldset><legend>എത്ര ചായ?</legend>${CUPS.map((n, i) => `<label class="opt"><input type="radio" name="cups" value="${n}"${i ? '' : ' checked'}><span>${n} ചായ<b>₹${c.chaiPrice * n}</b></span></label>`).join('')}</fieldset>
<div class="pay"><p>Google Pay, PhonePe, അല്ലെങ്കിൽ മറ്റേതെങ്കിലും UPI ആപ്പിൽ പണം അയക്കുക:</p>${codes(c, CUPS.map((n) => c.chaiPrice * n), 'Chai')}<p class="sum"><b data-sum></b><span>${number.slice(0, 5)} ${number.slice(5)}</span><button type="button" class="copy" data-copy="${number}">നമ്പർ പകർത്താം</button></p><p><b>ഇത്രയും മതി. നന്ദി! താഴെയുള്ളത് നിർബന്ധമില്ല.</b></p></div>
<section class="ch-want" aria-labelledby="cw"><h2 id="cw">പണമയച്ചോ? അറിയിക്കൂ</h2><p>നന്ദിപ്പട്ടികയിൽ വരാൻ ഇതു കൂടി അയക്കൂ. പേരും ചായയുടെ എണ്ണവും എല്ലാവർക്കും കാണാം.</p>
<label>പട്ടികയിൽ വരേണ്ട പേര്<small>വേണമെങ്കിൽ മതി. ഒഴിച്ചിട്ടാൽ “${FRIEND}” എന്നു കാണിക്കും.</small><input name="name" maxlength="60" autocomplete="name"></label>
<label>UPI പേയ്മെന്റ് നമ്പർ (UTR)<small>വേണമെങ്കിൽ മതി. എഴുതിയാൽ പണം വേഗം ഒത്തുനോക്കാം. പണമയച്ച ശേഷം ആപ്പിൽ കാണുന്ന 12 അക്കം. പ്രസിദ്ധീകരിക്കില്ല.</small><input name="utr" inputmode="numeric" maxlength="16" autocomplete="off"></label>
<p class="say" role="alert"></p><button class="go">അയക്കാം</button></section></form><noscript><p>UPI നമ്പർ: ${number.slice(0, 5)} ${number.slice(5)}. അറിയിക്കാൻ JavaScript വേണം.</p></noscript></div>
<section class="ch-names" hidden><h2>ചായ വാങ്ങിത്തന്നവർ</h2><p>നന്ദി!</p><ul></ul></section>
<ul class="ch-rules"><li>ഇത് പത്രത്തിനുള്ള പിന്തുണ മാത്രമാണ്. ജീവകാരുണ്യ സംഭാവനയല്ല; നികുതിയിളവ് കിട്ടില്ല.</li><li>പണം തരുന്നവർക്ക് വാർത്തകളിൽ സ്വാധീനമില്ല.</li><li>പണം കിട്ടിയെന്ന് ഉറപ്പാക്കിയ ശേഷമേ പട്ടികയിൽ ചേർക്കൂ. പരസ്യമോ മറ്റൊരാളുടെ പേരോ ചേർക്കില്ല.</li><li>പേര് ഒരു വർഷം വരെ പട്ടികയിൽ കാണും. നേരത്തേ മാറ്റാനോ പണം തെറ്റി അയച്ചെങ്കിലോ എഴുതുക: <a href="mailto:${c.email}?subject=${encodeURIComponent('ചായ')}">${c.email}</a></li></ul></div>`;
}
