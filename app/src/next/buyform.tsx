// What they want to buy, all of it in the Buying section with no pop up (Hayden, 29 Dec: the box and the rows did the same thing).
// Every answer is a press on a list that opens from its own row; only the budget, or a suburb or must have that isn't listed, is typed.
import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../ui/parts';
import { Anchored } from '../ui/float';
import { readRange, showRange, type BuyRaw } from '../ui/factedit';
import { SUBURBS, around, subList, subName } from '../suburbs';

import { FactRows } from './parts';

type O = { v: string; label: string };
function Drop({ label, value, opts, pick, multi, find, own, near, btn, foot, onShut }: { btn?: (p: { onClick: (e: React.MouseEvent<HTMLButtonElement>) => void; 'aria-label': string; 'aria-haspopup': 'listbox'; 'aria-expanded': boolean }) => React.ReactNode; foot?: React.ReactNode; onShut?: () => void; label: string; value: string[]; opts: O[]; pick: (v: string[]) => void; multi?: boolean; find?: string; own?: (t: string) => string | null; near?: string }) {
  const [at, setAt] = useState<HTMLElement | null>(null), [q, setQ] = useState(''), [hi, setHi] = useState(-1), box = useRef<HTMLDivElement>(null), words = value.map(v => opts.find(o => o.v === v)?.label || v).join(', ');
  const shut = () => { onShut?.(); setAt(null); setQ(''); setHi(-1); }, t = q.trim().toLowerCase(), hit = opts.filter(o => !t || o.label.toLowerCase().startsWith(t)).concat(t ? opts.filter(o => !o.label.toLowerCase().startsWith(t) && o.label.toLowerCase().includes(t)) : []), mine = t && own && !hit.length && !opts.some(o => o.label.toLowerCase() === t) ? own(q.trim()) : null, rows: O[] = [...hit, ...(mine ? [{ v: mine, label: `Add ${mine}` }] : [])];
  const go = (v: string) => { if (!multi) { pick(v ? [v] : []); return shut(); } pick(value.includes(v) ? value.filter(x => x !== v) : [...value, v]); setQ(''); setHi(-1); };
  // opens where the answer usually is, not at the top of a long list
  useLayoutEffect(() => { if (!at) return; const id = requestAnimationFrame(() => { const b = box.current; b?.querySelector<HTMLElement>('[data-on]:not(.np-ck), [data-near]')?.scrollIntoView({ block: 'center' }); }); return () => cancelAnimationFrame(id); }, [at]);
  useLayoutEffect(() => { if (hi >= 0) box.current?.querySelectorAll('button')[hi]?.scrollIntoView({ block: 'nearest' }); }, [hi]);
  return <>{btn!({ onClick: e => setAt(e.currentTarget), 'aria-label': `${label}: ${words || 'any'}. Change`, 'aria-haspopup': 'listbox', 'aria-expanded': !!at })}
    {at && <Anchored at={at} plain title={label} label={label} width={multi ? Math.max(204, at.offsetWidth) : at.offsetWidth} onClose={shut}><div className="np-menu np-full np-drop" onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setHi((hi + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % Math.max(1, rows.length)); } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); const r = rows[hi >= 0 ? hi : 0]; if (t || hi >= 0) { if (r) go(r.v); } else shut(); } }}>
      {find && <input className="np-find" autoFocus value={q} placeholder={find} aria-label={`${label}, ${find.toLowerCase()}`} autoComplete="off" onChange={e => { setQ(e.target.value); setHi(-1); }} />}
      <div ref={box} className="np-ls" style={find ? undefined : { maxHeight: 'none' }} role="listbox" aria-multiselectable={multi || undefined}>{!multi && !t && value.length > 0 && <button type="button" className="np-i" role="option" aria-selected={false} onClick={() => go('')}><span>Any</span></button>}
        {rows.map((o, i) => { const on = value.includes(o.v); return <button key={o.v} type="button" className="np-i" role="option" aria-selected={on} data-on={on || undefined} data-near={o.v === near && !value.length ? '' : undefined} data-highlighted={i === hi || undefined} onClick={() => go(o.v)}>{multi && <span className="np-ck" data-on={on || undefined}>{on && <Icon name="check" px={14} />}</span>}<span>{o.label}</span>{on && !multi && <Icon name="check" px={16} />}</button>; })}</div>
      {foot}{multi && <div className="np-f"><button type="button" className="np-b np-go" onClick={shut}>Done</button></div>}</div></Anchored>}</>; }

