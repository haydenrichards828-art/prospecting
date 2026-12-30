// Stock (js/31 listings, js/48 by agent, js/55 filters, js/57 "1 buyer to call", js/59 the property page, js/68 under
// offer, js/03 rejectMatch, index.html openListing and saveListing). Dignam homes for sale, grouped by listing agent and
// associate, each with how many buyers suit it. Tapping a home opens its page: photos, price, facts, description,
// specifications and agents on the left; the buyers who match on the right with call, text and not a match.
import { flow, mo, out } from '../ui/motion';
import { toBox } from '../ui/missed';
import { useKept } from '../ui/keep';
import { cameBack } from '../ui/leave';
import * as stylex from '@stylexjs/stylex';
import { In, Area, Sel, B, Foot, Two, Seg } from '../next/pop';
import { isNext } from '../next/look';
import { StockHome, StockList, groupOf, type HomeD } from '../next/Stock';
import { keepVisit, useVisit } from '../ui/visit';
import { ClearFilter } from '../next/parts';
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Pop } from '../ui/pickers';
import { Icon, Back, Sheet, Empty, Tag, HeadButton, useNarrow } from '../ui/parts';
import { useLayer } from '../ui/stack';
import { Dots, PGroup, PRow, PhonePage, Tabs } from '../ui/phone';
import { isDemo, send, toast, type Raw, type LeadStore } from '../live';
import { matchLead, hasCriteria, ltype, priceShown, listingLine, pitch, smsLink, type Match } from '../matches';
import demoData from '../stock/demo.json';
import { ownerOf } from '../stock/link';
import { usePipe } from '../pipe';
import { fmtPh } from '../phone';

const money = (v: number) => '$' + (v >= 1e6 ? Math.round(v / 1e4) / 100 + 'm' : Math.round(v / 1e3) + 'k');
const parseMoney = (v: string) => { const s = String(v || '').toLowerCase().replace(/[$,\s]/g, ''); if (!s) return null; const n = parseFloat(s); if (isNaN(n)) return null; return Math.round(/m$/.test(s) ? n * 1e6 : /k$/.test(s) ? n * 1e3 : n); };
const telOf = (p: string) => (String(p || '').split(/\s*[,/;]\s*/)[0] || '').replace(/[^\d+]/g, '');
const UO = /under\s*(offer|contract)/i;
export const underOffer = (t: Raw) => !!t && ((t.src || {}).under_offer === true || UO.test(String(t.price_text || '')));
const firstSeen = (t: Raw) => t.first_seen || (t.ago != null ? new Date(Date.now() - t.ago * 864e5).toISOString() : null);
const days = (t: Raw) => { const f = firstSeen(t); return f ? Math.max(0, Math.floor((Date.now() - +new Date(f)) / 864e5)) : null; };
const who = (t: Raw) => { const s = t.src || {}; return { a: String(s.agent || '').trim(), s: String(s.associate || '').trim() }; };
const newest = (x: Raw, y: Raw) => String(firstSeen(y) || '').localeCompare(String(firstSeen(x) || '')) || (+y.id || 0) - (+x.id || 0);
const photos = (t: Raw): string[] => { const s = t.src || {}, a = Array.isArray(s.photos) ? s.photos.filter(Boolean) : []; return a.length ? a : t.photo ? [t.photo] : []; };
const ini = (n: string) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

// demo: the current app's made up homes and two buyers
let demoL: Raw[] | null = null;
const demoListings = () => { if (demoL) return demoL; demoL = JSON.parse(JSON.stringify(demoData.listings)) as Raw[];
  const sat = new Date(); sat.setDate(sat.getDate() + ((6 - sat.getDay() + 7) % 7 || 7)); const k = sat.toLocaleDateString('en-CA'), h = demoL.find(t => t.id === 15); if (h) h.src.opens = [{ from: k + 'T10:00', to: k + 'T10:30' }]; return demoL; };

export type Buyer = { l: Raw; m: Match };
export function buyersFor(t: Raw, leads: Raw[]): Buyer[] {
  return leads.filter(l => hasCriteria(l.buy) && !((l.buy || {}).no || []).includes(+t.id)).map(l => ({ l, m: matchLead(l, t) })).filter((x): x is Buyer => !!x.m)
    .sort((a, b) => a.m.tier - b.m.tier || a.m.unknown.length - b.m.unknown.length); }

// ---- filters (js/55), kept on this device under the current app's keys ----
const TYPES: [string, RegExp][] = [['House', /^house$/i], ['Duplex', /duplex|semi|townhouse|terrace/i], ['Villa', /villa/i], ['Unit', /unit|apartment|flat|studio/i], ['Land', /land|residential|vacant|acreage/i]];
const PRICES = [5e5, 6e5, 7e5, 8e5, 9e5, 1e6, 1.25e6, 1.5e6, 2e6, 3e6], LANDS = [0, 300, 500, 700, 1000];
type F = { type: string[]; pmin: number; pmax: number; beds: number; baths: number; cars: number; xbeds: boolean; xbaths: boolean; xcars: boolean; land: number; feat: string[]; kw: string };
const blank = (): F => ({ type: [], pmin: 0, pmax: 0, beds: 0, baths: 0, cars: 0, xbeds: false, xbaths: false, xcars: false, land: 0, feat: [], kw: '' });
const loadF = (): F => { try { const f = { ...blank(), ...(JSON.parse(localStorage.getItem('lf44') || 'null') || {}) }; f.feat = []; f.type = (f.type || []).filter((t: string) => TYPES.some(([k]) => k === t)); return f; } catch { return blank(); } };
const fs = { f: loadF(), grp: (() => { try { return localStorage.getItem('lgrp48') || 'agent'; } catch { return 'agent'; } })(), subs: new Set<() => void>() };
const setF = (p: Partial<F>) => { fs.f = { ...fs.f, ...p }; try { localStorage.setItem('lf44', JSON.stringify(fs.f)); } catch { /* private */ } fs.subs.forEach(f => f()); };
const clearStock = () => setF(blank());
const setGrp = (g: string) => { fs.grp = g; try { localStorage.setItem('lgrp48', g); } catch { /* private */ } fs.subs.forEach(f => f()); };
function useF() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(n => n + 1); fs.subs.add(f); return () => { fs.subs.delete(f); }; }, []); return fs; }
const typeOf = (t: Raw) => { const p = String(t.ptype || ''); for (const [k, re] of TYPES) if (re.test(p)) return k; return ''; };
function keep(t: Raw, F: F) {
  if (F.type.length && !F.type.includes(typeOf(t))) return false;
  if (F.pmin || F.pmax) { const lo = +t.price_min || +t.price_max || 0, hi = +t.price_max || lo; if (!lo) return false; if (F.pmin && hi < F.pmin) return false; if (F.pmax && lo > F.pmax) return false; }
  for (const k of ['beds', 'baths', 'cars'] as const) { const n = F[k]; if (!n) continue; const v = +t[k] || 0; if (F[('x' + k) as 'xbeds'] ? v !== n : v < n) return false; }
  if (F.land && !(+t.land >= F.land)) return false;
  const kw = F.kw.trim().toLowerCase();
  if (kw) { const hay = [t.address, t.suburb, t.description, t.ptype, (t.src || {}).agent, (t.src || {}).associate].join(' ').toLowerCase(); if (!kw.split(/\s+/).every(w => hay.includes(w))) return false; }
  return true; }
