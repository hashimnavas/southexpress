// Local problems sent by readers. Nothing shows before an editor allows it on /approve/.
import { VULGAR, keyOf } from './names.mjs';
import { KINDS } from '../static/kinds.js';
const tidyText = (raw) => raw.normalize('NFC').replace(/\s+/g, ' ').trim();
const size = (s) => [...s.replace(/[\p{M}\u200c\u200d]/gu, '')].length;
const LETTERS = /^[A-Za-z0-9\u0d00-\u0d7f\u200c\u200d\u2013\u2014\u2018\u2019\u201c\u201d\u2026 .,!?'"():;/&-]+$/;
export function checkReport({ district, kind, place, text }, districts) {
  if (!districts.includes(district)) return { error: 'district' };
  if (!KINDS.some(([id]) => id === kind)) return { error: 'kind' };
  if (typeof place !== 'string' || typeof text !== 'string') return { error: 'short' };
  place = tidyText(place); text = tidyText(text);
  if (size(place) < 2) return { error: 'place' };
  if (size(text) < 10) return { error: 'short' };
  if (size(place) > 40 || size(text) > 200 || place.length > 120 || text.length > 500) return { error: 'long' };
  const both = `${place} ${text}`;
  if (!LETTERS.test(both) || !/[\u0d05-\u0d39\u0d7a-\u0d7f]/.test(text)) return { error: 'letters' };
  if (/\d[\d -]{5,}\d|www|https?|\.(com|in|net|org|me)\b/i.test(both)) return { error: 'letters' };
  const key = keyOf(both).replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  if (VULGAR.some((w) => key.includes(keyOf(w)))) return { error: 'no' };
  return { district, kind, place, text };
}
