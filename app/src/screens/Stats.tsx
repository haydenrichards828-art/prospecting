// Stats (js/13-stats.js): one screen. The numbers and blocks are there at once (24 Dec: they counted up from nothing for
// 300ms, so the one thing you came to read couldn't be read). Call results across the top double
// as the key to the blocks, one block per call coloured by how far it got, filled towards the period's goal. Phone time
// and best time to call (every call ever) underneath, appraisals by suburb beside them. Data: the boot function, stats.
import { BarButton, Tabs } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { cachedRead, readNow } from '../reads';
import { age } from '../sync';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { isNext } from '../next/look';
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
  const days = Math.round((+b - +a) / 864e5) + 1, unit = days === 1 ? 'hour' : days <= 31 ? 'day' : days <= 100 ? 'week' : 'month', steps: Raw[] = [];
  if (unit === 'hour') for (let h = 9; h <= 18; h++) steps.push({ s: iso(a) + 'T' + String(h).padStart(2, '0'), goal: 10, n: 1 });
  else for (let q = new Date(a); q <= b;) { const e = unit === 'day' ? new Date(+q + 864e5) : unit === 'week' ? new Date(+q + (8 - (q.getUTCDay() || 7)) * 864e5) : new Date(Date.UTC(q.getUTCFullYear(), q.getUTCMonth() + 1, 1)); let g = 0; for (let z = new Date(q); z < e && z <= b; z = new Date(+z + 864e5)) if (z.getUTCDay() % 6) g += 100; steps.push({ s: iso(q) + 'T00', goal: g, n: g && q <= t ? 1 : 0 }); q = e; }
  const wt = steps.map(x => x.n * x.goal * (.6 + rnd() * .8)), ws = wt.reduce((p, q) => p + q, 0) || 1; steps.forEach((x, i) => { x.mix = Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, Math.round(v * wt[i] / ws)])); });
  const suburbs = ['Thirroul', 'Woonona', 'Bulli', 'Corrimal', 'Austinmer'].map((s, i) => ({ s, n: Math.round(calls * (.28 - i * .04)), ap: Math.round(mix.ap * (.3 - i * .04)) })).filter(x => x.ap > 0);
  return { unit, steps, to: iso(b), won: { ap: mix.ap, li: Math.round(mix.ap * .5), so: mix.so }, prev: { calls: Math.round(calls * .9), answered: Math.round((calls - mix.na) * .94), leads: mix.ld + 1, ap: Math.max(0, mix.ap - 2), li: Math.round(mix.ap * .4), so: mix.so }, calls, goal, mix, time: (() => { const talk = .1 + rnd() * .16, ring = .03 + rnd() * .05; return { talk: Math.round(active * talk), ring: Math.round(active * ring), between: Math.round(active * (1 - talk - ring)), active, timed: calls }; })(), heat, heat_calls: calls, suburbs }; }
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

