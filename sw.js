/* This template is filled with the exact production files by scripts/build-sw.mjs. */
const CACHE = 'peculiar-casebook-bdce881f0a6cf9e8';
const FILES = ["./","./THIRD_PARTY_NOTICES.txt","./adventure.html","./art-direction.png","./assets/Ink-BvB1avUi.css","./assets/Ink-DSKFg-o5.js","./assets/Paperwood-CCs2dmfm.css","./assets/Paperwood-qGMLPnuc.js","./assets/PipGame-BzcaShCC.js","./assets/PipGame-DgnvZ4mN.css","./assets/index-4O-2LHlo.js","./assets/index-Be87GDs7.css","./assets/tree-pine-qcAhZqbz.js","./ember.html","./fonts/DM-Sans-OFL.txt","./fonts/Libre-Baskerville-OFL.txt","./fonts/dm-sans-400-normal.ttf","./fonts/dm-sans-500-normal.ttf","./fonts/dm-sans-600-normal.ttf","./fonts/dm-sans-700-normal.ttf","./fonts/libre-baskerville-400-italic.ttf","./fonts/libre-baskerville-400-normal.ttf","./fonts/libre-baskerville-700-normal.ttf","./icon-192.png","./icon-512.png","./icon.svg","./index.html","./ink.html","./install/index.html","./manifest.webmanifest","./pip.html","./play.html","./sail.html","./scene-dock.png","./scene-lighthouse.png","./star.html","./town-art.png","./wood.html"];
const BASE = new URL('./', self.location.href);
const absolute = file => new URL(file, BASE).href;
const urls = FILES.map(absolute);
const allowed = new Set(urls);
const shell = new Set(["./","./adventure.html","./ember.html","./index.html","./ink.html","./pip.html","./play.html","./sail.html","./star.html","./wood.html"].map(absolute));
const entry = "./assets/index-4O-2LHlo.js";
const INDEX = absolute('index.html');

// Fetch the authenticated home page once. The build identifies identical entry
// pages, which some hosts redirect to extensionless URLs.
async function download(cache, missing) {
  const options = { cache: 'reload', credentials: 'same-origin', redirect: 'error' };
  const html = missing.filter(url => shell.has(url));
  if (html.length) {
    const response = await fetch(BASE.href, options);
    if (response.status !== 200 || !(await response.clone().text()).includes('src="' + entry + '"')) {
      throw new Error('Game page unavailable');
    }
    await Promise.all(html.map(url => cache.put(url, response.clone())));
  }
  await Promise.all(missing.filter(url => !shell.has(url)).map(async url => {
    const response = await fetch(url, options);
    const type = response.headers.get('Content-Type') || '';
    // A sign-in form must never take the place of a script, font or image.
    if (response.status !== 200 || (/text\/html/i.test(type) && !url.endsWith('.html'))) {
      throw new Error('Offline download failed');
    }
    await cache.put(url, response);
  }));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await download(cache, urls);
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
self.addEventListener('message', event => {
  if (event.data !== 'casebook-status' || !event.ports[0]) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const stored = new Set((await cache.keys()).map(request => request.url));
      const missing = urls.filter(url => !stored.has(url));
      if (missing.length) await download(cache, missing);
      event.ports[0].postMessage({ready:true});
    } catch {
      event.ports[0].postMessage({ready:false});
    }
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== BASE.origin) return;
  const key = new URL(url.pathname, BASE.origin).href;
  if (!allowed.has(key) || (url.search && !shell.has(key))) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    if (cached) return cached;
    if (shell.has(key)) {
      const alternate = await cache.match(INDEX) || await cache.match(BASE.href);
      if (alternate) return alternate;
    }
    try {
      await download(cache, [key]);
      const restored = await cache.match(key);
      if (restored) return restored;
    } catch {
      // The network may now require a new family code. Show it without caching it.
    }
    return fetch(request).catch(() => new Response('Connect to Wi-Fi and open Casebook again.', {status:503}));
  })());
});
