// Reads the feeds, has Gemini write short Malayalam stories, and saves them in content/posts.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { get, parsePage, readSource } from './lib/feeds.mjs';
import { similarity } from './lib/text.mjs';
import { askNow, balance, BRIEF_RULES, briefPrompt, briefSchema, checkBrief, checkMore, dedupe, readHeadlines, toBrief } from './lib/headlines.mjs';
import { continues, join as joinStory, matcher, SAME, shared } from './lib/events.mjs';
import { keepLocal } from './lib/local.mjs';
import { createWriter, QuotaError, withNewModels } from './lib/writer.mjs';
import { verify } from './lib/guard.mjs';
import { photoOf, toRelease } from './lib/releases.mjs';
import { checkedPhoto, knownTopic, topicRule } from './lib/photos.mjs';
import { loadConfig, loadFolder, readJson, ROOT, writeJson } from './lib/store.mjs';

const dry = process.argv.includes('--dry');
const config = loadConfig();
const settings = readJson(join(ROOT, 'sources.json'));
const key = process.env.GEMINI_API_KEY;
const statePath = join(ROOT, 'content/state.json');
const state = readJson(statePath, { seen: {} });
const now = Date.now();
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

let last = 0, requests = 0;
const wait = async () => {
  requests++;
  const pause = last + settings.secondsBetweenRequests * 1000 - Date.now();
  if (pause > 0) await new Promise((r) => setTimeout(r, pause));
  last = Date.now();
};

const recent = loadFolder(join(ROOT, 'content/posts')).filter((p) => now - Date.parse(p.date) < 8 * 864e5);
const known = recent.map((p) => p.sourceTitle).filter(Boolean);

const usedPhotos = new Set(recent.map((p) => p.photo?.title).filter(Boolean));
const checked = readJson(join(ROOT, 'content/checked-photos.json'), []);
const stock = readJson(join(ROOT, 'content/stock-photos.json'), {});
const photoFor = (story) => checkedPhoto(story, checked, usedPhotos);

// Government releases go online in full and need no AI. A release that the government changes later is changed here too.
let releases = 0;
async function releasePhoto(shot, id) {
  try {
    const r = await fetch(shot.url, { headers: { 'user-agent': process.env.SITE_UA || 'NewsSiteBuilder/1.0' }, signal: AbortSignal.timeout(25000) });
    const data = Buffer.from(await r.arrayBuffer());
    if (!r.ok || data.length > 1e6 || data.readUInt16BE(0) !== 0xffd8) throw new Error(`HTTP ${r.status}, ${data.length} bytes`);
    writeFileSync(join(ROOT, 'static/photos', `prd-${id}.jpg`), data);
    return { image: `/photos/prd-${id}.jpg`, imageWidth: shot.w, imageHeight: shot.h, photoBy: 'പി.ആർ.ഡി, കേരള സർക്കാർ' };
  } catch (e) { console.log(`  photo of release ${id}: ${e.message}`); return null; } // the next run tries again
}
async function saveReleases(source, items) {
  const rest = [];
  for (const i of items) if (await saveRelease(source, i)) rest.push(i);
  return rest;
}
// True when the item is left to the AI writer.
async function saveRelease(source, i) {
  if (!i.date || now - Date.parse(i.date) > source.days * 864e5) return false;
  const id = hash(i.url), date = Date.parse(i.date) > now ? new Date(now).toISOString() : i.date;
  const old = recent.find((p) => p.id === id), slug = old?.slug || `${date.slice(0, 10).replaceAll('-', '')}-${id.slice(0, 8)}`;
  if ((config.removed || []).includes(slug) || old?.corrected) return false;
  const story = toRelease({ ...i, date: old?.date || date }, { id, slug, source });
  if (!story) return true;
  const shot = photoOf(i);
  if (old?.release && old.title === story.title && old.body.join('\n') === story.body.join('\n') && (old.image || !shot)) return false;
  if (dry) { console.log(`  [dry] release ${story.section}/${story.district || '-'} ${story.importance}: ${story.title}`); return false; }
  const got = old?.image ? { image: old.image, imageWidth: old.imageWidth, imageHeight: old.imageHeight, photoBy: old.photoBy } : shot && await releasePhoto(shot, id);
  if (got) Object.assign(story, got); else story.photo = old?.photo || photoFor(story);
  writeJson(join(ROOT, 'content/posts', story.date.slice(0, 7), `${slug}.json`), story);
  state.seen[id] = { at: new Date(now).toISOString(), done: true, tries: 1 };
  if (old) recent.splice(recent.indexOf(old), 1);
  recent.push(story); known.push(story.sourceTitle);
  releases++;
  return false;
}

