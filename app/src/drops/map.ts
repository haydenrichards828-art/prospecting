// The card drop map (js/16 glmap, js/24 every house). MapLibre draws the streets, pins, heat and house shapes on the
// graphics chip, so zooming never waits on a redraw. Made once and kept: leaving Card drops parks it off screen at the
// same size, and coming back puts it straight into the page with the same view.
import maplibregl, { type Map as GLMap, type StyleSpecification, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP } from '../theme';
import { API, isDemo, send, toast, type Raw } from '../live';
import { loadPipe, pipeNow } from '../pipe';
import { byId, D, V, STREET_TIERS, dropRows, isDropped, isDroppedAt, hDropped, leftIds, sval, streetTier, toggleDrop, type Group } from './data';

// light mode: no graphics chip (remote desktop, acceleration off) draws at 1x with no heat map
export const GL = (() => { let light = false, ok = true;
  try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) ok = false;
    else { const c2 = document.createElement('canvas'); light = !(c2.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c2.getContext('webgl', { failIfMajorPerformanceCaveat: true })); }
    const f = localStorage.getItem('dp_gl'); if (f === 'light') light = true; else if (f === 'force') light = false; } catch { /* old browser */ }
  return { ok, light }; })();

const VIEW: [[number, number], [number, number]] = [[150.45, -34.9], [151.2, -33.95]], AREA: [[number, number], [number, number]] = [[150.0, -35.2], [151.65, -33.65]];
const FONTS = new URL('../fonts/', location.href).href;
const OFM = 'https://tiles.openfreemap.org/styles/liberty';
const NEVER = /^poi_/, LIGHT_DROP = /^(road_one_way|highway-shield|road_shield|airport$|road_area_pattern$|.*_hatching$)/, LIGHT_MOVE = /^(highway-name|waterway_line_label|water_name)/;
const rasterStyle = (): StyleSpecification => ({ version: 8, glyphs: FONTS + '{fontstack}/{range}.pbf',
  sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap' } },
  layers: [{ id: 'land', type: 'background', paint: { 'background-color': MAP.land } }, { id: 'osm', type: 'raster', source: 'osm', paint: { 'raster-fade-duration': 0 } }] });
let base: Promise<StyleSpecification> | null = null;
export function baseStyle() { if (base) return base;
  base = fetch(OFM, { signal: AbortSignal.timeout(6000) }).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((st: Raw) => {
    delete st.sources.ne2_shaded; st.layers = st.layers.filter((l: Raw) => l.source !== 'ne2_shaded' && l.type !== 'fill-extrusion' && !NEVER.test(l.id) && !(GL.light && LIGHT_DROP.test(l.id)));
    if (st.sources.openmaptiles) st.sources.openmaptiles.attribution = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';
    st.layers.forEach((l: Raw) => { if (l.type === 'background') l.paint = { 'background-color': MAP.land }; if (l.id === 'building') delete l.maxzoom; });
    return st as StyleSpecification; }).catch(() => { base = null; return rasterStyle(); });
  return base; }
const glyph = (url: string, kind: string) => kind === 'Glyphs' && /Noto(%20| )Sans(%20| )Medium/.test(url) ? { url: FONTS + 'Noto Sans Medium/' + url.split('/').pop() } : undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ex = any;
// every street colour is as wide as the road under it (Hayden, 13 Dec: the greys didn't fill the street): the street map's
// own width for a minor road, a touch wider so it covers it at every zoom
const RW: [number, number][] = [[10, 2.5], [13, 3], [14, 3.5], [15, 5], [16, 7.5], [17, 11], [18, 17], [19, 26], [20, 40]];   // still easy to see zoomed out
const ROADW: Ex = ['interpolate', ['linear'], ['zoom'], ...RW.flat()];
const roadPx = (z: number) => { if (z <= RW[0][0]) return RW[0][1]; for (let i = 1; i < RW.length; i++) if (z <= RW[i][0]) { const [z0, w0] = RW[i - 1], [z1, w1] = RW[i]; return w0 + (w1 - w0) * (z - z0) / (z1 - z0); } return RW[RW.length - 1][1]; };
const zw = (k: number): Ex => ['interpolate', ['linear'], ['zoom'], 11, ['*', ['get', 'w'], .55 * k], 14, ['*', ['get', 'w'], .9 * k], 16, ['*', ['get', 'w'], 1.25 * k], 18, ['*', ['get', 'w'], 2 * k]];
const pinR: Ex = ['interpolate', ['linear'], ['zoom'], 11, ['max', 2.6, ['*', ['get', 'base'], .55 * 1.45]], 13, ['max', 3.5, ['*', ['get', 'base'], .7 * 1.45]], 15, ['*', ['get', 'base'], 1.45], 16, ['*', ['get', 'base'], 1.3 * 1.45], 18, ['*', ['get', 'base'], 1.9 * 1.45]];
const FC = (features: Raw[] = []): Ex => ({ type: 'FeatureCollection' as const, features });

// ---- data for the map ----
export const shownTiers = () => V.tiers;
function streetFeatures() { const ranked = D.streets.filter(x => x.n >= 3).sort((a, b) => sval(b) - sval(a)), f: Raw[] = [];
  D.streets.forEach((st, i) => { const t = streetTier(st, ranked), left = leftIds(st.ids || []), done = !left.length && (st.ids || []).some((id: number) => hDropped(id));   // done only when someone actually dropped there (Hayden, 13 Dec: whole suburbs showed done because their homes weren't loaded)
    const tier = done ? 'done' : t ? (['most', 'likely', 'some'] as const)[STREET_TIERS.indexOf(t)] : 'rest', w = done ? 4 : t ? t[3] : 2.5, rank = done ? 0 : t ? 3 - STREET_TIERS.indexOf(t) : 0;
    const props = { i, tier, w, rank }; tierOf[i] = props;
    if (onBase.has(i)) return;   // drawn on the street map's own road instead (below)
    for (const p of st.paths || []) if (p && p.length > 1) f.push({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: p } }); });
  return FC([...f, ...baseFeats.map(b => ({ type: 'Feature', properties: tierOf[b.i] || { i: b.i, tier: 'rest', w: 2.5, rank: 0 }, geometry: b.g }))]); }
