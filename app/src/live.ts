// Real data for the new version (12 Dec). Same server, same sign in as the current app (they share the page's storage),
// and the same rules the current Leads list uses (js/14-latest.js, js/57-leads.js, js/87-lead-head.js), so every row
// shows what it shows there. ?demo=1, or not signed in, uses the made up data.
import { animateIn, animateOut } from './ui/leave';
import { useEffect, useMemo, useRef, useState } from 'react';
import { newMatches } from './matches';
import { LEADS, DEAL_LEADS, type Lead } from './data';

export const API = 'https://hywtghpfhhvbygunokca.supabase.co/functions/v1/api';
export const isDemo = () => new URLSearchParams(location.search).has('demo') || !localStorage.getItem('dp_token');

type Raw = Record<string, any>;
const TZ = 'Australia/Sydney';
export const todayKey = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
export const dueIn = (d?: string | null) => !d ? null : Math.round((Date.parse(d + 'T00:00:00Z') - Date.parse(todayKey() + 'T00:00:00Z')) / 864e5);
export const money = (v: any) => v == null || v === '' ? '' : '$' + (v >= 1e6 ? Math.round(v / 1e4) / 100 + 'm' : Math.round(v / 1e3) + 'k');
const dayMon = (iso?: string) => !iso ? '' : new Date(iso).toLocaleDateString('en-AU', { timeZone: TZ, day: 'numeric', month: 'short' });
export const dayK3 = (k: string) => new Date(k + 'T00:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
function ago(iso?: string) { if (!iso) return ''; const d = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
  if (d <= 0) return 'today'; if (d === 1) return 'yesterday'; if (d < 7) return d + ' days ago'; if (d < 30) { const w = Math.round(d / 7); return w + (w === 1 ? ' week ago' : ' weeks ago'); }
  if (d < 365) { const m = Math.round(d / 30.4); return m + (m === 1 ? ' month ago' : ' months ago'); } const y = Math.round(d / 365); return y + (y === 1 ? ' year ago' : ' years ago'); }
export const hasCriteria = (b: Raw = {}) => !!(b.max || b.min || b.beds || b.baths || b.cars || (b.types || []).length || b.land || b.flat || (b.musts || []).length || (b.suburbs || []).length);
function buyText(b: Raw = {}) { const p: string[] = [];
  if (b.max || b.min) p.push(b.min && b.max ? `${money(b.min)} to ${money(b.max)}` : b.max ? `up to ${money(b.max)}` : `from ${money(b.min)}`);
  if (b.beds) p.push(`${b.beds}+ bed`); if ((b.suburbs || []).length) p.push(b.suburbs.slice(0, 2).join(', ') + (b.suburbs.length > 2 ? ` +${b.suburbs.length - 2}` : ''));
  return p.join(', '); }
// "homes to send": Dignam homes for sale that fit everything a buyer wants, in their area, not sent yet (index.html matchLead)
const ltype = (t: any) => { t = String(t || '').toLowerCase(); if (/unit|apartment|flat/.test(t)) return 'Apartment'; if (/town/.test(t)) return 'Townhouse'; if (/villa/.test(t)) return 'Villa'; if (/land|vacant|lot/.test(t)) return 'Land'; return t ? 'House' : ''; };
const MUST_RX: Record<string, RegExp> = { 'No stairs': /single[- ]level|single[- ]storey|no stairs|one level|level (entry|access)/i, 'Single level': /single[- ]level|single[- ]storey|one level/i,
  'Granny flat': /granny|secondary dwelling|self[- ]contained/i, Pool: /\bpool\b/i, 'Ocean view': /ocean|sea view|water view|coastal view/i,
  'Double garage': /double (lock[- ]?up )?garage|two car garage/i, Yard: /yard|garden|lawn/i, 'Near school': /school/i };
function tier(l: Raw, t: Raw) { const b = l.buy || {}, desc = String(t.description || '');
  if (b.max && t.price_min != null && +t.price_min > +b.max) return 0; if (b.min && t.price_max != null && +t.price_max < +b.min) return 0;
  for (const k of ['beds', 'baths', 'cars']) if (b[k] && t[k] != null && +t[k] < +b[k]) return 0;
  if ((b.types || []).length) { const ty = ltype(t.ptype); if (ty && !b.types.includes(ty)) return 0; }
  if (b.land && t.land != null && +t.land < +b.land) return 0;
  if (b.flat && desc && !/\b(level|flat)\b[^.]{0,20}\b(block|land|site|lot|yard|parcel)\b|level block|flat block|level land/i.test(desc)) return 0;
  for (const m of b.musts || []) { if (m === 'Double garage' && t.cars != null && +t.cars >= 2) continue;
    const rx = MUST_RX[m] || new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); if (desc && !rx.test(desc)) return 0; }
  const subs = (b.suburbs || []).map((x: string) => x.toLowerCase()); return !subs.length || subs.includes(String(t.suburb || '').toLowerCase()) ? 1 : 2; }
