// What they want to buy (Hayden, 29 Dec: "neater, needs dropdowns, under 30 seconds"). Every answer is a press on a list; the only
// thing to type is a suburb, or a price or must have that isn't on the list. The same fields and the same saving as before.
import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '../ui/parts';
import { Anchored } from '../ui/float';
import { readMoney, showMoney, type BuyRaw } from '../ui/factedit';
import { SUBURBS, around, subList, subName } from '../suburbs';
import { toast } from '../live';
import { B, Foot } from './pop';

type O = { v: string; label: string };
function Drop({ label, value, opts, pick, multi, wide, find, own, near }: { label: string; value: string[]; opts: O[]; pick: (v: string[]) => void; multi?: boolean; wide?: boolean; find?: string; own?: (t: string) => string | null; near?: string }) {
  const [at, setAt] = useState<HTMLElement | null>(null), [q, setQ] = useState(''), [hi, setHi] = useState(-1), box = useRef<HTMLDivElement>(null), words = value.map(v => opts.find(o => o.v === v)?.label || v).join(', ');
  const shut = () => { setAt(null); setQ(''); setHi(-1); }, t = q.trim().toLowerCase(), hit = opts.filter(o => !t || o.label.toLowerCase().startsWith(t)).concat(t ? opts.filter(o => !o.label.toLowerCase().startsWith(t) && o.label.toLowerCase().includes(t)) : []), mine = t && own && (find === 'Price' || !hit.length) && !opts.some(o => o.label.toLowerCase() === t) ? own(q.trim()) : null, rows: O[] = [...hit, ...(mine ? [{ v: mine, label: find === 'Price' ? showMoney(+mine) : `Add ${mine}` }] : [])];
  const go = (v: string) => { if (!multi) { pick(v ? [v] : []); return shut(); } pick(value.includes(v) ? value.filter(x => x !== v) : [...value, v]); setQ(''); setHi(-1); };
  // opens where the answer usually is, not at the top of a long list
  useLayoutEffect(() => { if (!at) return; const id = requestAnimationFrame(() => { const b = box.current; b?.querySelector<HTMLElement>('[data-on]:not(.np-ck), [data-near]')?.scrollIntoView({ block: 'center' }); }); return () => cancelAnimationFrame(id); }, [at]);
  useLayoutEffect(() => { if (hi >= 0) box.current?.querySelectorAll('button')[hi]?.scrollIntoView({ block: 'nearest' }); }, [hi]);
  return <div className={'np-ro' + (wide ? ' np-w' : '')}><button type="button" className={'np-c np-pick' + (words ? '' : ' np-none')} aria-label={`${label}: ${words || 'any'}. Change`} aria-haspopup="listbox" aria-expanded={!!at} onClick={e => setAt(e.currentTarget)}><small>{label}</small>{words && <span>{words}</span>}<Icon name="down" px={16} /></button>
    {at && <Anchored at={at} plain title={label} label={label} width={at.offsetWidth} onClose={shut}><div className="np-menu np-full np-drop" onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setHi((hi + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % Math.max(1, rows.length)); } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); const r = rows[hi >= 0 ? hi : 0]; if (t || hi >= 0) { if (r) go(r.v); } else shut(); } }}>
      {find && <input className="np-find" autoFocus value={q} placeholder={find} aria-label={`${label}, ${find.toLowerCase()}`} autoComplete="off" onChange={e => { setQ(e.target.value); setHi(-1); }} />}
      <div ref={box} className="np-ls" role="listbox" aria-multiselectable={multi || undefined}>{!multi && !t && value.length > 0 && <button type="button" className="np-i" role="option" aria-selected={false} onClick={() => go('')}><span>Any</span></button>}
        {rows.map((o, i) => { const on = value.includes(o.v); return <button key={o.v} type="button" className="np-i" role="option" aria-selected={on} data-on={on || undefined} data-near={o.v === near && !value.length ? '' : undefined} data-highlighted={i === hi || undefined} onClick={() => go(o.v)}>{multi && <span className="np-ck" data-on={on || undefined}>{on && <Icon name="check" px={14} />}</span>}<span>{o.label}</span>{on && !multi && <Icon name="check" px={16} />}</button>; })}</div>
      {multi && <div className="np-f"><button type="button" className="np-b np-go" onClick={shut}>Done</button></div>}</div></Anchored>}</div>; }

