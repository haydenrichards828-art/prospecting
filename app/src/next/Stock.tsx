// Stock on the new screens (29 Dec). A home opens like a person does: who to call about it in the middle, the house on the
// right. screens/Stock.tsx still finds the homes, the filters and the buyers, and does the saving.
import { useEffect, useLayoutEffect, useState } from 'react';
import { Icon, useNarrow } from '../ui/parts';
import { flow } from '../ui/motion';
import { useKept } from '../ui/keep';
import { useLayer } from '../ui/stack';
import { fmtPh } from '../phone';
import { ltype, pitch, priceShown, smsLink } from '../matches';
import type { Raw } from '../live';
import type { Buyer } from '../screens/Stock';
import { FactRows, Groups, shortAddr, tint, type FactD, type RowD } from './parts';
import { Head, Page, Side, StepKeys, inits } from './Person';
import { setPage } from './look';
import { showRange } from '../ui/factedit';
import { subList } from '../suburbs';
import { ShareSheet } from './share';
import { WHY, short as firstOf, useShare, type Why } from '../share';
import { dayMon } from '../calls/logic';

const short = (t: Raw) => shortAddr(String(t.address || ''));
const ROOMS: [string, string, string][] = [['beds', 'bed', 'bed'], ['baths', 'bath', 'bath'], ['cars', 'car', 'car space']];
export type HomeD = { t: Raw; by: Buyer[]; days: string; photos: string[]; under: boolean; agent: string; assoc: string };
export const groupOf = (h: HomeD) => h.agent ? h.agent + (h.assoc ? `, ${h.assoc}` : '') : 'No agent yet';

export function StockList({ homes, onOpen }: { homes: { name: string; rows: HomeD[] }[]; onOpen: (id: number) => void }) { const kept = useKept('stock');
  const row = ({ t, by, photos, under }: HomeD): RowD => { const top = by.filter(x => x.m.tier === 1).length;
    return { k: String(t.id), back: 'stock-' + t.id, photo: photos[0], name: short(t), addr: t.suburb || '', open: () => onOpen(+t.id),
      chips: [top ? { n: top, label: top > 1 ? 'buyers' : 'buyer', dot: '' } : { n: by.length || undefined, label: by.length ? 'in other areas' : 'No buyers', dot: '', quiet: true }],
      said: <span className="n-sp">{ROOMS.map(([k, ic, w]) => { const v = t[k], no = v == null || v === ''; return <span key={k} aria-label={no ? undefined : `${v} ${w}${+v === 1 ? '' : 's'}`}>{!no && <><Icon name={ic} px={16} />{v}</>}</span>; })}<i>{ltype(t.ptype)}</i></span>,
      right: under ? <span className="n-uo"><i />Under offer</span> : /\d/.test(priceShown(t)) ? <b>{priceShown(t)}</b> : <span className="n-np">{priceShown(t)}</span> }; };
  return <div ref={kept} className="n n-list" data-stock=""><Groups k="stock:" groups={homes.map(g => ({ name: g.name, plain: !g.name, rows: g.rows.map(row) }))} /></div>; }

// what they want at a glance: the money and the rooms first, every suburb under it. Amber is something the listing doesn't say, so ask
function Wants({ b, ask }: { b: Raw; ask: string[] }) { const q = (...k: string[]) => ask.some(a => k.some(x => a.toLowerCase().startsWith(x))) ? { 'data-ask': '', title: "The listing doesn't say, so check" } : {}, pr = showRange(b.min, b.max), subs = subList(b.suburbs).join(', '), musts = [...(b.flat ? ['Flat block'] : []), ...(b.musts || [])];
  const top = [pr && <i key="p" {...q('price')}>{pr}</i>, ...([['beds', 'bed'], ['baths', 'bath'], ['cars', 'car']] as const).map(([k, ic]) => b[k] ? <i key={k} aria-label={`${b[k]} or more ${k}`} {...q(ic)}><Icon name={ic} px={16} />{b[k]}+</i> : null), b.types?.length ? <i key="t" {...q('type')}>{b.types.join(' or ')}</i> : null, b.land ? <i key="l" {...q('land')}>{b.land} m²+</i> : null].filter(Boolean);
  return <>{top.length > 0 && <span className="n-wt">{top}</span>}{(subs || musts.length > 0) && <span>{[subs + (subs && b.near ? ' and nearby' : ''), ...musts].filter(Boolean).join(', ')}</span>}{!top.length && !subs && !musts.length && <span>Anything</span>}</>; }