const count = (F: F) => F.type.length + (F.pmin || F.pmax ? 1 : 0) + (F.beds ? 1 : 0) + (F.baths ? 1 : 0) + (F.cars ? 1 : 0) + (F.land ? 1 : 0) + (F.kw.trim() ? 1 : 0);

keepVisit('stock', { get: () => 0, set: () => {}, reset: () => setF(blank()) });
// the Filters button for the top bar; it drops the filters down under itself (HAY-112: not a pop up)
let shown: Raw[] = [];   // the homes on the Stock screen, so the drop can count what's left
export function StockFilterButton() { const s = useF(), n = count(s.f), [at, setAt] = useState<HTMLElement | null>(null);
  const narrow = useNarrow();
  if (isNext()) return <>{n > 0 && <ClearFilter onClick={clearStock} />}<button className="n-ic" aria-label={n ? `Filters, ${n} on` : 'Filters'} data-tip="Filter" aria-haspopup="dialog" onClick={e => setAt(at ? null : e.currentTarget)}><Icon name="filter" px={18} />{n > 0 && <i />}</button>{at && <FilterDrop at={at} onClose={() => setAt(null)} />}</>;
  if (narrow) return <><HeadButton icon="filter" label="Filters" count={n} onClick={setAt} />{at && <FilterDrop at={at} onClose={() => setAt(null)} />}</>;
  return <div {...stylex.props(k.fb)}>{n > 0 && <button {...stylex.props(k.hbtn)} onClick={() => setF(blank())}>Clear</button>}
    <button {...stylex.props(k.hbtn, (n > 0 || at) && k.hbtnOn)} aria-expanded={!!at} onClick={e => setAt(at ? null : e.currentTarget)} aria-label="Filters"><Icon name="filter" px={14} />Filters{n > 0 && <span {...stylex.props(k.n)}>{n}</span>}</button>
    {at && <FilterDrop at={at} onClose={() => setAt(null)} />}</div>; }

let pendingOpen: number | null = null, cameFrom: { id: number; go: () => void } | null = null;
export const openStock = (id: number, back?: () => void) => { pendingOpen = id; if (back) cameFrom = { id, go: back }; };   // search opens a listing
export function StockScreen({ store, onLead }: { store: LeadStore; onLead: (id: number, home: number) => void }) {
  const s = useF(), [open, setOpen] = useVisit<number | null>('stock/open', null, pendingOpen), [add, setAdd] = useState(false), [, tick] = useState(0);
  useEffect(() => { pendingOpen = null; }, []);
  useEffect(() => { const a = () => setAdd(true); addEventListener('v2addlisting', a); return () => removeEventListener('v2addlisting', a); }, []);
  const listings: Raw[] = shown = isDemo() ? demoListings() : store.listings, leads: Raw[] = isDemo() ? demoData.buyers : store.all();
  const first = listings.map(t => String(firstSeen(t) || '').slice(0, 10)).filter(Boolean).sort()[0] || '';
  const dom = (t: Raw) => { const d = days(t); if (d == null) return ''; if (d === 0) return 'Listed today'; const plus = first && String(firstSeen(t)).slice(0, 10) === first && !isDemo() ? '+' : ''; return `${d}${plus} day${d === 1 && !plus ? '' : 's'} on market`; };
  const reject = async (l: Raw, t: Raw) => { const prev = l.buy || {}, buy = { ...prev, no: [...new Set([...(prev.no || []), +t.id])] }; l.buy = buy; tick(n => n + 1);
    try { if (!isDemo()) await send('save_lead', { id: l.id, lead: { buy } }); }
    catch (e) { l.buy = prev; tick(n => n + 1); return toast("Couldn't save that. " + (e as Error).message); }
    toast(`${l.name || 'They'} removed from this home`, { label: 'Undo', run: () => { l.buy = prev; tick(n => n + 1); if (!isDemo()) send('save_lead', { id: l.id, lead: { buy: prev } }).catch(() => {}); } }); };
  // Back from a home opened off a person goes back to them
  const leave = () => { const c = cameFrom; cameFrom = null; if (c && c.id === open) c.go(); else setOpen(null); };
  const pipe = usePipe(), t = open != null ? listings.find(x => x.id === open) : null, was = useRef<number | null>(null);
  useLayoutEffect(() => { if (open == null && was.current != null) cameBack(['stock-' + was.current]); was.current = open; }, [open]);
  useEffect(() => { const b = leave; addEventListener('v2stockback', b); return () => removeEventListener('v2stockback', b); });
  const sheet = add && <ListingSheet onClose={() => setAdd(false)} onSaved={() => { setAdd(false); store.refresh(); }} />, [shot, setShot] = useState<number | null>(null);
  if (isNext()) { const home = (x: Raw): HomeD => { const w = who(x); return { t: x, by: buyersFor(x, leads), days: dom(x).replace(' on market', ''), photos: photos(x), under: underOffer(x), agent: w.a, assoc: w.s }; };
    const ts = listings.filter(x => keep(x, s.f)), gs = s.grp === 'agent' ? grouped(ts).map(g => ({ name: groupOf(home(g.ts[0])), rows: [...g.ts].sort(newest).map(home) })) : [{ name: '', rows: [...ts].sort(newest).map(home) }], flat = gs.flatMap(g => g.rows);
    if (t) { const h = flat.find(x => x.t.id === t.id) || home(t), i = about(t), first = firstSeen(t);
      return <><StockHome h={h} order={flat.some(x => x.t.id === t.id) ? flat : [h, ...flat]} owner={ownerOf(t, pipe, leads)} onOpen={setOpen} onBack={leave} onLead={id => onLead(id, +t.id)} onReject={l => reject(l, t)} onPhoto={setShot}
        info={{ opens: opens(t).map((o: Raw) => o.txt), agents: i.ags, head: i.head, body: i.body, facts: ([['Type', ltype(t.ptype)], ['On market', [h.days, first && `since ${new Date(first).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'Australia/Sydney' })}`].filter(Boolean).join(', ')], ['Land price', i.mid && t.land ? '$' + Math.round(i.mid / t.land).toLocaleString('en-AU') + ' per m²' : '']] as [string, string][]).filter(x => x[1]) }} />
        {shot != null && <Viewer ps={photos(t)} i={shot} onClose={() => setShot(null)} />}{sheet}</>; }
    return <>{!listings.length ? <Empty line="No properties yet" action="Add a property" onClick={() => setAdd(true)} /> : !ts.length ? <Empty line="No homes match" action="Clear filters" onClick={() => setF(blank())} /> : <StockList homes={gs} onOpen={setOpen} />}{sheet}</>; }
  const page = t && <Page t={t} by={buyersFor(t, leads)} dom={dom(t)} onBack={() => setOpen(null)} onLead={id => onLead(id, +t.id)} onReject={l => reject(l, t)} />, narrow = useNarrow();
  const body = t && !narrow ? page : !listings.length ? <Empty line="No properties yet" action="Add a property" onClick={() => setAdd(true)} />
    : <List ts={listings.filter(x => keep(x, s.f))} grp={s.grp} leads={leads} dom={dom} onOpen={setOpen} onClear={() => setF(blank())} />;
  return <>{body}{narrow && page}{sheet}</>;
}

