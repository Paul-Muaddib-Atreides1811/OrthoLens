/* OrthoLens phone app: keeps the app's own files offline. AI requests and other sites are never cached. */
var CACHE = "ortholens-2.13.2";
var FILES = [
 "./",
 "ai.js",
 "books.js",
 "calcs.js",
 "cards.js",
 "cards2.js",
 "chrome-shim.js",
 "cpt.js",
 "diagrams.js",
 "ebook.js",
 "icons/apple-touch-icon.png",
 "icons/icon128.png",
 "icons/icon16.png",
 "icons/icon192.png",
 "icons/icon32.png",
 "icons/icon48.png",
 "icons/icon512.png",
 "icons/intro-end.jpg",
 "icons/intro.mp4",
 "icons/logo.png",
 "icons/maskable512.png",
 "index.html",
 "lens.js",
 "library.js",
 "manifest.webmanifest",
 "mcq-bank.js",
 "mcq-bank2.js",
 "mcq.js",
 "note.html",
 "note.js",
 "packs/sample-pack.json",
 "phone.css",
 "sidepanel.css",
 "sidepanel.js",
 "splash.js",
 "sync.js",
 "today.js",
 "vendor/pdfjs/LICENSE",
 "vendor/pdfjs/README.txt",
 "vendor/pdfjs/pdf.min.mjs",
 "vendor/pdfjs/pdf.worker.min.mjs",
 "ward.js"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("ortholens-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (/\.mp4$/i.test(new URL(req.url).pathname)) return; // video uses range requests: let the browser handle it
  // Network first: a new version shows on the next open. The saved copy is used only offline.
  e.respondWith(fetch(req, { cache: "no-cache" }).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true });
  }));
});
