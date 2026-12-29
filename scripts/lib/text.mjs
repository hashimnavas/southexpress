const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', bull: '•', times: '×', zwnj: '\u200c', zwj: '\u200d' };

export function decode(s = '') {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

export function paragraphs(html = '') {
  const plain = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|figure|iframe|nav|form)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote)>|<br\s*\/?>|<hr\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return decode(decode(plain)).split('\n').map((p) => p.replace(/[^\S\n]+/g, ' ').trim()).filter(Boolean);
}
export const plain = (html) => paragraphs(html).join(' ');

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function safeUrl(u) {
  try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : null; } catch { return null; }
}

export function clip(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), n * 0.6)).trim() + '…';
}

const grams = (s) => {
  const t = s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
  const set = new Set();
  for (let i = 0; i < t.length - 2; i++) set.add(t.slice(i, i + 3));
  return set;
};
export function similarity(a, b) {
  const x = grams(a), y = grams(b);
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const g of x) if (y.has(g)) both++;
  return both / (x.size + y.size - both);
}

// Every number in an AI summary must appear in the source, whatever digits the source uses.
const DIGIT_ZEROS = [0x0966, 0x0d66, 0x0660, 0x06f0];
export function numbersIn(s) {
  const latin = [...s].map((c) => {
    const p = c.codePointAt(0);
    const z = DIGIT_ZEROS.find((d) => p >= d && p <= d + 9);
    return z ? String(p - z) : c;
  }).join('');
  return (latin.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => {
    const v = n.replace(/,/g, '');
    return v.includes('.') ? v.replace(/0+$/, '').replace(/\.$/, '') : v.replace(/^0+(?=\d)/, '');
  });
}
export function unsupportedNumbers(summary, source) {
  const known = new Set(numbersIn(source));
  return [...new Set(numbersIn(summary))].filter((n) => !known.has(n));
}

// A vowel sign with no letter before it, as in "50-ാം", shows as a dotted circle on iPhones. The full vowel reads the same: "50-ആം".
const VOWELS = { '\u0d3e': 'ആ', '\u0d3f': 'ഇ', '\u0d40': 'ഈ', '\u0d41': 'ഉ', '\u0d42': 'ഊ', '\u0d43': 'ഋ', '\u0d46': 'എ', '\u0d47': 'ഏ', '\u0d48': 'ഐ', '\u0d4a': 'ഒ', '\u0d4b': 'ഓ', '\u0d4c': 'ഔ', '\u0d57': 'ഔ', '\u0d02': 'അം' };
export const wholeVowels = (s) => s.replace(/https?:\/\/[^\s"'<>]+|(?<![\u0d00-\u0d7f\u200b-\u200d])[\u0d02\u0d3e-\u0d43\u0d46-\u0d4c\u0d57]/g, (m) => VOWELS[m] || m);

// Tidies the model's Malayalam. A vowel sign typed twice is one sign.
// A consonant alone between spaces is a slip, as in "ക കാലിഫോർണിയ". Vowels stay, because "ഈ" and "ആ" are words and "എ" and "ഐ" are initials.
const LONE = /(?<=^|\s)[\u0d15-\u0d39]\s+(?=[\u0d05-\u0d39])/g;
export const tidy = (s) => wholeVowels(plain(s).replace(/([\u0d3e-\u0d4c])\1+/g, '$1').replace(LONE, ''));

// True when letters from another script are mixed in, such as Tamil inside a Malayalam word.
// No Malayalam word begins with ള or ഴ; one that does is a slip.
export const mixedScript = (s) => (/[^\P{L}\p{Script=Malayalam}\p{Script=Latin}]/u.test(s)) || /(^|[\s(‘“'"])[ളഴ]/u.test(s);
