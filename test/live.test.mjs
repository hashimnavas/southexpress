import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choose, dates, matches, plain, tours } from '../scripts/lib/cricket.mjs';
import { fromDaily, market } from '../scripts/lib/market.mjs';
import { cricketBox, goldBox, moneyBoard, result } from '../scripts/lib/boxes.mjs';
import { change, metals, moved, send, toRupees } from '../static/rates.js';
import { onRequestGet } from '../functions/api/market.js';

const page = `===3rd T20I===
{{Single-innings cricket match
| date = 27 December 2026
| time = 19:00
| team1 = {{cr-rt|IND}}
| team2 = {{cr|SL}}
| score1 = 259/6 (20 overs)
| runs1 = [[Vaibhav Sooryavanshi]] 66 (25)
| score2 = 242 (19.4 overs)
| runs2 = [[Dasun Shanaka]] 76 (29)
| result = India won by 17 runs
| report = [https://www.cricinfo.com/x Scorecard]
| venue = [[Maharashtra Cricket Association Stadium]], [[Pune]]
| motm = [[Vaibhav Sooryavanshi]] (Ind)
}}
===1st ODI===
{{Single-innings cricket match
| date = 3 January 2027
| time = 14:00
| team1 = {{cr-rt|IND}}
| team2 = {{cr|ZIM}}
| score1 =
| result =
| venue = [[Eden Gardens]], [[Kolkata]]
}}
===1st Test===
{{Two-innings cricket match
| date = 19–23 November 2026
| team1 = {{cr-rt|NZ}}
| team2 = {{cr|IND}}
| score-team1-inns1 = 368 (121 overs)
| score-team2-inns1 = 720/9[[Declaration and forfeiture#Declaration|d]] (166 overs)
| runs-team1-inns1 = [[Henry Nicholls (cricketer)|Henry Nicholls]] 175[[not out|*]] (335)
| score-team1-inns2 = 239/5 (120 overs)
| result = Match drawn
| venue = [[Basin Reserve]], [[Wellington]]
}}`;
const list = matches(page, { title: 'Sri Lankan cricket team in India in 2026–27', url: 'https://en.wikipedia.org/wiki/X' });

test('reads matches from a tour article', () => {
  assert.equal(list.length, 3);
  assert.deepEqual(list[0].teams[0], { code: 'IND', inns: [{ r: '259/6', o: '20' }], bat: 'Vaibhav Sooryavanshi 66 (25)' });
  assert.equal(list[0].at, '2026-12-27T13:30:00.000Z');
  assert.equal(list[0].venue, 'Pune');
  assert.equal(list[2].teams[1].inns[0].r, '720/9d');
  assert.equal(list[2].teams[0].inns.length, 2);
  assert.equal(list[2].endDay, '2026-11-23');
});
test('picks the last result and the next match', () => {
  const p = choose(list, new Date('2026-12-28T08:00:00Z'));
  assert.equal(p.last.day, '2026-12-27');
  assert.equal(p.next[0].venue, 'Kolkata');
  assert.equal(choose(list, new Date('2027-01-05T08:00:00Z')).next.length, 0);
});
test('dates over a month or a year end', () => {
  const d = dates('30 December 2026 – 3 January 2027');
  assert.equal(new Date(d.end).toISOString().slice(0, 10), '2027-01-03');
  const e = dates('29 January–2 February 2027');
  assert.equal(new Date(e.start).toISOString().slice(0, 10), '2027-01-29');
});
test('tours without a result yet are found too', () => assert.deepEqual(tours('===Zimbabwe  in India===\n{{main|Zimbabwean cricket team in India in 2026–27}}\n===Ireland in Pakistan===\n{{main|Irish tour}}'), ['Zimbabwean cricket team in India in 2026–27']));
test('strips wiki markup', () => assert.equal(plain('[[A (b)|A]] 5{{x|{{y}}}}<ref>z</ref>'), 'A 5'));
test('results in Malayalam', () => {
  assert.equal(result('India won by 17 runs'), 'ഇന്ത്യക്ക് 17 റൺസ് ജയം');
  assert.equal(result('Sri Lanka won by 6 wickets'), 'ശ്രീലങ്കയ്ക്ക് 6 വിക്കറ്റ് ജയം');
  assert.equal(result('India won by an innings and 40 runs'), 'ഇന്ത്യക്ക് ഇന്നിങ്സിനും 40 റൺസിനും ജയം');
  assert.equal(result('Match drawn'), 'മത്സരം സമനിലയിൽ');
  assert.equal(result('India won by 5 wickets (DLS method)'), 'ഇന്ത്യക്ക് 5 വിക്കറ്റ് ജയം (മഴനിയമം)');
});
test('the cricket box never prints unsafe text', () => {
  const bad = structuredClone(list[0]); bad.best = '<script>'; bad.card = 'javascript:alert(1)';
  const html = cricketBox({ last: bad, next: [] }, new Date('2026-12-28'));
  assert.ok(!html.includes('<script>') && !html.includes('javascript:'));
});

