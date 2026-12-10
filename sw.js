/* Offline support for the digital contact card. */
const VERSION = "v7";
const CACHE = `card-${VERSION}`;
const CORE = [
  "./",
  "index.html",
  "config.json",
  "manifest.webmanifest",
  "assets/style.css",
  "assets/app.js",
  "assets/Vazirmatn-Regular.woff2",
  "assets/Vazirmatn-Medium.woff2",
  "assets/Vazirmatn-Bold.woff2",
  "assets/Vazirmatn-ExtraBold.woff2",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "assets/logo.png",
  "assets/social/bale.png",
  "assets/social/rubika.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(CORE.map((url) => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isDynamic = url.pathname.endsWith("config.json") || url.pathname.endsWith("index.html") || url.pathname.endsWith("/");

  if (isDynamic) {
    // Network first so edits to config.json show up; fall back to cache offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