// Exactly on the street (Hayden, 13 Dec: "I need this to be perfectly on the street"). Our street lines come from the
// house data and sit a little beside the drawn road. Where the street map is loaded, each of our streets is matched to the
// street map's road of the same name nearby, and its colour is drawn on that road's own line instead.
const tierOf: Raw[] = []; let baseFeats: { i: number; g: Raw }[] = [], onBase = new Set<number>();
const normName = (v: string) => String(v || '').toLowerCase().replace(/\b(street|st|road|rd|avenue|ave|av|drive|dr|place|pl|close|cl|crescent|cres|cr|parade|pde|lane|ln|way|wy|court|ct|circuit|cct|terrace|tce|grove|gr|highway|hwy|boulevard|bvd|blvd|esplanade|esp|glen|gln)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
let byName: Map<string, number[]> | null = null, byNameOf: Raw[] | null = null; const pathCache = new Map<number, Path[]>();
function baseMatch(m: GLMap) { if (!m.getSource('openmaptiles')) return false;
  if (byNameOf !== D.streets) { byName = new Map(); D.streets.forEach((st, i) => { const k = normName(st.street); if (!k) return; const a = byName!.get(k); if (a) a.push(i); else byName!.set(k, [i]); }); byNameOf = D.streets; pathCache.clear(); }
  const out: { i: number; g: Raw }[] = [], hit = new Set<number>();
  for (const f of m.querySourceFeatures('openmaptiles', { sourceLayer: 'transportation_name' })) { const name = f.properties.name || f.properties['name:latin']; if (!name) continue;
    const cand = byName!.get(normName(name)); if (!cand) continue; const g = f.geometry as Raw, lines: number[][][] = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [];
    for (const c of lines) { if (c.length < 2) continue; const mid = c[Math.floor(c.length / 2)]; let bi = -1, bd = 90;
      for (const i of cand) { let ps = pathCache.get(i); if (!ps) { ps = (D.streets[i].paths || []).filter((q: number[][]) => q && q.length > 1).map(pathOf) as Path[]; pathCache.set(i, ps); }
        if (!ps) continue;
        for (const P of ps) { const d = proj(P, mid).d; if (d < bd) { bd = d; bi = i; } } }
      if (bi >= 0) { out.push({ i: bi, g: { type: 'LineString', coordinates: c } }); hit.add(bi); } } }
  baseFeats = out; onBase = hit; return true; }
type Block = { lat: number; lng: number; xs: Raw[]; left: Raw[] };
let blocks: Block[] = [];
function pinFeatures() { const rows = dropRows().filter(x => x.lat != null), max = Math.max(1, ...rows.map(x => Number(x.score) || 0)), b = new Map<string, Block>();
  for (const x of rows) { const k = x.lat.toFixed(6) + ',' + x.lng.toFixed(6); const o: Block = b.get(k) || { lat: x.lat, lng: x.lng, xs: [], left: [] }; o.xs.push(x); b.set(k, o); }
  blocks = []; const f: Raw[] = [];
  for (const o of b.values()) { o.left = o.xs.filter(x => !isDropped(x)); const sc = o.xs.reduce((a, x) => a + (Number(x.score) || 0), 0) / o.xs.length, t = sc / max, many = o.xs.length > 1, d = !o.left.length;
    f.push({ type: 'Feature', properties: { b: blocks.length, d: d ? 1 : 0, t, base: d ? 2.5 : 3 + t * 2.5 + (many ? 1 : 0), many: many ? 1 : 0 }, geometry: { type: 'Point', coordinates: [o.lng, o.lat] } }); blocks.push(o); }
  return FC(f); }
const sig = (fc: Raw) => { let h = fc.features.length; for (const f of fc.features) { const q = f.properties, c = f.geometry.coordinates; h = (h * 31 + (q.d | 0) * 7 + Math.round((q.t || 0) * 1e3) + (q.rank | 0) * 13 + (q.i | 0) * 3 + Math.round((q.w || 0) * 10) * 17 + String(q.tier || '').length + Math.round(((c[0] && c[0][0]) || c[0]) * 1e5)) | 0; } return h; };
function setIf(m: GLMap, id: string, fc: Ex) { const src = m.getSource(id) as (GeoJSONSource & { __sig?: number }) | undefined; if (!src) return; const k = sig(fc); if (src.__sig === k) return; src.__sig = k; src.setData(fc); }

// ---- popups: plain DOM so the buttons work without strings of code ----
type PopLine = string | { grey: string } | { tone: string; text: string };
function popEl(title: string, lines: PopLine[], btn?: { label: string; main?: boolean; run: () => void }) {
  const el = document.createElement('div'); el.className = 'dp-pop'; const b = document.createElement('b'); b.textContent = title; el.appendChild(b);
  for (const l of lines) { const s = document.createElement('div'); if (typeof l === 'string') s.textContent = l; else if ('grey' in l) { s.className = 'dp-grey'; s.textContent = l.grey; } else { s.className = 'dp-tier dp-' + l.tone; s.textContent = l.text; } el.appendChild(s); }
  if (btn) { const x = document.createElement('button'); x.className = btn.main ? 'dp-btn dp-main' : 'dp-btn'; x.textContent = btn.label; x.onclick = () => { pop?.remove(); btn.run(); }; el.appendChild(x); }
  return el; }
let pop: maplibregl.Popup | null = null, ask: ((q: string, ok: string) => Promise<boolean>) | undefined;
function showPop(m: GLMap, ll: maplibregl.LngLatLike, el: HTMLElement, w = '280px') { pop?.remove(); pop = new maplibregl.Popup({ maxWidth: w, offset: 10 }).setLngLat(ll).setDOMContent(el).addTo(m); return pop; }
const dropAddr = (x: Raw) => `${[x.unit && x.unit + '/', x.house_number].filter(Boolean).join('')} ${x.street || ''}`.trim();
function pinPop(m: GLMap, ll: maplibregl.LngLatLike, i: number) { const o = blocks[i]; if (!o) return; const x = o.xs[0], many = o.xs.length > 1, d = !o.left.length;
  showPop(m, ll, popEl(many ? `${x.house_number || ''} ${x.street || ''}, ${o.xs.length} units` : dropAddr(x), [x.suburb || '', { grey: many ? `${o.left.length} of ${o.xs.length} letterboxes to drop` : String((x.reasons || [])[0] || '') }],
    d ? { label: 'Undo dropped', run: () => toggleDrop(o.xs.map(y => y.id), true) } : { label: many ? 'Mark building dropped' : 'Mark dropped', main: true, run: () => toggleDrop(o.left.map(y => y.id), false, ask) })); }
function streetPop(m: GLMap, ll: maplibregl.LngLatLike, i: number, tier: string) { const st = D.streets[i]; if (!st) return; const t = ({ most: STREET_TIERS[0], likely: STREET_TIERS[1], some: STREET_TIERS[2] } as Record<string, typeof STREET_TIERS[0]>)[tier], left = leftIds(st.ids || []);
  const lines: PopLine[] = []; if (t) lines.push({ tone: t[2], text: t[0] }); else if (st.n < 3) lines.push({ grey: 'Too few houses known to rate' });
  lines.push(`Likely to sell score ${Math.round(sval(st))}, ${st.n} address${st.n === 1 ? '' : 'es'}`); if (!left.length) lines.push({ grey: 'All dropped' });
  showPop(m, ll, popEl(`${st.street}, ${st.suburb}`, lines, left.length ? { label: `Mark street dropped (${left.length})`, main: true, run: () => toggleDrop(left, false, ask) } : undefined)); }
async function housePop(m: GLMap, ll: maplibregl.LngLatLike, ids: number[], n?: string) {
  if (!ids.length) { showPop(m, ll, popEl(n || 'House', [{ grey: 'No home recorded in this building' }]), '240px'); return; }
  const p = showPop(m, ll, popEl(n || 'House', [{ grey: 'Loading' }]), '260px'); let x: Raw | null = null; try { x = isDemo() ? { address: n, suburb: '' } : await send('house', { id: ids[0] }, { fn: 'edits' }); } catch { /* shows the number */ }
  if (pop !== p) return; const left = ids.filter(i => !hDropped(i)), addr = x && x.address ? (ids.length > 1 ? String(x.address).replace(/^\d+[A-Za-z]?\//, '') : x.address) : (n || 'House');
  const lines: PopLine[] = [(x && x.suburb) || '']; if (ids.length > 1) lines.push({ grey: `${ids.length} homes in this building` }); else if (x && 'has_phone' in x) lines.push({ grey: x.has_phone ? 'On the call lists' : 'Not one of the best to drop' });
  showPop(m, ll, popEl(addr, lines, left.length ? { label: ids.length > 1 ? 'Mark all dropped' : 'Mark dropped', main: true, run: () => toggleDrop(left, false, ask) } : { label: 'Undo dropped', run: () => toggleDrop(ids, true) }), '260px'); }

// ---- house shapes from the map tile files (real app only), coloured grey when dropped and blue when one of the best ----
const TILE_URL = API.replace(/\/functions\/v1\/api$/, '') + '/storage/v1/object/public/maptiles/b2/{z}/{x}/{y}.pbf', BLD_Z = 14;
function blds(m: GLMap) { if (isDemo() || m.getSource('bld')) return;
  m.addSource('bld', { type: 'vector', tiles: [TILE_URL], minzoom: 14, maxzoom: 15, bounds: [150.70, -34.62, 150.98, -34.23], attribution: 'Houses © Overture Maps' });
  const DROP: Ex = ['boolean', ['feature-state', 'd'], false], BEST: Ex = ['boolean', ['feature-state', 'b'], false], fade = (z: number): Ex => ['interpolate', ['linear'], ['zoom'], z, 0, z + .4, 1];
  m.addLayer({ id: 'bld-fill', type: 'fill', source: 'bld', 'source-layer': 'b', minzoom: BLD_Z, paint: { 'fill-color': ['case', ['boolean', ['feature-state', 'h'], false], MAP.pin, DROP, MAP.painted, BEST, MAP.bldBest, MAP.bldFill], 'fill-opacity': ['interpolate', ['linear'], ['zoom'], BLD_Z, 0, BLD_Z + .4, .95] } });
  m.addLayer({ id: 'bld-line', type: 'line', source: 'bld', 'source-layer': 'b', minzoom: BLD_Z, paint: { 'line-color': ['case', BEST, MAP.pin, MAP.bldLine], 'line-width': ['case', BEST, 1.6, .7], 'line-opacity': fade(BLD_Z) } });
  m.addLayer({ id: 'bld-num', type: 'symbol', source: 'bld', 'source-layer': 'b', minzoom: 16.4, layout: { 'text-field': ['coalesce', ['get', 'n'], ''], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 16.4, 10, 18, 13, 19, 15], 'text-max-width': 6, 'text-padding': 1 },
    paint: { 'text-color': ['case', DROP, MAP.white, MAP.num], 'text-halo-color': ['case', DROP, MAP.painted, MAP.numHalo], 'text-halo-width': .8, 'text-opacity': fade(16.4) } });
  m.addLayer({ id: 'bld-loose', type: 'circle', source: 'bld', 'source-layer': 'h', minzoom: 15, paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], BLD_Z, 2, 18, 5], 'circle-color': ['case', DROP, MAP.done, MAP.bldFill], 'circle-stroke-color': MAP.bldLine, 'circle-stroke-width': .8, 'circle-opacity': fade(15), 'circle-stroke-opacity': fade(15) } });
  m.addLayer({ id: 'bld-lnum', type: 'symbol', source: 'bld', 'source-layer': 'h', minzoom: 16.4, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': 11, 'text-offset': [0, 1], 'text-padding': 1 }, paint: { 'text-color': MAP.num, 'text-halo-color': MAP.white, 'text-halo-width': 1.2, 'text-opacity': fade(16.4) } });
  let t = 0; m.on('sourcedata', e => { if (e.sourceId === 'bld' && e.isSourceLoaded) { clearTimeout(t); t = window.setTimeout(() => { if (!m.isMoving()) { bstate(); if (HL.k) houses(); } }, 60); } });
  let mt = 0; m.on('movestart', () => clearTimeout(mt)); m.on('moveend', () => { clearTimeout(mt); mt = window.setTimeout(() => { if (!m.isMoving()) { bstate(); if (HL.k) houses(); prefetch(m); } }, 120); }); prefetch(m); }
const vst = new Map<number, number>(), vsth = new Map<number, boolean>();
function bstate(all = false) { const m = S.m; if (!m || !m.getSource('bld') || m.getZoom() < 14.8) return; const best = new Set(dropRows().filter(x => !isDropped(x)).map(x => x.id));
  for (const f of m.querySourceFeatures('bld', { sourceLayer: 'b' })) { if (f.id == null || !f.properties.p) continue; const p = String(f.properties.p).split(',').map(Number), d = p.every(hDropped), b = !d && p.some(x => best.has(x)), g = !d && p.some(x => gIds.has(x)), h = false, v = (d ? 1 : 0) | (b ? 2 : 0) | (h ? 4 : 0) | (g ? 8 : 0);
    if (vst.get(+f.id) !== v || all) { m.setFeatureState({ source: 'bld', sourceLayer: 'b', id: f.id }, { d: d || g, b, h }); vst.set(+f.id, v); } }
  for (const f of m.querySourceFeatures('bld', { sourceLayer: 'h' })) { if (f.id == null) continue; const d = hDropped(+f.id) || gIds.has(+f.id); if (vsth.get(+f.id) !== d || all) { m.setFeatureState({ source: 'bld', sourceLayer: 'h', id: f.id }, { d }); vsth.set(+f.id, d); } } }
const pre = new Set<string>();
function prefetch(m: GLMap) { if (m.getZoom() < 12.5) return; const b = m.getBounds(), w = b.getEast() - b.getWest(), h = b.getNorth() - b.getSouth();
  const W = Math.max(150.70, b.getWest() - w), E = Math.min(150.98, b.getEast() + w), N = Math.min(-34.23, b.getNorth() + h), So = Math.max(-34.62, b.getSouth() - h); if (W >= E || So >= N) return;
  const tx = (lon: number, z: number) => Math.floor((lon + 180) / 360 * 2 ** z), ty = (lat: number, z: number) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  const urls: string[] = []; for (const z of [14, 15]) for (let x = tx(W, z); x <= tx(E, z); x++) for (let y = ty(N, z); y <= ty(So, z); y++) { const u = TILE_URL.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)); if (!pre.has(u)) urls.push(u); }
  const go = urls.slice(0, 60); go.forEach(u => pre.add(u)); let i = 0; const next = () => { const u = go[i++]; if (!u) return; fetch(u, { cache: 'force-cache' }).catch(() => pre.delete(u)).finally(next); }; for (let k = 0; k < 4; k++) next(); }