const queues = [];
let working = 0;
for (const source of settings.sources) {
  try {
    let items = await readSource(source);
    working++;
    if (source.full) items = await saveReleases(source, items);
    const fresh = items.filter((i) => !(state.seen[hash(i.url)]?.done) && (!i.date || now - Date.parse(i.date) < settings.maxAgeHours * 3600e3));
    console.log(`${source.id}: ${items.length} items, ${fresh.length} new`);
    queues.push(fresh.map((i) => ({ ...i, source, section: source.section, sourceName: source.name })));
  } catch (e) {
    console.log(`${source.id}: not reachable (${e.cause?.code || e.message})`);
  }
}

// One from each source in turn, so no single source fills the run.
const queue = [];
while (queues.some((q) => q.length)) for (const q of queues) if (q.length) queue.push(q.shift());

const writer = key && createWriter({ key, models: await withNewModels(settings.models, key), config, wait, extra: topicRule(stock) });
if (!key && !dry) console.log('GEMINI_API_KEY is not set, so no stories were written.');
let written = 0, joined = 0, asked = 0;
const titles = recent.map((p) => p.title);
const used = new Set();

// Headlines first: they carry the day's biggest news and cost one request.
const headlinesPath = join(ROOT, 'content/headlines.json');
try {
  const h = settings.headlines;
  const old = readJson(headlinesPath, { items: [] }), before = old.items;
  const { files, items } = await readHeadlines({ ...h, hours: before.length ? Math.min(8, Math.max(h.hours, (now - (Date.parse(state.briefsAt) || now)) / 36e5 + 0.5)) : h.firstRunHours }, now);
  if (!files) throw new Error('no files');
  working++;
  const malayalam = items.filter((i) => i.ml);
  const keep = dedupe([...malayalam, ...before].filter((i, n, all) => now - Date.parse(i.at) < 2 * 864e5 && all.findIndex((x) => x.url === i.url) === n), h.keep).map(({ title, url, site, at }) => ({ title, url, site, at }));
  console.log(`headlines: ${items.length} from ${files} files, ${malayalam.length} in Malayalam, ${keep.length} kept`);
  if (!dry) writeJson(headlinesPath, { at: new Date(now).toISOString(), items: keep, local: keepLocal([...malayalam, ...before], old.local || [], now) });

  // Kerala first, then the Gulf, sport, India and the world, within what one request holds well.
  const gulf = new Set(h.sites.gulf), sport = new Set(h.sites.sport), world = new Set(h.sites.world);
  const isKerala = (i) => i.ml || /kerala|keralam|kochi|thiruvananthapuram|kozhikode|malayal|sabarimala/i.test(i.title);
  const isCapital = (i) => /തിരുവനന്തപുര|thiruvananthapuram|trivandrum/i.test(i.title);
  // Older Kerala headlines stay in: the second site often reports an event some hours later.
  const older = before.filter((i) => now - Date.parse(i.at) < 10 * 36e5 && !items.some((x) => x.url === i.url)).map((i) => ({ ...i, ml: /[\u0d00-\u0d7f]{3}/.test(i.title), places: [] })).filter(isKerala);
  const pick = [...items.filter(isCapital).slice(0, 30), ...items.filter(isKerala).slice(0, 80), ...older.slice(0, 40), ...items.filter((i) => gulf.has(i.site)).slice(0, 35), ...items.filter((i) => sport.has(i.site)).slice(0, 15), ...shared(items.filter((i) => world.has(i.site)).slice(0, 90), 25), ...shared(items.filter((i) => i.places.includes('IN')).slice(0, 160), 50)]
    .filter((i, n, all) => all.indexOf(i) === n && !state.seen[hash(i.url)]);
  console.log(`headlines for briefs: ${pick.length}`);
  if (dry) for (const i of pick.slice(0, 8)) console.log(`  [dry] ${i.site}: ${i.title}`);
  if (writer && !dry && !askNow(now, state.briefsAt)) console.log(`briefs: the last ones are from ${state.briefsAt}, so no AI request this time`);
  else if (writer && pick.length > 1) {
    const published = [...recent].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60), alike = matcher(recent);
    const { answer, rejected } = await writer.request({ rules: `${BRIEF_RULES}\n${topicRule(stock)}`, think: 'low', shape: briefSchema(config), prompt: briefPrompt(pick, published.map((p) => p.title), h.maxBriefs) }, (a) => (Array.isArray(a) ? null : 'not a list'));
    if (rejected) console.log(`  briefs rejected: ${rejected}`);
    const olds = new Map(), checkedDrafts = (answer || []).slice(0, h.maxBriefs).filter((b) => {
      const problem = checkBrief(b, pick, config);
      const extra = !problem && checkMore(b, pick, config);
      if (extra) { if (b.more) console.log(`  longer part left out: ${extra}`); b.more = ''; }
      if (problem) console.log(`  brief dropped: ${problem}`);
      if (!problem) olds.set(b, continues({ ...toBrief(b, pick) }, published[b.update - 1], recent, alike, now));
      return !problem;
    });
    const drafts = balance(checkedDrafts, (b) => olds.get(b));
    for (const b of checkedDrafts) if (!drafts.includes(b)) console.log(`  brief left out, enough from ${b.section}: ${b.title}`);
    // A second look by the model, with only the headlines each brief is made from.
    // The longer part of a big story is checked by itself, so a mistake there does not cost the whole story.
    const long = drafts.filter((b) => b.more), of = (b) => [...new Set(b.ids)].map((i) => pick[i - 1]?.title).filter(Boolean).join('\n');
    const answers = await verify([...drafts.map((b) => ({ text: `${b.title}\n${b.text}`, source: of(b) })), ...long.map((b) => ({ text: `${b.title}\n${b.more}`, source: of(b) }))], writer.request);
    if (answer) state.briefsAt = new Date(now).toISOString(); // only now: when the check fails for lack of a free model, the next run tries again
    const doubts = answers.slice(0, drafts.length), fresh = [];
    long.forEach((b, n) => { const doubt = answers[drafts.length + n]; if (doubt) { console.log(`  longer part left out: ${b.title} (${doubt})`); b.more = ''; } });
    for (const [n, b] of drafts.entries()) {
      if (doubts[n]) { console.log(`  brief dropped by the second check: ${b.title} (${doubts[n]})`); continue; }
      const { title, summary, more, links, urls } = toBrief(b, pick);
      const date = new Date(now).toISOString(), old = olds.get(b);
      if (old) {
        // The same words again are no news. Two updates of one story in the same run count once.
        if (old.date !== date && similarity(old.summary, summary) < 0.6) {
          const story = joinStory(old, { title, summary, more, links, importance: Math.min(5, Math.max(1, Number(b.importance) || 2)) }, date);
          writeJson(join(ROOT, 'content/posts', story.first.slice(0, 7), `${old.slug}.json`), story);
          Object.assign(old, story); joined++;
          console.log(`  joined to "${old.earlier[0].text[0].slice(0, 60)}": ${title}`);
        }
        for (const u of urls) state.seen[hash(u)] = { at: date, done: true, tries: 1 };
        continue;
      }
      if (titles.some((t) => similarity(t, title) > 0.5) || fresh.some((f) => alike(f, { title, summary, links }) >= SAME)) continue;
      fresh.push({ title, summary, links });
      const id = hash(urls[0]);
      const slug = `${date.slice(0, 10).replaceAll('-', '')}-${id.slice(0, 8)}`;
      writeJson(join(ROOT, 'content/posts', date.slice(0, 7), `${slug}.json`), { id, slug, ai: true, brief: true, title, summary, body: [summary, ...more], section: b.section, district: b.district !== 'none' ? b.district : undefined, importance: Math.min(5, Math.max(1, Number(b.importance) || 2)), date, links, topic: knownTopic(b.topic, stock), photo: photoFor({ title, summary, district: b.district }) });
      for (const u of urls) state.seen[hash(u)] = { at: date, done: true, tries: 1 };
      titles.push(title);
      written++;
    }
  }
} catch (e) { console.log(`headlines: ${e instanceof QuotaError ? 'Gemini is busy or its free limit is used up; the next run tries again' : e.message}`); }


