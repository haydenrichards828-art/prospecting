// Search results (index.html runSearch, openSearchProp, searchMakeLead; js/09 addMissing7). One list, the exact home
// first, each home once: leads, people on the call list, every home in the address book, Dignam listings.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet } from '../ui/parts';
import { isDemo, send, toast, type Raw, type LeadStore } from '../live';
import { useCalls } from '../calls/store';
import { LABEL, fmtPh } from '../calls/logic';
import { openAdd } from '../ui/addperson';
import { smsLink } from '../matches';
import { AreaSheet } from '../calls/area';
import { sWords, sHay, sHit, addrQ, addrScore, addrRank, searchApi, localRes, checkBook, demoBook, type Res } from '../search/core';

const telOf = (p: string) => (String(p || '').split(/\s*[,/;]\s*/)[0] || '').replace(/[^\d+]/g, '');
const cache = new Map<string, Res>();
const whyLine = (r: Raw) => { const bits = [...(r.reasons || []).filter((x: string) => !x.startsWith('Probate notice'))];
  if (r.street_sales_12m) bits.push(`${r.street_sales_12m} street sale${r.street_sales_12m > 1 ? 's' : ''} this year`);
  if (r.no_answers && !r.today_outcome) bits.push(`${r.no_answers} missed call${r.no_answers > 1 ? 's' : ''}`); return bits.slice(0, 3).join(' · '); };

// the box in the top bar
export function SearchBox({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName || '') && !document.querySelector('[role=dialog]')) { e.preventDefault(); ref.current?.focus(); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  return <label {...stylex.props(s.box)}><Icon name="search" px={14} /><input ref={ref} type="search" placeholder="Search everything" aria-label="Search everything" autoComplete="off" value={q}
    onFocus={() => checkBook()} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { setQ(''); (e.target as HTMLInputElement).blur(); } }} {...stylex.props(s.in)} /></label>;
}

