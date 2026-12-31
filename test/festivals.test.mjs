import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { festivals } from '../scripts/lib/festivals.mjs';

const code = readFileSync(new URL('../static/pick.js', import.meta.url), 'utf8');
const feasts = festivals().filter((f) => f.from < '2029').map((f) => `${f.table}/${f.from}/${f.to}`).join(' ');
// Runs pick.js at a given moment and tells which table it chose.
function chosen(at, search = '', tables = 'bench pori vada onam vishu eid christmas newyear2027 newyear2028') {
  const pin = { dataset: { tables, feasts, v: '1', alt: '' }, style: {}, classList: { add() {} }, prepend() {} }, desk = { dataset: {}, querySelector: () => pin };
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [Date.parse(at)])); } static now() { return Date.parse(at); } }
  vm.runInNewContext(code, { document: { querySelector: () => desk, documentElement: { dataset: {} }, body: { style: {} } }, localStorage: { getItem: () => '', setItem() {} }, location: { search }, innerWidth: 1440, innerHeight: 810, Image: class {}, Date: Clock, URLSearchParams });
  return desk.dataset.dir.split('/').at(-2);
}
test('festival tables come and go on their days in India', () => {
  assert.deepEqual(festivals().filter((f) => f.from.startsWith('2027')).map((f) => f.table).sort(), ['christmas', 'eid', 'eid', 'newyear2027', 'onam', 'vishu']);
  const plain = ['pori', 'vada'];
  for (const [table, first, after] of [['vishu', '2027-04-13', '2027-04-17'], ['onam', '2027-09-03', '2027-09-15'], ['eid', '2027-03-09', '2027-03-13'], ['eid', '2027-05-16', '2027-05-20'], ['newyear2027', '2027-01-01', '2027-01-04']]) {
    assert.ok(plain.includes(chosen(new Date(Date.parse(`${first}T00:00:00+05:30`) - 1000))), first);
    assert.equal(chosen(`${first}T00:00:00+05:30`), table);
    assert.equal(chosen(new Date(Date.parse(`${after}T00:00:00+05:30`) - 1000)), table);
    assert.ok(plain.includes(chosen(`${after}T00:00:00+05:30`)), after);
  }
  assert.equal(chosen('2027-12-15T00:00:00+05:30'), 'christmas');
  assert.equal(chosen('2027-12-31T23:59:59+05:30'), 'christmas');
  assert.equal(chosen('2028-01-01T00:00:00+05:30'), 'newyear2028');
  assert.ok(plain.includes(chosen('2029-01-01T00:00:00+05:30')));
});
test('a festival table can be shown on any day, and never without its pictures', () => {
  assert.equal(chosen('2027-02-01T10:00:00Z', '?scene=onam-lemon'), 'onam');
  assert.ok(['pori', 'vada'].includes(chosen('2027-02-01T10:00:00Z', '?scene=onam-lemon', 'pori vada')));
});
test('the tables come by themselves until 2031, one at a time', () => {
  const list = festivals();
  for (const y of [2028, 2029, 2030, 2031]) assert.deepEqual(list.filter((f) => f.from.startsWith(y)).map((f) => f.table).sort(), ['christmas', 'eid', 'eid', `newyear${y}`, 'onam', 'vishu']);
  list.forEach((f, i) => { assert.ok(f.from <= f.to); if (i) assert.ok(list[i - 1].to < f.from, `${list[i - 1].table} ${f.table} ${f.from}`); });
  assert.deepEqual(list.filter((f) => f.from.startsWith('2030-04')), [{ table: 'eid', from: '2030-04-13', to: '2030-04-14' }, { table: 'vishu', from: '2030-04-15', to: '2030-04-16' }]);
});
