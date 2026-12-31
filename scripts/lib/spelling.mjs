// Names that readers know by heart. The AI sometimes gets a long or short vowel in them wrong.
// Each is written up to where its endings begin: "ശബരിമല" also mends "ശബരീമളയിൽ".
export const NAMES = ['ശബരിമല', 'തിരുവനന്തപുര', 'പത്തനംതിട്ട', 'ആലപ്പുഴ', 'എറണാകുള', 'മലപ്പുറ', 'കോഴിക്കോ', 'കാസർകോ', 'ഗുരുവായൂ', 'നെടുമ്പാശ്ശേരി', 'വിഴിഞ്ഞ', 'തിരുവിതാംകൂ', 'ദേവസ്വ', 'മുഖ്യമന്ത്രി', 'ഐക്യരാഷ്ട്ര', 'യുഎൻ', 'യുഎസ', 'ഹോർമുസ', 'യുക്രെയ', 'നെതന്യാഹു', 'ബംഗ്ലാദേശ', 'കർണാടക', 'മഹാരാഷ്ട്ര', 'ഹൈക്കോടതി'];
// Other slips and double spellings: the whole beginning of the word is changed.
const SLIPS = [['തൃശൂ', 'തൃശ്ശൂ'], ['കാശ്മീ', 'കശ്മീ'], ['കുബയ', 'ക്യൂബയ'], ['കുബൻ', 'ക്യൂബൻ'], ['ശൈഖ് ഹസീന', 'ഷെയ്ഖ് ഹസീന'], ['ട്രാവൻകൂർ ദേവസ്വ', 'തിരുവിതാംകൂർ ദേവസ്വ']];

// Letters that are mixed up count as the same: long and short vowels, ല and ള, ര and റ, ന and ണ, single and double.
const LIKE = { '\u0d40': '\u0d3f', '\u0d42': '\u0d41', '\u0d47': '\u0d46', '\u0d4b': '\u0d4a', '\u0d33': '\u0d32', '\u0d31': '\u0d30', '\u0d23': '\u0d28', '\u0d0a': '\u0d09', '\u0d0f': '\u0d0e', '\u0d4d': '', '\u200c': '', '\u200d': '' };
const bones = (s) => [...s].map((c) => LIKE[c] ?? c).join('').replace(/(.)\1+/gu, '$1');
const KEYS = NAMES.map((n) => [n, bones(n)]);

export function mendNames(text) {
  if (!text) return text;
  return SLIPS.reduce((t, [bad, good]) => t.replace(new RegExp(`(?<![\\u0d00-\\u0d7f])${bad}`, 'gu'), good), text).replace(/[\u0d00-\u0d7f\u200c\u200d]{4,}/gu, (word) => {
    const [name, key] = KEYS.find(([, k]) => bones(word).startsWith(k)) || [];
    if (!name || word.startsWith(name)) return word;
    for (let i = 3; i <= word.length; i++) if (bones(word.slice(0, i)) === key) return name + word.slice(i);
    return word;
  });
}
