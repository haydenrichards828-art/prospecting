// The one calendar of the new screens (28 Dec, from the pop up design): four quick days with their real date, a month, and
// that scrolls on through the next ones (Hayden, 28 Dec), and, where a time matters, a Time row that opens a list of half hours. Follow ups, appraisals, call backs, tasks and every date
// box use it. Days are 2026-12-29 and times 10:00, both Sydney.
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { calm } from '../ui/motion';
import { Icon } from '../ui/parts';
import { Anchored } from '../ui/float';
import './pop.css';

const pad = (n: number) => String(n).padStart(2, '0');
const D = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const K = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const add = (k: string, n: number) => { const d = D(k); d.setUTCDate(d.getUTCDate() + n); return K(d); };
const months = (k: string, n: number) => { const d = D(k), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return K(d); };
const work = (k: string) => { const w = D(k).getUTCDay(); return w === 6 ? add(k, 2) : w === 0 ? add(k, 1) : k; };   // a weekend moves to the Monday
const FM = new Map<string, Intl.DateTimeFormat>();   // making one of these is slow, using it isn't
const f = (k: string, o: Intl.DateTimeFormatOptions) => { const n = JSON.stringify(o); let m = FM.get(n); if (!m) FM.set(n, m = new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', ...o })); return m.format(D(k)).replace(/,/g, ''); };
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
export const clock = (t: string) => { const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + pad(m) : '') + (h < 12 ? 'am' : 'pm'); };
export const dateWords = (d: string, t?: string) => f(d, { weekday: 'short', day: 'numeric', month: 'short', ...(d.slice(0, 4) === today().slice(0, 4) || (D(d).getTime() - D(today()).getTime()) / 864e5 < 200 && d > today() ? {} : { year: 'numeric' }) }) + (t ? ', ' + clock(t) : '');
const HALF = [...Array(26).keys()].map(i => `${pad(7 + (i >> 1))}:${i % 2 ? '30' : '00'}`);

// must: a time is always set. later: the words on the left button that saves it with no time yet (an appraisal). picks: other
// quick days, each with its own words if the day and month aren't enough.
// quick: no time and nothing to confirm, so pressing a day is the answer.
// one week. Only the weeks that change are drawn again, so a long scroll stays smooth
type Act = { pick: (k: string) => void; both: (k: string) => void; walk: (e: React.KeyboardEvent, k: string) => void };
const say = new Map<string, string>(), words1 = (k: string) => { let v = say.get(k); if (!v) say.set(k, v = f(k, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })); return v; };
const Week = memo(({ k: k0, m, on, now, lo, max, act }: { k: string; m: string; on: string; now: string; lo?: string; max?: string; act: { current: Act } }) => <>{[0, 1, 2, 3, 4, 5, 6].map(i => { const k = add(k0, i);
  return <button key={k} data-k={k} type="button" disabled={!((!lo || k >= lo) && (!max || k <= max))} aria-label={words1(k)} aria-pressed={on === k} data-out={!m || !k.startsWith(m) || undefined} data-now={k === now || undefined} onKeyDown={e => act.current.walk(e, k)} onDoubleClick={() => act.current.both(k)} onClick={() => act.current.pick(k)}>{+k.slice(8)}</button>; })}</>);