// the homes by listing agent and associate; the ones with nobody on them last
const grouped = (ts: Raw[]) => { const m = new Map<string, { a: string; s: string; ts: Raw[] }>(); for (const t of ts) { const w = who(t), key = w.a + '\u0001' + w.s; if (!m.has(key)) m.set(key, { ...w, ts: [] }); m.get(key)!.ts.push(t); }
  return [...m.values()].sort((x, y) => (+!x.a - +!y.a) || x.a.localeCompare(y.a) || (+!x.s - +!y.s) || x.s.localeCompare(y.s)); };
// the words, the agents and the middle of the price, worked out once for both looks
const about = (t: Raw) => { const s = t.src || {}, ds = String(t.description || '').trim(), ln = ds.split(/\n+/), fh = String(s.heading || '').trim();
  const head = fh || (ln.length > 1 && ln[0].length <= 90 ? ln[0] : ''), body = !fh && head ? ln.slice(1).join('\n') : fh && ln[0].trim().toLowerCase() === fh.toLowerCase() ? ln.slice(1).join('\n') : ds;
  const ags: Raw[] = (Array.isArray(s.agents) && s.agents.length ? s.agents : [s.agent && { name: s.agent, role: 'Listing agent' }, s.associate && { name: s.associate, role: 'Associate' }]).filter(Boolean);
  return { head, body, ags, mid: t.price_min != null && t.price_max != null ? (t.price_min + t.price_max) / 2 : t.price_min ?? t.price_max }; };

function List({ ts, grp, leads, dom, onOpen, onClear }: { ts: Raw[]; grp: string; leads: Raw[]; dom: (t: Raw) => string; onOpen: (id: number) => void; onClear: () => void }) {
  const narrow = useNarrow(), kept = useKept('stock');
  if (!ts.length) return <Empty line="No homes match" action="Clear filters" onClick={onClear} />;
  const row = (t: Raw, grouped: boolean) => { const by = buyersFor(t, leads), top = by.filter(x => x.m.tier === 1).length, w = who(t), ph = photos(t)[0];
    const meta = (grouped ? [dom(t)] : [w.a, w.s, dom(t)]).filter(Boolean).join(' · ');
    const pill = <Tag kind={top ? 'own' : 'plain'}>{top ? `${top} buyer${top > 1 ? 's' : ''} to call` : by.length ? `${by.length} nearby` : 'No buyers'}</Tag>;
    if (narrow) { const line = listingLine(t), pr = priceShown(t);
      return <PRow key={t.id} name={`${t.address}${t.suburb ? `, ${t.suburb}` : ''}`} photo={ph} right={pr} sub={line.startsWith(pr) ? line.slice(pr.length).replace(/^\s*·\s*/, '') : line} onClick={() => onOpen(t.id)}
        end={<Dots items={[...(underOffer(t) ? [{ kind: 'seller' as const, label: 'Under offer' }] : []), { kind: top ? 'own' as const : 'plain' as const, label: top ? `${top} buyer${top > 1 ? 's' : ''}` : by.length ? `${by.length} nearby` : 'No buyers' }]} />} />; }
    return <button key={t.id} data-back={'stock-' + t.id} {...stylex.props(k.row)} onClick={() => onOpen(t.id)}>
      {ph && <img src={ph} alt="" loading="lazy" {...stylex.props(k.thumb)} onError={e => e.currentTarget.remove()} />}
      <span {...stylex.props(k.tx)}><span {...stylex.props(k.addr)}><b {...stylex.props(k.ell)}>{t.address}{t.suburb ? `, ${t.suburb}` : ''}</b>{underOffer(t) && <span {...stylex.props(k.deskOnly)}><Tag kind="seller">Under offer</Tag></span>}</span>
        <span {...stylex.props(k.dim, k.ell)}>{listingLine(t)}{meta && <span {...stylex.props(k.meta, k.deskOnlyIn)}> · {meta}</span>}</span>
        {/* 14 Dec, phones hide instead of squeeze: the pills drop to their own line under the facts, like the tags on Leads */}
        <span {...stylex.props(k.phoneTags)}>{pill}{underOffer(t) && <Tag kind="seller">Under offer</Tag>}</span></span>
      {/* 14 Dec: the same pill as the tags on Leads; a green dot when there are buyers to call */}<span {...stylex.props(k.deskOnly)}>{pill}</span><Icon name="chev" /></button>; };
  if (grp !== 'agent') return <div ref={kept} {...stylex.props(k.list, narrow && k.listN)}>{[...ts].sort(newest).map(t => row(t, false))}</div>;
  const gs = grouped(ts);
  if (narrow) return <div ref={kept} {...stylex.props(k.list, k.listN)}>{gs.map(g => <div key={g.a + g.s}><PGroup name={g.a || 'No agent yet'} sub={g.s || (g.a ? 'No associate' : undefined)} />{g.ts.sort(newest).map(t => row(t, true))}</div>)}</div>;
  return <div ref={kept} {...stylex.props(k.list)}>{gs.map(g => <div key={g.a + g.s} {...stylex.props(k.grp)}><div {...stylex.props(k.gh)}><b>{g.a || 'No agent yet'}</b>{g.s ? <span {...stylex.props(k.dim)}>{g.s}</span> : g.a ? <span {...stylex.props(k.dim3)}>No associate</span> : null}<span {...stylex.props(k.grow)} /><span {...stylex.props(k.dim)}>{g.ts.length}</span></div>
    {g.ts.sort(newest).map(t => row(t, true))}</div>)}</div>;
}

// open homes from the Dignam listing, "Tue 9 Dec, 5:15pm to 5:45pm"
const tmOf = (x: string) => { const m = String(x || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); return { d, t: d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase() }; };
const opens = (t: Raw) => ((t.src || {}).opens || []).map((o: Raw) => { const a = tmOf(o.from), b = tmOf(o.to); if (!a) return null; return { past: a.d < new Date(Date.now() - 3 * 36e5), txt: a.d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + a.t + (b ? ' to ' + b.t : '') }; }).filter((o: Raw | null) => o && !o.past);
const why = (l: Raw) => { const b = l.buy || {}, sub = (b.suburbs || []).slice(0, 2).join(', ') + ((b.suburbs || []).length > 2 ? ` +${b.suburbs.length - 2}` : '');
  return [b.max ? 'Up to ' + money(b.max) : b.min ? 'From ' + money(b.min) : '', b.beds ? b.beds + '+ bed' : '', sub].filter(Boolean).join(' · '); };

