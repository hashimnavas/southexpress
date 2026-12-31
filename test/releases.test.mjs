import test from 'node:test';
import assert from 'node:assert/strict';
import { opening, photoOf, releasesFirst, toRelease } from '../scripts/lib/releases.mjs';
import { moreParts, otherToll } from '../scripts/lib/headlines.mjs';
import { loadConfig, readJson } from '../scripts/lib/store.mjs';

const source = readJson(new URL('../sources.json', import.meta.url).pathname).sources.find((s) => s.full);
const para = 'സംസ്ഥാനത്തെ കൃഷിഭവനുകളെ സ്മാർട്ട് കൃഷിഭവനുകളാക്കുമെന്ന് മന്ത്രി പറഞ്ഞു. കർഷകർക്ക് സേവനങ്ങൾ വേഗത്തിൽ ലഭിക്കാൻ ഇത് സഹായിക്കുമെന്നും മന്ത്രി അറിയിച്ചു.';
const item = { title: 'കൃഷിഭവനുകൾ സ്മാർട്ടാകും', url: 'https://prdlive.kerala.gov.in/news/1', date: '2026-12-30T07:00:00.000Z', categories: [5], text: `*ഉപതലക്കെട്ട്*\n${para}\n${para}` };
const at = { id: 'a', slug: 's', source };

test('a release keeps every paragraph and gets its section', () => {
  const s = toRelease(item, at);
  assert.deepEqual(s.body, ['ഉപതലക്കെട്ട്', para, para]);
  assert.equal(s.section, 'kerala'); assert.equal(s.importance, 4); assert.ok(!s.ai);
  assert.ok(s.summary.startsWith('സംസ്ഥാനത്തെ'));
  assert.equal(toRelease({ ...item, categories: [13] }, at).section, 'jobs');
  assert.equal(toRelease({ ...item, categories: [156], district: 'wayanad' }, at).section, 'districts');
  for (const [sec] of Object.values(source.categorySections)) assert.ok(loadConfig().sections.some((x) => x.id === sec));
});
test('thin or English releases are left to the writer', () => {
  assert.equal(toRelease({ ...item, text: 'ചിത്രം' }, at), null);
  assert.equal(toRelease({ ...item, text: 'The Chief Minister opened the new road today. '.repeat(9) }, at), null);
});
test('the opening ends at a sentence, not at an initial', () => {
  const t = `മുഖ്യമന്ത്രി വി.ഡി. സതീശൻ ${'വളരെ '.repeat(10)}പറഞ്ഞു. ${'പിന്നെയും '.repeat(40)}`;
  assert.ok(opening(t).endsWith('പറഞ്ഞു.'));
});
test('only fresh, important releases go first', () => {
  const now = Date.parse('2026-12-30T12:00:00Z'), p = (id, x) => ({ id, importance: 4, date: '2026-12-30T07:00:00Z', ...x });
  const l = [p(1), p(2, { release: true, importance: 2 }), p(3, { release: true, date: '2026-12-28T07:00:00Z' }), p(4, { release: true })];
  assert.deepEqual(releasesFirst(l, now).map((x) => x.id), [4, 1, 2, 3]);
});
test('the longer part needs three sites, and each sentence only what its own headlines say', () => {
  const list = ['a', 'b', 'c', 'd'].map((x) => ({ site: `${x}.com`, title: x === 'a' ? 'Storm shuts airport, 25 flights cancelled' : `Storm shuts airport ${x}, 3 dead` }));
  const more = [{ sentence: '25 വിമാന സർവീസുകൾ റദ്ദാക്കിയതായി റിപ്പോർട്ടുകൾ പറയുന്നു.', from: [1] }];
  const b = { title: 'കൊടുങ്കാറ്റിൽ വിമാനത്താവളം അടച്ചു', text: 'കൊടുങ്കാറ്റിനെ തുടർന്ന് വിമാനത്താവളം താൽക്കാലികമായി അടച്ചിട്ടു.', more, ids: [1, 2, 3, 4], section: 'world', district: 'none' };
  const parts = (x) => moreParts({ ...b, ...x }, list, loadConfig());
  assert.deepEqual(parts({}), [{ text: more[0].sentence, source: list[0].title }]);
  for (const x of [{ ids: [1, 2] }, { more: [{ ...more[0], from: [2] }] }, { more: [{ ...more[0], from: [] }] }, { more: [{ ...more[0], sentence: more[0].sentence.replace('25', '40') }] }, { more: 'text' }, { more: [null] }]) assert.deepEqual(parts(x), []);
});
test('a second death toll is a mistake', () => {
  assert.equal(otherToll('കശ്മീരിൽ ഹിമപാതം: മരണസംഖ്യ 30 ആയി', '28 പേർ മരിക്കുകയും 63 പേരെ കാണാതാവുകയും ചെയ്തു.'), true);
  assert.equal(otherToll('ബസ് മറിഞ്ഞ് 23 മരണം', '23 പേർ മരിച്ചു, 25 പേർക്ക് പരിക്കേറ്റു.'), false);
  assert.equal(otherToll('ബസ് മറിഞ്ഞു', '23 പേർ മരിച്ചു.'), false);
});
test('only a photo made for the release is used', () => {
  const media = (x = {}, s = {}) => ({ date_gmt: '2026-12-30T06:00:00', source_url: 'https://prdlive.kerala.gov.in/a.jpg', media_details: { sizes: { large: { width: 1024, height: 679, mime_type: 'image/jpeg', source_url: 'https://prdlive.kerala.gov.in/a-1024x679.jpg', ...s } } }, ...x });
  assert.equal(photoOf({ ...item, media: media() }).w, 1024);
  for (const m of [undefined, media({ date_gmt: '2024-02-07T06:00:00' }), media({ source_url: 'https://prdlive.kerala.gov.in/istockphoto-1.jpg' }), media({}, { width: 819, height: 1024 }), media({}, { source_url: 'https://other.in/a.jpg' })]) assert.equal(photoOf({ ...item, media: m }), null);
});
