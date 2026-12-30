// The pipeline (each home's deal: appraisal, listed, sold), read once and shared, as the current app keeps it in S.pipe.
import { age, keep, snap, stamp } from './sync';
import { useEffect, useState } from 'react';
import { isDemo, isNet, overlayPipe, queue, send, toast, type Raw } from './live';
import { DEALS } from './data';
import { people } from './calls/logic';

// the made up deals, shaped like the server's pipeline rows (the current demo's: two appraisals booked, one done, two listed, one sold)
const hrs = (h: number) => new Date(Date.now() + h * 36e5).toISOString();
const DEMO: Raw[] = DEALS.map(d => { const [no, ...st] = d.address.split(' ');
  return { property_id: d.id, stage: d.stage, owner_name: d.name, street_address: d.address, house_number: no, street: st.join(' '), suburb: d.suburb, phone: d.phone, demo: true, lead_id: 500 + d.id,
    appt_at: d.id === 103 ? hrs(-60) : d.id === 104 ? hrs(30) : undefined, appraised_on: d.id === 101 ? new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10) : undefined,
    appr_low: d.id === 101 ? 1200000 : undefined, appr_high: d.id === 101 ? 1300000 : undefined, expect_price: d.id === 101 ? 1450000 : undefined, rivals: d.id === 101 ? d.rivals : undefined,
    listed_at: d.id === 102 ? hrs(-12 * 24) : d.id === 105 ? hrs(-30 * 24) : undefined, updated_at: hrs(-24) }; });

// 14 Dec, the device copy: the last pipeline seen is there straight away (first use of the cache reads it), saved on
// every change, and read from the server quietly behind it
let cache: Raw[] | null = null, fresh = false; const subs = new Set<(r: Raw[]) => void>();
const start = () => { if (!cache && !isDemo()) { const c = snap<Raw[]>('pipe'); if (c) cache = c; } return cache; };
const tell = () => { if (!isDemo() && cache) keep('pipe', cache); subs.forEach(f => f(cache!.slice())); };
// several screens asking at once share one read; asking while one is out (say, just after a change) reads once more
// after it, so an answer that left before the change never has the last word
let inflight: Promise<void> | null = null, again = false;
export function loadPipe(): Promise<void> { if (isDemo()) { cache = cache || DEMO.map(x => ({ ...x })); tell(); return Promise.resolve(); }
  start(); if (inflight) { again = true; return inflight; }
  return inflight = send('pipeline', {}).then(r => { if (!again) { cache = overlayPipe(r.rows || []); fresh = true; stamp('pipe'); tell(); } })
    .catch(() => { /* the device copy (or nothing) stays; the lead panel works without it */ })
    .finally(() => { inflight = null; if (again) { again = false; loadPipe(); } }); }
export const pipeNow = () => start();
// whose deal it is (30 Dec): a home keeps one deal, and the people living there now may not be the ones it was with. The deal on their
// own home first; someone who has sold keeps that sale wherever they live now
export function dealFor(pipe: Raw[], id: number, pid?: number | null, status?: string | null, ctx?: number): Raw | undefined {
  return (ctx ? pipe.find(x => x.property_id === ctx && x.lead_id === id) : undefined) || (pid ? pipe.find(x => x.property_id === pid && (!x.lead_id || x.lead_id === id)) : undefined)
    || (!pid || status === 'Sold' ? pipe.find(x => x.lead_id === id) : undefined); }
export function usePipe(): Raw[] {
  const [rows, set] = useState<Raw[]>(() => (start() || []).slice());
  useEffect(() => { subs.add(set); if (!fresh || age('pipe') > 60e3) loadPipe(); else set(cache!.slice()); return () => { subs.delete(set); }; }, []);
  return rows;
}
// change one deal on screen straight away (Undo puts the copy back)
export function patchPipe(pid: number, p: Raw | null) { start(); if (!cache) return; cache = cache.map(x => x.property_id === pid ? (p ? { ...x, ...p } : x) : x); tell(); }
export function putBack(pid: number, row: Raw) { start(); if (!cache) return; cache = cache.map(x => x.property_id === pid ? row : x); tell(); }

// Undo on a move (js/36-undo.js later36): shown at once, sent 7 seconds later, so Undo just puts it back and the server never
// sees it. Leaving the page sends what is waiting.
type Wait = { run: (keep: boolean) => Promise<void>; t: number };
const Q: Wait[] = [];
function go(w: Wait, keep = false) { const i = Q.indexOf(w); if (i < 0) return; Q.splice(i, 1); clearTimeout(w.t); w.run(keep).catch(() => {}); }
export function later(msg: string, run: (keep: boolean) => Promise<void>, undo: () => void) {
  const w: Wait = { run, t: 0 }; Q.push(w); w.t = window.setTimeout(() => go(w), 7000);
  toast(msg, { label: 'Undo', run: () => { const i = Q.indexOf(w); if (i < 0) { toast('Too late to undo, that has saved'); return; } Q.splice(i, 1); clearTimeout(w.t); undo(); toast('Undone'); } }); }
