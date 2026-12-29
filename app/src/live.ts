// Real data for the new version (12 Dec). Same server, same sign in as the current app (they share the page's storage),
// and the same rules the current Leads list uses (js/14-latest.js, js/57-leads.js, js/87-lead-head.js), so every row
// shows what it shows there. ?demo=1, or not signed in, uses the made up data.
import { whereFor } from './suburbs';
import { age, keep, snap, stamp } from './sync';
import { animateIn, animateOut, departing } from './ui/leave';
import { useEffect, useMemo, useRef, useState } from 'react';
import { newMatches } from './matches';
import { LEADS, DEAL_LEADS, type Lead } from './data';
import { fmtPh } from './phone';
import { uxApi } from './track';
import { cant, drop, onSay, remember, saidSomething, undo } from './undo';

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
// the real date behind "3 months ago" or "29 Nov", for when you point at it (Hayden, 25 Dec). A time only when one was saved
export function onDay(iso?: string | null) { if (!iso) return ''; const day = /^\d{4}-\d\d-\d\d$/.test(iso), d = new Date(day ? iso + 'T00:00:00' : iso); if (isNaN(+d)) return ''; const z = day ? undefined : TZ;
  const yr = d.toLocaleDateString('en-AU', { timeZone: z, year: 'numeric' }), part = d.toLocaleDateString('en-AU', { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') + (yr === todayKey().slice(0, 4) ? '' : ' ' + yr);
  return day ? part : part + ', ' + d.toLocaleTimeString('en-AU', { timeZone: z, hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase(); }
// how long since you spoke, as a colour: two months turns amber, four turns red (the words warm up, nothing else changes)
export type Age = 'warm' | 'old' | undefined;
export const ageOf = (iso?: string | null): Age => { if (!iso) return; const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5); return d >= 120 ? 'old' : d >= 55 ? 'warm' : undefined; };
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
  return whereFor(b, t.suburb) === 2 ? 2 : 1; }
// homes to send: new in-area matches, leaving out any they said no to (the current app's newMatches)
const toSend = (l: Raw, listings: Raw[]) => newMatches(l, listings).length; void tier;
const TFS: Record<string, string> = { Now: 'Now', '0–1 month': '0–1 mth', '1–3 months': '1–3 mths', '3–6 months': '3–6 mths', '6–12 months': '6–12 mths', '12+ months': '12+ months', Unknown: 'Unknown' };
const ROLE: Record<string, Lead['role']> = { 'Potential Vendor': 'Seller', Buyer: 'Buyer', 'Buyer/Vendor': 'Buying and selling', Investor: 'Investor', 'Past Client': 'Past client', Other: 'Other' };
const TORD: Record<string, number> = { Hot: 0, Warm: 1, Nurture: 2, Cold: 3 };
// the house from above, as the current list shows it (NSW imagery)
export function aerial(r: Raw) { if (r.lat == null || r.lng == null) return undefined; const la = +r.lat, lo = +r.lng, vs = 0.00055, hs = vs / 0.829;
  return `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/export?bbox=${(lo - hs).toFixed(6)},${(la - vs).toFixed(6)},${(lo + hs).toFixed(6)},${(la + vs).toFixed(6)}&bboxSR=4326&imageSR=3857&size=240,240&format=jpg&f=image`; }

export function toLead(r: Raw, listings: Raw[] = []): Lead {
  const n = dueIn(r.follow_up), note = (r.notes || [])[0], next = String(r.next_action || '').trim();
  const role = ROLE[r.lead_type] || (hasCriteria(r.buy) ? 'Buyer' : 'Seller');
  return {
    id: r.id, name: r.name || r.address || fmtPh(r.phone || '') || 'Unnamed lead', role, address: r.name ? r.address || '' : '', suburb: r.suburb || '', phone: r.phone || '',
    tags: Array.isArray(r.tags) ? r.tags : [], photo: aerial(r), temperature: r.temperature, status: r.status === 'Not Ready' ? 'Not ready' : undefined, stage: r.status || 'Lead', home: !!r.property_id, send: toSend(r, listings),
    about: (() => { const w = hasCriteria(r.buy) ? buyText(r.buy) : '', m = String(r.motivation || '').replace(/\s+/g, ' ').trim();
      return role === 'Buyer' ? w : role === 'Buying and selling' ? [w, m].filter(Boolean).join(' · ') : m || (ROLE[r.lead_type] ? '' : w); })(),
    timeframe: TFS[r.timeframe] || undefined, spoke: r.last_contact ? 'Spoke ' + ago(r.last_contact) : 'Not spoken to yet', spokeAt: r.last_contact || undefined,
    next: next ? next[0].toUpperCase() + next.slice(1).toLowerCase() : 'Follow up',
    when: n === null ? 'No date' : n < 0 ? (n === -1 ? '1 day late' : `${-n} days late`) : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : dayK3(r.follow_up),
    with: r.with_who || undefined, group: n === null && r.with_who ? 'With other agents' : n === null ? 'No date' : n < 0 ? 'Overdue' : n === 0 ? 'Today' : n <= 7 ? 'Next 7 days' : 'Later',
    noteAt: note ? dayMon(note.at || note.created_at) : undefined, noteIso: note ? note.at || note.created_at : undefined, note: note ? String(note.body || '').split('\n\nMessage:\n')[0].replace(/\s+/g, ' ').trim() : 'No notes yet',
    followUp: r.follow_up ? dayK3(r.follow_up) : undefined, motivation: r.motivation || undefined, theirPrice: money(r.expect_price) || undefined,
    wants: hasCriteria(r.buy) ? buyText(r.buy) : undefined,
    buy: hasCriteria(r.buy) ? (() => { const b = r.buy || {};
      return { price: b.min && b.max ? `${money(b.min)} to ${money(b.max)}` : b.max ? `Up to ${money(b.max)}` : b.min ? `From ${money(b.min)}` : undefined,
        beds: b.beds || undefined, baths: b.baths || undefined, cars: b.cars || undefined, type: (b.types || []).join('/') || undefined, land: b.land || undefined,
        suburbs: b.suburbs || [], near: !!b.near, musts: [...(b.flat ? ['Flat block'] : []), ...(b.musts || [])] }; })() : undefined, notes: (r.notes || []).map((x: Raw) => ({ id: x.id, iso: x.at || x.created_at, at: dayMon(x.at || x.created_at), body: x.body || '', files: (x.files || []).length ? x.files : undefined })),
    sortKey: `${TORD[r.temperature] ?? 1.5}|${r.follow_up || '9999'}` };
}

export type Load<T> = { data: T | null; error: string | null; signedOut: boolean };
export type LeadStore = Load<Lead[]> & { raw: (id: number) => Raw | undefined; change: (id: number, action: string, body: Raw, patch: Raw, own?: boolean) => Promise<boolean>; remove: (id: number, label: string) => Promise<boolean>; refresh: () => void; listings: Raw[]; more: Lead[]; all: () => Raw[]; patch: (id: number, p: Raw) => void; put: (l: Lead) => void; take: (ids: number[]) => void };
export type { Raw };

// a change: shown at once, sent with a key so a resend never saves twice (api_ops), put back if the server says no
const READS = new Set(['share_data', 'list', 'leads', 'drops', 'today', 'callbacks', 'elists', 'overview', 'pipeline']);
const EDITS = new Set(['set_value', 'set_tags', 'delete_lead', 'delete_pipeline', 'restore_trash', 'houses', 'house', 'blds']);   // these live in the edits function
const INTEG = new Set(['fu_time', 'building_sales']);   // the integrations function (its list and save go by name: send(x, b, { fn: 'integrations' }))
const EXTRA = new Set(['street_update', 'referrals', 'save_partner', 'archive_partner', 'save_referral', 'log_send', 'set_sale', 'set_source', 'share_data', 'save_share_person', 'share_save', 'share_undo']);   // the extra function (the current app's api2)
const NOTES = new Set(['edit_lead_note', 'add_note', 'upload_url', 'attach', 'unattach', 'files']);   // and these in the notes function
export const newOp = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
// an error that means the change never got an answer (no signal, the server briefly down), as opposed to the server saying no
export class NetError extends Error {}
export const isNet = (e: unknown) => e instanceof NetError;
// (a change made through useLeads or the task store notes itself)
export async function send(action: string, body: Raw, opt: boolean | { keepalive?: boolean; fn?: string; op?: string; known?: boolean } = false) {
  // 13 Dec: reads carry no op key. The server's once() saves a copy of each answer, and a compressed (large) answer
  // can't be read back there, so the call list came back with no rows
  const o = typeof opt === 'boolean' ? { keepalive: opt } as { keepalive?: boolean; fn?: string; op?: string; known?: boolean } : opt, op = READS.has(action) ? undefined : (o.op || newOp()), keepalive = !!o.keepalive;
  if (!o.known && !draining && FINAL.has(action)) cant();
  const fn = o.fn || (EDITS.has(action) ? 'edits' : NOTES.has(action) ? 'notes' : INTEG.has(action) ? 'integrations' : EXTRA.has(action) ? 'extra' : 'api');
  let r: Response; const t0 = performance.now();
  try { r = await fetch(API.replace(/\/api$/, '/' + fn), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('dp_token') || '' }, body: JSON.stringify({ action, ...body, op }), keepalive }); }
  catch { uxApi(action, performance.now() - t0, false); throw new NetError("Can't reach the server. Check your signal."); }
  const j = await r.json().catch(() => ({})); uxApi(action, performance.now() - t0, r.ok); if (!r.ok) { if ([502, 503, 504].includes(r.status)) throw new NetError('The server is busy. It will try again.'); throw new Error(j.error || 'Something went wrong'); }
  if (fn !== 'integrations') sent?.(action, body); return j; }

