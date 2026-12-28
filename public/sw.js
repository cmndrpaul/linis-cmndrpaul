// Shows alerts while Linis is closed. lib/push.ts sends them. It saves no pages, so the site is never out of date.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
const windows = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* shown as a plain alert below */ }
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.title || "Linis", { body: m.body || "", tag: m.id, icon: "/icons/192.png", badge: "/icons/badge.png", data: { url: m.url || "/start" } }),
    windows().then((all) => all.forEach((w) => w.postMessage("news"))),
  ]));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/start", self.location.origin).href;
  e.waitUntil(windows().then(async (all) => {
    const open = all.find((w) => ["/home", "/cleaner"].includes(new URL(w.url).pathname));
    if (!open) return self.clients.openWindow(url);
    await open.focus();
    // The page opens it itself, so its back button still works. If it doesn't answer, open it from here.
    const heard = await new Promise((done) => {
      const { port1, port2 } = new MessageChannel();
      port1.onmessage = () => done(true); setTimeout(() => done(false), 1000);
      open.postMessage({ open: url }, [port2]);
    });
    return heard || open.navigate(url).catch(() => self.clients.openWindow(url));
  }));
});
