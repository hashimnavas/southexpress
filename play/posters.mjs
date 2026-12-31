// The seven main banners, which the editor puts up on /sell/. The tables and the answers are in play/server.mjs, the drawing in scripts/lib/banners.mjs.
// ("posters", because ad blockers hide addresses with "ads" or "banner" in them.)
import { wholeLetters } from '../static/letters.js';
import { linkOf } from './bookings.mjs';
import { addDays } from './day.mjs';
import { cleanJpeg } from './snaps.mjs';

// w and h: the size of the picture we ask for. It is shown smaller and sharp, and never cut or stretched.
// tall: a place that takes any shape, portrait posters too; the picture is as wide or as high as fits in TALL, with no white added.
export const BANNERS = {
  top: { ml: 'ടോപ്പ് ബാനർ', en: 'Top Banner', w: 1200, h: 240, where: 'ഒന്നാം പേജിൽ ലോഗോയ്ക്കു താഴെ, എല്ലാ വാർത്താ പേജുകളിലും ഏറ്റവും മുകളിൽ' },
  front: { ml: 'ഒന്നാം പേജ് ബാനർ', en: 'Front Page Banner', w: 1200, h: 400, where: 'ഒന്നാം പേജിൽ പ്രധാന വാർത്തകൾക്കു തൊട്ടുതാഴെ' },
  story: { ml: 'വാർത്താ ബാനർ', en: 'Story Banner', w: 1200, h: 1000, tall: true, where: 'ഓരോ വാർത്തയും വായിച്ചു തീരുന്നിടത്ത്, വലുതായി' },
  side: { ml: 'സൈഡ് ബാനർ', en: 'Side Banner', w: 1200, h: 1000, tall: true, where: 'കമ്പ്യൂട്ടറിൽ വാർത്തയുടെ വലതുവശത്ത് മുകളിൽ; ഫോണിൽ വാർത്തയ്ക്കു താഴെ, മറ്റു വാർത്തകൾക്കിടയിൽ' },
  below: { ml: 'താഴത്തെ ബാനർ', en: 'Below Story Banner', w: 1200, h: 300, where: 'വാർത്തയ്ക്കു താഴെ, പങ്കിടാനുള്ള ബട്ടണുകൾക്കു ശേഷം' },
  small: { ml: 'ചെറിയ ബാനർ', en: 'Small Banner', w: 1200, h: 400, where: 'വാർത്താ പേജിൽ “കൂടുതൽ വായിക്കാം” പട്ടികയ്ക്കു താഴെ' },
  foot: { ml: 'ഫൂട്ടർ ബാനർ', en: 'Footer Banner', w: 1200, h: 200, where: 'ഒന്നാം പേജിന്റെയും എല്ലാ വാർത്താ പേജുകളുടെയും ഏറ്റവും താഴെ' },
};
export const TALL = { w: 1200, h: 1800, least: 600 };
export const KEEP_ENDED = 60; // days that an ended ad can still be put up again
const AHEAD = 730; // how many days ahead an ad may end
const real = (d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && addDays(d, 0) === d;

// `old` is the ad being changed: it keeps its place, and its picture when no new one comes.
export function checkPoster(b, today, old = null) {
  const spot = old ? old.spot : b.spot;
  if (typeof spot !== 'string' || !Object.hasOwn(BANNERS, spot)) return { error: 'spot' };
  const name = typeof b.name === 'string' ? wholeLetters(b.name.normalize('NFC')).replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim() : '';
  if (name.length < 2 || name.length > 60) return { error: 'name' };
  const url = linkOf(b.url);
  if (!url) return { error: 'url' };
  // A running ad keeps the day it began on.
  if (!real(b.from) || (b.from < today && b.from !== old?.from)) return { error: 'from' };
  if (!real(b.to) || b.to < b.from || b.to < today || b.to > addDays(today, AHEAD)) return { error: 'to' };
  let photo = null;
  if (b.photo !== undefined || !old) {
    photo = cleanJpeg(b.photo, 100);
    const { w, h, tall } = BANNERS[spot];
    if (!photo || (tall ? photo.w < TALL.least || photo.w > TALL.w || photo.h > TALL.h : photo.w !== w || photo.h !== h)) return { error: 'photo' };
  }
  return { spot, name, url, from: b.from, to: b.to, photo: photo?.data };
}
// Changes when another ad begins, ends or is changed, so that the site knows when to update.
export const stampOf = (list) => list.map((a) => `${a.id}:${a.v}`).sort().join(' ');
