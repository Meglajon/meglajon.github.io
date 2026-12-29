/* Keeps a copy on the phone so that it works in a field with no signal. It uses the
   newest version when there's a connection, and the saved copy when there isn't. */
const NAME = "hot-shoe-2";
const FILES = ["./", "css/app.css", "js/app.js", "js/exposure.js", "js/shots.js", "js/guide.js", "js/guideview.js", "js/menus.js", "js/controls.js", "js/diagrams.js", "js/meter.js", "manifest.webmanifest",
  "icons/icon.svg", "icons/icon-192.png", "fonts/barlow-condensed-latin-500-normal.woff2", "fonts/barlow-condensed-latin-600-normal.woff2", "fonts/barlow-condensed-latin-700-normal.woff2"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("hot-shoe-") && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), have = await c.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!have) return fresh;
    fresh.catch(() => {});
    return Promise.race([fresh.catch(() => have), new Promise(r => setTimeout(() => r(have), 1500))]);
  })());
});
