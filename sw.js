const prefix = "voltnote-pwa-";
const cacheName = prefix + "v10";
const assets = [
  "./",
  "./index.html",
  "./grading.js",
  "./learning.js",
  "./prompts.js",
  "./typing.js",
  "./manifest.webmanifest",
  "./180.png",
  "./192.png",
  "./512.png",
].map((path) => new URL(path, self.registration.scope).href);
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      await (await caches.open(cacheName)).addAll(assets);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  url.search = "";
  if (e.request.method !== "GET" || !assets.includes(url.href)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(url.href);
      if (hit) return hit;
      const response = await fetch(e.request);
      if (response.ok) await cache.put(url.href, response.clone());
      return response;
    })(),
  );
});
