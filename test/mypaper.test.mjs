import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countOf, GULF, nameOf, OCCASIONS } from '../static/mypaper-words.js';
import { mixedScript } from '../scripts/lib/text.mjs';

test('ordinary names pass, also those that hold a rude word inside', () => {
  for (const n of ['അമ്മു', 'Dickson', 'Nazia Kunnath', 'Harshit', 'K. P. Asha', "D'Souza", 'മുഹമ്മദ് അഷ്റഫ്', 'അനു-മനു', 'നന്ദൻ']) assert.equal(nameOf(`  ${n} `).name, n);
});
test('numbers, links, sentences and rude words are refused', () => {
  for (const [n, e] of [['', 'empty'], ['  ', 'empty'], ['...', 'letters'], ['Asha 9847012345', 'letters'], ['a@b.com', 'letters'], ['<b>', 'letters'], ['One two three four five', 'long'], ['A'.repeat(25), 'long'], ['Dick', 'rude'], ['വേശ്യ', 'rude']]) assert.equal(nameOf(n).error, e, n);
});
test('age stays in range', () => assert.deepEqual([countOf('30', 120), countOf('', 120), countOf('0', 120), countOf('121', 120), countOf('2.5', 120)], [30, null, null, null, null]));
test('the wording is clean Malayalam', () => {
  for (const o of Object.values(OCCASIONS)) { assert.equal(o.heads.length, 3); assert.equal(o.boxes.length, 3); for (const t of [...o.heads, ...o.boxes].flat()) assert.equal(mixedScript(t), false, t); }
  for (const g of GULF) assert.equal(mixedScript(g), false, g);
});
