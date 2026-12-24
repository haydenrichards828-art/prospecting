// Stats (js/13-stats.js): one screen. The numbers and blocks are there at once (24 Dec: they counted up from nothing for
// 300ms, so the one thing you came to read couldn't be read). Call results across the top double
// as the key to the blocks, one block per call coloured by how far it got, filled towards the period's goal. Phone time
// and best time to call (every call ever) underneath, appraisals by suburb beside them. Data: the boot function, stats.
import { BarButton, PhonePage, Tabs } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { cachedRead, readNow } from '../reads';
import { age } from '../sync';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';

type Per = 'day' | 'week' | 'month' | 'quarter' | 'year';
const PERS: Per[] = ['day', 'week', 'month', 'quarter', 'year'];
const K: [string, string, string][] = [['so', 'Sold', '--p-warn'], ['ap', 'Appraisal', '--p-win'], ['ld', 'Lead', '--p-accent'], ['an', 'Answered', '--p-raised2'], ['na', 'No answer', '--p-nothing']];   // Hayden, 13 Dec: these colours
const T: [string, string, string][] = [['talk', 'Talking', '--p-text1'], ['ring', 'Ringing', '--p-text3'], ['between', 'Between calls', '--p-raised2']];
function today() { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value])); return new Date(Date.UTC(+p.year, +p.month - 1, +p.day)); }
const iso = (d: Date) => d.toISOString().slice(0, 10);
function range(per: Per, off: number): [Date, Date] { const t = today(); let a: Date, b: Date;
  if (per === 'day') { a = new Date(t); a.setUTCDate(t.getUTCDate() + off); b = new Date(a); }
  else if (per === 'week') { const dow = (t.getUTCDay() + 6) % 7; a = new Date(t); a.setUTCDate(t.getUTCDate() - dow + 7 * off); b = new Date(a); b.setUTCDate(a.getUTCDate() + 6); }
  else if (per === 'month') { a = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + off, 1)); b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)); }
  else if (per === 'quarter') { const q = Math.floor(t.getUTCMonth() / 3) + off; a = new Date(Date.UTC(t.getUTCFullYear(), q * 3, 1)); b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 3, 0)); }
  else { a = new Date(Date.UTC(t.getUTCFullYear() + off, 0, 1)); b = new Date(Date.UTC(t.getUTCFullYear() + off, 11, 31)); }
  return [a, b]; }