type Info = { facts: [string, string][]; opens: string[]; agents: Raw[]; head: string; body: string };
export function StockHome({ h, order, info, onOpen, onBack, onLead, onReject, onPhoto }: { h: HomeD; order: HomeD[]; info: Info; onOpen: (id: number) => void; onBack: () => void; onLead: (id: number) => void; onReject: (l: Raw) => void; onPhoto: (i: number) => void }) {
  const { t, by, photos } = h, narrow = useNarrow(), at = order.findIndex(x => x.t.id === t.id), go = (i: number) => onOpen(+order[i].t.id), near = by.filter(x => x.m.tier === 1), far = by.filter(x => x.m.tier !== 1);
  const [shut, setShut] = useState<Record<string, boolean | undefined>>({}), [more, setMore] = useState(false), [share, setShare] = useState(false), shared = useShare().homes.filter(x => +x.listing_id === +t.id);
  useEffect(() => { setMore(false); setShut({}); }, [t.id]);
  useLayer(narrow, onBack);
  useLayoutEffect(() => { if (!narrow) return; setPage(1); return () => setPage(0); }, [narrow]);   // so a phone's top bar knows to show Back
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === 'Escape' || e.key === 'Backspace') && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target as HTMLElement).closest?.('input,textarea,select,[role=dialog],[role=menu]') && !document.querySelector('[role=dialog]:not(.toast)')) { e.preventDefault(); onBack(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const person = ({ l, m }: Buyer) => <div key={l.id} className="n-by"><button className="n-hit" aria-label={`Open ${l.name || 'this person'}`} onClick={() => onLead(l.id)} />
    <div><b>{l.name || 'No name'}</b><Wants b={l.buy || {}} ask={m.unknown} /></div>
    <button aria-label={`Not for ${l.name}`} data-tip="Not for them" onClick={() => onReject(l)}><Icon name="x" px={18} /></button>
    {l.phone && <a href={smsLink(l.phone, pitch(l, t))} aria-label={`Text ${l.name} this home`}>Text</a>}
    {l.phone && <a data-tel="" href={'tel:' + String(l.phone).split(/\s*[,/;]\s*/)[0].replace(/[^\d+]/g, '')} aria-label={`Call ${l.name}`}><Icon name="phone" px={17} /><s>{fmtPh(String(l.phone).split(/\s*[,/;]\s*/)[0]) || l.phone}</s></a>}</div>;
  const group = (name: string, rows: Buyer[], start: boolean) => { const no = shut[name] ?? start; return rows.length > 0 && <div key={name}><button className="n-gh" aria-expanded={!no} onClick={() => setShut({ ...shut, [name]: !no })}>{name}<span>{no && rows.length}<Icon name="down" px={16} /></span></button>{!no && rows.map(person)}</div>; };
  const facts: FactD[] = info.opens.map((o, i) => ({ k: 'o' + i, label: i ? '' : 'Open home', value: o.replace(/^(\w+), /, '$1 ').replace(/:00/g, '') })), fact = (k: string) => info.facts.find(x => x[0] === k)?.[1], [days, since] = (fact('On market') || '').split(', ');
  const small = photos.length > 2 ? photos.slice(1, 3) : photos.slice(1, 2), left = photos.length - 1 - small.length, rooms = ([['bed', t.beds, 'beds'], ['bath', t.baths, 'baths'], ['car', t.cars, 'cars']] as [string, number | null, string][]).filter(x => x[1] != null);
  const head = <Head name={short(t)} addr={t.suburb || ''} also={h.under ? <span style={{ color: tint('later') }}>Under offer</span> : undefined} full={[t.address, t.suburb].filter(Boolean).join(', ')}>
      <b className="n-pr">{priceShown(t)}</b><button className="n-q" aria-haspopup="dialog" onClick={() => setShare(true)}>Share</button>{order.length > 1 && <button className="n-q" disabled={at >= order.length - 1} data-tip="Next (J)" onClick={() => go(at + 1)}>Next</button>}</Head>;   // on a computer the house is the big side on the left, its buyers down the right (Hayden, 29 Dec)
  return <>{!narrow && <StepKeys i={at} n={order.length} onGo={go} />}<Page k={t.id} flush side={order.length > 1 ? <Side rows={order.map((x, i) => ({ k: x.t.id, name: short(x.t), sub: x.t.suburb || undefined, photo: x.photos[0] || null, group: x.agent || 'No agent yet', on: i === at, go: () => go(i) }))} /> : undefined}
    swap={!narrow} head={narrow ? head : null}
    body={by.length ? <div ref={flow}>{group('Buyers', near, false)}{group('Other areas', far, near.length > 0)}</div> : <p className="n-none">Nobody matches this home yet</p>}
    info={<div className="n-info">{!narrow && head}<div className="n-gal" data-n={photos.length ? 1 + small.length : 0}>{photos.length ? [photos[0], ...small].map((u, n) => <button key={u} aria-label={n ? `Photo ${n + 1} of ${photos.length}` : `Photos of ${t.address}`} onClick={() => onPhoto(n)}><img src={u} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />{n === small.length && left > 0 && <b>+{left}</b>}</button>) : <span><Icon name="house" px={32} /></span>}</div>
      <div className="n-spec">{rooms.map(([i, n, l]) => <span key={i} aria-label={`${n} ${l}`}><Icon name={i} px={20} />{n}</span>)}{!!t.land && <span data-tip={fact('Land price')}>{Math.round(t.land).toLocaleString('en-AU')} m²</span>}{fact('Type') && <span>{fact('Type')}</span>}{days && <em data-tip={since ? since[0].toUpperCase() + since.slice(1) : undefined}>{days} on market</em>}</div>
      <div className="n-below">{facts.length > 0 && <FactRows items={facts} />}
        {shared.length > 0 && <section><h2>Shared</h2><FactRows items={shared.map(x => ({ k: x.id, label: x.who === 'a group chat' ? 'Group chat' : firstOf(x.who), value: `${WHY[x.why as Why] || 'Shared'}, ${dayMon(x.created_at)}` }))} /></section>}
        {info.agents.length > 0 && <section><h2>Agents</h2><div className="n-ags">{info.agents.map(a => <div key={a.name}><i style={a.photo ? { backgroundImage: `url("${encodeURI(a.photo)}")` } : undefined}>{!a.photo && inits(a.name)}</i><span><b>{a.name}</b><small>{String(a.role || 'Agent').split(/ \/ | to [A-Z]/)[0]}</small></span></div>)}</div></section>}
        {(info.head || info.body) && <section className="n-abt"><h2>{info.head || 'About'}</h2>{info.body && <p>{!more && info.body.length > 320 ? info.body.slice(0, 300).replace(/\s+\S*$/, '') + ' ' : info.body}{info.body.length > 320 && <button onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</button>}</p>}</section>}</div></div>} />{share && <ShareSheet a={{ name: short(t), address: t.address, suburb: t.suburb, home: t }} store={null} onClose={() => setShare(false)} />}</>;
}
export type StockInfo = Info;
