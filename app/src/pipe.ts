// The pipeline (each home's deal: appraisal, listed, sold), read once and shared, as the current app keeps it in S.pipe.
import { useEffect, useState } from 'react';
import { isDemo, send, toast, type Raw } from './live';
import { DEALS } from './data';

// the made up deals, shaped like the server's pipeline rows (the current demo's: two appraisals booked, one done, two listed, one sold)
const hrs = (h: number) => new Date(Date.now() + h * 36e5).toISOString();
const DEMO: Raw[] = DEALS.map(d => { const [no, ...st] = d.address.split(' ');
  return { property_id: d.id, stage: d.stage, owner_name: d.name, street_address: d.address, house_number: no, street: st.join(' '), suburb: d.suburb, phone: d.phone, demo: true,
    appt_at: d.id === 103 ? hrs(-60) : d.id === 104 ? hrs(30) : undefined, appraised_on: d.id === 101 ? new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10) : undefined,
    appr_low: d.id === 101 ? 1200000 : undefined, appr_high: d.id === 101 ? 1300000 : undefined, expect_price: d.id === 101 ? 1450000 : undefined, rivals: d.id === 101 ? d.rivals : undefined,
    listed_at: d.id === 102 ? hrs(-12 * 24) : d.id === 105 ? hrs(-30 * 24) : undefined, updated_at: hrs(-24) }; });

let cache: Raw[] | null = null; const subs = new Set<(r: Raw[]) => void>();
const tell = () => subs.forEach(f => f(cache!.slice()));
export async function loadPipe() { if (isDemo()) { cache = cache || DEMO.map(x => ({ ...x })); tell(); return; }
  try { cache = (await send('pipeline', {})).rows || []; tell(); } catch { /* the lead panel works without it */ } }
export function usePipe(): Raw[] {
  const [rows, set] = useState<Raw[]>(cache || []);
  useEffect(() => { subs.add(set); if (!cache) loadPipe(); return () => { subs.delete(set); }; }, []);
  return rows;
}
// change one deal on screen straight away (Undo puts the copy back)
export function patchPipe(pid: number, p: Raw | null) { if (!cache) return; cache = cache.map(x => x.property_id === pid ? (p ? { ...x, ...p } : x) : x); tell(); }
export function putBack(pid: number, row: Raw) { if (!cache) return; cache = cache.map(x => x.property_id === pid ? row : x); tell(); }

// Undo on a move (js/36-undo.js later36): shown at once, sent 7 seconds later, so Undo just puts it back and the server never
// sees it. Leaving the page sends what is waiting.
type Wait = { run: (keep: boolean) => Promise<void>; t: number };
const Q: Wait[] = [];
function go(w: Wait, keep = false) { const i = Q.indexOf(w); if (i < 0) return; Q.splice(i, 1); clearTimeout(w.t); w.run(keep).catch(() => {}); }
export function later(msg: string, run: (keep: boolean) => Promise<void>, undo: () => void) {
  const w: Wait = { run, t: 0 }; Q.push(w); w.t = window.setTimeout(() => go(w), 7000);
  toast(msg, { label: 'Undo', run: () => { const i = Q.indexOf(w); if (i < 0) { toast('Too late to undo, that has saved'); return; } Q.splice(i, 1); clearTimeout(w.t); undo(); toast('Undone'); } }); }
export const flush = () => Q.slice().forEach(w => go(w));
addEventListener('pagehide', () => Q.slice().forEach(w => go(w, true)));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Q.slice().forEach(w => go(w, true)); });

// the stage words and the date each stage keeps (js/03 PST)
export const PST: Record<string, [string, string, string]> = { appraisal: ['Appraisals', 'Booked', 'appraisal_at'], listed: ['Listed', 'Listed', 'listed_at'], sold: ['Sold', 'Sold', 'sold_at'],
  withdrawn: ['Withdrawn', 'Withdrawn', 'withdrawn_at'], lost: ['Lost', 'Lost', 'lost_at'], listed_other: ['Lost', 'Another agency', 'listed_other_at'], no_decision: ['Lost', 'No decision', 'no_decision_at'] };
