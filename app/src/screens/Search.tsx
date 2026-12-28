// Search results (index.html runSearch, openSearchProp, searchMakeLead; js/09 addMissing7). One list, the exact home
// first, each home once: leads, people on the call list, every home in the address book, Dignam listings.

import { PRow } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import * as stylex from '@stylexjs/stylex';
import { isNext } from '../next/look';
import { Pair, In, B, Foot, Two, Bit } from '../next/pop';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet } from '../ui/parts';
import { useBoards } from '../tasks/store';
import { isDemo, send, toast, type Raw, type LeadStore } from '../live';
import { useCalls, tell } from '../calls/store';
import { LABEL, fmtPh, telTyped } from '../calls/logic';
import { openAdd, phoneProblem } from '../ui/addperson';
import { toBox } from '../ui/missed';
import { Marked } from '../ui/marked';
import { smsLink } from '../matches';
import { AreaSheet } from '../calls/area';
import { sWords, sHay, sHit, addrQ, addrScore, addrRank, searchApi, localRes, checkBook, demoBook, type Res } from '../search/core';

const telOf = (p: string) => (String(p || '').split(/\s*[,/;]\s*/)[0] || '').replace(/[^\d+]/g, '');
const cache = new Map<string, Res>();

// the box in the top bar
export function SearchBox({ q, setQ, next }: { q: string; setQ: (v: string) => void; next?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName || '') && !document.querySelector('[role=dialog]:not(.toast)')) { e.preventDefault(); ref.current?.focus(); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  return <label {...(next ? { className: 'n-find', 'data-on': q ? '' : undefined, 'data-tip': 'Search everything' } : stylex.props(s.box))}><Icon name="search" px={next ? 18 : 14} /><input ref={ref} type="search" placeholder="Search everything" aria-label="Search everything" autoComplete="off" value={q}
    onFocus={() => checkBook()} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { setQ(''); (e.target as HTMLInputElement).blur(); } }} {...(next ? {} : stylex.props(s.in))} />{next && <button type="button" className="n-fx0" tabIndex={-1} aria-label="Close search" onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); setQ(''); (document.activeElement as HTMLElement)?.blur?.(); }}><Icon name="x" px={16} /></button>}</label>;
}

