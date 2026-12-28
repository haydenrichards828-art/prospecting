// Edit their details: the same boxes the current app has (js/88-edit-details.js): Name and a second owner, Phone and a
// second number, Address, Suburb, Type, Source. Delete on the left, Cancel then Save on the right (Hayden's rule).
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import { fmtPh, telTyped } from '../phone';
import { B, Foot, In, Pair, Sel, useInPop } from '../next/pop';

export const TYPES: [string, string][] = [['Potential Vendor', 'Seller'], ['Buyer', 'Buyer'], ['Buyer/Vendor', 'Buying and selling'], ['Investor', 'Investor'], ['Past Client', 'Past client'], ['Other', 'Other']];
export const SOURCES = ['Cold Call', 'Just Listed', 'Just Sold', 'Open Home', 'Database', 'Referral', 'Door Knock', 'Card Drop', 'Social Media', 'Website', 'Previous Buyer', 'Previous Seller'];
export type Det = { name: string; phone: string; address: string; suburb: string; lead_type: string; source: string };

// the same check the current app makes before a phone number is saved (js/03 phoneProblem)
export function phoneProblem(p: string) { const v = String(p || '').trim(); if (!v) return null;
  if (!/\d/.test(v)) return 'The phone box has no number in it.';
  if (/[A-Za-z]{2}/.test(v)) return 'The phone box has words in it. Names go in the name box.';
  const d = v.replace(/\D/g, '').length; if (d < 8) return 'That phone number is too short.'; if (d > 24) return 'That phone number is too long.'; return null; }
const splitName = (v: string) => { const p = String(v || '').split(/\s*(?:&|\band\b)\s*/i).map(x => x.trim()).filter(Boolean); return p.length === 2 ? p : [String(v || '').trim(), '']; };
const splitPh = (v: string) => { const p = String(v || '').split(/\s*[,/;]\s*/).map(x => x.trim()).filter(Boolean); return p.length > 1 ? [p[0], p[1]] : [String(v || '').trim(), '']; };