// The calls, as cubes piled by hour, day, week or month (Hayden, 29 Dec: "keep the cubes"). Each block of grey is that day's
// goal and fills from the bottom, so one picture says how many, when, how they went and how far off. All blocks share one scale.
function Piles({ d }: { d: Raw }) { const ref = useRef<HTMLCanvasElement>(null), narrow = useNarrow(), now = new Date(today().getTime()).toISOString().slice(0, 10), unit = d.unit as string;
  const tot = (x: Raw) => K.reduce((t, [k]) => t + (x.mix?.[k] || 0), 0), all: Raw[] = d.steps || [], st = all.filter(x => x.goal > 0 || tot(x) > 0), n = st.length || 1, gap = n > 13 ? (narrow ? 3 : 8) : narrow ? 6 : 18, [per, setPer] = useState(1), H = narrow ? 112 : 132;
  useEffect(() => { const c = ref.current; if (!c) return; const box = c.parentElement!;
    const draw = () => { const W = box.clientWidth; if (!W) return; const cw = (W - gap * (n - 1)) / n, most = Math.max(1, ...st.map(x => Math.max(x.goal, tot(x)))), least = narrow ? 6 : 9, dpr = devicePixelRatio || 1;
      // the biggest cubes that fit, in full rows for an ordinary goal, so a block's top edge is straight; only then more calls to a cube
      const goals = st.map(x => x.goal).sort((p, q) => p - q), usual = goals[goals.length >> 1] || most; let k = 1, wide = 1, pitch = 0;
      for (k of [1, 2, 5, 10, 20, 25, 50, 100, 200, 500]) { const m = Math.ceil(most / k), u = Math.ceil(usual / k); let best = 0;
        for (const even of [true, false]) { if (best) break; for (let w = 1; w <= m; w++) { if (even && u % w) continue; const z = Math.min((cw + 2) / w, (H + 2) / Math.ceil(m / w), 26); if (z < least) continue; const q = z * z * (.5 + .5 * Math.min(1, z * w / cw)); if (q > best) { best = q; wide = w; pitch = z; } } }
        if (best) break; }
      setPer(k); if (!pitch) pitch = least; const g = pitch > 16 ? 3 : 2, cs = getComputedStyle(document.documentElement), v = (q: string) => cs.getPropertyValue(q).trim(), px = (z: number) => Math.round(z * dpr) / dpr;
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + 'px'; c.style.height = H + 'px'; const x = c.getContext('2d')!; x.scale(dpr, dpr); const later = v('--p-n2'), empty = v('--p-n4');
      st.forEach((o, i) => { const N = tot(o), m = Math.ceil(Math.max(o.goal, N) / k), ends: [number, string][] = []; let sum = 0; K.forEach(([key, , q]) => { sum += o.mix[key] || 0; ends.push([sum, v(q === '--p-raised2' ? '--p-text3' : q)]); });
        for (let j = 0; j < m; j++) { const at = j * k, X = i * (cw + gap) + (j % wide) * pitch, Y = H - (Math.floor(j / wide) + 1) * pitch + g; x.fillStyle = at < N ? ends.find(e => Math.min(at + k / 2, N - .5) < e[0])?.[1] || empty : o.s.slice(0, 10) > now ? later : empty; x.fillRect(px(X), px(Y), px(X + pitch) - px(X) - g, px(Y + pitch) - px(Y) - g); } }); };
    draw(); const ro = new ResizeObserver(draw); ro.observe(box); return () => ro.disconnect(); }, [d, narrow]);
  const at = (x: Raw) => new Date(x.s.slice(0, 10) + 'T00:00:00Z'), f = (x: Raw, o: Intl.DateTimeFormatOptions) => at(x).toLocaleDateString('en-AU', { ...o, timeZone: 'UTC' }), hr = (x: Raw) => +x.s.slice(11);
  const name = (x: Raw) => unit === 'hour' ? hl(hr(x)) : unit === 'month' ? f(x, { month: 'short' }) : unit === 'week' ? f(x, { day: 'numeric', month: 'short' }) : n <= 7 ? f(x, { weekday: 'short' }) : f(x, { day: 'numeric' });
  const short = (x: Raw, i: number) => !narrow || n <= 7 ? name(x) : unit === 'hour' ? hr(x) % 12 || 12 : unit === 'month' ? name(x)[0] : i % 4 ? '' : f(x, { day: 'numeric' });
  const say = (x: Raw) => { const N = tot(x), a = N - (x.mix.na || 0); return `${unit === 'day' ? f(x, { weekday: 'short', day: 'numeric', month: 'short' }) : unit === 'week' ? 'Week of ' + name(x) : name(x)}: ${N} calls, ${a} answered${x.mix.ld ? `, ${x.mix.ld} lead${x.mix.ld === 1 ? '' : 's'}` : ''}`; };
  return <div className="nt-cu"><canvas ref={ref} aria-hidden="true" /><div className="nt-cl" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, columnGap: gap }}>{st.map((x, i) => { const N = tot(x); return <div key={x.s} role="img" aria-label={say(x)} data-tip={say(x) + (per > 1 ? `. Each cube is ${per} calls` : '')} style={{ paddingTop: H + 8 }} data-now={unit !== 'hour' && x.s.slice(0, 10) <= now && (st[i + 1] ? st[i + 1].s.slice(0, 10) > now : d.to >= now) ? '' : undefined}><span>{short(x, i)}</span>{!(narrow && n > 7) && <b>{N ? N.toLocaleString('en-AU') : ''}</b>}</div>; })}</div></div>; }

