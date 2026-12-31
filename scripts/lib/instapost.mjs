// Instagram's official publishing (Instagram API with Instagram Login). Never log an address or an answer that holds the token.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';
const API = 'https://graph.instagram.com', DAY = 864e5;
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Instagram's key lasts 60 days and must be exchanged for a new one before that. GitHub can't change its own secret from here,
// so the new key is kept in the repository, locked (AES-256-GCM) with the first one, which only the GitHub secret holds.
const lockKey = (secret) => Buffer.from(hkdfSync('sha256', secret, 'southexpress', 'instagram key', 32));
export function lock(secret, text) {
  const iv = randomBytes(12), x = createCipheriv('aes-256-gcm', lockKey(secret), iv), data = Buffer.concat([x.update(text, 'utf8'), x.final()]);
  return [iv, x.getAuthTag(), data].map((b) => b.toString('base64')).join('.');
}
// null when it was locked with another secret, for instance after a new one was put in.
export function unlock(secret, locked) {
  try { const [iv, seal, data] = locked.split('.').map((x) => Buffer.from(x, 'base64')), x = createDecipheriv('aes-256-gcm', lockKey(secret), iv, { authTagLength: 16 }); x.setAuthTag(seal); return Buffer.concat([x.update(data), x.final()]).toString('utf8'); } catch { return null; }
}

async function call(get, token, path, form) {
  const r = await get(`${API}/${path}`, { method: form ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}` }, ...(form ? { body: new URLSearchParams(form) } : {}), signal: AbortSignal.timeout(60000) }).catch(() => { throw new Error('Instagram did not answer'); });
  const a = await r.json().catch(() => ({}));
  if (!r.ok || a.error) throw new Error(`Instagram refused ${path.split('?')[0].replace(/\d{6,}/g, '#')}: ${r.status} ${String(a.error?.message || '').replaceAll(token, '***').slice(0, 200)}`);
  return a;
}

export async function login({ secret, saved, save, now, name, get = fetch, log = console.log }) {
  const mask = (t) => process.env.GITHUB_ACTIONS && log(`::add-mask::${t}`);
  let token = saved && unlock(secret, saved.key), at = saved?.at, renewed = saved?.renewed, warning;
  if (!token) { token = secret; at = now; renewed = false; save({ at, renewed, key: lock(secret, token) }); }
  mask(token);
  // Weekly; the first one a new secret needs after two days, because its own age is unknown.
  if (now - at > (renewed ? 7 : 2) * DAY) {
    try {
      // Here the token has to stand in the address, so the error must not show it.
      const r = await get(`${API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(60000) }), a = await r.json();
      if (!r.ok || !a.access_token) throw new Error(String(r.status));
      token = a.access_token; mask(token); save({ at: now, renewed: true, key: lock(secret, token) });
    } catch (e) { if (now - at > 21 * DAY) warning = 'The Instagram key could not be renewed for three weeks. It stops working after 60 days.'; log(`Instagram key not renewed (${/^\d+$/.test(e.message) ? e.message : 'no answer'}).`); }
  }
  const me = await call(get, token, 'me?fields=user_id,username');
  // Never post to another account by mistake.
  if (me.username !== name) throw new Error('The key belongs to another Instagram account.');
  return { token, id: me.user_id, get, warning };
}

// Sends one post and returns its number. The first image decides the shape, so all have the same size.
export async function publish({ token, id, get }, post, urls, wait = rest) {
  const ask = (path, form) => call(get, token, path, form);
  const same = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  // If an earlier try went through but the answer was lost, the post is already there.
  const before = async () => (await ask(`${id}/media?fields=id,caption&limit=20`)).data?.find((x) => same(x.caption) === same(post.caption))?.id;
  const there = await before(); if (there) return there;
  for (const url of urls) for (let n = 0; ; n++) {
    const r = await get(url, { method: 'HEAD', headers: { 'user-agent': 'SouthExpressBot/1.0' } }).catch(() => null);
    if (r?.ok && /^image\/jpeg/.test(r.headers.get('content-type') || '')) break;
    if (n === 8) throw new Error('A card is not online on the site.'); await wait(15000);
  }
  const ready = async (box) => {
    for (let n = 0; n < 20; n++) { const s = (await ask(`${box}?fields=status_code`)).status_code; if (s === 'FINISHED') return; if (s === 'ERROR' || s === 'EXPIRED') throw new Error('Instagram could not read a card.'); await wait(6000); }
    throw new Error('Instagram took too long.');
  };
  const boxes = [];
  if (urls.length > 1) for (const image_url of urls) { const b = (await ask(`${id}/media`, { image_url, is_carousel_item: 'true' })).id; await ready(b); boxes.push(b); }
  const all = (await ask(`${id}/media`, urls.length > 1 ? { media_type: 'CAROUSEL', children: boxes.join(','), caption: post.caption } : { image_url: urls[0], caption: post.caption })).id;
  await ready(all);
  try { return (await ask(`${id}/media_publish`, { creation_id: all })).id; } catch (e) { await wait(20000); const late = await before(); if (late) return late; throw e; }
}