function label(per: Per, a: Date, b: Date) { const yr = today().getUTCFullYear(), M = (d: Date) => d.toLocaleDateString('en-AU', { month: 'short', timeZone: 'UTC' }), ML = (d: Date) => d.toLocaleDateString('en-AU', { month: 'long', timeZone: 'UTC' }), Y = (d: Date) => d.getUTCFullYear() !== yr ? ' ' + d.getUTCFullYear() : '';
  if (per === 'day') { const n = Math.round((+a - +today()) / 864e5); return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : a.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); }
  if (per === 'week') return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()} to ${b.getUTCDate()} ${M(b)}${Y(b)}` : `${a.getUTCDate()} ${M(a)} to ${b.getUTCDate()} ${M(b)}${Y(b)}`;
  if (per === 'month') return ML(a) + Y(a);
  if (per === 'quarter') return `${M(a)} to ${M(b)}${Y(b)}`;
  return String(a.getUTCFullYear()); }
function demo(per: Per, a: Date, b: Date, off: number): Raw { let seed = a.getTime() % 2147483647 || 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wd = [...Array(Math.round((+b - +a) / 864e5) + 1)].map((_, i) => new Date(a.getTime() + i * 864e5)).filter(d => d.getUTCDay() % 6).length, goal = wd * 100;
  const t = today(), past = b < t ? 1 : a > t ? 0 : Math.max(.02, ((+t - +a) / 864e5 + 1) / ((+b - +a) / 864e5 + 1)), calls = Math.round(goal * (per === 'week' && off === 0 ? .026 : .66) * past);
  const mix: Raw = { so: Math.round(calls * .006), ap: Math.round(calls * .034), ld: Math.round(calls * .045), na: Math.round(calls * .41) }; mix.an = calls - mix.so - mix.ap - mix.ld - mix.na;
  const heat: Raw[] = []; if (calls >= 100) for (let d = 1; d <= 6; d++) for (let h = 9; h <= 18; h++) { const n = Math.round(calls / 60 * (.5 + rnd())), v = Math.min(.95, .3 + .25 * Math.sin(h * .9 + d) + (h >= 16 ? .2 : 0) + rnd() * .15); heat.push({ d, h, n, a: Math.round(n * v) }); }
  const active = Math.round(calls * 190);
  const suburbs = ['Thirroul', 'Woonona', 'Bulli', 'Corrimal', 'Austinmer'].map((s, i) => ({ s, n: Math.round(calls * (.28 - i * .04)), ap: Math.round(mix.ap * (.3 - i * .04)) })).filter(x => x.ap > 0);
  return { calls, goal, mix, time: { talk: Math.round(active * .12), ring: Math.round(active * .04), between: Math.round(active * .84), active, timed: calls }, heat, heat_calls: calls, suburbs }; }
const cache: Record<string, Raw> = {}; let all: Raw | null = null;
// 14 Dec, the device copy: a period seen before shows straight away and is read again behind it (when over a minute old);
// the screen hears 'v2stats' and redraws with the latest
function peek(per: Per, off: number): Raw | null { const [a] = range(per, off), key = per + '|' + iso(a); return cache[key] || (isDemo() ? null : readNow<Raw>('stats:' + key) || null); }
async function load(per: Per, off: number) { const [a, b] = range(per, off), key = per + '|' + iso(a);
  if (isDemo()) return cache[key] = cache[key] || demo(per, a, b, off);
  const fetch1 = () => cachedRead<Raw>('stats:' + key, () => send('stats', { from: iso(a), to: iso(b) }, { fn: 'boot' })).then(d => { const ch = cache[key] !== d; cache[key] = d; if (ch) dispatchEvent(new Event('v2stats')); return d; });
  const have = cache[key] || readNow<Raw>('stats:' + key);
  if (have) { cache[key] = have; if (age('stats:' + key) > 60e3) fetch1().catch(() => {}); return have; }
  return fetch1(); }
async function loadAll() { const b = today();
  if (isDemo()) { if (!all) { const d = demo('year', new Date(Date.UTC(b.getUTCFullYear() - 1, 0, 1)), new Date(b.getTime() - 864e5), -1); all = { heat: d.heat || [], heat_calls: d.heat_calls || 0 }; } return all; }
  const fetch1 = () => cachedRead<Raw>('stats:all', () => send('stats', { from: '2020-01-01', to: iso(b) }, { fn: 'boot' }).then(d => ({ heat: d.heat || [], heat_calls: d.heat_calls || 0 })))
    .then(d => { all = d; dispatchEvent(new Event('v2stats')); return d; });
  const have = all || readNow<Raw>('stats:all');
  if (have) { all = have; if (age('stats:all') > 10 * 60e3) fetch1().catch(() => {}); return have; }
  return fetch1(); }
const hm = (s: number) => { const m = Math.round((+s || 0) / 60); return m >= 600 ? Math.round(m / 60) + 'h' : m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60 ? m % 60 + 'm' : '') : m + 'm'; };
const pc = (a: number, b: number) => b ? Math.round(a / b * 100) : 0;
const hl = (h: number) => (h % 12 || 12) + (h < 12 ? 'am' : 'pm');

// one block per call towards the goal
function Blocks({ d }: { d: Raw }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current; if (!c) return;
    const draw = (mix: Raw) => { const box = c.parentElement!, W = box.clientWidth, H = box.clientHeight; if (!W || !H) return; const N = d.calls || 0, n = Math.max(d.goal || 0, N, 1), dpr = devicePixelRatio || 1;
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d')!; x.scale(dpr, dpr); const cs = getComputedStyle(document.documentElement);
      const col = Object.fromEntries(K.map(([key, , v]) => [key, cs.getPropertyValue(v).trim()])), empty = cs.getPropertyValue('--p-surface').trim();
      const cols = Math.max(1, Math.round(Math.sqrt(n * W / H))), rows = Math.ceil(n / cols), cw = W / cols, ch = H / rows, g = cw > 8 ? 2 : cw > 4 ? 1 : .6;
      const seq: string[] = []; K.forEach(([key]) => { for (let i = 0; i < (mix[key] || 0); i++) seq.push(col[key]); });
      for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), k2 = i % cols; x.fillStyle = seq[i] || empty; x.fillRect(k2 * cw, r * ch, Math.max(.8, cw - g), Math.max(.8, ch - g)); } };
    const mix = d.mix || {}; draw(mix);
    let t = 0; const rz = () => { clearTimeout(t); t = window.setTimeout(() => draw(mix), 120); }; addEventListener('resize', rz);
    return () => { clearTimeout(t); removeEventListener('resize', rz); }; }, [d]);
  return <div {...stylex.props(s.dots)}><canvas ref={ref} {...stylex.props(s.cv)} role="img" aria-label={`${d.calls || 0} calls of ${d.goal || 0}`} /></div>;
}

export function StatsScreen() {
  const narrow = useNarrow(), [per, setPer] = useState<Per>(() => { try { const p = localStorage.getItem('dp_st9') as Per; return PERS.includes(p) ? p : 'week'; } catch { return 'week'; } });
  const [off, setOff] = useState(0), [d, setD] = useState<Raw | null>(() => peek(per, 0)), [A, setA] = useState<Raw | null>(() => all || (isDemo() ? null : readNow<Raw>('stats:all') || null)), [busy, setBusy] = useState(false);
  const [hours, setHours] = useState(false), [fresh, setFresh] = useState(0); useEffect(() => { const f = () => setFresh(n => n + 1); addEventListener('v2stats', f); return () => removeEventListener('v2stats', f); }, []);
  useEffect(() => { const p0 = peek(per, off); if (p0) setD(p0); setBusy(!p0); let gone = false; load(per, off).then(x => { if (!gone) { setD(x); setBusy(false); } }).catch(e => { setBusy(false); if (!p0) toast((e as Error).message || 'Could not load stats'); }); return () => { gone = true; }; }, [per, off, fresh]);
  useEffect(() => { loadAll().then(setA).catch(() => {}); }, [fresh]);
  const pick = (p: Per) => { setPer(p); setOff(0); try { localStorage.setItem('dp_st9', p); } catch { /* private */ } };
  const [a, b] = range(per, off);
  if (!d) return <div {...stylex.props(s.page)}><span {...stylex.props(s.no)}>Loading stats</span></div>;
  const N = d.calls || 0, goal = Math.max(d.goal || 0, 1), mix = d.mix || {}, tm = d.time || {}, act = tm.active || 0, hasT = act > 0 && (tm.timed || 0) > 0;
  const H: Record<string, Raw> = {}; ((A || {}).heat || []).forEach((x: Raw) => { H[x.d + '|' + x.h] = x; });
  const hrs = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18], dn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], hc = (A || {}).heat_calls || 0, enough = hc >= 100;
  let best: { r: number; d: string; h: number } | null = null; const rates: number[] = [];
  if (enough) dn.forEach((nm, i) => hrs.forEach(h => { const x = H[(i + 1) + '|' + h]; if (x && x.n >= 5) { const r = x.a / x.n; rates.push(r); if (!best || r > best.r) best = { r, d: nm, h }; } }));
  const tops = enough ? dn.flatMap((nm, i) => hrs.map(h => { const x = H[(i + 1) + '|' + h]; return x && x.n >= 5 ? { d: nm, h, r: x.a / x.n } : null; })).filter(x => x !== null).sort((p, q) => q.r - p.r).slice(0, 3) : [];
  const top = rates.slice().sort((p, q) => q - p)[Math.min(4, rates.length - 1)] ?? 2, lo = Math.min(...rates, 1), hi = Math.max(...rates, 0);
  const subs: Raw[] = d.suburbs || [], mx = Math.max(1, ...subs.map(x => x.ap));
  const bst = best as { r: number; d: string; h: number } | null;
  const phoneTime = <>
        <div {...stylex.props(s.hrow)}><h3 {...stylex.props(s.h)}>Phone time</h3><span {...stylex.props(s.dim)}>{hasT ? hm(act) + ' total' : ''}</span></div>
        <div {...stylex.props(s.bar)}>{hasT ? T.map(([key, , v]) => <i key={key} {...stylex.props(s.seg2)} style={{ flex: Math.max(tm[key] || 0, 0), background: `var(${v})` }} />) : <i {...stylex.props(s.seg2)} style={{ flex: 1, background: 'var(--p-surface)' }} />}</div>
        <div {...stylex.props(s.leg)}>{T.map(([key, l, v]) => <span key={key} {...stylex.props(s.legI)}><u {...stylex.props(s.dot)} style={{ background: `var(${v})` }} /><b>{hasT ? pc(tm[key] || 0, act) + '%' : '0%'}</b> {l}</span>)}</div></>;
  const bestTime = <>
        <div {...stylex.props(s.hrow, s.gapTop)}>{!narrow && <h3 {...stylex.props(s.h)}>Best time to call</h3>}<span {...stylex.props(s.dim)}>{bst ? `${bst.d} ${hl(bst.h)} ${Math.round(bst.r * 100)}%, ${hc.toLocaleString('en-AU')} calls` : ''}</span></div>
        {enough ? <><div {...stylex.props(s.heat)}>{dn.map((nm, i) => [<span key={nm} {...stylex.props(s.dim, s.hd)}>{nm}</span>, ...hrs.map(h => { const x = H[(i + 1) + '|' + h]; if (!x || x.n < 5) return <i key={h} {...stylex.props(s.cell)} />;
            const r = x.a / x.n, v = hi > lo ? (r - lo) / (hi - lo) : 1; return <i key={h} data-tip={`${nm} ${hl(h)}: ${x.a} of ${x.n} answered`} {...stylex.props(s.cell)} style={{ background: `color-mix(in srgb, var(--p-accent) ${Math.round((.18 + v * .82) * 100)}%, transparent)` }}>{r >= top ? Math.round(r * 100) + '%' : ''}</i>; })])}
            <span />{hrs.map(h => <span key={h} {...stylex.props(s.dim, s.hx)} aria-label={hl(h)}>{narrow ? h % 12 || 12 : hl(h)}</span>)}</div>
          <div {...stylex.props(s.scale)}><span {...stylex.props(s.dim)}>Fewer answered</span><i {...stylex.props(s.grad)} /><span {...stylex.props(s.dim)}>More</span></div></>
          : <div {...stylex.props(s.need)}><b>{hc} of 100 calls</b><span {...stylex.props(s.track)}><i {...stylex.props(s.fill)} style={{ width: Math.min(100, hc) + '%' }} /></span></div>}</>;
  const bySuburb = <><h3 {...stylex.props(s.h)}>Appraisals by suburb</h3>
        {subs.length ? subs.map(x => <div key={x.s} {...stylex.props(s.sub)}><span {...stylex.props(s.grow)}>{x.s}</span><b>{x.ap}</b><span {...stylex.props(s.track, s.subT)}><i {...stylex.props(s.fill)} style={{ width: x.ap / mx * 100 + '%' }} /></span></div>)
          : <span {...stylex.props(s.dim)}>No appraisals booked in this period yet</span>}</>;
  if (narrow) return <div {...stylex.props(s.pageN, busy && s.busy)}>
    <div {...stylex.props(s.tabsN)}><Tabs label="Period" at={per} onPick={pick} items={PERS.map(p => ({ v: p, label: p[0].toUpperCase() + p.slice(1) }))} /></div>
    <div {...stylex.props(s.navN)}><BarButton icon="back" label={'Previous ' + per} onClick={() => setOff(off - 1)} /><b {...stylex.props(s.labN)}>{label(per, a, b)}</b><BarButton icon="chev" label={'Next ' + per} disabled={off >= 0} onClick={() => setOff(off + 1)} /></div>
    <div {...stylex.props(s.totN)}><b {...stylex.props(s.bigN)}>{N.toLocaleString('en-AU')}</b><span {...stylex.props(s.dim)}>of {goal.toLocaleString('en-AU')} calls</span></div>
    {/* 25 Dec: one bar for what the calls came to, in place of six boxes and a field of dots */}
    <div {...stylex.props(s.goalN)} role="img" aria-label={`${N} calls of ${goal}`}>{K.map(([key, , v]) => <i key={key} style={{ width: `${Math.min(100, (mix[key] || 0) / Math.max(goal, N) * 100)}%`, background: `var(${v})` }} />)}</div>
    <div {...stylex.props(s.linesN)}>{K.slice().reverse().map(([key, l, v]) => <div key={key} {...stylex.props(s.lineN)}><u {...stylex.props(s.dotN)} style={{ background: `var(${v})` }} /><span {...stylex.props(s.grow)}>{l}</span><span {...stylex.props(s.pcN)}>{pc(mix[key] || 0, N)}%</span><b {...stylex.props(s.numN)}>{(mix[key] || 0).toLocaleString('en-AU')}</b></div>)}</div>
    <section {...stylex.props(s.secN)}><div {...stylex.props(s.hrow)}><h3 {...stylex.props(s.hN)}>Phone time</h3><span {...stylex.props(s.dim)}>{hasT ? hm(act) : 'None yet'}</span></div>
      {hasT && T.map(([key, l]) => <div key={key} {...stylex.props(s.lineN)}><span {...stylex.props(s.grow)}>{l}</span><b {...stylex.props(s.numN)}>{pc(tm[key] || 0, act)}%</b></div>)}</section>
    <section {...stylex.props(s.secN)}><div {...stylex.props(s.hrow)}><h3 {...stylex.props(s.hN)}>Best time to call</h3>{enough && <button {...stylex.props(s.allN)} data-hit="" onClick={() => setHours(true)}>Every hour</button>}</div>
      {enough ? tops.map(x => <div key={x.d + x.h} {...stylex.props(s.lineN)}><span {...stylex.props(s.grow)}>{x.d} {hl(x.h)}</span><b {...stylex.props(s.numN)}>{Math.round(x.r * 100)}% answer</b></div>) : <span {...stylex.props(s.dim)}>{hc} of 100 calls</span>}</section>
    <section {...stylex.props(s.secN)}><h3 {...stylex.props(s.hN)}>Appraisals by suburb</h3>{subs.length ? subs.map(x => <div key={x.s} {...stylex.props(s.lineN)}><span {...stylex.props(s.grow)}>{x.s}</span><b {...stylex.props(s.numN)}>{x.ap}</b></div>) : <span {...stylex.props(s.dim)}>None in this period</span>}</section>
    {hours && <PhonePage label="Best time to call" title="Best time to call" onBack={() => setHours(false)}><div {...stylex.props(s.hoursN)}>{bestTime}</div></PhonePage>}
  </div>;
  return <div {...stylex.props(s.page, busy && s.busy)}>
    <div {...stylex.props(s.top)}><h2 {...stylex.props(s.h)}>Call results</h2><span {...stylex.props(s.grow)} />
      <div {...stylex.props(s.nav)}><button {...stylex.props(s.arrow)} onClick={() => setOff(off - 1)} aria-label={'Previous ' + per}><Icon name="back" px={16} /></button><b {...stylex.props(s.lab)}>{label(per, a, b)}</b>
        <button {...stylex.props(s.arrow)} onClick={() => off < 0 && setOff(off + 1)} disabled={off >= 0} aria-label={'Next ' + per}><Icon name="chev" px={16} /></button></div>
      <div role="tablist" {...stylex.props(s.seg)}>{PERS.map(p => <button key={p} role="tab" aria-selected={p === per} {...stylex.props(s.sg, p === per && s.sgOn)} onClick={() => pick(p)}>{p[0].toUpperCase() + p.slice(1)}</button>)}</div></div>
    <div {...stylex.props(s.res)}>{K.map(([key, l, v]) => <div key={key} {...stylex.props(s.rc)} style={{ boxShadow: `inset 3px 0 0 var(${v})` }}><span {...stylex.props(s.dim)}>{l}</span><b {...stylex.props(s.big)}>{(mix[key] || 0).toLocaleString('en-AU')}<small {...stylex.props(s.pc)}>{pc(mix[key] || 0, N)}%</small></b></div>)}
      <div {...stylex.props(s.tot)}><span {...stylex.props(s.dim)}>Calls</span><b {...stylex.props(s.big)}>{N.toLocaleString('en-AU')}<small {...stylex.props(s.pc)}>of {goal.toLocaleString('en-AU')}</small></b></div></div>
    <Blocks d={d} />
    <div {...stylex.props(s.bottom)}>
      <div {...stylex.props(s.col)}>
        {phoneTime}
        {bestTime}
      </div>
      <div {...stylex.props(s.col, s.side)}>{bySuburb}</div>
    </div>
  </div>;
}

const s = stylex.create({
  // phones: one column that scrolls, the total first, then what the calls came to
  pageN: { height: '100%', overflowY: 'auto', overscrollBehaviorY: 'contain', paddingBottom: space.s6, transitionProperty: 'opacity', transitionDuration: '150ms' },
  tabsN: {},
  navN: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingInline: '6px' }, labN: { fontSize: size.md, fontWeight: 600 },
  totN: { display: 'flex', alignItems: 'baseline', gap: space.s3, paddingInline: space.s5, paddingTop: space.s4 }, bigN: { fontSize: '44px', lineHeight: 1.1, fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' },
  goalN: { display: 'flex', height: '10px', marginInline: space.s5, marginTop: space.s4, marginBottom: space.s4, backgroundColor: color.surface, overflow: 'hidden' },
  linesN: { display: 'flex', flexDirection: 'column', paddingInline: space.s5 }, lineN: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '44px', fontSize: size.md }, dotN: { width: '10px', height: '10px', flexShrink: 0 }, pcN: { color: color.text3, fontVariantNumeric: 'tabular-nums' }, numN: { minWidth: '32px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  secN: { display: 'flex', flexDirection: 'column', marginTop: '28px', paddingInline: space.s5 }, hN: { margin: 0, fontSize: '17px', fontWeight: 600, letterSpacing: '-0.01em', lineHeight: '32px' }, allN: { height: '44px', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' }, hoursN: { display: 'flex', flexDirection: 'column', gap: space.s4, padding: space.s5 },
  page: { display: 'flex', flexDirection: 'column', gap: space.s4, height: '100%', minHeight: 0, overflowY: { default: null, '@media (max-width: 700px)': 'auto' }, padding: { default: space.s5, '@media (max-width: 700px)': space.s3 }, boxSizing: 'border-box', transitionProperty: 'opacity', transitionDuration: '150ms' },
  busy: { opacity: 0.6 },
  no: { color: color.text2 },
  top: { display: 'flex', alignItems: 'center', gap: space.s4, flexShrink: 0, flexWrap: { default: 'nowrap', '@media (max-width: 599px)': 'wrap' }, rowGap: space.s2 },
  h: { margin: 0, fontSize: size.md, fontWeight: 600 },
  grow: { flexGrow: 1, minWidth: 0 },
  nav: { display: 'flex', alignItems: 'center', gap: '2px' },
  arrow: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: 'transparent', color: { default: color.text1, ':hover': color.accentText, ':disabled': color.text4 }, opacity: { default: 1, ':active': 0.7 }, cursor: { default: 'pointer', ':disabled': 'default' } },   // HAY-108: arrows with no box
  lab: { minWidth: '130px', textAlign: 'center', fontSize: size.md },
  seg: { display: 'flex', gap: '2px' },
  sg: { height: '36px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  sgOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  res: { display: 'flex', gap: '2px', flexShrink: 0 },
  rc: { flex: '1 1 0', display: 'flex', flexDirection: 'column', gap: space.s1, paddingBlock: space.s3, paddingInline: space.s4, backgroundColor: color.surface },
  tot: { flex: '1.2 1 0', display: 'flex', flexDirection: 'column', gap: space.s1, paddingBlock: space.s3, paddingInline: space.s4, backgroundColor: color.surface },
  dim: { color: color.text2, fontSize: size.sm },
  big: { fontSize: size.xl, fontWeight: 600, fontVariantNumeric: 'tabular-nums', display: 'flex', alignItems: 'baseline', gap: space.s2 },
  pc: { fontSize: size.sm, fontWeight: 600, color: color.text2 },
  dots: { flex: '1 1 0', minHeight: '80px', overflow: 'hidden' }, cv: { display: 'block' },
  bottom: { display: 'grid', gridTemplateColumns: { default: '2fr 1fr', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: space.s5, flexShrink: 0 },
  col: { display: 'flex', flexDirection: 'column', gap: space.s3, minWidth: 0 },
  side: { padding: space.s4, backgroundColor: color.surface, alignSelf: 'stretch' },
  hrow: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: space.s3 },
  gapTop: { marginTop: { default: space.s3, '@media (max-width: 700px)': 0 } },
  bar: { display: 'flex', gap: '2px', height: '20px' },
  seg2: { display: 'block', minWidth: '2px' },
  leg: { display: 'flex', flexWrap: 'wrap', columnGap: space.s5, rowGap: space.s2, fontSize: size.sm, color: color.text2 },
  legI: { display: 'inline-flex', alignItems: 'center', gap: space.s2 },
  dot: { width: '10px', height: '10px', display: 'inline-block' },
  heat: { display: 'grid', gridTemplateColumns: '40px repeat(10, 1fr)', gap: '2px', gridAutoRows: '25px' },
  hd: { display: 'flex', alignItems: 'center' }, hx: { textAlign: 'center', alignSelf: 'center' },
  cell: { display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.onColour, fontSize: size.xs, fontWeight: 600, fontStyle: 'normal' },
  scale: { display: 'flex', alignItems: 'center', gap: space.s3, paddingLeft: '42px' },
  grad: { flexGrow: 1, height: '4px', backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${color.accent} 18%, transparent), ${color.accent})` },
  need: { display: 'flex', flexDirection: 'column', gap: space.s2 },
  track: { display: 'block', height: '8px', backgroundColor: color.raised, flexGrow: 1 },
  fill: { display: 'block', height: '100%', backgroundColor: color.accent },
  sub: { display: 'grid', gridTemplateColumns: '1fr 32px 1fr', alignItems: 'center', gap: space.s3, fontSize: size.sm },
  subT: { height: '8px' },
});

// 14 Dec: read the period you last looked at in the background after the app opens, so Stats opens with numbers
export function preloadStats() { if (isDemo()) return; let p: Per = 'week'; try { const x = localStorage.getItem('dp_st9') as Per; if (PERS.includes(x)) p = x; } catch { /* private */ }
  load(p, 0).catch(() => {}); loadAll().catch(() => {}); }