export function StatsScreen() {
  const narrow = useNarrow(), [per, setPer] = useState<Per>(() => { try { const p = localStorage.getItem('dp_st9') as Per; return PERS.includes(p) ? p : 'week'; } catch { return 'week'; } });
  const [off, setOff] = useState(0), [d, setD] = useState<Raw | null>(() => peek(per, 0)), [A, setA] = useState<Raw | null>(() => all || (isDemo() ? null : readNow<Raw>('stats:all') || null)), [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(0); useEffect(() => { const f = () => setFresh(n => n + 1); addEventListener('v2stats', f); return () => removeEventListener('v2stats', f); }, []);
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
  const top = rates.slice().sort((p, q) => q - p)[Math.min(4, rates.length - 1)] ?? 2, lo = Math.min(...rates, 1), hi = Math.max(...rates, 0);
  const subs: Raw[] = d.suburbs || [], mx = Math.max(1, ...subs.map(x => x.ap));
  const bst = best as { r: number; d: string; h: number } | null;
  const phoneTime = <>
        <div {...stylex.props(s.hrow)}><h3 {...stylex.props(s.h)}>Phone time</h3><span {...stylex.props(s.dim)}>{hasT ? hm(act) + ' total' : ''}</span></div>
        <div {...stylex.props(s.bar)}>{hasT ? T.map(([key, , v]) => <i key={key} {...stylex.props(s.seg2)} style={{ flex: Math.max(tm[key] || 0, 0), background: `var(${v})` }} />) : <i {...stylex.props(s.seg2)} style={{ flex: 1, background: 'var(--p-surface)' }} />}</div>
        <div {...stylex.props(s.leg)}>{T.map(([key, l, v]) => <span key={key} {...stylex.props(s.legI)}><u {...stylex.props(s.dot)} style={{ background: `var(${v})` }} /><b>{hasT ? pc(tm[key] || 0, act) + '%' : '0%'}</b> {l}</span>)}</div></>;
  const bestTime = <>
        <div {...stylex.props(s.hrow, s.gapTop)}><h3 {...stylex.props(s.h)}>Best time to call</h3><span {...stylex.props(s.dim)}>{bst ? `${bst.d} ${hl(bst.h)} ${Math.round(bst.r * 100)}%, ${hc.toLocaleString('en-AU')} calls` : ''}</span></div>
        {enough ? <><div {...stylex.props(s.heat)}>{dn.map((nm, i) => [<span key={nm} {...stylex.props(s.dim, s.hd)}>{nm}</span>, ...hrs.map(h => { const x = H[(i + 1) + '|' + h]; if (!x || x.n < 5) return <i key={h} {...stylex.props(s.cell)} />;
            const r = x.a / x.n, v = hi > lo ? (r - lo) / (hi - lo) : 1; return <i key={h} data-tip={`${nm} ${hl(h)}: ${x.a} of ${x.n} answered`} {...stylex.props(s.cell)} style={{ background: `color-mix(in srgb, var(--p-accent) ${Math.round((.18 + v * .82) * 100)}%, transparent)` }}>{r >= top ? Math.round(r * 100) + '%' : ''}</i>; })])}
            <span />{hrs.map(h => <span key={h} {...stylex.props(s.dim, s.hx)} aria-label={hl(h)}>{narrow ? h % 12 || 12 : hl(h)}</span>)}</div>
          <div {...stylex.props(s.scale)}><span {...stylex.props(s.dim)}>Fewer answered</span><i {...stylex.props(s.grad)} /><span {...stylex.props(s.dim)}>More</span></div></>
          : <div {...stylex.props(s.need)}><b>{hc} of 100 calls</b><span {...stylex.props(s.track)}><i {...stylex.props(s.fill)} style={{ width: Math.min(100, hc) + '%' }} /></span></div>}</>;
  const bySuburb = <><h3 {...stylex.props(s.h)}>Appraisals by suburb</h3>
        {subs.length ? subs.map(x => <div key={x.s} {...stylex.props(s.sub)}><span {...stylex.props(s.grow)}>{x.s}</span><b>{x.ap}</b><span {...stylex.props(s.track, s.subT)}><i {...stylex.props(s.fill)} style={{ width: x.ap / mx * 100 + '%' }} /></span></div>)
          : <span {...stylex.props(s.dim)}>No appraisals booked in this period yet</span>}</>;
  // the new look (29 Dec, second go after research): what happened in one strip read left to right like the job itself, each with
  // the period before beside it; the calls piled up by day against the goal; then when to ring, and where the time went
  if (isNext()) { const f = (n: number) => n.toLocaleString('en-AU'), prev = d.prev || {}, was = (prev.calls || 0) + (prev.ap || 0) + (prev.li || 0) + (prev.so || 0) > 0, won = d.won || { ap: mix.ap || 0, li: 0, so: mix.so || 0 }, ans = N - (mix.na || 0);
    const running = off === 0, than = { day: 'the same day last week', week: 'last week', month: 'last month', quarter: 'last quarter', year: 'last year' }[per], cmp = running && per !== 'day' ? 'by this point ' + than : off < 0 && per !== 'day' ? `the ${per} before` : than;
    const tile = (l: string, n: number, small = '', p?: number, c?: string) => { const g = n - (p || 0); return <div key={l} className="nt-t"><span>{c && <i style={{ background: `var(${c})` }} />}{l}</span><p><b>{f(n)}</b>{small && <small>{small}</small>}{was && p != null && g !== 0 && <em data-tip={`${f(p)} ${cmp}`} aria-label={`${g > 0 ? 'up' : 'down'} ${f(Math.abs(g))} on ${f(p)} ${cmp}`}>{g > 0 ? '\u2191' : '\u2193'}{f(Math.abs(g))}</em>}</p></div>; };
    return <div className="n nt-st" data-busy={busy ? '' : undefined}>
      <div className="n-dh nt-sp"><div role="tablist" aria-label="Period">{PERS.map(p => <button key={p} role="tab" aria-selected={p === per} onClick={() => pick(p)}>{p[0].toUpperCase() + p.slice(1)}</button>)}</div>
        <div className="nt-sn"><button className="n-ic" onClick={() => setOff(off - 1)} aria-label={'Previous ' + per}><Icon name="back" px={18} /></button><b>{label(per, a, b)}</b><button className="n-ic" onClick={() => off < 0 && setOff(off + 1)} disabled={off >= 0} aria-label={'Next ' + per}><Icon name="chev" px={18} /></button></div></div>
      <div className="nt-ts">{tile('Calls', N, `of ${f(goal)}`, prev.calls)}{tile('No answer', mix.na || 0, N ? pc(mix.na || 0, N) + '%' : '', undefined, '--p-nothing')}{tile('Answered', ans, N ? pc(ans, N) + '%' : '', undefined, '--p-text3')}{tile('Leads', mix.ld || 0, '', prev.leads, '--p-accent')}{tile('Appraisals', won.ap, '', prev.ap, mix.ap ? '--p-win' : undefined)}{tile('Listings', won.li, '', prev.li)}{tile('Sold', won.so, '', prev.so, mix.so ? '--p-warn' : undefined)}</div>
      <Piles d={d} />
      <div className="nt-sb"><section><h3>Best time to call{bst && <span>{bst.d} {hl(bst.h)}</span>}</h3>
          {enough ? <div className="nt-sm">{dn.map((nm, i) => [<span key={nm}>{nm}</span>, ...hrs.map(h => { const x = H[(i + 1) + '|' + h]; if (!x || x.n < 5) return <i key={h} />; const r = x.a / x.n, v = hi > lo ? (r - lo) / (hi - lo) : 1;
              return <i key={h} data-on="" data-tip={`${x.a} of ${x.n} answered`} aria-label={`${nm} ${hl(h)}, ${Math.round(r * 100)}% answered`} style={{ background: `color-mix(in srgb, var(--p-accent) ${Math.round((.2 + v * .8) * 100)}%, var(--p-n2))` }}>{Math.round(r * 100)}%</i>; })])}
            <span />{hrs.map(h => <span key={h} data-h="">{narrow ? h % 12 || 12 : hl(h)}</span>)}</div>
            : <div className="nt-sr"><span>{hc} of 100 calls</span><u><i style={{ width: Math.min(100, hc) + '%', background: 'var(--p-accent)' }} /></u></div>}</section>
        <div className="nt-sc"><section><h3>Phone time{hasT && <span>{act >= 600 ? `${Math.round(N / (act / 3600))} calls an hour` : hm(act)}</span>}</h3>
          <div className="nt-pt">{hasT && T.map(([key, , v]) => <i key={key} style={{ flexGrow: tm[key] || 0, background: `var(${v === '--p-raised2' ? '--p-n4' : v})` }} />)}</div>
          <div className="nt-pl">{T.map(([key, l, v]) => <div key={key}><span><i style={{ background: `var(${v === '--p-raised2' ? '--p-n4' : v})` }} />{l}</span><b>{hasT ? hm(tm[key] || 0) : '0m'}</b></div>)}</div></section>
        <section><h3>Appraisals by suburb</h3>{subs.length ? subs.map(x => <div key={x.s} className="nt-sr"><span>{x.s}</span><u><i style={{ width: x.ap / mx * 100 + '%', background: 'var(--p-accent)' }} /></u><b>{f(x.ap)}</b></div>) : <p className="nt-sx">None yet</p>}</section></div></div></div>; }
  if (narrow) return <div {...stylex.props(s.pageN, busy && s.busy)}>
    <div {...stylex.props(s.tabsN)}><Tabs label="Period" at={per} onPick={pick} items={PERS.map(p => ({ v: p, label: p[0].toUpperCase() + p.slice(1) }))} /></div>
    <div {...stylex.props(s.navN)}><BarButton icon="back" label={'Previous ' + per} onClick={() => setOff(off - 1)} /><b {...stylex.props(s.labN)}>{label(per, a, b)}</b><BarButton icon="chev" label={'Next ' + per} disabled={off >= 0} onClick={() => setOff(off + 1)} /></div>
    <div {...stylex.props(s.resN)}><div {...stylex.props(s.rc, s.rcAll)}><b {...stylex.props(s.bigN)}>{N.toLocaleString('en-AU')}</b><span {...stylex.props(s.dim)}>of {goal.toLocaleString('en-AU')} calls</span></div>
      {K.map(([key, l, v]) => <div key={key} {...stylex.props(s.rc)} style={{ boxShadow: `inset 3px 0 0 var(${v})` }}><b {...stylex.props(s.big)}>{(mix[key] || 0).toLocaleString('en-AU')}<small {...stylex.props(s.pc)}>{pc(mix[key] || 0, N)}%</small></b><span {...stylex.props(s.dim)}>{l}</span></div>)}</div>
    <div {...stylex.props(s.blocksN)}><Blocks d={d} /></div>
    <section {...stylex.props(s.secN)}>{phoneTime}</section><section {...stylex.props(s.secN)}>{bestTime}</section><section {...stylex.props(s.secN)}>{bySuburb}</section>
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
  tabsN: { paddingTop: space.s4 },
  navN: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingInline: '6px' }, labN: { fontSize: size.md, fontWeight: 600 },
  resN: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '2px', paddingInline: space.s5 },
  rcAll: { justifyContent: 'center' }, bigN: { fontSize: '28px', lineHeight: 1.1, fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' },
  blocksN: { height: '120px', display: 'flex', flexDirection: 'column', marginInline: space.s5, marginTop: space.s4 },
  secN: { display: 'flex', flexDirection: 'column', gap: space.s4, marginTop: space.s6, paddingInline: space.s5 },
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
  // changing the period slides each bar to its new length, so you see what grew and what shrank (Hayden, 25 Dec, from Linear's list)
  seg2: { display: 'block', minWidth: '2px', transition: { default: 'none', '@media (prefers-reduced-motion: no-preference)': 'flex-grow 420ms cubic-bezier(0.23, 1, 0.32, 1)' } },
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
  fill: { display: 'block', height: '100%', backgroundColor: color.accent, transition: { default: 'none', '@media (prefers-reduced-motion: no-preference)': 'width 420ms cubic-bezier(0.23, 1, 0.32, 1)' } },
  sub: { display: 'grid', gridTemplateColumns: '1fr 32px 1fr', alignItems: 'center', gap: space.s3, fontSize: size.sm },
  subT: { height: '8px' },
});

// 14 Dec: read the period you last looked at in the background after the app opens, so Stats opens with numbers
export function preloadStats() { if (isDemo()) return; let p: Per = 'week'; try { const x = localStorage.getItem('dp_st9') as Per; if (PERS.includes(x)) p = x; } catch { /* private */ }
  load(p, 0).catch(() => {}); loadAll().catch(() => {}); }
