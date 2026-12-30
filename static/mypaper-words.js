// The wording of the fun front page. Readers choose from these; only names are typed.
import { wholeLetters } from './letters.js';
import { VULGAR } from './rude.js';

export const FUN = 'വിനോദ പേജ്: ഇത് വാർത്തയല്ല';
export const OCCASIONS = {
  birthday: {
    name: 'പിറന്നാൾ', unit: 'വയസ്സ്', count: 'എത്ര വയസ്സ്? (വേണമെങ്കിൽ)', max: 120,
    heads: [
      ['ഇന്ന് പിറന്നാൾ!', 'കേക്കും മെഴുകുതിരിയും റെഡി; ഇനി ഊതുകയേ വേണ്ടൂ'],
      ['നാടാകെ പിറന്നാൾ ആഘോഷം!', 'ഇന്ന് ചിരിക്ക് അവധിയില്ലെന്ന് കൂട്ടുകാർ'],
      ['പിറന്നാൾ ആശംസകൾ!', 'ചിരിയും മധുരവും നിറഞ്ഞ ഒരു വർഷം കൂടി'],
    ],
    boxes: [
      ['കാലാവസ്ഥ', 'ഇന്ന് കേക്ക് മഴയ്ക്ക് സാധ്യത. കുട വേണ്ട, പ്ലേറ്റ് മതി.'],
      ['വിപണി', 'ചിരിക്ക് റെക്കോർഡ് വില. സ്വർണം രണ്ടാം സ്ഥാനത്ത്.'],
      ['അറിയിപ്പ്', 'ആദ്യത്തെ കഷണം കേക്ക് ആർക്കെന്ന തർക്കം തുടരുന്നു.'],
    ],
  },
  wedding: {
    name: 'വിവാഹം', couple: true,
    heads: [
      ['ഇനി യാത്ര ഒരുമിച്ച്!', 'ആശംസകളുമായി നാടും വീടും കൂട്ടുകാരും'],
      ['വിവാഹ മംഗളാശംസകൾ!', 'സദ്യയും പാട്ടും ചിരിയുമായി ഒരു സുന്ദര ദിനം'],
      ['ഹൃദയങ്ങൾ തമ്മിൽ കരാറായി!', 'കരാറിന് കാലാവധിയില്ല; പുതുക്കേണ്ട ആവശ്യവുമില്ല'],
    ],
    boxes: [
      ['കാലാവസ്ഥ', 'ദിവസം മുഴുവൻ പൂമഴ. സന്തോഷം ഉയർന്ന നിലയിൽ.'],
      ['വിപണി', 'സ്നേഹത്തിന് വില കുതിച്ചു. സ്വർണത്തിന് അസൂയ.'],
      ['അറിയിപ്പ്', 'പായസം രണ്ടാമതും ചോദിക്കാം. മടിക്കേണ്ട.'],
    ],
  },
  anniversary: {
    name: 'വിവാഹ വാർഷികം', couple: true, unit: 'വർഷം', count: 'എത്ര വർഷമായി? (വേണമെങ്കിൽ)', max: 80,
    heads: [
      ['വിവാഹ വാർഷികാശംസകൾ!', 'അന്നത്തെ ചിരി ഇന്നും അതേപടി'],
      ['സ്നേഹം സൂപ്പർ ഹിറ്റ്!', 'നിറഞ്ഞ സദസ്സിൽ പ്രദർശനം തുടരുന്നു'],
      ['ഒരുമിച്ചുള്ള യാത്ര തുടരുന്നു!', 'അടുത്ത സ്റ്റോപ്പ്: ഇനിയും ഒരുപാട് സന്തോഷം'],
    ],
    boxes: [
      ['കാലാവസ്ഥ', 'ചെറിയ പിണക്കത്തിന് സാധ്യത. വൈകുന്നേരത്തോടെ തെളിയും.'],
      ['വിപണി', 'പഴകുംതോറും വിലയേറുന്നു: സ്നേഹത്തിന്.'],
      ['അറിയിപ്പ്', 'ഇന്ന് അടുക്കളയ്ക്ക് അവധി. അത്താഴം പുറത്ത്.'],
    ],
  },
};
export const GULF = ['അബുദാബി', 'ദുബായ്', 'ഷാർജ', 'ദോഹ', 'മസ്കത്ത്', 'മനാമ', 'റിയാദ്', 'ജിദ്ദ', 'കുവൈത്ത് സിറ്റി'];

// Whole words only: Dickson, Nazia and Kunnath are ordinary names.
const RUDE = new Set(VULGAR.filter((w) => /^[a-z]/.test(w))), RUDE_ML = VULGAR.filter((w) => !/^[a-z]/.test(w));
export const ERRORS = {
  empty: 'പേര് എഴുതൂ.',
  letters: 'മലയാളം അല്ലെങ്കിൽ ഇംഗ്ലീഷ് അക്ഷരങ്ങൾ മാത്രം; അക്കങ്ങൾ പറ്റില്ല.',
  long: 'പേര് അൽപ്പം ചുരുക്കൂ.',
  rude: 'ഈ പേര് പറ്റില്ല. മറ്റൊന്ന് എഴുതൂ.',
};
// A name is letters, dots, hyphens and spaces: no numbers, links or sentences.
export function nameOf(raw) {
  const name = wholeLetters(String(raw ?? '').normalize('NFC')).replace(/\s+/g, ' ').trim();
  if (!name) return { error: 'empty' };
  if (!/^[A-Za-z\u0d00-\u0d65\u0d7a-\u0d7f\u200c\u200d .'’-]+$/.test(name) || !/[A-Za-z\u0d05-\u0d39\u0d7a-\u0d7f]/.test(name)) return { error: 'letters' };
  if ([...name.replace(/[\p{M}\u200c\u200d]/gu, '')].length > 24 || name.length > 60 || name.split(' ').length > 4) return { error: 'long' };
  const words = name.toLowerCase().replace(/['’\u200c\u200d]/g, '').split(/[ .-]+/);
  if (words.some((w) => RUDE.has(w) || RUDE_ML.some((r) => w.startsWith(r)))) return { error: 'rude' };
  return { name };
}
// A whole number within the occasion's range, or null.
export const countOf = (raw, max) => { const n = Number(raw); return raw !== '' && Number.isInteger(n) && n >= 1 && n <= max ? n : null; };
