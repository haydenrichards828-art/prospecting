// Plan a walk (js/07 walk3, js/16 walk, js/62 around a home). The best streets in one suburb, or every street inside a
// circle around a home, each walked end to end, in the order that keeps the gaps shortest (nearest first, then 2-opt),
// with the route along real footpaths from OpenStreetMap's walking router.
import { isDemo, toast, type Raw } from '../live';
import { D, V, dist, dropGroups, walkSubs, focusSub, setV } from './data';
import { drawWalk, walkOff } from './map';

import { W, tell, type Step } from './walk-state';
export { W, onWalk } from './walk-state';

const fm = (x: number) => x < 1000 ? `${Math.round(x / 10) * 10} m` : `${(x / 1000).toFixed(1)} km`;
function turn(st: Raw) { const mm = st.maneuver || {}, n = st.name || 'the path', md = mm.modifier || '';
  if (mm.type === 'turn' || mm.type === 'end of road' || mm.type === 'fork') return `Turn ${md} onto ${n}`; if (mm.type === 'continue' || mm.type === 'new name') return `Keep going onto ${n}`;
  if (mm.type === 'roundabout' || mm.type === 'rotary') return `At the roundabout, take ${n}`; return null; }

export async function walk(sub0?: string) {
  const sub = V.focus ? focusSub()! : sub0 || walkSubs()[0]?.sub;
  const gs = dropGroups('street').filter(g => g.k.split(', ').pop() === sub && g.pts && g.pts.length).slice(0, V.focus ? 12 : 8);
  if (gs.length < 2) { toast(`Not enough streets left to drop in ${sub || 'that suburb'}`); return; }
  const ends = (pts: number[][]) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]); const a = pts.reduce((b, p) => dist(p, c) > dist(b, c) ? p : b, pts[0]), b = pts.reduce((x, p) => dist(p, a) > dist(x, a) ? p : x, pts[0]); return [a, b]; };
  const items = gs.map(g => ({ g, e: ends(g.pts) })), order = [items.shift()!];
  while (items.length) { const c = order[order.length - 1].e; let bi = 0, bd = 1e12; items.forEach((s, i) => { const v = Math.min(dist(c[0], s.e[0]), dist(c[0], s.e[1]), dist(c[1], s.e[0]), dist(c[1], s.e[1])); if (v < bd) { bd = v; bi = i; } }); order.push(items.splice(bi, 1)[0]); }
  const mid = (s: typeof order[0]) => [(s.e[0][0] + s.e[1][0]) / 2, (s.e[0][1] + s.e[1][1]) / 2], len = (o: typeof order) => o.slice(1).reduce((a, s, i) => a + dist(mid(o[i]), mid(s)), 0);
  for (let pass = 0, better = true; better && pass < 20; pass++) { better = false; for (let a = 1; a < order.length - 1; a++) for (let b = a + 1; b < order.length; b++) { const t = [...order.slice(0, a), ...order.slice(a, b + 1).reverse(), ...order.slice(b + 1)]; if (len(t) + 1 < len(order)) { order.splice(0, order.length, ...t); better = true; } } }
  const stops: { g: typeof gs[0]; a: number[]; b: number[] }[] = [];
  for (const s of order) { const prev = stops.length ? stops[stops.length - 1].b : null, flip = prev && dist(prev, s.e[1]) < dist(prev, s.e[0]); stops.push({ g: s.g, a: flip ? s.e[1] : s.e[0], b: flip ? s.e[0] : s.e[1] }); }
  const wps = stops.flatMap(s => [s.a, s.b]); W.busy = true; tell(); toast('Working out the walk…');
  let line: number[][] | null = null, km = 0, legs: Raw[] = [];
  try { if (isDemo()) throw new Error('demo');
    const u = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/' + wps.map(p => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';') + '?overview=full&geometries=geojson&steps=true';
    const j = await (await fetch(u, { signal: AbortSignal.timeout(15000) })).json(); if (j.code !== 'Ok' || !j.routes?.length) throw new Error(j.message || j.code);
    line = j.routes[0].geometry.coordinates; km = j.routes[0].distance / 1000; legs = j.routes[0].legs || []; }
  catch { km = 0; for (let i = 1; i < wps.length; i++) km += dist(wps[i - 1], wps[i]) / 1000; }
  W.busy = false;
  const mins = (Math.round(km / 4.5 * 60) + stops.reduce((a, s) => a + s.g.ids.length, 0) / 2) | 0;
  const paths = (k: string) => D.streets.filter(st => `${st.street}, ${st.suburb}` === k).flatMap(st => st.paths || []);
  const glow = stops.flatMap(s => paths(s.g.k));
  const marks = stops.map((s, i) => ({ at: s.a, n: String(i + 1), cls: 'dp-stop', tip: `${i + 1}. ${s.g.k}, ${s.g.ids.length} letterboxes` })).slice(1);
  marks.push({ at: stops[0].a, n: 'Start', cls: 'dp-start', tip: '' }, { at: stops[stops.length - 1].b, n: 'Finish', cls: 'dp-finish', tip: '' });
  drawWalk(glow, line || wps.map(([a, b]) => [b, a]), marks.map(m => ({ ...m, tip: m.tip || undefined })), wps);
  const steps: Step[] = [];
  stops.forEach((s, i) => { if (i && legs.length) { const lg = legs[2 * i - 1]; for (const st of (lg?.steps || [])) { const t = turn(st); if (t && st.distance > 5) steps.push({ kind: 'turn', text: t, d: fm(st.distance) }); } }
    steps.push({ kind: 'stop', i, street: s.g.k.split(', ')[0], n: s.g.ids.length }); });
  W.walk = { sub: sub!, km, mins: Math.round(mins / 5) * 5 || 5, steps, routed: !!line, stops: stops.map(s => ({ a: s.a, b: s.b })) }; tell();
  toast(`${stops.length} streets in ${sub}. Start at the green pin.`); }
