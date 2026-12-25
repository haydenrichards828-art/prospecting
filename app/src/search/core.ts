// Search everything (index.html runSearch, js/06 hSearch, js/09 address search, js/44 the address book on the device).
// Names, phone numbers (any spacing) and addresses. "9/18 spinks rd" means unit 9, number 18, Spinks Road: only that
// building shows, the exact home first. Every home is kept on the device (the addresses action, sent again only when
// something changed), so homes answer as you type; leads and listings are filled in from the server once typing pauses.
import { isDemo, send, type Raw } from '../live';

export const sWords = (q: string) => q.toLowerCase().replace(/[,/]/g, ' ').split(/\s+/).filter(Boolean);
export const sHay = (...xs: unknown[]) => xs.map(x => String(x ?? '')).join(' ').toLowerCase() + ' ' + xs.map(x => String(x ?? '').replace(/\D/g, '')).join(' ');
export const sHit = (words: string[], hay: string) => words.every(w => hay.includes(w));
const ABR: Record<string, string> = { rd: 'road', st: 'street', ave: 'avenue', av: 'avenue', dr: 'drive', cl: 'close', cr: 'crescent', cres: 'crescent', pde: 'parade', pl: 'place', hwy: 'highway', tce: 'terrace', ct: 'court', ln: 'lane', gr: 'grove', cct: 'circuit', bvd: 'boulevard', blvd: 'boulevard', esp: 'esplanade', wy: 'way', sq: 'square', mt: 'mount' };
export const nw = (s: string) => String(s || '').toLowerCase().replace(/[^a-z0-9/ ]/g, ' ').split(/\s+/).filter(Boolean).map(w => ABR[w] || w);
export type AddrQ = { unit: string; no: string; words: string[] };
export function addrQ(q: string): AddrQ | null { const m = String(q).trim().toLowerCase().match(/^(?:(?:unit|u|apt|flat)\s*)?(?:([0-9]+[a-z]?)\s*\/\s*)?([0-9]+[a-z]?)\s+([a-z].*)$/); if (!m) return null; const words = nw(m[3]); return words.length ? { unit: m[1] || '', no: m[2], words } : null; }
const addrSplit = (a: string) => { const m = String(a || '').trim().toLowerCase().match(/^(?:([0-9a-z]+)\s*\/\s*)?([0-9]+[a-z]?)\s+(.*)$/); return m ? { unit: m[1] || '', no: m[2], street: m[3] } : null; };
// 0 the exact home, 1 same building, null not this address
export function addrScore(A: AddrQ, addr: string, suburb: string) { const p = addrSplit(addr); if (!p || p.no !== A.no) return null; const hay = nw(p.street + ' ' + (suburb || ''));
  if (!A.words.every(w => hay.some(h => h.startsWith(w)))) return null; return A.unit ? (p.unit === A.unit ? 0 : 1) : (p.unit ? 1 : 0); }
export function addrRank(q: string, res: Res, calls: Raw[]) { const A = addrQ(q); if (!A) return null;
  const rank = <T,>(xs: T[], ad: (x: T) => string, sb: (x: T) => string) => xs.map(x => [x, addrScore(A, ad(x), sb(x))] as [T, number | null]).filter(z => z[1] !== null).sort((a, b) => (a[1]! - b[1]!) || String(ad(a[0])).localeCompare(String(ad(b[0])), 'en', { numeric: true })).map(z => z[0]);
  const props = rank(res.props || [], p => p.street_address, p => p.suburb), cl = rank(calls, r => r.street_address, r => r.suburb);
  const leads = (res.leads || []).filter(l => addrScore(A, l.address, l.suburb) !== null);
  const exact = [...props, ...cl].some(x => addrScore(A, x.street_address, x.suburb) === 0) || leads.some(l => addrScore(A, l.address, l.suburb) === 0);
  if (exact && A.unit) { const only = <T,>(xs: T[], ad: (x: T) => string, sb: (x: T) => string) => xs.filter(x => addrScore(A, ad(x), sb(x)) === 0);
    return { props: only(props, p => p.street_address, p => p.suburb), calls: only(cl, r => r.street_address, r => r.suburb), leads: only(leads, l => l.address, l => l.suburb), exact, label: '', suburb: '' }; }
  const any = props[0] || cl[0], street = any ? addrSplit(any.street_address)!.street : '';
  const label = ((A.unit ? A.unit + '/' : '') + A.no + ' ' + (street || A.words.join(' '))).replace(/\b[a-z]/g, c => c.toUpperCase());
  return { props, calls: cl, leads, exact, label, suburb: any ? any.suburb : '' }; }
