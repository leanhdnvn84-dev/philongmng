// An cha service worker. Keeps the app shell and drink photos for a fast start.
// Never caches /api/ (orders, prices, stock) or the admin pages.
const VERSION = 'ancha-v2';
const SHELL = ['/', '/index.html', '/css/app.css', '/js/customer.js', '/js/api.js', '/js/config.js', '/icons/logo-mark.webp', '/manifest.webmanifest'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin') || url.pathname.startsWith('/cdn-cgi/')) return;
  if (url.pathname.startsWith('/media/') || url.pathname.startsWith('/icons/')) {
    // photos: cache first, refresh in the background
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // pages, CSS, JS: network first so updates show at once; fall back to the cached copy offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) caches.open(VERSION).then((c) => c.put(e.request, r.clone())); return r; })
    .catch(() => caches.match(e.request).then((hit) => hit || caches.match('/index.html'))));
});
