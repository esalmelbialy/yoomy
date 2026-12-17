const CACHE = 'yomi-v13';
const BASE = new URL('./', self.location).href;
const ASSETS = [BASE, BASE+'index.html', BASE+'adhkar.json', BASE+'amal.json', BASE+'qmap.json', BASE+'ScheherazadeNew-Regular.woff2', BASE+'manifest.webmanifest', BASE+'icon-192.png', BASE+'icon-512.png', BASE+'icon-maskable-512.png', BASE+'adhan.ogg', BASE+'tone1.ogg', BASE+'tone2.ogg', BASE+'tone3.ogg', BASE+'tone4.ogg', BASE+'tone5.ogg'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((resp) => {
          const copy = resp.clone();
          caches.open(CACHE).then((c) => c.put(BASE + 'index.html', copy)).catch(() => {});
          return resp;
        })
        .catch(() => caches.match(BASE + 'index.html').then((hit) => hit || caches.match(BASE)))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((resp) => {
        const copy = resp.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return resp;
      });
    })
  );
});