export function SearchResults({ q, store, onLead, onListing, onTask }: { q: string; store: LeadStore; onLead: (id: number) => void; onListing: (id: number) => void; onTask: (flow: number, step: string) => void }) {
  const c = useCalls(), [res, setRes] = useState<Res | null>(null), [sheet, setSheet] = useState<Raw | null>(null), [err, setErr] = useState('');
  const leads: Raw[] = isDemo() ? (store.data || []).map(l => ({ id: l.id, name: l.name, phone: l.phone, address: l.address, suburb: l.suburb, status: l.stage })) : store.all();
  const listings: Raw[] = store.listings, narrow = useNarrow(), boards = useBoards();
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
  const leadRow = (l: Raw): Row => ({ k: 'l' + l.id, title: l.name || l.address || fmtPh(l.phone || ''), sub: [l.name ? l.address : null, l.suburb, l.phone ? fmtPh(l.phone) : null].filter(Boolean).join(' · '), tag: l.status || 'Lead', phone: l.phone, go: () => onLead(l.id) });
  const out: Row[] = top.map(({ c: x, p }) => x ? callRow(x) : propRow(p!));
  r2.leads.forEach(l => { if (once(l.property_id, l.address, l.suburb)) out.push(leadRow(l)); });
  calls.forEach(r => { if (once(r.property_id, r.street_address, r.suburb)) out.push(callRow(r)); });
  r2.props.filter(p => !calls.some(x => x.property_id === p.id)).forEach(p => { if (once(p.id, p.street_address, p.suburb)) out.push(propRow(p)); });
  r2.listings.forEach(t => out.push({ k: 't' + t.id, title: t.address, sub: [t.suburb, t.price_text].filter(Boolean).join(' · '), tag: 'Listing', go: () => onListing(t.id) }));
  // phones: Tasks has no search of its own there, so its tasks are found here too
  if (narrow) boards.flows.filter(f => f.status === 'running').forEach(f => f.steps.forEach(x => { if (x.state !== 'done' && x.state !== 'skipped' && sHit(words, sHay(x.name, f.address, f.name))) out.push({ k: 'w' + f.id + x.id, title: x.name, sub: f.address || (f.steps.length > 1 ? f.name : ''), tag: 'Task', go: () => onTask(f.id, x.id) }); }));
  const miss = AR && !AR.exact ? AR : null;
  if (narrow) return <div {...stylex.props(s.listN)}>
    {miss && <PRow edge="var(--p-accent)" name={miss.label + (miss.suburb ? ', ' + miss.suburb : '')} sub="Not on file. Add them" chev onClick={() => openAdd({ kind: 'lead', fill: { addr: miss.label, suburb: miss.suburb } })} />}
    {!out.length && !miss && <div {...stylex.props(s.note)}>Nothing found</div>}
    {out.map(x => <PRow key={x.k} name={<Marked t={x.title} q={qq} />} sub={<Marked t={x.sub} q={qq} />} right={x.tag} onClick={x.go} />)}
    {res.props.length >= 30 && <div {...stylex.props(s.note)}>Type more to narrow it down</div>}
    {sheet && <PropSheet x={sheet} onClose={() => setSheet(null)} onLead={id => { setSheet(null); store.refresh(); onLead(id); }} />}
  </div>;
  return <div {...stylex.props(s.list)}>
    {miss && <button {...stylex.props(s.row, s.miss)} onClick={() => openAdd({ kind: 'lead', fill: { addr: miss.label, suburb: miss.suburb } })}><span {...stylex.props(s.tile)}><Icon name="plus" /></span><span {...stylex.props(s.tx)}><b>{miss.label}{miss.suburb ? ', ' + miss.suburb : ''}</b><span {...stylex.props(s.dim)}>Not on file. Add them</span></span></button>}
    {!out.length && !miss && <div {...stylex.props(s.note)}>Nothing found</div>}
    {out.map(x => <button key={x.k} {...stylex.props(s.row)} onClick={x.go}><span {...stylex.props(s.tx)}><span {...stylex.props(s.t)}><b {...stylex.props(s.ell)}><Marked t={x.title} q={qq} /></b>{x.tag && <span {...stylex.props(s.tag)}>{x.tag}</span>}</span><span {...stylex.props(s.dim, s.ell)}><Marked t={x.sub} q={qq} /></span></span><Icon name="chev" /></button>)}
    {res.props.length >= 30 && <div {...stylex.props(s.note)}>Type more to narrow it down</div>}
    {sheet && <PropSheet x={sheet} onClose={() => setSheet(null)} onLead={id => { setSheet(null); store.refresh(); onLead(id); }} />}
  </div>;
}