function Page({ t, by, dom, onBack, onLead, onReject }: { t: Raw; by: Buyer[]; dom: string; onBack: () => void; onLead: (id: number) => void; onReject: (l: Raw) => void }) {
  const near = by.filter(x => x.m.tier === 1), far = by.filter(x => x.m.tier !== 1), [farOpen, setFarOpen] = useState<boolean | null>(null), [more, setMore] = useState(false), [view, setView] = useState<number | null>(null), [side, setSide] = useState<'who' | 'about'>('who');
  const showFar = farOpen ?? !near.length, narrow = useNarrow();
  useLayer(narrow && view != null, () => setView(null));
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !narrow && view == null && !document.querySelector('[role=dialog]:not(.toast)')) onBack(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  const ps = photos(t), op = opens(t), { head, body, ags, mid } = about(t), fsn = firstSeen(t);
  const spec = ([['house', 'Property type', ltype(t.ptype)], ['land', 'Land area', t.land ? Math.round(t.land).toLocaleString('en-AU') + ' m²' : ''], ['chart', 'Price per m² of land', mid && t.land ? '$' + Math.round(mid / t.land).toLocaleString('en-AU') : ''],
    ['clock', 'On the market', dom.replace(' on market', '')], ['cal', 'First listed', fsn ? new Date(fsn).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }) : ''], ['users', 'Leads who match', String(by.length)]] as [string, string, string][]).filter(x => x[2]);
  const fact = (ic: string, v: unknown, l: string) => v == null || v === '' ? null : <span key={l} data-tip={l} {...stylex.props(k.fact)}><Icon name={ic} px={16} /><b>{String(v)}</b></span>;
  const img = (u: string, i: number, big?: boolean) => <button key={i} {...stylex.props(k.gi, big && k.giBig)} onClick={() => setView(i)} aria-label={`Photo ${i + 1} of ${ps.length}`}><img src={u} alt="" loading={i ? 'lazy' : undefined} {...stylex.props(k.img)} /></button>;
  const gallery = <>
        {ps.length ? <div {...stylex.props(k.ga, ps.length < 3 && k.gaOne)}>{img(ps[0], 0, ps.length >= 3)}{ps.length >= 3 && img(ps[1], 1)}{ps.length >= 3 && img(ps[2], 2)}
          {ps.length > 1 && <button {...stylex.props(k.all)} onClick={() => setView(0)}><Icon name="eye" px={14} />All {ps.length} photos</button>}</div>
          : <div {...stylex.props(k.ga, k.gaOne)}><div {...stylex.props(k.gi, k.none)}><Icon name="house" px={36} /></div></div>}
  </>, price = <>
        <div {...stylex.props(k.pr)}><span {...stylex.props(k.price)}>{priceShown(t)}</span><span {...stylex.props(k.facts)}>{fact('bed', t.beds, 'Bedrooms')}{fact('bath', t.baths, 'Bathrooms')}{fact('car', t.cars, 'Parking')}{fact('land', t.land ? Math.round(t.land) + ' m²' : null, 'Land')}</span>
          <span {...stylex.props(k.ty)}>{[ltype(t.ptype), dom].filter(Boolean).join(' · ')}</span>
          {underOffer(t) && <div {...stylex.props(k.strip, k.stripUo)}><Icon name="tag" /><b>Under offer</b></div>}
          {op.length > 0 && <div {...stylex.props(k.strip)}><Icon name="cal" /><b>Open home</b>{op.map((o: Raw) => <span key={o.txt}>{o.txt}</span>)}</div>}</div>
  </>, words = <>
        {(head || body) && <div {...stylex.props(k.sec)}>{head && <h3 {...stylex.props(k.h3)}>{head}</h3>}{body && <p {...stylex.props(k.ds, body.length > 420 && !more && k.clamp)}>{body}</p>}
          {body.length > 420 && <button {...stylex.props(k.more)} onClick={() => setMore(!more)}>{more ? 'Read less' : 'Read more'}</button>}</div>}
  </>, specs = <>
        {spec.length > 0 && <div {...stylex.props(k.sec)}><h4 {...stylex.props(k.h4)}>Specifications</h4><div {...stylex.props(k.spec)}>{spec.map(([ic, key, v]) => <div key={key} {...stylex.props(k.sp)}><span {...stylex.props(k.spT)}><Icon name={ic} /></span><span {...stylex.props(k.min)}><span {...stylex.props(k.dim3, k.block, k.ell)}>{key}</span><b {...stylex.props(k.block, k.ell)}>{v}</b></span></div>)}</div></div>}
  </>, agents = <>
        {ags.length > 0 && <div {...stylex.props(k.sec)}><h4 {...stylex.props(k.h4)}>Agents</h4><div {...stylex.props(k.ags)}>{ags.map(a => <div key={a.name} {...stylex.props(k.ag)}><span {...stylex.props(k.agP)}>{ini(a.name)}{a.photo && <img src={a.photo} alt="" loading="lazy" {...stylex.props(k.agImg)} onError={e => e.currentTarget.remove()} />}</span><span><b {...stylex.props(k.block)}>{a.name}</b><span {...stylex.props(k.dim3)}>{a.role || a.position || ''}</span></span></div>)}</div></div>}
  </>, farBar = (shut: boolean) => // 26 Dec (HAY-153): a heading like People who match, not a grey band that the list squeezed thinner when open
    <button {...stylex.props(k.fh)} aria-expanded={!shut} onClick={() => setFarOpen(shut)}><h3 {...stylex.props(k.h3)}>Other areas</h3><span {...stylex.props(k.dim3)}>{far.length}</span><span {...stylex.props(k.fhc, shut && k.fhcShut)}><Icon name="down" px={16} /></span></button>,
  match = <>
        <div {...stylex.props(k.mh)}><h3 {...stylex.props(k.h3)}>People who match</h3>{!narrow && <span {...stylex.props(k.dim3)}>{by.length}</span>}</div>
        {by.length ? <><div ref={flow} {...stylex.props(k.ml)}>{[...near, ...(showFar ? far : [])].map(({ l, m }, i) => { const w = why(l), chk = m.unknown.length ? 'Check ' + m.unknown.join(', ') : '';
            return <Fragment key={l.id}>{far.length > 0 && i === near.length && farBar(false)}<div {...stylex.props(k.p)}><button {...stylex.props(k.pn)} onClick={() => onLead(l.id)}><span {...stylex.props(k.pi)}>{ini(l.name || '?')}</span><span {...stylex.props(k.pt)}><b {...stylex.props(k.ell, k.block)}>{l.name || 'No name'}</b><span {...stylex.props(k.dim, k.ell, k.block)}>{w || fmtPh(l.phone || '') || 'No phone'}</span>{chk && <span {...stylex.props(k.chk)}>{chk}</span>}</span></button>
              <span {...stylex.props(k.acts)}><button {...stylex.props(k.pa, k.x)} onClick={() => onReject(l)} aria-label={`Remove ${l.name} from this home`} data-tip="Not a match for them"><Icon name="x" px={16} /></button>
              {l.phone && <a {...stylex.props(k.pa, k.text)} href={smsLink(l.phone, pitch(l, t))} aria-label={'Text ' + l.name} data-tip="Text them this home"><Icon name="msg" px={16} /></a>}
              {l.phone && <a {...stylex.props(k.pa, k.call)} href={'tel:' + telOf(l.phone)} aria-label={'Call ' + l.name} data-tip="Call"><Icon name="phone" px={16} /></a>}</span></div></Fragment>; })}
          {far.length > 0 && !showFar && farBar(true)}</div>
          <details {...stylex.props(k.txd)}><summary {...stylex.props(k.sum)}><Icon name="msg" px={14} />What the text says</summary><p {...stylex.props(k.txp)}>{pitch(by[0].l, t)}</p></details></>
          : <span {...stylex.props(k.dim3)}>Nobody matches this home yet</span>}
  </>;
  // phones: the photo, the price, then who to call about it, before the reading
  if (narrow) return <><PhonePage label="Home for sale" title={[t.address, t.suburb].filter(Boolean).join(', ')} onBack={onBack}><div {...stylex.props(k.shotN)}>{gallery}</div><div {...stylex.props(k.pageN)}>{price}<div {...stylex.props(k.tabsN)}><Tabs label="This home" at={side} onPick={setSide} items={[{ v: 'who', label: 'Buyers' }, { v: 'about', label: 'Details' }]} /></div>{side === 'who' ? <div {...stylex.props(k.sec)}>{match}</div> : <>{specs}{agents}{words}</>}</div></PhonePage>
    {view != null && <Viewer ps={ps} i={view} onClose={() => setView(null)} />}</>;
  return <div {...stylex.props(k.page)}>
    <div {...stylex.props(k.tb)}><h2 {...stylex.props(k.h1, k.min)}><Back onClick={onBack} label={'Back to stock: ' + t.address} sub={t.suburb}>{t.address}</Back></h2></div>
    <div {...stylex.props(k.bd)}>
      <div {...stylex.props(k.left)}>{gallery}{price}{words}{specs}{agents}</div>
      <div {...stylex.props(k.right)}>{match}</div>
    </div>
    {view != null && <Viewer ps={ps} i={view} onClose={() => setView(null)} />}
  </div>;
}

