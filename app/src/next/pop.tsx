// Every pop up in the new look is made of these (28 Dec, Hayden picked number 2 on the pop up design page; the numbers are in
// docs/design/new-screens.md). A form keeps its own code: In, Area, Sel, B, Foot and Two are the plain input, textarea, select,
// button and divs it always had, and only turn into the new cells and buttons inside a pop up on the new screens. The old look
// and anything outside a pop up get exactly the element they had before.
//   In, Area, Sel   a cell: the label sits in the middle until there's something in it, then moves up. It never goes away.
//   Foot, B         the bar at the bottom. k: go (blue), no (grey), del (grey with red words, on the left), bad (red)
//   Two             cells side by side
import { Children, isValidElement, useContext, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Icon, Menu } from '../ui/parts';
import { Cal, clock, dateWords } from './cal';
import { InPop } from './look';
import './pop.css';

type Any = Record<string, unknown>;
const bare = (p: object) => { const { className, style, 'data-style-src': _, ...r } = p as Any; void className; void style; void _; return r; };
const cls = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function In({ wide, end, hint, bad, ...p }: ComponentProps<'input'> & { wide?: boolean; end?: ReactNode; hint?: string; bad?: boolean }) {
  const pop = useContext(InPop);
  if (!pop || p.type === 'checkbox' || p.type === 'radio' || p.type === 'file') return <input {...p} />;
  if (p.type === 'datetime-local') return <When p={p} wide={wide} />;
  if (p.type === 'time') return <Times p={p} />;
  const r = bare(p) as ComponentProps<'input'>, label = (p['aria-label'] || p.placeholder || '') as string, eg = hint || (p.placeholder && p.placeholder !== label ? p.placeholder : ' ');
  return <label className={cls('np-c', wide && 'np-w', bad && 'np-bad', !!end && 'np-e')}><input {...r} placeholder={eg} spellCheck={p.spellCheck ?? false} /><small>{label}</small>{end}</label>;
}
export function Area({ wide = true, ...p }: ComponentProps<'textarea'> & { wide?: boolean }) {
  if (!useContext(InPop)) return <textarea {...p} />;
  const r = bare(p) as ComponentProps<'textarea'>, label = (p['aria-label'] || p.placeholder || '') as string;
  return <label className={cls('np-c np-t', wide && 'np-w')}><textarea {...r} placeholder=" " /><small>{label}</small></label>;
}
// our own list under the cell, as wide as the cell, instead of the browser's
type Opt = { v: string; label: string };
const opts = (c: ReactNode): Opt[] => Children.toArray(c).flatMap(x => { if (!isValidElement(x)) return []; const q = x.props as { value?: string | number; children?: ReactNode; label?: string };
  if (x.type === 'option') { const t = Children.toArray(q.children).join(''); return [{ v: String(q.value ?? t), label: t }]; } return opts(q.children); });
