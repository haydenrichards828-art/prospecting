// A date box in Australian order with the app's own month calendar (Hayden, 14 Dec: the browser's date box showed
// 12/14/2026 and its calendar did nothing; he wants a month calendar). Value in and out is YYYY-MM-DD.
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import { Anchored } from './float';
import { Cal } from '../next/cal';
import { useInPop } from '../next/pop';
import { isNext } from '../next/look';

const pad = (n: number) => String(n).padStart(2, '0');
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sydToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
const show = (k: string) => new Date(k + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(/,/g, '');

export function DateField({ value, onChange, label, past, future, sx, onSx }: { value: string; onChange: (v: string) => void; label: string; past?: boolean; future?: boolean;
  sx?: stylex.StyleXStyles; onSx?: stylex.StyleXStyles }) {
  const [at, setAt] = useState<HTMLElement | null>(null), pop = useInPop();
  if (isNext()) { const cal = at && <Cal quick at={at} label={label} day={value || undefined} max={past ? sydToday() : undefined} min={future ? sydToday() : undefined} clear={value ? () => { setAt(null); onChange(''); } : undefined} onGo={v => { setAt(null); onChange(v); }} onClose={() => setAt(null)} />;
    if (pop) return <div className="np-ro"><button type="button" className={'np-c np-pick' + (value ? '' : ' np-none')} aria-label={value ? `${label}: ${show(value)}` : label} aria-haspopup="dialog" aria-expanded={!!at} onClick={e => setAt(e.currentTarget)}><small>{label}</small>{value && <span>{show(value)}</span>}<Icon name="down" px={16} /></button>{cal}</div>;
    return <><button type="button" {...stylex.props(sx, z.box, !!value && onSx)} aria-label={value ? `${label}: ${show(value)}` : label} aria-haspopup="dialog" onClick={e => setAt(at ? null : e.currentTarget)}><span {...stylex.props(z.txt, !value && z.none)}>{value ? show(value) : label}</span><Icon name="cal" px={16} /></button>{cal}</>; }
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
  const first = new Date(ym.y, ym.m, 1), lead = (first.getDay() + 6) % 7;   // weeks start on Monday
  const days = [...Array(42).keys()].map(i => new Date(ym.y, ym.m, 1 - lead + i));
  const ok = (k: string) => (!min || k >= min) && (!max || k <= max);
  const move = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  return <Anchored at={at} onClose={onClose} label={label} width={288} align="end" xs={z.pop}>
    <div {...stylex.props(z.head)}><b {...stylex.props(z.month)}>{first.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })}</b>
      <button type="button" {...stylex.props(z.nav)} aria-label="Last month" onClick={() => move(-1)}><Icon name="back" px={16} /></button>
      <button type="button" {...stylex.props(z.nav)} aria-label="Next month" onClick={() => move(1)}><Icon name="chev" px={16} /></button></div>
    <div {...stylex.props(z.grid)}>{WK.map((w, i) => <span key={i} {...stylex.props(z.wk)}>{w}</span>)}
      {days.map(d => { const k = key(d), out = d.getMonth() !== ym.m, can = ok(k);
        return <button key={k} type="button" disabled={!can} aria-label={show(k)} aria-pressed={k === value}
          {...stylex.props(z.day, out && z.out, k === today && z.today, k === value && z.on, !can && z.off)} onClick={() => onPick(k)}>{d.getDate()}</button>; })}</div>
    <div {...stylex.props(z.foot)}><button type="button" {...stylex.props(z.link)} onClick={() => onPick('')}>Clear</button>
      {ok(today) && <button type="button" {...stylex.props(z.link)} onClick={() => onPick(today)}>Today</button>}</div>
  </Anchored>;
}

const z = stylex.create({
  box: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: space.s3, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: color.text1 },
  txt: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  none: { color: color.text3 },
  pop: { width: '288px', padding: space.s3, backgroundColor: color.raised, borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong, boxShadow: `0 12px 32px ${color.shade}`, color: color.text1 },
  head: { display: 'flex', alignItems: 'center', gap: '2px', marginBottom: space.s2 },
  month: { flexGrow: 1, fontSize: size.md, fontWeight: 600, paddingLeft: space.s2 },
  nav: { width: { default: '32px', '@media (max-width: 700px)': '44px' }, height: { default: '32px', '@media (max-width: 700px)': '44px' }, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, cursor: 'pointer' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' },
  wk: { height: '28px', display: 'grid', placeItems: 'center', fontSize: size.xs, fontWeight: 600, color: color.text3 },
  day: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, fontVariantNumeric: 'tabular-nums', cursor: 'pointer' },
  out: { color: color.text4 },
  today: { boxShadow: `inset 0 0 0 1px ${color.accent}` },
  on: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  off: { color: color.text4, opacity: 0.45, cursor: 'default', backgroundColor: { default: 'transparent', ':hover': 'transparent' } },
  foot: { display: 'flex', justifyContent: 'space-between', marginTop: space.s2 },
  link: { height: { default: '32px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },
});
