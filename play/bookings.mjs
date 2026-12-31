// Ads that shops book on /advertise/. A shop pays to the owner's Google Pay number and types the payment number (UTR);
// nothing shows before an editor has seen the money and allows it on /approve/. The price is worked out here, never in the browser.
import { wholeLetters } from '../static/letters.js';
import { addDays } from './day.mjs';
export const SPOTS = ['tea', 'cricket', 'gold', 'auto', 'radio', 'table'], WEEKS = [1, 2, 4];
export const AHEAD = 60; // how many days ahead an ad may start
export const HOLD = 3; // days that an unchecked booking keeps its dates
const DAY = /^\d{4}-\d\d-\d\d$/;
const text = (v) => (typeof v === 'string' ? wholeLetters(v.normalize('NFC')).replace(/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim() : '');
const digits = (v) => text(v).replace(/[\s()+-]/g, '');

// A website, or a WhatsApp number (ten digits are Indian).
export function linkOf(raw) {
  const s = text(raw), n = digits(raw);
  if (/^\d{10,15}$/.test(n)) return `https://wa.me/${n.length === 10 ? `91${n}` : n}`;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password && /^[^.]+(\.[^.]+)+$/.test(u.hostname) && u.href.length <= 300 ? u.href : null;
  } catch { return null; }
}
export function checkBooking(b, prices, today) {
  const price = SPOTS.includes(b.spot) ? prices?.[b.spot] : 0;
  if (!(Number.isInteger(price) && price > 0)) return { error: 'spot' };
  if (!WEEKS.includes(b.weeks)) return { error: 'weeks' };
  const name = text(b.name), url = linkOf(b.url), phone = digits(b.phone), utr = digits(b.utr);
  if (name.length < 2 || name.length > 24) return { error: 'name' };
  if (!url) return { error: 'url' };
  if (!/^\d{8,15}$/.test(phone)) return { error: 'phone' };
  if (typeof b.from !== 'string' || !DAY.test(b.from) || Number.isNaN(Date.parse(b.from)) || addDays(b.from, 0) !== b.from || b.from <= today || b.from > addDays(today, AHEAD)) return { error: 'from' };
  if (!/^\d{12}$/.test(utr)) return { error: 'utr' };
  return { spot: b.spot, name, url, phone, utr, from: b.from, to: addDays(b.from, b.weeks * 7 - 1), amount: price * b.weeks };
}
export const overlap = (a, from, to) => a.from <= to && from <= a.to;
