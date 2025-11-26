self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", () => {
  clients.claim();
});

// Optional: Offline caching can be added later
self.addEventListener("fetch", () => {});