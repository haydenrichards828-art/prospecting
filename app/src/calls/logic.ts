// The call list's rules, ported from the current app so both show the same thing for the same person:
// index.html (queue, grp, people, callbackPicks, monthsAhead), js/01-base.js (reasonOf, whyRows, histRows, callGroups,
// officeEntries, timeline), js/28-call-fit.js (every sale newest first), js/04 (LATER).
import { sydToISO } from '../pipe';
type Raw = Record<string, any>;
const TZ = 'Australia/Sydney';

export const LABEL: Record<string, string> = { no_answer: 'No answer', not_interested: 'Not selling', call_back: 'Call back', appraisal: 'Appraisal', listed: 'Listed', do_not_call: 'Do not call', lead: 'Lead' };
export const OUT = [
  { o: 'no_answer', label: 'No answer', kind: 'nothing', icon: 'na', key: '1' },
  { o: 'not_interested', label: 'Not selling', kind: 'bad', icon: 'x', key: '2' },
  { o: 'call_back', label: 'Call back', kind: 'later', icon: 'clock', key: '3' },
  { o: 'lead', label: 'Lead', kind: 'lead', icon: 'lead', key: '4' },
  { o: 'appraisal', label: 'Appraisal', kind: 'win', icon: 'appr', key: '5' }] as const;
// the colour each result reads in, in history (matches the result buttons)
export const TONE: Record<string, string> = { no_answer: 'nothing', not_interested: 'bad', call_back: 'later', lead: 'lead', appraisal: 'win', listed: 'win', do_not_call: 'bad' };

const MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONS = MONF.map(m => m.slice(0, 3));
export const SOL_GROUP = 'Solicitors';

// names come from several systems with their junk ("(enews)", "Mr.", "Unknown"); several people on one address are kept apart
export function cleanPerson(x: string) { const t = String(x || '').replace(/^[^A-Za-z(&]*[A-Za-z]*\)\s*/, m => /^\(/.test(m) ? m : '')
  .replace(/\([^)]*\)/g, ' ').replace(/\b(?:Mr|Mrs|Ms|Miss|Dr)\b\.*/g, ' ').replace(/\b(?:unknown|unkn)\b/gi, ' ')
  .replace(/(^|\s)[.,]+(?=\s|$)/g, ' ').replace(/^\s*&\s*|\s*&\s*$/g, '').replace(/\s+/g, ' ').trim();
  return /^(?:wife|husband|partner|owner|tenant)?$/i.test(t) ? '' : t; }
export function people(n: string): string[] {
  if (/^Solicitor:\s*/.test(String(n || ''))) return [String(n).replace(/^Solicitor:\s*/, '').replace(/\s*\(estate of.*$/i, '').replace(/,\s*[^,]+$/, '').trim()];
  const seen = new Set<string>(); return String(n || '').split(/\s*(?:\/|;)\s*/).map(cleanPerson).filter(x => { const k = x.toLowerCase(); if (!x || seen.has(k)) return false; seen.add(k); return true; }); }
export const firstName = (n: string) => ((people(n)[0] || '').split(' ')[0]) || 'them';

export { phList, fmtPh, telOf, typePh, telTyped } from '../phone';   // phone numbers live in one place (HAY-123)
export const price2 = (v: number) => v ? (Math.abs(v) >= 999500 ? '$' + (Math.round(v / 1e4) / 100) + 'm' : '$' + Math.round(v / 1e3) + 'k') : '';
export const yrsSince = (d?: string) => { if (!d) return null; const y = (Date.now() - new Date(d + 'T12:00:00Z').getTime()) / (365.25 * 864e5); return y >= 0 ? Math.floor(y) : null; };
export const monYear = (d: string) => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); return isNaN(+x) ? '' : MONF[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
export const monShort = (d: string) => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); return isNaN(+x) ? '' : MONS[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };
export const dayMon = (iso?: string) => { if (!iso) return ''; const s = String(iso), dOnly = /^\d{4}-\d\d-\d\d$/.test(s); const x = dOnly ? new Date(s + 'T12:00:00Z') : new Date(s);
  return x.toLocaleDateString('en-AU', { timeZone: dOnly ? 'UTC' : TZ, day: 'numeric', month: 'short' }); };
