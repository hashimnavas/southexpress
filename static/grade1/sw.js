// Keeps the whole game on the tablet, so that it also works without internet. The build fills in the version and the files.
const VERSION = '__VERSION__', FILES = [/* files */], NAME = `grade1-${VERSION}`, HOME = '/grade1/';
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const box = await caches.open(NAME);
  for (let i = 0; i < FILES.length; i += 8) await Promise.all(FILES.slice(i, i + 8).map(async (f) => {
    const url = new URL(f, self.location).pathname, r = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
    // Only the game itself is kept, never the lock.
    if (!r.ok || r.headers.get('x-open') !== '1') throw new Error(`${url}: ${r.status}`);
    await box.put(url, r);
  }));
  // A new version waits until the game is opened the next time.
  if (!self.registration.active) await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('grade1-') && k !== NAME) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME) || u.pathname.startsWith(`${HOME}lock`)) return;
  e.respondWith((async () => (await (await caches.open(NAME)).match(u.pathname)) || fetch(e.request))());
});
