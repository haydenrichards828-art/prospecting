// Small pickers that open under a button in the lead panel: when to follow up, and adding a tag.
// Follow up as the current app has it (js/87-lead-head.js): quick days, any date, an optional time; "No time" keeps just the day.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';

const s = stylex.create({
  shade: { position: 'fixed', inset: 0, zIndex: 49 },
  pop: { position: 'fixed', zIndex: 50, width: '300px', padding: space.s3, backgroundColor: color.raised, display: 'flex', flexDirection: 'column', gap: space.s2 },
  title: { fontSize: size.xs, fontWeight: 600, color: color.text2, paddingInline: space.s1 },
  quick: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: space.s1 },
  q: { height: '36px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  qOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space.s1 },
  box: { height: '36px', paddingInline: '9px', borderWidth: 0, borderLeftWidth: '3px', borderLeftStyle: 'solid', borderLeftColor: { default: color.lineStrong, ':focus': color.accent }, outline: 'none',
    backgroundColor: color.bg, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', minWidth: 0, width: '100%', boxSizing: 'border-box' },
  bar: { display: 'flex', gap: space.s1, marginTop: space.s1 },
  sp: { flexGrow: 1 },
  btn: { height: '36px', paddingInline: space.s4, borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  grey: { backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  sugg: { display: 'flex', flexWrap: 'wrap', gap: space.s1 },
  s1: { height: '28px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});

export function Pop({ at, onClose, children, label }: { at: HTMLElement; onClose: () => void; children: React.ReactNode; label: string }) {
  const r = at.getBoundingClientRect(), left = Math.max(8, Math.min(r.left, innerWidth - 316)), top = r.bottom + 300 > innerHeight ? Math.max(8, r.top - 304) : r.bottom + 4;
  return <><div {...stylex.props(s.shade)} onClick={onClose} />
    <div role="dialog" aria-label={label} {...stylex.props(s.pop)} style={{ top, left }} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>{children}</div></>;
}

const TZ = 'Australia/Sydney';
export const dayKey = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('en-CA', { timeZone: TZ }); };
const QUICK: [string, number][] = [['Today', 0], ['Tomorrow', 1], ['3 days', 3], ['1 week', 7], ['2 weeks', 14], ['1 month', 30]];

export function FollowUpPicker({ at, day, time, onSave, onClose }: { at: HTMLElement; day?: string; time?: string; onSave: (day: string, time: string | null) => void; onClose: () => void }) {
  const [d, setD] = useState(day && day >= dayKey(0) ? day : ''), [t, setT] = useState(time ? time.slice(0, 5) : '');
  return <Pop at={at} onClose={onClose} label="Follow up">
    <span {...stylex.props(s.title)}>Follow up</span>
    <div {...stylex.props(s.quick)}>{QUICK.map(([label, n]) => { const k = dayKey(n); return <button key={label} {...stylex.props(s.q, d === k && s.qOn)} onClick={() => setD(k)}>{label}</button>; })}</div>
    <div {...stylex.props(s.row)}><input type="date" aria-label="Date" {...stylex.props(s.box)} value={d} min={dayKey(0)} onChange={e => setD(e.target.value)} />
      <input type="time" aria-label="Time" step={900} {...stylex.props(s.box)} value={t} onChange={e => setT(e.target.value)} /></div>
    <div {...stylex.props(s.bar)}>{t && <button {...stylex.props(s.btn, s.grey)} onClick={() => setT('')}>No time</button>}<span {...stylex.props(s.sp)} />
      <button {...stylex.props(s.btn, s.grey)} onClick={onClose}>Cancel</button><button {...stylex.props(s.btn, s.blue)} disabled={!d} onClick={() => d && onSave(d, t || null)}>Save</button></div>
  </Pop>;
}

export function TagPicker({ at, have, all, onAdd, onClose }: { at: HTMLElement; have: string[]; all: string[]; onAdd: (t: string) => void; onClose: () => void }) {
  const [v, setV] = useState(''), i = useRef<HTMLInputElement>(null);
  useEffect(() => { i.current?.focus(); }, []);
  const lower = new Set(have.map(x => x.toLowerCase())), q = v.trim().toLowerCase();
  const sugg = all.filter(t => !lower.has(t.toLowerCase()) && (!q || t.toLowerCase().includes(q))).slice(0, 12);
  const go = (t: string) => { const c = t.trim().replace(/\s+/g, ' ').slice(0, 30); if (c) onAdd(c); };
  return <Pop at={at} onClose={onClose} label="Add a tag">
    <input ref={i} {...stylex.props(s.box)} value={v} maxLength={30} placeholder="Type a tag, press Enter" aria-label="New tag" onChange={e => setV(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); go(v); } }} />
    {!!sugg.length && <div {...stylex.props(s.sugg)}>{sugg.map(t => <button key={t} {...stylex.props(s.s1)} onClick={() => go(t)}>{t}</button>)}</div>}
  </Pop>;
}

// booking an appraisal: a day (quick picks or any date) and a time, default 10am
export function ApptPicker({ at, onBook, onClose }: { at: HTMLElement; onBook: (local: string) => void; onClose: () => void }) {
  const [d, setD] = useState(dayKey(1)), [t, setT] = useState('10:00');
  return <Pop at={at} onClose={onClose} label="Book an appraisal">
    <span {...stylex.props(s.title)}>Book an appraisal</span>
    <div {...stylex.props(s.quick)}>{QUICK.slice(0, 3).map(([label, n]) => { const k = dayKey(n); return <button key={label} {...stylex.props(s.q, d === k && s.qOn)} onClick={() => setD(k)}>{label}</button>; })}</div>
    <div {...stylex.props(s.row)}><input type="date" aria-label="Date" {...stylex.props(s.box)} value={d} min={dayKey(0)} onChange={e => setD(e.target.value)} />
      <input type="time" aria-label="Time" step={900} {...stylex.props(s.box)} value={t} onChange={e => setT(e.target.value)} /></div>
    <div {...stylex.props(s.bar)}><span {...stylex.props(s.sp)} /><button {...stylex.props(s.btn, s.grey)} onClick={onClose}>Cancel</button>
      <button {...stylex.props(s.btn, s.blue)} disabled={!d || !t} onClick={() => d && t && onBook(`${d}T${t}`)}>Book appraisal</button></div>
  </Pop>;
}
