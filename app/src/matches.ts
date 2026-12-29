// Dignam homes for sale that suit a buyer, the current app's way (index.html matchLead, matchesFor, fitGap, pitch;
// js/03 rejectMatch's buy.no; js/31 priceShown; js/68 under offer). Tier 1 is in their suburbs, tier 2 elsewhere; a home
// the listing doesn't say enough about to rule out shows "check beds" and so on.
import type { Raw } from './live';
import { whereFor } from './suburbs';

const money = (v: number) => '$' + (v >= 1e6 ? Math.round(v / 1e4) / 100 + 'm' : Math.round(v / 1e3) + 'k');
export const ltype = (t: unknown) => { const s = String(t || '').toLowerCase(); if (/unit|apartment|flat/.test(s)) return 'Apartment'; if (/town/.test(s)) return 'Townhouse'; if (/villa/.test(s)) return 'Villa'; if (/land|vacant|lot/.test(s)) return 'Land'; return s ? 'House' : ''; };
const MUST_RX: Record<string, RegExp> = { 'Bathroom downstairs': /single[- ]level|single[- ]storey|one level|no (internal )?stairs|(bath|toilet|wc|powder)[^.]{0,40}(downstairs|ground floor|lower level)|(downstairs|ground floor|lower level)[^.]{0,40}(bath|toilet|wc|powder)/i, 'No stairs': /single[- ]level|single[- ]storey|no stairs|one level|level (entry|access)/i, 'Single level': /single[- ]level|single[- ]storey|one level/i,
  'Granny flat': /granny|secondary dwelling|self[- ]contained/i, Pool: /\bpool\b/i, 'Ocean view': /ocean|sea view|water view|coastal view/i,
  'Double garage': /double (lock[- ]?up )?garage|two car garage/i, Yard: /yard|garden|lawn/i, 'Near school': /school/i };
export const hasCriteria = (b: Raw = {}) => !!(b.max || b.min || b.beds || b.baths || b.cars || (b.types || []).length || b.land || b.flat || (b.musts || []).length || (b.suburbs || []).length);

export type Match = { t: Raw; tier: 1 | 2; unknown: string[]; near?: boolean };
// js/79 (11 Dec): the feed calls many villas and townhouses "Unit", so the description wins; one bathroom short of what
// they asked for still shows, marked as a near miss
const realType = (t: Raw) => { const d = String(t.description || '').slice(0, 400).toLowerCase(); if (/\bvilla\b/.test(d)) return 'Villa'; if (/\btown ?house\b/.test(d)) return 'Townhouse'; return null; };
export function matchLead(l: Raw, t0: Raw): Match | null {
  const rt = /unit|apartment/i.test(String(t0.ptype || '')) ? realType(t0) : null, t = rt ? { ...t0, ptype: rt } : t0;
  const m = match1(l, t); if (m) return { ...m, t: t0 };
  const b = l.buy || {}; if (b.baths && t.baths != null && +t.baths === +b.baths - 1) { const n = match1({ ...l, buy: { ...b, baths: +t.baths } }, t); if (n) return { ...n, t: t0, unknown: [...n.unknown, `${t.baths} bathroom`] }; }
  return null; }