export const dayMonLong = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-AU', { timeZone: TZ, day: 'numeric', month: 'long' }) : '';
const fmt = (d?: string) => d ? new Date(d).toLocaleString('en-AU', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

// a call sheet's people are one group under its name; landlords are one group; deceased estates are all solicitors (js/04, js/22)
export const LL = 'Landlords';
let listType = 'seller'; export const setListType = (t: string) => { listType = t; };
export const grp = (r: Raw) => r && !r.campaign && !r.callback && listType === 'landlord' ? LL : r && r.campaign ? r.campaign : (r.signals || []).includes('probate') ? SOL_GROUP : (r.suburb || '');
export const campName = (n: string) => String(n || '').replace(/^(around|near)\s+/i, '');
export const grpOf = (r: Raw) => r.callback ? 'Call backs' : (grp(r) || 'Suburb unknown');
function bySuburb(rows: Raw[]) { const best: Record<string, number> = {}; rows.forEach(r => { const k = grp(r); best[k] = Math.min(best[k] ?? 1e9, r.rank ?? 1e9); });
  return [...rows].sort((a, b) => (best[grp(a)] - best[grp(b)]) || grp(a).localeCompare(grp(b)) || (a.rank - b.rank)); }
// call backs first, then everyone else grouped by suburb in list order (index.html queue, with js/02's merge of a call
// back's row details and the focus suburb first)
export function queue(rows: Raw[], callbacks: Raw[], focus?: string | null) {
  const cb: Raw[] = callbacks.filter(c => !c.done).map(c => ({ ...c, rank: 0, callback: true, reasons: [], signals: [], history: null }));
  const ids = new Set(cb.map(c => c.property_id));
  const a: Raw[] = [...cb, ...bySuburb(rows.filter(r => !ids.has(r.property_id)))].map((r: Raw) => { if (!r.callback) return r; const m = rows.find(x => x.property_id === r.property_id);
    return m ? { ...m, ...r, reasons: m.reasons, signals: m.signals, history: m.history, rank: 0 } : r; });
  if (!focus) return a;
  return [...a.filter(r => r.callback), ...a.filter(r => !r.callback && grp(r) === focus), ...a.filter(r => !r.callback && grp(r) !== focus)]; }

// the reason tiles (whyRows), strongest first (js/14 callTidy15)
export type Why = { icon: string; text: string; level: 'Strong' | 'Medium' | 'Light' | 'Note' };
export function whyRows(r: Raw, type = 'seller'): Why[] { void type;
  const out: [string, string, Why['level']][] = [], rs: string[] = r.reasons || [];
  rs.forEach(x => {
    if (/^Probate notice/.test(x)) { const m = x.match(/^Probate notice (\w+ \d{4})/); out.push(['users', 'Probate notice' + (m ? ' ' + m[1] : ''), 'Strong']); }
    else if (/^Listing withdrawn|^Withdrawn/.test(x)) out.push(['tag', x.replace(/^Listing withdrawn or expired/, 'Withdrawn').replace(/, not sold since/, ', not sold'), 'Strong']);
    else if (/^Neighbour at/.test(x)) out.push(['trend', x.replace(/^Neighbour at /, 'Sold nearby: '), 'Strong']);
    else if (/DA/.test(x)) out.push(['land', x, 'Strong']);
    else if (/^No sale on record|^Owned 35\+/.test(x)) out.push(['clock', 'No sale on record since 1990', 'Medium']);
    else if (/^Owned/.test(x)) out.push(['clock', x.replace(/ yrs/, ' years').replace(/\s*\(prime selling window\)/, ', prime window').replace(/\s*\([^)]*\)$/, ''), 'Medium']);
    else if (/CRM/.test(x)) return;
    else if (/Investment/.test(x)) out.push(['house', x, 'Light']);
    else if (/Large home/i.test(x)) out.push(['bed', x, 'Light']);
    else out.push(['tag', x, 'Light']); });
  if (r.street_sales_12m && !rs.some(x => /^Neighbour/.test(x))) out.push(['trend', `${r.street_sales_12m} street sale${r.street_sales_12m > 1 ? 's' : ''} this year`, 'Light']);
  if (r.fire_zone) out.push(['fire', r.fire_zone === 'Vegetation Buffer' ? 'Bushfire prone, bush edge' : 'Bushfire prone, in bushland', 'Note']);
  if (r.flood_zone) out.push(['drop', 'Flood planning area', 'Note']);
  if (r.callback && !out.length) out.push(['cal', 'You booked a call back', 'Strong']);
  const R = { Strong: 0, Medium: 1, Light: 2, Note: 2 };
  return out.map(([icon, text, level]) => ({ icon, text, level })).sort((a, b) => R[a.level] - R[b.level]); }
