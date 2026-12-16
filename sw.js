/* شيتا CHEETAH — service worker للواجهة بتاعة الزباين بس.
   مفيش أي حاجة خاصة هنا: صفحات الطلبات وبيانات الطلبات مش بتتخزن. */
var CACHE = 'cheetah-customer-v1';
var ASSETS = [
  './',
  './index.html',
  './style.css?v=20261216e',
  './menu.json',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ASSETS.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                  // POST الطلبات يروح للنت مباشرة
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;    // الخطوط و script.google.com وخرايط جوجل: مفيش تخزين
  if (/\/orders\.html$/.test(url.pathname)) return;   // شاشة الطلبات: نت بس، ممنوع تتخزن

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) { return hit || caches.match('./index.html'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
