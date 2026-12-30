// Mends Malayalam letters that a phone would draw with a dotted circle. Shared by the page builder, the server and the browser.
// A vowel sign needs a letter to sit on: "50-ാം" has none, so it becomes "50-ആം", and a small number becomes a word: "ഒന്നാം".
const FULL = { '\u0d3e': 'ആ', '\u0d3f': 'ഇ', '\u0d40': 'ഈ', '\u0d41': 'ഉ', '\u0d42': 'ഊ', '\u0d43': 'ഋ', '\u0d46': 'എ', '\u0d47': 'ഏ', '\u0d48': 'ഐ', '\u0d4a': 'ഒ', '\u0d4b': 'ഓ', '\u0d4c': 'ഔ', '\u0d57': 'ഔ', '\u0d02': 'അം', '\u0d4d': '' };
// Two letters typed for one, an old keyboard habit.
const PAIR = { 'അ\u0d3e': 'ആ', 'ഇ\u0d57': 'ഈ', 'ഉ\u0d57': 'ഊ', 'എ\u0d46': 'ഐ', 'ഒ\u0d3e': 'ഓ', 'ഒ\u0d57': 'ഔ', '\u0d46\u0d3e': '\u0d4a', '\u0d47\u0d3e': '\u0d4b', '\u0d46\u0d57': '\u0d4c' };
const NTH = ['', 'ഒന്നാ', 'രണ്ടാ', 'മൂന്നാ', 'നാലാ', 'അഞ്ചാ', 'ആറാ', 'ഏഴാ', 'എട്ടാ', 'ഒമ്പതാ', 'പത്താ'];
const SIGN = '\u0d3e-\u0d43\u0d46-\u0d48\u0d4a-\u0d4c\u0d57';
const STEPS = [
  [/അ\u0d3e|[ഇഉഒ]\u0d57|എ\u0d46|ഒ\u0d3e|\u0d46[\u0d3e\u0d57]|\u0d47\u0d3e/g, (m) => PAIR[m]],
  [new RegExp(`([${SIGN}\\u0d4d\\u0d02])\\1+`, 'g'), '$1'],
  // Typed in the wrong order.
  [/\u0d4d([\u0d41\u0d42])/g, '$1\u0d4d'],
  [new RegExp(`\\u0d02([${SIGN}])`, 'g'), '$1\u0d02'],
  [new RegExp(`\\u0d4d(?=[${SIGN}])`, 'g'), ''],
  [new RegExp(`(?<=[\\u0d15-\\u0d3a])[\\u200b-\\u200d]+(?=[${SIGN}])`, 'g'), ''],
  [/(?<![\d.,:/\u0d00-\u0d7f-])(10|[1-9])-?[\u0d3eആ](?=\u0d02|മത)/g, (m, n) => NTH[n]],
  [new RegExp(`(?<![\\u0d00-\\u0d65\\u0d7a-\\u0d7f\\u200b-\\u200d])[${SIGN}\\u0d02\\u0d4d]`, 'g'), (m) => FULL[m]],
];
// Web addresses stay as they are.
export const wholeLetters = (s) => String(s).split(/(https?:\/\/[^\s"'<>]+)/).map((t, i) => (i % 2 || !/[\u0d00-\u0d7f]/.test(t) ? t : STEPS.reduce((x, [from, to]) => x.replace(from, to), t))).join('');
// 1 gives "ഒന്നാം", 11 gives "11-ആം".
export const nth = (n) => `${NTH[n] || `${n}-ആ`}ം`;
