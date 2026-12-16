// Keeps a copy of the app on the phone so it opens instantly, even on weak signal.
// The page itself is always fetched fresh first, so a new version shows straight away when there is signal.
const C = "prospect-v6", P = "photos-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(["./", "index.html"]).catch(() => {}))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== P && k !== M).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.hostname === "maps.six.nsw.gov.au" && (url.pathname.includes("/export") || url.pathname.includes("/NSW_Imagery/MapServer/tile/"))) { e.respondWith(photo(req)); return; }   // aerial photos and photo tiles: kept on the device
  if (url.hostname === "tile.openstreetmap.org" || url.hostname === "tiles.openfreemap.org") { e.respondWith(mapFile(req, url)); return; }   // street maps: kept (16 Dec)
  if (url.origin !== location.origin) return;                                  // data and everything else go straight to the network
  if (/\.(js|css|png|webmanifest|woff2)$/.test(url.pathname)) {                      // versioned files: use the saved copy, refresh it quietly
    e.respondWith(caches.open(C).then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net; }));
    return;
  }
  if (req.mode === "navigate" && /\/v2\/(index\.html)?$/.test(url.pathname)) { e.respondWith(v2page(req, url)); return; }
  if (req.mode === "navigate") {                                               // the page: fresh if it arrives within 1s, else the saved copy (refreshed quietly for next time)
    e.respondWith(caches.open(C).then(async c => {
      const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(r => { if (r.ok) c.put(url.pathname.endsWith("/") ? "./" : req, r.clone()); return r; });   // always check for a new version, never the browser's 10 minute copy
      const saved = await c.match(req, { ignoreSearch: true }) || await c.match("index.html");
      if (!saved) return net;
      return Promise.race([net.catch(() => saved), new Promise(res => setTimeout(() => res(saved), 1000))]);
    }));
  }
});

// Aerial photos never change, so once one has loaded it is kept and shows instantly next time
let trimAt = 0;
async function photo(req) {
  const c = await caches.open(P);
  const hit = await c.match(req.url);
  if (hit) return hit;
  try {
    const r = await fetch(req.url, { mode: "cors" });
    if (r.ok) { c.put(req.url, r.clone()); if (Date.now() > trimAt) { trimAt = Date.now() + 60000; trim(c); } }
    return r;
  } catch (e) { return fetch(req); }
}
// 16 Dec (Hayden: "I want the map to be instant"): every map square seen once is kept on the device and drawn from there
// next time, with no wait and with no signal. The map's style file is kept too but checked for a newer one in the background.
// Only squares actually looked at are kept: the free map services ask apps not to download whole areas in advance.
const M = "maps-v1"; let mapTrimAt = 0;
async function mapFile(req, url) {
  const c = await caches.open(M), hit = await c.match(req.url);
  const get = () => fetch(req.url, { mode: "cors", credentials: "omit" }).then(r => { if (r.ok) { c.put(req.url, r.clone()); if (Date.now() > mapTrimAt) { mapTrimAt = Date.now() + 60000; trimMaps(c); } } return r; });
  if (url.pathname.startsWith("/styles/")) { if (hit) { get().catch(() => {}); return hit; } return get(); }   // the style: saved copy now, newer one for next time
  if (hit) return hit;
  try { return await get(); } catch (e) { return fetch(req); }
}
async function trimMaps(c) { const ks = await c.keys(); if (ks.length > 8000) await Promise.all(ks.slice(0, ks.length - 7000).map(k => c.delete(k))); }   // about 8000 squares, roughly 150MB at most
async function trim(c) { const ks = await c.keys(); if (ks.length > 4500) await Promise.all(ks.slice(0, ks.length - 4000).map(k => c.delete(k))); }   // about 4500 photos, roughly 90MB at most (16 Dec: room for the morning preload)

// The new version (14 Dec, Hayden: an update made the screen go white for a long time). The saved page opens straight
// away. Meanwhile the newest page is fetched; if it is a new build, every one of its files is downloaded first, and only
// then does it become the saved page and the open app is told an update is ready (it swaps over when nobody is looking).
const V2 = new URL("v2/index.html", self.registration.scope).href;
let checking = null;
async function v2page(req, url) {
  const c = await caches.open(C), saved = await c.match(V2);
  if (saved && await hasAll(c, await saved.clone().text())) { checking = checking || refreshV2(c, await saved.clone().text()).finally(() => { checking = null; }); return saved; }
  const r = await fetch(V2, { cache: "no-cache", credentials: "same-origin" });   // nothing usable saved: the network, as before
  if (r.ok) { const t = await r.clone().text(); fetchAll(c, t).then(() => c.put(V2, r)).catch(() => {}); return new Response(t, { headers: r.headers }); }
  return r;
}
const mainFiles = t => [...t.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map(m => new URL("v2/" + m[1], self.registration.scope).href);
async function hasAll(c, t) { const fs = mainFiles(t); if (!fs.length) return false; for (const f of fs) if (!(await c.match(f))) return false; return true; }
async function fetchAll(c, t) {
  let list = mainFiles(t);
  try { const m = await (await fetch(new URL("v2/files.json", self.registration.scope).href, { cache: "no-cache" })).json();
    for (const k in m) { const x = m[k]; for (const f of [x.file, ...(x.css || [])]) if (f) list.push(new URL("v2/" + f, self.registration.scope).href); } } catch (e) {}
  list = [...new Set(list)];
  await Promise.all(list.map(async f => { if (await c.match(f)) return; const r = await fetch(f); if (!r.ok) throw new Error(f); await c.put(f, r); }));
}
async function refreshV2(c, old) {
  try { const r = await fetch(V2, { cache: "no-cache", credentials: "same-origin" }); if (!r.ok) return; const t = await r.clone().text();
    if (t === old) return;
    await fetchAll(c, t); await c.put(V2, r);
    const keep = new Set([...mainFiles(t), ...mainFiles(old)]), m = await fetch(new URL("v2/files.json", self.registration.scope).href).then(x => x.json()).catch(() => ({}));
    for (const k in m) for (const f of [m[k].file, ...(m[k].css || [])]) if (f) keep.add(new URL("v2/" + f, self.registration.scope).href);
    for (const k of await c.keys()) if (k.url.includes("/v2/assets/") && !keep.has(k.url)) c.delete(k);   // builds before the last two are dropped
    (await self.clients.matchAll({ type: "window" })).forEach(w => w.postMessage({ type: "v2-ready" }));
  } catch (e) {}
}
// the open app asks now and then (when it comes back into view) whether there's a newer build
self.addEventListener("message", e => { if (e.data && e.data.type === "v2-check" && !checking) checking = caches.open(C).then(async c => { const saved = await c.match(V2); if (saved) await refreshV2(c, await saved.text()); }).finally(() => { checking = null; }); });