export const STRENGTH: Record<Why['level'], number> = { Strong: 3, Medium: 2, Light: 1, Note: 0 };

// a unit showing the whole block's sale reads as sold with other homes (js/01 salesFix)
function salesFix(r: Raw): Raw[] { const ss: Raw[] = ((r && r.sales) || []).map((s: Raw) => ({ ...s })); const ps = ss.filter(s => s.price && !s.bulk).map(s => +s.price);
  if (ps.length > 1) ss.forEach(s => { if (!s.bulk && s.price) { const others = ps.filter(x => x !== +s.price); if (others.length && +s.price > 4 * Math.max(...others)) s.bulk = true; } });
  if (ps.length === 1 && r.unit && +ps[0] > 3000000) ss.forEach(s => { if (s.price) s.bulk = true; });
  return ss; }
// every sale and withdrawal, newest first, with the rise from the sale before (js/28 events)
export type Sale = { d: string; lab: string; val: string; when: string; gain: string; agency: string; warn?: boolean };
export function sales(r: Raw): Sale[] {
  const ss = salesFix(r), ev: Sale[] = [];
  const ag = r.last_agency && ss[0] && r.agency_sale_date && Math.abs(+new Date(r.agency_sale_date) - +new Date(ss[0].d)) <= 120 * 864e5;
  ss.forEach((s, i) => { const pv = ss[i + 1]; let gain = '';
    if (pv && s.price && pv.price && !s.bulk && !pv.bulk) { const yrs = (+new Date(s.d) - +new Date(pv.d)) / 31557600000, df = s.price - pv.price, pc = Math.round(df / pv.price * 100);
      const span = yrs < 1 ? Math.max(1, Math.round(yrs * 12)) + ' months' : (Math.round(yrs * 10) / 10) + ' yrs';
      gain = df === 0 ? `Same price, ${span} later` : `${df > 0 ? '+' : '−'}${price2(Math.abs(df))} (${df > 0 ? '+' : ''}${pc}%) in ${span}`; }
    ev.push({ d: s.d, lab: i === 0 ? 'Bought' : 'Sold', val: s.bulk ? 'Sold with other homes' : price2(s.price), when: String(s.d).slice(0, 4), gain, agency: i === 0 && ag ? [r.last_agency, r.last_agent].filter(Boolean).join(', ') : '' }); });
  if (!ss.length && r.last_sale_date) ev.push({ d: r.last_sale_date, lab: 'Bought', val: price2(r.last_sale_price), when: String(r.last_sale_date).slice(0, 4), gain: '', agency: '' });
  (r.withdrawn || []).filter((w: Raw) => w.kind !== 'rental_withdrawn').forEach((w: Raw) => ev.push({ d: w.d, lab: /expir/.test(w.kind) ? 'Expired' : 'Withdrawn', val: 'Not sold', when: monShort(w.d), gain: '', agency: '', warn: true }));
  return ev.sort((a, b) => String(b.d).localeCompare(String(a.d))); }

