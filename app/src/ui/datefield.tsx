// A date box in Australian order with the app's own month calendar (Hayden, 14 Dec: the browser's date box showed
// 12/14/2026 and its calendar did nothing; he wants a month calendar). Value in and out is YYYY-MM-DD.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';

const pad = (n: number) => String(n).padStart(2, '0');
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sydToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
const show = (k: string) => new Date(k + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/,/g, '');

export function DateField({ value, onChange, label, past, future, sx, onSx }: { value: string; onChange: (v: string) => void; label: string; past?: boolean; future?: boolean;
  sx?: stylex.StyleXStyles; onSx?: stylex.StyleXStyles }) {
  const [at, setAt] = useState<HTMLElement | null>(null);
  return <>
    <button type="button" {...stylex.props(sx, z.box, !!value && onSx)} aria-label={value ? `${label}: ${show(value)}` : label} aria-haspopup="dialog" onClick={e => setAt(at ? null : e.currentTarget)}>
      <span {...stylex.props(z.txt, !value && z.none)}>{value ? show(value) : label}</span><Icon name="cal" px={16} /></button>
    {at && <MonthCal at={at} label={label} value={value} max={past ? sydToday() : undefined} min={future ? sydToday() : undefined} onPick={v => { setAt(null); onChange(v); }} onClose={() => setAt(null)} />}
  </>;
}

const WK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
function MonthCal({ at, label, value, min, max, onPick, onClose }: { at: HTMLElement; label: string; value: string; min?: string; max?: string; onPick: (v: string) => void; onClose: () => void }) {
  const today = sydToday(), start = value || today;
  const [ym, setYm] = useState(() => ({ y: +start.slice(0, 4), m: +start.slice(5, 7) - 1 }));
  const box = useRef<HTMLDivElement>(null), [pos, setPos] = useState({ left: -9999, top: 0 });
  useLayoutEffect(() => { const r = at.getBoundingClientRect(), b = box.current!.getBoundingClientRect();
    const top = r.bottom + 4 + b.height > innerHeight - 8 ? Math.max(8, r.top - 4 - b.height) : r.bottom + 4;
    setPos({ left: Math.max(8, Math.min(r.right - b.width, innerWidth - b.width - 8)), top }); }, [at]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } };
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node) && !at.contains(e.target as Node)) onClose(); };
    addEventListener('keydown', k, true); addEventListener('mousedown', down, true); return () => { removeEventListener('keydown', k, true); removeEventListener('mousedown', down, true); }; }, [at, onClose]);
  const first = new Date(ym.y, ym.m, 1), lead = (first.getDay() + 6) % 7;   // weeks start on Monday
  const days = [...Array(42).keys()].map(i => new Date(ym.y, ym.m, 1 - lead + i));
  const ok = (k: string) => (!min || k >= min) && (!max || k <= max);
  const move = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  return createPortal(<div ref={box} role="dialog" aria-label={label} {...stylex.props(z.pop)} style={{ left: pos.left, top: pos.top }}>
    <div {...stylex.props(z.head)}><b {...stylex.props(z.month)}>{first.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</b>
      <button type="button" {...stylex.props(z.nav)} aria-label="Last month" onClick={() => move(-1)}><Icon name="back" px={16} /></button>
      <button type="button" {...stylex.props(z.nav)} aria-label="Next month" onClick={() => move(1)}><Icon name="chev" px={16} /></button></div>
    <div {...stylex.props(z.grid)}>{WK.map((w, i) => <span key={i} {...stylex.props(z.wk)}>{w}</span>)}
      {days.map(d => { const k = key(d), out = d.getMonth() !== ym.m, can = ok(k);
        return <button key={k} type="button" disabled={!can} aria-label={show(k)} aria-pressed={k === value}
          {...stylex.props(z.day, out && z.out, k === today && z.today, k === value && z.on, !can && z.off)} onClick={() => onPick(k)}>{d.getDate()}</button>; })}</div>
    <div {...stylex.props(z.foot)}><button type="button" {...stylex.props(z.link)} onClick={() => onPick('')}>Clear</button>
      {ok(today) && <button type="button" {...stylex.props(z.link)} onClick={() => onPick(today)}>Today</button>}</div>
  </div>, document.body);
}

const z = stylex.create({
  box: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: space.s3, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: color.text1 },
  txt: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  none: { color: color.text3 },
  pop: { position: 'fixed', zIndex: 1000, width: '288px', padding: space.s3, backgroundColor: color.raised, borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong, boxShadow: `0 12px 32px ${color.shade}`, color: color.text1 },
  head: { display: 'flex', alignItems: 'center', gap: '2px', marginBottom: space.s2 },
  month: { flexGrow: 1, fontSize: size.md, fontWeight: 600, paddingLeft: space.s2 },
  nav: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, cursor: 'pointer' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' },
  wk: { height: '28px', display: 'grid', placeItems: 'center', fontSize: size.xs, fontWeight: 600, color: color.text3 },
  day: { height: '36px', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, fontVariantNumeric: 'tabular-nums', cursor: 'pointer' },
  out: { color: color.text4 },
  today: { boxShadow: `inset 0 0 0 1px ${color.accent}` },
  on: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  off: { color: color.text4, opacity: 0.45, cursor: 'default', backgroundColor: { default: 'transparent', ':hover': 'transparent' } },
  foot: { display: 'flex', justifyContent: 'space-between', marginTop: space.s2 },
  link: { height: '32px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },
});
