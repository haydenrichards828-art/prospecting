// Small pickers that open under a button in the lead panel: when to follow up, and adding a tag.
// Follow up as the current app has it (js/87-lead-head.js): quick days, any date, an optional time; "No time" keeps just the day.

import * as stylex from '@stylexjs/stylex';
import { Icon } from './parts';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Anchored } from './float';
import { isPhone } from './stack';
import { InPop, isNext } from '../next/look';

const s = stylex.create({
  pop: { width: '300px', padding: space.s3, backgroundColor: color.raised, display: 'flex', flexDirection: 'column', gap: space.s2 },
  title: { fontSize: size.xs, fontWeight: 600, color: color.text2, paddingInline: space.s1 },
  quick: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: space.s1 },
  q: { height: '36px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  qOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space.s1 },
  box: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, paddingInline: '9px', borderWidth: 0, borderLeftWidth: '3px', borderLeftStyle: 'solid', borderLeftColor: { default: color.lineStrong, ':focus': color.accent }, outline: 'none',
    backgroundColor: color.bg, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', minWidth: 0, width: '100%', boxSizing: 'border-box' },
  bar: { display: 'flex', gap: space.s1, marginTop: space.s1 },
  sp: { flexGrow: 1 },
  btn: { height: '36px', paddingInline: space.s4, borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  grey: { backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  sugg: { display: 'flex', flexWrap: 'wrap', gap: space.s1 },
  tl: { display: 'flex', flexDirection: 'column', maxHeight: { default: '280px', '@media (max-width: 700px)': 'none' }, overflowY: { default: 'auto', '@media (max-width: 700px)': 'visible' } },
  tr: { display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, height: { default: '34px', '@media (max-width: 700px)': '46px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': 0 }, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', fontSize: { default: size.sm, '@media (max-width: 700px)': size.md }, textAlign: 'left', cursor: 'pointer', flexShrink: 0 },
  trOn: { backgroundColor: { default: color.hover, '@media (max-width: 700px)': 'transparent' } },
  trOff: { color: color.text4, cursor: 'default' },
  ck: { width: { default: '16px', '@media (max-width: 700px)': '20px' }, height: { default: '16px', '@media (max-width: 700px)': '20px' }, display: 'grid', placeItems: 'center', borderRadius: '3px', boxShadow: `inset 0 0 0 1.5px ${color.text3}`, color: color.onColour, flexShrink: 0 },
  ckOn: { backgroundColor: color.accent, boxShadow: 'none' },
  tdot: { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: color.winText, flexShrink: 0 },
  tn: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  ft: { paddingTop: { default: space.s3, '@media (max-width: 700px)': space.s5 }, paddingBottom: space.s1, paddingInline: { default: space.s3, '@media (max-width: 700px)': 0 } },
  none: { padding: space.s3, color: color.text3, fontSize: size.sm },
  s1: { height: '28px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});

// w: a wider drop (Stock filters); it lines up with the button's right edge and never runs off a phone screen
const nx = (c: string, p: object, d?: object) => isNext() ? { className: c, ...d } : p;
export const Pop = ({ at, onClose, children, label, w }: { at: HTMLElement; onClose: () => void; children: React.ReactNode; label: string; w?: number }) =>
  isNext() ? <Anchored plain at={at} onClose={onClose} title={label} label={label} width={w || Math.max(300, at.offsetWidth <= 440 ? at.offsetWidth : 0)} align={w ? 'end' : 'start'}><div className="np-menu np-full"><InPop.Provider value={true}>{children}</InPop.Provider></div></Anchored> :
  <Anchored at={at} onClose={onClose} title={label} label={label} width={w || 300} align={w ? 'end' : 'start'} xs={s.pop}>{children}</Anchored>;

const TZ = 'Australia/Sydney';
export const dayKey = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('en-CA', { timeZone: TZ }); };
// Tags the Linear way (Hayden, 13 Dec): type to find or add, a tick beside each tag, each with its coloured dot. Ticking
// and unticking saves straight away and the list stays open; Remove all tags clears them. Enter ticks the highlighted one,
// or adds a new tag with what you typed; arrow keys move.
// roles (28 Dec): on the new screens the kind of person sits at the top of the same list, one at a time
export function TagPicker({ at, have, all, onSet, onClose, roles, onRole }: { at: HTMLElement; have: string[]; all: string[]; onSet: (tags: string[]) => void; onClose: () => void; roles?: { v: string; label: string; dot: string; on: boolean }[]; onRole?: (v: string) => void }) {
  const [role, setRole] = useState(roles?.find(r => r.on)?.v || '');
  const [v, setV] = useState(''), [sel, setSel] = useState<string[]>(have), [hi, setHi] = useState(0), i = useRef<HTMLInputElement>(null);
  // 15 Dec (Linear's label picker): the order is fixed while it is open, so ticking or unticking never moves a tag from
  // under the pointer; the ticked ones sit together at the top the next time it opens
  const [first] = useState(have), [all0] = useState(all), known = new Set([...first, ...all0].map(x => x.toLowerCase()));
  useEffect(() => { if (!isPhone()) i.current?.focus(); }, []);   // a phone shows the list first, not its keyboard
  const q = v.trim().toLowerCase(), has = (t: string) => sel.some(x => x.toLowerCase() === t.toLowerCase());
  const seen = new Set<string>(), list = [...first, ...sel.filter(x => !known.has(x.toLowerCase())), ...all0].filter(t => { const k = t.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return !q || k.includes(q); });
  const clean = v.trim().replace(/\s+/g, ' ').slice(0, 30), canAdd = !!clean && !seen.has(clean.toLowerCase());
  const rl = (roles || []).filter(r => !q || r.label.toLowerCase().includes(q)), rows: { t: string; add?: boolean; role?: { v: string; dot: string } }[] = [...rl.map(r => ({ t: r.label, role: r })), ...list.slice(0, 40).map(t => ({ t })), ...(canAdd ? [{ t: clean, add: true }] : [])];
  const put = (n: string[]) => { setSel(n); onSet(n); };
  const press = (r: { t: string; role?: { v: string } }) => { if (r.role) { if (role !== r.role.v) { setRole(r.role.v); onRole?.(r.role.v); } } else flip(r.t); };
  const flip = (t: string) => { if (has(t)) put(sel.filter(x => x.toLowerCase() !== t.toLowerCase())); else if (sel.length < 12) { put([...sel, t]); setV(''); } };
  return <Pop at={at} onClose={onClose} label="Tags">
    <input ref={i} {...nx('np-find', stylex.props(s.box))} value={v} maxLength={30} placeholder="Change or add tags" aria-label="Change or add tags" onChange={e => { setV(e.target.value); setHi(0); }}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(rows.length - 1, h + 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(0, h - 1)); }
        else if (e.key === 'Enter') { e.preventDefault(); const r = rows[hi]; if (r) press(r); } }} />
    <div {...nx('np-ls', stylex.props(s.tl))} role="listbox" aria-multiselectable="true">{rows.map((r, n) => <button key={(r.role ? '@' : '') + r.t + (r.add ? '+' : '')} role="option" aria-selected={r.role ? role === r.role.v : !r.add && has(r.t)} onMouseEnter={() => setHi(n)} onClick={() => press(r)} {...nx('np-i' + (n === hi ? ' np-hi' : ''), stylex.props(s.tr, n === hi && s.trOn))}>
      {r.role ? <><span {...nx('np-ck', stylex.props(s.ck, role === r.role.v && s.ckOn), { 'data-on': role === r.role.v || undefined })}>{role === r.role.v && <Icon name="check" px={14} />}</span><i {...stylex.props(s.tdot)} style={{ backgroundColor: r.role.dot }} /><span {...stylex.props(s.tn)}>{r.t}</span></> : r.add ? <><Icon name="plus" px={14} /><span>Add tag <b>{r.t}</b></span></> : <><span {...nx('np-ck', stylex.props(s.ck, has(r.t) && s.ckOn), { 'data-on': has(r.t) || undefined })}>{has(r.t) && <Icon name="check" px={14} />}</span><i {...stylex.props(s.tdot)} /><span {...stylex.props(s.tn)}>{r.t}</span></>}
    </button>)}{!rows.length && <span {...nx('np-gl', stylex.props(s.none))}>No tags yet. Type one to add it.</span>}</div>
    {!q && (first.length > 0 || sel.length > 0) && <button {...nx('np-i np-last', stylex.props(s.tr, !sel.length && s.trOff))} disabled={!sel.length} onClick={() => put([])}><Icon name="x" px={isNext() ? 16 : 14} /><span>Remove all tags</span></button>}
  </Pop>;
}


// the Leads filter: one search box, then Type, Suburb and Tag lists with a tick each; ticking filters straight away
export function FilterPop({ at, groups, onClose, onClear }: { at: HTMLElement; groups: { title: string; all: string[]; have: string[]; onSet: (v: string[]) => void }[]; onClose: () => void; onClear: () => void }) {
  const [v, setV] = useState(''), i = useRef<HTMLInputElement>(null); useEffect(() => { if (!isPhone()) i.current?.focus(); }, []);   // a phone shows the list first, not its keyboard
  const q = v.trim().toLowerCase(), any = groups.some(g => g.have.length), [had] = useState(any);   // Clear stays put once shown, so the list never jumps
  return <Pop at={at} onClose={onClose} label="Filter">
    <input ref={i} {...nx('np-find', stylex.props(s.box))} value={v} placeholder="Find a type, suburb or tag" aria-label="Find a filter" onChange={e => setV(e.target.value)} />
    <div {...nx('np-ls', stylex.props(s.tl))}>{groups.map(g => { const list = g.all.filter(t => !q || t.toLowerCase().includes(q)); if (!list.length) return null;
      return <div key={g.title} role="group" aria-label={g.title}><div {...nx('np-gl', stylex.props(s.title, s.ft))}>{g.title}</div>{list.map(t => { const on = g.have.includes(t);
        return <button key={t} role="checkbox" aria-checked={on} {...nx('np-i', stylex.props(s.tr))} onClick={() => g.onSet(on ? g.have.filter(x => x !== t) : [...g.have, t])}>
          <span {...nx('np-ck', stylex.props(s.ck, on && s.ckOn), { 'data-on': on || undefined })}>{on && <Icon name="check" px={14} />}</span><span {...stylex.props(s.tn)}>{t}</span></button>; })}</div>; })}</div>
    {(any || had) && !q && <button {...nx('np-i np-last', stylex.props(s.tr, !any && s.trOff))} disabled={!any} onClick={onClear}><Icon name="x" px={isNext() ? 16 : 14} /><span>Clear filters</span></button>}
  </Pop>;
}