function match1(l: Raw, t: Raw): Match | null {
  const b = l.buy || {}, unknown: string[] = [], desc = String(t.description || '');
  if (b.max && t.price_min != null && +t.price_min > +b.max) return null;
  if (b.min && t.price_max != null && +t.price_max < +b.min) return null;
  if ((b.max || b.min) && t.price_min == null && t.price_max == null) unknown.push('price');
  for (const k of ['beds', 'baths', 'cars']) if (b[k]) { if (t[k] == null) unknown.push(k); else if (+t[k] < +b[k]) return null; }
  if ((b.types || []).length) { const ty = ltype(t.ptype); if (!ty) unknown.push('type'); else if (!b.types.includes(ty)) return null; }
  if (b.land) { if (t.land == null) unknown.push('land'); else if (+t.land < +b.land) return null; }
  if (b.flat) { if (!desc) unknown.push('flat block'); else if (!/\b(level|flat)\b[^.]{0,20}\b(block|land|site|lot|yard|parcel)\b|level block|flat block|level land/i.test(desc)) return null; }
  for (const m of b.musts || []) { if (m === 'Double garage' && t.cars != null && +t.cars >= 2) continue;
    const rx = MUST_RX[m] || new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (!desc) { unknown.push(m.toLowerCase()); continue; } if (!rx.test(desc)) return null; }
  const w = whereFor(b, t.suburb);   // beside one of their suburbs counts when they take surrounding areas (29 Dec), after the ones they named
  return { t, tier: w === 2 ? 2 : 1, unknown, near: w === 1 };
}
function fitGap(l: Raw, t: Raw) { const b = l.buy || {}; let g = 0; const p = +t.price_max || +t.price_min || 0;
  if (b.max && p) g += Math.abs(+b.max - p) / +b.max; else if (!p) g += 0.5;
  if (b.beds && t.beds != null) g += Math.max(0, +t.beds - +b.beds) * 0.15; return g; }
export function matchesFor(l: Raw, listings: Raw[]): Match[] {
  if (!hasCriteria(l.buy)) return []; const no: number[] = (l.buy || {}).no || [];
  return listings.map(t => matchLead(l, t)).filter((x): x is Match => !!x && !no.includes(+x.t.id))
    .sort((a, b) => a.tier - b.tier || +!!a.near - +!!b.near || a.unknown.length - b.unknown.length || fitGap(l, a.t) - fitGap(l, b.t));
}
export const newMatches = (l: Raw, listings: Raw[]) => { const seen = new Set((l.seen_listings || []).map(Number)); return matchesFor(l, listings).filter(x => x.tier === 1 && !seen.has(+x.t.id)); };

export function priceShown(t: Raw) { const lo = t.price_min, hi = t.price_max, x = String(t.price_text || '').trim();
  if (lo == null && hi == null && /under\s*(offer|contract)/i.test(x)) return 'Price hidden';
  if (lo != null || hi != null) return lo != null && hi != null && hi > lo ? `${money(lo)} to ${money(hi)}` : money(lo != null ? lo : hi);
  if (/off\s*market/i.test(x)) return 'Off market'; if (/auction/i.test(x)) return 'Auction'; if (/expression|eoi/i.test(x)) return 'Expressions of interest';
  if (/contact|enquir|request|call/i.test(x)) return 'Price on request'; return x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : 'No price yet'; }
export const listingLine = (t: Raw) => [priceShown(t), t.beds != null ? `${t.beds} bed` : '', t.baths != null ? `${t.baths} bath` : '', t.cars != null ? `${t.cars} car` : '', ltype(t.ptype), t.land ? `${Math.round(t.land)} m²` : ''].filter(Boolean).join(' · ');
// the text about a home (Hayden, 29 Dec: better messages). Said the way a person would, the home on its own lines, and the link last
// so the phone shows its photo. No link to anything but the listing itself.
export const homeWords = (t: Raw) => { const k = ltype(t.ptype).toLowerCase(), r = [t.beds != null && `${t.beds} bed`, t.baths != null && `${t.baths} bath`, t.cars ? `${t.cars} car` : ''].filter(Boolean).join(', '); return k === 'land' ? [t.land && `${Math.round(t.land).toLocaleString('en-AU')} m² of land`].filter(Boolean).join('') || 'Land' : [r, k].filter(Boolean).join(' '); };
export const pitch = (l: Raw, t: Raw) => [`Hi ${(l.name || '').trim().split(/[ &]/)[0] || 'there'}, it's Marlowe from Dignam. I think this home could suit you.`,
  [[t.address, t.suburb].filter(Boolean).join(', '), homeWords(t), priceShown(t)].filter(Boolean).join('\n'), `Would you like to take a look?${t.url ? '\n' + t.url : ''}`].join('\n\n');
const telOf = (p: string) => (String(p || '').split(/\s*[,/;]\s*/)[0] || '').replace(/[^\d+]/g, '');
export const smsLink = (phone: string, body: string) => `sms:${telOf(phone)}${/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(body)}`;