export type Res = { leads: Raw[]; props: Raw[]; listings: Raw[]; local?: boolean };
export async function searchApi(q: string): Promise<Res> { const A = addrQ(q); if (!A || !A.unit) return send('search', { q });
  const [a, b] = await Promise.all([send('search', { q: A.unit + '/' + A.no + ' ' + A.words.join(' ') }), send('search', { q: A.no + ' ' + A.words.join(' ') })]);
  const u = (x: Raw[], y: Raw[], k: string) => [...(x || []), ...(y || [])].filter((r, i, arr) => arr.findIndex(z => z[k] === r[k]) === i);
  return { ...b, props: u(a.props, b.props, 'id'), leads: u(a.leads, b.leads, 'id'), listings: u(a.listings, b.listings, 'id') }; }

// ---- the address book on the device (js/44), the same IndexedDB copy the current app keeps ----
type Book = { version: string; st: string[]; sb: string[]; rows: Raw[]; hay: string[]; byNo: Map<string, number[]> };
let book: Book | null = null, checking: Promise<void> | null = null, checkedAt = 0, last: { q: string; idx: number[] | null } = { q: '', idx: null };
const idb = (() => { let p: Promise<IDBDatabase> | null = null; return () => p || (p = new Promise((ok, no) => { try { const q = indexedDB.open('prospect', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); } catch (e) { no(e); } })); })();
async function idbGet(k: string): Promise<Raw | null> { try { const d = await idb(); return await new Promise(ok => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); } catch { return null; } }
async function idbSet(k: string, v: unknown) { try { const d = await idb(); d.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch { /* full */ } }
function build(c: Raw) { const st = c.streets || [], sb = c.suburbs || [], rows = c.rows || [], n = rows.length, hay = new Array(n), byNo = new Map<string, number[]>();
  const digits = (p: string) => { const d = String(p || '').replace(/\D/g, ''); return d ? d + (d.startsWith('61') ? ' 0' + d.slice(2) : '') : ''; };
  for (let i = 0; i < n; i++) { const r = rows[i], street = st[r[3]] || '', a = (r[1] ? r[1] + '/' : '') + r[2] + ' ' + street;
    hay[i] = (a + ' ' + nw(street).join(' ') + ' ' + (sb[r[4]] || '') + ' ' + (r[5] || '') + ' ' + (r[7] || '')).toLowerCase() + ' ' + digits(r[6]) + ' ' + digits(r[8]);
    const no = String(r[2] || '').toLowerCase(); let l = byNo.get(no); if (!l) byNo.set(no, l = []); l.push(i); }
  book = { version: c.version, st, sb, rows, hay, byNo }; last = { q: '', idx: null }; }
function prop(i: number, leadPids: Set<number>) { const r = book!.rows[i];
  return { id: r[0], street_address: (r[1] ? r[1] + '/' : '') + r[2] + ' ' + (book!.st[r[3]] || ''), suburb: book!.sb[r[4]] || '', owner_name: r[5] || null, phone: r[6] || null, owner2_name: r[7] || null, phone2: r[8] || null, is_lead: leadPids.has(r[0]) }; }
function findHomes(q: string, leadPids: Set<number>) { const A = addrQ(q);
  if (A) { const out: Raw[] = []; for (const i of book!.byNo.get(A.no) || []) { const p = prop(i, leadPids); if (addrScore(A, p.street_address, p.suburb) !== null) out.push(p); } return out; }
  const w = sWords(q); if (!w.length) return [];
  const key = w.join(' '), from = last.idx && last.q && key.startsWith(last.q) ? last.idx : null, hit: number[] = [], hasW = (h: string, x: string) => h.includes(x) || (!!ABR[x] && h.includes(ABR[x]));
  if (from) { for (const i of from) if (w.every(x => hasW(book!.hay[i], x))) hit.push(i); } else { const H = book!.hay; for (let i = 0; i < H.length; i++) if (w.every(x => hasW(H[i], x))) hit.push(i); }
  last = { q: key, idx: hit }; return hit.slice(0, 30).map(i => prop(i, leadPids)); }
export function localRes(q: string, leads: Raw[], listings: Raw[]): Res { const w = sWords(q), hit = (...xs: unknown[]) => sHit(w, sHay(...xs)), pids = new Set(leads.map(l => l.property_id).filter(Boolean));
  return { leads: leads.filter(l => hit(l.name, l.phone, l.address, l.suburb)).slice(0, 20), props: book ? findHomes(q, pids) : [], listings: listings.filter(t => hit(t.address, t.suburb)).slice(0, 10), local: true }; }
export const bookReady = () => !!book;
export function checkBook() {
  if (checking || isDemo() || Date.now() - checkedAt < 5 * 60e3) return checking;
  checking = (async () => { if (!book) { const c = await idbGet('addrbook'); if (c && c.version && !book) build(c); }
    const r = await send('addresses', { have: book ? book.version : null, contacts: true });
    if (r && !r.same && r.rows) { build(r); idbSet('addrbook', { version: r.version, streets: r.streets, suburbs: r.suburbs, rows: r.rows }); }
    checkedAt = Date.now(); })().catch(() => {}).finally(() => { checking = null; });
  return checking; }

// demo (js/44): a made up address book from the call list plus a few thousand homes
export function demoBook(callRows: Raw[]) { if (book) return;
  const sts = [['Moore St', 'Austinmer'], ['Lawrence Hargrave Dr', 'Austinmer'], ['Station St', 'Thirroul'], ['Raymond Rd', 'Thirroul'], ['Park Rd', 'Bulli'], ['Hobart St', 'Bulli'], ['Ocean St', 'Woonona'], ['Railway St', 'Corrimal'], ['Princes Hwy', 'Fairy Meadow'], ['Smith St', 'Wollongong'], ['Spinks Rd', 'Corrimal']];
  const names = ['John Smith', 'Mary Nguyen', 'Peter Brown', 'Lisa Chen', 'David Wilson', 'Karen Taylor', 'Mark Jones', 'Susan Lee', '', ''];
  const streets = sts.map(s => s[0]), suburbs = [...new Set(sts.map(s => s[1]))], rows: Raw[] = [];
  callRows.forEach(r => { const m = String(r.street_address || '').match(/^(\S+)\s+(.*)$/); if (!m) return; let si = streets.indexOf(m[2]); if (si < 0) { si = streets.length; streets.push(m[2]); } let bi = suburbs.indexOf(r.suburb); if (bi < 0) { bi = suburbs.length; suburbs.push(r.suburb); }
    rows.push([r.property_id, '', m[1], si, bi, r.owner_name || '', r.phone || '']); });
  for (let i = 0; i < 4000; i++) { const s = i % sts.length, no = String(i % 160 + 1), unit = s === 10 && i % 3 ? String(i % 9 + 1) : '', nm = names[(i + Math.floor(i / 1760) * 3) % names.length];
    rows.push([900000 + i, unit, no, s, suburbs.indexOf(sts[s][1]), nm, nm ? '04' + String(20000000 + i * 4793).slice(0, 8) : '']); }
  build({ version: 'demo', streets, suburbs, rows }); }
