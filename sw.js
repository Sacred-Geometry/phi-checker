// Phi Checker service worker (S13): keeps the demo page and its files so it opens with no connection.
// It only reads this site's own files: nothing is fetched from anywhere else, and nothing the tool sees is stored here.
// The files are fetched past the browser's own cache on install, so a new version never keeps an old copy of one of them.
// Bump CACHE when any listed file changes; tools/validate.mjs checks that the list names every file the page loads.
// Cache Storage is shared by every page on this origin (sacred-geometry.github.io), so only caches named with this
// prefix are ours to clear: the other Sacred Geometry pages' caches are left alone (outside audit, Dec 2026).
const PREFIX = "phi-checker-";
const CACHE = PREFIX + "v15";
const FILES = [
  "./", "index.html", "privacy.html", "css/phi-checker.css",
  "js/phi-core.js", "js/golden.js", "js/overlay.js", "js/measure.js", "js/magnifier.js", "js/reach.js", "js/demo.js", "js/install.js",
  "data/install.json", "manifest.webmanifest", "favicon.svg", "favicon.png", "apple-touch-icon.png", "media/frame-in-use.jpg",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Stale while revalidate for this site's own files: the kept copy answers at once, and a fresh one is kept for next time.
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.headers.has("range")) return; // the clip is streamed in parts (206): the browser fetches it itself; only the poster is kept offline
  if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return; // only this app's own folder is kept (outside audit)
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then((res) => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (r.mode === "navigate" ? c.match("index.html") : Response.error());
  }));
});
