const CACHE_NAME = "dayfive-shell-2026-12-11-redesign12";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./fonts/doto-latin-700-normal.woff2",
  "./fonts/geist-mono-latin-500-normal.woff2",
  "./fonts/geist-sans-latin-400-normal.woff2",
  "./fonts/geist-sans-latin-600-normal.woff2",
  "./js/config.js",
  "./js/data/dec2022-archive.js",
  "./js/data/warm-spaces.js",
  "./js/live/panels.js",
  "./js/live/weather-live.js",
  "./js/render/street-canvas.js",
  "./js/sim/engine.js",
  "./js/sim/params.js",
  "./js/sim/rng.js",
  "./js/sim/street.js",
  "./js/sim/weather-scenarios.js",
  "./js/ui/dayfive.js",
  "./js/moments/lib.js",
  "./js/moments/moments.js",
  "./js/moments/counter-rolls/moment.css",
  "./js/moments/counter-rolls/moment.js",
  "./js/ui/journey-logic.js",
  "./js/ui/simulation-worker.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: "no-cache" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

async function networkFirstDocument(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put("./index.html", response.clone());
      await cache.put("./", response.clone());
    }
    return response;
  } catch {
    return (await cache.match("./index.html")) || (await cache.match("./")) || Response.error();
  }
}

async function cacheFirstAsset(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;
  if (event.request.mode === "navigate" || event.request.destination === "document") {
    event.respondWith(networkFirstDocument(event.request));
    return;
  }
  event.respondWith(cacheFirstAsset(event.request));
});