// ---- the one map ----
const S: { m: GLMap | null; host: HTMLDivElement | null; walk: boolean; labels: Map<string, maplibregl.Marker>; wk: maplibregl.Marker[]; sales: Raw[] | null; pipe: Raw[] | null } = { m: null, host: null, walk: false, labels: new Map(), wk: [], sales: null, pipe: null };
export const theMap = () => S.m;
let lastSize = [800, 600];
export function parkMap() { const h = S.host; if (!h || !h.parentNode) return; let p = document.getElementById('dp-park'); if (!p) { p = document.createElement('div'); p.id = 'dp-park'; p.setAttribute('aria-hidden', 'true'); document.body.appendChild(p); }
  if (h.parentNode === p) return; const r = h.getBoundingClientRect(); if (r.width > 0) lastSize = [r.width, r.height]; p.style.cssText = `position:fixed;left:-20000px;top:0;width:${Math.round(lastSize[0])}px;height:${Math.round(lastSize[1])}px;visibility:hidden;pointer-events:none;contain:strict`;
  pop?.remove(); p.appendChild(h); }
// what is to be shown as soon as the map is ready: only the last thing asked for
let pend: (() => void) | null = null;
export const whenMap = (f: () => void) => { if (!GL.ok || S.m?.getSource('hh')) { pend = null; f(); } else pend = f; };
// phones open on the lists (30 Dec): the map gets ready out of sight, at the size it will be, so it's there when its tab is pressed
export function warmMap(w: number, h: number, askFn: (q: string, ok: string) => Promise<boolean>) { if (!GL.ok || S.host || !w || !h) return; lastSize = [w, h]; padMap(68, 68);
  let p = document.getElementById('dp-park'); if (!p) { p = document.createElement('div'); p.id = 'dp-park'; p.setAttribute('aria-hidden', 'true'); document.body.appendChild(p); }
  p.style.cssText = `position:fixed;left:-20000px;top:0;width:${Math.round(w)}px;height:${Math.round(h)}px;visibility:hidden;pointer-events:none;contain:strict`; mountMap(p, askFn); }
