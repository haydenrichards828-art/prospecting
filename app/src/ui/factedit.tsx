// Editing What we know and Looking to buy, as the current app does (js/40-facts.js, index.html readBuy):
// each fact saves the moment it's picked or saved; prices read 1.4m, 950k, 1.4 or 950 the same way (js/35-money.js).
import { toBox } from './missed';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import { B, Foot, In, Lab, Two, useInPop } from '../next/pop';

const s = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', gap: space.s1, marginTop: space.s1 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: space.s1 },
  c: { height: '32px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  on: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  box: { height: '40px', paddingInline: space.s4, borderWidth: 0, outline: 'none',   // one block with its label (Hayden, 13 Dec): blue edge only while typing
    backgroundColor: { default: color.surface, ':hover': color.raised, ':focus': color.raised }, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', minWidth: 0, width: '100%', boxSizing: 'border-box', cursor: 'text' },
  area: { height: 'auto', minHeight: '64px', paddingBlock: '8px', resize: 'vertical', lineHeight: 1.45 },
  bad: { boxShadow: `inset 3px 0 0 ${color.bad}` },
  bar: { display: 'flex', gap: space.s1 },
  sp: { flexGrow: 1 },
  btn: { height: '36px', paddingInline: space.s4, borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  grey: { backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  red: { backgroundColor: { default: color.raised, ':hover': color.bad }, color: color.badText },
  hint: { fontSize: size.xs, color: color.text3, paddingInline: space.s4 },
  err: { fontSize: size.xs, color: color.badText, paddingInline: space.s4 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: space.s1 },
  grid3: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: space.s1 },
  field: { display: 'flex', flexDirection: 'column', minWidth: 0, backgroundColor: color.surface },
  lab: { fontSize: size.xs, fontWeight: 600, color: color.text2, paddingInline: space.s4, paddingTop: space.s3, paddingBottom: 0 },
  group: { display: 'flex', flexDirection: 'column', gap: space.s1, backgroundColor: color.surface, paddingBottom: space.s1 },
  sub: { display: 'inline-flex', alignItems: 'center', gap: space.s1, height: '32px', paddingLeft: space.s4, backgroundColor: color.accent, color: color.onColour, fontSize: size.sm, fontWeight: 600 },
  x: { width: '28px', height: '32px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: 'transparent', color: color.onColour, cursor: 'pointer', padding: 0 },
});

// ---- money, the current app's reading: m or k if typed, otherwise under 100 is millions, under 10,000 is thousands ----
export function readMoney(v: string): number | null | typeof NaN { const t = String(v || '').toLowerCase().replace(/[$,\s]/g, ''); if (!t) return null;
  const m = t.match(/^(\d+(?:\.\d+)?)(m|mil|million|k|thousand)?$/); if (!m) return NaN; let n = +m[1];
  if (/^m/.test(m[2] || '')) n *= 1e6; else if (/^(k|t)/.test(m[2] || '')) n *= 1e3; else if (n < 100) n *= 1e6; else if (n < 10000) n *= 1e3;
  return Math.round(n); }
export const showMoney = (v?: number | null) => !v ? '' : '$' + (v >= 1e6 ? Math.round(v / 1e4) / 100 + 'm' : Math.round(v / 1e3) + 'k');
const odd = (v: number) => v > 8e6 || v < 1e5;

export const TIMEFRAMES = ['Now', '0–1 month', '1–3 months', '3–6 months', '6–12 months', '12+ months', 'Unknown'];
const Bar = ({ onCancel, onSave, left }: { onCancel: () => void; onSave: () => void; left?: React.ReactNode }) =>
  <div {...stylex.props(s.bar)}>{left}<span {...stylex.props(s.sp)} /><button {...stylex.props(s.btn, s.grey)} onClick={onCancel}>Cancel</button><button {...stylex.props(s.btn, s.blue)} onClick={onSave}>Save</button></div>;

export function TimeframeEdit({ value, onPick }: { value?: string; onPick: (v: string) => void }) {
  return <div {...stylex.props(s.wrap)}><div {...stylex.props(s.chips)}>{TIMEFRAMES.map(t => <button key={t} {...stylex.props(s.c, value === t && s.on)} aria-pressed={value === t} onClick={() => onPick(t)}>{t}</button>)}</div></div>;
}
export function TextEdit({ value, placeholder, onSave, onCancel }: { value?: string; placeholder: string; onSave: (v: string) => void; onCancel: () => void }) {
  const [v, setV] = useState(value || ''), r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { r.current?.focus(); }, []);
  useEffect(() => { const t = r.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 240) + 'px'; } }, [v]);   // grows as you type (Hayden, 14 Dec)
  return <div {...stylex.props(s.wrap)}><textarea ref={r} {...stylex.props(s.box, s.area)} value={v} placeholder={placeholder} aria-label={placeholder} onChange={e => setV(e.target.value)}
    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onSave(v.trim()); if (e.key === 'Escape') onCancel(); }} />
    <Bar onCancel={onCancel} onSave={() => onSave(v.trim())} /></div>;
}
export function PriceEdit({ value, onSave, onCancel }: { value?: number | null; onSave: (v: number | null) => void; onCancel: () => void }) {
  const [v, setV] = useState(value ? showMoney(value) : ''), [err, setErr] = useState(''), r = useRef<HTMLInputElement>(null);
  useEffect(() => { r.current?.focus(); }, []);
  const n = readMoney(v);
  const go = () => { if (n !== null && Number.isNaN(n)) { setErr('Type the price like 1.4m or 950k'); toBox(r.current); return; } onSave(n as number | null); };
  return <div {...stylex.props(s.wrap)}><input ref={r} inputMode="decimal" autoComplete="off" {...stylex.props(s.box, !!err && s.bad)} value={v} placeholder="$1.4m" aria-label="Price they hope for"
    onChange={e => { setV(e.target.value); setErr(''); }} onKeyDown={e => { if (e.key === 'Enter') go(); if (e.key === 'Escape') onCancel(); }} />
    {err ? <span role="alert" {...stylex.props(s.err)}>{err}</span> : n && !Number.isNaN(n) ? <span {...stylex.props(s.hint)}>Saves as {showMoney(n)}{odd(n) ? '. Check the zeros' : ''}</span> : null}
    <Bar onCancel={onCancel} onSave={go} /></div>;
}