export function SearchResults({ q, store, onLead, onListing }: { q: string; store: LeadStore; onLead: (id: number) => void; onListing: (id: number) => void }) {
  const c = useCalls(), [res, setRes] = useState<Res | null>(null), [sheet, setSheet] = useState<Raw | null>(null), [err, setErr] = useState('');
  const leads: Raw[] = isDemo() ? (store.data || []).map(l => ({ id: l.id, name: l.name, phone: l.phone, address: l.address, suburb: l.suburb, status: l.stage })) : store.all();
  const listings: Raw[] = store.listings;
  useEffect(() => { const qq = q.trim(); if (!qq) return; if (isDemo()) demoBook(c.rows); setErr('');
    const key = qq.toLowerCase(); let pre = cache.get(key); if (!pre) pre = localRes(qq, leads, listings); setRes(pre);
    if (isDemo() || cache.has(key)) return;
    const t = window.setTimeout(async () => { try { const r = await searchApi(qq), loc = localRes(qq, leads, listings);
      const ids = new Set(loc.leads.map(l => l.id)), tids = new Set(loc.listings.map(t2 => t2.id));
      const full: Res = loc.props.length ? { ...loc, leads: [...loc.leads, ...(r.leads || []).filter(l => !ids.has(l.id))], listings: [...loc.listings, ...(r.listings || []).filter(t2 => !tids.has(t2.id))] } : r;
      cache.set(key, full); if (cache.size > 200) cache.delete(cache.keys().next().value!); setRes(full); } catch (e) { setErr((e as Error).message); } }, 300);
    return () => clearTimeout(t); }, [q]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (err && !res) return <div {...stylex.props(s.note)}>{err}</div>;
  if (!res) return null;
  const qq = q.trim(), words = sWords(qq), isAddr = !!addrQ(qq);
  let calls: Raw[] = [...(c.callbacks || []).map(x => ({ ...x, callback: true }) as Raw), ...(c.rows || [])].filter((r, i, a) => a.findIndex(x => x.property_id === r.property_id) === i)
    .filter(r => isAddr || sHit(words, sHay(r.owner_name, r.phone, r.street_address, r.suburb))).slice(0, isAddr ? 100000 : 15);
  let r2 = res; const AR = addrRank(qq, res, calls); let top: { c?: Raw; p?: Raw }[] = [];
  if (AR) { r2 = { ...res, props: AR.props, leads: AR.leads }; calls = AR.calls; const A = addrQ(qq)!;
    top = [...AR.calls.filter(r => addrScore(A, r.street_address, r.suburb) === 0).map(r => ({ c: r })), ...AR.props.filter(p => addrScore(A, p.street_address, p.suburb) === 0 && !AR.calls.some(x => x.property_id === p.id)).map(p => ({ p }))]; }
  const topIds = new Set(top.map(({ c: x, p }) => x ? x.property_id : p!.id)); calls = calls.filter(r => !topIds.has(r.property_id));
  const seen = new Set(topIds), seenA = new Set<string>(), akey = (a: string, sb: string) => String(a || '').toLowerCase().replace(/[^a-z0-9/]/g, '') + '|' + String(sb || '').toLowerCase().trim();
  const onceA = (a: string, sb: string) => !a || (seenA.has(akey(a, sb)) ? false : (seenA.add(akey(a, sb)), true)), once = (pid: number, a: string, sb: string) => (!pid || (seen.has(pid) ? false : (seen.add(pid), true))) && onceA(a, sb);
  top.forEach(({ c: x, p }) => x ? onceA(x.street_address, x.suburb) : onceA(p!.street_address, p!.suburb));
  type Row = { k: string; title: string; sub: string; tag?: string; phone?: string; go: () => void };
  const callRow = (r: Raw): Row => ({ k: 'c' + r.property_id, title: r.owner_name || 'Owner unknown', sub: [r.street_address, r.suburb, r.today_outcome ? LABEL[r.today_outcome] : null].filter(Boolean).join(' · '), tag: r.callback ? 'Call back' : '', phone: r.phone, go: () => setSheet({ kind: 'call', r }) });
  const propRow = (p: Raw): Row => ({ k: 'p' + p.id, title: p.owner_name || p.street_address, sub: [p.owner_name ? p.street_address : null, p.suburb, p.phone ? fmtPh(p.phone) : null].filter(Boolean).join(' · '), tag: p.is_lead ? 'Lead' : '', phone: p.phone, go: () => setSheet({ kind: 'prop', p }) });
  const leadRow = (l: Raw): Row => ({ k: 'l' + l.id, title: l.name || l.address || l.phone, sub: [l.name ? l.address : null, l.suburb, l.phone ? fmtPh(l.phone) : null].filter(Boolean).join(' · '), tag: l.status || 'Lead', phone: l.phone, go: () => onLead(l.id) });
  const out: Row[] = top.map(({ c: x, p }) => x ? callRow(x) : propRow(p!));
  r2.leads.forEach(l => { if (once(l.property_id, l.address, l.suburb)) out.push(leadRow(l)); });
  calls.forEach(r => { if (once(r.property_id, r.street_address, r.suburb)) out.push(callRow(r)); });
  r2.props.filter(p => !calls.some(x => x.property_id === p.id)).forEach(p => { if (once(p.id, p.street_address, p.suburb)) out.push(propRow(p)); });
  r2.listings.forEach(t => out.push({ k: 't' + t.id, title: t.address, sub: [t.suburb, t.price_text].filter(Boolean).join(' · '), tag: 'Listing', go: () => onListing(t.id) }));
  const miss = AR && !AR.exact ? AR : null;
  return <div {...stylex.props(s.list)}>
    {miss && <button {...stylex.props(s.row, s.miss)} onClick={() => openAdd({ kind: 'lead', fill: { addr: miss.label, suburb: miss.suburb } })}><span {...stylex.props(s.tile)}><Icon name="plus" /></span><span {...stylex.props(s.tx)}><b>{miss.label}{miss.suburb ? ', ' + miss.suburb : ''}</b><span {...stylex.props(s.dim)}>Not on file. Add them</span></span></button>}
    {!out.length && !miss && <div {...stylex.props(s.note)}>Nothing found</div>}
    {out.map(x => <button key={x.k} {...stylex.props(s.row)} onClick={x.go}><span {...stylex.props(s.tx)}><span {...stylex.props(s.t)}><b {...stylex.props(s.ell)}>{x.title}</b>{x.tag && <span {...stylex.props(s.tag)}>{x.tag}</span>}</span><span {...stylex.props(s.dim, s.ell)}>{x.sub}</span></span><Icon name="chev" /></button>)}
    {res.props.length >= 30 && <div {...stylex.props(s.note)}>Type more to narrow it down</div>}
    {sheet && <PropSheet x={sheet} onClose={() => setSheet(null)} onLead={id => { setSheet(null); store.refresh(); onLead(id); }} />}
  </div>;
}

// a home from the call list or the address book: call, text, or make them a lead
function PropSheet({ x, onClose, onLead }: { x: Raw; onClose: () => void; onLead: (id: number) => void }) {
  const [area, setArea] = useState(false);
  const r = x.r, p = x.p, d = r ? { pid: r.property_id, name: r.owner_name, phone: r.phone, addr: r.street_address, suburb: r.suburb, lead: false, why: whyLine(r), out: r.today_outcome } : { pid: p.id, name: p.owner_name, phone: p.phone, addr: p.street_address, suburb: p.suburb, lead: p.is_lead, why: '', out: null };
  const make = async () => { if (isDemo()) return toast('Made a lead'); try { const res = await send('make_lead', { property_id: d.pid }); onLead(res.lead_id); } catch (e) { toast((e as Error).message); } };
  return <Sheet title={d.name || 'Owner unknown'} onClose={onClose}>
    <div {...stylex.props(s.info)}><span {...stylex.props(s.dim)}>{[d.addr, d.suburb].filter(Boolean).join(', ')}</span>
      {d.why && <span {...stylex.props(s.dim)}>{d.why}</span>}
      {d.out && <span {...stylex.props(s.good)}>Called today: {LABEL[d.out]}</span>}</div>
    {d.phone ? <a {...stylex.props(s.call)} href={'tel:' + telOf(d.phone)}><Icon name="phone" />{fmtPh(d.phone)}</a> : <span {...stylex.props(s.dim)}>No phone number yet</span>}
    <div {...stylex.props(s.pair)}>{d.phone && <a {...stylex.props(s.btn)} href={smsLink(d.phone, '')}><Icon name="msg" />Text</a>}<button {...stylex.props(s.btn, s.blue)} onClick={make}><Icon name="lead" />{d.lead ? 'Open lead' : 'Make lead'}</button></div>
    <button {...stylex.props(s.btn)} onClick={() => setArea(true)}><Icon name="pin" />Call sheet around here</button>
    {area && <AreaSheet pid={d.pid} onClose={() => { setArea(false); onClose(); }} onBack={() => setArea(false)} />}
  </Sheet>;
}

const s = stylex.create({
  box: { display: 'flex', alignItems: 'center', gap: space.s3, height: '32px', width: '220px', paddingInline: space.s4, backgroundColor: color.surface, color: color.text3 },
  in: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.sm, fontFamily: 'inherit' },
  list: { display: 'flex', flexDirection: 'column', gap: '2px', height: '100%', overflowY: 'auto' },
  row: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '56px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  miss: { boxShadow: `inset 3px 0 0 ${color.accent}` },
  tile: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour, flexShrink: 0 },
  tx: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  t: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0, fontSize: size.md },
  tag: { flexShrink: 0, height: '20px', paddingInline: space.s2, display: 'inline-flex', alignItems: 'center', backgroundColor: color.raised2, color: color.text2, fontSize: size.xs, fontWeight: 600 },
  dim: { color: color.text2, fontSize: size.sm }, good: { color: color.winText, fontSize: size.sm },
  ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  info: { display: 'flex', flexDirection: 'column', gap: space.s1, padding: space.s4, backgroundColor: color.surface },
  note: { padding: space.s5, color: color.text3, fontSize: size.sm },
  call: { height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.md, fontWeight: 600, textDecoration: 'none' },
  pair: { display: 'flex', gap: '2px' },
  btn: { flex: '1 1 0', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