// a home from the call list or the address book. Mostly for fixing their details (Hayden, 15 Dec, HAY-121): the names
// and numbers are boxes to type in straight away, Save on the right. Call, Text, Make lead and Call sheet sit under as
// one small strip. Saves the same way the call screen does (calls/contact.tsx: save_contact, Undo puts the old ones back).
function PropSheet({ x, onClose, onLead }: { x: Raw; onClose: () => void; onLead: (id: number) => void }) {
  const c = useCalls(), [area, setArea] = useState(false);
  const r = x.r, p = x.p, o: Raw = r || p, pid: number = r ? r.property_id : p.id;
  const was = { owner_name: o.owner_name || '', phone: o.owner_phone || o.phone || '', owner2_name: o.owner2_name || '', phone2: o.phone2 || '' };
  const [v, setV] = useState({ n: was.owner_name, p: fmtPh(was.phone), n2: was.owner2_name, p2: fmtPh(was.phone2) }), [bad, setBad] = useState<{ k: string; m: string } | null>(null), [st, setSt] = useState<'' | 'busy' | 'done'>(''), miss = (k: string, m: string) => { setBad({ k, m }); toBox(({ n: 'Name', p: 'Phone', n2: 'Second owner', p2: 'Their phone' } as Record<string, string>)[k]); };
  const [, tick] = useState(0);
  const d = { name: o.owner_name, phone: o.owner_phone || o.phone, addr: o.street_address, suburb: o.suburb, lead: !!(p && p.is_lead), out: r ? r.today_outcome : null };
  const dig = (t: string) => t.replace(/\D/g, '');
  const changed = v.n.trim() !== was.owner_name.trim() || v.n2.trim() !== was.owner2_name.trim() || dig(v.p) !== dig(was.phone) || dig(v.p2) !== dig(was.phone2);
  const put = (q: typeof was) => { const nz = (t: string) => dig(t).replace(/^61(\d{9})$/, '0$1'), ph = nz(q.phone), ph2 = nz(q.phone2);
    [...c.rows, ...c.callbacks, ...(r ? [r] : []), ...(p ? [p] : [])].filter(y => (y.property_id ?? y.id) === pid).forEach(y => { y.owner_name = q.owner_name || null; y.phone = ph || null; if ('owner_phone' in y) y.owner_phone = ph || null; y.owner2_name = q.owner2_name || null; y.phone2 = ph2 && ph2 !== ph ? ph2 : null; });
    tell(); tick(t => t + 1); };
  const save = async () => { const next = { owner_name: v.n.trim(), phone: v.p.trim(), owner2_name: v.n2.trim(), phone2: v.p2.trim() }, e = phoneProblem(next.phone), e2 = phoneProblem(next.phone2);
    if (e) return miss('p', e); if (e2) return miss('p2', e2); if (!next.owner_name && !next.phone) return miss('n', 'Add a name or a phone number.');
    setSt('busy'); try { if (!isDemo()) await send('save_contact', { property_id: pid, ...next }); }
    catch (err) { setSt(''); return miss(/second/i.test((err as Error).message) ? 'p2' : 'p', (err as Error).message); }
    put(next); setSt('done'); window.setTimeout(onClose, 700);
    if (!was.phone && next.phone) { toast('Saved'); return; }   // a number added to someone with none moves them onto today's list: no Undo (as on the call screen)
    toast('Saved', { label: 'Undo', run: async () => { try { if (!isDemo()) await send('save_contact', { property_id: pid, ...was }); } catch (e3) { return toast((e3 as Error).message); } put(was); toast('Undone'); } }); };
  const make = async () => { if (isDemo()) return toast('Made a lead'); try { const res = await send('make_lead', { property_id: pid }); onLead(res.lead_id); } catch (e) { toast((e as Error).message); } };
  const f = (k: keyof typeof v, ph: string, tel?: boolean) => <In bad={bad?.k === k} {...stylex.props(s.field, bad?.k === k && s.inBad)} placeholder={ph} aria-label={ph} inputMode={tel ? 'tel' : undefined} autoComplete="off" value={v[k]}
    onChange={e => { setBad(null); if (st === 'done') setSt(''); const nv = tel ? telTyped(e) : e.target.value; setV(y => ({ ...y, [k]: nv })); }} onBlur={() => tel && v[k] && !phoneProblem(v[k]) && setV(y => ({ ...y, [k]: fmtPh(y[k]) }))}
    onKeyDown={e => { if (e.key === 'Enter' && changed) { e.preventDefault(); save(); } }} />;
  const tel = telOf(d.phone || '');
  // new screens: the second pair stays a plus until asked for
  const pop = isNext(), [two2, setTwo2] = useState({ n: v.n2 || null as string | null, p: v.p2 || null as string | null });
  const put2 = (k: keyof typeof v, x: string) => { setBad(null); if (st === 'done') setSt(''); setV(o => ({ ...o, [k]: x })); }, flip = (k: 'n' | 'p', x: string | null) => { setTwo2(o => ({ ...o, [k]: x })); put2((k + '2') as 'n2' | 'p2', x || ''); }, tidy = (k: 'p' | 'p2') => { if (v[k] && !phoneProblem(v[k])) { const x = fmtPh(v[k]); setV(o => ({ ...o, [k]: x })); if (k === 'p2') setTwo2(o => ({ ...o, p: x })); } };
  return <Sheet title={d.name || 'Owner unknown'} onClose={onClose}>
    <Bit c="np-n np-line" {...stylex.props(s.where)}><Icon name="pin" px={14} /><span {...stylex.props(s.ell)}>{[d.addr, d.suburb].filter(Boolean).join(', ')}</span>{d.out && <span {...stylex.props(s.good)}>{LABEL[d.out]}</span>}</Bit>
    {pop ? <div className="np-g"><Pair a={{ label: 'Name', kind: 'owner', one: v.n, setOne: e => put2('n', e.target.value), two: two2.n, setTwo: x => flip('n', x), bad: bad?.k === 'n' }} b={{ label: 'Phone', kind: 'number', one: v.p, setOne: e => put2('p', telTyped(e)), two: two2.p, setTwo: x => flip('p', x), typed: telTyped, tidy: () => tidy('p'), tidy2: () => tidy('p2'), tel: true, bad: bad?.k === 'p' }} /></div> : <Two {...stylex.props(s.grid)}>{f('n', 'Name')}{f('p', 'Phone', true)}{f('n2', 'Second owner')}{f('p2', 'Their phone', true)}</Two>}
    {bad && <Bit c="np-err" {...stylex.props(s.err)} role="alert"><Icon name="warn" />{bad.m}</Bit>}
    <Bit c="np-act" {...stylex.props(s.acts)}>
      {tel ? <Bit as="a" c="np-b np-no" {...stylex.props(s.act)} href={'tel:' + tel}><Icon name="phone" />Call</Bit> : <B k="no" {...stylex.props(s.act)} disabled><Icon name="phone" />Call</B>}
      {tel ? <Bit as="a" c="np-b np-no" {...stylex.props(s.act)} href={smsLink(d.phone, '')}><Icon name="msg" />Text</Bit> : <B k="no" {...stylex.props(s.act)} disabled><Icon name="msg" />Text</B>}
      <B k="no" {...stylex.props(s.act)} onClick={make}><span {...stylex.props(s.leadIc)}><Icon name="lead" /></span>{d.lead ? 'Open lead' : 'Make lead'}</B>
      <B k="no" {...stylex.props(s.act)} onClick={() => setArea(true)} aria-label="Call sheet around here"><Icon name="pin" />Call sheet</B>
    </Bit>
    <Foot {...stylex.props(s.pair)}><B k="no" {...stylex.props(s.btn)} onClick={onClose}>Cancel</B>
      <B k="no" {...stylex.props(s.btn, st === 'done' ? s.done : s.blue)} disabled={!pop && !changed && st !== 'done' || st === 'busy'} aria-busy={st === 'busy'} onClick={pop && !changed ? onClose : save}>{st === 'done' ? <><Icon name="check" />Saved</> : st === 'busy' ? 'Saving…' : 'Save'}</B></Foot>
    {area && <AreaSheet pid={pid} onClose={() => { setArea(false); onClose(); }} onBack={() => setArea(false)} />}
  </Sheet>;
}

