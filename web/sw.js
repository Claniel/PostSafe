// PostSafe service worker: saves the app on this device so it works offline.
// It only stores PostSafe's own files. It never sees or stores your photos.

const PREFIX = 'postsafe-';

async function precache(client) {
  const manifest = await fetch('precache.json', { cache: 'no-store' }).then((r) => r.json());
  const name = PREFIX + manifest.version;
  const cache = await caches.open(name);
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const scope = new URL(self.registration.scope).pathname;
  for (const file of manifest.files) {
    const path = scope + file;
    if (have.has(path)) continue;
    const res = await fetch(file, { cache: 'no-cache' });
    if (res.ok) await cache.put(file, res);
  }
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== name) await caches.delete(key);
  client?.postMessage({ type: 'postsafe-offline-ready', version: manifest.version });
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('message', (e) => {
  if (e.data?.type === 'postsafe-status') e.waitUntil(precache(e.source).catch(() => {}));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/precache.json');
  if (isPage) {
    // Pages: try the network first so updates arrive, fall back to the saved copy offline.
    e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
    return;
  }
  // Everything else: use the saved copy, otherwise download it.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});
