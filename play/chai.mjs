// "Buy us a chai" (/chai/). A reader who has paid can tell us, with a name and the payment number (UTR) if they like.
// Nothing shows before an editor has seen the money and allows it on /approve/. The sum is worked out here, never in the browser.
import { CUPS, NAME } from '../static/chai-cups.js';
import { LETTERS, linkish, rude, size, tidyText } from './report.mjs';
export const KEEP_CHAI = 365; // days that a name stays
export function checkChai(b, price) {
  if (!(Number.isInteger(price) && price > 0) || !CUPS.includes(b.cups)) return { error: 'cups' };
  const name = typeof b.name === 'string' ? tidyText(b.name) : '', utr = typeof b.utr === 'string' ? b.utr.replace(/[\s-]/g, '') : '';
  if (name && size(name) < 2) return { error: 'name' };
  if (size(name) > NAME || name.length > NAME * 3) return { error: 'long' };
  if (name && (!LETTERS.test(name) || !/[A-Za-z\u0d05-\u0d39\u0d7a-\u0d7f]/.test(name) || linkish(name))) return { error: 'letters' };
  if (rude(name)) return { error: 'no' };
  if (utr && !/^\d{12}$/.test(utr)) return { error: 'utr' };
  return { cups: b.cups, name, utr, amount: price * b.cups };
}