// buttons sit over the top and bottom of a phone's map, so what's shown is centred between them
let pad = { top: 0, bottom: 0, left: 0, right: 0 };
export const padMap = (top: number, bottom: number) => { pad = { ...pad, top, bottom }; try { S.m?.setPadding(pad); } catch { /* not ready */ } };
export async function mountMap(el: HTMLElement, askFn: (q: string, ok: string) => Promise<boolean>) { ask = askFn;
  if (S.m && S.host) { el.appendChild(S.host); try { S.m.resize(); } catch { /* hidden */ } if (!S.walk) { sync(); extras(); } return; }
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;inset:0'; el.appendChild(host); S.host = host;
  const style = await baseStyle(); if (S.host !== host) return;
  const pts = dropRows().filter(x => x.lat != null);
  const m = new maplibregl.Map({ container: host, style, transformRequest: glyph as Ex, center: [150.91, -34.36], zoom: 11.5, maxZoom: 18, minZoom: 7, maxBounds: AREA, pixelRatio: GL.light ? 1 : Math.min(devicePixelRatio || 1, 2), keyboard: true, maxTileCacheSize: 600, cancelPendingTileRequestsWhileZooming: false, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false });
  S.m = m; m.setPadding(pad); m.touchZoomRotate.disableRotation(); try { m.scrollZoom.setWheelZoomRate(1 / 200); m.scrollZoom.setZoomRate(1 / 100); } catch { /* old */ }
  if (GL.light) { const ids = () => m.getStyle().layers.filter(l => LIGHT_MOVE.test(l.id)).map(l => l.id), set = (v: 'none' | 'visible') => { try { ids().forEach(id => m.setLayoutProperty(id, 'visibility', v)); } catch { /* loading */ } };
    m.on('movestart', () => set('none')); m.on('moveend', () => { if (!m.isMoving()) set('visible'); }); }
  const fold = () => host.querySelector('.maplibregl-compact-show')?.classList.remove('maplibregl-compact-show'); fold(); m.once('load', fold);
  const floor = () => { try { const c = m.cameraForBounds(VIEW, { padding: 0 }); if (c && c.zoom != null && isFinite(c.zoom)) m.setMinZoom(Math.max(8.5, c.zoom)); } catch { /* sizing */ } }; floor(); m.on('resize', floor);
  if (pts.length) { const bb = pts.reduce((a, x) => [Math.min(a[0], x.lng), Math.min(a[1], x.lat), Math.max(a[2], x.lng), Math.max(a[3], x.lat)], [180, 90, -180, -90]); m.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], { padding: 20, duration: 0 }); }
  new ResizeObserver(() => { try { if (host.offsetWidth && host.isConnected && host.parentElement?.id !== 'dp-park') { lastSize = [host.offsetWidth, host.offsetHeight]; m.resize(); } } catch { /* gone */ } }).observe(host);
  m.on('load', () => { if (S.m !== m) return;
    m.addSource('streets', { type: 'geojson', data: streetFeatures(), tolerance: .6, maxzoom: 15 }); m.addSource('pins', { type: 'geojson', data: pinFeatures(), maxzoom: 14 });
    for (const id of ['hi', 'hh', 'ext', 'walk', 'dropline', 'glive']) m.addSource(id, { type: 'geojson', data: FC() });
    const H = MAP.heat; m.addLayer({ id: 'heat', type: 'heatmap', source: 'pins', filter: ['==', ['get', 'd'], 0], maxzoom: 19, paint: { 'heatmap-weight': ['max', .15, ['get', 't']], 'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 10, .6, 16, 1.6],
      'heatmap-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 10, 10, 13, 22, 16, 44, 18, 90], 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, H[0], .15, H[1], .35, H[2], .55, H[3], .75, H[4], 1, H[5]], 'heatmap-opacity': .8 } });
    m.addLayer({ id: 'streets', type: 'line', source: 'streets', layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': ['get', 'rank'] }, paint: { 'line-color': ['match', ['get', 'tier'], 'most', MAP.most, 'likely', MAP.likely, 'some', MAP.some, 'done', MAP.painted, MAP.rest], 'line-opacity': ['match', ['get', 'tier'], 'rest', .75, .9], 'line-width': ROADW } });
    m.addLayer({ id: 'streets-done', type: 'line', source: 'streets', filter: ['==', ['get', 'tier'], 'done'], layout: { 'line-cap': 'butt' }, paint: { 'line-color': MAP.doneDash, 'line-width': zw(.5), 'line-dasharray': [2, 2] } });
    m.addLayer({ id: 'streets-hit', type: 'line', source: 'streets', paint: { 'line-color': MAP.black, 'line-opacity': .001, 'line-width': 22 } });
    m.addLayer({ id: 'hi-casing', type: 'line', source: 'hi', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.white, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 7, 16, 14, 18, 20] } });
    m.addLayer({ id: 'hi-line', type: 'line', source: 'hi', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.pin, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 4, 16, 8, 18, 12] } });
    blds(m);
    m.addLayer({ id: 'pins', type: 'circle', source: 'pins', maxzoom: 16.8, layout: { 'circle-sort-key': ['-', 1, ['get', 'd']] }, paint: { 'circle-radius': pinR, 'circle-color': ['case', ['==', ['get', 'd'], 1], MAP.painted, MAP.pin],
      'circle-opacity': ['interpolate', ['linear'], ['zoom'], 16, ['case', ['==', ['get', 'd'], 1], .75, 1], 16.7, 0], 'circle-stroke-color': MAP.white, 'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 16, 1, 16.7, 0], 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 11, .6, 14, ['case', ['==', ['get', 'many'], 1], 2, 1.4]] } });   // from far away a thin line, so the dots don't bury the town names
    m.addLayer({ id: 'walk-glow', type: 'line', source: 'walk', filter: ['==', ['get', 'k'], 'glow'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.walkGlow, 'line-opacity': .5, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 9, 17, 18] } });
    m.addLayer({ id: 'walk-casing', type: 'line', source: 'walk', filter: ['==', ['get', 'k'], 'route'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.walkCase, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 6, 17, 10] } });
    m.addLayer({ id: 'walk-line', type: 'line', source: 'walk', filter: ['==', ['get', 'k'], 'route'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.walkLine, 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 3.5, 17, 6] } });
    m.addLayer({ id: 'ext-dot', type: 'circle', source: 'ext', paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'c'], 'circle-stroke-color': ['get', 'sc'], 'circle-stroke-width': ['get', 'sw'] } });
    // the green stretch of each street that has been dropped, drawn on the street like the coloured streets (Hayden, 13 Dec)
    m.addLayer({ id: 'dropline', type: 'line', source: 'dropline', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.painted, 'line-width': ROADW } });
    m.addLayer({ id: 'glive', type: 'line', source: 'glive', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': MAP.painted, 'line-width': ROADW } });
    slideSetup(m);
    // the picked street's houses: the house itself in blue with its number in white (Hayden, 29 Dec: the circles were messy)
    m.addLayer({ id: 'hh', type: 'fill', source: 'hh', filter: ['==', ['geometry-type'], 'Polygon'], paint: { 'fill-color': ['case', ['==', ['get', 'd'], 1], MAP.painted, MAP.pin] } });
    m.addLayer({ id: 'hh-line', type: 'line', source: 'hh', filter: ['==', ['geometry-type'], 'Polygon'], minzoom: 15, paint: { 'line-color': MAP.white, 'line-width': 1 } });
    const fits = (k: number): Ex => ['case', ['>=', ['*', ['get', 's'], k], 6.5], 1, 0];   // a number only shows once it fits inside its house
    m.addLayer({ id: 'hh-n', type: 'symbol', source: 'hh', filter: ['==', ['geometry-type'], 'Point'], minzoom: 15, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-max-width': 40, 'text-allow-overlap': true, 'text-ignore-placement': true,
      'text-size': ['interpolate', ['exponential', 2], ['zoom'], 15, ['min', 12, ['/', ['get', 's'], 2]], 16, ['min', 12, ['get', 's']], 17, ['min', 14, ['*', ['get', 's'], 2]], 18, ['min', 17, ['*', ['get', 's'], 4]]] },
      paint: { 'text-color': MAP.white, 'text-halo-color': ['case', ['==', ['get', 'd'], 1], MAP.painted, MAP.pin], 'text-halo-width': 1.5, 'text-opacity': ['step', ['zoom'], fits(.5), 15.25, fits(.6), 15.5, fits(.71), 15.75, fits(.84), 16, fits(1), 16.5, fits(1.4), 17, fits(2), 18, fits(4)] } });
    sync(); extras(); const f = pend; pend = null; if (f) setTimeout(f, 0);
    m.on('click', e => { if (Date.now() - slidEnd < 400) return; const layers = ['hh', 'pins', 'ext-dot', 'bld-fill', 'bld-loose', 'streets-hit'].filter(id => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none');
      const hit = m.queryRenderedFeatures([[e.point.x - 6, e.point.y - 6], [e.point.x + 6, e.point.y + 6]], { layers });
      const hh = hit.find(h => h.layer.id === 'hh'); if (hh) { const ids = String(hh.properties.ids).split(',').map(Number); if (ids.length === 1) toggleDrop(ids, hh.properties.d === 1); else housePop(m, e.lngLat, ids, hh.properties.n); return; }
      if (HL.on) { const st = hit.find(h => h.layer.id === 'streets-hit'); let x = st ? D.streets[st.properties.i] : null;
        if (!x) { const roads = m.queryRenderedFeatures([[e.point.x - 10, e.point.y - 10], [e.point.x + 10, e.point.y + 10]]).filter(f => f.sourceLayer === 'transportation_name' || (f.sourceLayer === 'transportation' && f.properties.name)), nm = roads.map(f => String(f.properties.name || '')).find(Boolean);
          if (nm) { const key = (v: string) => v.toLowerCase().replace(/\b(street|st|road|rd|avenue|ave|drive|dr|place|pl|close|cl|crescent|cres|parade|pde|lane|ln|way|court|ct|circuit|cct)\b/g, '').replace(/\s+/g, ' ').trim();
            const c = [e.lngLat.lng, e.lngLat.lat], near = (y: Raw) => Math.min(...(y.paths || []).flat().map((q: number[]) => (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2));
            x = D.streets.filter(y => key(y.street) === key(nm)).sort((a, b) => near(a) - near(b))[0] || null;
            if (!x) { toast(`No houses to drop on ${nm}`); return; } } }
        if (x) { zoomTo({ k: `${x.street}, ${x.suburb}`, n: x.n, avg: 0, ids: x.ids || [], pts: [] }, -1, false); return; } }
      const f = hit.find(h => h.layer.id === 'pins') || hit.find(h => h.layer.id === 'bld-fill' || h.layer.id === 'bld-loose') || hit.find(h => h.layer.id === 'ext-dot') || hit.find(h => h.layer.id === 'streets-hit');
      if (!f) { clearHi(); pop?.remove(); return; }
      if (f.layer.id === 'bld-fill') { if (!f.properties.p && m.getZoom() < 15) { showPop(m, e.lngLat, popEl('House', [{ grey: 'Zoom in a little to pick this house' }]), '220px'); return; } housePop(m, e.lngLat, f.properties.p ? String(f.properties.p).split(',').map(Number) : [], f.properties.n); return; }
      if (f.layer.id === 'bld-loose') { housePop(m, (f.geometry as Raw).coordinates, [+(f.id ?? 0)], f.properties.n); return; }
      if (f.layer.id === 'pins') { pinPop(m, (f.geometry as Raw).coordinates, f.properties.b); return; }
      if (f.layer.id === 'ext-dot') { const x = JSON.parse(f.properties.pop); showPop(m, (f.geometry as Raw).coordinates, popEl(x.t, x.l)); return; }
      streetPop(m, e.lngLat, f.properties.i, f.properties.tier); });
    for (const id of ['hh', 'pins', 'bld-fill', 'bld-loose', 'ext-dot', 'streets-hit']) { m.on('mouseenter', id, () => { m.getCanvas().style.cursor = 'pointer'; }); m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; }); }
    m.on('moveend', labels);
    let bt = 0; const rebase = () => { clearTimeout(bt); bt = window.setTimeout(() => { if (m.isMoving()) return; if (baseMatch(m)) setIf(m, 'streets', streetFeatures()); }, 150); };
    m.on('moveend', rebase); m.on('sourcedata', e => { if (e.sourceId === 'openmaptiles' && e.isSourceLoaded) rebase(); }); rebase(); }); }

