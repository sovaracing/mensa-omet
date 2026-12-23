/* Omet – Mensa · service worker della PAGINA DI AVVISO (dicembre 2026).
   Entra subito in funzione: chi ha l'app aperta o installata passa all'avviso senza premere "Aggiorna".
   Non tocca i dati salvati nel telefono (localStorage). */
const CACHE = "omet-mensa-avviso-1";
const SHELL = ["./", "manifest.webmanifest", "icons/logo-bianco.png", "icons/icon-192.png", "icons/favicon-64.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("omet-mensa-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  const radice = u.pathname.endsWith("/") || u.pathname.endsWith("/index.html");
  if (r.mode === "navigate" && radice) {            // pagina: sempre dalla rete (senza copie vecchie), se manca la rete l'avviso salvato
    e.respondWith(fetch(r.url, { cache: "no-store" }).catch(() => caches.match("./")));
    return;
  }
  if (r.mode === "navigate" || radice) return;      // altre pagine e controllo di ripartenza: rete
  e.respondWith(fetch(r).catch(() => caches.match(r)));   // file: rete, poi copia salvata
});
