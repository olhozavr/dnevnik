// Сервис-воркер: сайт открывается как приложение и работает без интернета.
// Страницы всегда сначала берутся из сети (чтобы обновления доходили сразу),
// кэш нужен только когда нет интернета. Данные из базы здесь не кэшируются.
var CACHE = "dnevnik-v2";
// Фото и PDF к заданиям. Имена файлов уникальные, поэтому сохранённая копия не устаревает.
var FILES = "dnevnik-files", MAX_FILES = 90;
var HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(["./", "index.html", "manifest.webmanifest", "icon-192.png"]).catch(function () {});
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== FILES; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function trim(c) {
  return c.keys().then(function (ks) {
    return Promise.all(ks.slice(0, Math.max(0, ks.length - MAX_FILES)).map(function (k) { return c.delete(k); }));
  });
}
// Файл: сначала сохранённая копия, иначе сеть (и сохраняем, если он не больше 6 МБ)
function file(r) {
  return caches.open(FILES).then(function (c) {
    return c.match(r.url, { ignoreVary: true }).then(function (hit) {
      if (hit) return hit;
      if (r.headers.has("range")) return fetch(r);
      return fetch(r.url, { mode: "cors", credentials: "omit" }).then(function (res) {
        if (res.status === 200 && +(res.headers.get("content-length") || 0) <= 6 * 1024 * 1024) {
          var cp = res.clone();
          c.put(r.url, cp).then(function () { return trim(c); }).catch(function () {});
        }
        return res;
      }, function () { return fetch(r); });
    });
  });
}
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);
  if (u.pathname.indexOf("/storage/v1/object/public/") >= 0) { e.respondWith(file(r)); return; }
  var same = u.origin === location.origin;
  if (!same && HOSTS.indexOf(u.hostname) < 0) return;
  e.respondWith(
    (same ? fetch(r, { cache: "no-cache" }) : fetch(r)).then(function (res) {
      if (res && (res.status === 200 || res.type === "opaque")) {
        var cp = res.clone();
        caches.open(CACHE).then(function (c) { c.put(r, cp); });
      }
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreVary: true }).then(function (m) {
        return m || (r.mode === "navigate" ? caches.match("index.html") : Response.error());
      });
    })
  );
});