const xaus = { spot_usd_oz: 3600, silver_usd_oz: 42, price_as_of: '2026-12-28T08:00:00.000Z', fx_rates: { INR: 93, AED: 3.6725, SAR: 3.75, QAR: 3.64, KWD: 0.311, OMR: 0.3845, BHD: 0.376 } };
const day = (d, inr) => ({ date: d, usd: { xau: 1 / 3650, xag: 1 / 43, inr, aed: 3.6725, sar: 3.75, qar: 3.64, kwd: 0.311, omr: 0.3845, bhd: 0.376 } });
test('prices, with yesterday as the measure', async () => {
  const m = await market(async (u) => { if (u.includes('xaus')) return xaus; if (u.includes('2026-12-27')) return day('2026-12-27', 92); throw new Error('no'); }, null, new Date('2026-12-28T09:00:00Z'));
  assert.equal(m.days.length, 2);
  assert.equal(toRupees(m, 'AED').toFixed(2), '25.32');
  assert.deepEqual(metals(m, 'INR', '₹'), ['₹78,937', '₹9,867', '₹10,764', '₹125.58']);
  assert.equal(moved(change(3600, 3650)), '▼ 1.37%');
  assert.match(send(m).words, /₹272 കൂടുതൽ/);
  const stamp = () => 'x';
  assert.match(goldBox(m, stamp), /₹78,937/);
  assert.match(moneyBoard(m, stamp), /25\.32/);
});
test('falls back to the daily figures, and refuses odd ones', async () => {
  const m = await market(async (u) => { if (u.includes('latest')) return day('2026-12-28', 93); throw new Error('no'); }, null, new Date('2026-12-28T09:00:00Z'));
  assert.equal(m.source, 'currency-api');
  await assert.rejects(market(async (u) => (u.includes('xaus') ? { ...xaus, spot_usd_oz: 3 } : day('2026-12-28', 9000)), null, new Date('2026-12-28T09:00:00Z')));
  assert.equal(fromDaily(day('2026-12-28', 93)).fx.INR, 93);
});
test('the price address answers, or says it cannot', async () => {
  const real = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json(xaus);
    assert.equal((await (await onRequestGet()).json()).fx.INR, 93);
    globalThis.fetch = async () => { throw new Error('down'); };
    assert.equal((await onRequestGet()).status, 503);
  } finally { globalThis.fetch = real; }
});

import { hours, PLACES } from '../scripts/lib/weather.mjs';
import { icon, read, say } from '../static/sky.js';
import { calendarBox } from '../scripts/lib/boxes.mjs';
import { coming, DAYS, istDate, left, on } from '../static/days.js';
import { loadConfig } from '../scripts/lib/store.mjs';

const step = (i, mm = 0) => ({ time: new Date(Date.UTC(2026, 11, 28, i)).toISOString(), data: { instant: { details: { air_temperature: 20 + i, relative_humidity: 60 } }, next_1_hours: { summary: { symbol_code: mm ? 'lightrain' : 'clearsky_day' }, details: { precipitation_amount: mm } } } });
test('weather for the hour, and when rain comes', () => {
  const list = hours({ properties: { timeseries: Array.from({ length: 30 }, (_, i) => step(i, i === 9 ? 1.2 : 0)) } });
  const w = read(list, Date.UTC(2026, 11, 28, 5, 40));
  assert.equal(w.now[1], 25);
  assert.equal(new Date(w.wet).getUTCHours(), 9);
  assert.equal(read(list, Date.UTC(2026, 11, 31)), null);
  assert.equal(say('heavyrainandthunder'), 'ഇടിയോടു കൂടിയ മഴ');
  assert.equal(icon('clearsky_night'), '🌙');
});
test('every district has weather', () => { const ids = PLACES.map((p) => p[0]); for (const d of loadConfig().districts) assert.ok(ids.includes(d.id), d.id); });
test('the calendar knows the day in India and the days to come', () => {
  assert.equal(istDate(new Date('2027-04-14T19:00:00Z')), '2027-04-15');
  assert.equal(on('2027-04-15')[0][1], 'വിഷു');
  assert.equal(coming('2027-09-11')[0][1], 'തിരുവോണം');
  assert.equal(left('2027-01-01', '2026-12-28'), 4);
  assert.deepEqual([...DAYS].sort((a, b) => a[0].localeCompare(b[0])), DAYS);
  assert.match(calendarBox(new Date('2026-12-28T08:00:00Z')), /ധനു 13/);
  assert.match(calendarBox(new Date('2028-02-20T08:00:00Z')), /മഹാശിവരാത്രി†[\s\S]*ഈദുൽ ഫിത്ർ\*[\s\S]*പ്രതീക്ഷിക്കുന്ന/);
  for (const [day, name] of [['2028-09-01', 'തിരുവോണം'], ['2029-08-22', 'തിരുവോണം'], ['2030-09-09', 'തിരുവോണം'], ['2031-08-30', 'തിരുവോണം'], ['2028-04-14', 'വിഷു'], ['2031-04-15', 'വിഷു'], ['2029-04-01', 'ഈസ്റ്റർ'], ['2031-04-13', 'ഈസ്റ്റർ']]) assert.ok(on(day).some((x) => x[1] === name), `${day} ${name}`);
  for (const y of [2028, 2029, 2030, 2031]) assert.equal(DAYS.filter((x) => x[0].startsWith(y)).length, DAYS.filter((x) => x[0].startsWith('2027')).length);
  assert.equal(coming('2031-12-30').length, 4);
});

