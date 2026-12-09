// ---------- Card drop map on the graphics chip (24 Nov) ----------
// The card drop map used Leaflet, which draws streets, pins and the heat map on the processor and redraws them each
// time a zoom settles. On slower laptops that redraw is a visible hesitation. This draws the same map with MapLibre,
// which redraws everything on the graphics chip every frame, so zooming and panning never wait on a redraw.
// Same controls as before: Filters (Pins, Heat, Streets, street colours, extras), Plan a walk, tap a street in the list
// to light it up, tap a pin or street for details. If MapLibre can't start (very old browser), the Leaflet map is used.
(function(){
const GLV = '4.7.1';
let glLoad = null;
function loadGL(){ if (window.maplibregl) return Promise.resolve();
  if (glLoad) return glLoad;
  const add = (tag, at) => new Promise((ok, no) => { const e = document.createElement(tag); Object.assign(e, at); e.onload = ok; e.onerror = () => no(new Error('Map could not load')); document.head.appendChild(e); });
  glLoad = add('link', { rel: 'stylesheet', href: `https://unpkg.com/maplibre-gl@${GLV}/dist/maplibre-gl.css` }).then(() => add('script', { src: `https://unpkg.com/maplibre-gl@${GLV}/dist/maplibre-gl.js` }));
  glLoad.catch(() => { glLoad = null; }); return glLoad; }
// (6 Dec, HAY-13) Without a graphics chip (hardware acceleration off, remote desktop) the map used to fall back to the old
// Leaflet map. Now it stays on this map in light mode: drawn at 1x, no heat map, no road number signs or one way arrows, and street names
// hidden while the map moves, so it stays smooth. With a graphics chip nothing changes. Only no WebGL at all uses Leaflet.
function glOk(){ if (window.__glForce) return true; try { const f = localStorage.getItem('dp_gl'); if (f === 'off') return false; if (f === 'force') return true; } catch {}
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return false;
    const d = g.getExtension('WEBGL_debug_renderer_info'), r = String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER) || '');
    GL16_renderer = r; GL16_light = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
    if (!GL16_light){ const c2 = document.createElement('canvas'); GL16_light = !(c2.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c2.getContext('webgl', { failIfMajorPerformanceCaveat: true })); }
    return true; } catch { return false; } }
let GL16_renderer = '', GL16_light = false;
window.GL16 = { on: glOk(), renderer: () => GL16_renderer };
try { if (localStorage.getItem('dp_gl') === 'light') GL16_light = true; else if (window.__glForce || localStorage.getItem('dp_gl') === 'force') GL16_light = false; } catch {}
GL16.light = GL16_light;

// distance in metres between [lat,lng] points
const dist = (p, q) => { const R = 6371e3, r = Math.PI / 180, a = Math.sin((q[0] - p[0]) * r / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin((q[1] - p[1]) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); };
const PIN = '#2563eb', DONE = '#a3acb9';
const TCOL = () => ({ most: STREET_TIERS[0][2], likely: STREET_TIERS[1][2], some: STREET_TIERS[2][2], done: '#a3acb9', rest: '#8a94a3' });

// ---- data ----
function streetFeatures(){ const ranked = (S.streets || []).filter(x => x.n >= 3).sort((a, b) => sval(b) - sval(a)), byId = new Map((S.drops || []).map(x => [x.id, x])), f = [];
  (S.streets || []).forEach((st, i) => { const t = streetTier(st, ranked), left = window.leftIds24 ? leftIds24(st.ids || []) : (st.ids || []).filter(id => byId.has(id) && !isDropped(byId.get(id))), done = (st.ids || []).length > 0 && !left.length;
    const tier = done ? 'done' : t ? ['most', 'likely', 'some'][STREET_TIERS.indexOf(t)] : 'rest';
    const w = done ? 4 : t ? t[3] : 2.5, rank = done ? 0 : t ? 3 - STREET_TIERS.indexOf(t) : 0;
    for (const p of st.paths || []) if (p && p.length > 1) f.push({ type: 'Feature', properties: { i, tier, w, rank }, geometry: { type: 'LineString', coordinates: p } }); });
  return { type: 'FeatureCollection', features: f }; }
function pinFeatures(){ const rows = dropRows().filter(x => x.lat != null), max = Math.max(1, ...rows.map(x => Number(x.score) || 0)), b = new Map();
  for (const x of rows){ const k = x.lat.toFixed(6) + ',' + x.lng.toFixed(6); const o = b.get(k) || { lat: x.lat, lng: x.lng, xs: [] }; o.xs.push(x); b.set(k, o); }
  const f = []; S._gl16b = []; let n = 0;
  for (const o of b.values()){ const left = o.xs.filter(x => !isDropped(x)), sc = o.xs.reduce((a, x) => a + (Number(x.score) || 0), 0) / o.xs.length, t = sc / max, many = o.xs.length > 1, d = !left.length;
    S._gl16b.push({ ...o, left }); f.push({ type: 'Feature', properties: { b: n++, d: d ? 1 : 0, t, base: d ? 2.5 : 3 + t * 2.5 + (many ? 1 : 0), many: many ? 1 : 0 }, geometry: { type: 'Point', coordinates: [o.lng, o.lat] } }); }
  return { type: 'FeatureCollection', features: f }; }

// ---- every house (30 Nov): small light dots under the pins, from suburb level in. The pins are the best ones to drop. ----
const H_DROP = ['boolean', ['feature-state', 'd'], false];
// (30 Nov, later) houses show as their shapes with numbers instead of dots, so this layer is no longer added
function houses16(m){ return; m = m || S.gl; if (!m || !S.hgeo || m.getSource('houses') || !m.getLayer('hi-line')) return;
  m.addSource('houses', { type: 'geojson', data: S.hgeo, maxzoom: 15, buffer: 16 });
  m.addLayer({ id: 'houses', type: 'circle', source: 'houses', minzoom: 13, paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 1.3, 15, 2.6, 17, 4.2, 19, 6.5],
    'circle-color': ['case', H_DROP, '#7d8693', '#e3e8ee'], 'circle-opacity': ['case', H_DROP, .45, .85],
    'circle-stroke-color': '#39414c', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 14, 0, 16, .8] } }, m.getLayer('pins') ? 'pins' : undefined);
  S.hset16 = new Set(); hstate16(); }
window.houses16 = houses16;
// dropped houses go grey
function hstate16(){ const m = S.gl; if (!m || !m.getSource('houses')) return; const want = new Set(), old = S.hset16 || new Set();
  (S.hmarks || new Map()).forEach((at, id) => { if (isDropped({ dropped_at: at })) want.add(id); });
  for (const id of want) if (!old.has(id)) m.setFeatureState({ source: 'houses', id }, { d: true });
  for (const id of old) if (!want.has(id)) m.removeFeatureState({ source: 'houses', id }, 'd');
  S.hset16 = want; }