export function Sel({ wide, ...p }: ComponentProps<'select'> & { wide?: boolean }) {
  const pop = useContext(InPop), [at, setAt] = useState<HTMLElement | null>(null);
  if (!pop) return <select {...p} />;
  const list = opts(p.children), v = String(p.value ?? ''), on = list.find(x => x.v === v), label = (p['aria-label'] || list.find(x => !x.v)?.label || '') as string, empty = !on || !on.v;
  return <div className={cls('np-ro', wide && 'np-w')}><button type="button" className={cls('np-c np-pick', empty && 'np-none')} aria-label={`${label}: ${on?.label || 'not set'}. Change`} aria-haspopup="menu" aria-expanded={!!at} disabled={p.disabled} onClick={e => setAt(e.currentTarget)}>
      <small>{label}</small>{!empty && <span>{on!.label}</span>}<Icon name="down" px={16} /></button>
    {at && <Menu at={at} items={list.map(x => ({ v: x.v || '\0', label: x.v ? x.label : 'Not set', on: x.v === v }))} onClose={() => setAt(null)} onPick={x => { setAt(null); p.onChange?.({ target: { value: x === '\0' ? '' : x }, currentTarget: { value: x === '\0' ? '' : x } } as never); }} />}</div>;
}
// a time of day, from our own list of half hours
const HALF = [...Array(31).keys()].map(i => `${String(6 + (i >> 1)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
function Times({ p }: { p: ComponentProps<'input'> }) { const v = String(p.value || '').slice(0, 5);
  return <Sel aria-label={p['aria-label']} value={v} onChange={p.onChange as never}><option value="">Not set</option>{[...new Set([...HALF, ...(v ? [v] : [])])].sort().map(t => <option key={t} value={t}>{clock(t)}</option>)}</Sel>; }
// a day and a time, on our calendar. The value stays the browser's own shape, 2026-12-29T10:00
function When({ p, wide }: { p: ComponentProps<'input'>; wide?: boolean }) { const [at, setAt] = useState<HTMLElement | null>(null), v = String(p.value || ''), label = (p['aria-label'] || '') as string;
  return <div className={cls('np-ro', wide && 'np-w')}><button type="button" className={cls('np-c np-pick', !v && 'np-none')} aria-label={`${label}: ${v ? dateWords(v.slice(0, 10), v.slice(11, 16)) : 'not set'}. Change`} aria-haspopup="dialog" aria-expanded={!!at} onClick={e => setAt(e.currentTarget)}><small>{label}</small>{v && <span>{dateWords(v.slice(0, 10), v.slice(11, 16))}</span>}<Icon name="down" px={16} /></button>
    {at && <Cal at={at} label={label} day={v.slice(0, 10) || undefined} time={v.slice(11, 16) || '10:00'} must onClose={() => setAt(null)} onGo={(d, t) => { setAt(null); p.onChange?.({ target: { value: `${d}T${t}` } } as never); }} />}</div>; }

export function B({ k = 'go', ...p }: ComponentProps<'button'> & { k?: 'go' | 'no' | 'del' | 'bad' | 'row' }) {
  if (!useContext(InPop)) return <button {...p} />;
  return <button type="button" {...bare(p) as ComponentProps<'button'>} className={k === 'row' ? 'np-r' : 'np-b np-' + k} />;
}
// cancel: the new design always has a Cancel beside the main button; old boxes with one full width button had none
export function Foot({ cancel, children, only, ...p }: ComponentProps<'div'> & { cancel?: () => void; only?: boolean }) {
  if (!useContext(InPop)) return only ? <>{children}</> : <div {...p}>{children}</div>;
  return <div className="np-f">{cancel && <button type="button" className="np-b np-no" onClick={cancel}>Cancel</button>}{children}</div>;
}
export function Two({ children, n, only, ...p }: ComponentProps<'div'> & { n?: number; only?: boolean }) {
  if (!useContext(InPop)) return only ? <>{children}</> : <div {...p}>{children}</div>;
  return <div className="np-g" data-n={n}>{children}</div>;
}
// one of a few: joined, all on one line, the picked one dark blue
export function Seg<T>({ items, on, pick, label }: { items: [T, string][]; on: T | null; pick: (v: T) => void; label: string }) {
  return <div role="group" aria-label={label} className="np-s">{items.map(([v, l]) => <button key={String(v)} type="button" aria-pressed={on === v} onClick={() => pick(v)}>{l}</button>)}</div>;
}
export const Lab = ({ children }: { children: ReactNode }) => <div className="np-l">{children}</div>;
export const useInPop = () => useContext(InPop);

// a second owner or number: a plus on the first cell until it's asked for, then its own full cell. Left empty, it goes again.
export function Pair({ a, b }: { a: Duo; b: Duo }) { const both = a.two === null && b.two === null;
  const cell = (d: Duo) => <label className={cls('np-c', !!d.bad && 'np-bad', both && 'np-ap')}><input ref={d.ref} value={d.one} onChange={d.setOne} onBlur={d.tidy} placeholder=" " inputMode={d.tel ? 'tel' : undefined} autoComplete="off" spellCheck={false} aria-label={d.label} aria-invalid={!!d.bad} /><small>{d.label}</small></label>;
  const plus = (d: Duo) => <button type="button" className="np-ad" onClick={() => d.setTwo('')} aria-label={`Add a second ${d.kind}`}><Icon name="plus" px={16} /></button>;
  return <>{[a, b].map(d => <div key={d.label} className="np-ro">{cell(d)}{both && plus(d)}</div>)}
    {!both && [a, b].map(d => d.two === null ? <button key={d.label + 2} type="button" className="np-pl" aria-label={`Add a second ${d.kind}`} onClick={() => d.setTwo('')}><Icon name="plus" px={16} /></button> : <Second key={d.label + 2} d={d} />)}</>;
}
type Duo = { label: string; kind: 'owner' | 'number'; one: string; setOne: (e: React.ChangeEvent<HTMLInputElement>) => void; two: string | null; setTwo: (v: string | null) => void; typed?: (e: React.ChangeEvent<HTMLInputElement>) => string; tidy?: () => void; tidy2?: () => void; tel?: boolean; bad?: boolean; ref?: React.Ref<HTMLInputElement> };
function Second({ d }: { d: Duo }) { const box = useRef<HTMLDivElement>(null), i = useRef<HTMLInputElement>(null), [had] = useState(!!d.two), now = useRef(d); now.current = d;
  useEffect(() => { if (!had) i.current?.focus(); }, [had]);
  // it only goes once the press that left it has landed, so nothing moves under the pointer
  const gone = () => { d.tidy2?.(); const away = () => setTimeout(() => { if (!(now.current.two || '').trim() && box.current && !box.current.contains(document.activeElement)) now.current.setTwo(null); }); addEventListener('click', away, { once: true }); setTimeout(() => { removeEventListener('click', away); if (box.current && !document.querySelector(':active')) away(); }, 400); };
  return <div ref={box} className="np-ro np-new"><label className={cls('np-c np-e')}><input ref={i} value={d.two || ''} onChange={e => d.setTwo(d.typed ? d.typed(e) : e.target.value)} onBlur={gone} placeholder=" " inputMode={d.tel ? 'tel' : undefined} autoComplete="off" spellCheck={false} aria-label={`Second ${d.kind}`} /><small>Second {d.kind}</small></label>
    <button type="button" className="np-rm" aria-label={`Remove second ${d.kind}`} onClick={() => d.setTwo(null)}><Icon name="x" px={16} /></button></div>; }
// a row with a switch, and the coloured icon tile that rows in the old boxes start with (the new ones have words only)
export const Switch = ({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) => <button type="button" role="switch" aria-checked={on} className="np-r" onClick={onClick}><span>{label}</span><i className="np-sw" /></button>;
export const Tile = (p: ComponentProps<'span'>) => useContext(InPop) ? null : <span {...p} />;
// any other piece: its own look before, one class in a pop up
export function Bit({ as: T = 'div', c, ...p }: ComponentProps<'div'> & { as?: 'div' | 'span' | 'label' | 'a' | 'ol' | 'ul' | 'b'; c: string; htmlFor?: string; href?: string; target?: string; rel?: string }) { const pop = useContext(InPop), E = T as 'div'; return <E {...pop ? { ...bare(p), className: c } : p} />; }