export const flush = () => Q.slice().forEach(w => go(w));
export const pending = () => Q.length;   // changes still waiting their Undo time
addEventListener('pagehide', () => Q.slice().forEach(w => go(w, true)));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Q.slice().forEach(w => go(w, true)); });

// the stage words and the date each stage keeps (js/03 PST)
export const PST: Record<string, [string, string, string]> = { appraisal: ['Appraisals', 'Booked', 'appraisal_at'], listed: ['Listed', 'Listed', 'listed_at'], sold: ['Sold', 'Sold', 'sold_at'],
  withdrawn: ['Withdrawn', 'Withdrawn', 'withdrawn_at'], lost: ['Lost', 'Lost', 'lost_at'], listed_other: ['Lost', 'Another agency', 'listed_other_at'], no_decision: ['Lost', 'No decision', 'no_decision_at'] };
const ASK: Record<string, [string, string]> = { sold: ['Mark as Sold?', 'Yes, sold'], lost: ['Mark as Lost?', 'Yes, lost'], withdrawn: ['Mark as Withdrawn?', 'Yes, withdrawn'], listed_other: ['Listed with another agency?', 'Yes, another agency'], listed: ['Listed with Dignam?', 'Yes, listed'] };
const buzz = (s: string) => { try { if (['appraisal', 'listed', 'sold'].includes(s)) navigator.vibrate?.([15, 50, 15, 50, 40]); } catch { /* no buzz */ } };
// a home moves stage (js/36-undo.js setStage): asks first for the final ones, then the same set_stage the current app sends
export async function setStage(pid: number, stage: string, ask: (q: string, ok: string) => Promise<boolean>, after?: () => void) {
  const x = start()?.find(r => r.property_id === pid), moving = !x || x.stage !== stage;
  if (moving && ASK[stage] && !(await ask(`${ASK[stage][0]}${x ? ' ' + (x.street_address || '') + (x.suburb ? ', ' + x.suburb : '') : ''}`, ASK[stage][1]))) return;
  const name = stage === 'listed_other' ? 'Lost (another agency)' : (PST[stage] || [stage])[0];
  if (!x) { if (isDemo()) { toast('Moved to ' + name); return; }
    try { await send('set_stage', { property_id: pid, stage }); toast('Moved to ' + name); loadPipe(); after?.(); } catch (e) { toast("Couldn't move it. " + (e as Error).message); } return; }
  const prev = { ...x }, now = new Date().toISOString();
  const change = { stage, ...(moving ? { [(PST[stage] || [])[2]]: now } : {}), updated_at: now };
  patchPipe(pid, change); if (moving) buzz(stage); if (moving && stage === 'sold') setTimeout(() => dispatchEvent(new CustomEvent('v2sold', { detail: pid })), 250);   // asks what it sold for (ui/soldsheet.tsx)
  later(moving ? 'Moved to ' + name : 'Note saved', async keepalive => { if (isDemo() || x.demo) return;
      const op = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      try { await send('set_stage', { property_id: pid, stage }, { keepalive, op }); after?.(); }
      catch (e) { if (isNet(e)) { queue({ action: 'set_stage', body: { property_id: pid, stage }, op, pid, patch: change, label: (x.street_address || 'A move') }); toast('No signal. Saved on this device, it will send when you are back online'); return; }   // 14 Dec: kept, sent when back online
        putBack(pid, prev); toast((e as Error).message || "That didn't save."); } },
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
  // already done (the lead says so, or the booked time has passed) but no details yet: say Done, not Set a time (Hayden, 14 Dec)
  if (p?.stage === 'appraisal' && (l.status === 'Appraisal' || l.lead_type === 'Past Appraisal' || apprNoResult(p))) return { t: 'Add details', k: true, p };
  if (p?.stage === 'appraisal') return { t: p.appt_at ? apptTxt(p.appt_at) : 'Set a time', k: true, p };
  if (l.status === 'Appraisal Booked') return { t: 'Booked', k: true };
  if (l.lead_type === 'Past Appraisal' || l.status === 'Appraisal') return { t: 'Done', k: true };
  return { t: l.property_id ? 'Book one' : 'Not yet', k: false };
}

// ---- appraisal results (js/39-appraisals.js): our price, their hope, who else, when they decide; the follow ups ----
const sydDay = (d: string | number) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });
const todayK = () => sydDay(Date.now());
const dueIn = (k: string) => Math.round((Date.parse(k + 'T00:00:00Z') - Date.parse(todayK() + 'T00:00:00Z')) / 864e5);
const dk3 = (k: string) => new Date(k + 'T00:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
export const money2 = (v: number) => v ? (Math.abs(v) >= 999500 ? '$' + (Math.round(v / 1e4) / 100) + 'm' : '$' + Math.round(v / 1e3) + 'k') : '';
export const AGENTS = ['Ray White', 'McGrath', 'LJ Hooker', 'Harcourts', 'Raine & Horne', 'PRD'];
export const rangeOf = (x: Raw) => x.appr_low && x.appr_high && +x.appr_low !== +x.appr_high ? `${money2(+x.appr_low)} to ${money2(+x.appr_high)}` : (x.appr_high || x.appr_low) ? money2(+(x.appr_high || x.appr_low)) : '';
export function gapOf(x: Raw) { const t = +(x.appr_high || x.appr_low) || 0, h = +x.expect_price || 0; if (!t || !h) return null; const d = h - t, pc = Math.round(d / t * 100);
  if (d <= 0) return { t: 'Their hope is within our price', s: 'Hope within our price', bad: false };
  return { t: `They hope for ${money2(d)} more than our top price (${pc}%)`, s: `Hopes ${money2(d)} over`, bad: pc > 10 }; }
export function apprNext(x: Raw): [string, '' | 'od' | 'td'] | null { const today = todayK();
  if (x.decide_by && x.decide_by < today) return [`Decision was due ${dk3(x.decide_by).replace(/^\w+ /, '')}`, 'od'];
  if (x.fu_at) { const n = dueIn(sydDay(x.fu_at)); return [n < 0 ? 'Follow up overdue' : n === 0 ? 'Follow up today' : n === 1 ? 'Follow up tomorrow' : 'Follow up ' + dk3(sydDay(x.fu_at)).split(' ')[0], n < 0 ? 'od' : n === 0 ? 'td' : '']; }
  if (+x.fu_step >= 4) return ['List, lose or set a date', 'td'];
  if (x.decide_by) return ['Deciding by ' + dk3(x.decide_by).replace(/^\w+ /, ''), ''];
  return null; }
// a card's line once the appraisal has a result: what to do next and the price gap (apprCard39); null before
export function apprCard(x: Raw) { if (x.stage !== 'appraisal' || !x.appraised_on) return null; const k = apprNext(x) || ['Appraised ' + dk3(x.appraised_on).replace(/^\w+ /, ''), '' as const];
  const g = gapOf(x); return { key: k[0], cls: k[1], sub: g ? g.s : x.rivals ? 'Also ' + String(x.rivals).split(',')[0] : rangeOf(x) }; }
// an appraisal whose time has passed with no result yet (apprNoResult39)
export const apprNoResult = (x: Raw) => x.stage === 'appraisal' && !x.appraised_on && (x.appt_at ? Date.parse(x.appt_at) < Date.now() : Date.now() - Date.parse(x.appraisal_at || x.updated_at || 0) > 2 * 864e5);
export const pName = (x: Raw) => x.lead_name || people(x.owner_name)[0] || '';
// the pipeline tabs (js/03 PTABS, ptab): another agency and no decision sit under Lost
export const ptab = (s: string) => s === 'listed_other' || s === 'no_decision' ? 'lost' : s;
// negative choices on the left, positive on the right (Hayden's hard rule; js/03 PNEXT)
export const PNEXT: Record<string, [string, string][]> = { appraisal: [['lost', 'Lost'], ['listed_other', 'Another agency'], ['no_decision', 'No decision'], ['listed', 'Listed with us']], listed: [['withdrawn', 'Withdrawn'], ['sold', 'Sold']],
  withdrawn: [['listed_other', 'Another agency'], ['listed', 'Relisted']], sold: [], lost: [['appraisal', 'Reopen']], listed_other: [['appraisal', 'Reopen']], no_decision: [['appraisal', 'Reopen']] };
export const SOURCES: Record<string, string> = { calls: 'Calls', card_drop: 'Card drop', crm: 'Database', referral: 'Referral', open_home: 'Open home', door_knock: 'Door knock', just_listed: 'Just listed', just_sold: 'Just sold', social: 'Social media', website: 'Website', previous_buyer: 'Previous buyer', previous_seller: 'Previous seller', other: 'Other' };
export function pipeCache() { return start() || []; }
