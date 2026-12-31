/* Service worker Galatamax Abyss (versi web/PWA).

   Strategi aman update:
   - Navigasi (index.html): network-first, jatuh ke cache
     saat offline. Versi baru langsung terambil saat online.
   - Aset statis se-origin (JS/CSS/ikon ber-hash Vite):
     cache-first, karena nama file berubah tiap build.
   - Cache lama dibersihkan saat service worker baru aktif.
   - Service worker baru menunggu sampai semua tab lama
     ditutup (tidak skipWaiting paksa), jadi sesi bermain
     yang sedang jalan tidak pernah diganti di tengah jalan.
     Save pemain ada di localStorage, tidak disentuh SW. */

const CACHE = "galatamax-abyss-v1";

self.addEventListener("install", () => {
  /* Tidak precache daftar aset: nama file ber-hash, runtime
     caching di bawah mengisi cache pada muat pertama. */
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
      ))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE);
          return (await cache.match(request)) ??
            (await cache.match("./")) ??
            Response.error();
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
