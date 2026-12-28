// The time wheel from the current app (js/75-appt-drop.js; Hayden picked the iPhone style wheel, 11 Dec): it drops down
// under the button that opened it. Four wheels: day (Today, Tomorrow, then Tue 15 Dec for four months), hour, :00 :15 :30
// :45, AM or PM (follows the hour). Spin with a finger, a mouse wheel or a trackpad; click a row to jump to it.
// Follow ups use it with no buttons: it saves when you click away or press Enter (Escape closes without saving).
// Appraisals add No time and one blue button that says what it will book.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import { Anchored } from './float';
import { useNarrow } from './stack';
import { Cal } from '../next/cal';
import { isNext } from '../next/look';
import { sydInput, sydToISO } from '../pipe';

const ROW = 36, DAYS = 120, MINS = [0, 15, 30, 45];
const pad = (n: number) => String(n).padStart(2, '0');
const addDays = (k: string, n: number) => { const [y, m, d] = k.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; };
const dayTxt = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''); };
const hl = (h: number, mi: number) => (h % 12 || 12) + (mi ? ':' + pad(mi) : '') + (h < 12 ? 'am' : 'pm');

const s = stylex.create({
  box: { padding: space.s3, backgroundColor: color.raised },
  inner: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  wheels: { position: 'relative', display: 'flex', gap: '2px', height: '180px', backgroundColor: color.side, overflow: 'hidden' },
  band: { position: 'absolute', left: 0, right: 0, top: '72px', height: '36px', backgroundColor: color.selected, pointerEvents: 'none' },
  col: { position: 'relative', flex: '1', overflowY: 'auto', scrollSnapType: 'y mandatory', scrollbarWidth: 'none', outline: 'none',
    maskImage: 'linear-gradient(transparent, currentColor 30%, currentColor 70%, transparent)', WebkitMaskImage: 'linear-gradient(transparent, currentColor 30%, currentColor 70%, transparent)' },
  day: { flex: '2.4' },
  hourWide: { flex: '1.5' }, off: { opacity: 0.25 },
  pad: { display: 'block', height: '72px' },
  title: { display: 'flex', alignItems: 'center', height: '40px', fontSize: size.md, fontWeight: 600 },
  item: { height: '36px', lineHeight: '36px', textAlign: 'center', scrollSnapAlign: 'center', fontSize: '15px', color: color.text3, cursor: 'pointer', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', userSelect: 'none' },
  on: { color: color.text1, fontWeight: 600 },
  bar: { display: 'flex', gap: '2px', marginTop: space.s1 },
  btn: { height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  skip: { paddingInline: space.s4, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1 },
  go: { flexGrow: 1, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});

type WheelQ = { at: HTMLElement; title: string; iso?: string; day?: string; auto?: boolean; fresh?: boolean; past?: boolean; allDay?: boolean; label?: string; onGo: (localSydney: string) => void; onSkip?: (day: string) => void; onClose: () => void };
// the new screens open the calendar instead, and hand back the same thing the wheel does
export function TimeWheel(q: WheelQ) { return isNext() ? <NextWheel {...q} /> : <Wheel {...q} />; }
function NextWheel({ at, title, iso, day, auto, fresh, past, allDay, label = 'Book', onGo, onSkip, onClose }: WheelQ) { const v = iso ? sydInput(new Date(iso)) : '', d = day || v.slice(0, 10) || undefined, today = sydInput(new Date()).slice(0, 10), free = auto || allDay;
  return <Cal at={at} label={title} day={d} time={iso ? v.slice(11, 16) : free ? '' : '10:00'} must={!free && !onSkip} later={onSkip ? 'No time' : undefined} verb={auto ? undefined : label} min={past ? undefined : today} keep={auto && !fresh} onClose={onClose}
    onGo={(k, t) => onGo(t ? `${k}T${t}` : k)} onLater={onSkip && (() => onSkip(d || today))} />; }
type Col = { name: string; items: [string | number, string][] };
function Wheel({ at, title, iso, day, auto, fresh, past, allDay, label = 'Book', onGo, onSkip, onClose }: { at: HTMLElement; title: string; iso?: string; day?: string; auto?: boolean; fresh?: boolean; past?: boolean; allDay?: boolean; label?: string;
  onGo: (localSydney: string) => void; onSkip?: (day: string) => void; onClose: () => void }) {
  const today = sydInput(new Date()).slice(0, 10), narrow = useNarrow();
  const start = (() => { let k = day, h = 10, mi = 0;
    if (!k && iso) { const v = sydInput(new Date(iso)); k = v.slice(0, 10); h = +v.slice(11, 13); mi = +v.slice(14, 16); mi = MINS.includes(mi) ? mi : Math.min(45, Math.round(mi / 15) * 15); }
    if (allDay && !iso) h = -1;   // a day with no time starts on All day
    if (!k || (k < today && !past)) k = addDays(today, 1);
    return { k, h, mi }; })();
  const days = useRef<string[]>((() => { const d: string[] = []; if (start.k < today) for (let x = start.k; x < today; x = addDays(x, 1)) d.push(x); for (let i = 0; i < DAYS; i++) d.push(addDays(today, i)); if (!d.includes(start.k)) d.push(start.k); return d; })()).current;
  const cols: Col[] = [
    { name: 'Day', items: days.map(x => [x, x === today ? 'Today' : x === addDays(today, 1) ? 'Tomorrow' : dayTxt(x)]) },
    { name: 'Hour', items: [...(allDay ? [[-1, 'All day'] as [number, string]] : []), ...[...Array(24).keys()].map(x => [x, String(x % 12 || 12)] as [number, string])] },   // the whole day in order, so 11 then 12 turns AM into PM
    { name: 'Minutes', items: MINS.map(x => [x, pad(x)]) },
    { name: 'AM or PM', items: [['am', 'AM'], ['pm', 'PM']] }];
  const [v, setV] = useState<(string | number)[]>([start.k, start.h, start.mi, start.h < 12 ? 'am' : 'pm']);
  const vr = useRef(v); vr.current = v;
  const els = useRef<(HTMLDivElement | null)[]>([]), boxRef = useRef<HTMLDivElement>(null);
  const local = (x = vr.current) => +x[1] < 0 ? String(x[0]) : `${x[0]}T${pad(+x[1])}:${pad(+x[2])}`;
  const first = useRef(local());

  const to = (c: number, i: number, smooth: boolean) => { const el = els.current[c]; if (!el) return; i = Math.max(0, Math.min(cols[c].items.length - 1, i)); el.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' }); pick(c, i); };
  const idx = (c: number) => cols[c].items.findIndex(x => x[0] === vr.current[c]);
  function pick(c: number, i: number) { const it = cols[c].items[i]; if (!it || vr.current[c] === it[0]) return;
    const n = [...vr.current]; n[c] = it[0];
    if (c === 1 && +n[1] >= 0 && (+n[1] < 12 ? 'am' : 'pm') !== n[3]) { n[3] = +n[1] < 12 ? 'am' : 'pm'; requestAnimationFrame(() => els.current[3]?.scrollTo({ top: (n[3] === 'am' ? 0 : 1) * ROW })); }
    if (c === 3 && +n[1] >= 0 && (+n[1] < 12) !== (n[3] === 'am')) { n[1] = +n[1] % 12 + (n[3] === 'pm' ? 12 : 0); requestAnimationFrame(() => els.current[1]?.scrollTo({ top: (+n[1] + (allDay ? 1 : 0)) * ROW })); }
    vr.current = n; setV(n); }
  const save = () => { const x = local(); if (auto && !fresh && x === first.current) return onClose(); onGo(x); };

  useLayoutEffect(() => { const go = () => cols.forEach((_, c) => els.current[c]?.scrollTo({ top: idx(c) * ROW })); go(); const r = requestAnimationFrame(go); return () => cancelAnimationFrame(r); }, []);   // again a frame later: Base UI lays the pop up out after it mounts   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = (e: KeyboardEvent) => { const n = ({ ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[e.key];
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); save(); }
      else if (n) { e.preventDefault(); const w = (e.target as HTMLElement).closest?.('[role=listbox]'), c = w ? els.current.indexOf(w as HTMLDivElement) : 0; to(Math.max(0, c), idx(Math.max(0, c)) + n, true); } };
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); });   // eslint-disable-line react-hooks/exhaustive-deps
  // a mouse wheel notch moves one row; a trackpad moves a row every 40px of swipe
  useEffect(() => { const offs = els.current.map((el, c) => { if (!el) return () => {}; let acc = 0, last = 0;
    const w = (e: WheelEvent) => { e.preventDefault(); const now = Date.now(); if (now - last > 250) acc = 0; last = now;
      if ((Math.abs(e.deltaY) >= 50 && e.deltaMode === 0) || e.deltaMode) { to(c, idx(c) + Math.sign(e.deltaY), true); acc = 0; return; }
      acc += e.deltaY; while (Math.abs(acc) >= 40) { to(c, idx(c) + Math.sign(acc), true); acc -= 40 * Math.sign(acc); } };
    el.addEventListener('wheel', w, { passive: false }); return () => el.removeEventListener('wheel', w); }); return () => offs.forEach(f => f()); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // under the button, centred on it; above it when there's no room below
  const W = 336;

  const [d, h, mi] = v as [string, number, number];
  return <Anchored at={at} onClose={onClose} onOutside={() => auto ? save() : onClose()} label={title} width={W} align="center" gap={6} xs={s.box}>
    <div ref={boxRef} {...stylex.props(s.inner)}>
      {narrow && <div {...stylex.props(s.title)}>{title}</div>}
      <div {...stylex.props(s.wheels)}><i {...stylex.props(s.band)} />
        {cols.map((c, ci) => <div key={c.name} ref={el => { els.current[ci] = el; }} role="listbox" aria-label={c.name} tabIndex={0} {...stylex.props(s.col, ci === 0 && s.day, ci === 1 && allDay && s.hourWide, ci > 1 && +h < 0 && s.off)}
          onScroll={e => pick(ci, Math.round(e.currentTarget.scrollTop / ROW))}>
          <i {...stylex.props(s.pad)} />{c.items.map((x, i) => <div key={String(x[0])} role="option" aria-selected={v[ci] === x[0]} {...stylex.props(s.item, v[ci] === x[0] && s.on)} onClick={() => to(ci, i, true)}>{x[1]}</div>)}<i {...stylex.props(s.pad)} /></div>)}
      </div>
      {(!auto || narrow) && <div {...stylex.props(s.bar)}>
        {onSkip && <button {...stylex.props(s.btn, s.skip)} aria-label="Book it, no time yet" data-tip="Book it, add the time later" onClick={() => onSkip(d)}><Icon name="skip" px={16} />No time</button>}
        <button {...stylex.props(s.btn, s.go)} onClick={() => auto && local() === first.current && !fresh ? onGo(local()) : save()}><Icon name="check" px={16} />{auto ? 'Set' : label} {dayTxt(d)}, {hl(+h, +mi)}</button></div>}
    </div></Anchored>;
}
export const toISO = sydToISO;
