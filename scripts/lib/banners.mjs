// The seven main banners of the tariff at /rates/. content/banners.json says which ad is where; the pictures are in static/posters.
// ("posters", because ad blockers hide addresses with "ads" or "banner" in them.)
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { esc, safeUrl } from './text.mjs';

// w and h: the size of the picture we ask for. It is shown smaller and sharp, and never cut or stretched.
export const BANNERS = {
  top: { ml: 'ടോപ്പ് ബാനർ', en: 'Top Banner', w: 1200, h: 240, where: 'ഒന്നാം പേജിൽ ലോഗോയ്ക്കു താഴെ, എല്ലാ വാർത്താ പേജുകളിലും ഏറ്റവും മുകളിൽ' },
  front: { ml: 'ഒന്നാം പേജ് ബാനർ', en: 'Front Page Banner', w: 1200, h: 400, where: 'ഒന്നാം പേജിൽ പ്രധാന വാർത്തകൾക്കു തൊട്ടുതാഴെ' },
  story: { ml: 'വാർത്താ ബാനർ', en: 'Story Banner', w: 1200, h: 1000, where: 'ഓരോ വാർത്തയും വായിച്ചു തീരുന്നിടത്ത്, വലുതായി' },
  side: { ml: 'സൈഡ് ബാനർ', en: 'Side Banner', w: 1200, h: 1000, where: 'കമ്പ്യൂട്ടറിൽ വാർത്തയുടെ വലതുവശത്ത് മുകളിൽ; ഫോണിൽ വാർത്തയ്ക്കു താഴെ, മറ്റു വാർത്തകൾക്കിടയിൽ' },
  below: { ml: 'താഴത്തെ ബാനർ', en: 'Below Story Banner', w: 1200, h: 300, where: 'വാർത്തയ്ക്കു താഴെ, പങ്കിടാനുള്ള ബട്ടണുകൾക്കു ശേഷം' },
  small: { ml: 'ചെറിയ ബാനർ', en: 'Small Banner', w: 1200, h: 400, where: 'വാർത്താ പേജിൽ “കൂടുതൽ വായിക്കാം” പട്ടികയ്ക്കു താഴെ' },
  foot: { ml: 'ഫൂട്ടർ ബാനർ', en: 'Footer Banner', w: 1200, h: 200, where: 'ഒന്നാം പേജിന്റെയും എല്ലാ വാർത്താ പേജുകളുടെയും ഏറ്റവും താഴെ' },
};
const DAY = /^\d{4}-\d\d-\d\d$/;

// The banners whose time it is today. A place holds one ad, or a list of ads with different days. A faulty one is left out and named in the log; it never stops the news.
export function bannersOn(file, today, folder, warn = console.warn) {
  const out = {};
  for (const id of Object.keys(BANNERS)) for (const b of [file?.[id]].flat()) {
    if (!b || out[id]) continue;
    const wrong = typeof b.name !== 'string' || !b.name.trim() ? 'name' : !/^[\w-]+\.(webp|jpe?g|png)$/.test(b.image) || !existsSync(join(folder, b.image)) ? 'image' : !safeUrl(b.url) ? 'url' : !DAY.test(b.from) || !DAY.test(b.to) || b.from > b.to ? 'from and to' : '';
    if (wrong) { warn(`banners.json: "${id}" is left out, check ${wrong}`); continue; }
    if (b.from <= today && today <= b.to) out[id] = { name: b.name.trim(), image: b.image, url: safeUrl(b.url) };
  }
  return out;
}
export const banner = (on, id) => { const b = on[id], { w, h } = BANNERS[id]; return b ? `<p class="poster p-${id}"><small>പരസ്യം</small><a href="${esc(b.url)}" rel="sponsored noopener" target="_blank"><img src="/posters/${esc(b.image)}" alt="${esc(b.name)}" width="${w}" height="${h}"${id === 'top' ? '' : ' loading="lazy"'} decoding="async"></a></p>` : ''; };