// layers on or off from Filters, street colours, fresh data after a drop is marked
export function sync() { const m = S.m; if (!m || !m.getSource('pins')) return; pop?.remove();
  setIf(m, 'pins', pinFeatures()); setIf(m, 'streets', streetFeatures());
  const vis = (id: string, on: boolean) => { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', on && !S.walk ? 'visible' : 'none'); };
  vis('pins', V.lays.has('pins')); vis('heat', V.lays.has('heat') && !GL.light); ['streets', 'streets-hit'].forEach(id => vis(id, V.lays.has('streets'))); vis('streets-done', false);
  // done is green (Hayden, 13 Dec): streets coloured with Highlight show as done streets, so only with Streets and Done on
  vis('dropline', V.lays.has('streets') && V.tiers.has('done'));
  const shown = [...V.tiers]; m.setFilter('streets', ['in', ['get', 'tier'], ['literal', shown]]); m.setFilter('streets-hit', ['in', ['get', 'tier'], ['literal', shown]]);
  m.setFilter('streets-done', ['all', ['==', ['get', 'tier'], 'done'], ['in', 'done', ['literal', shown]]]);
  if (HL.on && !S.walk) { m.setLayoutProperty('streets-hit', 'visibility', 'visible'); m.setFilter('streets-hit', null); }   // Highlight: every street can be tapped, shown or not
  (m.getSource('dropline') as GeoJSONSource | undefined)?.setData(FC(joinGaps(strokeFC())));
  bstate(true); houses(); }
const k = (v: number) => v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'm' : '$' + Math.round(v / 1e3) + 'k';
export const extraCounts = () => ({ pipe: (S.pipe || []).filter(x => x.lat != null && ['appraisal', 'listed'].includes(x.stage)).length, sales: S.sales ? S.sales.length : null });
// our appraisals and listings, and recent sales, as dots
export async function extras(after?: () => void) { const m = S.m; if (!m || !m.getSource('ext')) return; const f: Raw[] = [];
  if (V.mx.pipe && !pipeNow()) await loadPipe(); S.pipe = pipeNow() || [];
  try { if (V.mx.sales && !S.sales) S.sales = isDemo() ? demoSales() : (await send('recent_sales', {})).rows || []; } catch { S.sales = []; }
  for (const x of V.mx.pipe ? (S.pipe || []) : []) { if (x.lat == null || !['appraisal', 'listed'].includes(x.stage)) continue; const l = x.stage === 'listed';
    f.push({ type: 'Feature', properties: { r: 8, c: l ? MAP.listed : MAP.appraisal, sc: MAP.white, sw: 3, pop: JSON.stringify({ t: l ? 'Our listing' : 'Our appraisal', l: [[x.street_address, x.suburb].filter(Boolean).join(', '), { grey: 'Drop the neighbours' }] }) }, geometry: { type: 'Point', coordinates: [x.lng, x.lat] } }); }
  for (const s of V.mx.sales ? (S.sales || []) : []) f.push({ type: 'Feature', properties: { r: 4.5, c: MAP.sale, sc: MAP.saleRing, sw: 1.5, pop: JSON.stringify({ t: 'Sold ' + k(+s.price), l: [`${s.addr}, ${s.suburb || ''}`, { grey: new Date(s.d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) }] }) }, geometry: { type: 'Point', coordinates: [+s.lng, +s.lat] } });
  const src = m.getSource('ext') as GeoJSONSource & { __sig?: string }, js = JSON.stringify(f); if (src.__sig !== js) { src.__sig = js; src.setData(FC(f)); }
  m.setLayoutProperty('ext-dot', 'visibility', S.walk ? 'none' : 'visible'); labels(); after?.(); }
function demoSales() { const xs = D.drops.filter(x => x.lat != null); return xs.filter((_, i) => i % 23 === 5).map((x, i) => ({ addr: `${x.house_number} ${x.street}`, suburb: x.suburb, lat: x.lat + .0003, lng: x.lng + .0003, price: 900000 + i * 137000, d: new Date(Date.now() - (i + 2) * 6 * 864e5).toISOString() })); }
// close in: sale prices on the map, only for what is on screen
function labels() { const m = S.m; if (!m) return; const old = S.labels, next = new Map<string, maplibregl.Marker>();
  if (m.getZoom() >= 16 && !S.walk && V.mx.sales) { const bb = m.getBounds();
    for (const s of S.sales || []) { const ll: [number, number] = [+s.lng, +s.lat]; if (!bb.contains(ll)) continue; const key = ll.join(',') + s.price;
      if (!next.has(key)) { let mk = old.get(key); if (!mk) { const e = document.createElement('div'); e.className = 'dp-sale'; e.textContent = k(+s.price); mk = new maplibregl.Marker({ element: e }).setLngLat(ll).addTo(m); } next.set(key, mk); } } }
  old.forEach((mk, key) => { if (!next.has(key)) mk.remove(); }); S.labels = next; }

// Going somewhere on the map (Hayden, 29 Dec: "it goes too fast for the map to actually load"). Close by, it slides. Further
// away, flying there only showed blank squares, so the old picture stays up until the new place is drawn, then fades across.
let going = 0, cover: HTMLCanvasElement | null = null;
function goTo(m: GLMap, box: [[number, number], [number, number]], padding: number, maxZoom: number) {
  const cam = m.cameraForBounds(box, { padding, maxZoom }), host = m.getContainer(), n = ++going; if (!cam || !cam.center || cam.zoom == null) return;
  const to = m.project(cam.center as maplibregl.LngLatLike), w = host.clientWidth, h = host.clientHeight, near = !cover && Math.abs(to.x - w / 2) < w * .5 && Math.abs(to.y - h / 2) < h * .5 && Math.abs(cam.zoom - m.getZoom()) < 1;
  if (near) { m.easeTo({ ...cam, duration: 500 }); return; }
  m.stop();
  const jump = () => { let seen = 0; m.jumpTo(cam);
    const end = () => { clearTimeout(cap); m.off('render', look); const c = cover; if (n !== going || !c) return; cover = null; c.style.opacity = '0'; setTimeout(() => c.remove(), 280); };
    const look = () => { if (n !== going) { m.off('render', look); clearTimeout(cap); return; } if (++seen > 2 && m.areTilesLoaded()) end(); else m.triggerRepaint(); }, cap = setTimeout(end, 2500);
    m.on('render', look); m.triggerRepaint(); };
  if (cover) { jump(); return; }   // pressed another before the last one was ready: the same picture stays up
  m.once('render', () => { if (n !== going) return; try { const g = m.getCanvas(), c = document.createElement('canvas'); c.width = g.width; c.height = g.height; c.getContext('2d')!.drawImage(g, 0, 0); c.className = 'dp-cover'; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;transition:opacity 260ms ease'; host.appendChild(c); cover = c; } catch { /* no picture: it just goes there */ }
    setTimeout(jump); });
  m.triggerRepaint(); }

// tapping a street or suburb in the list lights it up
export function clearHi() { (S.m?.getSource('hi') as GeoJSONSource | undefined)?.setData(FC()); HL.k = null; houses(); hiCb?.(-1); }
// Highlight (Hayden, 13 Dec: people may not do the whole street): the street lit up and every house on it as a numbered
// dot, blue to drop, grey dropped. Tap a house to tick it, tap again to undo. With Highlight on, tapping a street on the
// map highlights it instead of opening its details.
export const HL: { on: boolean; k: string | null } = { on: false, k: null };
let hiIds = new Set<number>();
function houses() { const m = S.m, src = m?.getSource('hh') as GeoJSONSource | undefined; if (!src) return; const k = HL.k;
  if (!k) { hiIds = new Set(); drawn = []; src.setData(FC()); bare(m!); bstate(true); return; }
  const one = D.streets.filter(st => `${st.street}, ${st.suburb}` === k), ids = new Set<number>(one.flatMap(st => st.ids || [])), rows = ids.size ? D.drops.filter(x => ids.has(x.id)) : focusRowsFor(k);
  hiIds = new Set(rows.map(x => x.id)); bstate(true);
  src.setData(FC(shapes(m!, rows.filter(x => x.lat != null)))); bare(m!); }
// while a street is picked, its houses lose the dot, the ring and the grey number they normally have, so nothing doubles up
let drawn: number[] = [];
function bare(m: GLMap) { const set = (id: string, f: Ex) => { if (m.getLayer(id)) m.setFilter(id, f); }, no = (key: Ex, l: number[]): Ex => l.length ? ['!', ['in', key, ['literal', l]]] : null;
  set('pins', no(['get', 'b'], hiIds.size ? blocks.flatMap((o, i) => o.xs.every((x: Raw) => hiIds.has(x.id)) ? [i] : []) : [])); const ids = no(['id'], [...hiIds]); set('bld-loose', ids); set('bld-lnum', ids); set('bld-num', no(['id'], drawn)); }
// Each house's own shape: the one it is linked to, else the one its spot is on or right beside. Flats in one building share
// it, first to last (1-17/42). A house with no shape on the map gets a small square where it stands.
type Ring = number[][];
const inside = (q: number[], ring: Ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const KY = 110900, KX = 111320 * Math.cos(34.4 * Math.PI / 180);   // metres in a degree here
const away = (q: number[], ring: Ring) => { let best = Infinity; for (let i = 1; i < ring.length; i++) { const ax = (ring[i - 1][0] - q[0]) * KX, ay = (ring[i - 1][1] - q[1]) * KY, dx = (ring[i][0] - q[0]) * KX - ax, dy = (ring[i][1] - q[1]) * KY - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy)); } return best; };
const middle = (ring: Ring) => { let a = 0, x = 0, y = 0; const o = ring[0]; for (let i = 1; i < ring.length; i++) { const p = [(ring[i - 1][0] - o[0]) * KX, (ring[i - 1][1] - o[1]) * KY], q = [(ring[i][0] - o[0]) * KX, (ring[i][1] - o[1]) * KY], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; } return { area: Math.abs(a / 2), at: a ? [o[0] + x / (3 * a) / KX, o[1] + y / (3 * a) / KY] : o }; };
const byNum = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true }), span = (l: string[]) => { const u = [...new Set(l.filter(Boolean))].sort(byNum); return u.length > 1 ? `${u[0]}-${u[u.length - 1]}` : u[0] || ''; };
function shapes(m: GLMap, rows: Raw[]): Raw[] { if (!rows.length) return []; const num = (x: Raw) => String(x.house_number || '').trim(), base = (x: Raw) => num(x).match(/\d+/)?.[0] || num(x);
  const pad = 40 / KX, box = rows.reduce((a, x) => [Math.min(a[0], x.lng - pad), Math.min(a[1], x.lat - pad), Math.max(a[2], x.lng + pad), Math.max(a[3], x.lat + pad)], [180, 90, -180, -90]);
  type B = { ring: Ring; area: number; at: number[] }; const blds = new Map<number, B>();
  if (m.getSource('bld') && m.getZoom() >= 15) for (const f of m.querySourceFeatures('bld', { sourceLayer: 'b' })) { if (f.id == null) continue; const g = f.geometry as Raw; for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) { const ring: Ring = poly[0], o = ring[0]; if (o[0] < box[0] || o[0] > box[2] || o[1] < box[1] || o[1] > box[3]) continue;
    const c = middle(ring), was = blds.get(+f.id); if (!was || was.area < c.area) blds.set(+f.id, { ring, ...c }); } }   // cut in two by the edge of a map square: the bigger piece
  const near: { x: Raw; id: number; d: number }[] = []; for (const x of rows) blds.forEach((b, id) => { const o = b.at; if (Math.abs(o[0] - x.lng) * KX > 60 || Math.abs(o[1] - x.lat) * KY > 60) return; const q = [x.lng, x.lat], d = inside(q, b.ring) ? 0 : b.area > 50 ? away(q, b.ring) : 99; if (d <= 12) near.push({ x, id, d }); });
  near.sort((a, b) => a.d - b.d); const got = new Map<number, Raw[]>(), has = new Set<number>();
  for (const { x, id, d } of near) { if (has.has(x.id)) continue; const l = got.get(id); if (l && d > 0 && !l.some(y => base(y) === base(x))) continue; has.add(x.id); if (l) l.push(x); else got.set(id, [x]); }   // beside a shape that is another number's: not this house
  const out: Raw[] = [], put = (l: Raw[], ring: Ring, area: number, at: number[], spot = false) => { const units = span(l.map(x => String(x.unit || ''))), n = spot && new Set(l.map(base)).size > 1 ? '' : (units ? units + '/' : '') + span(l.map(num)), d = l.every(x => isDropped(x) || gIds.has(x.id)) ? 1 : 0;
    const w = Math.sqrt(area) * 1.05 / .985, props = { ids: l.map(x => x.id).join(','), d, n, s: Math.max(n.length > 2 ? 7.2 : 0, Math.min(w * .7, w * .94 / (Math.max(1, n.length) * .56))) };   // s: the text size that fits at zoom 16
    out.push({ type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: [ring] } }, { type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: at } }); };
  drawn = [...got.keys()]; got.forEach((l, id) => { const b = blds.get(id)!; put(l, b.ring, b.area, b.at); });
  const spots = new Map<string, Raw[]>(); for (const x of rows) if (!has.has(x.id)) { const key = `${x.lng.toFixed(5)},${x.lat.toFixed(5)}`, l = spots.get(key); if (l) l.push(x); else spots.set(key, [x]); }
  spots.forEach(l => { const { lng, lat } = l[0], a = 6 / KX, b = 6 / KY; put(l, [[lng - a, lat - b], [lng + a, lat - b], [lng + a, lat + b], [lng - a, lat + b], [lng - a, lat - b]], 144, [lng, lat], true); });
  return out; }
