import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topFirst } from '../scripts/lib/top.mjs';

const now = Date.parse('2026-12-30T17:00:00Z');
const story = (id, hours, importance, photo = true) => ({ id, importance, photo, date: new Date(now - hours * 36e5).toISOString() });
const order = (...list) => topFirst(list, new Date(now), (p) => p.photo).map((p) => p.id).join('');

test('a top story stays while it is under six hours old', () => assert.equal(order(story('a', 5, 5), story('b', 1, 3)), 'ab'));
test('after six hours the best newer story goes up', () => assert.equal(order(story('a', 11, 5), story('b', 4, 4), story('c', 1, 3)), 'bac'));
test('with nothing under six hours old the newest leads', () => {
  assert.equal(order(story('a', 20, 5), story('b', 9, 3)), 'ba');
  assert.equal(order(story('a', 20, 5)), 'a');
  assert.equal(order(), '');
});
test('the top story has a photo if any story under six hours old has one', () => {
  assert.equal(order(story('a', 2, 4, false), story('b', 3, 3)), 'ba');
  assert.equal(order(story('a', 2, 5, false), story('b', 3, 3)), 'ba');
  assert.equal(order(story('a', 2, 5, false), story('b', 9, 5)), 'ab');
});