window.hstate16 = function(){ try { hstate16(); } catch {} try { bstate16(true); } catch {} };
async function housePop16(m, ll, id){ S.gl16pop?.remove();
  S.gl16pop = new maplibregl.Popup({ maxWidth: '260px', offset: 8 }).setLngLat(ll).setHTML('<span style="color:#667">Loading</span>').addTo(m); const p = S.gl16pop;
  let x; try { x = await api('house', { id }); } catch (e){ if (S.gl16pop === p) p.setHTML(esc(e.message)); return; }
  if (S.gl16pop !== p) return; const d = window.hDropped24 && hDropped24(id);
  p.setHTML(`<b>${esc(x.address || 'Address unknown')}</b><br>${esc(x.suburb || '')}<br><span style="color:#667">${x.has_phone ? 'On the call lists' : 'Not one of the best to drop'}</span><br>` +
    (d ? `<button class="gp16" onclick="toggleDrop([${id}],true)">Undo dropped</button>` : `<button class="gp16 pri" onclick="toggleDrop([${id}],false)">Mark dropped</button>`)); }

// ---- house shapes with their street numbers (30 Nov), from close in. Outlines: Overture Maps (OpenStreetMap, Microsoft, Esri). ----
// The map is cut into 0.01 degree squares; each square's shapes are fetched once and kept on the device.
const BLD_VER = 'b2', BLD_Z = 14;
S.bc = S.bc || {}; S.bgeo = S.bgeo || { type: 'FeatureCollection', features: [] }; S.bloose = S.bloose || { type: 'FeatureCollection', features: [] }; S.bpids = S.bpids || [];
// Real app: ready made map tiles from the file servers (built in the database, tiles-build), loaded square by square as you move, like
// Google Maps, and kept by the browser. Zoom 14 tiles have the outlines; zoom 15 tiles add the numbers and which homes are in each.
const VT = !DEMO || !!window.__vtForce, TILE_URL = API.replace(/\/functions\/v1\/api$/, '') + '/storage/v1/object/public/maptiles/b1/{z}/{x}/{y}.pbf';
const SB = VT ? { source: 'bld', 'source-layer': 'b' } : { source: 'bld' }, SH = VT ? { source: 'bld', 'source-layer': 'h' } : { source: 'bldl' };
function blds16(m){ if (m.getSource('bld')) return;
  const ATT = 'Houses © Overture Maps';
  if (VT) m.addSource('bld', { type: 'vector', tiles: [TILE_URL], minzoom: 14, maxzoom: 15, bounds: [150.70, -34.62, 150.98, -34.23], attribution: ATT });
  else { m.addSource('bld', { type: 'geojson', data: S.bgeo, maxzoom: 17, attribution: ATT }); m.addSource('bldl', { type: 'geojson', data: S.bloose, maxzoom: 17 }); }
  const DROP = ['boolean', ['feature-state', 'd'], false], BEST = ['boolean', ['feature-state', 'b'], false];
  m.addLayer({ id: 'bld-fill', type: 'fill', ...SB, minzoom: BLD_Z, paint: {
    'fill-color': ['case', DROP, '#a3acb9', BEST, '#9cc2ff', '#f2f4f7'], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], BLD_Z, 0, BLD_Z + .4, .95] } });
  m.addLayer({ id: 'bld-line', type: 'line', ...SB, minzoom: BLD_Z, paint: { 'line-color': ['case', BEST, '#2563eb', '#8a93a0'], 'line-width': ['case', BEST, 1.6, .7],
    'line-opacity': ['interpolate', ['linear'], ['zoom'], BLD_Z, 0, BLD_Z + .4, 1] } });
  m.addLayer({ id: 'bld-num', type: 'symbol', ...SB, minzoom: 16.4, layout: { 'text-field': ['coalesce', ['get', 'n'], ''], 'text-font': ['Noto Sans Medium'],
    'text-size': ['interpolate', ['linear'], ['zoom'], 16.4, 10, 18, 13, 19, 15], 'text-max-width': 6, 'text-padding': 1, 'symbol-placement': 'point' },
    paint: { 'text-color': ['case', DROP, '#4b5563', '#1c2330'], 'text-halo-color': 'rgba(255,255,255,.65)', 'text-halo-width': .8, 'text-opacity': ['interpolate', ['linear'], ['zoom'], 16.4, 0, 16.8, 1] } });
  m.addLayer({ id: 'bld-loose', type: 'circle', ...SH, minzoom: VT ? 15 : BLD_Z, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], BLD_Z, 2, 18, 5],
    'circle-color': ['case', DROP, '#a3acb9', '#f2f4f7'], 'circle-stroke-color': '#8a93a0', 'circle-stroke-width': .8,
    'circle-opacity': ['interpolate', ['linear'], ['zoom'], VT ? 15 : BLD_Z, 0, (VT ? 15 : BLD_Z) + .4, 1], 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], VT ? 15 : BLD_Z, 0, (VT ? 15 : BLD_Z) + .4, 1] } });
  m.addLayer({ id: 'bld-lnum', type: 'symbol', ...SH, minzoom: 16.4, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'text-offset': [0, 1], 'text-padding': 1 },
    paint: { 'text-color': '#1c2330', 'text-halo-color': '#fff', 'text-halo-width': 1.2, 'text-opacity': ['interpolate', ['linear'], ['zoom'], 16.4, 0, 16.8, 1] } });
  // (5 Dec, HAY-13) colouring the houses waits until the map stops moving, so it never costs a frame mid zoom
  if (VT){ let t = 0; m.on('sourcedata', e => { if (e.sourceId === 'bld' && e.isSourceLoaded){ clearTimeout(t); t = setTimeout(() => { if (!m.isMoving()) bstate16(); }, 60); } });
    let mt = 0; m.on('movestart', () => clearTimeout(mt)); m.on('moveend', () => { clearTimeout(mt); mt = setTimeout(() => { if (!m.isMoving()){ bstate16(); prefetch16(m); } }, 120); }); prefetch16(m); }
  else bldLoad16(); }
function cellsInView(m){ const b = m.getBounds(), out = [];
  for (let y = Math.floor(b.getSouth() * 100); y <= Math.floor(b.getNorth() * 100); y++) for (let x = Math.floor(b.getWest() * 100); x <= Math.floor(b.getEast() * 100); x++) out.push(y + '_' + x);
  return out; }
