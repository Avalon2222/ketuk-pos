// Service worker Ketuk: simpan aplikasi di perangkat agar kasir tetap jalan saat internet putus.
const CACHE = "ketuk-v2";
const SHELL = ["/", "/manifest.webmanifest", "/favicon.svg", "/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const c = await caches.open(CACHE);
      await c.addAll(SHELL);
      // Simpan juga berkas JS, CSS, dan font yang dipakai halaman utama.
      const html = await (await fetch("/", { cache: "no-store" })).text();
      const assets = [...new Set(html.match(/\/assets\/[^"']+/g) || [])];
      await c.addAll(assets);
      const css = assets.filter((a) => a.endsWith(".css"));
      for (const href of css) {
        const text = await (await fetch(href)).text();
        const fonts = [...new Set(text.match(/\/assets\/[^)"']+\.woff2/g) || [])];
        await c.addAll(fonts);
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  // Halaman: coba jaringan dulu, kalau gagal pakai salinan terakhir.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("/", copy));
          return res;
        })
        .catch(() => caches.match("/", { ignoreVary: true })),
    );
    return;
  }
  // Aset (JS, CSS, font): pakai salinan bila ada, sambil diperbarui di belakang.
  e.respondWith(
    caches.match(req, { ignoreVary: true, ignoreSearch: false }).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    }),
  );
});
