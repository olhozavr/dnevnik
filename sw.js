// Сервис-воркер: сайт открывается как приложение и быстро грузится.
// Страницы всегда сначала берутся из сети (чтобы обновления доходили сразу),
// кэш нужен только когда нет интернета. Запросы к Supabase не кэшируются.
var CACHE = "dnevnik-v1";
self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(["./", "index.html", "manifest.webmanifest", "icon-192.png"]).catch(function () {});
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  var same = u.origin === location.origin;
  if (!same && u.hostname !== "cdn.jsdelivr.net") return;
  e.respondWith(
    (same ? fetch(r, { cache: "no-cache" }) : fetch(r)).then(function (res) {
      if (res && (res.status === 200 || res.type === "opaque")) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, cp); });
      }
      return res;
    }).catch(function () {
      return caches.match(r).then(function (m) { return m || caches.match("index.html"); });
    })
  );
});
