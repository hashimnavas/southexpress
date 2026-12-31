// Where the editor puts up the main banners. static/sell.js opens it for editors only.
import { TALL } from '../../play/posters.mjs';
import { BANNERS } from './banners.mjs';
import { esc } from './text.mjs';
const spots = Object.entries(BANNERS).map(([id, b], i) => ({ id, name: `${i + 1}. ${b.ml}`, en: b.en, w: b.w, h: b.h, ...(b.tall ? { tall: TALL } : {}), where: b.where }));
export const sellPage = () => `<h1 class="ptitle">ബാനർ പരസ്യങ്ങൾ</h1><div class="desk-w sell" data-spots="${esc(JSON.stringify(spots))}"><p class="wait">തുറക്കുന്നു…</p>
<section class="spots" hidden aria-labelledby="sp"><h2 id="sp">ഏഴ് സ്ഥലങ്ങൾ</h2><p class="done" role="status"></p><ol></ol></section>
<form hidden novalidate><h2 class="which" tabindex="-1"></h2><p class="hint"></p>
<label>പരസ്യത്തിന്റെ ചിത്രം<small class="size"></small><input name="photo" type="file" accept="image/*"></label>
<div class="shot" hidden><img alt="സൈറ്റിൽ ചിത്രം ഇങ്ങനെ കാണും"><p class="fit"></p></div>
<label>സ്ഥാപനത്തിന്റെ പേര്<input name="name" maxlength="60" autocomplete="off"></label>
<label>ലിങ്ക്<small>വെബ്സൈറ്റ്, അല്ലെങ്കിൽ WhatsApp നമ്പർ</small><input name="url" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
<div class="two"><label>തുടങ്ങുന്ന ദിവസം<input name="from" type="date"></label><label>അവസാന ദിവസം<input name="to" type="date"></label></div>
<p class="clash" role="status"></p>
<p class="hint">വാതുവയ്പ്, മദ്യം, പുകയില, വ്യാജ ചികിത്സ എന്നിവയുടെ പരസ്യം ഇടരുത്.</p>
<p class="say" role="alert"></p><p class="acts"><button class="go">പരസ്യം ഇടാം</button><button type="button" class="back">വേണ്ട</button></p></form>
<section class="mine-w old" hidden><h2>കഴിഞ്ഞ പരസ്യങ്ങൾ</h2><ol></ol></section></div>`;