const s = stylex.create({
  listN: { height: '100%', overflowY: 'auto', overscrollBehaviorY: 'contain' },
  box: { display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '32px', '@media (max-width: 700px)': '44px' }, width: { default: '220px', '@media (max-width: 700px)': '100%' }, flexGrow: { default: null, '@media (max-width: 700px)': 1 }, paddingInline: space.s4, backgroundColor: color.surface, color: color.text3 },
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
  note: { padding: space.s5, color: color.text3, fontSize: size.sm },
  where: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0, height: '40px', paddingInline: space.s4, backgroundColor: color.surface, color: color.text2, fontSize: size.sm },
  grid: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: '2px' },
  field: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: { default: color.surface, ':hover': color.raised, ':focus': color.raised }, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', minWidth: 0 },
  inBad: { boxShadow: `inset 3px 0 0 ${color.badText}` },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingInline: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 600 },
  acts: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: '2px' },
  act: { height: '52px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space.s1, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover, ':disabled': color.surface }, color: { default: color.text2, ':hover': color.text1, ':disabled': color.text4 }, fontSize: size.xs, fontWeight: 600, cursor: { default: 'pointer', ':disabled': 'default' }, fontFamily: 'inherit', textDecoration: 'none', whiteSpace: 'nowrap', },
  leadIc: { display: 'flex', color: color.leadText },
  pair: { display: 'flex', gap: '2px' },
  btn: { flex: '1 1 0', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised }, color: { default: color.onColour, ':disabled': color.text3 }, cursor: { default: 'pointer', ':disabled': 'default' } },
  done: { backgroundColor: color.done, color: color.onColour },
});