type CalQ = { at: HTMLElement; label: string; day?: string; time?: string; must?: boolean; later?: string; picks?: [string, string, string?][]; quick?: boolean; verb?: string; min?: string; max?: string; keep?: boolean; clear?: () => void; onGo: (day: string, time: string) => void; onLater?: () => void; onClose: () => void };
export const Cal = (q: CalQ) => <Core {...q} />;
// the same calendar already inside a box, so picking a call back's day is one step and not two
export const CalIn = (q: Omit<CalQ, 'at' | 'label'>) => <Core {...q} label="" />;
function Core({ at, label, day, time, must, later, picks: mine, quick, verb, min, max, keep, clear, onGo, onLater, onClose }: Omit<CalQ, 'at'> & { at?: HTMLElement }) {
  const now = today(), back = !!max && max <= now, lo = min;
  const [d, setD] = useState<string | null>(() => day && (!lo || day >= lo) ? day : null), [t, setT] = useState(time || ''), [open, setOpen] = useState(false);
  // late in a month the next one is more use, unless a day in this one is already picked
  const [ym, setYm] = useState(() => { if (d) return d.slice(0, 7); const end = add(months(now.slice(0, 7) + '-01', 1), -1); return (back || (D(end).getTime() - D(now).getTime()) / 864e5 >= 6 || D(end).getUTCDay() === 0 ? now : add(end, 1)).slice(0, 7); });
  // one long run of weeks. The month in the title is the one whose week is second from the top, and the rest go dim
  const first = ym + '-01', ok = (k: string) => (!lo || k >= lo) && (!max || k <= max), monday = (k: string) => add(k, -((D(k).getUTCDay() + 6) % 7));
  const [far, setFar] = useState(() => Math.max(18, d ? Math.ceil((D(d).getTime() - D(now).getTime()) / 2.6e9) + 6 : 0)), [top0] = useState(() => monday(months((lo && !back ? (d && d < now ? d : now) : d && d < months(now, -12) ? months(d, -6) : months(now, -12)).slice(0, 7) + '-01', 0)));
  const last = max && back ? add(monday(max), 41) : add(monday(months(now, far).slice(0, 7) + '-01'), 41), n = Math.round((D(last).getTime() - D(top0).getTime()) / 864e5) + 1, cells = [...Array(n).keys()].map(i => add(top0, i));
  const weeks = useRef<HTMLDivElement>(null), high = () => weeks.current?.querySelector('button')?.offsetHeight || 30, rowOf = (m: string) => Math.round((D(monday(m + '-01')).getTime() - D(top0).getTime()) / 6048e5);
  const show = (m: string, soft: boolean) => weeks.current?.scrollTo({ top: rowOf(m) * high(), behavior: soft && !calm() ? 'smooth' : 'auto' });
  useLayoutEffect(() => { const go = () => show(ym, false); go(); const a = requestAnimationFrame(go); return () => cancelAnimationFrame(a); }, []);   // again once the pop up has been laid out   // eslint-disable-line react-hooks/exhaustive-deps
  const scrolled = () => { const e = weeks.current; if (!e) return; const m = add(top0, (Math.round(e.scrollTop / high()) + 1) * 7).slice(0, 7); if (m !== ym) setYm(m); if (!back && !max && e.scrollHeight - e.scrollTop - e.clientHeight < 600) setFar(x => x + 6); };
  const picks: [string, string, string?][] = mine || (back ? [['Today', now], ['Yesterday', add(now, -1)], ['Last week', add(now, -7)], ['Last month', months(now, -1)]] : [['Tomorrow', add(now, 1)], ['Next week', work(add(now, 7))], ['1 month', work(months(now, 1))], ['3 months', work(months(now, 3))]]);
  const pick = (k: string, jump?: boolean) => { if (quick) return onGo(k, ''); setD(k); if (!jump) return; const m = k.slice(0, 7), a = Math.ceil((D(k).getTime() - D(now).getTime()) / 2.6e9) + 2; if (a > far) flushSync(() => setFar(a)); show(m, a <= far); };
  const move = (n: number) => show(months(first, n).slice(0, 7), true);
  const go = () => { if (d) onGo(d, t); };
  const s = useRef({ go, open, onClose }); s.current = { go, open, onClose };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (s.current.open) setOpen(false); else s.current.onClose(); }
      else if (e.key === 'Enter' && !(e.target as HTMLElement).closest?.('button')) { e.preventDefault(); e.stopImmediatePropagation(); s.current.go(); } };
    addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, []);
  // arrow keys walk the days
  const walk = (e: React.KeyboardEvent, k: string) => { const n = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key]; if (!n) return; e.preventDefault(); const to = add(k, n); if (!ok(to)) return; const box = (e.currentTarget as HTMLElement).closest('.np-cal')!; box.querySelector<HTMLElement>(`[data-k="${to}"]`)?.focus(); };
  const act = useRef<Act>(null as unknown as Act); act.current = { pick, walk, both: k => { if (!quick && !must) onGo(k, t); } };
  const list = useRef<HTMLDivElement>(null), times = [...new Set([...HALF, ...(t ? [t] : [])])].sort();
  useEffect(() => { if (!open || !list.current) return; const b = list.current, on = b.querySelector<HTMLElement>(t ? '[aria-selected=true]' : '[data-t="09:00"]'); if (on) { b.scrollTop = on.offsetTop - b.clientHeight / 2 + 20; if (t) on.focus({ preventScroll: true }); } }, [open, t]);
  const setTime = (v: string) => { setOpen(false); setT(v); }, w = at?.offsetWidth || 0, words = t ? clock(t) : 'No time';
  const away = () => { if (keep && d && (d !== day || t !== (time || ''))) onGo(d, t); else onClose(); };
  const body = <div className="np-cal">
    <div className="np-q" style={{ gridTemplateColumns: `repeat(${picks.length}, 1fr)` }}>{picks.map(([l, k, w2]) => <button key={l} type="button" aria-pressed={d === k} disabled={!ok(k)} onClick={() => pick(k, true)}><small>{l}</small><b>{w2 || f(k, { day: 'numeric', month: 'short' })}</b></button>)}</div>
    <div className="np-m"><b aria-live="polite">{f(first, { month: 'long', year: 'numeric' })}</b><button type="button" aria-label="Month before" disabled={ym <= (lo && !back ? lo : top0 > (lo || '') ? add(top0, 7) : lo || '').slice(0, 7)} onClick={() => move(-1)}><Icon name="back" px={16} /></button><button type="button" aria-label="Month after" disabled={!!max && ym >= max.slice(0, 7)} onClick={() => move(1)}><Icon name="chev" px={16} /></button></div>
    <div className="np-d">{'MTWTFSS'.split('').map((x, i) => <i key={i}>{x}</i>)}</div>
    <div ref={weeks} className="np-d np-wks" onScroll={scrolled}>{[...Array(cells.length / 7).keys()].map(i => { const w0 = cells[i * 7], w6 = cells[i * 7 + 6]; return <Week key={w0} k={w0} m={w0.startsWith(ym) || w6.startsWith(ym) ? ym : ''} on={d && d >= w0 && d <= w6 ? d : ''} now={now} lo={lo} max={max} act={act} />; })}</div>
    {!quick && <button type="button" className="np-time" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}><span>Time</span><b>{words}</b><Icon name="down" px={16} /></button>}
    {open && <div ref={list} role="listbox" aria-label="Time" className="np-tl">{!must && !later && <button type="button" role="option" aria-selected={!t} onClick={() => setTime('')}>No time{!t && <Icon name="check" px={16} />}</button>}
      {times.map(x => <button key={x} type="button" role="option" data-t={x} aria-selected={x === t} onClick={() => setTime(x)}>{clock(x)}{x === t && <Icon name="check" px={16} />}</button>)}</div>}
    {quick ? clear && <div className="np-f"><button type="button" className="np-b np-no" onClick={clear}>Clear</button></div>
      : <div className="np-f">{later ? <button type="button" className="np-b np-no np-left" onClick={onLater}>{later}</button> : <button type="button" className="np-b np-no" onClick={onClose}>Cancel</button>}<button type="button" className="np-b np-go" disabled={!d} onClick={go}>{d ? `${verb ? verb + ' ' : ''}${dateWords(d, t)}` : 'Pick a day'}</button></div>}
  </div>;
  return at ? <Anchored at={at} label={label} title={label} width={w >= 300 && w <= 440 ? w : 321} gap={0} plain onClose={onClose} onOutside={away}>{body}</Anchored> : body;
}
