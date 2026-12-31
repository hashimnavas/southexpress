// Instagram, without Claude: "npm run insta" chooses a post and draws its cards before the build,
// "npm run insta post" sends it with Instagram's own publishing tool once the site is online, "npm run insta check" tries the connection without publishing. README "Instagram".
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { cardPage, cardsOf, makePost, slotNow } from './lib/insta.mjs';
import { check, login, publish } from './lib/instapost.mjs';
import { stockFor } from './lib/photos.mjs';
import { loadConfig, loadFolder, readJson, ROOT, writeJson } from './lib/store.mjs';

const c = loadConfig(), content = join(ROOT, 'content'), FILE = join(content, 'insta.json'), OUT = join(ROOT, '.insta');
const file = readJson(FILE, { posts: [] }), now = Date.now();
const KEEP = 4; // posts on the page for Instagram visitors
const secret = process.env.INSTAGRAM_TOKEN, name = c.instagram.split('/').filter(Boolean).at(-1);
if (process.argv[2] === 'check') {
  if (!secret) throw new Error('The secret INSTAGRAM_TOKEN is missing.');
  const account = await login({ secret, name, now });
  console.log(`Key: ${!account.known ? 'end unknown' : account.ends < Infinity ? `ends ${new Date(account.ends).toISOString().slice(0, 10)}` : 'does not end'}`);
  console.log(`Instagram: ${await check(account, `${c.url}/table/wood.jpg`)}. Nothing was published.`);
  process.exit();
}
if (c.instagramPosts !== true) { console.log('Instagram posts are switched off (instagramPosts in config.json).'); process.exit(); }

async function draw(post) {
  const files = [];
  for (const [i, card] of cardsOf(post).entries()) {
    const html = join(OUT, 'card.html'), jpg = join(OUT, `${post.id}-${i + 1}.jpg`);
    writeFileSync(html, cardPage(card, `${pathToFileURL(join(ROOT, 'static'))}/`, i));
    await promisify(execFile)(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1080,1350', '--virtual-time-budget=5000', `--screenshot=${jpg}`, pathToFileURL(html).href], { timeout: 60000 });
    const b = readFileSync(jpg);
    if (b[0] !== 0xff || b[1] !== 0xd8 || b.length < 40000) throw new Error('a card is not a complete JPEG');
    files.push(jpg);
  }
  rmSync(join(OUT, 'card.html'), { force: true });
  return files.length;
}

if (process.argv[2] !== 'post') {
  rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
  const slot = slotNow(now, c.instagramFullFrom), posts = loadFolder(join(content, 'posts')), stock = readJson(join(content, 'stock-photos.json'), {});
  const post = slot && makePost(slot, { now, posts, daily: readJson(join(content, 'daily.json'), null), places: readJson(join(content, 'places.json'), []),
    districts: Object.fromEntries(c.districts.map((d) => [d.id, d.name])), used: file.posts.slice(0, 9).filter((p) => p.kind === 'story').map((p) => p.stories[0].slug),
    // Photos with "image" are the government's or the editor's own; those stay on the site.
    picture: (p, seen) => (p.photo?.src && existsSync(join(ROOT, 'static', p.photo.src)) && !seen.has(p.photo.src) ? p.photo : stockFor(p, stock, seen)) });
  if (post && !file.posts.some((p) => p.id === post.id)) file.posts.unshift({ ...post, at: now });
  // Cards are drawn at each update, because nothing but the site keeps them. A post that can't be drawn is left out.
  const good = [];
  for (const p of file.posts.slice(0, 12)) {
    if (good.length >= KEEP) { good.push(p); continue; }
    try { good.push({ ...p, cards: await draw(p) }); } catch (e) { console.warn(`::warning::Instagram card ${p.id}: ${e.message.split('\n')[0]}`); if (p.sent) good.push(p); }
  }
  writeJson(FILE, { posts: good });
  console.log(`Instagram: ${post ? post.id : 'no post at this hour'}`);
} else {
  // Only a post of this update or the last one: an old one is not sent late.
  const post = file.posts.find((p) => !p.sent && p.cards && now - p.at < 4 * 36e5);
  const gone = post?.stories?.some((s) => !existsSync(join(content, 'posts', `${s.slug.slice(0, 4)}-${s.slug.slice(4, 6)}`, `${s.slug}.json`)));
  if (!secret) { console.log('Instagram is not connected yet (secret INSTAGRAM_TOKEN).'); process.exit(); }
  const account = await login({ secret, name, now });
  if (!post || gone) console.log('Instagram: nothing to send.');
  else {
    post.sent = await publish(account, post, Array.from({ length: post.cards }, (_, i) => `${c.url}/insta/${post.id}-${i + 1}.jpg`));
    writeJson(FILE, file);
    console.log(`Instagram: ${post.id} is online.`);
  }
  if (account.warning) { console.error(account.warning); process.exitCode = 1; }
}