const focusRowsFor = (k: string) => { const [st, sub] = k.split(', '); return D.drops.filter(x => x.street === st && (x.suburb === sub || /^around /.test(sub || ''))); };
let hiCb: ((i: number) => void) | null = null; export const onHi = (f: (i: number) => void) => { hiCb = f; };
export function zoomTo(g: Group, i: number, fit = true) { const m = S.m; if (!m) return; HL.k = g.k.includes(', ') ? g.k : null; houses();
  const one = D.streets.filter(st => `${st.street}, ${st.suburb}` === g.k), paths: number[][][] = (one.length ? one : D.streets.filter(st => st.suburb === g.k)).flatMap(st => st.paths || []);
  (m.getSource('hi') as GeoJSONSource | undefined)?.setData(FC(paths.map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: p } }))));
  const all = paths.length ? paths.flat() : g.pts.map(([a, b]) => [b, a]);
  if (all.length && fit) { const bb = all.reduce((a, p) => [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])], [180, 90, -180, -90]); goTo(m, [[bb[0], bb[1]], [bb[2], bb[3]]], 60, 17); }
  hiCb?.(i); }

// the walk on the map: the streets glow, the route is a blue line, numbered stops, Start and Finish
export function drawWalk(glow: number[][][], route: number[][], stops: { at: number[]; n: string; cls: string; tip?: string }[], fit: number[][]) { const m = S.m; if (!m) return;
  walkOff(); S.walk = true;
  (m.getSource('walk') as GeoJSONSource).setData(FC([...glow.map(p => ({ type: 'Feature', properties: { k: 'glow' }, geometry: { type: 'LineString', coordinates: p } })), { type: 'Feature', properties: { k: 'route' }, geometry: { type: 'LineString', coordinates: route } }]));
  sync(); extras();
  for (const s of stops) { const e = document.createElement('div'); e.className = 'dp-wk ' + s.cls; const sp = document.createElement('span'); sp.textContent = s.n; e.appendChild(sp); const mk = new maplibregl.Marker({ element: e }).setLngLat([s.at[1], s.at[0]]);
    if (s.tip) { const t = document.createElement('div'); t.className = 'dp-pop'; t.textContent = s.tip; mk.setPopup(new maplibregl.Popup({ offset: 12 }).setDOMContent(t)); } S.wk.push(mk.addTo(m)); }
  const bb = fit.reduce((a, p) => [Math.min(a[0], p[1]), Math.min(a[1], p[0]), Math.max(a[2], p[1]), Math.max(a[3], p[0])], [180, 90, -180, -90]); goTo(m, [[bb[0], bb[1]], [bb[2], bb[3]]], 50, 18); }
export function walkOff() { S.wk.forEach(k => k.remove()); S.wk = []; const was = S.walk; S.walk = false; (S.m?.getSource('walk') as GeoJSONSource | undefined)?.setData(FC()); if (was) { sync(); extras(); } }
export const fitStop = (a: number[], b: number[]) => { if (S.m) goTo(S.m, [[Math.min(a[1], b[1]), Math.min(a[0], b[0])], [Math.max(a[1], b[1]), Math.max(a[0], b[0])]], 60, 18); };
export const resizeMap = () => { try { S.m?.resize(); } catch { /* hidden */ } };
export { isDroppedAt };

// Slide along a street (Hayden, 13 Dec: "think of it like the street is a slider"). With Highlight on, press on a street
// and drag along it: the street fills green from where you pressed to where your finger is, either way, and the houses on
// that stretch turn green. Letting go marks them dropped (Undo puts them back). A quick tap still just highlights the street.
// The green on the map always comes from what is dropped, so every device shows the same: each run of dropped houses next
// to each other along a street is drawn as a green stretch of that street.
type Path = { c: number[][]; at: number[] };   // a street line and the distance in metres to each point along it
const mx = (lat: number) => Math.cos(lat * Math.PI / 180) * 111320, MY = 111320;
function pathOf(c: number[][]): Path { const at = [0]; for (let i = 1; i < c.length; i++) { const k = mx(c[i][1]); at.push(at[i - 1] + Math.hypot((c[i][0] - c[i - 1][0]) * k, (c[i][1] - c[i - 1][1]) * MY)); } return { c, at }; }
// where a point falls along a path (metres from its start) and how far off the line it is
function proj(P: Path, p: number[]) { let best = { s: 0, d: Infinity }; const k = mx(p[1]);
  for (let i = 1; i < P.c.length; i++) { const a = P.c[i - 1], b = P.c[i], ax = (a[0] - p[0]) * k, ay = (a[1] - p[1]) * MY, dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * MY, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy); if (d < best.d) best = { s: P.at[i - 1] + t * (P.at[i] - P.at[i - 1]), d }; }
  return best; }
