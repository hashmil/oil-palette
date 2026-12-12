// Offline support. Online: always fetch fresh and keep a copy. Offline: use the copy.
const CACHE = 'paint-colours';
const FILES = ['/', 'app.css', 'manifest.webmanifest', 'js/spectral-3.0.0.min.js', 'js/tubes.js', 'js/paintings.js', 'js/scene.js', 'js/soft.js', 'js/render-webgl.js', 'js/app.js', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('/'))));
});