// ---- changes waiting for signal (14 Dec) ----
// A change that can't reach the server stays on screen, is kept on this device (with the same op key, so sending it twice
// never saves it twice), and goes again by itself: when the phone is back online, when the app is opened again, and every
// 30 seconds while any are waiting. Oldest first, one at a time. If the server says no, it is dropped, the screen is
// read again (so it shows what the server has) and a message says which change didn't save.
export type Waiting = { action: string; body: Raw; op: string; fn?: string; at: number; who: string; lead?: number; pid?: number; patch?: Raw; label?: string; flow?: number; snap?: Raw };
const OUTK = 'dp_outbox', me = () => (localStorage.getItem('dp_token') || '').slice(-16);
export function outbox(): Waiting[] { try { return (JSON.parse(localStorage.getItem(OUTK) || '[]') as Waiting[]).filter(w => w.who === me()); } catch { return []; } }
const saveOut = (q: Waiting[]) => { try { if (q.length) localStorage.setItem(OUTK, JSON.stringify(q)); else localStorage.removeItem(OUTK); } catch { /* full */ } outTell.forEach(f => f()); };
const outTell = new Set<() => void>();
export const onOutbox = (f: () => void) => { outTell.add(f); return () => { outTell.delete(f); }; };
export function queue(w: Omit<Waiting, 'at' | 'who'>) { saveOut([...outbox(), { ...w, at: Date.now(), who: me() }]); armRetry(); }
// a change still waiting shows over the server's copy (so a quiet re-read never makes it vanish)
export function overlayLeads(rows: Raw[]) { const q = outbox().filter(w => w.lead != null && w.patch); if (!q.length) return rows;
  return rows.map(x => q.filter(w => w.lead === x.id).reduce((a, w) => ({ ...a, ...w.patch }), x)); }