test('the live boxes do not restyle the stories', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../static/live.css', import.meta.url), 'utf8').replace(/\{[^{}]*\}/g, '{}');
  for (const name of ['side', 'piece', 'lead', 'body', 'meta', 'card', 'more']) assert.doesNotMatch(css, new RegExp(`(^|[},{])\\s*\\.${name}(?![\\w-])`, 'm'), name);
});

test('only a free photo of the player is used, with its credit', async () => {
  const { credited } = await import('../scripts/lib/player.mjs');
  const page = (l, mime = 'image/jpeg') => ({ imageinfo: [{ mime, url: 'https://x/a.jpg', width: 407, height: 577, descriptionurl: 'https://commons.wikimedia.org/wiki/File:A.jpg', extmetadata: { LicenseShortName: { value: l }, Artist: { value: '<b>PMO</b>' } } }] });
  assert.equal(credited(page('CC BY-SA 4.0')).credit, 'PMO');
  assert.equal(credited(page('GODL-India')).w, 407);
  assert.equal(credited(page('CC BY-NC 2.0')), null);
  assert.equal(credited(page('Fair use')), null);
  assert.equal(list[0].bestPage, 'Vaibhav Sooryavanshi');
  const m = { ...list[0], photo: { src: '/photos/player-1.jpg', w: 407, h: 577, page: 'https://commons.wikimedia.org/x', credit: 'PMO', license: 'CC0', licenseUrl: '' } };
  assert.match(cricketBox({ last: m, next: [] }, new Date('2026-12-28')), /player-1\.jpg[\s\S]*66 \(25\)[\s\S]*PMO/);
  const drawn = cricketBox({ last: list[0], next: [] }, new Date('2026-12-28'));
  assert.match(drawn, /class="kit"[\s\S]*SOORYAVANSHI[\s\S]*stumps/);
  assert.doesNotMatch(drawn, /style=/);
  assert.equal(list[0].bestTeam, 'IND');
});

test('styles that load together on the front page never share a bare class name', async () => {
  const { readFileSync } = await import('node:fs');
  const owner = new Map(), shared = new Set();
  const bare = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(/,(?![^(]*\))/)).map((q) => q.trim().match(/^\.([\w-]+)(?:::?[\w-]+(?:\([^)]*\))?)*$/)?.[1]).filter(Boolean);
  for (const f of ['style', 'live', 'daily', 'mypaper', 'play', 'ask', 'ads', 'snap', 'radio']) for (const name of new Set(bare(readFileSync(new URL(`../static/${f}.css`, import.meta.url), 'utf8')))) {
    if (owner.has(name)) shared.add(`${name}: ${owner.get(name)}.css and ${f}.css`); else owner.set(name, f);
  }
  assert.deepEqual([...shared], []);
});

test('a player without a photo gets a shirt of the right side, and a found file shows only that player', async () => {
  const { playerTeam } = await import('../scripts/lib/cricket.mjs'), { showsOnly } = await import('../scripts/lib/player.mjs'), { shirt } = await import('../scripts/lib/shirt.mjs');
  assert.equal(playerTeam('Tumi Sekhukhune (SA)', ['IND', 'SA']), 'SA');
  assert.equal(playerTeam('A Player (Ind)', ['SA', 'IND']), 'IND');
  assert.equal(playerTeam('A Player', ['SA', 'IND']), '');
  assert.match(shirt('Tumi Sekhukhune', 'SA', 'T20I'), /#1b7a49[\s\S]*SEKHUKHUNE/);
  assert.doesNotMatch(shirt('Some <b>', '', 'ODI'), /<b>/i);
  assert.ok(showsOnly('File:Shubman Gill 2023.jpg', 'Shubman Gill'));
  assert.ok(!showsOnly('File:Shubman Gill with Rohit Sharma.jpg', 'Shubman Gill'));
  assert.ok(!showsOnly('File:Indian team 2023.jpg', 'Shubman Gill'));
});
