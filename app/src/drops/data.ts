// Card drops data (index.html viewDrops, applyDrops, dropRows, dropGroups, toggleDrop; js/24 every house; js/62 a walk
// around a home; js/07 walkSubs3). Houses with no phone number ranked by how likely they are to sell, the streets they
// sit on, and which have had a card in the last 60 days. Kept on the device (the current app's IndexedDB copies, shared)
// and only sent again when the scores change.
import { useEffect, useState } from 'react';
import { isDemo, send, toast, type Raw } from '../live';
import demoData from './demo.json';
import { keepVisit, visitChanged } from '../ui/visit';
import { isNext } from '../next/look';
import { isPhone } from '../ui/stack';

export const DROP_DAYS = 60;
export const isDroppedAt = (at?: string | null) => !!at && Date.now() - new Date(at).getTime() < DROP_DAYS * 864e5;
export const isDropped = (x: Raw) => isDroppedAt(x.dropped_at);
export const dropAddr = (x: Raw) => `${[x.unit && x.unit + '/', x.house_number].filter(Boolean).join('')} ${x.street || ''}`.trim();
export const dist = (p: number[], q: number[]) => { const R = 6371e3, r = Math.PI / 180, a = Math.sin((q[0] - p[0]) * r / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin((q[1] - p[1]) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(a)); };

// streets coloured like traffic: the average score decides the colour, equal scores always share one
export const STREET_TIERS: [string, number, string, number][] = [['Most likely to sell', 0.15, 'most', 7], ['Likely', 0.35, 'likely', 6], ['Some chance', 0.6, 'some', 5]];
export const sval = (st: Raw) => Number(st.adj ?? st.avg) || 0;
export function streetTier(st: Raw, ranked: Raw[]) { if (st.n < 3 || !ranked.length) return null;
  for (const t of STREET_TIERS) { const cut = sval(ranked[Math.min(ranked.length - 1, Math.max(0, Math.ceil(t[1] * ranked.length) - 1))]); if (sval(st) >= cut) return t; } return null; }
export const STREET_KEYS = ['most', 'likely', 'some', 'done', 'rest'], STREET_LABELS: Record<string, string> = { most: 'Most', likely: 'Likely', some: 'Some', done: 'Done', rest: 'Rest' };

type St = { drops: Raw[]; streets: Raw[]; raw: Raw | null; marks: Raw[] | null; hmarks: Map<number, string>; hids: Set<number> | null; hgeo: Raw | null; hver: string | null; loaded: boolean; error: string | null; v: number };
export const D: St = { drops: [], streets: [], raw: null, marks: null, hmarks: new Map(), hids: null, hgeo: null, hver: null, loaded: false, error: null, v: 0 };
const subs = new Set<() => void>(); export const tellD = () => { D.v++; subs.forEach(f => f()); };
export function useDrops() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); subs.add(f); if (!D.loaded) loadDrops(); return () => { subs.delete(f); }; }, []); return D; }

// the view: Top N, the walk circle, the list grouping, the map layers and extras (the current app's keys)
const ls = (k: string, v?: string | null) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private */ } return null; };
export const V: { dtop: number; topChosen: boolean; dview: 'map' | 'list'; dgroup: 'street' | 'suburb'; lays: Set<string>; tiers: Set<string>; mx: { sales: boolean; pipe: boolean }; focus: Raw | null } = {
  dtop: +(ls('dp_dtop') || 0) || 0, topChosen: ls('dp_dtop') !== null, dview: 'map', dgroup: 'street',
  lays: (() => { try { const v = JSON.parse(ls('dp_dlays') || 'null'); return new Set<string>(Array.isArray(v) ? v : ['pins']); } catch { return new Set(['pins']); } })(),
  tiers: (() => { try { const v = JSON.parse(ls('dp_stiers') || 'null'); return new Set<string>(Array.isArray(v) ? v : STREET_KEYS); } catch { return new Set(STREET_KEYS); } })(),
  mx: (() => { try { return { sales: false, pipe: false, ...JSON.parse(ls('dp_mx') || '{}') }; } catch { return { sales: false, pipe: false }; } })(),   // 14 Dec: just pins by default
  focus: (() => { try { return JSON.parse(ls('dp_dfocus') || 'null'); } catch { return null; } })() };
if (isPhone() && isNext()) V.dview = 'list';   // the lists open at once, the map is its own tab
export function setV(p: Partial<typeof V>) { Object.assign(V, p); if ('dview' in p || 'dgroup' in p) visitChanged();
  if ('lays' in p) ls('dp_dlays', JSON.stringify([...V.lays])); if ('tiers' in p) { if (V.tiers.size === STREET_KEYS.length) ls('dp_stiers', null); else ls('dp_stiers', JSON.stringify([...V.tiers])); }
  if ('mx' in p) ls('dp_mx', JSON.stringify(V.mx)); if ('focus' in p) ls('dp_dfocus', V.focus ? JSON.stringify(V.focus) : null); if ('dtop' in p) { V.topChosen = true; ls('dp_dtop', String(V.dtop)); }
  tellD(); }

