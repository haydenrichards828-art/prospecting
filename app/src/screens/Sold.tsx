// Sold (25 Dec, Hayden: "build the sold screen, when I press the sold tab it doesn't open"). It did open, onto three thin rows
// and nothing else, with the wrong dates. Now, newest first:
//   Still in Listings   a listing of ours Dignam's own list says has sold, with one button to move it
//   Your clients        the people whose homes we sold, with the photo, price and the real sold date (sold.ts)
//   Dignam              everything else the office sold in the last 3 months
// The phone on the end of a row makes a call sheet of the neighbours, which is what a sale is good for.
import { flow } from '../ui/motion';
import { useStay } from '../ui/keep';
import * as stylex from '@stylexjs/stylex';
import { useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { GroupBar, Empty, Icon, Skeleton, useAsk, useNarrow } from '../ui/parts';
import { PRow } from '../ui/phone';
import { AreaSheet } from '../calls/area';
import { openAdd } from '../ui/addperson';
import { aerial, isDemo, send, toast, type LeadStore, type Raw } from '../live';
import { usePipe, setStage, pName } from '../pipe';
import { pipeOrder } from './Pipeline';
import { useSales, soldOf, soldAlready, sameHome, inSuburb, noon, exact, type Sale } from '../sold';
import type { Pick } from './Board';
import { Groups, chipsOf, shortAddr, type RowD } from '../next/parts';
import { countF, dealFits, pipeFits, useF } from '../next/filter';
import { useNext } from '../next/look';

const TZ = 'Australia/Sydney', today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const day = (d?: string) => d ? new Date(noon(d)).toLocaleDateString('en-AU', { timeZone: TZ, day: 'numeric', month: 'short', ...(Math.abs(noon(d) - Date.now()) < 300 * 864e5 ? {} : { year: 'numeric' }) }) : '';
const place = (x: Raw) => [x.street_address, x.suburb].filter(Boolean).join(', ');

export function SoldList({ store, pick, setPick }: { store: LeadStore; pick: Pick; setPick: (p: Pick) => void }) {
  const look = useNext(); useF(); const narrow = useNarrow(), pipe = usePipe(), sales = useSales(), [shut, setShut] = useStay<Record<string, boolean>>('sold:shut', {});
  const [area, setArea] = useState<{ pid?: number; q?: string } | null>(null), [askNode, ask] = useAsk();
  const mine = pipeOrder(pipe, 'sold'), late = pipe.map(x => [x, soldAlready(x)] as const).filter((z): z is readonly [Raw, Sale] => !!z[1]), known = [...mine, ...late.map(z => z[0])];
  const office = (sales || []).filter(z => Date.now() - noon(z.d) < 90 * 864e5 && !known.some(x => sameHome(x, z)));
  const who = (x: Raw) => { const all = store.all(); return (x.lead_id && all.find(l => l.id === x.lead_id)) || (x.lead_id ? undefined : all.find(l => l.property_id === x.property_id)) || (x.lead_id && store.more.find(l => l.id === x.lead_id)) || undefined; };
  const open = (x: Raw) => { const w = who(x); setPick(w ? { lead: w.id, deal: x.property_id } : { deal: x.property_id }); };
  // the neighbours of a home we only know by its address: find it first, so the sheet opens on the map
  async function around(z: Sale) { if (isDemo()) return setArea({ pid: 1 });
    try { const r = await send('search', { q: z.a }), same = (r.props || []).filter((p: Raw) => p.id && sameHome(p, z)), exactly = same.filter((p: Raw) => inSuburb(p, z)), hit = exactly.length ? exactly : same; setArea(hit.length === 1 ? { pid: hit[0].id } : { q: z.a }); } catch (e) { toast((e as Error).message); } }

  if (!known.length && sales === undefined) return <Skeleton rows={6} />;
  if (!known.length && !office.length) return <Empty line="Nothing sold yet" action="Add" onClick={() => openAdd({ kind: 'sold' })} />;

  type R = { k: string; row?: string; photo?: string; name: string; sub: string; price?: number | null; d?: string; hot?: boolean; agents?: string; next?: ReactNode; on?: boolean; open: () => void; near?: () => void; move?: () => void };
  const row = (r: R) => narrow
    ? <PRow key={r.k} row={r.row} photo={r.photo} name={r.name} sub={r.sub} on={r.on} onClick={r.open} right={r.price ? <b {...stylex.props(p.do)}>{exact(r.price)}</b> : undefined} end={<span {...stylex.props(p.when, r.hot && p.late)}>{r.hot ? 'Sold ' + day(r.d) : day(r.d)}</span>} />
    : <div key={r.k} {...stylex.props(p.row, r.on && p.on, r.hot && p.lateEdge)}>
        <button data-row={r.row} {...stylex.props(p.cols, p.main)} onClick={r.open}>
          <span {...stylex.props(p.home)}><span {...stylex.props(p.shot)}>{r.photo && <img src={r.photo} alt="" loading="lazy" {...stylex.props(p.img)} />}</span>
            <span {...stylex.props(p.who)}><b {...stylex.props(p.cell)}>{r.name}</b><span {...stylex.props(p.cell, p.dim)}>{r.sub}</span></span></span>
          <b {...stylex.props(p.num)}>{r.price ? exact(r.price) : ''}</b><span {...stylex.props(p.num, r.hot && p.late)}>{day(r.d)}</span>
          <span {...stylex.props(p.cell, p.dim, p.agent)}>{r.agents || ''}</span><span {...stylex.props(p.cell)}>{r.next || ''}</span></button>
        {r.move ? <button {...stylex.props(p.move)} onClick={r.move}>Move to Sold</button>
          : <button {...stylex.props(p.near)} aria-label={`Call the neighbours of ${r.sub ? r.name + ', ' + r.sub : r.name}`} data-tip="Call the neighbours" onClick={r.near}><Icon name="phone" px={16} /></button>}</div>;
  const next = (x: Raw) => { const f = store.raw?.(who(x)?.id ?? -1)?.follow_up as string | undefined; if (!f) return null; const k = f.slice(0, 10), over = k < today();
    return <span {...stylex.props(p.next)}><b {...stylex.props(over && p.late)}>{over ? 'Overdue' : k === today() ? 'Today' : day(k)}</b><i {...stylex.props(p.dim)}>Follow up</i></span>; };
  const ofDeal = (x: Raw, z?: Sale): R => { const s = soldOf(x);
    return { k: 'd' + x.property_id, row: `deal-${x.property_id}${x.lead_id ? ' lead-' + x.lead_id : ''}`, photo: z?.t || s.photo || aerial(x), name: pName(x) || 'Owner unknown', sub: place(x), price: z ? z.p : s.price,
      d: z ? z.d : s.sure || sales !== undefined ? s.d : undefined, hot: !!z, agents: z?.g || s.agents, next: next(x), on: pick.deal === x.property_id, open: () => open(x), near: () => setArea({ pid: x.property_id }), move: z ? () => setStage(x.property_id, 'sold', ask, () => store.refresh()) : undefined }; };
  const ofOffice = (z: Sale): R => ({ k: z.a + z.s + z.d, photo: z.t, name: z.a, sub: z.s, price: z.p, d: z.d, agents: z.g, open: () => around(z), near: () => around(z) });

  const groups: [string, string | undefined, R[]][] = [['Still in Listings', 'var(--p-late)', late.map(([x, z]) => ofDeal(x, z))], ['Your clients', 'var(--p-winText)', mine.map(x => ofDeal(x))], ['Dignam, last 3 months', undefined, office.map(ofOffice)]];
  if (look) { const person = (id?: number) => id == null ? undefined : (store.data || []).find(l => l.id === id) || store.more.find(l => l.id === id);
    const mk = (r: R, x?: Raw): RowD => { const w = x && person(who(x)?.id); return { k: r.k, row: r.row, photo: r.photo, name: x ? r.name : shortAddr(r.name), addr: x ? [x.street_address && shortAddr(x.street_address), x.suburb].filter(Boolean).join(', ') : r.sub, chips: chipsOf(w), lead: w, said: x ? (w?.note && w.note !== 'No notes yet' ? w.note : undefined) : r.agents, sub: x ? w?.spoke || r.agents : undefined, subAt: w?.spokeAt,
      right: <><b>{r.price ? exact(r.price) : ''}</b><span>{day(r.d)}</span></>, on: r.on, open: r.open, call: r.move ? { label: 'Move to Sold', text: 'Move to Sold', go: r.move } : { label: 'Call the neighbours', go: r.near! } }; };
    const fit = (x: Raw) => dealFits('sold', x, person(who(x)?.id)), office1 = countF('sold') ? office.filter(z => pipeFits('sold', { suburb: z.s })) : office;
    return <div className="n n-list"><Groups k="sold:" store={store} groups={[{ name: 'Still in Listings', rows: late.filter(z => fit(z[0])).map(([x, z]) => mk(ofDeal(x, z), x)) }, { name: 'Your clients', rows: mine.filter(fit).map(x => mk(ofDeal(x), x)) }, { name: 'Dignam, last 3 months', rows: office1.map(z => mk(ofOffice(z))) }]} />
      {area && <AreaSheet pid={area.pid} q0={area.q} onClose={() => setArea(null)} />}{askNode}</div>; }
  return <div ref={flow}>
    {!narrow && <div {...stylex.props(p.headRow)}><div {...stylex.props(p.cols, p.head)}>{['Sale', 'Price', 'Sold', 'Agent', 'Next'].map(c => <span key={c} {...stylex.props(c === 'Sale' && p.first, c === 'Agent' && p.agent)}>{c}</span>)}</div><span {...stylex.props(p.headEnd)}>Neighbours</span></div>}
    {groups.map(([g, edge, rs]) => rs.length > 0 && <div key={g} ref={flow}><GroupBar name={g} edge={edge} shut={!!shut[g]} onToggle={() => setShut({ ...shut, [g]: !shut[g] })} />{!shut[g] && rs.map(row)}</div>)}
    {area && <AreaSheet pid={area.pid} q0={area.q} onClose={() => setArea(null)} />}{askNode}</div>;
}

const END = '104px';
const p = stylex.create({
  headRow: { display: 'flex', alignItems: 'center', height: '28px' },
  headEnd: { width: END, flexShrink: 0, textAlign: 'center', fontSize: size.xs, color: color.text3, fontWeight: 500 },
  head: { fontSize: size.xs, color: color.text3, fontWeight: 500 }, first: { paddingLeft: space.s5 },
  cols: { flexGrow: 1, minWidth: 0, display: 'grid', gridTemplateColumns: { default: 'minmax(260px,1.7fr) 88px 72px minmax(0,1fr) 160px', '@media (max-width: 1100px)': 'minmax(240px,1.7fr) 88px 72px 160px' }, columnGap: space.s5, alignItems: 'center' },
  agent: { display: { default: null, '@media (max-width: 1100px)': 'none' } },
  // one block that lights up as a whole; only the phone on the end lights up by itself
  row: { display: 'flex', alignItems: 'stretch', height: '56px', marginTop: '2px', position: 'relative', backgroundColor: { default: color.surface, ':hover': color.hover } },
  on: { backgroundColor: { default: color.selected, ':hover': color.selected } }, lateEdge: { '::before': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', zIndex: 1, backgroundColor: color.late } },
  main: { padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  home: { display: 'flex', alignItems: 'center', gap: space.s4, minWidth: 0 },
  shot: { width: '84px', height: '56px', flexShrink: 0, backgroundColor: color.raised }, img: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  who: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  cell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  dim: { color: color.text2, fontSize: size.sm, fontStyle: 'normal' }, num: { fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
  next: { display: 'flex', alignItems: 'baseline', gap: space.s3 }, late: { color: color.lateText },
  near: { width: END, flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, padding: 0, backgroundColor: { default: 'transparent', ':hover': color.accent }, color: { default: color.text2, ':hover': color.onColour }, cursor: 'pointer' },
  move: { width: END, flexShrink: 0, borderWidth: 0, padding: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },
  do: { color: color.text1, fontWeight: 500 }, when: { flexShrink: 0, color: color.text2, fontSize: size.sm, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
});
