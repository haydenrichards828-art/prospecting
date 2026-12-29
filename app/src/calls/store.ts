// Today's call list, shared by the call screen and the list (index.html refreshCalls, record, loadCallsCache).
// Same requests as the current app: list {type}, today, callbacks; outcome and undo_outcome. The list is kept on the
// device under the current app's key (dp_calls), so either version opens instantly with the other's copy.
import { useEffect, useState } from 'react';
import { isDemo, send, toast, todayKey } from '../live';
import { keep, snap } from '../sync';
import { LABEL, setListType } from './logic';
import { keepVisit, visitChanged } from '../ui/visit';
import demo from './demo.json';
type Raw = Record<string, any>;

export type Calls = { rows: Raw[]; callbacks: Raw[]; ov: Raw | null; type: 'seller' | 'landlord'; holidays: Set<string>; error: string | null; signedOut: boolean; loaded: boolean;
  byType: { seller?: Raw[]; landlord?: Raw[] }; el: Raw[] };
// every list is kept once loaded, so the rail can count sellers while on landlords and the other way round (js/22)
const st: Calls = { rows: [], callbacks: [], ov: null, type: 'seller', holidays: new Set(), error: null, signedOut: false, loaded: false, byType: {}, el: [] };
setListType(st.type);
const subs = new Set<() => void>();
export const tell = () => subs.forEach(f => f());
export function useCalls() { const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(t => t + 1); subs.add(f); if (!st.loaded) refreshCalls(true); else f(); return () => { subs.delete(f); }; }, []);
  return st; }

// the made up list moves with the clock, so its dates read the same whenever the demo is opened
function demoData() { const shift = Date.now() - demo.at, mv = (iso?: string) => iso ? new Date(Date.parse(iso) + shift).toISOString() : iso;
  const rows = JSON.parse(JSON.stringify(demo.rows)).map((r: Raw) => ({ ...r, history: (r.history || []).map((h: Raw) => ({ ...h, at: mv(h.at) })) }));
  const callbacks = demo.callbacks.map((c: Raw) => ({ ...c, callback_at: mv(c.callback_at) }));
  const landlords = JSON.parse(JSON.stringify(demo.landlords)).map((r: Raw) => ({ ...r, history: (r.history || []).map((h: Raw) => ({ ...h, at: mv(h.at) })) }));
  return { rows, callbacks, ov: { ...demo.today }, byType: { seller: rows, landlord: landlords }, el: JSON.parse(JSON.stringify(demo.elists)) }; }

function cacheSave() { if (!st.ov || isDemo()) return; try { const tok = localStorage.getItem('dp_token') || '';
  localStorage.setItem('dp_calls', JSON.stringify({ day: todayKey(), tok: tok.slice(-8), type: st.type, rows: st.rows, ov: st.ov, cb: st.callbacks })); } catch { try { localStorage.removeItem('dp_calls'); } catch { /* full */ } } }
function cacheLoad() { try { const c = JSON.parse(localStorage.getItem('dp_calls') || 'null'), tok = localStorage.getItem('dp_token') || '';
  if (!c || c.day !== todayKey() || c.type !== st.type || !tok || c.tok !== tok.slice(-8)) return false;
  st.rows = c.rows; st.ov = c.ov; st.callbacks = c.cb || []; st.holidays = new Set(c.ov.holidays || []); st.el = snap<Raw[]>('elists') || st.el; st.loaded = true; tell(); return true; } catch { return false; } }
addEventListener('pagehide', cacheSave);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cacheSave(); });

export async function refreshCalls(first = false) {
  if (isDemo()) { if (!st.loaded) { const d = demoData(); Object.assign(st, d, { rows: d.byType[st.type], loaded: true }); tell(); } return; }
  if (first) cacheLoad();
  const type = st.type;
  try { const [l, ov, cb] = await Promise.all([send('list', { type }), send('today', {}), send('callbacks', {}).catch(() => null)]);
    if (st.type !== type) return;
    st.rows = l.rows || []; st.byType[type] = st.rows; st.ov = ov; if (cb) st.callbacks = cb.rows || []; st.holidays = new Set(ov.holidays || []); st.error = null; st.signedOut = false; st.loaded = true; loadedDay = todayKey(); cacheSave(); tell();
    other(); send('elists', {}).then(x => { st.el = x.rows || []; keep('elists', st.el); tell(); }).catch(() => {}); }
  catch (e) { const m = (e as Error).message; if (/sign|session|401/i.test(m)) st.signedOut = true; else if (!st.loaded) st.error = m; tell(); } }