// ---- Looking to buy ----
export type BuyRaw = { min?: number; max?: number; beds?: number; baths?: number; cars?: number; types?: string[]; land?: number; flat?: boolean; musts?: string[]; suburbs?: string[] };
const TYPES = ['House', 'Apartment', 'Townhouse', 'Villa', 'Land'], MUSTS = ['No stairs', 'Granny flat', 'Pool', 'Ocean view', 'Double garage', 'Yard', 'Near school'];
const tog = (a: string[] = [], v: string) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
export function BuyEdit({ value, onSave, onCancel }: { value: BuyRaw; onSave: (b: BuyRaw) => void; onCancel: () => void }) {
  const [b, setB] = useState<BuyRaw>({ ...value }), [lo, setLo] = useState(value.min ? showMoney(value.min) : ''), [hi, setHi] = useState(value.max ? showMoney(value.max) : '');
  const [sub, setSub] = useState(''), [must, setMust] = useState(''), [err, setErr] = useState('');
  const num = (k: 'beds' | 'baths' | 'cars' | 'land') => (e: React.ChangeEvent<HTMLInputElement>) => setB(x => ({ ...x, [k]: +e.target.value || undefined }));
  const addSub = () => { const t = sub.trim().replace(/\s+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); if (t && !(b.suburbs || []).includes(t)) setB(x => ({ ...x, suburbs: [...(x.suburbs || []), t] })); setSub(''); };
  function go() { const mn = readMoney(lo), mx = readMoney(hi);
    if ((mn !== null && Number.isNaN(mn)) || (mx !== null && Number.isNaN(mx))) { toBox(Number.isNaN(mn) ? 'Price from' : 'Price up to'); return setErr('Type prices like 1.4m or 950k'); }
    const extra = must.trim(), t = sub.trim();
    const out: BuyRaw = { ...b, min: (mn as number) || undefined, max: (mx as number) || undefined, musts: [...(b.musts || []), ...(extra ? [extra] : [])],
      suburbs: t ? [...(b.suburbs || []), t.replace(/\b\w/g, c => c.toUpperCase())] : b.suburbs };
    (Object.keys(out) as (keyof BuyRaw)[]).forEach(k => { const v = out[k]; if (v == null || v === false || (Array.isArray(v) && !v.length)) delete out[k]; });
    onSave(out); }
  if (useInPop()) { const on = (l: string, yes: boolean, go: () => void) => <button key={l} type="button" aria-pressed={yes} onClick={go}>{l}</button>;
    return <div className="np-in" onKeyDown={e => { if (e.key === 'Enter' && !e.defaultPrevented && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); go(); } }}>
      <Two><In aria-label="Price from" inputMode="decimal" value={lo} placeholder="$900k" onChange={e => { setLo(e.target.value); setErr(''); }} /><In aria-label="Price up to" inputMode="decimal" value={hi} placeholder="$1.4m" onChange={e => { setHi(e.target.value); setErr(''); }} /></Two>
      {err && <span role="alert" className="np-err">{err}</span>}
      <Two><In aria-label="Beds at least" type="number" min={0} max={9} inputMode="numeric" value={b.beds || ''} onChange={num('beds')} /><In aria-label="Baths at least" type="number" min={0} max={9} inputMode="numeric" value={b.baths || ''} onChange={num('baths')} />
        <In aria-label="Cars at least" type="number" min={0} max={9} inputMode="numeric" value={b.cars || ''} onChange={num('cars')} /><In aria-label="Land at least (m²)" type="number" min={0} inputMode="numeric" value={b.land || ''} onChange={num('land')} /></Two>
      <div><Lab>Type</Lab><div className="np-s np-wr">{TYPES.map(t => on(t, (b.types || []).includes(t), () => setB(x => ({ ...x, types: tog(x.types, t) }))))}{on('Flat block', !!b.flat, () => setB(x => ({ ...x, flat: !x.flat })))}</div></div>
      <div><Lab>Must have</Lab><div className="np-s np-wr">{[...MUSTS, ...(b.musts || []).filter(m => !MUSTS.includes(m))].map(t => on(t, (b.musts || []).includes(t), () => setB(x => ({ ...x, musts: tog(x.musts, t) }))))}</div></div>
      <Two><In aria-label="Something else" value={must} placeholder="Press Enter to add" onChange={e => setMust(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && must.trim()) { e.preventDefault(); setB(x => ({ ...x, musts: [...new Set([...(x.musts || []), must.trim()])] })); setMust(''); } }} />
        <In aria-label="Suburb" value={sub} placeholder="Press Enter to add" onChange={e => setSub(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && sub.trim()) { e.preventDefault(); addSub(); } }} /></Two>
      {!!(b.suburbs || []).length && <div className="np-s np-wr">{(b.suburbs || []).map(t => <button key={t} type="button" aria-pressed aria-label={`Remove ${t}`} onClick={() => setB(x => ({ ...x, suburbs: (x.suburbs || []).filter(y => y !== t) }))}>{t}<Icon name="x" px={14} /></button>)}</div>}
      <Foot>{Object.keys(value).length > 0 && <B k="del" onClick={() => onSave({})}>Clear</B>}<B k="no" onClick={onCancel}>Cancel</B><B onClick={go}>Save</B></Foot></div>; }
  return <div {...stylex.props(s.wrap)}>
    <div {...stylex.props(s.grid)}>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Price from</span><input aria-label="Price from" inputMode="decimal" {...stylex.props(s.box)} value={lo} placeholder="$900k" onChange={e => { setLo(e.target.value); setErr(''); }} /></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Price up to</span><input aria-label="Price up to" inputMode="decimal" {...stylex.props(s.box)} value={hi} placeholder="$1.4m" onChange={e => { setHi(e.target.value); setErr(''); }} /></label></div>
    {err && <span role="alert" {...stylex.props(s.err)}>{err}</span>}
    <div {...stylex.props(s.grid3)}>
      {(['beds', 'baths', 'cars'] as const).map(k => <label key={k} {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>{k === 'beds' ? 'Beds' : k === 'baths' ? 'Baths' : 'Cars'} at least</span>
        <input type="number" min={0} max={9} inputMode="numeric" {...stylex.props(s.box)} value={b[k] || ''} onChange={num(k)} /></label>)}</div>
    <div {...stylex.props(s.group)}><span {...stylex.props(s.lab)}>Type</span><div {...stylex.props(s.chips)}>
      {TYPES.map(t => <button key={t} {...stylex.props(s.c, (b.types || []).includes(t) && s.on)} aria-pressed={(b.types || []).includes(t)} onClick={() => setB(x => ({ ...x, types: tog(x.types, t) }))}>{t}</button>)}
      <button {...stylex.props(s.c, !!b.flat && s.on)} aria-pressed={!!b.flat} onClick={() => setB(x => ({ ...x, flat: !x.flat }))}>Flat block</button></div></div>
    <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Land at least (m²)</span><input type="number" min={0} inputMode="numeric" {...stylex.props(s.box)} value={b.land || ''} onChange={num('land')} /></label>
    <div {...stylex.props(s.group)}><span {...stylex.props(s.lab)}>Must have</span><div {...stylex.props(s.chips)}>
      {[...MUSTS, ...(b.musts || []).filter(m => !MUSTS.includes(m))].map(t => <button key={t} {...stylex.props(s.c, (b.musts || []).includes(t) && s.on)} aria-pressed={(b.musts || []).includes(t)} onClick={() => setB(x => ({ ...x, musts: tog(x.musts, t) }))}>{t}</button>)}</div>
      <input {...stylex.props(s.box)} value={must} placeholder="Something else, press Enter" aria-label="Another must have" onChange={e => setMust(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && must.trim()) { e.preventDefault(); setB(x => ({ ...x, musts: [...new Set([...(x.musts || []), must.trim()])] })); setMust(''); } }} /></div>
    <div {...stylex.props(s.group)}><span {...stylex.props(s.lab)}>Suburbs</span>
      {!!(b.suburbs || []).length && <div {...stylex.props(s.chips)}>{(b.suburbs || []).map(t => <span key={t} {...stylex.props(s.sub)}>{t}<button {...stylex.props(s.x)} aria-label={`Remove ${t}`} onClick={() => setB(x => ({ ...x, suburbs: (x.suburbs || []).filter(y => y !== t) }))}><Icon name="x" px={14} /></button></span>)}</div>}
      <input {...stylex.props(s.box)} value={sub} placeholder="Add a suburb, press Enter" aria-label="Add a suburb" onChange={e => setSub(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSub(); } }} /></div>
    <Bar onCancel={onCancel} onSave={go} left={Object.keys(value).length ? <button {...stylex.props(s.btn, s.red)} onClick={() => onSave({})}>Clear</button> : undefined} />
  </div>;
}