export function clearWalk() { walkOff(); W.walk = null; tell(); }
// picking a suburb walk leaves the circle
export function walkSuburb(sub: string) { if (V.focus) setV({ focus: null }); walk(sub); }

// ---- homes to walk around: just sold (Dignam's site) and open homes (our listings) ----
export type Home = { id?: number; addr: string; suburb: string; lat?: number; lng?: number; d?: Date; kind: 'sold' | 'open' | 'address'; price?: number | null };
let soldCache: { at: number; rows: Home[] } | null = null;
export async function soldHomes(): Promise<Home[]> { if (soldCache && Date.now() - soldCache.at < 30 * 6e4) return soldCache.rows;
  if (isDemo()) { const t = Date.now(), xs = D.drops.filter(x => x.lat != null), pick = (i: number) => xs.length ? xs[Math.floor(i * xs.length / 7)] : { lat: -34.3439, lng: 150.9124 };
    const rows = ([['12 Ocean Street', 'Woonona', 1250000, 3], ['7 Moore Street', 'Austinmer', 1680000, 5], ['2/41 Station Street', 'Thirroul', 865000, 8], ['19 Park Road', 'Bulli', 1420000, 11], ['5 Raymond Road', 'Thirroul', 1395000, 16], ['33 Railway Street', 'Corrimal', null, 22]] as [string, string, number | null, number][])
      .map(([addr, suburb, price, ago], i) => { const p = pick(i); return { addr, suburb, lat: p.lat, lng: p.lng, price, d: new Date(t - ago * 864e5), kind: 'sold' as const }; });
    soldCache = { at: t, rows }; return rows; }
  const rows: Home[] = [];
  for (let page = 1; page <= 2; page++) { const r = await fetch(`https://www.dignam.com.au/wp-json/api/listings/all?status=sold&type=property&paged=${page}&limit=50`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`Dignam's sold list answered ${r.status}`); const j = await r.json(), list: Raw[] = Array.isArray(j.results) ? j.results : []; let old = false;
    for (const x of list) { const p = x.price || {}, sd = String(p.soldDate || '').match(/^(\d{4})(\d{2})(\d{2})$/);
      const c = (x.address || {}).coordinates || (typeof x.coordinates === 'string' ? (([lat, lng]: string[]) => ({ lat, lng }))(x.coordinates.split(',')) : x.coordinates) || {};
      const d = sd ? new Date(+sd[1], +sd[2] - 1, +sd[3]) : null, lat = Number(c.lat), lng = Number(c.lng); if (!d) continue; if (Date.now() - +d > 90 * 864e5) { old = true; continue; } if (!lat || !lng) continue;
      const a = x.address || {}, price = Number(String(p.value || '').replace(/[^\d]/g, '')) || null;
      rows.push({ addr: [a.unit ? a.unit + '/' : '', a.streetAddress || x.title || ''].join('').trim(), suburb: a.suburb || '', lat, lng, price: price && price > 50000 ? price : null, d, kind: 'sold' }); }
    if (old || list.length < 50) break; }
  rows.sort((a, b) => +b.d! - +a.d!); soldCache = { at: Date.now(), rows }; return rows; }
export function openHomes(listings: Raw[]): Home[] {
  if (isDemo()) { const xs = D.drops.filter(x => x.lat != null), t = new Date(); t.setMinutes(0, 0, 0);
    return ([['10 William Street', 'Towradgi', 1, 11], ['12 Arunta Drive', 'Thirroul', 1, 17], ['16b Robertson Road', 'Woonona', 3, 10], ['42 Aldridge Avenue', 'East Corrimal', 4, 13]] as [string, string, number, number][])
      .map(([addr, suburb, days, hr], i) => { const p = xs[Math.floor((i + 0.5) * xs.length / 4)] || { lat: -34.3439, lng: 150.9124 }, d = new Date(t); d.setDate(d.getDate() + days); d.setHours(hr, i % 2 ? 30 : 0); return { addr, suburb, lat: p.lat, lng: p.lng, d, kind: 'open' as const }; }); }
  const tm = (x: string) => { const m = String(x || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; };
  const rows: Home[] = [];
  for (const t of listings) { const s = t.src || {}, lat = Number(s.lat), lng = Number(s.lng); if (!lat || !lng || (t.status && t.status !== 'for_sale')) continue;
    const next = (s.opens || []).map((o: Raw) => tm(o.from)).filter((d: Date | null) => d && +d > Date.now() - 3 * 36e5).sort((a: Date, b: Date) => +a - +b)[0];
    if (next) rows.push({ addr: t.address || '', suburb: t.suburb || '', lat, lng, d: next, kind: 'open' }); }
  return rows.sort((a, b) => +a.d! - +b.d!); }