let otherAt = 0, loadedDay = '';   // a list left open overnight reloads when the phone is picked up the next day
async function other() { if (Date.now() - otherAt < 5 * 60e3) return; otherAt = Date.now(); const want = st.type === 'landlord' ? 'seller' : 'landlord';
  try { const r = await send('list', { type: want }); st.byType[want] = r.rows || []; tell(); } catch { otherAt = 0; } }
export function setType(t: 'seller' | 'landlord') { if (st.type === t) return; st.type = t; setListType(t); const cached = st.byType[t];
  if (cached) st.rows = cached; else { st.rows = []; st.loaded = false; } tell(); if (!isDemo()) refreshCalls(!cached); }

// calls logged today, kept on the device so the pace survives a refresh (index.html paceLog)
const paceKey = () => 'pace_' + todayKey();
const pace = (f: (a: number[]) => void) => { try { const a = JSON.parse(localStorage.getItem(paceKey()) || '[]'); f(a); localStorage.setItem(paceKey(), JSON.stringify(a.slice(-400))); } catch { /* private mode */ } };

// work timing: when the card came up, when call was tapped, when they came back to the app (sent with the outcome)
export const tm: { pid?: number; shown?: number | null; dial?: number; back?: number | null } = {};
// rang someone and moved on without a result: it says so once, with the way back (22 calls were lost like this in 5 weeks)
const unlogged = (next: number) => { const id = tm.pid; if (!id || id === next || !tm.dial) return; const r = [...st.rows, ...st.callbacks].find(x => x.property_id === id); if (!r || r.today_outcome) return;
  toast(`No result for ${String(r.owner_name || '').trim() || r.street_address || 'your last call'}`, { label: 'Log it', run: () => { nav.skipped.delete(id); setNav({ view: 'call', pick: id }); } }); };
export const markShown = (pid: number) => { if (tm.pid !== pid) { unlogged(pid); tm.pid = pid; tm.shown = Date.now(); tm.dial = undefined; tm.back = undefined; } };
export const markDial = (pid: number) => { if (tm.pid !== pid) { unlogged(pid); tm.pid = pid; tm.shown = null; } tm.dial = Date.now(); tm.back = null; };
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
  if (tm.dial && !tm.back && hiddenAt >= tm.dial - 2000) tm.back = Date.now();
  if ((hiddenAt && Date.now() - hiddenAt > 30 * 60e3) || loadedDay !== todayKey()) refreshCalls(); });

// notes typed for a person, kept until their result is logged
export const notes: Record<number, string> = {};
const saving = new Set<number>();
// log a result (index.html record, js/14 keeps the call's id on the row for Change result later)
export async function record(id: number, o: string, opts: { cb?: string | null; appt?: string | null; dialer: boolean; onLead?: (leadId: number) => void; after?: (o: string) => void }) {
  if (saving.has(id)) return null; saving.add(id);
  const note = notes[id] || null, t = tm.pid === id ? { ...tm } : {}; if (tm.pid === id) { tm.pid = undefined; }
  const copies = () => st.rows.filter(x => x.property_id === id);
  const apply = (v: string | null) => { copies().forEach(x => { x.today_outcome = v; }); st.callbacks.filter(c => c.property_id === id).forEach(c => { c.today_outcome = v; c.done = !!v; });
    if (st.ov) { const d = v ? 1 : -1; st.ov.today_calls = (st.ov.today_calls || 0) + d; if (o !== 'no_answer') st.ov.today_connected = (st.ov.today_connected || 0) + d; if (o === 'appraisal') st.ov.today_appraisals = (st.ov.today_appraisals || 0) + d; } tell(); };
  apply(o); delete notes[id];
  try { navigator.vibrate?.(o === 'appraisal' || o === 'listed' ? [15, 50, 15, 50, 40] : o === 'lead' ? [12, 60, 18] : 10); } catch { /* none */ }
  pace(a => a.push(Date.now()));
  const iso = (v?: number | null) => v ? new Date(v).toISOString() : null;
  try {
    const r = isDemo() ? { id: Date.now(), lead_id: o === 'lead' ? null : undefined } : await send('outcome', { property_id: id, outcome: o, callback_at: opts.cb, notes: note, appt_at: opts.appt ?? null, list_type: st.type,
      t_shown: iso(t.shown), t_dial: iso(t.dial), t_back: iso(t.back), mode: opts.dialer ? 'dialer' : 'list' });
    toast(`${LABEL[o]} saved`, { label: 'Undo', run: async () => { try { if (!isDemo()) await send('undo_outcome', { call_id: r.id }); pace(a => a.pop()); apply(null); } catch (e) { toast("Couldn't undo. " + (e as Error).message); } } });
    if (r && r.id) copies().concat(st.callbacks.filter(c => c.property_id === id)).forEach(x => { x.history = (x.history || []).filter((y: Raw) => y.id !== r.id); x.history.unshift({ id: r.id, outcome: o, at: new Date().toISOString(), notes: null }); });
    if (o === 'lead' && r.lead_id) opts.onLead?.(r.lead_id);
    opts.after?.(o);
    return r; }
  catch { apply(null); pace(a => a.pop()); if (note) notes[id] = note; toast("Couldn't save that one. Check your signal and tap again."); return null; }
  finally { saving.delete(id); } }

