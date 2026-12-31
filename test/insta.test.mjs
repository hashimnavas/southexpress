import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allowed, cardsOf, instaPage, makePost, slotNow, topFive } from '../scripts/lib/insta.mjs';
import { check, login, publish } from '../scripts/lib/instapost.mjs';
import { loadConfig, readJson, ROOT } from '../scripts/lib/store.mjs';

const at = (h, day = '2027-01-01') => Date.parse(`${day}T${String(h).padStart(2, '0')}:30:00+05:30`);
const places = readJson(`${ROOT}/content/places.json`), districts = Object.fromEntries(loadConfig().districts.map((d) => [d.id, d.name]));
const WORDS = ['മഴ കനത്തു', 'പാലം തുറന്നു', 'ബജറ്റ് അവതരിപ്പിച്ചു', 'കപ്പൽ എത്തി', 'സ്കൂൾ അടച്ചു', 'തീവണ്ടി വൈകി', 'വിമാനം റദ്ദാക്കി', 'കിരീടം നേടി'];
const story = (i, section, o = {}) => ({ id: `s${i}`, slug: `20270101-0000000${i}`, title: WORDS[i], summary: `${WORDS[i]} <b>`, section, importance: 4, links: [1, 2], date: new Date(at(6)).toISOString(), ...o });
const posts = [story(0, 'world'), story(1, 'world'), story(2, 'world'), story(3, 'india'), story(4, 'gulf'), story(5, 'kerala', { importance: 3 }), story(6, 'districts', { importance: 3, district: 'kollam' })];
const free = { src: '/photos/a.jpg', credit: 'A <B>', license: 'CC BY 4.0' };
const base = { posts, daily: null, places, districts, picture: () => free };