const upto = (now: number | undefined, top: number): O[] => [...new Set([...Array(top).keys()].map(i => i + 1).concat(now || []))].sort((a, b) => a - b).map(n => ({ v: String(n), label: `${n}+` }));
const FLAT = 'Flat block';
const same = (xs: string[]): O[] => xs.map(v => ({ v, label: v }));
const TYPES = ['House', 'Apartment', 'Townhouse', 'Villa', 'Land'], MUSTS = ['No stairs', 'Granny flat', 'Pool', 'Ocean view', 'Double garage', 'Yard', 'Near school'];
const ROOMS = [['beds', 'Beds', 'bed', 6], ['baths', 'Baths', 'bath', 4], ['cars', 'Cars', 'car', 4]] as const;
export function BuyRows({ b, save, children }: { b: BuyRaw; save: (x: Partial<BuyRaw>) => void; children?: React.ReactNode }) {
  // a list where several can be ticked is saved once, when it closes
  const [d, setD] = useState<Partial<BuyRaw> | null>(null), now = { ...b, ...d }, subs = subList(now.suburbs), have = [...(now.flat ? [FLAT] : []), ...(now.musts || [])], near = [...new Set(subs.flatMap(around))].filter(x => !subs.includes(x)), wide = now.near ?? !subList(b.suburbs).length;
  const done = () => { if (d) save(d); setD(null); }, put = (x: Partial<BuyRaw>) => setD(o => ({ ...o, ...x }));
  const row = (label: string, value: string) => (p: object) => <button className={value ? 'n-f' : 'n-add'} {...p}>{value ? <><span>{label}</span><b>{value}</b></> : <><Icon name="plus" px={12} />{label}</>}</button>;
  return <div className="n-buy"><div className="n-fx">
      <Drop label="Suburbs" multi find="Suburb" value={subs} opts={same([...new Set([...subList(b.suburbs), ...SUBURBS, ...subs])])} own={subName} pick={v => put({ suburbs: v, near: wide })} onShut={done} btn={row('Suburbs', subs.join(', ') + (subs.length && now.near ? ' and nearby' : ''))}
        foot={subs.length > 0 && <label className="np-k np-near"><input type="checkbox" checked={!!wide} onChange={e => put({ near: e.target.checked })} /><span>Surrounding areas{wide && near.length > 0 && <small>{near.join(', ')}</small>}</span></label>} /></div>
    <FactRows items={[{ k: 'bud', label: 'Budget', value: showRange(b.min, b.max) || undefined, type: { start: showRange(b.min, b.max), hint: '$900k to $1.2m', save: v => { const q = readRange(v); if (!q) return 'Type it like 900k to 1.2m'; save({ min: q.min, max: q.max }); } } }]} />
    <div className="n-fx n-r3">{ROOMS.map(([k, label, icon, top]) => <Drop key={k} label={label} value={b[k] ? [String(b[k])] : []} opts={upto(b[k], top)} pick={v => save({ [k]: +v[0] || undefined })} btn={p => <button data-on={b[k] ? '' : undefined} {...p}><Icon name={icon} px={16} />{b[k] ? `${b[k]}+` : label}</button>} />)}</div>
    <div className="n-fx"><Drop label="Type" multi value={now.types || []} opts={same([...new Set([...TYPES, ...(now.types || [])])])} pick={v => put({ types: v })} onShut={done} btn={row('Type', (now.types || []).join(', '))} />
      <Drop label="Must have" multi find="Find or add" value={have} opts={same([...new Set([...MUSTS, FLAT, ...(now.musts || [])])])} own={t => t.charAt(0).toUpperCase() + t.slice(1)} pick={v => put({ flat: v.includes(FLAT) || undefined, musts: v.filter(m => m !== FLAT) })} onShut={done} btn={row('Must have', have.join(', '))} />{children}</div></div>; }
