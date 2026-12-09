// Service worker: aplikacja działa bez internetu (np. w sali bez Wi-Fi).
// Przy każdej zmianie plików podbij WERSJA (robi to narzedzia/bump-wersji.py).
var WERSJA = 7;
var PAMIEC = 'karty-improwizatora-v' + WERSJA;
var PLIKI = [
  './',
  'index.html',
  'manifest.webmanifest?v=' + WERSJA,
  'assets/style.css?v=' + WERSJA,
  'assets/ikony.js?v=' + WERSJA,
  'assets/drukarka.js?v=' + WERSJA,
  'assets/archiwum.js?v=' + WERSJA,
  'assets/reviewer-overlay.js?v=' + WERSJA,
  'assets/app.js?v=' + WERSJA,
  'dane/talie/stanislawski.js?v=' + WERSJA,
  'dane/talie/meyerhold.js?v=' + WERSJA,
  'dane/talie/jung.js?v=' + WERSJA,
  'dane/talie/enneagram.js?v=' + WERSJA,
  'dane/talie/temperamenty.js?v=' + WERSJA,
  'dane/setup.js?v=' + WERSJA,
  'assets/ikony/ikona-192.png',
  'assets/ikony/ikona-512.png',
  'assets/ikony/favicon-32.png?v=' + WERSJA,
  'assets/ikony/apple-touch-icon.png?v=' + WERSJA
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(PAMIEC).then(function (c) { return c.addAll(PLIKI); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (klucze) {
    return Promise.all(klucze.filter(function (k) { return k !== PAMIEC; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // strona: najpierw sieć (świeża wersja), bez sieci – z pamięci
    e.respondWith(fetch(req).then(function (odp) {
      var kopia = odp.clone();
      caches.open(PAMIEC).then(function (c) { c.put('index.html', kopia); });
      return odp;
    }).catch(function () { return caches.match('index.html'); }));
    return;
  }
  // pliki z numerem wersji: najpierw pamięć
  e.respondWith(caches.match(req).then(function (z) { return z || fetch(req); }));
});
