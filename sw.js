// sw.js (EN•joy Layer 2 Service Worker)
const SHELL_CACHE = "enjoy-shell-v3-5-0";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./enjoy_config.js",
  "./enjoy_backend.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== SHELL_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // キャッシュ絶対NG：Supabase / Stripe / POST等 / version.json
  if (
    req.method !== "GET" ||
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname.includes("supabase.co") ||
    url.hostname.includes("stripe.com") ||
    url.pathname.endsWith("/version.json")
  ) {
    return;
  }

  // アプリの枠＆静的アセット：Stale-While-Revalidate
  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});