let bldBusy = false;
// the squares on screen, nearest the middle first, a few at a time so the closest houses show first
// the squares around the one on screen are fetched in the background, so moving across the map shows houses straight away
const pre16 = new Set();
function prefetch16(m){ if (!VT || m.getZoom() < 12.5) return; const b = m.getBounds(), w = b.getEast() - b.getWest(), h = b.getNorth() - b.getSouth();
  const W = Math.max(150.70, b.getWest() - w), E = Math.min(150.98, b.getEast() + w), N = Math.min(-34.23, b.getNorth() + h), So = Math.max(-34.62, b.getSouth() - h); if (W >= E || So >= N) return;
  const tx = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z), ty = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  const urls = [];
  for (const z of [14, 15]) for (let x = tx(W, z); x <= tx(E, z); x++) for (let y = ty(N, z); y <= ty(So, z); y++){ const u = TILE_URL.replace('{z}', z).replace('{x}', x).replace('{y}', y); if (!pre16.has(u)) urls.push(u); }
  const go = urls.slice(0, 60); go.forEach(u => pre16.add(u));
  let i = 0; const next = () => { const u = go[i++]; if (!u) return; fetch(u, { cache: 'force-cache' }).catch(() => pre16.delete(u)).finally(next); };
  for (let k = 0; k < 4; k++) next(); }
async function bldLoad16(){ const m = S.gl; if (VT || !m || !m.getSource('bld') || m.getZoom() < BLD_Z - .5 || bldBusy) return;
  const c0 = m.getCenter(), dist = c => { const [y, x] = c.split('_').map(Number); return Math.hypot((y + .5) / 100 - c0.lat, (x + .5) / 100 - c0.lng); };
  const want = cellsInView(m).filter(c => !S.bc[c]).sort((a, b) => dist(a) - dist(b)).slice(0, 60); if (!want.length) return;
  bldBusy = true; const show = () => { if (S.gl === m && m.getSource('bld')){ m.getSource('bld').setData(S.bgeo); m.getSource('bldl').setData(S.bloose); bstate16(true); } };
  try {
    const miss = [];
    for (const c of want){ const v = await idbGet('blds:' + c); if (v && v.ver === BLD_VER) bldAdd(c, v.d); else miss.push(c); }
    if (miss.length < want.length) show();
    for (let i = 0; i < miss.length; i += 6){ if (S.gl !== m) break; const part = miss.slice(i, i + 6); const r = await api('blds', { cells: part, fmt: 2 }); const got = (r && r.v === 2 ? r.c : r) || {};
      for (const c of part){ const d = bldDec(got[c] || { b: [], h: [] }, r && r.v === 2); bldAdd(c, d); idbSet('blds:' + c, { ver: BLD_VER, d }); }
      show(); }
  } catch (e) { console.warn('house shapes', e); }
  finally { bldBusy = false; }
  if (S.gl === m && cellsInView(m).some(c => !S.bc[c])) setTimeout(bldLoad16, 50); }
// outlines come as whole numbers, each point the change from the one before
function bldDec(d, packed){ if (!packed) return d;
  return { h: d.h || [], b: (d.b || []).map(([f, n, p]) => { const ring = []; let x = 0, y = 0; for (let i = 0; i + 1 < f.length; i += 2){ x += f[i]; y += f[i + 1]; ring.push([x / 1e6, y / 1e6]); } return [ring, n, p]; }) }; }
function bldAdd(c, d){ if (S.bc[c]) return; S.bc[c] = 1;
  for (const [ring, n, pids] of d.b || []){ const id = S.bpids.length; S.bpids.push(pids || []);
    S.bgeo.features.push({ type: 'Feature', id, properties: n ? { n } : {}, geometry: { type: 'Polygon', coordinates: [ring] } }); }
  for (const [lng, lat, n, pid] of d.h || []) S.bloose.features.push({ type: 'Feature', id: pid, properties: { n }, geometry: { type: 'Point', coordinates: [+lng, +lat] } }); }
// grey when every home in it is dropped, blue when one of the best homes to drop is in it
function bstate16(all){ const m = S.gl; if (!m || !m.getSource('bld')) return;
  const best = new Set(dropRows().filter(x => !isDropped(x)).map(x => x.id)), dd = id => window.hDropped24 ? hDropped24(id) : false;
  if (VT){ if (m.getZoom() < 14.8) return; S.vst = S.vst || new Map(); S.vsth = S.vsth || new Map();
    for (const f of m.querySourceFeatures('bld', { sourceLayer: 'b' })){ if (f.id == null || !f.properties.p) continue;
      const p = String(f.properties.p).split(',').map(Number), d = p.every(dd), b = !d && p.some(x => best.has(x)), v = (d ? 1 : 0) | (b ? 2 : 0);
      if (S.vst.get(f.id) !== v || all){ m.setFeatureState({ source: 'bld', sourceLayer: 'b', id: f.id }, { d, b }); S.vst.set(f.id, v); } }
    for (const f of m.querySourceFeatures('bld', { sourceLayer: 'h' })){ if (f.id == null) continue; const d = dd(f.id);
      if (S.vsth.get(f.id) !== d || all){ m.setFeatureState({ source: 'bld', sourceLayer: 'h', id: f.id }, { d }); S.vsth.set(f.id, d); } }
    return; }
  S.bstate = S.bstate || [];
  S.bpids.forEach((p, id) => { const d = p.length > 0 && p.every(dd), b = !d && p.some(x => best.has(x)), o = S.bstate[id] || 0, v = (d ? 1 : 0) | (b ? 2 : 0);
    if (v !== o || all){ m.setFeatureState({ source: 'bld', id }, { d, b }); S.bstate[id] = v; } });
  for (const f of S.bloose.features) m.setFeatureState({ source: 'bldl', id: f.id }, { d: dd(f.id) }); }
