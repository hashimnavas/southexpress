// Google sign-in without a client secret: Google hands the page a signed note, and this checks the signature.
// Only the account's number is asked for. No name, no email, no picture.
export const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const KEYS = 'https://www.googleapis.com/oauth2/v3/certs';
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const json = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));

export const signInUrl = (clientId, redirect, nonce) => `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: clientId, redirect_uri: redirect, response_type: 'id_token', scope: 'openid', nonce, prompt: 'select_account' })}`;

export async function checkToken(token, { clientId, nonce, now = Date.now(), get = fetch }) {
  if (typeof token !== 'string' || token.length > 4096) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !clientId || !nonce) return null;
  try {
    const head = json(parts[0]), body = json(parts[1]);
    if (head.alg !== 'RS256' || !ISSUERS.includes(body.iss) || body.aud !== clientId || body.nonce !== nonce) return null;
    if (!(body.exp * 1000 > now) || !(body.iat * 1000 < now + 3e5) || !/^\d{5,64}$/.test(body.sub)) return null;
    const { keys } = await (await get(KEYS, { cf: { cacheTtl: 3600, cacheEverything: true } })).json();
    const jwk = keys.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, algorithm, false, ['verify']);
    return await crypto.subtle.verify(algorithm, key, bytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`)) ? body.sub : null;
  } catch { return null; }
}