// change a result logged earlier today (js/14 undoToday): undo it, then the card comes back to be logged again
export async function undoToday(id: number, callId: number) {
  const was = (st.rows.find(x => x.property_id === id) || st.callbacks.find(c => c.property_id === id) || {}).today_outcome;
  try { if (!isDemo()) await send('undo_outcome', { call_id: callId }); } catch (e) { toast("Couldn't undo. " + (e as Error).message); return false; }
  st.rows.filter(x => x.property_id === id).forEach(x => { x.today_outcome = null; x.history = (x.history || []).filter((h: Raw) => h.id !== callId); });
  st.callbacks.filter(c => c.property_id === id).forEach(c => { c.today_outcome = null; c.done = false; });
  if (st.ov) { st.ov.today_calls = Math.max(0, (st.ov.today_calls || 0) - 1);
    if (was && was !== 'no_answer') st.ov.today_connected = Math.max(0, (st.ov.today_connected || 0) - 1); if (was === 'appraisal') st.ov.today_appraisals = Math.max(0, (st.ov.today_appraisals || 0) - 1); }
  tell(); return true; }

// calls made on another device show here too: today's counts read again on coming back and every minute (js/14 today14)
async function today14() { if (isDemo() || !st.ov || document.visibilityState !== 'visible') return; try { const t = await send('today', {}); if (t && typeof t.today_calls === 'number') { Object.assign(st.ov, t); tell(); } } catch { /* next minute */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') today14(); });
export const startTodayPoll = () => window.setInterval(today14, 60000);

// where you are in the list (js/02: S.view, S.lsub, S.focusSub, S.pick, S.skipped). The view is kept on the device.
export const nav: { view: 'call' | 'list'; lsub: string | null; focus: string | null; pick: number | null; skipped: Set<number>; elist: number | null; ohd: number | null; nn?: boolean } =
  { elist: null, ohd: null, view: (() => { try { return localStorage.getItem('dp_view') === 'list' ? 'list' : 'call'; } catch { return 'call'; } })(), lsub: null, focus: null, pick: null, skipped: new Set() };
export function setNav(p: Partial<typeof nav>) { Object.assign(nav, p); if (p.view) { try { localStorage.setItem('dp_view', p.view); } catch { /* private mode */ } if (p.view === 'list') nav.pick = null; } visitChanged(); tell(); }
// rang someone and the result isn't in yet: nothing about Calls is forgotten until it is
const unfinished = () => { const id = tm.pid; if (!id || !tm.dial) return false; const r = [...st.rows, ...st.callbacks].find(x => x.property_id === id); return !r?.today_outcome; };
const blankNav = () => { nav.lsub = null; nav.focus = null; nav.elist = null; nav.nn = false; nav.skipped = new Set(); };
// the start of Calls: the day's first list
export function callsStart() { if (unfinished()) return; blankNav(); nav.ohd = null; if (st.type !== 'seller') setType('seller'); setNav({ view: 'list', pick: null }); }
keepVisit('calls', { hold: unfinished, get: () => ({ ...nav, skipped: [...nav.skipped], type: st.type, tm: unfinished() ? { ...tm } : null }),
  set: (v: Raw) => { const { skipped, type, tm: t, ...n } = v; Object.assign(nav, n, { skipped: new Set<number>(skipped || []) }); if (t) Object.assign(tm, t); if (type === 'landlord') { st.type = 'landlord'; setListType('landlord'); } },
  reset: g => { nav.pick = null; nav.ohd = null; nav.view = 'list'; if (g === 2) { blankNav(); if (st.loaded) { if (st.type !== 'seller') setType('seller'); refreshCalls(); } else { st.type = 'seller'; setListType('seller'); } } setNav({ view: 'list' }); } });
export const autodial = () => { try { return localStorage.getItem('dp_autodial') === '1'; } catch { return false; } };
// for the frame: follows the list without loading it
export function useNav() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(t => t + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return nav; }
