self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { texto: e.data ? e.data.text() : "" }; }
  var titulo = d.titulo || "Grimório";
  e.waitUntil(self.registration.showNotification(titulo, {
    body: d.texto || "",
    icon: "/images/icon-192.png",
    badge: "/images/icon-192.png",
    tag: d.marca || "grimorio",
    renotify: true,
    data: { url: d.url || "/" }
  }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var destino = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (lista) {
    for (var i = 0; i < lista.length; i++) {
      var c = lista[i];
      if (new URL(c.url).origin === self.location.origin && "focus" in c) {
        if ("navigate" in c) c.navigate(destino).catch(function () { return undefined; });
        return c.focus();
      }
    }
    return self.clients.openWindow(destino);
  }));
});
