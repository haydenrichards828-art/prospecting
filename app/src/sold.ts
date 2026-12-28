// What Dignam has sold (25 Dec): the agency's own public list, with the real sold date, the price when it's public, a photo
// and who sold it. Sold used to show the day a deal was moved to Sold, which for all three of Marlowe's was 10 to 34 days
// after the house sold. Order of trust: Dignam's list, then the government's sale, then the day it was moved here.
// Card drops' walks around a sold home read the same list (drops/walk.ts).
import { useEffect, useState } from 'react';
import { isDemo, type Raw } from './live';
import { keep, snap } from './sync';
import { nw } from './search/core';

export type Sale = { a: string; s: string; d: string; p: number | null; t?: string; g?: string; la?: number; ln?: number };
const DAY = 864e5, FEED = 'https://www.dignam.com.au/wp-json/api/listings/all?status=sold&type=property&limit=50&paged=';
const iso = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
export const noon = (d: string) => Date.parse(d + 'T12:00:00');   // a day with no time, safe to count with

function read(x: Raw): Sale | null { const p = x.price || {}, m = String(p.soldDate || '').match(/^(\d{4})(\d{2})(\d{2})$/), a = x.address || {}; if (!m) return null;
  const c = a.coordinates || (typeof x.coordinates === 'string' ? (([lat, lng]: string[]) => ({ lat, lng }))(x.coordinates.split(',')) : x.coordinates) || {};
  const n = Number(String(p.value || '').replace(/[^\d]/g, '')), im = String(x.propertyImage?.featured || ''), who = Array.isArray(x.agents) ? x.agents.map((g: Raw) => g.name).filter(Boolean) : [];
  const line = String(a.streetAddress || x.title || '').trim(), unit = String(a.unit || '').trim();
  return { a: unit && !line.startsWith(unit + '/') ? unit + '/' + line : line, s: a.suburb || '', d: `${m[1]}-${m[2]}-${m[3]}`, p: n > 50000 ? n : null, t: /^https:/.test(im) ? im.replace('/slider2/', '/thumbnail/') : undefined, g: who.join(', ') || undefined, la: Number(c.lat) || undefined, ln: Number(c.lng) || undefined }; }

const DEMO: [string, string, number | null, number, string][] = [['40 Demo St', 'Thirroul', 1760000, 6, 'Priya Shah'], ['12 Ocean Street', 'Woonona', 1250000, 3, 'Josh Reid'], ['7 Moore Street', 'Austinmer', 1680000, 5, 'Priya Shah'], ['2/41 Station Street', 'Thirroul', 865000, 8, 'Kate Lowe'], ['19 Park Road', 'Bulli', 1420000, 11, 'Josh Reid'], ['5 Raymond Road', 'Thirroul', 1395000, 16, 'Priya Shah'], ['33 Railway Street', 'Corrimal', null, 22, 'Kate Lowe']];

let cache: Sale[] | null = null, at = 0, bad = false, out: Promise<Sale[]> | null = null; const subs = new Set<() => void>();
const now = () => cache || (cache = snap<Sale[]>('sales') || null);
export function loadSales(): Promise<Sale[]> {
  if (isDemo()) return Promise.resolve(cache = cache || DEMO.map(([a, s, p, ago, g]) => ({ a, s, p, g, d: iso(new Date(Date.now() - ago * DAY)) })));
  if (cache && Date.now() - at < 30 * 6e4) return Promise.resolve(cache);
  return out || (out = Promise.all([1, 2].map(async n => { const r = await fetch(FEED + n, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`Dignam's sold list answered ${r.status}`); const j = await r.json(); return (Array.isArray(j.results) ? j.results : []) as Raw[]; }))
    .then(ps => { const rows = ps.flat().map(read).filter((x): x is Sale => !!x && !!x.a); if (rows.length) { cache = rows.sort((a, b) => b.d.localeCompare(a.d)); at = Date.now(); bad = false; keep('sales', cache); } return cache || []; })
    .finally(() => { out = null; })); }
// the list, or undefined until the first answer; [] when Dignam's site can't be reached
export function useSales(on = true): Sale[] | undefined { const [, tick] = useState(0);
  useEffect(() => { if (!on) return; const f = () => tick(n => n + 1); subs.add(f); loadSales().catch(() => { bad = true; }).finally(() => subs.forEach(g => g())); return () => { subs.delete(f); }; }, [on]);
  return now() || (isDemo() && on ? (loadSales(), cache!) : bad ? [] : undefined); }

// the same home: number and street alike, in the same suburb or within 1.5 km (90 Morrison Ave is
// Coledale here, pinned to the middle of it, and Wombarra there, 1 km on)
const key = (a: string) => { const m = String(a || '').trim().toLowerCase().match(/^(?:(?:unit|u)?\s*([0-9a-z]+)\s*\/\s*)?([0-9]+[a-z]?(?:\s*-\s*[0-9]+[a-z]?)?)\s+(.+)$/); return m ? `${m[1] || ''}|${m[2].replace(/\s/g, '')}|${nw(m[3]).join(' ')}` : ''; };
// unit, number and street, for telling two addresses apart
export const placeKey = key;
export const inSuburb = (x: Raw, z: Sale) => nw(x.suburb || '').join(' ') === nw(z.s).join(' ');
const near = (x: Raw, z: Sale) => { if (inSuburb(x, z)) return true; if (!x.lat || !x.lng || !z.la || !z.ln) return false; const dy = (+x.lat - z.la) * 111320, dx = (+x.lng - z.ln) * 111320 * Math.cos(z.la * Math.PI / 180); return Math.hypot(dx, dy) < 1500; };
export const sameHome = (x: Raw, z: Sale) => { const k = key(x.street_address); return !!k && k === key(z.a) && near(x, z); };
const about = (x: Raw) => (now() || []).filter(z => sameHome(x, z));

export type Sold = { d?: string; price?: number; photo?: string; agents?: string; sure: boolean };
// a deal in Sold: when it really sold and for how much
export function soldOf(x: Raw): Sold { const on = x.sold_at ? Date.parse(x.sold_at) : Date.now(), fits = (d: string) => noon(d) > on - 200 * DAY && noon(d) < on + 60 * DAY;
  const z = about(x).filter(q => fits(q.d)).sort((a, b) => Math.abs(noon(a.d) - on) - Math.abs(noon(b.d) - on))[0], gov = x.last_sale_date && fits(String(x.last_sale_date).slice(0, 10)) ? String(x.last_sale_date).slice(0, 10) : undefined;
  const d = (x.sold_on && String(x.sold_on).slice(0, 10)) || z?.d || gov, price = +x.sold_price || z?.p || (gov && +x.last_sale_price) || undefined;
  return { d: d || (x.sold_at ? iso(new Date(x.sold_at)) : undefined), price: price || undefined, photo: z?.t, agents: z?.g, sure: !!d }; }
// a home still in Listings that Dignam's list says has sold
export function soldAlready(x: Raw): Sale | undefined { if (x.stage !== 'listed') return undefined; const from = x.listed_at ? Date.parse(x.listed_at) - 60 * DAY : 0; return about(x).find(z => noon(z.d) >= from); }
// a sale's price in full: $1.035m, never rounded to $1.04m
export const exact = (v: number) => v >= 1e6 ? '$' + +(v / 1e6).toFixed(3) + 'm' : '$' + +(v / 1e3).toFixed(1) + 'k';
export const byDay = (a: Raw, b: Raw) => String(soldOf(b).d || '').localeCompare(String(soldOf(a).d || ''));
