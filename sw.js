// Service worker Simulator IT Support 3D (versi statis publik).
// Strategi aman terhadap update:
// - game.js / game.css / halaman: network-first (selalu ambil versi baru
//   bila online; cache hanya cadangan saat offline), jadi update game
//   tidak terjebak cache lama.
// - aset ber-hash (model .glb, tekstur .webp): cache-first, karena nama
//   file berubah setiap isinya berubah.
// Naikkan versi cache bila strategi ini berubah; cache lama dihapus saat
// service worker baru aktif.
const CACHE = "sim-it-support-pages-v1";
const CORE = ["./", "./index.html", "./assets/game.js", "./assets/game.css", "./assets/manifest.webmanifest", "./assets/icon-192.png", "./assets/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const hashedAsset = /\.(glb|webp|png)$/.test(url.pathname);
  if (hashedAsset) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })),
    );
    return;
  }

  // Network-first untuk kode/halaman agar update langsung terasa.
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req)),
  );
});
