// The block (HAY-149, from js/61-block.js): their lot and every lot around it, how big it is, what it is zoned, could it
// be split, how tall you can build. All from the NSW government's public map services, asked when the photo shows:
//   lots: NSW Spatial Services land parcels;  zoning, minimum lot size, height, floor space: NSW Planning.
import type { Raw } from '../live';

const LOT = 'https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Land_Parcel_Property_Theme/FeatureServer/8';
const EPI = 'https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer';
export type Ring = [number, number][];
export type Lot = { id: number; rings: Ring[]; m2: number; label: string };
export type Plan = { LAY_CLASS?: string; SYM_CODE?: string } | null;
export type Block = { lot: Lot | null; zone?: Plan; minLot?: Plan; height?: Plan; fsr?: Plan; lotWait: boolean; planWait: boolean; failed?: boolean };

// area of a lot in m², from its outline (small areas, so a flat projection around the lot is plenty)
export function area(rings: Ring[]) { let t = 0; for (const ring of rings) { const kx = 111320 * Math.cos(ring[0][1] * Math.PI / 180), ky = 110574; let s = 0;
  for (let i = 0; i < ring.length - 1; i++) s += ring[i][0] * kx * ring[i + 1][1] * ky - ring[i + 1][0] * kx * ring[i][1] * ky; t += s / 2; } return Math.abs(t); }
// the middle of a lot's outline, for its land size label
export function middle(ring: Ring): [number, number] { let a = 0, x = 0, y = 0;
  for (let i = 0; i < ring.length - 1; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[i + 1], c = x1 * y2 - x2 * y1; a += c; x += (x1 + x2) * c; y += (y1 + y2) * c; }
  if (!a) return ring[0]; return [x / (3 * a), y / (3 * a)]; }

// each lookup is tried twice: the government servers sometimes drop a request
async function q(url: string): Promise<Raw> { for (let i = 0; ; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(String(r.status));
  const j = await r.json(); if (j && j.error) throw new Error('service'); return j; } catch (e) { if (i) throw e; } } }
const toLot = (f: Raw): Lot | null => { const g = f.geometry; if (!g) return null; const rings: Ring[] = g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : [];
  if (!rings.length) return null; const p = f.properties || {}; return { id: +(f.id ?? p.objectid), rings, m2: Math.round(area(rings)), label: `Lot ${p.lotnumber || '?'} ${p.planlabel || ''}`.trim() }; };
const lotsQ = (geo: string, extra = '') => q(`${LOT}/query?${geo}&inSR=4326&spatialRel=esriSpatialRelIntersects${extra}&returnGeometry=true&outSR=4326&outFields=objectid,lotnumber,planlabel&geometryPrecision=7&resultRecordCount=2000&f=geojson`)
  .then(j => (j.features || []).map(toLot).filter(Boolean) as Lot[]);

// every lot in a box around a point, kept per area so moving back is instant (one ask covers about 250 m each way)
const near: Record<string, Promise<Lot[]>> = {};
export function lotsAround(lng: number, lat: number) { const gx = Math.round(lng / 0.004), gy = Math.round(lat / 0.004), k = gx + ':' + gy;
  if (!near[k]) { const x = gx * 0.004, y = gy * 0.004, d = 0.003;
    near[k] = lotsQ(`geometry=${(x - d).toFixed(6)},${(y - d).toFixed(6)},${(x + d).toFixed(6)},${(y + d).toFixed(6)}&geometryType=esriGeometryEnvelope`).catch(e => { delete near[k]; throw e; }); }
  return near[k]; }

// their own lot: the one under the pin, or when the pin sits on a boundary or the road, the smallest within 12 m
const mine: Record<number, Promise<Lot | null>> = {};
export function theirLot(r: Raw) { const id = r.property_id; if (r.lat == null || r.lng == null) return Promise.resolve(null);
  if (!(id in mine)) { const pt = `geometry=${(+r.lng).toFixed(6)},${(+r.lat).toFixed(6)}&geometryType=esriGeometryPoint`, small = (ls: Lot[]) => ls.sort((a, b) => a.m2 - b.m2)[0] || null;
    mine[id] = lotsQ(pt, '&distance=0.5&units=esriSRUnit_Meter').then(small).then(l => l || Promise.race([lotsQ(pt, '&distance=12&units=esriSRUnit_Meter').then(small), new Promise<null>(ok => setTimeout(() => ok(null), 6000))]))
      .catch(e => { delete mine[id]; throw e; }); }
  return mine[id]; }

const plans: Record<number, Promise<Plan[]>> = {};
function planAt(lng: number, lat: number) { const pc = `geometry=${lng.toFixed(6)},${lat.toFixed(6)}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&returnGeometry=false&outFields=LAY_CLASS,SYM_CODE&f=json`;
  return Promise.all([2, 4, 5, 1].map(n => q(`${EPI}/${n}/query?${pc}`).then(j => (j.features || [])[0]?.attributes || null))); }

// the lot and the planning rules are asked for at the same time; whatever arrives first is shown first
export function look(r: Raw, show: (b: Block) => void) { const b: Block = { lot: null, lotWait: true, planWait: true }, out = () => show({ ...b });
  const lotP = theirLot(r).then(l => { b.lot = l; }, () => { b.failed = true; }).finally(() => { b.lotWait = false; out(); });
  const id = r.property_id, pp = plans[id] || (plans[id] = planAt(+r.lng, +r.lat).then(async pl => {
    // nothing at the pin (it sat on the road): read the rules at the middle of the lot instead
    if (!pl[0]) { await lotP; if (b.lot) { const [x, y] = middle(b.lot.rings[0]); return planAt(x, y); } } return pl; }).catch(e => { delete plans[id]; throw e; }));
  pp.then(([z, m, h, f]) => { b.zone = z; b.minLot = m; b.height = h; b.fsr = f; }, () => { b.failed = true; }).finally(() => { b.planWait = false; out(); });
  out(); }

// "400-449" is the class the council's minimum sits in; use the top of it so the guide errs on the safe side
const top = (s?: string) => { const m = String(s || '').match(/[\d.]+/g); return m ? +m[m.length - 1] : null; };
export const minLot = (b: Block) => { const n = top(b.minLot?.LAY_CLASS); return n && n >= 100 && n <= 5000 ? n : null; };
export function split(b: Block) { const min = minLot(b), m2 = b.lot?.m2; if (!m2 || !min) return null; const n = Math.floor(m2 / min); return { n, min }; }
export const zoneOf = (b: Block) => b.zone ? `${b.zone.SYM_CODE || ''} ${b.zone.LAY_CLASS || ''}`.trim() : '';
export const heightOf = (b: Block) => b.height?.LAY_CLASS ? String(b.height.LAY_CLASS).replace(/-[\d.]+$/, '') + ' m' : '';
export const fsrOf = (b: Block) => b.fsr?.LAY_CLASS ? String(b.fsr.LAY_CLASS).replace(/-[\d.]+$/, '') + ':1' : '';
