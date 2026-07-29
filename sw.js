/*!
 * PDFMaster Pro — Service Worker
 * Precaches the app shell for offline availability. Navigations use
 * network-first (always fetch the latest page when online). Static
 * assets (JS/CSS/images) use stale-while-revalidate: serve instantly
 * from cache for speed, but always fetch a fresh copy in the
 * background and update the cache for next time — so a cached file
 * can never get permanently stuck out of date the way a pure
 * cache-first strategy can.
 *
 * IMPORTANT: bump CACHE_NAME any time site content changes (it does
 * not need to match any particular version number) — this forces
 * every visitor's browser to discard old cached files immediately
 * instead of waiting on the natural revalidation cycle.
 */
const CACHE_NAME = 'pdfmaster-pro-v2';
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './assets/css/style.css',
  './assets/js/main.js',
  './assets/js/i18n.js',
  './assets/js/tools-index.js',
  './assets/js/pdf-thumbs.js',
  './partials/header.html',
  './partials/footer.html',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Network-first for navigations (HTML pages) so users always get the
  // latest tool page when online, falling back to cache when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((res) => res || caches.match('./index.html')))
    );
    return;
  }

  // Stale-while-revalidate for static assets (CSS/JS/images/fonts/CDN
  // libraries): answer immediately from cache if we have it, but always
  // kick off a network fetch too and store the fresh response for next
  // time — so content updates show up within one reload instead of
  // being stuck behind whatever was cached on the very first visit.
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200 && res.type !== 'opaque') {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