// homes to send: new in-area matches, leaving out any they said no to (the current app's newMatches)
const toSend = (l: Raw, listings: Raw[]) => newMatches(l, listings).length; void tier;
const TFS: Record<string, string> = { Now: 'Now', '0–1 month': '0–1 mth', '1–3 months': '1–3 mths', '3–6 months': '3–6 mths', '6–12 months': '6–12 mths', '12+ months': '12+ months' };
const ROLE: Record<string, Lead['role']> = { 'Potential Vendor': 'Seller', Buyer: 'Buyer', 'Buyer/Vendor': 'Buying and selling', Investor: 'Investor', 'Past Client': 'Past client', Other: 'Other' };
const TORD: Record<string, number> = { Hot: 0, Warm: 1, Nurture: 2, Cold: 3 };
// the house from above, as the current list shows it (NSW imagery)
export function aerial(r: Raw) { if (r.lat == null || r.lng == null) return undefined; const la = +r.lat, lo = +r.lng, vs = 0.00055, hs = vs / 0.829;
  return `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/export?bbox=${(lo - hs).toFixed(6)},${(la - vs).toFixed(6)},${(lo + hs).toFixed(6)},${(la + vs).toFixed(6)}&bboxSR=4326&imageSR=3857&size=240,240&format=jpg&f=image`; }

export function toLead(r: Raw, listings: Raw[] = []): Lead {
  const n = dueIn(r.follow_up), note = (r.notes || [])[0], next = String(r.next_action || '').trim();
  const role = ROLE[r.lead_type] || (hasCriteria(r.buy) ? 'Buyer' : 'Seller');
  return {
    id: r.id, name: r.name || r.address || r.phone || 'Unnamed lead', role, address: r.name ? r.address || '' : '', suburb: r.suburb || '', phone: r.phone || '',
    tags: Array.isArray(r.tags) ? r.tags : [], photo: aerial(r), temperature: r.temperature, status: r.status === 'Not Ready' ? 'Not ready' : undefined, stage: r.status || 'Lead', home: !!r.property_id, send: toSend(r, listings),
    about: (() => { const w = hasCriteria(r.buy) ? buyText(r.buy) : '', m = String(r.motivation || '').replace(/\s+/g, ' ').trim();
      return role === 'Buyer' ? w : role === 'Buying and selling' ? [w, m].filter(Boolean).join(' · ') : m || (ROLE[r.lead_type] ? '' : w); })(),
    timeframe: TFS[r.timeframe] || undefined, spoke: r.last_contact ? 'Spoke ' + ago(r.last_contact) : 'Not spoken to yet',
    next: next ? next[0].toUpperCase() + next.slice(1).toLowerCase() : 'Follow up',
    when: n === null ? 'No date' : n < 0 ? (n === -1 ? '1 day late' : `${-n} days late`) : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : dayK3(r.follow_up),
    group: n === null ? 'No date' : n < 0 ? 'Overdue' : n === 0 ? 'Today' : n <= 7 ? 'Next 7 days' : 'Later',
    noteAt: note ? dayMon(note.at || note.created_at) : undefined, note: note ? String(note.body || '').replace(/\s+/g, ' ').trim() : 'No notes yet',
    followUp: r.follow_up ? dayK3(r.follow_up) : undefined, motivation: r.motivation || undefined, theirPrice: money(r.expect_price) || undefined,
    wants: hasCriteria(r.buy) ? buyText(r.buy) : undefined,
    buy: hasCriteria(r.buy) ? (() => { const b = r.buy || {};
      return { price: b.min && b.max ? `${money(b.min)} to ${money(b.max)}` : b.max ? `Up to ${money(b.max)}` : b.min ? `From ${money(b.min)}` : undefined,
        beds: b.beds || undefined, baths: b.baths || undefined, cars: b.cars || undefined, type: (b.types || []).join('/') || undefined, land: b.land || undefined,
        suburbs: b.suburbs || [], musts: [...(b.flat ? ['Flat block'] : []), ...(b.musts || [])] }; })() : undefined, notes: (r.notes || []).map((x: Raw) => ({ id: x.id, iso: x.at || x.created_at, at: dayMon(x.at || x.created_at), body: x.body || '', files: (x.files || []).length ? x.files : undefined })),
    sortKey: `${TORD[r.temperature] ?? 1.5}|${r.follow_up || '9999'}` };
}

