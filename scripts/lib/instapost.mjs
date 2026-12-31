// Instagram's official publishing (Instagram API with Unified Login). Never log an address or an answer that holds the key.
const API = 'https://graph.facebook.com/v26.0', DAY = 864e5;
const rest = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function call(get, token, path, form) {
  const r = await get(`${API}/${path}`, { method: form ? 'POST' : 'GET', headers: { authorization: `Bearer ${token}` }, ...(form ? { body: new URLSearchParams(form) } : {}), signal: AbortSignal.timeout(60000) }).catch(() => { throw new Error('Instagram did not answer'); });
  const a = await r.json().catch(() => ({}));
  if (!r.ok || a.error) throw new Error(`Instagram refused ${path.split('?')[0].replace(/\d{6,}/g, '#')}: ${r.status} ${String(a.error?.message || '').replaceAll(token, '***').slice(0, 200)}`);
  return a;
}

// The key is made not to expire. If Meta ever gives it an end, the owner hears of it two weeks before.
export async function login({ secret, name, now, get = fetch }) {
  const token = secret.trim(), list = (await call(get, token, 'me/assigned_instagram_accounts?fields=id,username')).data || [];
  // Never post to another account by mistake.
  const me = list.find((x) => x.username === name);
  if (!me) throw new Error('The key does not belong to the paper\'s Instagram account.');
  const about = (await call(get, token, `debug_token?input_token=${encodeURIComponent(token)}`).catch(() => ({}))).data;
  const ends = Math.min(...[about?.expires_at, about?.data_access_expires_at].filter((x) => x > 0)) * 1000;
  return { token, id: me.id, get, ends, known: !!about, warning: ends < now + 14 * DAY ? `The Instagram key ends on ${new Date(ends).toISOString().slice(0, 10)}. Make a new one.` : undefined };
}

// Tries everything but publishing: an unpublished card is seen by nobody and Instagram drops it after a day.
export async function check({ token, id, get }, image_url, wait = rest) {
  const used = (await call(get, token, `${id}/content_publishing_limit?fields=quota_usage,config`)).data?.[0];
  await call(get, token, `${id}/media?fields=id,caption&limit=1`);
  const box = (await call(get, token, `${id}/media`, { image_url, is_carousel_item: 'true' })).id;
  for (let n = 0; n < 15; n++) { const s = (await call(get, token, `${box}?fields=status_code`)).status_code; if (s === 'FINISHED') return `ready, ${used?.quota_usage ?? '?'} of ${used?.config?.quota_total ?? '?'} posts used today`; if (s !== 'IN_PROGRESS') break; await wait(4000); }
  throw new Error('Instagram could not read a picture from the site.');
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