// calls in a row with no answer and no note read as one (No answer ×3)
export function callGroups(r: Raw) {
  const h = (r.history || []).slice().sort((a: Raw, b: Raw) => String(b.at).localeCompare(String(a.at))), out: { o: string; at: string; note: string; n: number; id?: number }[] = [];
  h.forEach((x: Raw) => { const last = out[out.length - 1];
    if (last && last.o === 'no_answer' && x.outcome === 'no_answer' && !x.notes && !last.note) last.n++;
    else out.push({ o: x.outcome, at: x.at, note: x.notes || '', n: 1, id: x.id }); });
  return out.slice(0, 8); }
const MON3: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
// Dignam's comments, one entry per date written in them (17 Dec review, checked on 400 real notes): full dates (31/7/18,
// 30.1.16), and month dates where a note starts (9/17 no thanks, 05/25 - SC), shown as the month only. "Liked 1/12 Lake Pde"
// and "4/31 Smith St" are units, not dates: a month date needs to start a note, and nothing lands in the future.
const MONI: Record<string, number> = MON3;
// Dignam staff initials, from every "Added by" name in their notes (17 Dec full check). Only these are read as who wrote a
// note; NI, NA, DK, DNC, LM and the like are what happened (not interested, no answer, door knock, do not call, left message)
// and stay in the note. LM is left out on purpose: in comments it is nearly always "left message".
const STAFF = new Set('WR LS MD JR LJ JM MF EH IL MR DC NG AS EM BT JS AH SC RG NC AC SH TR JCB RS BM CU BS TM DVW DV MH TV DW AW MW VA NW JW AB SB AM TH GM IC'.split(' '));
export function readComments(text: unknown, now = Date.now()): { at: string | null; month: boolean; who: string | null; text: string }[] {
  const s = String(text || ''), rx = /(?<![\d\/.])(\d{1,2})([\/.])(\d{1,2})(?:\2(\d{2}|\d{4}))?(?![\d\/A-Za-z]|\.\d)/g, cuts: { i: number; len: number; at: number; month: boolean }[] = []; let m: RegExpExecArray | null;
  const yr = (y: number) => y < 100 ? (y > (new Date(now).getFullYear() % 100) + 1 ? 1900 + y : 2000 + y) : y;
  while ((m = rx.exec(s))) { let d: number, mo: number, y: number, month = false;
    if (m[4]) { d = +m[1]; mo = +m[3]; y = yr(+m[4]); }
    else { if (m[2] !== '/' || m[3].length !== 2) continue;   // 9/17 = Sep 2017; 4/3 or 4.3 is not a date
      // only where a note starts (the very start, after a full stop, or with a dash after it: "05/25 - SC"); "liked 1/12 Lake Pde" is a unit
      const before = s.slice(0, m.index), after = s.slice(m.index + m[0].length);
      if (!(/^\s*$/.test(before) || /[.!?]\s*$/.test(before) || /^\s*[-–]/.test(after))) continue;
      // still a unit or street number: 10/18-22 Harbour St, 5/21 Parmenter Avenue, 4/10 16 (full check of all 5,294 notes)
      if (/^-\d/.test(after) || /^\s+\d/.test(after) || /^\s+([A-Z][a-z']+\s+){1,3}(St|Street|Rd|Road|Ave|Avenue|Pde|Parade|Cres|Crescent|Cr|Cl|Close|Dr|Drive|Pl|Place|Lane|Ln|Way|Tce|Terrace|Ct|Court|Hwy|Highway|Cct|Circuit|Gr|Grove|Glen|Blvd|Esp|Parkway)\b/.test(after)) continue;
      d = 1; mo = +m[1]; y = yr(+m[3]); month = true; }
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1995) continue;
    const at = Date.UTC(y, mo - 1, d, 12); if (at > now + 864e5 || new Date(at).getUTCDate() !== d) continue;   // a unit number (4/31) lands in the future
    cuts.push({ i: m.index, len: m[0].length, at, month }); }
  const out: { at: string | null; month: boolean; who: string | null; text: string }[] = [], lead = cuts.length ? s.slice(0, cuts[0].i) : s;
  const push = (at: number | null, month: boolean, body: string) => { const ini0 = body.match(/^\s*[-–:]?\s*([A-Z]{2,3})\b(?:\s*[-–]\s*|\s+(?=[a-z]))/), ini = (ini0 && STAFF.has(ini0[1]) ? ini0 : []) as string[];   // RG - ..., RG na; not BHP $1.5m
    let t = body.slice(ini[0] ? ini[0].length : 0).replace(/^[.\s\-–:,]+/, '').replace(/[\s\-–]+$/, '').trim();
    if (!t && ini[1]) { t = ini[1]; ini.length = 0; }   // "DNC -" on its own is the note (do not call), not someone's initials
    out.push({ at: at == null ? null : new Date(at).toISOString(), month, who: (ini[1] as string | undefined) || null, text: t }); };
  if (lead.trim()) { const w = lead.trim().match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{4})\b\s*([\s\S]*)$/i);
    if (w && +w[2] >= 1995 && Date.UTC(+w[2], MONI[w[1].toLowerCase().slice(0, 3)], 1) <= now) push(Date.UTC(+w[2], MONI[w[1].toLowerCase().slice(0, 3)], 1, 12), true, w[3]); else push(null, false, lead.trim()); }
  cuts.forEach((c, k) => push(c.at, c.month, s.slice(c.i + c.len, k + 1 < cuts.length ? cuts[k + 1].i : undefined)));
  return out.filter(e => e.text && !/^(n\/?a|-|\.|nil|none)$/i.test(e.text)); }

