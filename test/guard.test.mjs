import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { forbidden, quoted, same, verdict, verify, soon } from '../scripts/lib/guard.mjs';
import { checkedPhoto } from '../scripts/lib/photos.mjs';
import { readJson, ROOT } from '../scripts/lib/store.mjs';

const photos = readJson(join(ROOT, 'content/checked-photos.json'));
const ok = { n: 1, claims: [{ claim: 'x', quote: 'Bengal mine', ok: true }], same_event: true, title_ok: true, private_accused: false, child_crime: false, problem: '' };
const source = 'Bengal mine blast: Rescue operation enters 16th day';

// The cases below really went online in December 2026.
test('stops a crime involving a child, and a named private person', () => {
  assert.match(forbidden('കാസർകോട് അമ്മ വിഷം നൽകിയ ഒമ്പതുവയസുകാരൻ മരിച്ചു'), /child/);
  assert.match(forbidden('പോലീസ് അന്വേഷണം തുടങ്ങി', 'അമ്മ വിഷം നല്‍കിയ ഒൻപത് വയസുകാരന്‍ മരിച്ചു'), /child/);
  assert.match(forbidden('കഞ്ചാവ് കേസിൽ യൂട്യൂബറെ അറസ്റ്റ് ചെയ്തു. നിത എന്ന യുവതിയാണ് പിടിയിലായത്.'), /name/);
});
test('lets ordinary news through', () => {
  for (const t of ['കഞ്ചാവ് കേസിൽ കൊല്ലത്ത് വനിതാ യൂട്യൂബറെ അറസ്റ്റ് ചെയ്തു.', '16 വയസുകാർക്ക് ഇലക്ട്രിക് സ്കൂട്ടർ; ജയിൽശിക്ഷ ഒഴിവാകും', 'മമ്മൂട്ടി ചിത്രം റിലീസ് ചെയ്തു', 'കാർ ഇടിച്ച് എട്ട് വിദ്യാർഥികൾക്ക് പരുക്ക്', 'പ്രതിഷേധവുമായി വിദ്യാർഥി സംഘടനകൾ', 'പ്രതിപക്ഷം വിദ്യാർഥി സമരത്തെ പിന്തുണച്ചു']) assert.equal(forbidden(t), null, t);
});
test('none of the stories now online breaks the fixed rules', async () => {
  const { loadFolder } = await import('../scripts/lib/store.mjs');
  const bad = loadFolder(join(ROOT, 'content/posts')).filter((p) => p.ai && p.brief && forbidden(`${p.title} ${p.summary}`, (p.links || []).map((l) => l.title).join('\n')));
  assert.deepEqual(bad.map((p) => `${p.slug} ${p.title}`), []);
});
test('old and new spellings are the same', () => assert.equal(same('യൂട്യൂബര്\u200d അറസ്റ്റില്\u200d'), 'യൂട്യൂബർ അറസ്റ്റിൽ'));
test('the second check needs real quotes and no doubts', () => {
  assert.equal(verdict(ok, source), null);
  assert.equal(quoted('Meghalaya mine tragedy', source), false);
  assert.match(verdict({ ...ok, claims: [{ claim: 'Meghalaya', quote: 'Meghalaya mine tragedy', ok: true }] }, source), /Meghalaya/);
  assert.match(verdict({ ...ok, claims: [{ claim: 'director', quote: '', ok: false }] }, source), /director/);
  assert.match(verdict({ ...ok, title_ok: false }, source), /title/);
  assert.match(verdict({ ...ok, same_event: false }, source), /mixes/);
  for (const broken of [undefined, {}, { ...ok, claims: [] }]) assert.equal(verdict(broken, source), 'not checked');
});
test('what could not be checked is not published', async () => {
  assert.deepEqual(await verify([{ text: 'a', source }], async () => ({ rejected: 'x' })), ['not checked']);
  assert.deepEqual(await verify([{ text: 'a', source }], async (_, judge) => { assert.match(judge([]), /missing/); return { answer: [ok] }; }), [null]);
});
test('photos come from the checked list and fit the title', () => {
  const at = (title, more = {}) => checkedPhoto({ title, ...more }, photos)?.title;
  assert.match(at('ദേവസ്വം ബോർഡ് മുൻ പ്രസിഡന്റ് കെ. ജയകുമാറിന് വിട'), /^(K\. )?Jayakumar/);
  assert.equal(at('മന്ത്രി ജയകുമാർ എത്തി'), undefined);
  assert.equal(at('ദേവസ്വം ബോർഡ് പ്രസിഡന്റ് ജയകുമാറിനെ അധിക്ഷേപിച്ചവർ അറസ്റ്റിൽ'), undefined);
  assert.equal(at('തിരുവിതാംകൂർ ദേവസ്വം ബോർഡ് പ്രസിഡന്റായി പി. മോഹൻരാജ്'), undefined);
  assert.equal(at('യോഗം ചേർന്നു', { summary: 'ട്രംപ് പങ്കെടുത്തു' }), undefined);
  assert.equal(at('വെടിവെപ്പിൽ ഏഴ് പേർ കൊല്ലപ്പെട്ടു'), undefined);
  for (const p of photos) assert.ok(existsSync(join(ROOT, 'static', p.src)) && p.license && p.page && (p.district || p.words.length), p.title);
});

test('soon needs a source that says so', () => {
  assert.equal(soon('സഖ്യം ഉടൻ പ്രഖ്യാപിക്കും', 'Alliance on track: Akhilesh'), true);
  assert.equal(soon('സഖ്യം ഉടന്‍ പ്രഖ്യാപിക്കും', 'Alliance soon'), false);
  assert.equal(soon('സഖ്യം ശരിയായ ദിശയിൽ', 'Alliance on track'), false);
});