const steps = (): number[] => { const a: number[] = []; for (let n = 3e5; n < 1.5e6; n += 5e4) a.push(n); for (let n = 1.5e6; n < 3e6; n += 1e5) a.push(n); for (let n = 3e6; n <= 6e6; n += 5e5) a.push(n); return a; };
const cash = (now?: number): O[] => [...new Set([...steps(), ...(now ? [now] : [])])].sort((a, b) => a - b).map(n => ({ v: String(n), label: showMoney(n) }));
const upto = (now: number | undefined, top: number): O[] => [...new Set([...Array(top).keys()].map(i => i + 1).concat(now || []))].sort((a, b) => a - b).map(n => ({ v: String(n), label: `${n} or more` }));
const LANDS = [200, 300, 400, 500, 600, 700, 800, 1000, 1500, 2000, 4000], FLAT = 'Flat block';
const same = (xs: string[]): O[] => xs.map(v => ({ v, label: v }));
const typed = (t: string) => { const n = readMoney(t); return n && !Number.isNaN(n) && n >= 5e4 ? String(n) : null; };
export function NextBuy({ value, onSave, onCancel, types, musts }: { value: BuyRaw; onSave: (b: BuyRaw) => void; onCancel: () => void; types: string[]; musts: string[] }) {
  const subs0 = subList(value.suburbs), [b, setB] = useState<BuyRaw>({ ...value, suburbs: subs0, near: subs0.length ? !!value.near : true }), one = (n?: number) => n ? [String(n)] : [], set = (k: 'min' | 'max' | 'beds' | 'baths' | 'cars' | 'land') => (v: string[]) => setB(x => ({ ...x, [k]: +v[0] || undefined }));
  const near = [...new Set((b.suburbs || []).flatMap(around))].filter(x => !(b.suburbs || []).includes(x)), all = [...new Set([...subs0, ...SUBURBS, ...(b.suburbs || [])])], have = [...(b.flat ? [FLAT] : []), ...(b.musts || [])];
  function save() { const out: BuyRaw = { ...b, near: b.near && !!(b.suburbs || []).length }; if (out.min && out.max && out.min > out.max) { [out.min, out.max] = [out.max, out.min]; toast('Swapped the two prices'); }
    (Object.keys(out) as (keyof BuyRaw)[]).forEach(k => { const v = out[k]; if (v == null || v === false || (Array.isArray(v) && !v.length)) delete out[k]; }); onSave(out); }
  return <div className="np-in">
    <div className="np-g" data-n="1"><Drop label="Suburbs" multi find="Suburb" value={b.suburbs || []} opts={same(all)} own={subName} pick={v => setB(x => ({ ...x, suburbs: v }))} /></div>
    {(b.suburbs || []).length > 0 && <label className="np-k np-near"><input type="checkbox" checked={!!b.near} onChange={e => { const on = e.target.checked; setB(x => ({ ...x, near: on })); }} /><span>Surrounding areas{b.near && near.length > 0 && <small>{near.join(', ')}</small>}</span></label>}
    <div className="np-g">
      <Drop label="Price from" find="Price" own={typed} near="700000" value={one(b.min)} opts={cash(b.min)} pick={set('min')} /><Drop label="Price up to" find="Price" own={typed} near={String(b.min || 1e6)} value={one(b.max)} opts={cash(b.max).filter(o => !b.min || +o.v >= b.min)} pick={set('max')} />
      <Drop label="Beds" value={one(b.beds)} opts={upto(b.beds, 6)} pick={set('beds')} /><Drop label="Baths" value={one(b.baths)} opts={upto(b.baths, 4)} pick={set('baths')} />
      <Drop label="Cars" value={one(b.cars)} opts={upto(b.cars, 4)} pick={set('cars')} /><Drop label="Land" value={one(b.land)} opts={[...new Set([...LANDS, ...(b.land ? [b.land] : [])])].sort((x, y) => x - y).map(n => ({ v: String(n), label: `${n.toLocaleString('en-AU')} m² or more` }))} pick={set('land')} />
      <Drop label="Type" multi value={b.types || []} opts={same([...new Set([...types, ...(b.types || [])])])} pick={v => setB(x => ({ ...x, types: v }))} />
      <Drop label="Must have" multi find="Find or add" value={have} opts={same([...new Set([...musts, FLAT, ...(b.musts || [])])])} own={t => t.charAt(0).toUpperCase() + t.slice(1)} pick={v => setB(x => ({ ...x, flat: v.includes(FLAT) || undefined, musts: v.filter(m => m !== FLAT) }))} /></div>
    <Foot>{Object.keys(value).some(k => k !== 'no') && <B k="del" onClick={() => onSave({})}>Clear</B>}<B k="no" onClick={onCancel}>Cancel</B><B onClick={save}>Save</B></Foot></div>; }