// IndexedDB, the same store and keys as the current app
const idb = (() => { let p: Promise<IDBDatabase> | null = null; return () => p || (p = new Promise((ok, no) => { try { const q = indexedDB.open('prospect', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); } catch (e) { no(e); } })); })();
async function idbGet(k: string): Promise<Raw | null> { try { const d = await idb(); return await new Promise(ok => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); } catch { return null; } }
async function idbSet(k: string, v: unknown) { try { const d = await idb(); d.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch { /* full */ } }

function apply(raw: Raw, dropped: Raw[] | null) { const marks = dropped ? new Map<number, string>(dropped.map((x: Raw) => [x[0], x[1]] as [number, string])) : null;
  D.drops = (raw.rows || []).map((x: Raw) => { const o: Raw = Array.isArray(x) ? { id: x[0], unit: x[1], house_number: x[2], street: x[3], suburb: x[4], lat: x[5], lng: x[6], score: x[7], reasons: [x[8]], dropped_at: x[9] } : { ...x };
    if (marks) o.dropped_at = marks.get(o.id) || null; if (o.ago != null) { o.dropped_at = new Date(Date.now() - o.ago).toISOString(); delete o.ago; } return o; });
  D.streets = raw.streets || []; if (dropped) D.hmarks = new Map(dropped.map((x: Raw) => [x[0], x[1]] as [number, string]));
  if (!V.topChosen && V.dtop === 0 && D.drops.length > 3000) V.dtop = 1000; }   // lots of addresses: start on the top 1000 so the phone stays quick
let loading: Promise<void> | null = null;
export function loadDrops() { if (loading) return loading;
  loading = (async () => { if (isDemo()) { if (!D.raw) { D.raw = JSON.parse(JSON.stringify(demoData.drops)); apply(D.raw!, null); demoHouses(); } D.loaded = true; tellD(); return; }
    const houses = loadHouses();   // every house loads alongside, as the current app does (it asks first)
    try { if (!D.raw) { const c = await idbGet('drops'); if (c && c.version) { D.raw = c; D.marks = c.marks || null; apply(c, D.marks); D.loaded = true; tellD(); } }
      let r = await send('drops', { have: D.raw?.rows?.length ? D.raw.version : null }); if (r.same && !D.raw?.rows?.length) r = await send('drops', { have: null });   // an empty saved copy never sticks
      if (!r.same) D.raw = { version: r.version, rows: r.rows || [], streets: r.streets || [] };
      D.marks = r.dropped || null; D.raw!.marks = D.marks; idbSet('drops', D.raw); apply(D.raw!, D.marks); D.loaded = true; D.error = null; tellD(); await houses; }
    catch (e) { if (!D.loaded) D.error = (e as Error).message; tellD(); } })().finally(() => { loading = null; });
  return loading; }

// every house (js/24): ids of every home in the patch, so a street counts as done once all its homes are dropped
function decode(d: Raw) { const p = d.p || [], n = (p.length / 3) | 0, f = new Array(n), ids = new Set<number>(); let la = 0;
  for (let i = 0, k = 0; i < n; i++, k += 3) { la += p[k]; const id = p[k + 2]; ids.add(id); f[i] = { type: 'Feature', id, properties: {}, geometry: { type: 'Point', coordinates: [d.ln0 + p[k + 1] / 1e5, d.la0 + la / 1e5] } }; }
  return { geo: { type: 'FeatureCollection', features: f }, ids }; }
let hLoadedAt = 0;
async function loadHouses() { if (Date.now() - hLoadedAt < 10 * 60e3) return;
  try { if (!D.hgeo) { const c = await idbGet('houses'); if (c && c.version) { const x = decode(c.data); D.hgeo = x.geo; D.hids = x.ids; D.hver = c.version; } }
    const r = await send('houses', { have: D.hver || null }); if (r && !r.same && r.data) { idbSet('houses', { version: r.version, data: r.data }); const x = decode(r.data); D.hgeo = x.geo; D.hids = x.ids; D.hver = r.version; }
    hLoadedAt = Date.now(); tellD(); } catch { /* the best homes still work */ } }
function demoHouses() { const ids = new Set<number>(); D.drops.forEach(x => { for (let j = 0; j < 4; j++) ids.add(7e6 + x.id + j * 1e5); }); D.hids = ids; }
const byIdCache: { src: Raw[] | null; m: Map<number, Raw> } = { src: null, m: new Map() };
export const byId = () => { if (byIdCache.src !== D.drops) { byIdCache.src = D.drops; byIdCache.m = new Map(D.drops.map(x => [x.id, x])); } return byIdCache.m; };
export const hDropped = (id: number) => { const at = D.hmarks.get(id); if (at) return isDroppedAt(at); const x = byId().get(id); return !!(x && isDropped(x)); };
export const leftIds = (ids: number[]) => { const b = byId(), h = D.hids; return ids.filter(id => (b.has(id) || (h && h.has(id))) && !hDropped(id)); };

// what shows: the walk circle when set, else the top N (or all)
export const focusSub = () => V.focus ? 'around ' + V.focus.addr : null;
export function focusRows() { const f = V.focus; if (!f) return []; const c = [f.lat, f.lng]; return D.drops.filter(x => x.lat != null && dist(c, [x.lat, x.lng]) <= f.r); }
export function dropRows() { if (V.focus) return focusRows(); if (!V.dtop) return D.drops; return D.drops.filter(x => !isDropped(x)).sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0)).slice(0, V.dtop); }
export type Group = { k: string; n: number; avg: number; ids: number[]; pts: number[][]; near?: number };
export function dropGroups(by: 'street' | 'suburb'): Group[] {
  if (V.focus && by !== 'suburb') { const f = V.focus, c = [f.lat, f.lng], sub = focusSub(), g = new Map<string, Raw>();
    for (const x of focusRows()) { if (isDropped(x)) continue; const k = `${x.street || 'Unknown'}, ${sub}`, o = g.get(k) || { k, n: 0, total: 0, ids: [], pts: [], near: 1e9 };
      o.n++; o.total += Number(x.score) || 0; o.ids.push(x.id); o.pts.push([x.lat, x.lng]); o.near = Math.min(o.near, dist(c, [x.lat, x.lng])); g.set(k, o); }
    return [...g.values()].map(o => ({ ...o, avg: o.total / o.n }) as Group).sort((a, b) => a.near! - b.near!); }
  if (D.streets.length) { const b = byId(), live = (id: number) => b.has(id) && !isDropped(b.get(id)!);
    if (by !== 'suburb') return D.streets.filter(st => st.n >= 3).map(st => ({ k: `${st.street}, ${st.suburb}`, n: st.n, avg: sval(st), ids: (st.ids || []).filter(live), pts: (st.paths || []).flat().map(([x, y]: number[]) => [y, x]) })).filter(g => g.ids.length).sort((a, b2) => b2.avg - a.avg);
    const m = new Map<string, Raw>();
    for (const st of D.streets) { const o = m.get(st.suburb) || { k: st.suburb, n: 0, tot: 0, ids: [], pts: [] }; o.n += st.n; o.tot += (Number(st.avg) || 0) * st.n; o.ids.push(...(st.ids || []).filter(live)); m.set(st.suburb, o); }
    for (const x of D.drops) { const o = m.get(x.suburb); if (o && x.lat != null) o.pts.push([x.lat, x.lng]); }
    return [...m.values()].filter(o => o.n >= 10 && o.ids.length).map(o => ({ ...o, avg: o.tot / o.n }) as Group).sort((a, b2) => b2.avg - a.avg); }
  const g = new Map<string, Raw>();
  for (const x of dropRows()) { if (isDropped(x)) continue; const k = by === 'suburb' ? (x.suburb || 'Unknown') : `${x.street || 'Unknown'}, ${x.suburb || ''}`;
    const o = g.get(k) || { k, n: 0, total: 0, ids: [], pts: [] }; o.n++; o.total += Number(x.score) || 0; o.ids.push(x.id); if (x.lat != null) o.pts.push([x.lat, x.lng]); g.set(k, o); }
  return [...g.values()].filter(o => o.n >= 3).map(o => ({ ...o, avg: o.total / o.n }) as Group).sort((a, b) => b.avg - a.avg); }
