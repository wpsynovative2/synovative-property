/* Keeps the presentation working when the sales gallery's Wi-Fi does not. */
const KEEP = "synovative-5";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/** Safari and Chrome ask for films in pieces; cut the piece out of the saved copy. */
async function piece(res, range) {
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m) return res;
  const buf = await res.arrayBuffer(), from = +m[1], to = m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${buf.byteLength}` } });
  return new Response(buf.slice(from, to + 1), {
    status: 206,
    headers: { "Content-Type": res.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${from}-${to}/${buf.byteLength}`, "Content-Length": String(to - from + 1), "Accept-Ranges": "bytes" },
  });
}

async function save(req) {
  const res = await fetch(req);
  if (res.ok && res.status === 200) await (await caches.open(KEEP)).put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  // every screen is the same page, so one saved copy opens them all
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(KEEP).then((c) => c.put("/", copy))); }
        return res;
      }).catch(async () => (await caches.match("/")) || Response.error()),
    );
    return;
  }
  // built files have a unique name for each version, so a saved copy is always right
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(req).then((hit) => hit || save(req)));
    return;
  }
  // pictures, films and models: show the saved copy now, fetch a newer one for next time
  if (url.pathname.startsWith("/assets/")) {
    const range = req.headers.get("range");
    e.respondWith(caches.match(url.pathname).then((hit) => {
      if (!hit) return range ? fetch(req) : save(url.pathname);
      if (range) return piece(hit, range);
      e.waitUntil(save(url.pathname).catch(() => {}));
      return hit;
    }));
  }
});

/** The app sends the full list once the presentation is running. */
self.addEventListener("message", (e) => {
  if (!e.data || !Array.isArray(e.data.keep)) return;
  e.waitUntil((async () => {
    const c = await caches.open(KEEP);
    for (const u of e.data.keep) if (!(await c.match(u))) await save(u).catch(() => {});
  })());
});
