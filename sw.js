/* Service worker خاص بسيستم بريستيج — أوفلاين مستقل تمامًا عن حاسبة السرايا.
   الشبكة الأول للصفحة (عشان التحديثات توصل)، ولو مفيش شبكة يفتح آخر نسخة محفوظة. */
const CACHE = "prestige-2026-12-14-1";
const ASSETS = ["./", "index.html", "manifest.webmanifest", "icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(ASSETS.map((a) => c.add(new Request(a, { cache: "reload" })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf("prestige-") === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); return res; })
        .catch(() => caches.match(req, { ignoreSearch: true })
          .then((hit) => hit || caches.match("index.html") || caches.match("./"))
          .then((hit) => hit || new Response("<h1>التطبيق مش محفوظ على الجهاز ده لسه</h1>",
            { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 200 })))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
    })
  );
});
