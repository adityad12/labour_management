self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", () => {
  clients.claim();
});

// REQUIRED for Android PWA install
self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