// a task step changed with no signal: its workflow stays as it was drawn on this device until the change is sent
export function overlayFlows<T extends { id: number }>(rows: T[]): T[] { const q = outbox().filter(w => w.flow != null && w.snap); if (!q.length) return rows;
  return rows.map(x => { const w = q.filter(y => y.flow === x.id).pop(); return w ? (w.snap as T) : x; }); }
export function overlayPipe(rows: Raw[]) { const q = outbox().filter(w => w.pid != null && w.patch); if (!q.length) return rows;
  return rows.map(x => q.filter(w => w.pid === x.property_id).reduce((a, w) => ({ ...a, ...w.patch }), x)); }
let draining = false, retryT = 0, onDrained: (() => void) | null = null;
export const whenDrained = (f: () => void) => { onDrained = f; };
export async function drain() {
  if (draining || isDemo() || !navigator.onLine && outbox().length) return; draining = true;
  let sentAny = false, refused: string[] = [];
  try { for (;;) { const q = outbox(); if (!q.length) break; const w = q[0];
      try { await send(w.action, w.body, { fn: w.fn, op: w.op }); sentAny = true; }
      catch (e) { if (isNet(e)) break; refused.push((w.label || 'A change') + ': ' + (e as Error).message); }
      saveOut(outbox().filter(x => x.op !== w.op)); } }
  finally { draining = false; }
  if (refused.length) toast(refused.length === 1 ? "Didn't save. " + refused[0] : `${refused.length} changes didn't save. ${refused[0]}`);
  if (sentAny || refused.length) { if (!outbox().length) toast(refused.length ? 'Your screen now shows what was saved' : 'All saved'); onDrained?.(); }
  armRetry(); }