export function walkSubs() { if (V.focus) return [{ sub: focusSub()!, best: 1, n: 2 }]; const m = new Map<string, Raw>();
  for (const g of dropGroups('street')) { const sub = g.k.split(', ').pop()!; const o = m.get(sub) || { sub, best: 0, n: 0 }; o.best = Math.max(o.best, g.avg); o.n++; m.set(sub, o); }
  return [...m.values()].filter(o => o.n >= 2).sort((a, b) => b.best - a.best) as { sub: string; best: number; n: number }[]; }

// Dropped: shown at once, saved straight away, Undo puts it back (index.html toggleDrop, js/24 the every house marks)
export async function toggleDrop(ids: number[], undo: boolean, ask?: (q: string, ok: string) => Promise<boolean>) {
  if (!undo && ids.length > 60 && ask && !(await ask(`Mark all ${ids.length.toLocaleString('en-AU')} letterboxes dropped?`, 'Yes, all dropped'))) return;
  const set = new Set(ids), now = new Date().toISOString(), prev = new Map<number, string | null>(), hprev = new Map(ids.map(id => [id, D.hmarks.get(id)]));
  D.drops.forEach(x => { if (set.has(x.id)) { prev.set(x.id, x.dropped_at); x.dropped_at = undo ? null : now; } });
  ids.forEach(id => undo ? D.hmarks.delete(id) : D.hmarks.set(id, now));
  const save = () => { if (D.marks && D.raw) { D.marks = D.drops.filter(x => x.dropped_at).map(x => [x.id, x.dropped_at]); D.raw.marks = D.marks; idbSet('drops', D.raw); } };
  save(); tellD();
  try { if (!isDemo()) await send('mark_dropped', { ids, undo }); if (!undo) toast(ids.length === 1 ? 'Marked dropped' : `${ids.length} houses marked dropped`, { label: 'Undo', run: () => toggleDrop(ids, true) }); }
  catch (e) { D.drops.forEach(x => { if (prev.has(x.id)) x.dropped_at = prev.get(x.id); }); hprev.forEach((v, id) => v ? D.hmarks.set(id, v) : D.hmarks.delete(id)); save(); tellD(); toast((e as Error).message); } }

