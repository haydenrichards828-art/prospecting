// A home for sale and the person selling it, joined both ways (30 Dec). Joined by the home itself, never by a near enough address: no
// link is better than the wrong person. The demo's homes have no home number, so there it is the exact address.
import { isDemo, type Raw } from '../live';
import { known } from '../calls/openhomes';
import { shortAddr } from '../next/parts';
import demoData from './demo.json';

export const toStock = (id: number) => { dispatchEvent(new CustomEvent('v2stock', { detail: id })); };
const same = (a: Raw, b: Raw) => shortAddr(String(a.address || a.street_address || '')).toLowerCase() === shortAddr(String(b.address || b.street_address || '')).toLowerCase() && String(a.suburb || '').toLowerCase() === String(b.suburb || '').toLowerCase();
export function stockOf(deal: Raw): Raw | undefined { return isDemo() ? (demoData.listings as Raw[]).find(t => same(t, deal)) : known.listings.find((t: Raw) => t.property_id && +t.property_id === +deal.property_id && t.status !== 'gone'); }
export function ownerOf(t: Raw, pipe: Raw[], people: Raw[]): { id: number; name: string } | undefined {
  const d = pipe.find(x => (x.stage === 'listed' || x.stage === 'appraisal') && (isDemo() ? same(t, x) : t.property_id && +x.property_id === +t.property_id));
  if (d) return d.lead_id ? { id: +d.lead_id, name: String(d.lead_name || d.owner_name || 'Owner') } : undefined;
  const p = isDemo() || !t.property_id ? undefined : people.find(l => +l.property_id === +t.property_id && l.lead_type !== 'Buyer'); return p ? { id: +p.id, name: String(p.name || 'Owner') } : undefined; }
