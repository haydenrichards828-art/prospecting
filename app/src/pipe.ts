// The pipeline (each home's deal: appraisal, listed, sold), read once and shared, as the current app keeps it in S.pipe.
import { useEffect, useState } from 'react';
import { isDemo, send, type Raw } from './live';

let cache: Raw[] | null = null; const subs = new Set<(r: Raw[]) => void>();
export async function loadPipe() { if (isDemo()) return; try { cache = (await send('pipeline', {})).rows || []; subs.forEach(f => f(cache!)); } catch { /* the lead panel works without it */ } }
export function usePipe(): Raw[] {
  const [rows, set] = useState<Raw[]>(cache || []);
  useEffect(() => { subs.add(set); if (!cache) loadPipe(); return () => { subs.delete(set); }; }, []);
  return rows;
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