function Viewer({ ps, i, onClose }: { ps: string[]; i: number; onClose: () => void }) {
  const [n, setN] = useState(i), go = (d: number) => setN(x => (x + d + ps.length) % ps.length);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); });
  let x0: number | null = null;
  return <div ref={out.page} role="dialog" aria-label="Photos" {...stylex.props(k.vw, mo.shade)} onClick={e => { if (e.target === e.currentTarget) onClose(); }} onTouchStart={e => { x0 = e.touches[0].clientX; }} onTouchEnd={e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); x0 = null; }}>
    <div {...stylex.props(k.vt)}><span>{n + 1} / {ps.length}</span><button {...stylex.props(k.vb)} onClick={onClose} aria-label="Close"><Icon name="x" px={16} /></button></div>
    <button {...stylex.props(k.vb, k.vp, k.vl)} onClick={() => go(-1)} aria-label="Previous photo"><Icon name="back" px={16} /></button><img src={ps[n]} alt="" {...stylex.props(k.vimg)} /><button {...stylex.props(k.vb, k.vp, k.vr)} onClick={() => go(1)} aria-label="Next photo"><Icon name="chev" px={16} /></button>
    <div {...stylex.props(k.vs)}>{ps.map((u, j) => <button key={j} {...stylex.props(k.vsb, j === n && k.vsOn)} onClick={() => setN(j)}><img src={u} alt="" loading="lazy" {...stylex.props(k.img)} /></button>)}</div></div>;
}

