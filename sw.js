// Хранит навигатор в телефоне: открывается без интернета, обновляется, когда сеть есть.
const APP = "nav-kr-", CACHE = APP + "20261224235301";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(APP) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()).then(tellPages));
});
// Открытые страницы узнают о новой версии. Старые страницы не отвечают, их перезагружаем отсюда.
async function tellPages() {
  const pages = await self.clients.matchAll({ type: "window" });
  await Promise.all(pages.map((p) => new Promise((done) => {
    const ch = new MessageChannel();
    const t = setTimeout(() => { p.navigate(p.url).catch(() => {}); done(); }, 1500);
    ch.port1.onmessage = () => { clearTimeout(t); done(); };
    p.postMessage({ type: "nav-new", ver: "20261224235301" }, [ch.port2]);
  })));
}
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const page = e.request.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("index.html");
  if (page) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => {
      const copy = r.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copy)); return r;
    }).catch(() => caches.open(CACHE).then((c) => c.match("./index.html"))));
  } else {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
  }
});