const ASK: Record<string, [string, string]> = { sold: ['Mark as Sold?', 'Yes, sold'], lost: ['Mark as Lost?', 'Yes, lost'], withdrawn: ['Mark as Withdrawn?', 'Yes, withdrawn'], listed_other: ['Listed with another agency?', 'Yes, another agency'], listed: ['Listed with Dignam?', 'Yes, listed'] };
const buzz = (s: string) => { try { if (['appraisal', 'listed', 'sold'].includes(s)) navigator.vibrate?.([15, 50, 15, 50, 40]); } catch { /* no buzz */ } };
// a home moves stage (js/36-undo.js setStage): asks first for the final ones, then the same set_stage the current app sends
export async function setStage(pid: number, stage: string, ask: (q: string, ok: string) => Promise<boolean>, after?: () => void) {
  const x = cache?.find(r => r.property_id === pid), moving = !x || x.stage !== stage;
  if (moving && ASK[stage] && !(await ask(`${ASK[stage][0]}${x ? ' ' + (x.street_address || '') + (x.suburb ? ', ' + x.suburb : '') : ''}`, ASK[stage][1]))) return;
  const name = stage === 'listed_other' ? 'Lost (another agency)' : (PST[stage] || [stage])[0];
  if (!x) { if (isDemo()) { toast('Moved to ' + name); return; }
    try { await send('set_stage', { property_id: pid, stage }); toast('Moved to ' + name); loadPipe(); after?.(); } catch (e) { toast("Couldn't move it. " + (e as Error).message); } return; }
  const prev = { ...x }, now = new Date().toISOString();
  patchPipe(pid, { stage, ...(moving ? { [(PST[stage] || [])[2]]: now } : {}), updated_at: now }); if (moving) buzz(stage);
  later(moving ? 'Moved to ' + name : 'Note saved', async keep => { if (isDemo() || x.demo) return;
      try { await send('set_stage', { property_id: pid, stage }, keep); after?.(); }
      catch (e) { putBack(pid, prev); toast((e as Error).message || "That didn't save."); } },
    () => putBack(pid, prev));
}
const TZ = 'Australia/Sydney';
export const sydInput = (d: Date) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; };
// "2026-12-15T10:00" in Sydney to an ISO time (the current app's sydToISO)
export function sydToISO(v: string) { const [d, t] = v.split('T'), [y, m, dd] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number);
  let ts = Date.UTC(y, m - 1, dd, h, mi);
  for (let i = 0; i < 2; i++) { const [d2, t2] = sydInput(new Date(ts)).split('T'), [y2, m2, dd2] = d2.split('-').map(Number), [h2, mi2] = t2.split(':').map(Number); ts += Date.UTC(y, m - 1, dd, h, mi) - Date.UTC(y2, m2 - 1, dd2, h2, mi2); }
  return new Date(ts).toISOString(); }
export const apptTxt = (iso?: string) => iso ? new Date(iso).toLocaleString('en-AU', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(/\s?([ap]m)/i, '$1').replace(',', '') : '';
// what the Appraisal button says (js/40-facts.js appr)
export function appr(l: Raw, p?: Raw): { t: string; k: boolean; p?: Raw } {
  if (p?.appraised_on) return { t: 'Done ' + new Date(p.appraised_on + 'T00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }), k: true, p };
  if (p && ['listed', 'sold'].includes(p.stage)) return { t: 'Done', k: true, p };
  if (p?.stage === 'appraisal') return { t: p.appt_at ? apptTxt(p.appt_at) : 'Set a time', k: true, p };
  if (l.status === 'Appraisal Booked') return { t: 'Booked', k: true };
  if (l.lead_type === 'Past Appraisal' || l.status === 'Appraisal') return { t: 'Done', k: true };
  return { t: l.property_id ? 'Book one' : 'Not yet', k: false };
}
