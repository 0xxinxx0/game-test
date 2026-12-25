/* Orbital Survivor PWA offline cache. Bump CACHE_NAME when publishing a new game build. */
const CACHE_NAME = 'orbital-survivor-shell-v1-0-4';
const SCOPE_URL = self.registration.scope;
const SHELL_FILES = [
  new URL('./', SCOPE_URL).href,
  new URL('./index.html', SCOPE_URL).href,
  new URL('./manifest.webmanifest', SCOPE_URL).href,
  new URL('./icons/icon-192.png', SCOPE_URL).href,
  new URL('./icons/icon-180.png', SCOPE_URL).href,
  new URL('./icons/icon-512.png', SCOPE_URL).href,
  new URL('./icons/icon-maskable-512.png', SCOPE_URL).href
];
const INDEX_URL = new URL('./index.html', SCOPE_URL).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(SHELL_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('orbital-survivor-shell-') && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone()).catch(() => {});
          cache.put(INDEX_URL, response.clone()).catch(() => {});
        }
        return response;
      } catch (error) {
        return (await cache.match(request)) || (await cache.match(INDEX_URL)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
      return response;
    } catch (error) {
      return cached || Response.error();
    }
  })());
});
