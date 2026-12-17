/* يومي — service worker
   The document is network-first, so a new deploy shows up on the next open.
   Everything else is cache-first, because the corpus, the font, the icons and
   the audio change rarely. Offline is the fallback, never the default. */
const CACHE = 'yomi-r2';
const ASSETS = [
  './manifest.webmanifest', './favicon.svg',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png',
  './adhkar.json', './amal.json', './qmap.json',
  './ScheherazadeNew-Regular.woff2', './adhan.ogg'
];
const DOC = './index.html';

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS.concat([DOC, './'])))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // the document: network first, cache only when the network fails
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(DOC, copy));
          }
          return res;
        })
        .catch(() => caches.match(DOC, { ignoreSearch: true }).then(hit => hit || caches.match('./')))
    );
    return;
  }

  // everything else: cache first, refreshed in the background
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
