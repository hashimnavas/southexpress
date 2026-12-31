// The dialect game: the words, today's three, and the points. The browser and the server use the same file.
// Each word: how it is said, its meaning, a sentence, the districts where it is mostly heard, and where we found it (FROM).
// Only words with a source. Districts are given generously, because dialects don't stop at a border.
import { LAND } from './kerala.js';
export const FROM = {
  dool: ['DoolNews: കാസർകോട് മലയാളം', 'https://www.doolnews.com/kaargod-malayalam-dictionary-to-watch-puthanpanam-270.html'],
  knr: ['കണ്ണൂർ ഭാഷ', 'http://kannurmalayalam.blogspot.com/2011/09/blog-post.html'],
  mini: ['കണ്ണൂർ ഡിക്ഷ്ണറി', 'https://minibijukumar.blogspot.com/2011/01/blog-post.html'],
  one: ['Oneindia: കണ്ണൂർ ഭാഷ', 'https://malayalam.oneindia.com/feature/column-kulukki-sarbath-kannur-dialect-spoken-in-the-north-malabar-region-163115.html'],
  jaya: ['നാടൻ വാക്കുകൾ: കാസർകോട്', 'https://jrajansblog.blogspot.com/2008/01/2.html'],
  maina: ['Truecopy Think: ഭാഷയുടെ ദേശാന്തര യാത്രകൾ', 'https://truecopythink.media/cultural-studies/maina-umaiban-writes-about-how-different-language-styles-affect-life'],
  mlp: ['മലപ്പുറം ഭാഷ', 'http://shihabkaruvarakundu.blogspot.com/2017/04/blog-post_68.html'],
  pkd: ['പാലക്കാട്: പ്രാദേശിക നിഘണ്ടു', 'http://paalakkaad.blogspot.com/2006/11/blog-post_23.html'],
  tsr: ['തൃശൂർ നിഘണ്ടു', 'http://trissur.blogspot.com/2007/07/blog-post.html'],
  tsr2: ['തൃശ്ശൂരിന്റെ വാമൊഴി', 'https://myimpressio.com/%E0%B4%A4%E0%B5%83%E0%B4%B6%E0%B5%8D%E0%B4%B6%E0%B5%82%E0%B4%B0%E0%B4%BF%E0%B4%A8%E0%B5%8D%E0%B4%B1%E0%B5%86-%E0%B4%AD%E0%B4%BE%E0%B4%B7%E0%B4%BE%E0%B4%B8%E0%B5%97%E0%B4%A8%E0%B5%8D%E0%B4%A6%E0%B4%B0/'],
  tvm: ['തിരോന്തരം ഡിക്ഷ്ണറി', 'http://entenattil.blogspot.com/2009/10/blog-post_22.html'],
  think: ['Truecopy Think: തിരുവനന്തപുരത്തിന്റെ ഭാഷ', 'https://truecopythink.media/cultural-studies/languages-of-thiruvananthapuram'],
  bonji: ['Tech Travel Eat: ബോഞ്ചിവെള്ളം', 'https://www.techtraveleat.com/kidilan-bonjivellam-trivandrum/'],
  appi: ['Malayalam101', 'https://www.tumblr.com/malayalam101/161394739080/the-meaning-of-%E0%B4%85%E0%B4%AA-%E0%B4%AA-appy-changes-according-to'],
  krishi: ['കൃഷി ജാഗരൺ: കപ്പയുടെ പേരുകൾ', 'https://malayalam.krishijagran.com/features/tapioca-enrooted-in-kerala-from-brazil/'],
  prd: ['സമകാലിക ജനപഥം, നവംബർ 2023', 'https://www.prd.kerala.gov.in/sites/default/files/inline-files/JANAPADHAM%20BHASHAPATHIPP%20NOVEMBER%202023.pdf'],
  ktm: ['മണിച്ചിമിഴ്: കോട്ടയം വാമൊഴി', 'https://manichimizh.blogspot.com/2010/11/blog-post_02.html'],
};
const CODE = { tvm: 'thiruvananthapuram', klm: 'kollam', pta: 'pathanamthitta', alp: 'alappuzha', ktm: 'kottayam', idk: 'idukki', ekm: 'ernakulam', tsr: 'thrissur', pkd: 'palakkad', mlp: 'malappuram', kkd: 'kozhikode', wyd: 'wayanad', knr: 'kannur', ksd: 'kasaragod' };
const NORTH = 'knr ksd';
const LIST = [
  // Kasaragod, Kannur
  ['ബേം', 'വേഗം', 'ബേം വാ, ബസ് ഇപ്പോൾ പോകും!', NORTH, 'knr'],
  ['കീയുക', 'ഇറങ്ങുക', 'അടുത്ത സ്റ്റോപ്പിൽ കീയണം.', NORTH, 'mini'],
  ['ചാടുക', 'എറിഞ്ഞുകളയുക', 'ആ പഴയ ചെരിപ്പ് എടുത്ത് ചാട്.', NORTH, 'knr', 'മറ്റിടങ്ങളിൽ ചാടുക എന്നാൽ കുതിക്കുക.'],
  ['മാച്ചി', 'ചൂൽ', 'മാച്ചി എടുത്ത് മുറ്റം അടിക്ക്.', NORTH, 'one'],
  ['ബീത്തുക', 'ഒഴിക്കുക', 'ഗ്ലാസിൽ കുറച്ചു വെള്ളം ബീത്ത്.', NORTH, 'knr'],
  ['പൊഞ്ഞാറ്', 'പ്രിയപ്പെട്ടവരെയും നാടിനെയും ഓർത്തുള്ള സങ്കടം', 'നാടുവിട്ടപ്പോൾ വല്ലാത്ത പൊഞ്ഞാറ്.', NORTH, 'one'],
  ['മംഗലം', 'കല്യാണം', 'നാളെ അയൽവീട്ടിൽ മംഗലമാണ്.', NORTH, 'knr'],
  ['കടച്ചി', 'പശുക്കിടാവ്', 'കടച്ചിയെ അഴിച്ചു കെട്ടണം.', NORTH, 'mini'],
  ['കത്ത്യാൾ', 'വെട്ടുകത്തി', 'തേങ്ങ പൊതിക്കാൻ ആ കത്ത്യാൾ എടുക്ക്.', NORTH, 'knr'],
  ['നൊടിച്ചിൽ', 'വെറുതെയുള്ള സംസാരം', 'നിന്റെ നൊടിച്ചിൽ ഒന്നു നിർത്ത്!', NORTH, 'one'],
  ['ബയ്യിട്ട്', 'വൈകുന്നേരം', 'ബയ്യിട്ട് കടപ്പുറത്തു പോകാം.', NORTH, 'one'],
  ['ബണ്ണാൻ', 'ചിലന്തി', 'ചുമരിന്റെ മൂലയിൽ ഒരു ബണ്ണാൻ.', NORTH, 'knr'],
  ['പൊടോറി', 'കല്യാണം', 'പൊടോറിക്ക് എല്ലാവരും വരണം.', NORTH, 'mini'],
  ['തൊപ്പൻ', 'ധാരാളം', 'ഇക്കൊല്ലം മാങ്ങ തൊപ്പനുണ്ട്.', NORTH, 'mini'],
  ['പറങ്കി', 'മുളക്', 'കറിയിൽ പറങ്കി കൂടിപ്പോയി.', NORTH, 'mini'],
  ['കൊരട്ട', 'മാങ്ങയണ്ടി', 'മാങ്ങ തിന്നിട്ട് കൊരട്ട കളഞ്ഞു.', NORTH, 'knr'],
  ['ബപ്പങ്ങായി', 'പപ്പായ', 'പറമ്പിലെ ബപ്പങ്ങായി പഴുത്തു.', NORTH, 'jaya'],
  ['ബളഞ്ഞറ്', 'ചക്കയുടെ പശ', 'കൈയിൽ മുഴുവൻ ബളഞ്ഞറ്!', NORTH, 'jaya'],
  ['ഉയ്യന്റപ്പാ', 'അദ്ഭുതം വരുമ്പോൾ പറയുന്നത്', 'ഉയ്യന്റപ്പാ, എന്തൊരു വില!', NORTH, 'knr'],
  ['ഏട', 'എവിടെ', 'നീ ഏടയാ ഉള്ളത്?', NORTH, 'knr'],
  ['ഇച്ച', 'ജ്യേഷ്ഠൻ', 'ഇച്ച ഇന്നലെ ഗൾഫിൽ നിന്നു വന്നു.', 'ksd', 'dool'],
  ['ബത്തക്ക', 'തണ്ണിമത്തൻ', 'ചൂടുകാലത്ത് ബത്തക്ക തന്നെ വേണം.', 'ksd knr kkd mlp wyd', 'jaya', 'വത്തക്ക എന്നും പറയും.'],
  ['ചേരി', 'ചകിരി', 'തീ പിടിപ്പിക്കാൻ ഉണങ്ങിയ ചേരി വേണം.', 'ksd knr kkd mlp', 'jaya'],
  // Wayanad, Kozhikode, Malappuram
  ['കർമൂസ', 'പപ്പായ', 'കർമൂസ കൊണ്ട് ഒരു ഉപ്പേരി വെച്ചു.', 'kkd mlp wyd', 'maina'],
  ['മണ്ടുക', 'ഓടുക', 'നായയെ കണ്ടപ്പോൾ അവൻ മണ്ടി.', 'wyd kkd mlp knr ksd', 'maina'],
  ['ഉറുമാമ്പഴം', 'മാതളനാരങ്ങ', 'രോഗിയെ കാണാൻ പോകുമ്പോൾ ഉറുമാമ്പഴം വാങ്ങി.', 'wyd kkd mlp knr ksd', 'maina'],
  ['പൂള', 'കപ്പ', 'പൂളയും മീൻകറിയും ഉണ്ട്.', 'pkd mlp kkd wyd', 'krishi'],
  ['തിരുമ്പുക', 'തുണി അലക്കുക', 'കുപ്പായം തിരുമ്പി ഉണക്കാനിട്ടു.', 'wyd mlp kkd pkd', 'maina'],
  ['അനക്ക്', 'നിനക്ക്', 'അനക്ക് ചായ വേണോ?', 'mlp kkd pkd', 'mlp', 'കണ്ണൂരിൽ അനക്ക് എന്നാൽ എനിക്ക്!'],
  ['ഇജ്ജ്', 'നീ', 'ഇജ്ജ് എപ്പോൾ വന്നു?', 'mlp kkd pkd', 'prd'],
  ['കായ്', 'പണം', 'കൈയിൽ കായ് ഒന്നുമില്ല.', 'mlp kkd', 'mlp'],
  ['പെര', 'വീട്', 'പെരയിൽ ആരുമില്ല.', 'mlp kkd', 'mlp'],
  ['പുത്യാപ്ല', 'കല്യാണച്ചെക്കൻ', 'പുത്യാപ്ല കാറിൽ നിന്നിറങ്ങി.', 'mlp kkd knr ksd', 'mlp'],
  ['കോലായി', 'വീടിന്റെ ഉമ്മറം', 'കോലായിൽ ഇരുന്നു വർത്തമാനം പറഞ്ഞു.', 'mlp kkd knr wyd', 'mlp'],
  ['പയ്ക്കുക', 'വിശക്കുക', 'എനിക്കു നന്നായി പയ്ക്കുന്നു.', 'wyd kkd mlp knr ksd', 'maina'],
  ['തൽക്കാണി', 'തലയണ', 'തൽക്കാണി ഇല്ലാതെ ഉറക്കം വരില്ല.', 'mlp kkd knr', 'mlp'],
  ['മോറുക', 'പാത്രം കഴുകുക', 'പാത്രം മോറി വെക്ക്.', 'mlp pkd kkd', 'pkd'],
  // Palakkad, Thrissur
  ['മൂച്ചി', 'മാവ്', 'മൂച്ചിയിൽ നിറയെ മാങ്ങ.', 'pkd mlp', 'pkd'],
  ['തൊടി', 'വീടിനു ചുറ്റുമുള്ള പറമ്പ്', 'തൊടിയിൽ ഒരു തെങ്ങു വീണു.', 'pkd mlp tsr', 'pkd'],
  ['വേല', 'അമ്പലത്തിലെ ഉത്സവം', 'നാട്ടിൽ വേല തുടങ്ങി, ചെണ്ട കേൾക്കാം.', 'pkd tsr', 'pkd'],
  ['കൂട്ടുപാത', 'റോഡുകൾ ചേരുന്ന കവല', 'കൂട്ടുപാതയിൽ ബസ് നിർത്തും.', 'pkd', 'pkd'],
  ['പൊള്ളം', 'ബലൂൺ', 'ഉത്സവപ്പറമ്പിൽ നിന്ന് ഒരു പൊള്ളം വാങ്ങി.', 'pkd mlp', 'pkd'],
  ['ചടുക്കനെ', 'പെട്ടെന്ന്', 'ചടുക്കനെ പോയിട്ടു വാ.', 'pkd', 'pkd'],
  ['മുളഞ്ഞി', 'ചക്കയുടെ പശ', 'മുളഞ്ഞി പോകാൻ കൈയിൽ എണ്ണ തേച്ചു.', 'pkd mlp tsr kkd', 'pkd'],
  ['ഓപ്പോൾ', 'ചേച്ചി', 'ഓപ്പോൾ സ്കൂളിൽ പഠിപ്പിക്കുന്നു.', 'pkd mlp tsr', 'pkd'],
  ['ഗഡി', 'ചങ്ങാതി', 'എന്താ ഗഡീ, സുഖല്ലേ?', 'tsr', 'tsr'],
  ['ക്ടാവ്', 'കുട്ടി', 'ആ ക്ടാവ് നന്നായി പാടും.', 'tsr', 'tsr'],
  ['എന്തൂട്ട്', 'എന്ത്', 'എന്തൂട്ടാ ഇവിടെ പരിപാടി?', 'tsr', 'tsr2'],
  ['ഇമ്മടെ', 'നമ്മുടെ', 'ഇത് ഇമ്മടെ പൂരമല്ലേ!', 'tsr', 'tsr'],
  ['ഒരു ജ്യാതി', 'അസാധ്യം, വളരെ', 'ഒരു ജ്യാതി മഴ!', 'tsr', 'tsr'],
  ['ഇഷ്ടാ', 'ചങ്ങാതീ', 'ഒന്നു നിക്ക് ഇഷ്ടാ!', 'tsr', 'tsr'],
  ['ചുള്ളൻ', 'സുന്ദരനായ ചെറുപ്പക്കാരൻ', 'പുതിയ ഷർട്ടിട്ട് ചുള്ളനായല്ലോ.', 'tsr', 'tsr'],
  ['നടാടെ', 'ആദ്യമായി', 'നടാടെയാണ് വിമാനത്തിൽ കയറുന്നത്.', 'tsr pkd', 'tsr'],
  ['ചടച്ചു', 'മെലിഞ്ഞു', 'പനി വന്ന് ആകെ ചടച്ചു.', 'tsr pkd mlp', 'tsr'],
  ['കൊള്ളി', 'കപ്പ', 'കൊള്ളി പുഴുങ്ങിയതും ചമ്മന്തിയും.', 'tsr ksd knr', 'krishi', 'പാലക്കാട്ടു മുതൽ വടക്കോട്ട് പൂള എന്നും കേൾക്കാം.'],
  // Kottayam, Idukki, Alappuzha
  ['അച്ചായൻ', 'മുതിർന്ന ആളെ ബഹുമാനത്തോടെ വിളിക്കുന്നത്', 'അച്ചായൻ റബർ വെട്ടാൻ പോയി.', 'ktm pta idk', 'ktm'],
  ['ചേടത്തി', 'മുതിർന്ന സ്ത്രീയെ വിളിക്കുന്നത്', 'ചേടത്തി പള്ളിയിൽ പോയി.', 'ktm idk', 'ktm'],
  ['എന്നതാ', 'എന്താ', 'എന്നതാ ഇവിടെ വിശേഷം?', 'ktm idk pta ekm', 'maina'],
  ['സിറ്റി', 'ചെറിയൊരു കവല', 'സിറ്റിയിൽ പോയി രണ്ടു പഴം വാങ്ങി.', 'idk', 'maina', 'നാലു കടയുണ്ടെങ്കിൽ ഇവിടെ അതും സിറ്റി!'],
  ['ഏഷ്യാഡ്', 'കപ്പയും ഇറച്ചിയും ചേർന്ന വിഭവം', 'രാത്രി കട്ടനും ഏഷ്യാഡും!', 'idk', 'maina'],
  ['എരുത്തിൽ', 'കാലിത്തൊഴുത്ത്', 'പശുവിനെ എരുത്തിലിൽ കെട്ടി.', 'alp klm pta tvm', 'prd'],
  // Kollam, Thiruvananthapuram
  ['ചീനി', 'കപ്പ', 'ചീനി വേവിച്ചതും മീനും മതി.', 'klm tvm pta', 'krishi'],
  ['മരക്കിഴങ്ങ്', 'കപ്പ', 'മരക്കിഴങ്ങ് പുഴുങ്ങാൻ വെച്ചു.', 'tvm', 'krishi'],
  ['ബോഞ്ചി', 'നാരങ്ങാവെള്ളം', 'ചൂടത്ത് ഒരു ബോഞ്ചി കുടിക്കാം.', 'tvm', 'bonji'],
  ['എന്തര്', 'എന്ത്', 'എന്തര് വിശേഷം?', 'tvm', 'tvm'],
  ['അപ്പി', 'കുഞ്ഞ്, പ്രിയപ്പെട്ടയാൾ', 'അപ്പീ, ഇങ്ങു വാ!', 'tvm', 'appi'],
  ['തൊറപ്പ', 'ചൂൽ', 'തൊറപ്പ എടുത്ത് മുറി വൃത്തിയാക്ക്.', 'tvm', 'tvm'],
  ['മുടുക്ക്', 'ഇടവഴി', 'ആ മുടുക്കിലൂടെ പോയാൽ എളുപ്പമാണ്.', 'tvm', 'tvm'],
  ['കരുവാട്', 'ഉണക്കമീൻ', 'കരുവാട് വറുത്ത മണം വരുന്നു.', 'tvm', 'tvm'],
  ['അയ്യം', 'മോശം', 'ആ പടം അയ്യമാണ്.', 'tvm', 'tvm'],
  ['ഇനിപ്പ്', 'മധുരം', 'പായസത്തിന് ഇനിപ്പ് പോരാ.', 'tvm', 'tvm'],
  ['പയലുകള്', 'ആൺകുട്ടികൾ', 'പയലുകള് പന്തു കളിക്കുന്നു.', 'tvm klm', 'tvm'],
  ['മയിനി', 'ഭർത്താവിന്റെ സഹോദരി', 'മയിനി ഇന്നു വിരുന്നു വരും.', 'tvm', 'think'],
  ['പൊളപ്പ്', 'ഗംഭീരം', 'ഇന്നലത്തെ കളി പൊളപ്പ്!', 'tvm', 'tvm'],
  ['കൊമ്പല്', 'പെൺകുട്ടി', 'ആ കൊമ്പല് നന്നായി പഠിക്കും.', 'tvm', 'think', 'നെടുമങ്ങാട്, പാലോട്, വിതുര ഭാഗങ്ങളിൽ.'],
];
export const WORDS = LIST.map(([word, means, say, at, from, note]) => ({ word, means, say, at: at.split(' ').map((c) => CODE[c]), from, note }));
export const EACH = 3, RIGHT = 10, CLOSE = 5;
const dayNo = (day) => Math.round(Date.parse(day) / 864e5);
// Three words a day from three parts of the list, so that they come from different corners of Kerala; none returns before all have been.
export function wordsOf(day) {
  const part = Math.floor(WORDS.length / EACH), n = dayNo(day);
  return Array.from({ length: EACH }, (_, i) => WORDS[i * part + ((n * 7 + i * 5) % part)]).map((w, i, all) => all[(i + n) % EACH]);
}
export const pointsOf = (w, pick) => (w.at.includes(pick) ? RIGHT : w.at.some((d) => LAND[d].near.includes(pick)) ? CLOSE : 0);
// Points for a whole day, or null when the answers make no sense.
export const scoreOf = (day, picks) => (Array.isArray(picks) && picks.length === EACH && picks.every((p) => typeof p === 'string' && Object.hasOwn(LAND, p)) ? wordsOf(day).reduce((n, w, i) => n + pointsOf(w, picks[i]), 0) : null);
