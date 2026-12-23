/* OrthoLens phone app: keeps the app's own files offline. AI requests and other sites are never cached.
 * Offline-first: the app opens at once from the copy saved on the phone. A new version downloads in the
 * background as one complete set, and is switched to on the next open (under the intro), so the app
 * never mixes files from two versions. */
var CACHE = "ortholens-2.31.1";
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
 "icons.js",
 "icons/apple-touch-icon.png",
 "icons/icon128.png",
 "icons/icon16.png",
 "icons/icon192.png",
 "icons/icon32.png",
 "icons/icon48.png",
 "icons/icon512.png",
 "icons/intro-bone.webp",
 "icons/intro-ring.webp",
 "icons/intro-scalpel.webp",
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
 "storage.js",
 "sync.js",
 "tidy.js",
 "today.js",
 "vendor/pdfjs/LICENSE",
 "vendor/pdfjs/README.txt",
 "vendor/pdfjs/pdf.min.mjs",
 "vendor/pdfjs/pdf.worker.min.mjs",
 "ward.js"
];

self.addEventListener("install", function (e) {
  // cache: "reload" skips the browser's HTTP cache, so the saved set is exactly this version.
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }).then(function () {
    // First install (nothing to replace): take over straight away.
    return self.registration.active ? null : self.skipWaiting();
  }));
});
self.addEventListener("message", function (e) {
  if (e.data === "ol-skip-waiting") self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf("ortholens-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (/\.mp4$/i.test(new URL(req.url).pathname)) return; // the intro keeps its own copy
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === "basic") c.put(req, res.clone());
        return res;
      });
    });
  }));
});
