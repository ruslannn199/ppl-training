"use strict";

const scope = self.registration.scope;
const prefix = "ppl-v2:" + scope + ":";
const cacheName = prefix + "2";
const home = new URL("./index.html", scope).href;
const urls = [
  "./index.html", "./styles.css", "./program.js", "./illustrations.js", "./storage.js", "./journal.js", "./app.js",
  "../diagrams.js?v=3", "../muscles.js?v=4", "../icon.png"
].map(path => new URL(path, scope).href);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls)));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const isHome = request.mode === "navigate" && (url.origin + url.pathname === scope || url.origin + url.pathname === home);
  if (!isHome && !urls.includes(request.url)) return;
  const key = isHome ? home : request.url;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    try {
      const response = await fetch(request);
      if (response.ok && !isHome) await cache.put(key, response.clone());
      else if (response.status >= 500) return await cache.match(key) ?? response;
      return response;
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