// Filters (js/55) as a drop under the button (HAY-112): an icon in front of each row instead of a word; the list behind
// updates as you tap. Sort, type, price, then beds, baths, cars and land, then words.
const NUMS = [1, 2, 3, 4, 5];
function FilterDrop({ at, onClose }: { at: HTMLElement; onClose: () => void }) {
  const s = useF(), F = s.f, n = shown.filter(t => keep(t, F)).length, on = count(F) > 0;
  const line = (icon: string, label: string, body: ReactNode) => <div {...stylex.props(k.dl)} role="group" aria-label={label}><span {...stylex.props(k.dt)} data-tip={label}><Icon name={icon} px={16} /></span>{body}</div>;
  const pick = (icon: string, label: string, value: string, opts: [string, string][], set: (v: string) => void) =>
    <label key={label} {...stylex.props(k.pk)} data-tip={label}><Icon name={icon} px={14} /><select aria-label={label} {...stylex.props(k.ps)} value={value} onChange={e => set(e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  const num = (key: 'beds' | 'baths' | 'cars', icon: string, label: string) => pick(icon, label, F[key] ? (F[('x' + key) as 'xbeds'] ? 'x' : 'm') + F[key] : '0',
    [['0', 'Any'], ...NUMS.map(v => ['m' + v, v + '+'] as [string, string]), ...NUMS.map(v => ['x' + v, v + ' only'] as [string, string])], v => setF({ [key]: +v.slice(1) || 0, ['x' + key]: v[0] === 'x' } as Partial<F>));
  const prices = (none: string) => [['0', none], ...PRICES.map(v => [String(v), money(v)] as [string, string])] as [string, string][];
  if (isNext()) { const sel = (label: string, value: string, o: [string, string][], set: (v: string) => void) => <Sel key={label} aria-label={label} value={value === '0' ? '' : value} onChange={e => set(e.target.value || '0')}>{o.map(([v, l]) => <option key={v} value={v === '0' ? '' : v}>{l}</option>)}</Sel>;
    const size = (key: 'beds' | 'baths' | 'cars', label: string) => sel(label, F[key] ? (F[('x' + key) as 'xbeds'] ? 'x' : 'm') + F[key] : '0', [['0', 'Any'], ...NUMS.map(v => ['m' + v, v + '+'] as [string, string]), ...NUMS.map(v => ['x' + v, v + ' only'] as [string, string])], v => setF({ [key]: +v.slice(1) || 0, ['x' + key]: v[0] === 'x' } as Partial<F>));
    return <Pop at={at} onClose={onClose} label="Filters" w={440}><div className="np-in">
      <Seg label="Sort" items={[['agent', 'By agent'], ['new', 'Newest']] as [string, string][]} on={s.grp} pick={v => setGrp(v)} />
      <div className="np-s" role="group" aria-label="Type">{TYPES.map(([v]) => <button key={v} type="button" aria-pressed={F.type.includes(v)} onClick={() => { const a = F.type.includes(v) ? F.type.filter(x => x !== v) : [...F.type, v]; setF({ type: a.length === TYPES.length ? [] : a }); }}>{v}</button>)}</div>
      <Two>{sel('Min price', String(F.pmin), prices('Any'), v => setF({ pmin: +v, pmax: F.pmax && +v > F.pmax ? 0 : F.pmax }))}{sel('Max price', String(F.pmax), prices('Any'), v => setF({ pmax: +v, pmin: F.pmin && +v && +v < F.pmin ? 0 : F.pmin }))}
        {size('beds', 'Beds')}{size('baths', 'Baths')}{size('cars', 'Parking')}{sel('Land', String(F.land), LANDS.map(v => [String(v), v ? v + '+ m²' : 'Any'] as [string, string]), v => setF({ land: +v }))}</Two>
      <In aria-label="Keywords" placeholder="Street, waterfront, agent" value={F.kw} onChange={e => setF({ kw: e.target.value })} autoComplete="off" />
      <Foot>{on && <B k="no" onClick={() => setF(blank())}>Clear all</B>}<B onClick={onClose}>{n ? `${n} home${n === 1 ? '' : 's'}` : 'No homes match'}</B></Foot></div></Pop>; }
  return <Pop at={at} onClose={onClose} label="Filters" w={380}>
    {line('sort', 'Sort', <div {...stylex.props(k.seg, k.grow)}>{[['agent', 'Agent'], ['new', 'Newest']].map(([v, l]) => <button key={v} aria-pressed={s.grp === v} {...stylex.props(k.sg, k.dsg, k.flex, s.grp === v && k.sgPick)} onClick={() => setGrp(v)}>{l}</button>)}</div>)}
    {line('house', 'Type', <div {...stylex.props(k.seg, k.grow, k.nowrap)}>{TYPES.map(([v]) => <button key={v} aria-pressed={F.type.includes(v)} {...stylex.props(k.sg, k.dsg, k.flex, F.type.includes(v) && k.sgPick)} onClick={() => { const a = F.type.includes(v) ? F.type.filter(x => x !== v) : [...F.type, v]; setF({ type: a.length === TYPES.length ? [] : a }); }}>{v}</button>)}</div>)}
    {line('trend', 'Price', <div {...stylex.props(k.seg, k.grow, k.nowrap)}>
      {pick('down', 'Min price', String(F.pmin), prices('Min'), v => setF({ pmin: +v, pmax: F.pmax && +v > F.pmax ? 0 : F.pmax }))}
      {pick('up', 'Max price', String(F.pmax), prices('Max'), v => setF({ pmax: +v, pmin: F.pmin && +v && +v < F.pmin ? 0 : F.pmin }))}</div>)}
    <div {...stylex.props(k.seg, k.nowrap)} role="group" aria-label="Size">{num('beds', 'bed', 'Beds')}{num('baths', 'bath', 'Baths')}{num('cars', 'car', 'Cars')}
      {pick('land', 'Land', String(F.land), LANDS.map(v => [String(v), v ? v + '+ m²' : 'Any'] as [string, string]), v => setF({ land: +v }))}</div>
    <label {...stylex.props(k.pk, k.kwb)}><Icon name="search" px={14} /><input type="search" {...stylex.props(k.ps)} placeholder="Street, waterfront, agent" aria-label="Keywords" value={F.kw} onChange={e => setF({ kw: e.target.value })} autoComplete="off" /></label>
    <div {...stylex.props(k.seg, k.nowrap)}>{on && <button {...stylex.props(k.sg, k.dsg, k.flex)} onClick={() => setF(blank())}>Clear all</button>}
      <button {...stylex.props(k.sg, k.dsg, k.flex, n ? k.sgOn : null)} onClick={onClose}>{n ? `${n} home${n === 1 ? '' : 's'}` : 'No homes match'}</button></div>
  </Pop>;
}

// Add a Dignam listing (index.html openListing, saveListing)
function ListingSheet({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [v, setV] = useState<Raw>({ address: '', suburb: '', price_text: '', price_min: '', price_max: '', ptype: '', beds: '', baths: '', cars: '', land: '', url: '', description: '' }), [busy, setBusy] = useState(false), [bad, setBad] = useState(false);
  const f = (key: string, ph: string, mode?: 'decimal' | 'numeric' | 'url') => <In key={key} bad={bad && key === 'address'} {...stylex.props(k.sel, bad && key === 'address' && k.bad)} placeholder={ph} aria-label={ph} inputMode={mode} autoComplete="off" value={v[key]} onChange={e => { setBad(false); setV(x => ({ ...x, [key]: e.target.value })); }} />;
  const save = async () => { const g = (key: string) => String(v[key] || '').trim();
    const listing: Raw = { address: g('address'), suburb: g('suburb') || null, price_text: g('price_text') || null, price_min: parseMoney(g('price_min')), price_max: parseMoney(g('price_max')), ptype: g('ptype') || null,
      beds: +g('beds') || null, baths: +g('baths') || null, cars: +g('cars') || null, land: +g('land') || null, url: g('url') || null, description: g('description') || null };
    if (listing.price_min && !listing.price_max) listing.price_max = listing.price_min;
    if (!listing.address) { setBad(true); toBox('Address'); return toast('Add the address first'); }
    setBusy(true); try { if (isDemo()) demoListings().push({ ...listing, id: Date.now(), ago: 0 }); else await send('save_listing', { id: null, listing }); } catch (e) { setBusy(false); return toast((e as Error).message); }
    toast('Listing saved'); onSaved(); };
  return <Sheet title="Add a Dignam listing" onClose={onClose}>
    <Two {...stylex.props(k.g2)}>{f('address', 'Address')}{f('suburb', 'Suburb')}</Two>
    <Two n={3} {...stylex.props(k.g3)}>{f('price_text', 'Price as shown')}{f('price_min', 'Price from', 'decimal')}{f('price_max', 'Price to', 'decimal')}</Two>
    <Two n={3} {...stylex.props(k.g5)}><Sel aria-label="Type" {...stylex.props(k.sel)} value={v.ptype} onChange={e => setV(x => ({ ...x, ptype: e.target.value }))}>{['', 'House', 'Apartment', 'Townhouse', 'Villa', 'Land'].map(o => <option key={o} value={o}>{o || 'Type'}</option>)}</Sel>
      {f('beds', 'Beds', 'numeric')}{f('baths', 'Baths', 'numeric')}{f('cars', 'Parking', 'numeric')}{f('land', 'Land m²', 'numeric')}</Two>
    <Two n={1} {...stylex.props(k.g1)}>{f('url', 'Link', 'url')}</Two>
    <Area {...stylex.props(k.sel, k.ta)} placeholder="Description" aria-label="Description" value={v.description} onChange={e => setV(x => ({ ...x, description: e.target.value }))} />
    <Foot {...stylex.props(k.seg)}><B k="no" {...stylex.props(k.sg, k.flex)} onClick={onClose}>Cancel</B><B k="go" disabled={busy} {...stylex.props(k.sg, k.flex, k.sgOn)} onClick={save}>Save listing</B></Foot></Sheet>;
}

const k = stylex.create({
  list: { display: 'flex', flexDirection: 'column', gap: '2px', height: '100%', overflowY: 'auto' },
  listN: { gap: 0 }, shotN: { flexShrink: 0 }, tabsN: { marginInline: '-16px' }, pageN: { display: 'flex', flexDirection: 'column', gap: space.s6, paddingInline: space.s5, paddingTop: space.s5, paddingBottom: 'calc(24px + env(safe-area-inset-bottom))', flexShrink: 0 },
  grp: { display: 'flex', flexDirection: 'column', gap: '2px' },
  gh: { display: 'flex', alignItems: 'center', gap: space.s3, height: '34px', paddingInline: space.s5, backgroundColor: color.raised, fontSize: size.sm, flexShrink: 0 },
  row: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '64px', paddingInline: space.s5, paddingBlock: { default: 0, '@media (max-width: 599px)': space.s3 }, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  thumb: { width: '48px', height: '48px', objectFit: 'cover', flexShrink: 0 },
  tx: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0, flexGrow: 1 },
  addr: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0, fontSize: size.md },
  uo: { flexShrink: 0, paddingInline: space.s2, height: '20px', display: 'inline-flex', alignItems: 'center', backgroundColor: color.later, color: color.laterText, fontSize: size.xs, fontWeight: 600 },
  meta: { color: color.text3 },
  deskOnly: { display: { default: 'inline-flex', '@media (max-width: 599px)': 'none' }, flexShrink: 0 },
  deskOnlyIn: { display: { default: 'inline', '@media (max-width: 599px)': 'none' } },
  phoneTags: { display: { default: 'none', '@media (max-width: 599px)': 'flex' }, gap: space.s1, marginTop: '4px', flexWrap: 'wrap' },
  mt: { flexShrink: 0, height: '28px', paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', fontSize: size.sm, fontWeight: 600 },
  // 13 Dec: no olive fill. Green text on the same chip as 'nearby', so the count reads without a block of colour.
  mtOn: { backgroundColor: color.raised2, color: color.winText }, mtOff: { backgroundColor: color.raised2, color: color.text2 },
  dim: { color: color.text2, fontSize: size.sm }, dim3: { color: color.text3, fontSize: size.sm },
  ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }, block: { display: 'block' }, min: { minWidth: 0 }, grow: { flexGrow: 1 },
  fb: { display: 'flex', gap: '2px' },
  hbtn: { height: '32px', paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  hbtnOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.selectedText },
  n: { minWidth: '18px', height: '18px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour, fontSize: size.xs, fontWeight: 600 },
  // HAY-152: a 2px seam of page colour under the top bar, the same seam as between the photo side and People who match
  page: { display: 'flex', flexDirection: 'column', gap: '2px', height: '100%', minHeight: 0 },
  tb: { display: 'flex', alignItems: 'center', gap: space.s4, height: '56px', paddingInline: space.s5, flexShrink: 0, backgroundColor: color.surface },
  h1: { margin: 0, fontSize: size.xl, fontWeight: 600 },
  bd: { flexGrow: 1, minHeight: 0, overflowY: { default: null, '@media (max-width: 700px)': 'auto' }, display: 'grid', gridTemplateColumns: { default: 'minmax(0,1.5fr) minmax(330px,1fr)', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: '2px' },
  left: { display: 'flex', flexDirection: 'column', gap: space.s5, padding: space.s5, overflowY: 'auto', minWidth: 0 },
  right: { display: 'flex', flexDirection: 'column', gap: space.s3, padding: space.s5, backgroundColor: color.surface, minWidth: 0, minHeight: 0 },
  ga: { position: 'relative', flexShrink: 0, display: 'grid', gridTemplateColumns: '2fr 1fr', gridTemplateRows: '1fr 1fr', gap: '2px', aspectRatio: '16 / 8', maxHeight: '460px' },
  gaOne: { gridTemplateColumns: '1fr', gridTemplateRows: '1fr', aspectRatio: '16 / 9' },
  gi: { position: 'relative', padding: 0, borderWidth: 0, backgroundColor: color.surface, overflow: 'hidden', cursor: 'zoom-in', display: 'grid', placeItems: 'center', color: color.text3 },
  giBig: { gridRow: '1 / 3' }, none: { cursor: 'default' },
  img: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
  all: { position: 'absolute', right: space.s3, bottom: space.s3, height: '32px', paddingInline: space.s3, display: 'flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: color.shade, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  pr: { display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: space.s2 },
  price: { fontSize: size.xl, fontWeight: 600 },
  facts: { display: 'flex', gap: space.s5 },
  fact: { display: 'flex', alignItems: 'center', gap: space.s2, color: color.text2 },
  ty: { gridColumn: '1 / -1', color: color.text3, fontSize: size.sm },
  strip: { gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: space.s3, marginTop: space.s2, padding: space.s3, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.winText}`, fontSize: size.sm, color: color.text2 },
  stripUo: { boxShadow: `inset 3px 0 0 ${color.laterText}`, color: color.laterText },
  sec: { display: 'flex', flexDirection: 'column', gap: space.s3 },
  h3: { margin: 0, fontSize: size.md, fontWeight: 600 }, h4: { margin: 0, fontSize: size.md, fontWeight: 600 },
  ds: { margin: 0, fontSize: size.md, lineHeight: 1.6, color: color.text2, whiteSpace: 'pre-line', maxWidth: '75ch' },
  clamp: { display: '-webkit-box', WebkitLineClamp: 7, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  more: { alignSelf: 'flex-start', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.accentText, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  spec: { display: 'grid', gridTemplateColumns: { default: 'repeat(auto-fill, minmax(190px, 1fr))', '@media (max-width: 700px)': 'repeat(2, minmax(0, 1fr))' }, gap: '2px' },
  sp: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface },
  spT: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.accentText, flexShrink: 0 },
  ags: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: space.s3 },
  ag: { display: 'flex', alignItems: 'center', gap: space.s3 },
  agP: { position: 'relative', width: '56px', height: '56px', display: 'grid', placeItems: 'center', overflow: 'hidden', backgroundColor: color.surface, color: color.accentText, fontWeight: 600, flexShrink: 0 },
  agImg: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 15%' },
  mh: { display: 'flex', alignItems: 'baseline', gap: space.s3 },
  // the scroll bar runs down the panel's edge, in the gap right of the call buttons, never over them (HAY-153)
  ml: { flexGrow: 1, minHeight: 0, overflowY: { default: 'auto', '@media (max-width: 700px)': 'visible' }, display: 'flex', flexDirection: 'column', marginRight: { default: `calc(-1 * ${space.s5})`, '@media (max-width: 700px)': 0 }, paddingRight: { default: space.s5, '@media (max-width: 700px)': 0 }, scrollbarGutter: 'stable', scrollbarWidth: 'thin' },
  fh: { display: 'flex', alignItems: 'baseline', gap: space.s3, flexShrink: 0, width: '100%', minHeight: '44px', paddingTop: space.s6, paddingBottom: space.s3, paddingInline: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  fhc: { marginLeft: 'auto', alignSelf: 'center', display: 'flex', color: { default: color.text3, ':hover': color.text1 } }, fhcShut: { transform: 'rotate(-90deg)' },
  // 13 Dec: flat rows with a hairline, an initials tile, and small icon tiles (not full height blocks). Not a match left, call right.
  p: { display: 'flex', alignItems: 'center', flexShrink: 0, gap: space.s3, minHeight: { default: '60px', '@media (max-width: 700px)': '68px' }, paddingBlock: space.s2, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  pn: { flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s3, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  pi: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', backgroundColor: { default: color.accentSoft, '@media (max-width: 700px)': color.surface }, color: { default: color.selectedText, '@media (max-width: 700px)': color.text2 }, fontSize: size.sm, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, flexShrink: 0 },
  pt: { minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1px' },
  acts: { display: 'flex', gap: { default: space.s2, '@media (max-width: 700px)': '2px' }, flexShrink: 0 },
  chk: { fontSize: size.xs, fontWeight: 600, color: color.laterText },
  pa: { width: { default: '36px', '@media (max-width: 700px)': '44px' }, height: { default: '36px', '@media (max-width: 700px)': '44px' }, display: 'grid', placeItems: 'center', borderWidth: 0, cursor: 'pointer', flexShrink: 0, textDecoration: 'none' },
  call: { backgroundColor: { default: color.raised, '@media (max-width: 700px)': 'transparent', ':hover': color.done }, color: { default: color.winText, ':hover': color.onColour } }, text: { backgroundColor: { default: color.raised, '@media (max-width: 700px)': 'transparent', ':hover': color.accent }, color: { default: color.accentText, ':hover': color.onColour } }, x: { backgroundColor: { default: color.raised, '@media (max-width: 700px)': 'transparent', ':hover': color.bad }, color: { default: color.text3, ':hover': color.onColour } },
  txd: { fontSize: size.sm, color: color.text2 },
  sum: { display: 'flex', alignItems: 'center', gap: space.s2, cursor: 'pointer', fontWeight: 600, listStyle: 'none' },
  txp: { margin: 0, marginTop: space.s2, padding: space.s3, backgroundColor: color.bg, lineHeight: 1.5, boxShadow: `inset 3px 0 0 ${color.accent}` },
  vw: { position: 'fixed', inset: 0, zIndex: 50, backgroundColor: color.bg, paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)', display: 'grid', gridTemplateColumns: { default: '64px 1fr 64px', '@media (max-width: 700px)': '0px 1fr 0px' }, gridTemplateRows: '52px 1fr 84px', alignItems: 'center' },
  vt: { gridColumn: '1 / -1', gridRow: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingInline: space.s5, color: color.text2, fontSize: size.sm },
  vb: { borderWidth: 0, backgroundColor: 'transparent', color: color.text1, cursor: 'pointer', width: '44px', height: '44px', display: 'grid', placeItems: 'center', padding: 0 },
  vp: { display: { default: 'grid', '@media (max-width: 700px)': 'none' }, gridRow: 2, width: '48px', height: '48px', justifySelf: 'center', backgroundColor: { default: color.raised, ':hover': color.raised2 } },
  vl: { gridColumn: 1 }, vr: { gridColumn: 3 },
  vimg: { gridColumn: 2, gridRow: 2, maxWidth: '100%', maxHeight: '100%', margin: 'auto', objectFit: 'contain', minHeight: 0 },
  vs: { gridColumn: '1 / -1', gridRow: 3, display: 'flex', gap: '4px', overflowX: 'auto', paddingInline: space.s5 },
  vsb: { position: 'relative', flexShrink: 0, width: '96px', height: '64px', padding: 0, borderWidth: 0, opacity: 0.5, cursor: 'pointer', backgroundColor: color.surface },
  vsOn: { opacity: 1, outline: `2px solid ${color.accent}`, outlineOffset: '-2px' },
  seg: { display: 'flex', gap: '2px', flexWrap: 'wrap' },
  sg: { height: '40px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  sgPick: { backgroundColor: { default: color.accent, ':hover': color.accentHover, '@media (max-width: 700px)': color.accentSoft }, color: { default: color.onColour, '@media (max-width: 700px)': color.selectedText } },
  sgOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  flex: { flex: '1 1 0' },
  // the filter drop (HAY-112): 36px rows, a dark icon tile in front, controls joined 2px apart
  dl: { display: 'flex', gap: '2px', alignItems: 'stretch' },
  dt: { width: '36px', height: { default: '36px', '@media (max-width: 700px)': '44px' }, flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.accentText },
  dsg: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, minWidth: 0, paddingInline: space.s2, ':focus-visible': { outline: `2px solid ${color.accent}`, outlineOffset: '-2px' }, ':disabled': { opacity: 0.5, cursor: 'default' } },
  nowrap: { flexWrap: 'nowrap' },
  pk: { flex: '1 1 0', minWidth: 0, height: { default: '36px', '@media (max-width: 700px)': '44px' }, display: 'flex', alignItems: 'center', gap: space.s2, paddingLeft: space.s3, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, boxShadow: { default: 'none', ':focus-within': `inset 3px 0 0 ${color.accent}` }, cursor: 'pointer' },
  ps: { flexGrow: 1, minWidth: 0, height: '100%', paddingInline: 0, paddingRight: space.s2, borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.sm, fontFamily: 'inherit', colorScheme: 'dark', cursor: 'pointer', appearance: 'none' },
  kwb: { flex: 'none', cursor: 'text' },
  sel: { flex: '1 1 0', minWidth: 0, height: '40px', paddingInline: space.s3, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', colorScheme: 'dark', boxSizing: 'border-box', width: '100%' },
  bad: { boxShadow: `inset 3px 0 0 ${color.badText}` },
  g1: { display: 'flex' },   // on its own in a column it was squashed to 18px
  ta: { flex: 'none', height: '80px', paddingBlock: space.s3, resize: 'none' },
  g2: { display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2px' }, g3: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2px' }, g5: { display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 1fr 1fr', gap: '2px' },
});