// Dignam's dated log ("14 Jan 2020: WR - text (Added by: Wendy Ristuccia)"), one entry per date (17 Dec review: entries with no
// "Added by" were being dropped, 37 real ones). "22 Nov 2019: Imported Note - ..." is the day Dignam moved systems, not a contact:
// it takes the first date written inside instead (24- Oct-2016), or none; the import's leftovers ("#", "Inserted via Add
// Contact Wizard") are taken out; address changes are kept.
export function readLast(text: unknown): { at: string | null; month: boolean; who: string | null; text: string }[] {
  const s = String(text || ''), rx = /(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4}):\s*/gi, hits: { i: number; len: number; at: number }[] = []; let m: RegExpExecArray | null;
  while ((m = rx.exec(s))) hits.push({ i: m.index, len: m[0].length, at: Date.UTC(+m[3], MON3[m[2].toLowerCase()], +m[1], 12) });
  const out: { at: string | null; month: boolean; who: string | null; text: string }[] = [], tail: string[] = [];
  const lead = (hits.length ? s.slice(0, hits[0].i) : s).trim(); if (lead) tail.push(lead);   // text with no date in front of it ("Primary Owner: Matt Dignam")
  hits.forEach((h, k) => { let t = s.slice(h.i + h.len, k + 1 < hits.length ? hits[k + 1].i : undefined), at: number | null = h.at;
    // anything after "(Added by: X)" is kept as its own note (buyer requirements, other people on the card: the full check found these were lost)
    const by = t.match(/\(Added by:\s*([^)]*)\)?([\s\S]*)$/i), who0 = by && by[1].trim() ? by[1].trim() : null; if (by) { if (by[2].trim()) tail.push(by[2].trim()); t = t.slice(0, by.index); }
    if (/^\s*Imported Note\b/i.test(t)) { t = t.replace(/^\s*Imported Note\s*-?\s*/i, '');
      const d = t.match(/(\d{1,2})\s*-\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*-\s*(\d{4})/i);
      at = d ? Date.UTC(+d[3], MON3[d[2].toLowerCase()], +d[1], 12) : null;
      t = t.replace(/\\+'|^'|'$/g, ' ').replace(/(\d{1,2})\s*-\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*-\s*(\d{4})/gi, ' ')
        .replace(/Inserted via Add Contact( Wizard)?/gi, ' ').replace(/Task Completed:\s*(NA)?/gi, ' ').replace(/\s*-\s*-\s*|\s--\s?/g, ' · '); }
    const ini0 = t.match(/^\s*([A-Z]{2,3})\s*[-–:]\s*/), ini = ini0 && STAFF.has(ini0[1]) ? ini0 : null, who = who0 || (ini ? ini[1] : null); if (ini && !who0) t = t.slice(ini[0].length);
    t = t.replace(/^[\s·\-–:#']+|[\s·\-–:#']+$/g, '').replace(/(\s·\s)+/g, ' · ').trim();
    if (/This note is system generated|^Conflicting contact details|^Sent to an alternate email/i.test(t)) return;   // the system's own notes, not a contact
    if (t && !/^#?$/.test(t)) out.push({ at: at == null ? null : new Date(at).toISOString(), month: false, who, text: t }); });
  tail.forEach(t => out.push({ at: null, month: false, who: null, text: t }));
  return out; }
function officeEntries(r: Raw) { const out: Raw[] = [];
  (r.crm_notes || []).forEach((n: Raw) => {
    readLast(n.last).forEach(e => out.push({ ...e, office: true }));
    readComments(n.comments).forEach(e => out.push({ ...e, office: true })); });
  const seen = new Set<string>();   // the same note on the same day twice (15 in Dignam's own data) shows once
  return out.filter(e => { const k = (e.at || '') + '|' + String(e.text).toLowerCase().replace(/\W+/g, ''); if (seen.has(k)) return false; seen.add(k);
    return e.text && !/^(n\/?a|-|\.|nil|none)$/i.test(e.text.trim()); }); }
// one history: your calls and everything Dignam has logged, newest first
export type Event = { at: string | null; mine: boolean; o?: string; n?: number; text: string; who?: string | null; month?: boolean };
export function timeline(r: Raw): Event[] {
  const mine: Event[] = callGroups(r).map(c => ({ at: c.at, o: c.o, n: c.n, text: c.note, mine: true }));
  return [...mine, ...officeEntries(r).map(e => ({ at: e.at, mine: false, text: e.text, who: e.who, month: !!e.month }))].sort((a, b) => (b.at ? Date.parse(b.at) : -1) - (a.at ? Date.parse(a.at) : -1)); }
export const whenShort = (a: string | null) => { if (!a) return 'no date'; return (Date.now() - +new Date(a)) < 330 * 864e5 ? dayMonLong(a) : monShort(a); };

// why they are on the list, in one line (js/01 reasonOf; used in the list and for call backs)
export function reasonHead(r: Raw, type = 'seller') {
  const sig = r.signals || [], rs: string[] = r.reasons || [];
  const own = rs.find(x => /^Owned \d+ yrs/.test(x)), yrs = own && (own.match(/^Owned (\d+) yrs/) || [])[1];
  if (r.callback) return `Call back due ${fmt(r.callback_at)}`;
  if (sig.includes('probate')) return 'Deceased estate';
  if (sig.includes('withdrawn') || rs.some(x => /^Listing withdrawn|^Withdrawn/.test(x))) return 'Withdrawn, not sold';
  if (type === 'landlord' || rs.includes('Investment property')) return 'Investment property';
  return yrs ? `Owned for ${yrs} years` : rs[0] || "On today's list"; }

// facts from NSW government data (js/02 extraRows)
// Block size and building work (pool etc) removed (Hayden, 14 Dec: we will never have those)
export function extraFacts(r: Raw) {
  const e = r.extra || {}, out: [string, string, string, boolean][] = [], yr = (d: string) => d ? String(d).slice(0, 4) : '', mon = (d: string) => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); return isNaN(+x) ? '' : x.toLocaleString('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
  if (e.rent) out.push(['Rent guide', `$${e.rent}/wk`, '', false]);
  if (e.lease) out.unshift(['Status', 'Rented', String(e.lease), true]);   // short status, agency underneath; Land value removed (Hayden, 14 Dec)
  if (e.heritage && out.length < 4) out.push(['Heritage', 'Yes', String(e.heritage).slice(0, 30), false]);
  return out.slice(0, 4); }

// photos: NSW aerial imagery, and Google Maps
export function aerialUrl(r: Raw, w = 640, h = 440) { if (r.lat == null || r.lng == null) return undefined; const la = +r.lat, lo = +r.lng, vs = 0.00055, hs = vs * (w / h) / 0.829;
  return `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/export?bbox=${(lo - hs).toFixed(6)},${(la - vs).toFixed(6)},${(lo + hs).toFixed(6)},${(la + vs).toFixed(6)}&bboxSR=4326&imageSR=3857&size=${w},${h}&format=jpg&f=image`; }
export const mapsUrl = (r: Raw) => r.lat != null ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${(+r.lat).toFixed(6)},${(+r.lng).toFixed(6)}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.street_address, r.suburb, 'NSW', r.postcode].filter(Boolean).join(' '))}`;

// calling hours (Telemarketing Industry Standard 2017): weekdays 9am to 8pm, Saturday 9am to 5pm, never Sundays or public holidays
function sydInfo(d: Date) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d).map(x => [x.type, x.value]));
  return { key: `${p.year}-${p.month}-${p.day}`, dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1, mins: (+p.hour) * 60 + (+p.minute), wd: p.weekday }; }
export function callingAllowed(holidays: Set<string> = new Set(), d = new Date()) { const i = sydInfo(d); if (i.dow === 7 || holidays.has(i.key)) return false; return i.mins >= 540 && i.mins < (i.dow === 6 ? 1020 : 1200); }
function nextCallDay(off: number, holidays: Set<string>) { for (let k = off; k < off + 10; k++) { const i = sydInfo(new Date(Date.now() + k * 864e5)); if (!holidays.has(i.key)) return { k, ...i }; } return { k: off, ...sydInfo(new Date(Date.now() + off * 864e5)) }; }
// the call back choices (index.html callbackPicks, js/04 In 3 months)
export function callbackPicks(holidays: Set<string> = new Set()): { label: string; when: string; at: string }[] {
  const a = nextCallDay(1, holidays), c = nextCallDay(7, holidays), lab = (d: { k: number; wd: string }, h: number) => `${d.k === 1 ? 'Tomorrow' : d.wd} ${h > 12 ? h - 12 + 'pm' : h + 'am'}`, eve = a.dow >= 6 ? 16 : 17;
  const at = (days: number, hour: number) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(Date.now() + days * 864e5)).map(x => [x.type, x.value]));
    return sydToISO(`${p.year}-${p.month}-${p.day}T${String(hour).padStart(2, '0')}:00`); };
  const long = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + new Date(iso).toLocaleTimeString('en-AU', { timeZone: TZ, hour: 'numeric' }).replace(/\s/g, '').toLowerCase();
  const list = [[a.k, 10, lab(a, 10)], [a.k, eve, lab(a, eve)], [c.k, 10, c.k === 7 ? 'Next week' : lab(c, 10)]] as [number, number, string][];
  const out = list.map(([d, h, l]) => { const iso = at(d, h); return { label: l, when: long(iso), at: iso }; });
  const m3 = monthsAhead(3); out.push({ label: 'In 3 months', when: new Date(m3).toLocaleDateString('en-AU', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }) + ', 10am', at: m3 });
  return out; }
export const LATER: [string, number][] = [['3 months', 3], ['6 months', 6], ['1 year', 12], ['2 years', 24], ['3 years', 36], ['5 years', 60]];
export function monthsAhead(n: number) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const d = new Date(Date.UTC(+p.year, +p.month - 1 + n, Math.min(+p.day, 28))); if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  return sydToISO(d.toISOString().slice(0, 10) + 'T10:00'); }
export const longLab = (iso: string) => new Date(iso).toLocaleDateString('en-AU', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' });
