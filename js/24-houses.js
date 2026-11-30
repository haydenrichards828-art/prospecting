// ---------- Every house on the card drop map (30 Nov) ----------
// The map used to show only the top homes to card drop. Every home in the patch is now known to the map (the house shapes
// with their numbers are drawn from close in, see 16-glmap.js), and the blue pins are the best ones to drop.
// A street counts as done once every home on it is dropped, best ones or not. The houses are kept on the device and only
// sent again when a home is added or moved.
(function(){
// the houses data comes from the edits server function
window.api = (function(o){ return async function(action, body = {}, ...a){
  if (action === 'mark_dropped'){ // keep the every house marks in step with what was marked
    const ids = body.ids || [], now = new Date().toISOString(); S.hmarks = S.hmarks || new Map(); const prev = new Map(ids.map(id => [id, S.hmarks.get(id)]));
    ids.forEach(id => body.undo ? S.hmarks.delete(id) : S.hmarks.set(id, now)); refresh();
    try { return await o(action, body, ...a); } catch (e){ prev.forEach((v, id) => v ? S.hmarks.set(id, v) : S.hmarks.delete(id)); refresh(); throw e; } }
  if (DEMO && action === 'houses') return demoHouses();
  if (DEMO && action === 'blds'){ const out = {}; for (const c of body.cells || []){ const [y, x] = c.split('_').map(Number); out[c] = { b: [], h: [] };
      for (const f of (S.hgeo || { features: [] }).features){ const [lng, lat] = f.geometry.coordinates; if (Math.floor(lat * 100) !== y || Math.floor(lng * 100) !== x) continue;
        const a = 0.00006, o = 0.00008; out[c].b.push([[[lng - o, lat - a], [lng + o, lat - a], [lng + o, lat + a], [lng - o, lat + a], [lng - o, lat - a]], String(f.id % 90 + 1), [f.id]]); } }
    return out; }
  if (DEMO && action === 'house'){ const x = (S.drops || []).find(d => d.id === body.id - 7e6) || {}; return { id: body.id, address: `${(body.id % 90) + 1} ${x.street || 'Demo St'}`, suburb: x.suburb || 'Thirroul', has_phone: body.id % 4 === 0 }; }
  return o(action, body, ...a); }; })(window.api);
function refresh(){ try { S.gl16pop?.remove(); } catch {} try { hstate16(); } catch {} try { if (S.gl) drawDropLayer(); } catch {} }

// every mark from the server, not only the best homes'
window.applyDrops = (function(o){ return function(raw, dropped){ const r = o.apply(this, arguments); if (dropped) S.hmarks = new Map(dropped.map(([id, at]) => [id, at])); return r; }; })(window.applyDrops);
window.hDropped24 = id => { const at = S.hmarks && S.hmarks.get(id); if (at) return isDropped({ dropped_at: at }); const x = dById().get(id); return !!(x && isDropped(x)); };
let byIdSrc = null, byIdMap = new Map();
function dById(){ if (byIdSrc !== S.drops){ byIdSrc = S.drops; byIdMap = new Map((S.drops || []).map(x => [x.id, x])); } return byIdMap; }
// homes on a street still to drop: any home we know of, best list or not
window.leftIds24 = ids => { const b = dById(), h = S.hidset; return ids.filter(id => (b.has(id) || (h && h.has(id))) && !hDropped24(id)); };

function decode(d){ const p = d.p || [], n = (p.length / 3) | 0, f = new Array(n), ids = new Set(); let la = 0;
  for (let i = 0, k = 0; i < n; i++, k += 3){ la += p[k]; const id = p[k + 2]; ids.add(id);
    f[i] = { type: 'Feature', id, properties: {}, geometry: { type: 'Point', coordinates: [d.ln0 + p[k + 1] / 1e5, d.la0 + la / 1e5] } }; }
  return { geo: { type: 'FeatureCollection', features: f }, ids }; }
function use(c){ if (!c || !c.data) return; const { geo, ids } = decode(c.data); S.hgeo = geo; S.hidset = ids; S.hver = c.version;
  const m = S.gl; if (m){ const src = m.getSource('houses'); if (src) src.setData(geo); else houses16(); } }
let loading = null, loadedAt = 0;
function loadHouses(){ if (loading || Date.now() - loadedAt < 10 * 60e3) return loading;
  loading = (async () => { if (!S.hgeo){ const c = await idbGet('houses'); if (c && c.version) use(c); }
    const r = await api('houses', { have: S.hver || null });
    if (r && !r.same && r.data){ const c = { version: r.version, data: r.data }; idbSet('houses', c); use(c); }
    loadedAt = Date.now(); })().catch(() => {}).finally(() => { loading = null; });
  return loading; }
window.viewDrops = (function(o){ return async function(...a){ loadHouses(); const r = await o.apply(this, a);
  if (DEMO && !(S.hgeo && S.hgeo.features.length)){ await loading; loadedAt = 0; S.hver = null; await loadHouses(); }
  try { houses16(); } catch {} return r; }; })(window.viewDrops);

// demo: a few made up houses around each demo home
function demoHouses(){ const p = []; let last = 0; const la0 = -34.7, ln0 = 150.6, pts = [];
  for (const x of (S.drops || [])) if (x.lat != null) for (let j = 0; j < 4; j++) pts.push([Math.round((x.lat + (j - 1.5) * 0.00012 - la0) * 1e5), Math.round((x.lng + (j % 2 ? 0.0002 : -0.0002) - ln0) * 1e5), 7e6 + x.id + j * 1e5]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const [la, ln, id] of pts){ p.push(la - last, ln, id); last = la; }
  return { version: 'demo', data: { la0, ln0, n: pts.length, p } }; }
})();