// the part of a path between two distances along it
function slice(P: Path, s0: number, s1: number) { const lo = Math.max(0, Math.min(s0, s1)), hi = Math.min(P.at[P.at.length - 1], Math.max(s0, s1)), out: number[][] = [];
  const pt = (s: number) => { for (let i = 1; i < P.c.length; i++) if (s <= P.at[i] || i === P.c.length - 1) { const f = P.at[i] === P.at[i - 1] ? 0 : (s - P.at[i - 1]) / (P.at[i] - P.at[i - 1]), a = P.c[i - 1], b = P.c[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } return P.c[0]; };
  out.push(pt(lo)); for (let i = 0; i < P.c.length; i++) if (P.at[i] > lo && P.at[i] < hi) out.push(P.c[i]); out.push(pt(hi)); return out; }
// the houses of a street, each placed on the nearest of its lines
const OFF = 70, PAD = 6;
function placed(st: Raw) { const b = byId(), ps: Path[] = (st.paths || []).filter((c: number[][]) => c && c.length > 1).map(pathOf), out: { x: Raw; pi: number; s: number }[] = [];
  for (const id of st.ids || []) { const x = b.get(id); if (!x || x.lat == null) continue; let bi = -1, bp = { s: 0, d: Infinity };
    ps.forEach((P, i) => { const q = proj(P, [x.lng, x.lat]); if (q.d < bp.d) { bp = q; bi = i; } }); if (bi >= 0 && bp.d <= OFF) out.push({ x, pi: bi, s: bp.s }); }
  return { ps, out }; }
function greenFeatures() { const f: Raw[] = [], b = byId();
  for (const st of D.streets) { if (!(st.ids || []).some((id: number) => { const x = b.get(id); return x && isDropped(x); })) continue; const { ps, out } = placed(st);
    ps.forEach((P, pi) => { const hs = out.filter(o => o.pi === pi).sort((a, c) => a.s - c.s); let run: typeof hs = [];
      const flush = () => { if (run.length) f.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: slice(P, run[0].s - PAD, run[run.length - 1].s + PAD) } }); run = []; };
      for (const h of hs) { if (isDropped(h.x)) run.push(h); else flush(); } flush(); }); }
  return FC(f); }
let releaseMap = () => {};
export const freeMap = () => releaseMap();
let slidEnd = 0, gIds = new Set<number>();
// Drag along the roads to colour them (Hayden, 13 Dec): with Highlight on, press on a street and drag. The road under your
// finger turns green as you go, following the road round corners and onto the next street, and every house beside the
// green road turns green too, not only the ones on the drop list (card drops go in every letterbox). Letting go marks them
// all dropped, with Undo. A tap still highlights the street. What was coloured stays green on this device for 60 days.
const PK = 'dp_paint3', KEEP = 60 * 864e5;
type Stroke = { at: number; p: number[][] };
const strokes = (): Stroke[] => { try { return (JSON.parse(localStorage.getItem(PK) || '[]') as Stroke[]).filter(x => Date.now() - x.at < KEEP); } catch { return []; } };
// close ends join up (Hayden, 13 Dec: "if they are close the gap should be filled"): any two green line ends within 30 m
// of each other are drawn joined, so a corner or a lifted finger leaves no hole
function joinGaps(fs: Raw[]) { const ends: { p: number[]; i: number }[] = []; fs.forEach((f, i) => { const c = f.geometry.coordinates; if (c.length > 1) { ends.push({ p: c[0], i }, { p: c[c.length - 1], i }); } });
  const out: Raw[] = [], m2 = (a: number[], b: number[]) => Math.hypot((a[0] - b[0]) * mx(a[1]), (a[1] - b[1]) * MY), made = new Set<string>();
  // each end joins only the one nearest end of another line, so three ends near each other never make a triangle
  ends.forEach((e, a) => { let bi = -1, bd = 15; ends.forEach((o, b) => { if (o.i === e.i || Math.abs(o.p[1] - e.p[1]) > 0.0002) return; const d = m2(e.p, o.p); if (d < bd) { bd = d; bi = b; } });
    if (bi < 0 || bd < 0.5) return; const k = Math.min(a, bi) + ':' + Math.max(a, bi); if (made.has(k)) return; made.add(k); out.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [e.p, ends[bi].p] } }); });
  return [...fs, ...out]; }
const strokeFC = () => strokes().map(x => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: x.p } }));
type Home = { ids: number[]; pt: number[]; fid?: number | string; layer?: 'b' | 'h' };
function homesInView(m: GLMap): Home[] { const out: Home[] = [], seen = new Set<string>();
  if (m.getSource('bld')) { for (const f of m.querySourceFeatures('bld', { sourceLayer: 'b' })) { if (!f.properties.p || f.id == null) continue; const k = String(f.properties.p); if (seen.has(k)) continue; seen.add(k);
      const r = ((f.geometry as Raw).coordinates || [])[0] || []; if (!r.length) continue; const c = r.reduce((a: number[], q: number[]) => [a[0] + q[0] / r.length, a[1] + q[1] / r.length], [0, 0]);
      out.push({ ids: k.split(',').map(Number), pt: c, fid: f.id, layer: 'b' }); }
    for (const f of m.querySourceFeatures('bld', { sourceLayer: 'h' })) { if (f.id == null || seen.has('h' + f.id)) continue; seen.add('h' + f.id); out.push({ ids: [+f.id], pt: (f.geometry as Raw).coordinates, fid: f.id, layer: 'h' }); } }
  const have = new Set(out.flatMap(h => h.ids)); for (const x of D.drops) if (x.lat != null && !have.has(x.id)) out.push({ ids: [x.id], pt: [x.lng, x.lat] });
  return out; }
// Colouring that keeps up (Hayden, 13 Dec: "it can't keep up with my mouse, it goes slightly off the road"). The map does
// not move while you drag, so at the press the roads on screen (from the street map itself, so the green sits exactly on
// the road) and the houses are turned into screen points once. Each move then snaps the finger to the nearest road, follows
// that road's own bends from the last point, and draws the green straight onto the screen, with no waiting on the map.
// Houses within about 40 m are coloured the moment the green passes them. Letting go saves the green line onto the map.
type Road = { p: number[][]; at: number[] };
const NOT_ROAD = /^(rail|transit|ferry|aerialway|path|track|bridleway|cycleway|footway|steps|service|raceway|busway|bus_guideway)$/;   // streets only: no driveways, car parks or footpaths
function roadsOnScreen(m: GLMap): Road[] { const ids = m.getStyle().layers.filter((l: Raw) => l['source-layer'] === 'transportation' && l.type === 'line').map(l => l.id), out: Road[] = [];
  const add = (c: number[][]) => { if (c.length < 2) return; const p = c.map(q => { const v = m.project(q as [number, number]); return [v.x, v.y]; }), at = [0];
    for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); out.push({ p, at }); };
  if (ids.length) for (const f of m.queryRenderedFeatures({ layers: ids })) { if (NOT_ROAD.test(String(f.properties.class || ''))) continue; const g = f.geometry as Raw;
    if (g.type === 'LineString') add(g.coordinates); else if (g.type === 'MultiLineString') g.coordinates.forEach(add); }
  if (!out.length) for (const st of D.streets) for (const c of st.paths || []) if (c && c.length > 1) add(c);   // no street map (plain map squares, or the demo): our own street lines
  return out; }
function snap(R: Road[], x: number, y: number) { let best = { r: -1, s: 0, d: Infinity, x: 0, y: 0 };
  R.forEach((rd, ri) => { const p = rd.p; for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], ay = p[i - 1][1], dx = p[i][0] - ax, dy = p[i][1] - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0, qx = ax + t * dx, qy = ay + t * dy, d = Math.hypot(x - qx, y - qy);
    if (d < best.d) best = { r: ri, s: rd.at[i - 1] + t * (rd.at[i] - rd.at[i - 1]), d, x: qx, y: qy }; } });
  return best; }