function armRetry() { clearTimeout(retryT); if (outbox().length) retryT = window.setTimeout(drain, 30e3); }
addEventListener('online', () => { drain(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && outbox().length) drain(); });
setTimeout(() => { if (outbox().length) drain(); }, 3000);   // waiting from last time
// told after each change goes through (integrations sends events out from here)
let sent: ((action: string, body: Raw) => void) | null = null;
export const onSent = (f: (action: string, body: Raw) => void) => { sent = f; };
export type Act = { label: string; run: () => void; close?: () => void };
let toastFn: (m: string, a?: Act) => void = () => {};
export const onToast = (f: (m: string, a?: Act) => void) => { toastFn = f; };
// a message with Undo on it is also what Ctrl Z undoes (undo.ts), so pressing either one uses it up
export const toast = (m: string, a?: Act) => { saidSomething(); if (a?.label !== 'Undo') return toastFn(m, a);
  const d = remember(a.run, true); if (!d) return toastFn(m, a); const act: Act = { label: a.label, run: () => { undo(d).catch(() => {}); } }; d.close = () => act.close?.(); toastFn(m, act); };
onSay(m => toast(m));
// changes with no way back: Ctrl Z stops here and says so, it never skips past one to something older
const FINAL = new Set(['save_contact', 'import', 'elist_import', 'elist_set', 'merge', 'add_pipeline', 'add_person', 'make_lead', 'set_value', 'set_appt', 'set_appraisal', 'set_solicitor', 'econtact', 'econtact_lead', 'street_update', 'attach', 'unattach', 'edit_lead_note', 'add_note', 'lead_note',
  'save_listing', 'schedule_message', 'cancel_message', 'mark_sent', 'save_template', 'delete_template', 'save_referral', 'save_partner', 'restore_removed', 'regenerate', 'tpl_save', 'reassign_all', 'file_add', 'file_remove', 'send', 'done', 'prefs']);
