const cacheName = 'ceylon-diary-offline-20261224-1';
const home = new URL('./', self.registration.scope).href;

async function storePage(cache, response) {
  if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
    const markup = await response.clone().text();
    if (markup.includes('data-offline-revision="20261224-1"')) await cache.put(home, response.clone());
  }
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await storePage(cache, await fetch(home, {cache: 'reload'}));
    if (!await cache.match(home)) throw new Error('The matching offline page is not published yet');
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('ceylon-diary-offline-') && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.mode !== 'navigate' || request.method !== 'GET' || ![home, home + 'index.html'].includes(url.origin + url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request, {signal: AbortSignal.timeout(3500)});
      if (response.ok) return await storePage(cache, response);
    } catch {}
    return await cache.match(home) || new Response('请先联网下载离线行程。', {status: 503, headers: {'Content-Type': 'text/plain;charset=utf-8'}});
  })());
});