export type Load<T> = { data: T | null; error: string | null; signedOut: boolean };
export type LeadStore = Load<Lead[]> & { raw: (id: number) => Raw | undefined; change: (id: number, action: string, body: Raw, patch: Raw) => Promise<boolean>; remove: (id: number, label: string) => Promise<boolean>; refresh: () => void; listings: Raw[]; more: Lead[]; all: () => Raw[]; patch: (id: number, p: Raw) => void };
export type { Raw };

// a change: shown at once, sent with a key so a resend never saves twice (api_ops), put back if the server says no
const READS = new Set(['list', 'leads', 'drops', 'today', 'callbacks', 'elists', 'overview', 'pipeline']);
const EDITS = new Set(['set_value', 'set_tags', 'delete_lead', 'delete_pipeline', 'restore_trash', 'houses', 'house', 'blds']);   // these live in the edits function
const INTEG = new Set(['fu_time', 'building_sales']);   // the integrations function (its list and save go by name: send(x, b, { fn: 'integrations' }))
const EXTRA = new Set(['street_update', 'referrals', 'save_partner', 'archive_partner', 'save_referral', 'log_send']);   // the extra function (the current app's api2)
const NOTES = new Set(['edit_lead_note', 'add_note', 'upload_url', 'attach', 'unattach', 'files']);   // and these in the notes function
export async function send(action: string, body: Raw, opt: boolean | { keepalive?: boolean; fn?: string } = false) {
  // 13 Dec: reads carry no op key. The server's once() saves a copy of each answer, and a compressed (large) answer
  // can't be read back there, so the call list came back with no rows
  const op = READS.has(action) ? undefined : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10), o = typeof opt === 'boolean' ? { keepalive: opt } : opt, keepalive = !!o.keepalive;
  const fn = o.fn || (EDITS.has(action) ? 'edits' : NOTES.has(action) ? 'notes' : INTEG.has(action) ? 'integrations' : EXTRA.has(action) ? 'extra' : 'api');
  let r: Response;
  try { r = await fetch(API.replace(/\/api$/, '/' + fn), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('dp_token') || '' }, body: JSON.stringify({ action, ...body, op }), keepalive }); }
  catch { throw new Error("Can't reach the server. Check your signal."); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Something went wrong'); if (fn !== 'integrations') sent?.(action, body); return j; }
// told after each change goes through (integrations sends events out from here)
let sent: ((action: string, body: Raw) => void) | null = null;
export const onSent = (f: (action: string, body: Raw) => void) => { sent = f; };
export type Act = { label: string; run: () => void };
let toastFn: (m: string, a?: Act) => void = () => {};
export const onToast = (f: (m: string, a?: Act) => void) => { toastFn = f; };
export const toast = (m: string, a?: Act) => toastFn(m, a);
export function useLeads(): LeadStore {
  const [rows, setRows] = useState<{ raw: Raw[]; listings: Raw[]; more?: Raw[] } | null>(null);
  const [st, set] = useState<Load<Lead[]>>({ data: isDemo() ? LEADS : null, error: null, signedOut: false });
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);   // read the leads again quietly (a new note gets its id from the server this way)
  useEffect(() => { if (isDemo()) return; let gone = false;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('dp_token') || '' }, body: JSON.stringify({ action: 'leads' }) })
      .then(async r => { const j = await r.json().catch(() => ({})); if (gone) return;
        if (r.status === 401) return set({ data: null, error: null, signedOut: true });
        if (!r.ok) return tick ? undefined : set({ data: null, error: j.error || 'Server error', signedOut: false });
        setRows({ raw: j.leads || [], listings: j.listings || [], more: j.more || [] }); })
      .catch(() => { if (!gone && !tick) set({ data: null, error: "Can't reach the server", signedOut: false }); });
    return () => { gone = true; }; }, [tick]);
  useEffect(() => { if (rows) set({ data: rows.raw.map(x => toLead(x, rows.listings)).sort((a, b) => (a.sortKey || '').localeCompare(b.sortKey || '')), error: null, signedOut: false }); }, [rows]);
  // the latest rows, so an Undo pressed seconds later works from what's on screen now, not from when it was offered
  const now = useRef(rows); now.current = rows;
  // people who aren't on the Leads list (an appraisal, a listing, a past client) come back as 'more'; the board opens them too
  const all = () => now.current ? [...now.current.raw, ...(now.current.more || [])] : [];
  const raw = (id: number) => all().find(x => x.id === id);
  async function change(id: number, action: string, body: Raw, patch: Raw) {
    if (isDemo()) { set(s => ({ ...s, data: (s.data || []).map(l => l.id === id ? { ...l, ...patch.demo } : l) })); return true; }
    const before = raw(id); if (!now.current || !before) return false;
    const lay = (p: Raw) => setRows(r => r && { ...r, raw: r.raw.map(x => x.id === id ? { ...x, ...p } : x), more: (r.more || []).map(x => x.id === id ? { ...x, ...p } : x) });
    lay(patch.raw || {});
    try { await send(action, body); return true; } catch (e) { lay(before); toast("Didn't save. " + (e as Error).message); return false; } }
  // delete: into the bin on the server (the same bin as the current app), with Undo to bring them back
  async function remove(id: number, label: string) {
    if (isDemo()) { const gone = st.data?.find(l => l.id === id); await animateOut([`lead-${id}`]); set(s => ({ ...s, data: (s.data || []).filter(l => l.id !== id) }));
      toast(`${label} deleted`, { label: 'Undo', run: () => { if (gone) { set(s => ({ ...s, data: [...(s.data || []), gone] })); animateIn([`lead-${id}`]); } } }); return true; }
    const before = now.current?.raw.find(x => x.id === id); if (!now.current || !before) return false;
    let r: Raw; try { r = await send('delete_lead', { id }); } catch (e) { toast("Couldn't delete. " + (e as Error).message); return false; }
    await animateOut([`lead-${id}`]);
    setRows(x => x && { ...x, raw: x.raw.filter(y => y.id !== id) });
    toast(`${label} deleted`, { label: 'Undo', run: async () => { try { await send('restore_trash', { id: r.trash_id }); setRows(x => x && { ...x, raw: [...x.raw, before] }); animateIn([`lead-${id}`]); toast('Brought back'); }
      catch (e) { toast("Couldn't bring it back. " + (e as Error).message); } } });
    return true; }
  // a change the server already has (sent elsewhere): shown here without sending again
  const patch = (id: number, p: Raw) => setRows(r => r && { ...r, raw: r.raw.map(x => x.id === id ? { ...x, ...p } : x), more: (r.more || []).map(x => x.id === id ? { ...x, ...p } : x) });
  const more = useMemo(() => isDemo() ? DEAL_LEADS : (rows?.more || []).map(x => toLead(x, rows?.listings)), [rows]);
  return { ...st, raw, change, remove, refresh, listings: rows?.listings || [], more, all, patch };
}
