/* This template is filled with the exact production files by scripts/build-sw.mjs. */
const CACHE = 'peculiar-casebook-__BUILD_ID__';
const FILES = __PRECACHE_FILES__;
const BASE = new URL('./', self.location.href);
const urls = FILES.map(file => new URL(file, BASE).href);
const allowed = new Set(urls);
const INDEX = new URL('index.html', BASE).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Never preserve a login page or a redirected response as a game asset.
    await Promise.all(urls.map(async url => {
      const response = await fetch(url, { cache: 'reload', credentials: 'same-origin', redirect: 'error' });
      if (!response.ok || response.type === 'opaque' || response.redirected) throw new Error('Offline download failed');
      await cache.put(url, response);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('peculiar-casebook-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== BASE.origin) return;
  const isHome = request.mode === 'navigate' && (url.pathname === BASE.pathname || url.href.split('?')[0] === INDEX);
  const key = new URL(url.pathname, BASE.origin).href;
  if (!isHome && (!allowed.has(key) || url.search)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Versioned app files and the matching HTML stay together until a new worker is installed.
    const cached = await cache.match(isHome ? INDEX : key);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && !response.redirected && response.type !== 'opaque' && new URL(response.url).origin === BASE.origin) {
        await cache.put(isHome ? INDEX : key, response.clone());
      }
      return response;
    } catch (error) {
      if (isHome) {
        const fallback = await cache.match(INDEX);
        if (fallback) return fallback;
      }
      return new Response('This part of the casebook has not downloaded yet. Open the game online once.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
