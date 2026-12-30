// The editor's own stories, written on /write/. Status 0: draft, 1: published, 2: taken off the site.
import { wholeLetters } from '../static/letters.js';
const clean = (s) => (typeof s === 'string' ? wholeLetters(s).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim() : '');
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
export const MAX = { title: 140, body: 20000, by: 40, photo: 900000 };

// `photo` left out keeps the old photo, null removes it. A draft needs only a title or some text.
export function checkStory(b, sections, districts, publish) {
  const title = clean(b.title).replace(/\s+/g, ' '), body = clean(b.body).split('\n').map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  const by = clean(b.by).replace(/\s+/g, ' '), photoBy = clean(b.photoBy).replace(/\s+/g, ' ');
  if (title.length > MAX.title || (publish ? title.length < 8 : !title && !body)) return { error: 'title' };
  if (body.length > MAX.body || (publish && body.length < 80)) return { error: 'body' };
  if (by.length > MAX.by || photoBy.length > MAX.by) return { error: 'by' };
  if (!sections.includes(b.section)) return { error: 'section' };
  const district = b.section === 'districts' ? b.district : null;
  if (b.section === 'districts' && !districts.includes(district)) return { error: 'district' };
  let photo = b.photo;
  if (photo) {
    if (typeof photo.data !== 'string' || photo.data.length > MAX.photo || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo.data) || !whole(photo.w, 100, 2000) || !whole(photo.h, 100, 2000)) return { error: 'photo' };
    photo = { data: photo.data, w: photo.w, h: photo.h };
  }
  return { title, body, by, photoBy, section: b.section, district, top: b.top === true ? 1 : 0, photo };
}