function slideSetup(m: GLMap) {
  type Cur = { R: Road[]; homes: { h: Home; x: number; y: number }[]; grid: Map<string, number[]>; rpx: number; pts: number[][]; by: number[]; dir: number; last: { r: number; s: number } | null; moved: boolean; px: { x: number; y: number }; done: Set<number>; ids: Set<number>; svg: SVGSVGElement; line: SVGPathElement };
  let cur: Cur | null = null;
  const NS = 'http://www.w3.org/2000/svg', CELL = 40;
  const width = () => Math.max(3, roadPx(m.getZoom()));
  const colourNear = (x: number, y: number) => { if (!cur) return; const c = cur, gx = Math.floor(x / CELL), gy = Math.floor(y / CELL), k = Math.ceil(c.rpx / CELL);
    for (let i = gx - k; i <= gx + k; i++) for (let j = gy - k; j <= gy + k; j++) for (const n of c.grid.get(i + ':' + j) || []) { if (c.done.has(n)) continue; const o = c.homes[n];
      if (Math.hypot(o.x - x, o.y - y) > c.rpx) continue; c.done.add(n); c.by[n] = c.pts.length - 1; let any = false; for (const id of o.h.ids) if (!hDropped(id)) { c.ids.add(id); any = true; }
      if (any && o.h.fid != null && m.getSource('bld')) m.setFeatureState({ source: 'bld', sourceLayer: o.h.layer!, id: o.h.fid }, { d: true }); } };
  const addPt = (x: number, y: number) => { const c = cur!, p0 = c.pts[c.pts.length - 1], prev = p0 && !Number.isNaN(p0[0]) ? p0 : undefined; c.pts.push([x, y]);
    // colour along the new piece in small steps, so a fast flick still catches every house
    if (prev) { const L = Math.hypot(x - prev[0], y - prev[1]), n = Math.max(1, Math.ceil(L / 10)); for (let i = 1; i <= n; i++) colourNear(prev[0] + (x - prev[0]) * i / n, prev[1] + (y - prev[1]) * i / n); } else colourNear(x, y); };
  // going back over the green rubs it out (Hayden, 13 Dec): a snapped point back on the last stretch of the line cuts the
  // line there, and houses only the cut part reached go back to how they were
  const back = (x: number, y: number, loose = false) => { const c = cur!, P = c.pts; if (P.length < 3) return false; let run = 0;
    for (let i = P.length - 2; i >= 0 && run < 400; i--) { if (Number.isNaN(P[i][0]) || Number.isNaN(P[i + 1][0])) break; const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; run += Math.sqrt(L);
      const t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0, qx = a[0] + t * dx, qy = a[1] + t * dy, endP = P[P.length - 1];
      // only when the finger is really back over the line: a fair way behind the end, not just a wobble at the tip
      if (Math.hypot(x - qx, y - qy) > Math.max(8, width()) || (!loose && (run - t * Math.sqrt(L) < 14 || Math.hypot(x - endP[0], y - endP[1]) < 12))) continue;
      c.pts = P.slice(0, i + 1).concat([[qx, qy]]); const keep = c.pts.length - 1;
      c.done.forEach(n => { if ((c.by[n] ?? 0) <= keep - 1) return; c.done.delete(n); const o = c.homes[n]; o.h.ids.forEach(id => c.ids.delete(id));
        if (o.h.fid != null && m.getSource('bld')) m.setFeatureState({ source: 'bld', sourceLayer: o.h.layer!, id: o.h.fid }, { d: o.h.ids.every(hDropped) }); });
      const z = snap(c.R, qx, qy); if (z.r >= 0) c.last = { r: z.r, s: z.s }; return true; }
    return false; };
  // a break in the line: lifting onto a road that doesn't meet the last one starts a new piece instead of a straight jump
  const BRK = [NaN, NaN], isBrk = (p: number[]) => Number.isNaN(p[0]);
  const draw = () => { const c = cur!; let d = '', pen = false; for (const p of c.pts) { if (isBrk(p)) { pen = false; continue; } d += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); pen = true; } c.line.setAttribute('d', d); };
  const bends = (rd: Road, a: number, b: number) => { if (b > a) { for (let i = 0; i < rd.p.length; i++) if (rd.at[i] > a && rd.at[i] < b) addPt(rd.p[i][0], rd.p[i][1]); }
    else { for (let i = rd.p.length - 1; i >= 0; i--) if (rd.at[i] < a && rd.at[i] > b) addPt(rd.p[i][0], rd.p[i][1]); } };
  const follow = (x: number, y: number) => { const c = cur!, q = snap(c.R, x, y); if (q.r < 0 || q.d > 25) return;
    // turning round on the same road: rub out back to the finger (or wait if the finger isn't over the line yet)
    if (c.last && c.last.r === q.r && c.dir && Math.sign(q.s - c.last.s) === -c.dir && Math.abs(q.s - c.last.s) > 1) { if (back(q.x, q.y, true)) draw(); return; }
    if (back(q.x, q.y)) { draw(); return; }
    if (c.last && c.last.r === q.r) { bends(c.R[q.r], c.last.s, q.s); if (Math.abs(q.s - c.last.s) > 1) c.dir = Math.sign(q.s - c.last.s); }
    else if (c.last) { // onto another road: carry on only where the two roads meet (the last point is on, or right by, the new road)
      const end = c.pts[c.pts.length - 1], j = snap([c.R[q.r]], end[0], end[1]);
      if (j.d <= Math.max(6, width())) { addPt(j.x, j.y); bends(c.R[q.r], j.s, q.s); } else c.pts.push(BRK); c.dir = 0; }
    addPt(q.x, q.y); c.last = { r: q.r, s: q.s }; draw(); };
  const start = (e: Raw) => { if (!cur) m.dragPan.enable(); if (!HL.on || S.walk) return; const R = roadsOnScreen(m), q = snap(R, e.point.x, e.point.y); if (q.r < 0 || q.d > Math.max(8, width() * 0.8)) return;   // press on the road itself to colour; press beside it to move the map
    m.dragPan.disable();
    const lat = m.getCenter().lat, mpp = 40075016.686 * Math.cos(lat * Math.PI / 180) / (512 * 2 ** m.getZoom());
    const homes = homesInView(m).map(h => { const v = m.project(h.pt as [number, number]); return { h, x: v.x, y: v.y }; }), grid = new Map<string, number[]>();
    homes.forEach((o, n) => { const k = Math.floor(o.x / CELL) + ':' + Math.floor(o.y / CELL); const a = grid.get(k); if (a) a.push(n); else grid.set(k, [n]); });
    const svg = document.createElementNS(NS, 'svg') as SVGSVGElement; svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1');
    const line = document.createElementNS(NS, 'path') as SVGPathElement; line.setAttribute('fill', 'none'); line.setAttribute('stroke', MAP.painted); line.setAttribute('stroke-width', String(width()));
    line.setAttribute('stroke-linecap', 'round'); line.setAttribute('stroke-linejoin', 'round'); svg.appendChild(line); m.getCanvasContainer().appendChild(svg);
    cur = { R, homes, grid, rpx: 40 / mpp, pts: [], by: [], dir: 0, last: null, moved: false, px: e.point, done: new Set(), ids: new Set(), svg, line }; follow(e.point.x, e.point.y); };
  const move = (e: Raw) => { if (!cur) return; if (!cur.moved && Math.hypot(e.point.x - cur.px.x, e.point.y - cur.px.y) < 6) return; cur.moved = true; follow(e.point.x, e.point.y); };
  const end = () => { if (!cur) return; const c = cur; cur = null; m.dragPan.enable();
    if (!c.moved) { c.svg.remove(); return; } slidEnd = Date.now();
    const pieces: number[][][] = [[]]; for (const q of c.pts) { if (isBrk(q)) { pieces.push([]); continue; } const v = m.unproject([q[0], q[1]]); pieces[pieces.length - 1].push([+v.lng.toFixed(6), +v.lat.toFixed(6)]); }
    doStep({ lines: pieces.filter(p => p.length > 1).map(p => ({ at: Date.now(), p })), ids: [...c.ids] });
    m.once('idle', () => c.svg.remove()); setTimeout(() => c.svg.remove(), 1500); };
  m.on('mousedown', start); m.on('mousemove', move); m.on('mouseup', end);
  // letting go anywhere (off the map, outside the window) always ends the colouring and gives the map back
  addEventListener('mouseup', end); addEventListener('pointerup', end); addEventListener('blur', end);
  releaseMap = () => { end(); m.dragPan.enable(); };
  m.on('touchstart', e => { if ((e.originalEvent as TouchEvent).touches.length === 1) start(e); }); m.on('touchmove', move); m.on('touchend', end); m.on('touchcancel', end); }

// Back and forward through what was coloured (Hayden, 13 Dec): back takes the last colouring off the road and un-drops its
// houses; forward puts it back. Kept while the page is open.
type Step = { lines: Stroke[]; ids: number[] };
const steps: { back: Step[]; fwd: Step[] } = { back: [], fwd: [] };
const stepSubs = new Set<() => void>(); export const onSteps = (f: () => void) => { stepSubs.add(f); return () => { stepSubs.delete(f); }; };
export const canStep = () => ({ back: steps.back.length > 0, fwd: steps.fwd.length > 0 });
function saveLines(add: Stroke[], remove: Stroke[] = []) { const gone = new Set(remove.map(x => x.at + ':' + JSON.stringify(x.p[0])));
  try { localStorage.setItem(PK, JSON.stringify([...strokes().filter(x => !gone.has(x.at + ':' + JSON.stringify(x.p[0]))), ...add])); } catch { /* full */ } }
function doStep(st: Step, fresh = true) { if (!st.lines.length && !st.ids.length) return; saveLines(st.lines); sync();
  if (st.ids.length) toggleDrop(st.ids, false, ask); steps.back.push(st); if (fresh) steps.fwd = []; stepSubs.forEach(f => f()); }
export function stepBack() { const st = steps.back.pop(); if (!st) return; saveLines([], st.lines); sync(); if (st.ids.length) toggleDrop(st.ids, true); steps.fwd.push(st); stepSubs.forEach(f => f()); }
export function stepFwd() { const st = steps.fwd.pop(); if (st) doStep(st, false); }
