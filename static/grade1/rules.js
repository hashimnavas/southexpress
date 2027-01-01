// Levels, questions, passing and progress of the Grade 1 game. The browser and the server both use this file.
import { ITEMS } from './items.js';
export const LAST = 20; // levels that exist so far, of 100
const L = (title, items, more = {}) => ({ title, items: items.split(' '), ...more });
const V = (title, letters, items, more = {}) => L(title, `${letters} ${items}`.trim(), { letters: letters.split(' '), ...more });
// The letters in their order, for "which one comes next".
const ORDER = Object.values(ITEMS).filter((x) => ['vowel', 'abjad'].includes(x.set));
export const LEVELS = [
  L('My family', 'amma achan muthassi muthassan kunju'),
  V('അ ആ', 'm-a m-aa', 'ada arana ara aana aama aada'),
  V('ഇ ഈ', 'm-i m-ii', 'ila ima eera eecha'),
  V('ഉ ഊ ഋ', 'm-u m-uu m-ru', 'uri urumbu oonjal rishi'),
  V('എ ഏ ഐ', 'm-e m-ee m-ai', 'eli eruma eni elam airavatham'),
  V('ا ب ت ث', 'alif ba ta tha2', 'arnab bayt tuffaha thalab'),
  V('ج ح خ د', 'jeem ha kha dal', 'jamal hisan kharoof dubb'),
  V('ذ ر ز س', 'dhal ra zay seen', 'dhib reesha zarafa samaka'),
  V('ش ص ض ط', 'sheen sad dad tta', 'shams sundooq difda taira'),
  L('Big boss', 'm-a m-aa m-i m-ii m-u m-uu m-ru m-e m-ee m-ai amma ada aana ila eli eni alif ba ta tha2 jeem ha kha dal dhal ra zay seen sheen sad dad tta arnab bayt jamal samaka shams', { boss: 'ogre', order: true }),
  V('ഒ ഓ', 'm-o m-oo', 'oli oruma onam ola'),
  V('ഔ അം', 'm-au m-am', 'aushadham ambujam'),
  L('All vowels', 'm-a m-aa m-i m-ii m-u m-uu m-ru m-e m-ee m-ai m-o m-oo m-au m-am', { order: true }),
  V('പ + ഇ = പി', 'pa paa pi pii l-a laa li lii', ''),
  V('ത + ഉ = തു', 'tha thu thuu thru ka ku kuu kru', ''),
  V('ظ ع غ ف', 'zza ayn ghayn fa', 'zarf usfoor ghayma feel'),
  V('ق ك ل م', 'qaf kaf lam meem', 'qalam kitab laymoon mawz'),
  V('ن ه و ي', 'noon ha2 waw ya', 'namla hilal warda yad', { order: true }),
  L('هٰذا هٰذِهِ', 'hadha hadhihi hilal tuffaha hirra usfoor bintn waladn', { letters: ['hadha', 'hadhihi'], this: true }),
  L('Big boss', 'm-o m-oo m-au m-am pa paa pi pii laa li lii tha thu thuu thru ku kuu kru onam ola ambujam zza ayn ghayn fa qaf kaf lam meem noon ha2 waw ya hadha hadhihi feel qalam kitab hilal tuffaha', { boss: 'dragon', order: true }),
].map((x, i) => ({ n: i + 1, ...x }));
export const WORLDS = ['My home', 'Garden', 'Beach', 'Jungle', 'Boat race', 'Desert', 'Snow', 'Under the sea', 'Space', 'Castle'];
export const GAMES = ['balloon', 'auto', 'coconut', 'penalty', 'croc'];
export const gamesOf = (n) => [GAMES[(2 * n - 2) % 5], GAMES[(2 * n - 1) % 5]];
export const testOf = (n) => (LEVELS[n - 1].boss ? { ask: 15, need: 12, old: 0 } : { ask: 10, need: 8, old: n > 1 ? 3 : 0 });
export const starsOf = (n, right) => { const t = testOf(n); return right < t.need ? 0 : right === t.ask ? 3 : right >= t.ask - 1 ? 2 : 1; };

