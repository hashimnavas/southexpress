// Readers' photos for "photo of the day" (/photo/). Nothing shows before an editor allows it on /approve/.
import { LETTERS, linkish, rude, size, tidyText } from './report.mjs';
export const MOST = 600000; // letters of base64, about 450 KB
export const KEEP_PHOTOS = 60; // days

// Takes everything out of a JPEG that is not the picture itself: place, time, phone, comments. Null when it is no JPEG.
// The browser has already drawn the photo again; this is for a file that did not come from our page.
export function cleanJpeg(data, least = 300) {
  if (typeof data !== 'string' || data.length > MOST || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4) return null;
  const b = atob(data), at = (i) => b.charCodeAt(i), two = (i) => at(i) * 256 + at(i + 1);
  let i = 2, out = b.slice(0, 2), w = 0, h = 0;
  while (i + 4 <= b.length) {
    if (at(i) !== 0xff) return null;
    const mark = at(i + 1), long = two(i + 2);
    if (mark === 0xff) { i++; continue; }
    if (long < 2 || i + 2 + long > b.length) return null;
    if (mark >= 0xc0 && mark <= 0xc2) { h = two(i + 5); w = two(i + 7); }
    // From here on it is only the picture.
    if (mark === 0xda) return w >= least && h >= least && w <= 2000 && h <= 2000 ? { data: btoa(out + b.slice(i)), w, h } : null;
    if (!((mark >= 0xe1 && mark <= 0xef) || mark === 0xfe)) out += b.slice(i, i + 2 + long);
    i += 2 + long;
  }
  return null;
}
export function checkSnap(b) {
  if (b.mine !== true || b.agreed !== true) return { error: 'agree' };
  if ([b.by, b.place, b.text ?? ''].some((v) => typeof v !== 'string')) return { error: 'by' };
  const by = tidyText(b.by), place = tidyText(b.place), text = tidyText(b.text ?? '');
  if (size(by) < 2 || size(by) > 30 || by.length > 90) return { error: 'by' };
  if (size(place) < 2 || size(place) > 40 || place.length > 120) return { error: 'place' };
  if (size(text) > 120 || text.length > 300) return { error: 'long' };
  const all = [by, place, text].filter(Boolean).join(' ');
  if (!LETTERS.test(all) || linkish(all)) return { error: 'letters' };
  if (rude(all)) return { error: 'no' };
  const photo = cleanJpeg(b.photo);
  return photo ? { by, place, text, ...photo } : { error: 'photo' };
}