for (const item of queue) {
  if ((!writer && !dry) || asked >= settings.maxPerRun) break;
  const id = hash(item.url);
  if (used.has(id)) continue;
  used.add(id);
  const mark = (done) => { state.seen[id] = { at: new Date(now).toISOString(), done, tries: (state.seen[id]?.tries || 0) + 1 }; if (state.seen[id].tries >= 3) state.seen[id].done = true; };
  if (known.some((t) => similarity(t, item.title) > 0.55)) { mark(true); continue; }
  if (item.source.page) {
    try {
      const page = parsePage(await get(item.url), item.source.page);
      if (page.text.length > item.text.length) item.text = page.text;
      item.date ||= page.date;
    } catch (e) { console.log(`  page not read: ${item.url} (${e.message})`); mark(false); continue; }
  }
  if (item.date && now - Date.parse(item.date) > settings.maxAgeHours * 3600e3) { mark(true); continue; }
  if (item.text.length < 250) { mark(true); continue; }
  asked++;
  if (dry) { console.log(`  [dry] ${item.source.id} ${item.date} ${item.text.length} chars: ${item.title}`); continue; }
  let story;
  try {
    story = await writer.write(item);
    if (!story.skip && !story.rejected) {
      const [doubt] = await verify([{ text: [story.title, story.summary, ...story.body].join('\n'), source: `${item.title}\n${item.text.slice(0, 9000)}` }], writer.request);
      if (doubt) story = { rejected: `second check: ${doubt}` };
    }
  } catch (e) {
    console.log(`Stopped writing: ${e instanceof QuotaError ? 'Gemini is busy or its free limit is used up; the next run tries again' : e.message}`);
    if (!(e instanceof QuotaError)) process.exitCode = 1;
    break;
  }
  if (story.skip) { mark(true); continue; }
  if (story.rejected) { console.log(`  rejected: ${item.title} (${story.rejected})`); mark(false); continue; }
  // Some feeds give a day with no time; a story is never dated in the future.
  const midnight = item.date && /T(00:00|20:00|18:30):00/.test(item.date);
  const date = !item.date || midnight || Date.parse(item.date) > now ? new Date(now).toISOString() : item.date;
  const slug = `${date.slice(0, 10).replaceAll('-', '')}-${id.slice(0, 8)}`;
  const district = story.district !== 'none' ? story.district : undefined;
  writeJson(join(ROOT, 'content/posts', date.slice(0, 7), `${slug}.json`), {
    id, slug, ai: true, title: story.title, summary: story.summary, body: story.body,
    section: item.district && story.section === 'kerala' ? 'districts' : story.section, district: item.district || district,
    importance: Math.min(5, Math.max(1, Number(story.importance) || 2)), date, source: { name: item.sourceName, url: item.url }, sourceTitle: item.title, topic: knownTopic(story.topic, stock), photo: photoFor({ title: story.title, summary: story.summary, district: item.district || district }),
  });
  known.push(item.title);
  mark(true);
  written++;
}

for (const [k, v] of Object.entries(state.seen)) if (now - Date.parse(v.at) > 45 * 864e5) delete state.seen[k];
if (!dry) writeJson(statePath, state);
console.log(`Done. ${working} of ${settings.sources.length + 1} sources reachable, ${releases} government releases, ${written} stories written, ${joined} joined to earlier ones, ${requests} AI requests.`);
if (!working) process.exitCode = 1;