export function downloadDrops() { const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`, rows = dropRows().filter(x => !isDropped(x));
  const csv = ['Unit,Number,Street,Suburb,Score,Reasons', ...rows.map(x => [x.unit, x.house_number, x.street, x.suburb, Math.round(x.score), (x.reasons || []).join('; ')].map(q).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `card-drops-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); }

// HAY-49: one short hook per house from its reason, and a strength 1 to 3 against every house
export function dropHook(x: Raw): { i: string; tone: string; t: string; s?: string } { const r = String((x.reasons || [])[0] || ''); let m: RegExpMatchArray | null;
  if ((m = r.match(/^Listing withdrawn or expired (\w+ \d{4})/i))) return { i: 'flag', tone: 'bad', t: 'Listing pulled ' + m[1] };
  if (/subdivision/i.test(r)) return { i: 'land', tone: 'nothing', t: 'Subdivision DA' };
  if ((m = r.match(/^Neighbour at .*? sold(?: for (\$[\d.]+[km]))?(?: \(([^)]+)\))?/i))) return { i: 'tag', tone: 'win', t: 'Nearby sold' + (m[1] ? ' ' + m[1] : ''), s: m[2] || '' };
  if ((m = r.match(/^No sale on record since (\d{4})/i))) return { i: 'cal', tone: 'accent', t: 'No sale since ' + m[1] };
  if ((m = r.match(/^Owned (\d+) yrs?/i))) return { i: 'clock', tone: /prime/i.test(r) ? 'later' : 'none', t: 'Owned ' + m[1] + (m[1] === '1' ? ' year' : ' years') };
  return { i: 'house', tone: 'none', t: r.replace(/\s*\([^)]*\)\s*$/, '') || 'Worth a card' }; }
let tierCache: { of: Raw[] | null; f: (x: Raw) => number } = { of: null, f: () => 1 };
export function dropTier() { if (tierCache.of === D.drops) return tierCache.f; const sc = D.drops.map(x => Number(x.score) || 0).sort((a, b) => b - a), hi = sc[Math.floor(sc.length * 0.1)] ?? Infinity, mid = sc[Math.floor(sc.length * 0.4)] ?? Infinity;
  const f = (x: Raw) => { const v = Number(x.score) || 0; return v >= hi ? 3 : v >= mid ? 2 : 1; }; tierCache = { of: D.drops, f }; return f; }
// the dot on the Filters button: something other than the plain pins is showing
export const clearFilters = () => setV({ lays: new Set(['pins']), tiers: new Set(STREET_KEYS), mx: { sales: false, pipe: false } });
// a walk can take all afternoon, so it and its filters stay until the next day
// phones: the tab you were on (Streets, Suburbs or Map). A computer always opens on the map
keepVisit('drops/tab', { get: () => V.dview === 'map' ? 'map' : V.dgroup, set: v => { if (!isPhone() || !isNext()) return; if (v !== 'map') V.dgroup = v === 'suburb' ? 'suburb' : 'street'; V.dview = v === 'map' ? 'map' : 'list'; }, reset: () => {} });
keepVisit('drops', { get: () => 0, set: () => {}, reset: g => { if (g === 1 && V.focus) return; clearFilters(); if (g === 2) setV({ focus: null, dtop: 0 }); } });
export const filtersOn = () => !(V.lays.size === 1 && V.lays.has('pins')) || V.tiers.size < STREET_KEYS.length || V.mx.sales || V.mx.pipe;