type LeadRows = { raw: Raw[]; listings: Raw[]; more?: Raw[] };
const leadData = (r: LeadRows) => r.raw.map(x => toLead(x, r.listings)).sort((a, b) => (a.sortKey || '').localeCompare(b.sortKey || ''));
export function useLeads(): LeadStore {
  // 14 Dec, the device copy: the last leads seen are on screen straight away, the server is read quietly behind them
  const [rows, setRows] = useState<LeadRows | null>(() => isDemo() ? null : snap<LeadRows>('leads') || null);
  const [st, set] = useState<Load<Lead[]>>(() => { if (isDemo()) return { data: LEADS, error: null, signedOut: false }; const c = snap<LeadRows>('leads'); return { data: c ? leadData(c) : null, error: null, signedOut: false }; });
  const [tick, setTick] = useState(0);
  const refresh = () => setTick(t => t + 1);   // read the leads again quietly (a new note gets its id from the server this way)
  useEffect(() => { if (isDemo()) return; let gone = false;
    fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('dp_token') || '' }, body: JSON.stringify({ action: 'leads' }) })
      .then(async r => { const j = await r.json().catch(() => ({})); if (gone) return;
        if (r.status === 401) return set({ data: null, error: null, signedOut: true });
        if (!r.ok) return tick || now.current ? undefined : set({ data: null, error: j.error || 'Server error', signedOut: false });   // a saved copy on screen stays put
        stamp('leads'); setRows({ raw: overlayLeads(j.leads || []), listings: j.listings || [], more: overlayLeads(j.more || []) }); })
      .catch(() => { if (!gone && !tick && !now.current) set({ data: null, error: "Can't reach the server", signedOut: false }); });
    return () => { gone = true; }; }, [tick]);
  useEffect(() => { if (rows) { set({ data: leadData(rows), error: null, signedOut: false }); keep('leads', rows); } }, [rows]);
  // back on the app after a while: read again quietly (the device copy is never left to go stale)
  useEffect(() => { if (isDemo()) return; const f = () => { if (document.visibilityState === 'visible' && age('leads') > 60e3) refresh(); };
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  // the latest rows, so an Undo pressed seconds later works from what's on screen now, not from when it was offered
  const now = useRef(rows); now.current = rows;
  // people who aren't on the Leads list (an appraisal, a listing, a past client) come back as 'more'; the board opens them too
  const all = () => now.current ? [...now.current.raw, ...(now.current.more || [])] : [];
  const raw = (id: number) => all().find(x => x.id === id);
  // own: whoever asked shows their own message with Undo, so nothing is noted here for Ctrl Z
  async function change(id: number, action: string, body: Raw, patch: Raw, own?: boolean) {
    const was: Raw | undefined = isDemo() ? st.data?.find(l => l.id === id) : raw(id), back = (p: Raw = {}) => Object.fromEntries(Object.keys(p).map(k => [k, was?.[k] ?? null])), lead = body.lead as Raw | undefined;
    const mark = own || !was ? null : action === 'save_lead' && lead ? remember(() => change(id, action, { id, lead: back(lead) }, { raw: back(patch.raw), demo: Object.fromEntries(Object.keys(patch.demo || {}).map(k => [k, was[k]])) }))
      : action === 'set_tags' ? remember(() => change(id, action, { id, tags: was.tags || [] }, { raw: { tags: was.tags || [] }, demo: { tags: was.tags } })) : cant();
    if (isDemo()) { set(s => ({ ...s, data: (s.data || []).map(l => l.id === id ? { ...l, ...patch.demo } : l) })); return true; }
    const before = raw(id); if (!now.current || !before) return false;
    const lay = (p: Raw) => setRows(r => r && { ...r, raw: r.raw.map(x => x.id === id ? { ...x, ...p } : x), more: (r.more || []).map(x => x.id === id ? { ...x, ...p } : x) });
    lay(patch.raw || {});
    const op = newOp();
    try { await send(action, body, { op, known: true }); return true; }
    catch (e) { if (isNet(e) && (action !== 'add_note' || !(body.files || []).length)) {   // 16 Dec: a typed note waits too (one with files still needs signal to upload)
       queue({ action, body, op, lead: id, patch: patch.raw || {}, label: before.name || 'A change' }); toast('No signal. Saved on this device, it will send when you are back online'); return true; }
      drop(mark); lay(before); toast("Didn't save. " + (e as Error).message); return false; } }
  // delete: into the bin on the server (the same bin as the current app), with Undo to bring them back
  async function remove(id: number, label: string) {
    if (isDemo()) { const gone = st.data?.find(l => l.id === id); await animateOut([`lead-${id}`]); set(s => ({ ...s, data: (s.data || []).filter(l => l.id !== id) }));
      toast(`${label} deleted`, { label: 'Undo', run: () => { if (gone) { set(s => ({ ...s, data: [...(s.data || []), gone] })); animateIn([`lead-${id}`]); } } }); return true; }
    const before = now.current?.raw.find(x => x.id === id); if (!now.current || !before) return false;
    let r: Raw; try { r = await departing([`lead-${id}`], send('delete_lead', { id })); } catch (e) { toast("Couldn't delete. " + (e as Error).message); return false; }   // gone at once, back if the server says no
    setRows(x => x && { ...x, raw: x.raw.filter(y => y.id !== id) });
    toast(`${label} deleted`, { label: 'Undo', run: async () => { try { await send('restore_trash', { id: r.trash_id }); setRows(x => x && { ...x, raw: [...x.raw, before] }); animateIn([`lead-${id}`]); toast('Brought back'); }
      catch (e) { toast("Couldn't bring it back. " + (e as Error).message); } } });
    return true; }
  // a change the server already has (sent elsewhere): shown here without sending again
  const patch = (id: number, p: Raw) => setRows(r => r && { ...r, raw: r.raw.map(x => x.id === id ? { ...x, ...p } : x), more: (r.more || []).map(x => x.id === id ? { ...x, ...p } : x) });
  // the demo has no server to come back from, so someone added there goes straight into its list
  const put = (l: Lead) => set(s => ({ ...s, data: [...(s.data || []), l] })), take = (ids: number[]) => set(s => ({ ...s, data: (s.data || []).filter(l => !ids.includes(l.id)) }));
  const more = useMemo(() => isDemo() ? DEAL_LEADS : (rows?.more || []).map(x => toLead(x, rows?.listings)), [rows]);
  return { ...st, raw, change, remove, refresh, listings: rows?.listings || [], more, all, patch, put, take };
}