export const shuffle = (list, random = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const same = (a, b) => (a.kind === 'letter' ? a.t === b.t : a.pic === b.pic), group = (x) => x.set || x.kind;
// A picture of a lotus starts with അം; the letter അ beside it would be a trap.
const trap = (a, b) => ['m-a', 'm-am'].includes(a) && ['m-a', 'm-am'].includes(b);
const BLANK = '＿';
// One question: hear it and find it; see a picture and find its first letter; which letter comes next; a letter and a vowel together; هٰذا or هٰذِهِ.
// say: the sounds to play. show: a picture. row: a line of letters to look at.
export function question(id, n, { random = Math.random, options = 4 } = {}) {
  const x = ITEMS[id], level = LEVELS[n - 1], met = new Set(LEVELS.slice(0, n).flatMap((l) => l.items)), any = (list) => list[Math.floor(random() * list.length)];
  const known = [...new Set([...shuffle(level.items, random), ...shuffle([...met], random), ...shuffle(Object.keys(ITEMS), random)])], others = [];
  for (const o of known) { const y = ITEMS[o]; if (others.length < options - 1 && o !== id && group(y) === group(x) && y.l === x.l && !trap(o, id) && ![x, ...others.map((k) => ITEMS[k])].some((z) => same(y, z))) others.push(o); }
  const q = { id, say: [id], show: null, row: null, l: x.l, options: shuffle([id, ...others], random) };
  if (x.set === 'this') { const w = ITEMS[any([...met].filter((i) => ITEMS[i].this === x.this && ITEMS[i].kind === 'word'))]; return { ...q, say: [w.id], show: w.pic, row: `${BLANK} ${w.t}` }; }
  const words = [...met].map((i) => ITEMS[i]).filter((w) => w.first === id), at = ORDER.indexOf(x), before = ORDER[at - 1], ways = ['hear'];
  if (words.length) ways.push('first'); if (x.sum) ways.push('sum', 'sum');
  if (level.order && at > 1 && before.set === x.set && ORDER[at - 2].set === x.set && met.has(before.id)) ways.push('next');
  const way = x.kind === 'letter' ? any(ways) : 'hear';
  if (way === 'first') { const w = any(words); return { ...q, say: [w.id], show: w.pic, row: x.l === 'ml' ? `${BLANK}${w.t.slice(x.t.length)}` : null }; }
  if (way === 'sum') return { ...q, say: ['say-sum'], row: `${x.sum} = ?`, quiet: true };
  if (way === 'next') return { ...q, say: ['say-next'], row: [ORDER[at - 2].t, before.t, '?'].join('  '), quiet: true };
  return q;
}
// The level's own things in turn, and some from older levels.
export function paper(n, { ask, old = 0, only = null, random = Math.random, options = 4 }) {
  const own = only?.length ? only : LEVELS[n - 1].items, before = [...new Set(LEVELS.slice(0, n - 1).flatMap((l) => l.items))].filter((i) => !own.includes(i));
  const past = shuffle(before, random).slice(0, old), ids = [];
  while (ids.length < ask - past.length) for (const i of shuffle(own, random)) if (ids.length < ask - past.length && (own.length < 2 || ids.at(-1) !== i)) ids.push(i);
  return shuffle([...ids, ...past], random).map((i) => question(i, n, { random, options }));
}

// What he writes by hand in a level, as [what, does it shine through]. With one or two letters he first colours them (static/grade1/app.js, trace).
const word = (n) => [...LEVELS[n - 1].items].filter((i) => ITEMS[i].kind === 'word').sort((a, b) => ITEMS[a].t.length - ITEMS[b].t.length);
export function writing(n) {
  const l = LEVELS[n - 1], all = shuffle(l.letters || l.items.filter((i) => ITEMS[i].kind === 'letter')), twice = (ids) => ids.flatMap((i) => [[i, true], [i, false]]);
  if (!all.length) return twice(word(n).slice(0, 2));
  if (all.length < 4) return twice([...(l.letters || all), ...word(n).slice(0, 1)]);
  return [...(l.letters?.length === 4 ? l.letters : all.slice(0, 4)).map((i) => [i, true]), ...all.slice(0, 2).map((i) => [i, false])];
}
// The test of a level. Where there are letters, the last two are written by hand.
export function exam(n, random = Math.random) {
  const qs = paper(n, { ...testOf(n), random }), letters = shuffle(LEVELS[n - 1].items.filter((i) => ITEMS[i].kind === 'letter'), random).slice(0, 2);
  if (!letters.length) return qs;
  const old = qs.filter((q) => !LEVELS[n - 1].items.includes(q.id)), own = qs.filter((q) => !old.includes(q)).slice(0, qs.length - old.length - letters.length);
  return [...shuffle([...own, ...old], random), ...letters.map((id) => ({ id, write: true }))];
}

// ---------- progress: {reset, level, stars:{level:1-3}, fails:{level:n}, weak:{id:n}, days:{day:minutes}}
export const fresh = (level = 1, reset = 0) => ({ reset, level, stars: {}, fails: {}, weak: {}, days: {} });
const whole = (v, most) => (Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
const table = (x, ok, most, size) => Object.fromEntries(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).filter(([k, v]) => ok(k) && whole(v, most)).slice(-size).map(([k, v]) => [k, whole(v, most)]));
const isLevel = (k) => /^\d{1,3}$/.test(k) && k >= 1 && k <= 100;
export const clean = (p) => ({ reset: whole(p?.reset, 1e6), level: Math.max(1, whole(p?.level, LAST + 1)), stars: table(p?.stars, isLevel, 3, 100), fails: table(p?.fails, isLevel, 999, 100), weak: table(p?.weak, (k) => Object.hasOwn(ITEMS, k), 99, 500), days: table(p?.days, (k) => /^\d{4}-\d\d-\d\d$/.test(k), 1440, 400) });
const most = (a, b) => { const r = { ...a }; for (const [k, v] of Object.entries(b)) r[k] = Math.max(r[k] || 0, v); return r; };
// Two tablets: the further one counts, and nothing that was earned gets lost. After "Go to level" on the parent page the newer choice counts.
export function merge(a, b) {
  const x = clean(a), y = clean(b);
  if (x.reset !== y.reset) { const w = x.reset > y.reset ? x : y; return { ...w, days: most(x.days, y.days) }; }
  return { reset: x.reset, level: Math.max(x.level, y.level), stars: most(x.stars, y.stars), fails: most(x.fails, y.fails), weak: y.weak, days: most(x.days, y.days) };
}
// A test is over: pass opens the next level, a fail changes nothing but the count.
export function finish(p, n, right) {
  const stars = starsOf(n, right), r = clean(p);
  if (!stars) { r.fails[n] = (r.fails[n] || 0) + 1; return r; }
  r.stars[n] = Math.max(r.stars[n] || 0, stars); if (n === r.level) r.level = n + 1;
  return r;
}