test('posts have their hours, India time', () => {
  assert.deepEqual([6, 7, 10, 11, 12, 17, 18, 21, 22, 2].map((h) => slotNow(at(h))), [undefined, 'morning', 'morning', undefined, 'noon', undefined, 'evening', 'evening', undefined, undefined]);
  assert.deepEqual([8, 13, 19].map((h) => slotNow(at(h), '2027-01-08')), [undefined, undefined, 'evening']);
  assert.equal(slotNow(at(8, '2027-01-08'), '2027-01-08'), 'morning');
});
test('the five of the morning: Kerala is in, abroad at most two, nothing unfit', () => {
  const five = topFive(posts, at(8)); assert.equal(five.length, 5);
  assert.equal(five.filter((p) => ['kerala', 'districts'].includes(p.section)).length, 2); assert.ok(five.filter((p) => p.section === 'world').length <= 2);
  assert.equal(allowed({ title: 'യുവാവ് മരിച്ച നിലയിൽ', summary: '' }), false);
  assert.deepEqual(topFive(posts, at(8, '2027-01-05')), []);
});
test('every kind of post has cards, a caption that leads to the site, and few hashtags', () => {
  const why = { day: '2027-01-01', why: { title: 'എന്താണിത്?', points: [{ q: 'ഒന്ന്?', a: 'ഇത്' }, { q: 'രണ്ട്?', a: 'രഹസ്യം' }, { q: 'മൂന്ന്?', a: 'രഹസ്യം' }] } };
  const all = [makePost('morning', { ...base, now: at(8) }), makePost('noon', { ...base, now: at(13) }), makePost('noon', { ...base, now: at(13, '2027-01-02') }), makePost('evening', { ...base, now: at(19), daily: why }), makePost('evening', { ...base, now: at(19) })];
  assert.deepEqual(all.map((p) => p.kind).sort(), ['dialect', 'morning', 'place', 'story', 'why']);
  for (const p of all) {
    const cards = cardsOf(p); assert.ok(cards.length >= 1 && cards.length <= 10); assert.ok(p.caption.length < 2200 && p.caption.includes('southexpressnews.com')); assert.ok(p.caption.match(/#/g).length <= 5);
    assert.doesNotMatch(cards.map((x) => x[1]).join(''), /<b>\s*<\/p>|A <B>|undefined|null/);
  }
  assert.doesNotMatch(JSON.stringify(all.find((p) => p.kind === 'why')), /രഹസ്യം/);
  assert.match(all[0].caption, /CC BY 4\.0/);
  // Photos without a free licence stay on the site.
  assert.equal(makePost('morning', { ...base, now: at(8), picture: () => ({ src: '/photos/gov.jpg' }) }).stories[0].photo, null);
  // The answer of the quiz is not given away.
  const quiz = all.find((p) => p.kind === 'place'); assert.ok(quiz.photo.src.endsWith('-a.jpg') && !('name' in quiz));
});
test('the page for Instagram leaves out removed stories and old quizzes', () => {
  const m = makePost('morning', { ...base, now: at(8) }), q = makePost('noon', { ...base, now: at(13) }), list = [q, m]; list.today = '2027-01-02';
  const html = instaPage(list, { online: (s) => s === m.stories[1].slug, shown: () => true, news: '', ad: '' });
  assert.equal(html.match(/<li>/g).length, 1); assert.doesNotMatch(html, /#today/);
});

// A stand-in for Instagram.
const insta = (o = {}) => {
  const log = [], sent = [];
  const get = async (url, q = {}) => {
    const u = new URL(url); u.pathname = u.pathname.replace('/v26.0', ''); const body = Object.fromEntries(q.body || []); log.push(`${q.method || 'GET'} ${u.pathname}`);
    const say = (x, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } });
    if (u.host === 'southexpressnews.com') return new Response(null, { headers: { 'content-type': 'image/jpeg' } });
    if (o.bad) return say({ error: { message: `bad ${q.headers.authorization.slice(7)}` } }, 400);
    if (u.pathname === '/me/assigned_instagram_accounts') return say({ data: [{ id: '8', username: 'other' }, { id: '1', username: 'southexpressnews' }] });
    if (u.pathname === '/debug_token') return say({ data: { expires_at: o.ends || 0, data_access_expires_at: 0 } });
    if (u.pathname === '/1/media' && q.method === 'GET') return say({ data: sent });
    if (u.pathname === '/1/media') { log.push(body); return say({ id: `9${log.length}` }); }
    if (u.pathname === '/1/media_publish') { sent.push({ id: '77', caption: 'C' }); if (o.lost) return say({ error: { message: 'x' } }, 500); return say({ id: '77' }); }
    return say({ status_code: 'FINISHED' });
  };
  return { get, log, sent };
};
const none = async () => {}, key = { name: 'southexpressnews', secret: ' FIRST\n', now: Date.parse('2027-01-01') };
const urls = [1, 2].map((n) => `https://southexpressnews.com/insta/x-${n}.jpg`);
test('only the paper\'s own account, a warning before the key ends, and no key in an error', async () => {
  const me = await login({ ...key, get: insta().get }); assert.deepEqual([me.id, me.token, me.warning, me.ends], ['1', 'FIRST', undefined, Infinity]);
  assert.match((await login({ ...key, get: insta({ ends: key.now / 1000 + 9 * 86400 }).get })).warning, /2027-01-10/);
  assert.equal((await login({ ...key, get: insta({ ends: key.now / 1000 + 40 * 86400 }).get })).warning, undefined);
  await assert.rejects(login({ ...key, name: 'stranger', get: insta().get }), /does not belong/);
  await assert.rejects(login({ ...key, get: insta({ bad: true }).get }), (e) => /refused/.test(e.message) && !/FIRST/.test(e.message));
});
test('the check publishes nothing', async () => {
  const x = insta(); assert.match(await check({ token: 'T', id: '1', get: x.get }, urls[0], none), /ready/); assert.equal(x.sent.length, 0); assert.ok(!x.log.some((l) => /publish$/.test(l)));
});
test('a post goes out once, also when the answer is lost', async () => {
  const x = insta(), me = { token: 'T', id: '1', get: x.get };
  assert.equal(await publish(me, { caption: 'C' }, urls, none), '77'); assert.ok(x.log.some((l) => l.media_type === 'CAROUSEL'));
  assert.equal(await publish(me, { caption: 'C' }, urls, none), '77'); assert.equal(x.sent.length, 1);
  const y = insta({ lost: true }); assert.equal(await publish({ token: 'T', id: '1', get: y.get }, { caption: 'C' }, urls.slice(1), none), '77'); assert.equal(y.sent.length, 1);
});
