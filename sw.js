/* Service worker: hanya untuk ASET statis. Panggilan ke server Apps Script TIDAK pernah di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'kas-rw08-1.0.4', ASET = ['./', 'index.html', 'css/style.css?v=1.0.4', 'js/config.js?v=1.0.4', 'js/ikon.js?v=1.0.4', 'js/api.js?v=1.0.4', 'js/ui.js?v=1.0.4', 'js/app.js?v=1.0.4', 'js/halaman.js?v=1.0.4', 'js/halaman2.js?v=1.0.4', 'img/icon-192.png', 'img/icon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;            // font Google & API: langsung ke jaringan
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(function () { return caches.match('index.html'); })); return; }
  e.respondWith(caches.match(r).then(function (hit) {
    var net = fetch(r).then(function (res) { if (res.ok) { var s = res.clone(); caches.open(VERSI).then(function (c) { c.put(r, s); }); } return res; }).catch(function () { return hit; });
    return hit || net;                                                       // cache dulu, segarkan di latar
  }));
});