const s = stylex.create({
  form: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: space.s1 },
  wide: { gridColumn: '1 / -1' },
  field: { display: 'flex', flexDirection: 'column', minWidth: 0, backgroundColor: color.surface },
  lab: { fontSize: size.xs, fontWeight: 600, color: color.text2, paddingInline: space.s4, paddingTop: space.s3, paddingBottom: 0, backgroundColor: color.surface },
  // the box you type in is a darker well inside the block, with a grey left edge that turns blue when you're in it
  // (Hayden, 13 Dec: it must be more obvious that you can type)
  box: { height: '40px', paddingInline: space.s4, borderWidth: 0, outline: 'none',   // one block with its label (Hayden, 13 Dec): blue edge only while typing
    backgroundColor: { default: color.surface, ':hover': color.raised, ':focus': color.raised }, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', minWidth: 0, width: '100%', boxSizing: 'border-box', cursor: 'text' },
  pick: { cursor: 'pointer', paddingLeft: '8px' },   // the browser adds about 4px inside a dropdown, so its words line up with the others
  well: { paddingInline: 0, paddingBottom: 0, backgroundColor: color.surface, display: 'flex', flexDirection: 'column', gap: space.s1 },
  bad: { boxShadow: `inset 3px 0 0 ${color.bad}` },
  err: { fontSize: size.xs, color: color.badText, paddingInline: space.s2, paddingBlock: space.s1 },
  pair: { display: 'flex', flexDirection: 'column', backgroundColor: color.surface },
  row: { display: 'flex' },
  add: { height: '28px', display: 'flex', alignItems: 'center', gap: space.s2, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  rm: { width: '36px', height: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.bg, ':hover': color.hover }, color: color.text3, cursor: 'pointer' },
  bar: { display: 'flex', gap: space.s1, marginTop: space.s3 },
  sp: { flexGrow: 1 },
  btn: { height: '40px', paddingInline: space.s5, borderWidth: 0, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: space.s3 },
  grey: { backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  red: { backgroundColor: { default: color.raised, ':hover': color.bad }, color: color.badText },
  redOn: { backgroundColor: { default: color.bad, ':hover': color.bad }, color: color.onColour },
});

export function DetailsForm({ start, onSave, onCancel, onDelete }: { start: Det; onSave: (d: Det) => void; onCancel: () => void; onDelete: () => void }) {
  const [n1, n2s] = splitName(start.name), [p1, p2s] = splitPh(start.phone);
  const [d, setD] = useState({ ...start, name: n1, phone: fmtPh(p1) || p1 });
  const [n2, setN2] = useState<string | null>(n2s || null), [p2, setP2] = useState<string | null>(p2s ? fmtPh(p2s) || p2s : null);
  const [err, setErr] = useState(''), [sure, setSure] = useState(false);
  const first = useRef<HTMLInputElement>(null), ph = useRef<HTMLInputElement>(null);
  useEffect(() => { const go = () => first.current?.focus(); go(); if (!first.current?.closest('.np')) return; const t = setTimeout(go, 80); return () => clearTimeout(t); }, []);   // again once the menu that opened it has given its focus back
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3000); return () => clearTimeout(t); }, [sure]);
  const set = (k: keyof Det) => (e: { target: HTMLInputElement | HTMLSelectElement }) => { const nv = k === 'phone' ? telTyped(e as { target: HTMLInputElement }) : e.target.value; setD(x => ({ ...x, [k]: nv })); if (k === 'phone') setErr(''); };
  const tidy = (v: string) => fmtPh(v) || v;
  function save() { const out: Det = { ...d, name: [d.name.trim(), (n2 || '').trim()].filter(Boolean).join(' & '), phone: [d.phone.trim(), (p2 || '').trim()].filter(Boolean).join(', '),
      address: d.address.trim(), suburb: d.suburb.trim() };
    const bad = phoneProblem(out.phone); if (bad) { setErr(bad); ph.current?.focus(); return; } onSave(out); }
  const keys = (e: React.KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onCancel(); } if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); save(); } };
  const pop = useInPop();
  if (pop) return <div className="np-in" onKeyDown={keys}><div className="np-g">
      <Pair a={{ label: 'Name', kind: 'owner', one: d.name, setOne: set('name'), two: n2, setTwo: setN2, ref: first }} b={{ label: 'Phone', kind: 'number', one: d.phone, setOne: set('phone'), two: p2, setTwo: setP2, typed: telTyped, tidy: () => { if (d.phone) setD(x => ({ ...x, phone: tidy(x.phone) })); }, tidy2: () => { if (p2) setP2(tidy(p2)); }, tel: true, bad: !!err, ref: ph }} />
      {err && <span role="alert" className="np-err np-w">{err}</span>}
      <In aria-label="Address" value={d.address} onChange={set('address')} autoComplete="off" /><In aria-label="Suburb" value={d.suburb} onChange={set('suburb')} autoComplete="off" />
      <Sel aria-label="Type" value={d.lead_type} onChange={set('lead_type')}><option value="">Not set</option>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Sel><Sel aria-label="Source" value={d.source} onChange={set('source')}><option value="">Not set</option>{SOURCES.map(v => <option key={v} value={v}>{v}</option>)}</Sel>
    </div><Foot><B k="del" onClick={() => sure ? onDelete() : setSure(true)}>{sure ? 'Tap again to delete' : 'Delete'}</B><B k="no" onClick={onCancel}>Cancel</B><B onClick={save}>Save</B></Foot></div>;
  const extra = (v: string | null, setV: (x: string | null) => void, add: string, tel?: boolean) => v === null
    ? <button type="button" {...stylex.props(s.add)} onClick={() => setV('')}><Icon name="plus" px={14} />{add}</button>
    : <div {...stylex.props(s.row)}><input {...stylex.props(s.box)} value={v} onChange={e => setV(tel ? telTyped(e) : e.target.value)} onBlur={tel ? () => v && setV(tidy(v)) : undefined} aria-label={add} inputMode={tel ? 'tel' : undefined} autoComplete="off" autoFocus={v === ''} />
      <button type="button" {...stylex.props(s.rm)} aria-label="Remove" onClick={() => setV(null)}><Icon name="x" px={14} /></button></div>;
  return <div {...stylex.props(s.form)} onKeyDown={keys}>
    <div {...stylex.props(s.grid)}>
      <label {...stylex.props(s.field, s.pair)}><span {...stylex.props(s.lab)}>Name</span><span {...stylex.props(s.well)}><input ref={first} {...stylex.props(s.box)} value={d.name} onChange={set('name')} autoComplete="off" />{extra(n2, setN2, 'Add owner')}</span></label>
      <label {...stylex.props(s.field, s.pair)}><span {...stylex.props(s.lab)}>Phone</span><span {...stylex.props(s.well)}><input ref={ph} {...stylex.props(s.box, !!err && s.bad)} value={d.phone} onChange={set('phone')} onBlur={() => d.phone && setD(x => ({ ...x, phone: tidy(x.phone) }))} inputMode="tel" autoComplete="off" aria-invalid={!!err} />
        {err && <span role="alert" {...stylex.props(s.err)}>{err}</span>}{extra(p2, setP2, 'Add number', true)}</span></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Address</span><span {...stylex.props(s.well)}><input {...stylex.props(s.box)} value={d.address} onChange={set('address')} autoComplete="off" /></span></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Suburb</span><span {...stylex.props(s.well)}><input {...stylex.props(s.box)} value={d.suburb} onChange={set('suburb')} autoComplete="off" /></span></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Type</span><span {...stylex.props(s.well)}><select {...stylex.props(s.box, s.pick)} value={d.lead_type} onChange={set('lead_type')}><option value="">Not set</option>{TYPES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></span></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Source</span><span {...stylex.props(s.well)}><select {...stylex.props(s.box, s.pick)} value={d.source} onChange={set('source')}><option value="">Not set</option>{SOURCES.map(v => <option key={v} value={v}>{v}</option>)}</select></span></label>
    </div>
    <div {...stylex.props(s.bar)}>
      <button type="button" {...stylex.props(s.btn, sure ? s.redOn : s.red)} onClick={() => sure ? onDelete() : setSure(true)}>{sure ? 'Tap again to delete' : 'Delete'}</button>
      <span {...stylex.props(s.sp)} />
      <button type="button" {...stylex.props(s.btn, s.grey)} onClick={onCancel}>Cancel</button>
      <button type="button" {...stylex.props(s.btn, s.blue)} onClick={save}>Save</button>
    </div>
  </div>;
}
