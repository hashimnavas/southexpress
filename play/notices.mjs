// Paid family notices and classifieds. The sender pays to the owner's Google Pay number and types the payment number (UTR);
// nothing shows before an editor has checked it on /approve/. The price is worked out here, never in the browser.
import { AHEAD, DAYS, KINDS, WEEKS, priceOf } from '../static/notice-kinds.js';
import { addDays } from './day.mjs';
import { rude, size, tidyText } from './report.mjs';
import { cleanJpeg } from './snaps.mjs';
export const PHOTO = 300000; // letters of base64, about 220 KB
const DAY = /^\d{4}-\d\d-\d\d$/, LETTERS = /^[A-Za-z0-9\u0d00-\u0d7f\u200c\u200d\u2013\u2014\u2018\u2019\u201c\u201d\u2026 .,!?'"():;/&₹%+*-]+$/;
const isDay = (v) => typeof v === 'string' && DAY.test(v) && !Number.isNaN(Date.parse(v)) && addDays(v, 0) === v;
const digits = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\s()+-]/g, '') : '');
// Phone numbers and links belong in their own field. Dates and "1500-2000" are fine.
export const reach = (s) => /www|https?|\.(com|in|net|org|me)\b/i.test(s) || (s.replace(/\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b/g, ' ').match(/\d[\d -]*\d/g) || []).some((m) => m.replace(/\D/g, '').length > 8);
// Which days a date may name.
const FITS = { wedding: (d, t) => d >= addDays(t, -30) && d <= addDays(t, 365), obituary: (d, t) => d <= t && d >= addDays(t, -60), memory: (d, t) => d <= t && d >= '1900-01-01' };

// `free`: an editor may send one without a payment number, for people who pay in cash.
export function checkNotice(b, prices, districts, today, free = false) {
  const k = typeof b.kind === 'string' && Object.hasOwn(KINDS, b.kind) ? KINDS[b.kind] : null, price = k ? priceOf(b.kind, prices) : 0, small = k?.page === 'small';
  if (!(Number.isInteger(price) && price > 0)) return { error: 'kind' };
  const info = {};
  for (const [id, , o] of k.fields) {
    const raw = b[id] ?? '';
    if (o.type === 'date') { if (!isDay(raw) || !FITS[b.kind](raw, today)) return { error: id }; info[id] = raw; continue; }
    if (o.type === 'number') { const n = raw === '' ? -1 : Number(raw); if (!Number.isInteger(n) || n < 0 || n > 120) return { error: id }; info[id] = n; continue; }
    if (typeof raw !== 'string') return { error: id };
    const s = tidyText(raw);
    if (!s) { if (o.need) return { error: id }; continue; }
    if (o.need && size(s) < 2) return { error: id };
    if (size(s) > o.most || s.length > o.most * 3) return { error: 'long', field: id };
    if (!LETTERS.test(s) || reach(s)) return { error: 'letters', field: id };
    if (rude(s)) return { error: 'no', field: id };
    info[id] = s;
  }
  if (small) {
    const abroad = b.kind === 'job' && b.district === 'abroad';
    if (!abroad && !districts.includes(b.district)) return { error: 'district' };
    if (abroad && size(info.licence || '') < 5) return { error: 'licence' };
    if (!abroad) delete info.licence;
    info.district = b.district;
    if (!WEEKS.includes(b.weeks)) return { error: 'weeks' };
  }
  let from = today;
  if (k.when) { if (!isDay(b.from) || b.from < today || b.from > addDays(today, AHEAD)) return { error: 'from' }; from = b.from; }
  const phone = digits(b.phone), sender = small ? '' : typeof b.sender === 'string' ? tidyText(b.sender) : '';
  if (!small && (size(sender) < 2 || sender.length > 120)) return { error: 'sender' };
  if (!/^\d{10,15}$/.test(phone)) return { error: 'phone' };
  if (b.agreed !== true) return { error: 'agree' };
  let photo = null;
  if (b.photo !== undefined && b.photo !== null) { photo = !k.nophoto && typeof b.photo === 'string' && b.photo.length <= PHOTO ? cleanJpeg(b.photo, 200) : null; if (!photo) return { error: 'photo' }; }
  const utr = digits(b.utr);
  if (!/^\d{12}$/.test(utr) && !(free && !utr)) return { error: 'utr' };
  const weeks = small ? b.weeks : 1;
  return { page: k.page, kind: b.kind, info, phone, sender, utr, weeks, amount: price * weeks, from, to: addDays(from, weeks * DAYS - 1), photo };
}
// The days it really gets when an editor allows it: never fewer than were paid for.
export function daysFor(n, today) { const from = n.start > today ? n.start : today; return { from, to: addDays(from, n.weeks * DAYS - 1) }; }
// The last day at its own address.
export const lastDay = (n) => (KINDS[n.kind].page === 'small' ? n.stop : addDays(n.start, KINDS[n.kind].keep));
// What everybody may see. The phone number of a family stays private; that of a classified is its purpose.
export const open = (n) => ({ id: n.id, kind: n.kind, from: n.start, to: n.stop, w: n.w, h: n.h, votes: n.votes, ...JSON.parse(n.info), ...(KINDS[n.kind].page === 'small' ? { phone: n.phone } : {}) });
export const NOTICE = /^[0-9a-f]{12}$/;
export const findNotice = (db, id) => (NOTICE.test(id || '') ? db.prepare('SELECT id, kind, info, phone, start, stop, status, votes, w, h FROM notices WHERE id = ?').bind(id).first() : null);
export const isOpen = (n, today) => !!n && n.status === 1 && n.start <= today && today <= lastDay(n);
