// Keeps a full copy of the game on the phone so it opens with no signal.
const CACHE = "fun-word";
const FILES = [
  "./", "style.css", "app.js", "game.js", "words.js",
  "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
];

// Download everything first, then save. A dropped connection changes nothing.
async function saveAll(mode) {
  const replies = await Promise.all(FILES.map((file) => fetch(file, { cache: mode })));
  if (replies.some((reply) => !reply.ok)) throw new Error("Download failed");
  const cache = await caches.open(CACHE);
  await Promise.all(replies.map((reply, i) => cache.put(FILES[i], reply)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(saveAll("reload").then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Always open from the saved copy. It is instant and works underground.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = request.mode === "navigate"
      ? await cache.match("./")
      : await cache.match(request, { ignoreSearch: true });
    return saved || fetch(request);
  })());
});

// The page asks for this on each launch. New files show up on the next launch.
self.addEventListener("message", (event) => {
  if (event.data === "update") event.waitUntil(saveAll("no-cache").catch(() => {}));
});