async function bldPop16(m, ll, id, vf){ const f = VT ? vf : S.bgeo.features[id], pids = VT ? (vf && vf.properties.p ? String(vf.properties.p).split(',').map(Number) : []) : (S.bpids[id] || []); S.gl16pop?.remove();
  if (VT && vf && !vf.properties.p && m.getZoom() < 15){ S.gl16pop = new maplibregl.Popup({ maxWidth: '220px', offset: 6 }).setLngLat(ll).setHTML('<span style="color:#667">Zoom in a little to pick this house</span>').addTo(m); return; }
  const n = f && f.properties.n;
  if (!pids.length){ S.gl16pop = new maplibregl.Popup({ maxWidth: '240px', offset: 6 }).setLngLat(ll).setHTML('<span style="color:#667">No home recorded in this building</span>').addTo(m); return; }
  S.gl16pop = new maplibregl.Popup({ maxWidth: '260px', offset: 6 }).setLngLat(ll).setHTML(`<b>${esc(n || 'House')}</b><br><span style="color:#667">Loading</span>`).addTo(m); const p = S.gl16pop;
  let x = null; try { x = await api('house', { id: pids[0] }); } catch {}
  if (S.gl16pop !== p) return; const left = pids.filter(i => !(window.hDropped24 && hDropped24(i)));
  const addr = x && x.address ? (pids.length > 1 ? x.address.replace(/^\d+[A-Za-z]?\//, '') : x.address) : (n || 'House');
  p.setHTML(`<b>${esc(addr)}</b><br>${esc((x && x.suburb) || '')}${pids.length > 1 ? `<br><span style="color:#667">${pids.length} homes in this building</span>` : ''}<br>` +
    (left.length ? `<button class="gp16 pri" onclick="toggleDrop([${left}],false)">${pids.length > 1 ? 'Mark all dropped' : 'Mark dropped'}</button>` : `<button class="gp16" onclick="toggleDrop([${pids}],true)">Undo dropped</button>`)); }

// ---- map ----
// (6 Dec, HAY-13) The base map is now a vector map from OpenFreeMap (free, no key, OpenStreetMap data): drawn by the
// graphics chip from shapes, so it is sharp at every zoom (no more blurry stretched squares) and a whole suburb is a few small
// downloads. The style is fetched once and trimmed: no 3D buildings, world shading, or shop and bus stop icons (they hid the pins). If OpenFreeMap can't be reached the old
// OpenStreetMap squares are used instead (no bulk fetching from that server any more).
const OFM = 'https://tiles.openfreemap.org/styles/liberty', LOCAL_FONTS = location.origin + location.pathname.replace(/[^/]*$/, '') + 'fonts/';
const OSM = ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'];
function rasterStyle(){ return { version: 8, glyphs: LOCAL_FONTS + '{fontstack}/{range}.pbf',
  sources: { osm: { type: 'raster', tiles: OSM, tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap' } },
  layers: [{ id: 'land', type: 'background', paint: { 'background-color': '#f2efe9' } },
    { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-fade-duration': 0 } }] }; }
const NEVER16 = /^poi_/, LIGHT_DROP = /^(road_one_way|highway-shield|road_shield|airport$|road_area_pattern$|.*_hatching$)/, LIGHT_MOVE = /^(highway-name|waterway_line_label|water_name)/;
let base16 = null;
function baseStyle(){ if (base16) return base16;
  base16 = fetch(OFM, { signal: AbortSignal.timeout(6000) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(st => {
    delete st.sources.ne2_shaded; st.layers = st.layers.filter(l => l.source !== 'ne2_shaded' && l.type !== 'fill-extrusion' && !NEVER16.test(l.id) && !(GL16.light && LIGHT_DROP.test(l.id)));
    const om = st.sources.openmaptiles; if (om) om.attribution = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';
    st.layers.forEach(l => { if (l.type === 'background') l.paint = { 'background-color': '#f2efe9' }; if (l.id === 'building') delete l.maxzoom; });   // flat buildings all the way in, in place of the 3D ones
    return st; }).catch(e => { console.warn('vector map', e); base16 = null; return rasterStyle(); });
  return base16; }
window.baseStyle16 = baseStyle;
// our own labels (house numbers) use the font kept with the app; everything else comes from OpenFreeMap
const glyph16 = (url, kind) => kind === 'Glyphs' && /Noto(%20| )Sans(%20| )Medium/.test(url) ? { url: LOCAL_FONTS + 'Noto Sans Medium/' + url.split('/').pop() } : undefined;
// The map stays on the Illawarra: no zooming out to the whole globe. (5 Dec, HAY-13) The edge used to sit right on the area,
// so zoomed right out the view filled it and there was nowhere to drag. Now the furthest you can zoom out shows VIEW16
// (Cronulla to Kiama; on a tall phone screen a little less, never past zoom 8.5), and the edge AREA16 sits well beyond it, so you can always drag every way.
const VIEW16 = [[150.45, -34.9], [151.2, -33.95]];
const AREA16 = [[150.0, -35.2], [151.65, -33.65]];
window.AREA16 = AREA16;
const zw = (k) => ['interpolate', ['linear'], ['zoom'], 11, ['*', ['get', 'w'], .55 * k], 14, ['*', ['get', 'w'], .9 * k], 16, ['*', ['get', 'w'], 1.25 * k], 18, ['*', ['get', 'w'], 2 * k]];
const pinR = ['interpolate', ['linear'], ['zoom'], 11, ['max', 2.6, ['*', ['get', 'base'], .55 * 1.45]], 13, ['max', 3.5, ['*', ['get', 'base'], .7 * 1.45]], 15, ['*', ['get', 'base'], 1.45], 16, ['*', ['get', 'base'], 1.3 * 1.45], 18, ['*', ['get', 'base'], 1.9 * 1.45]];

// (5 Dec, HAY-13) The map is made once and kept. Leaving Card drops parks it off screen at the same size (still drawn, not
// rebuilt), and coming back moves it straight into the page with the same view, pins and map squares, so it shows at once.
let host16 = null;
function park16(){ const m = S.gl, h = host16; if (!m || !h) return;
  let p = document.getElementById('glpark16'); if (!p){ p = Object.assign(document.createElement('div'), { id: 'glpark16' }); p.setAttribute('aria-hidden', 'true'); document.body.appendChild(p); }
  if (h.parentNode === p) return; const r = h.getBoundingClientRect();
  if (r.width > 0) p.style.cssText = `position:fixed;left:-20000px;top:0;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px;visibility:hidden;pointer-events:none;contain:strict`;
  S.gl16pop?.remove(); p.appendChild(h); }
window.park16 = park16;
function mount(style){ const el = document.getElementById('dmap'); if (!el || S.tab !== 'drops') return;
  el.classList.add('gl16');
  if (S.gl && host16){ const m = S.gl; el.innerHTML = ''; el.appendChild(host16); controls(el);
    try { m.resize(); } catch {} if (S.gl16walk) walkOff(); else { sync(); extras(); } return; }
  if (S.gl){ try { S.gl.remove(); } catch {} S.gl = null; }
  el.innerHTML = ''; host16 = Object.assign(document.createElement('div'), { className: 'glh16' }); host16.style.cssText = 'position:absolute;inset:0'; el.appendChild(host16);
  const pts = dropRows().filter(x => x.lat != null);
  // (5 Dec, HAY-13) Phones with 3x screens drew the map at 3x: over twice the pixels of 2x for the same blurry-at-3x map
  // squares, so every frame of a zoom or drag cost more. Capped at 2x, pins and streets still look sharp.
  const m = new maplibregl.Map({ container: host16, style: style || rasterStyle(), transformRequest: glyph16, center: [150.91, -34.36], zoom: 11.5, maxZoom: 18, minZoom: 7, maxBounds: AREA16, pixelRatio: GL16.light ? 1 : Math.min(devicePixelRatio || 1, 2), dragPan: true, keyboard: true, maxTileCacheSize: 600, cancelPendingTileRequestsWhileZooming: false, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false, fadeDuration: 0, renderWorldCopies: false });
  // (9 Dec, HAY-61) The map credit starts folded to a small i tile; tapping it shows the full credit (the map licence needs it reachable)
  const fold61 = () => host16 && host16.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'); fold61(); m.once('load', fold61);
  m.touchZoomRotate.disableRotation(); S.gl = m; wheel(m); if (GL16.light) lightMove16(m);
  const floor = () => { try { const c = m.cameraForBounds(VIEW16, { padding: 0 }); if (c && isFinite(c.zoom)) m.setMinZoom(Math.max(8.5, c.zoom)); } catch {} };
  floor(); m.on('resize', floor);
  if (pts.length){ const bb = pts.reduce((a, x) => [Math.min(a[0], x.lng), Math.min(a[1], x.lat), Math.max(a[2], x.lng), Math.max(a[3], x.lat)], [180, 90, -180, -90]); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 20, duration: 0 }); }
  new ResizeObserver(() => { try { if (host16 && host16.offsetWidth) m.resize(); } catch {} }).observe(host16);
  m.on('load', () => { if (S.gl !== m) return;
    m.addSource('streets', { type: 'geojson', data: streetFeatures(), tolerance: .6, maxzoom: 15 });
    m.addSource('pins', { type: 'geojson', data: pinFeatures(), maxzoom: 14 });
    m.addSource('hi', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    m.addSource('ext', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    m.addSource('walk', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    m.addLayer({ id: 'heat', type: 'heatmap', source: 'pins', filter: ['==', ['get', 'd'], 0], maxzoom: 19, paint: {
      'heatmap-weight': ['max', .15, ['get', 't']], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 10, .6, 16, 1.6],
      'heatmap-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 10, 10, 13, 22, 16, 44, 18, 90],
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,255,0)', .15, 'rgba(0,0,255,.55)', .35, 'cyan', .55, 'lime', .75, 'yellow', 1, 'red'],
      'heatmap-opacity': .8 } });
    m.addLayer({ id: 'streets', type: 'line', source: 'streets', layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': ['get', 'rank'] }, paint: {
      'line-color': ['match', ['get', 'tier'], 'most', TCOL().most, 'likely', TCOL().likely, 'some', TCOL().some, 'done', TCOL().done, TCOL().rest],
      'line-opacity': ['match', ['get', 'tier'], 'rest', .45, 'done', .8, .9], 'line-width': zw(1) } });
    m.addLayer({ id: 'streets-done', type: 'line', source: 'streets', filter: ['==', ['get', 'tier'], 'done'], layout: { 'line-cap': 'butt' }, paint: { 'line-color': '#e9edf2', 'line-width': zw(.5), 'line-dasharray': [2, 2] } });
    m.addLayer({ id: 'streets-hit', type: 'line', source: 'streets', paint: { 'line-color': '#000', 'line-opacity': .001, 'line-width': 22 } });
    m.addLayer({ id: 'hi-casing', type: 'line', source: 'hi', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 7, 16, 14, 18, 20] } });
    m.addLayer({ id: 'hi-line', type: 'line', source: 'hi', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2563eb', 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 4, 16, 8, 18, 12] } });
    blds16(m);
    // (5 Dec, HAY-13) pins fade out over half a zoom step as the house shapes take over, instead of all vanishing at once
    m.addLayer({ id: 'pins', type: 'circle', source: 'pins', maxzoom: 16.8, layout: { 'circle-sort-key': ['-', 1, ['get', 'd']] }, paint: {
      'circle-radius': pinR, 'circle-color': ['case', ['==', ['get', 'd'], 1], DONE, PIN],
      'circle-opacity': ['interpolate', ['linear'], ['zoom'], 16, ['case', ['==', ['get', 'd'], 1], .75, 1], 16.7, 0],
      'circle-stroke-color': '#fff', 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 16, 1, 16.7, 0], 'circle-stroke-width': ['case', ['==', ['get', 'many'], 1], 2, 1.4] } });
    m.addLayer({ id: 'walk-glow', type: 'line', source: 'walk', filter: ['==', ['get', 'k'], 'glow'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#f6c026', 'line-opacity': .5, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 9, 17, 18] } });
    m.addLayer({ id: 'walk-casing', type: 'line', source: 'walk', filter: ['==', ['get', 'k'], 'route'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1a4fd6', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 6, 17, 10] } });
    m.addLayer({ id: 'walk-line', type: 'line', source: 'walk', filter: ['==', ['get', 'k'], 'route'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#5b9bff', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 3.5, 17, 6] } });
    m.addLayer({ id: 'ext-dot', type: 'circle', source: 'ext', paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'c'], 'circle-stroke-color': ['get', 'sc'], 'circle-stroke-width': ['get', 'sw'] } });
    sync(); extras();
    // taps
    const pop = (ll, html) => { S.gl16pop?.remove(); S.gl16pop = new maplibregl.Popup({ maxWidth: '280px', offset: 10 }).setLngLat(ll).setHTML(html).addTo(m); };
    m.on('click', e => {
      const hit = m.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers: ['pins', 'ext-dot', 'bld-fill', 'bld-loose', 'streets-hit'].filter(id => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none') });
      const f = hit.find(h => h.layer.id === 'pins') || hit.find(h => h.layer.id === 'bld-fill' || h.layer.id === 'bld-loose') || hit.find(h => h.layer.id === 'ext-dot') || hit.find(h => h.layer.id === 'streets-hit');
      if (!f){ clearHi(); S.gl16pop?.remove(); return; }
      if (f.layer.id === 'bld-fill') return bldPop16(m, e.lngLat, f.id, f);
      if (f.layer.id === 'bld-loose') return housePop16(m, f.geometry.coordinates, f.id);
      if (f.layer.id === 'pins') return pop(f.geometry.coordinates, pinHTML(f.properties.b));
      if (f.layer.id === 'ext-dot') return pop(f.geometry.coordinates, f.properties.html);
      const st = (S.streets || [])[f.properties.i]; if (st) pop(e.lngLat, streetHTML(st, f.properties.tier)); });
    ['pins', 'bld-fill', 'bld-loose', 'ext-dot', 'streets-hit'].forEach(id => { m.on('mouseenter', id, () => { m.getCanvas().style.cursor = 'pointer'; }); m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; }); });
    m.on('moveend', () => { labels(); bldLoad16(); });
  });
  controls(el);
}
function pinHTML(i){ const b = (S._gl16b || [])[i]; if (!b) return ''; const x = b.xs[0], many = b.xs.length > 1, d = !b.left.length;
  const label = many ? `${esc([x.house_number].filter(Boolean).join(''))} ${esc(x.street || '')}, ${b.xs.length} units` : esc(dropAddr(x));
  return `<b>${label}</b><br>${esc(x.suburb || '')}<br><span style="color:#667">${many ? `${b.left.length} of ${b.xs.length} letterboxes to drop` : esc((x.reasons || [])[0] || '')}</span><br>` +
    (d ? `<button class="gp16" onclick="toggleDrop([${b.xs.map(y => y.id)}],true)">Undo dropped</button>` : `<button class="gp16 pri" onclick="toggleDrop([${b.left.map(y => y.id)}],false)">${many ? 'Mark building dropped' : 'Mark dropped'}</button>`); }
function streetHTML(st, tier){ const t = { most: STREET_TIERS[0], likely: STREET_TIERS[1], some: STREET_TIERS[2] }[tier];
  const byId = new Map((S.drops || []).map(x => [x.id, x])), left = window.leftIds24 ? leftIds24(st.ids || []) : (st.ids || []).filter(id => byId.has(id) && !isDropped(byId.get(id)));
  return `<b>${esc(st.street)}</b>, ${esc(st.suburb)}<br>${t ? `<span style="color:${t[2]};font-weight:600">${t[0]}</span><br>` : st.n < 3 ? '<span style="color:#667">Too few houses known to rate</span><br>' : ''}Likely to sell score ${Math.round(sval(st))}, ${st.n} address${st.n === 1 ? '' : 'es'}` +
    (left.length ? `<br><button class="gp16 pri" onclick="toggleDrop([${left}],false)">Mark street dropped (${left.length})</button>` : '<br><span style="color:#667">All dropped</span>'); }

// layers on or off from Filters, street colours, and fresh data after a drop is marked
// (5 Dec, HAY-13) new data is only sent when something changed: sending it rebuilds every pin and street
const sig16 = fc => { let h = fc.features.length; for (const f of fc.features){ const q = f.properties, c = f.geometry.coordinates; h = (h * 31 + (q.d | 0) * 7 + Math.round((q.t || 0) * 1e3) + (q.rank | 0) * 13 + (q.i | 0) * 3 + Math.round((q.w || 0) * 10) * 17 + String(q.tier || '').length + Math.round(((c[0] && c[0][0]) || c[0]) * 1e5)) | 0; } return h; };
function setIf16(m, id, fc){ const k = sig16(fc), src = m.getSource(id); if (src.__sig === k) return; src.__sig = k; src.setData(fc); }
function sync(){ const m = S.gl; if (!m || !m.getSource('pins')) return;
  setIf16(m, 'pins', pinFeatures()); setIf16(m, 'streets', streetFeatures());
  const L5 = lays5(), vis = (id, on) => m.getLayer(id) && m.setLayoutProperty(id, 'visibility', on && !S.gl16walk ? 'visible' : 'none');
  vis('pins', L5.has('pins')); vis('heat', L5.has('heat') && !GL16.light); ['bld-fill', 'bld-line', 'bld-num', 'bld-loose', 'bld-lnum'].forEach(id => m.getLayer(id) && m.setLayoutProperty(id, 'visibility', 'visible')); hstate16(); bstate16();
  ['streets', 'streets-done', 'streets-hit'].forEach(id => vis(id, L5.has('streets')));
  const shown = [...streetShown()]; m.setFilter('streets', ['in', ['get', 'tier'], ['literal', shown]]); m.setFilter('streets-hit', ['in', ['get', 'tier'], ['literal', shown]]);
  m.setFilter('streets-done', ['all', ['==', ['get', 'tier'], 'done'], ['in', 'done', ['literal', shown]]]);
  try { dfBtn5(); } catch {} }
// our appraisals and listings, recent sales: drawn on the GPU as dots
async function extras(){ const m = S.gl; if (!m || !m.getSource('ext')) return; const MX = mx5(), f = [];
  try { if (MX.pipe && !S.pipe) S.pipe = (await api('pipeline')).rows || []; } catch {}
  try { if (MX.sales && !S.rsales) S.rsales = (await api('recent_sales')).rows || []; } catch { S.rsales = []; }
  const k = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'm' : '$' + Math.round(v / 1e3) + 'k';
  for (const x of MX.pipe ? (S.pipe || []) : []){ if (x.lat == null || !['appraisal', 'listed'].includes(x.stage)) continue;
    f.push({ type: 'Feature', properties: { r: 8, c: x.stage === 'listed' ? '#0d9488' : '#15803d', sc: '#fff', sw: 3, html: `<b>${x.stage === 'listed' ? 'Our listing' : 'Our appraisal'}</b><br>${esc([x.street_address, x.suburb].filter(Boolean).join(', '))}<br><span style="color:#667">Drop the neighbours</span>` }, geometry: { type: 'Point', coordinates: [x.lng, x.lat] } }); }
  for (const s of MX.sales ? (S.rsales || []) : []) f.push({ type: 'Feature', properties: { r: 4.5, c: '#f6c026', sc: '#111419', sw: 1.5, price: k(+s.price), html: `<b>Sold ${k(+s.price)}</b><br>${esc(s.addr)}, ${esc(s.suburb || '')}<br><span style="color:#667">${new Date(s.d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}</span>` }, geometry: { type: 'Point', coordinates: [+s.lng, +s.lat] } });
  const fc = { type: 'FeatureCollection', features: f }, js = JSON.stringify(f), src = m.getSource('ext'); if (src.__sig !== js){ src.__sig = js; src.setData(fc); } m.setLayoutProperty('ext-dot', 'visibility', S.gl16walk ? 'none' : 'visible'); labels(); }
// close in (zoom 16 and up): sale prices and the date each finished street was dropped, only for what is on screen
// (5 Dec, HAY-13) labels already on the map stay put; only new ones are added and ones off screen removed, so they never flash
function labels(){ const m = S.gl; if (!m) return; const old = S.gl16labk || new Map(), next = new Map();
  const fin = () => { old.forEach((k, key) => { if (!next.has(key)) k.remove(); }); S.gl16labk = next; S.gl16lab = [...next.values()]; };
  if (m.getZoom() < 16 || S.gl16walk) return fin(); const bb = m.getBounds(), MX = mx5(),
    add = (ll, cls, html) => { const key = ll[0] + ',' + ll[1] + cls + html; if (next.has(key)) return; next.set(key, old.get(key) || new maplibregl.Marker({ element: Object.assign(document.createElement('div'), { className: cls, innerHTML: html }) }).setLngLat(ll).addTo(m)); };
  const k = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'm' : '$' + Math.round(v / 1e3) + 'k';
  for (const s of MX.sales ? (S.rsales || []) : []) if (bb.contains([+s.lng, +s.lat])) add([+s.lng, +s.lat], 'sale3 gl16l', `<span>${k(+s.price)}</span>`);
  if (MX.dropped){ const byId = new Map((S.drops || []).map(x => [x.id, x]));
    for (const st of S.streets || []){ const p = (st.paths || [])[0]; if (!p || !p.length) continue; const mid = p[Math.floor(p.length / 2)]; if (!bb.contains(mid)) continue;
      const ds = (st.ids || []).map(id => byId.get(id)).filter(x => x && isDropped(x)); if (!ds.length || ds.length < (st.ids || []).length) continue;
      const last = ds.map(x => x.dropped_at).sort().pop(); add(mid, 'dd3 gl16l', `<span>Dropped ${new Date(last).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })}</span>`); } }
  fin(); }

// tapping a street or suburb in the list lights it up
function clearHi(){ S.gl?.getSource('hi')?.setData({ type: 'FeatureCollection', features: [] }); document.querySelectorAll('.bs14.on').forEach(x => x.classList.remove('on')); }
function zoomTo(g, i){ const m = S.gl; if (!m || !g) return;
  const one = (S.streets || []).filter(st => `${st.street}, ${st.suburb}` === g.k), paths = (one.length ? one : (S.streets || []).filter(st => st.suburb === g.k)).flatMap(st => st.paths || []);
  m.getSource('hi')?.setData({ type: 'FeatureCollection', features: paths.map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: p } })) });
  const all = paths.length ? paths.flat() : (g.pts || []).map(([a, b]) => [b, a]);
  if (all.length){ const bb = all.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [180, 90, -180, -90]); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 60, maxZoom: 17, duration: 700 }); }
  document.querySelectorAll('.bs14').forEach((x, j) => x.classList.toggle('on', j === i));
  if (innerWidth < 900) scrollTo({ top: 0, behavior: 'smooth' }); }

// walking route, same plan as before, drawn on the GPU
async function walk(){ const m = S.gl; const sub = S.walkSub || walkSubs3()[0]?.sub; S.walkSub = sub;
  const gs = dropGroups('street').filter(g => g.k.split(', ').pop() === sub && g.pts && g.pts.length).slice(0, S.dfocus ? 12 : 8);
  if (gs.length < 2 || !m) return toast(`Not enough streets left to drop in ${sub || 'that suburb'}`);
  const ends = pts => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); const a = pts.reduce((b, p) => dist(p, c) > dist(b, c) ? p : b, pts[0]), b = pts.reduce((x, p) => dist(p, a) > dist(x, a) ? p : x, pts[0]); return [a, b]; };
  const items = gs.map(g => ({ g, e: ends(g.pts) })), order = [items.shift()];
  while (items.length){ const c = order[order.length - 1].e; let bi = 0, bd = 1e12; items.forEach((s, i) => { const v = Math.min(dist(c[0], s.e[0]), dist(c[0], s.e[1]), dist(c[1], s.e[0]), dist(c[1], s.e[1])); if (v < bd){ bd = v; bi = i; } }); order.push(items.splice(bi, 1)[0]); }
  const mid = s => [(s.e[0][0] + s.e[1][0]) / 2, (s.e[0][1] + s.e[1][1]) / 2], len = o => o.slice(1).reduce((a, s, i) => a + dist(mid(o[i]), mid(s)), 0);
  for (let pass = 0, better = true; better && pass < 20; pass++){ better = false; for (let a = 1; a < order.length - 1; a++) for (let b = a + 1; b < order.length; b++){ const t = [...order.slice(0, a), ...order.slice(a, b + 1).reverse(), ...order.slice(b + 1)]; if (len(t) + 1 < len(order)){ order.splice(0, order.length, ...t); better = true; } } }
  const stops = []; for (const s of order){ const prev = stops.length ? stops[stops.length - 1].b : null; const flip = prev && dist(prev, s.e[1]) < dist(prev, s.e[0]); stops.push({ g: s.g, a: flip ? s.e[1] : s.e[0], b: flip ? s.e[0] : s.e[1] }); }
  const wps = stops.flatMap(s => [s.a, s.b]); toast('Working out the walk…');
  let line = null, km = 0, legs = [];
  try { const u = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/' + wps.map(p => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';') + '?overview=full&geometries=geojson&steps=true';
    const j = await (await fetch(u, { signal: AbortSignal.timeout(15000) })).json(); if (j.code !== 'Ok' || !j.routes?.length) throw new Error(j.message || j.code);
    line = j.routes[0].geometry.coordinates; km = j.routes[0].distance / 1000; legs = j.routes[0].legs || [];
  } catch (e){ console.warn('walk route', e); for (let i = 1; i < wps.length; i++) km += dist(wps[i - 1], wps[i]) / 1000; }
  const mins = Math.round(km / 4.5 * 60) + stops.reduce((a, s) => a + s.g.ids.length, 0) / 2 | 0;
  const streetsOf = k => (S.streets || []).filter(st => `${st.street}, ${st.suburb}` === k).flatMap(st => st.paths || []);
  const f = []; stops.forEach(s => streetsOf(s.g.k).forEach(p => f.push({ type: 'Feature', properties: { k: 'glow' }, geometry: { type: 'LineString', coordinates: p } })));
  f.push({ type: 'Feature', properties: { k: 'route' }, geometry: { type: 'LineString', coordinates: line || wps.map(([a, b]) => [b, a]) } });
  walkOff(true); S.gl16walk = 1; m.getSource('walk').setData({ type: 'FeatureCollection', features: f }); sync(); extras();
  const mk = (p, cls, html, popup) => { const e = Object.assign(document.createElement('div'), { className: cls, innerHTML: html }); const k = new maplibregl.Marker({ element: e }).setLngLat([p[1], p[0]]); if (popup) k.setPopup(new maplibregl.Popup({ offset: 12 }).setHTML(popup)); S.gl16wk.push(k.addTo(m)); };
  S.gl16wk = S.gl16wk || [];
  stops.forEach((s, i) => { if (i) mk(s.a, 'wk3', `<span>${i + 1}</span>`, `<b>${i + 1}. ${esc(s.g.k)}</b><br>${s.g.ids.length} letterboxes`); });
  mk(stops[0].a, 'wks3', '<span>Start</span>'); mk(stops[stops.length - 1].b, 'wkf3', '<span>Finish</span>');
  const bb = wps.reduce((a, p) => [Math.min(a[0], p[1]), Math.min(a[1], p[0]), Math.max(a[2], p[1]), Math.max(a[3], p[0])], [180, 90, -180, -90]); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 50, duration: 700 });
  const turn = st => { const mm = st.maneuver || {}, n = st.name || 'the path', md = mm.modifier || '';
    if (mm.type === 'turn' || mm.type === 'end of road' || mm.type === 'fork') return `Turn ${md} onto ${n}`; if (mm.type === 'continue' || mm.type === 'new name') return `Keep going onto ${n}`;
    if (mm.type === 'roundabout' || mm.type === 'rotary') return `At the roundabout, take ${n}`; return null; };
  const fm = x => x < 1000 ? `${Math.round(x / 10) * 10} m` : `${(x / 1000).toFixed(1)} km`, rows = [];
  S.gl16stops = stops;
  stops.forEach((s, i) => { if (i && legs.length){ const lg = legs[2 * i - 1]; for (const st of (lg?.steps || [])){ const t = turn(st); if (t && st.distance > 5) rows.push(`<li class="go"><i>${ic2('chev', 14)}</i><span>${esc(t)}</span><em>${fm(st.distance)}</em></li>`); } }
    rows.push(`<li onclick="GL16.fitStop(${i})"><i>${i ? i + 1 : 'S'}</i><span><b>Drop along ${esc(s.g.k.split(', ')[0])}</b></span><em>${s.g.ids.length} letterboxes</em></li>`); });
  const b = document.getElementById('best'); document.getElementById('wkp3')?.remove();
  b?.insertAdjacentHTML('afterbegin', `<div id="wkp3"><div class="wkh3"><b>Walk in ${esc(sub)}</b><span>${km.toFixed(1)} km, about ${Math.round(mins / 5) * 5 || 5} min</span><button onclick="walkClear3()">Clear</button></div>
    <ol>${rows.join('')}<li class="end"><i>${ic2('check', 14)}</i><span>Finish</span></li></ol>${line ? '' : '<p>Walking directions weren\'t available, so this shows the order only.</p>'}</div>`);
  toast(`${stops.length} streets in ${sub}. Start at the green pin.`); try { walkBtn14(); } catch {} }
function walkOff(keepPanel){ (S.gl16wk || []).forEach(k => k.remove()); S.gl16wk = []; S.gl16walk = 0; S.gl?.getSource('walk')?.setData({ type: 'FeatureCollection', features: [] });
  if (!keepPanel){ document.getElementById('wkp3')?.remove(); sync(); extras(); try { walkBtn14(); } catch {} } }
GL16.fitStop = i => { const s = (S.gl16stops || [])[i]; if (!s || !S.gl) return; S.gl.fitBounds([[Math.min(s.a[1], s.b[1]), Math.min(s.a[0], s.b[0])], [Math.max(s.a[1], s.b[1]), Math.max(s.a[0], s.b[0])]], { padding: 60, maxZoom: 18, duration: 600 }); };

// (6 Dec, HAY-13) Scroll and pinch zoom use MapLibre's normal trackpad rate. The old rates were 18 times (mouse wheel) and about
// 2 times (trackpad) faster, so one flick jumped from the whole coast to single houses. Now a flick moves about 2 to 3 levels.
// The mouse wheel is a little quicker than MapLibre's own (1/200, theirs is 1/450), so 3 notches move about one level.
function wheel(m){ try { m.scrollZoom.setWheelZoomRate(1 / 200); m.scrollZoom.setZoomRate(1 / 100); } catch {} }
// Light mode: street and water names are hidden while the map moves and come back when it stops.
function lightMove16(m){ const ids = () => m.getStyle().layers.filter(l => LIGHT_MOVE.test(l.id)).map(l => l.id), set = v => { try { ids().forEach(id => m.setLayoutProperty(id, 'visibility', v)); } catch {} };
  m.on('movestart', () => set('none')); m.on('moveend', () => { if (!m.isMoving()) set('visible'); }); }
// Filters and full screen buttons on the map
function controls(el){ el.insertAdjacentHTML('beforeend', `<div class="mctl5"><button class="dfb5" onclick="event.stopPropagation();dfPanel5()"></button></div><button class="mfs5" aria-label="Full screen map" title="Full screen" onclick="event.stopPropagation();mapFs5('dmap')">${FS5_IN}</button>`);
  el._fsMap = () => ({ invalidateSize(){ try { S.gl?.resize(); } catch {} } });
  ['.mctl5', '.mfs5'].forEach(s => { const c = el.querySelector(s); ['mousedown', 'dblclick', 'wheel', 'touchstart', 'pointerdown'].forEach(ev => c.addEventListener(ev, e => e.stopPropagation())); });
  try { dfBtn5(); } catch {} }

// ---- hooks into the existing card drops code ----
const realLoadLeaflet = window.loadLeaflet;
window.loadLeaflet = function(...a){ if (S.__gl16skip) return new Promise(() => {}); return realLoadLeaflet.apply(this, a); };
window.drawDrops = (function(o){ return function(...a){
  park16();
  if (!GL16.on || S.dview === 'list' || !(S.drops || []).length) return o.apply(this, a);
  if (S.map){ try { S.map.remove(); } catch {} S.map = null; }
  S.__gl16skip = 1; let r; try { r = o.apply(this, a); } finally { S.__gl16skip = 0; }
  realLoadLeaflet().catch(() => {});                       // Leaflet still loads for the little helpers the panels use
  Promise.all([loadGL(), baseStyle()]).then(([, st]) => { if (S.tab === 'drops' && document.getElementById('dmap')) mount(st); })
    .catch(() => { GL16.on = false; window.drawDrops(...a); });
  return r; }; })(window.drawDrops);
window.drawDropLayer = (function(o){ return function(...a){ if (S.gl){ sync(); return; } return o.apply(this, a); }; })(window.drawDropLayer);
window.mapExtras3 = (function(o){ return function(...a){ if (S.gl){ extras(); return; } return o.apply(this, a); }; })(window.mapExtras3);
window.zoomBest = (function(o){ return function(i){ if (S.gl) return zoomTo((S._best || [])[i], i); return o.apply(this, arguments); }; })(window.zoomBest);
window.walk3 = (function(o){ return async function(...a){ if (S.gl) return walk(); return o.apply(this, a); }; })(window.walk3);
window.walkClear3 = (function(o){ return function(...a){ if (S.gl){ walkOff(); return; } return o.apply(this, a); }; })(window.walkClear3);
window.walkGo5 = (function(o){ return function(sub){ if (S.gl){ try { popClose5(); } catch {} S.walkSub = sub; return walk(); } return o.apply(this, arguments); }; })(window.walkGo5);
window.toggleTier = (function(o){ return function(...a){ const r = o.apply(this, a); if (S.gl) sync(); return r; }; })(window.toggleTier);
window.fitDrops5 = (function(o){ return function(...a){ const r = o.apply(this, a); try { S.gl?.resize(); } catch {} return r; }; })(window.fitDrops5);
// leaving the page parks the map off screen (kept, not rebuilt)
window.render = (function(o){ return function(...a){ park16(); return o.apply(this, a); }; })(window.render);
})();
