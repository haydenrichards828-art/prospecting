// The person page's new layout (28 Dec): who and the call across the top, what happened in the middle, notes and results along
// the bottom, the house and the facts on the right. screens/Leads.tsx LeadPanel and Pipeline.tsx DealPanel still do all the work.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, Menu, Sheet, StepCtx, useAsk, useNarrow, type MenuItem } from '../ui/parts';
import { BarButton, InBar, InFoot, useSlots } from '../ui/phone';
import { Anchored } from '../ui/float';
import { useDraft } from '../ui/keep';
import { calm, flow } from '../ui/motion';
import { useStay } from '../ui/keep';
import { LeadTasks } from '../tasks/LeadTasks';
import { AreaSheet } from '../calls/area';
import { openId4me } from '../calls/id4me';
import { BuyRows } from './buyform';
import { TIMEFRAMES, readMoney, readRange, showMoney, showRange, type BuyRaw } from '../ui/factedit';
import { SOURCES as CAME } from '../ui/details';
import { SOURCES } from '../pipe';
import { stockOf, toStock } from '../stock/link';
import { moveTo } from '../ui/leadacts';
import { dayKey } from '../ui/pickers';
import { listingLine, type Match } from '../matches';
import { fmtPh, phList } from '../phone';
import { roomsOf } from '../screens/Calls';
import type { DealParts } from '../ui/deal';
import { subList } from '../suburbs';
import type { Lead, Note } from '../data';
import type { NoteFile } from '../notefiles';
import { aerial, type LeadStore, type Raw } from '../live';
import { Ask, FactRows, House, HouseAs, NoteBar, Results, Timeline, copyAddr, homeEvents, dealEvents, pastEvents, noteEvents, openMaps, roleDot, shortAddr, tint, type FactD, type Res } from './parts';
import { ShareSheet, WithChip, aboutLead, useAt } from './share';
import { flipSide, setPage, useBar, usePeek } from './look';

// who else is in the list, for the list beside them and Next (App.tsx fills it)
export type StepItem = { name: string; sub?: string; group?: string; late?: boolean };
export const NextList = createContext<{ items: StepItem[]; at: number; onGo: (k: number) => void } | null>(null);
// J and K step through the list, L shows and hides it: the same keys as before
export function StepKeys({ i, n, onGo }: { i: number; n: number; onGo: (k: number) => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]')) return;
      if (e.key === 'j' && i < n - 1) { e.preventDefault(); onGo(i + 1); } else if (e.key === 'k' && i > 0) { e.preventDefault(); onGo(i - 1); } else if (e.key === 'l') { e.preventDefault(); flipSide(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [i, n, onGo]);
  return null; }
export type SideRow = { k: string | number; name: string; sub?: string; photo?: string | null; end?: string; group?: string; on?: boolean; done?: boolean; go: () => void };
export function Side({ rows }: { rows: SideRow[] }) { const box = useRef<HTMLDivElement>(null), at = rows.findIndex(r => r.on), [shut, setShut] = useStay<Record<string, boolean>>('n:side', {});
  useEffect(() => { box.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); }, [at]);
  return <nav className="n-side" aria-label="The list"><div ref={box}>{rows.map((r, i) => { const head = r.group && (i === 0 || rows[i - 1].group !== r.group), no = !!r.group && !!shut[r.group];
    return <div key={r.k}>{head && <button className="n-gh" aria-expanded={!no} onClick={() => setShut({ ...shut, [r.group!]: !no })}>{r.group}<span><Icon name="down" px={16} /></span></button>}
      {(!no || r.on) && <button className="n-sr" data-done={r.done ? '' : undefined} aria-current={r.on ? 'true' : undefined} data-pic={r.photo !== undefined ? '' : undefined} onClick={r.go}>{r.photo !== undefined && <span className="n-srp"><Icon name="house" px={16} />{r.photo && <img src={r.photo} alt="" loading="lazy" onError={e => e.currentTarget.remove()} />}</span>}<b>{r.name}{r.sub && <small>{r.sub}</small>}</b>{r.end && <i>{r.end}</i>}</button>}</div>; })}</div></nav>; }
// ---- on a phone ----
// 29 Dec (Hayden: "it needs to deeply reflect the desktop design"): the computer's page in one column. The house heads it, then
// who they are and the number; what happened and the house's details are two tabs, side by side; the notes and the results are
// pinned along the bottom, notes above results, where the computer has them. Scrolling the history takes the house away and
// leaves the number and the tabs, and the name moves up into the bar (Linear's phone app does the same with an issue).
const tall = () => innerHeight > 740;
const bar = (r: HTMLElement) => r.parentElement?.querySelector<HTMLElement>(':scope > header')?.offsetHeight || 0;
// the bottom of a phone's call or person is one step at a time (Hayden, 30 Dec: "too many components"): first the number, with Skip or
// Next and Result; once you ring, or press Result, the notes and the results are there instead, and the phone brings the number back
const Stage = createContext<{ log: boolean; set: (v: boolean) => void; both: boolean } | null>(null);
const RANG = 'dp_rang'; let fresh1 = true;   // a phone can reload the page while you talk: it comes back to the notes, not the number
const rang = (k?: string | number) => { try { if (k != null) localStorage.setItem(RANG, JSON.stringify([String(k), Date.now()])); else { const [a, t] = JSON.parse(localStorage.getItem(RANG) || '[]'); return Date.now() - t < 9e5 ? a as string : ''; } } catch { /* private */ } return ''; };
function PhoneMan({ k, head, asks, body, note, results, info, second }: { second: string; k: string | number; head: ReactNode; asks?: ReactNode; body: ReactNode; note?: ReactNode; results?: ReactNode; info: ReactNode }) {
  const [at, setAt] = useState(0), box = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), slots = useSlots(), setName = slots?.name, setOver = slots?.over, [ph] = useState(() => tall() ? 148 : 104), now = useRef(at); now.current = at;
  const root = () => box.current?.closest<HTMLElement>('[data-page-body]');
  const [log, setLog] = useState(false), foot = slots?.foot;
  useLayoutEffect(() => { setLog(!!foot?.querySelector('textarea')?.value.trim() || (fresh1 && rang() === String(k))); if (foot) fresh1 = false; }, [k, foot]);
  const stage = { log, both: !note, set: (v: boolean) => { if (v) rang(k); setLog(v); } };
  useLayoutEffect(() => { setAt(0); root()?.scrollTo(0, 0); }, [k]);
  // the house goes right to the top of the screen with the arrow and the dots on it (Hayden, 30 Dec: the bar took too much space). The
  // name takes their place once it has scrolled under them
  useLayoutEffect(() => { setOver?.(true); return () => setOver?.(false); }, [setOver]);
  useEffect(() => { const r = root(), h = box.current?.querySelector('h1'); if (!r || !h || !setName) return; const o = new IntersectionObserver(([v]) => setName(v.intersectionRatio < 1 && v.boundingClientRect.bottom < (v.rootBounds?.bottom ?? 0) ? h.textContent || '' : ''), { root: r, rootMargin: `-${bar(r)}px 0px 0px 0px`, threshold: [0, 1] }); o.observe(h); return () => { o.disconnect(); setName(''); }; }, [k, setName]);
  const go = (i: number, from = 0) => { if (i === now.current) return; const r = root(), b = box.current!, d = i > now.current ? 1 : -1, top = [...b.querySelectorAll<HTMLElement>('.n-pic,.n-nm,.n-chips')].reduce((n, e) => n + e.offsetHeight + parseFloat(getComputedStyle(e).marginTop), 0) - (r ? bar(r) : 0);
    setAt(i); if (r && r.scrollTop > top) requestAnimationFrame(() => { r.scrollTop = top; });
    if (!calm()) requestAnimationFrame(() => view.current?.children[i]?.animate([{ transform: `translateX(${d * (from ? 60 : 24)}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.25,.46,.45,.94)' })); };
  const goRef = useRef(go); goRef.current = go;
  // a swipe moves between the two tabs. Right on the first one is still the page's own way back (ui/stack.ts)
  useEffect(() => { const v = view.current; if (!v) return; let x = 0, y = 0, dx = 0, on = false, off = true, el: HTMLElement | null = null;
    const ok = (t: EventTarget | null) => { for (let e = t as HTMLElement | null; e && e !== v; e = e.parentElement) { if (e.matches('input,textarea,select,[role=slider],[data-noswipe]') || (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX))) return false; } return true; };
    const s = (e: TouchEvent) => { off = e.touches.length > 1 || !ok(e.target); on = false; dx = 0; x = e.touches[0].clientX; y = e.touches[0].clientY; el = v.children[now.current] as HTMLElement; };
    const m = (e: TouchEvent) => { if (off || !el) return; const X = e.touches[0].clientX - x, Y = e.touches[0].clientY - y;
      if (!on) { if (Math.abs(X) < 10 && Math.abs(Y) < 10) return; if (Math.abs(X) < Math.abs(Y) * 1.4 || (now.current === 0 && X > 0) || (now.current === 1 && X < 0)) { off = true; return; } on = true; }
      dx = X; el.style.transform = `translateX(${dx * .7}px)`; el.style.opacity = String(1 - Math.min(.6, Math.abs(dx) / 400)); };
    const u = () => { if (!on || !el) return; on = false; const far = Math.abs(dx) > 56, e = el; if (far) { e.style.transform = e.style.opacity = ''; goRef.current(dx < 0 ? 1 : 0, 1); } else { const a = e.animate([{ transform: e.style.transform, opacity: e.style.opacity }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' }); e.style.transform = e.style.opacity = ''; void a; } };
    v.addEventListener('touchstart', s, { passive: true }); v.addEventListener('touchmove', m, { passive: true }); v.addEventListener('touchend', u); v.addEventListener('touchcancel', u);
    return () => { v.removeEventListener('touchstart', s); v.removeEventListener('touchmove', m); v.removeEventListener('touchend', u); v.removeEventListener('touchcancel', u); }; }, []);
  return <Stage.Provider value={stage}><InFoot><div className="n n-pf" hidden={!!note && !log}>{note && <div className="n-pfn"><button className="n-ic" aria-label="Back to the number" onClick={() => setLog(false)}><Icon name="phone" px={18} /></button><div>{note}</div></div>}{results}</div></InFoot>
    <div ref={box} className="n n-pp" data-person="" style={{ '--ph': ph + 'px' } as CSSProperties}><HouseAs.Provider value="pic">{info}</HouseAs.Provider>{head}
      <div className="n-tb" role="tablist" aria-label="This person">{['History', second].map((t, i) => <button key={t} role="tab" aria-selected={at === i} onClick={() => go(i)}>{t}</button>)}</div>
      <div ref={view} className="n-pv" data-noswipe={at ? '' : undefined}><section hidden={at !== 0} className="n-hist">{asks}{body}</section><section hidden={at !== 1}><HouseAs.Provider value="rest">{info}</HouseAs.Provider></section></div></div></Stage.Provider>; }
// the three dots: beside the number on a computer, in the top bar on a phone
export const Dots = ({ on }: { on: (el: HTMLElement) => void }) => { const x = useSlots(); return useNarrow() && x ? <InBar><BarButton last icon="more" px={22} label="More" onClick={on} /></InBar>
  : <button className="n-q" data-dots="" aria-label="More" data-tip="More (M)" aria-haspopup="menu" onClick={e => on(e.currentTarget)}><Icon name="more" px={16} /></button>; };
// the page itself: every person, home or call fills the same places
export function Page(p: PageP) { const x = useSlots(); return useNarrow() && x && !p.flush ? <PhoneMan {...p} second={p.second || 'House'} /> : <WidePage {...p} />; }
type PageP = { second?: string; swap?: boolean; flush?: boolean; k: string | number; side?: ReactNode; head: ReactNode; asks?: ReactNode; body: ReactNode; note?: ReactNode; results?: ReactNode; info: ReactNode };
function WidePage({ side, head, asks, body, note, results, info, k, flush, swap }: { swap?: boolean; flush?: boolean; k: string | number; side?: ReactNode; head: ReactNode; asks?: ReactNode; body: ReactNode; note?: ReactNode; results?: ReactNode; info: ReactNode }) {
  const bar = useBar(), narrow = useNarrow(), hist = useRef<HTMLDivElement>(null);
  useEffect(() => { hist.current?.scrollTo(0, 0); }, [k]);
  const page = narrow ? 0 : side ? 2 : 1; useLayoutEffect(() => { setPage(page); return () => setPage(0); }, [page]); usePeek(page === 2);
  return <div className="n n-page" data-person="" data-swap={swap ? '' : undefined} data-peek={page === 2 && bar.peek ? '' : undefined} data-side={!narrow && (bar.menu || (side && bar.side)) ? '' : undefined}>{!narrow && (side || <nav className="n-side" />)}
    <div className="n-mid" data-flush={flush ? '' : undefined}>{head}<div ref={hist} className="n-hist" data-flush={flush ? '' : undefined}>{asks}{body}</div>{note}</div>{info}{results}</div>; }
// name, address, the number, and the few buttons beside it
export function Head({ wrap, name, onName, addr, full, also, children, chips, reason }: { reason?: string; wrap?: boolean; name: ReactNode; onName?: () => void; addr: string; full: string; also?: ReactNode; children: ReactNode; chips?: ReactNode }) { const st = useContext(Stage);
  return <div className="n-bar"><div className="n-nm"><h1>{onName ? <button data-hit="" data-tip="Edit names and numbers" onClick={onName}>{name}</button> : name}</h1>
      {addr && <button data-hit="" className="n-ad" aria-label={`Copy ${full}`} data-tip="Copy the address" onClick={() => copyAddr(full)}>{addr}<Icon name="copy" px={14} /></button>}{also && <div className="n-also">{also}</div>}{reason && <div className="n-why1"><i />{reason}</div>}</div>
    {st ? <InFoot><div className="n n-acts n-rg" data-wrap={wrap ? '' : undefined} hidden={st.log && !st.both} onClick={e => { if (!st.both && (e.target as HTMLElement).closest('a[href^="tel:"]')) st.set(true); }}>{children}{!st.both && <button className="n-q" onClick={() => st.set(true)}>Result</button>}</div></InFoot>
      : <div className="n-acts" data-wrap={wrap ? '' : undefined}>{children}</div>}{chips && <div ref={flow} className="n-chips">{chips}</div>}</div>; }
// whose number is whose, as initials, only with two of them: the home knows (first and second owner); if not, two names with two
// numbers go in order. Nothing is shown when it isn't known.
export const inits = (n?: string | null) => { const w = String(n || '').replace(/\(.*?\)/g, '').replace(/\b(mr|mrs|ms|miss|dr)\b\.?/gi, '').trim().split(/\s+/).filter(x => /^[A-Za-z]/.test(x)); return !w.length || /number/i.test(String(n)) ? '' : (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
export function whose(ns: string[], name?: string, home?: Raw | null): string[] { if (ns.length < 2) return []; const d = (v: unknown) => String(v || '').replace(/\D/g, '').slice(-9);
  const ppl = String(name || '').split(/\s*(?:&|\/|,| and )\s*/).filter(Boolean), sur = (ppl[ppl.length - 1] || '').split(/\s+/).slice(1).pop(), inOrder = ppl.length === ns.length ? ppl.map(p => inits(/\s/.test(p) || !sur ? p : `${p} ${sur}`)) : [];
  return ns.map((n, i) => (home && d(n) === d(home.phone) ? inits(home.owner_name) : home && d(n) === d(home.phone2) ? inits(home.owner2_name) : '') || inOrder[i] || ''); }
export const Numbers = ({ phone, name, home }: { phone?: string; name?: string; home?: Raw | null }) => { const ns = phList(phone || '').slice(0, 2); if (!ns.length) return <span className="n-tel" data-no="">No phone number yet</span>;
  const who = whose(ns, name, home); return <>{ns.map((n, i) => <a key={n} className="n-tel" data-two={ns.length > 1 ? '' : undefined} href={'tel:' + n.replace(/[^\d+]/g, '')}><Icon name="phone" px={18} />{fmtPh(n) || n}{who[i] && <i>{who[i]}</i>}</a>)}</>; };
export const tel1 = (p?: string) => (phList(p || '')[0] || '').replace(/[^\d+]/g, '');
const RT: Record<string, Res['tone']> = { lost: 'bad', listed_other: 'bad', withdrawn: 'bad', no_decision: 'later', listed: 'win', sold: 'win', appraisal: 'win' };
const RI: Record<string, string> = { lost: 'x', listed_other: 'x', withdrawn: 'x', no_decision: 'clock', listed: 'house', sold: 'check', appraisal: 'appr' };
export const dealResults = (d: DealParts, before?: () => void): Res[] => d.acts.map(a => ({ label: a.label, icon: RI[a.v] || a.icon, tone: RT[a.v] || 'win', on: () => { before?.(); a.on(); } }));
export const dealFacts = (d: DealParts): FactD[] => d.facts.map(f => ({ k: f.label, label: /^Booked/.test(f.label) ? 'Appraisal' : f.label, value: f.tone === 'add' ? undefined : f.value, late: f.tone === 'bad' || undefined, on: f.onClick }));

type P = { l: Lead; store: LeadStore; r: Raw; home?: Raw | null; house?: Raw | null; moved?: boolean; deal?: Raw; d?: DealParts; notes: Note[]; urls: Record<string, string>; addNote: (b: string) => Promise<boolean>; editNote: (n: Note, b: string) => Promise<boolean>; deleteNote: (n: Note) => void; addFiles: (f: FileList | File[], typed: string, n?: Note) => Promise<boolean>; removeFile: (n: Note, f: NoteFile) => void;
  dupes: Raw[]; merge: (d: Raw) => void; stage: [string, string]; openMenu: (at: HTMLElement, kind: 'stage' | 'tag' | 'fu' | 'appt') => void; pass: (v: string) => void; editing: boolean; setEditing: (v: boolean) => void; form: ReactNode; det: { source: string }; del: () => void;
  ap: string; apTap: (at: HTMLElement) => void; canAppraise: boolean; followUp?: string; fuDay?: string; saveFact: (f: Raw, demo: Raw) => void; buy: BuyRaw; matches: Match[]; fresh: number[]; noToHome: (m: Match) => void; sms?: (m: Match) => string; noAnswer: (more: string) => Promise<boolean>; notReady: (day: string | null) => void };
type M = { at: HTMLElement; k: 'dots' | 'send' | 'gone' | 'ready' | 'src' | 'tf' | 'homes' };
const TF: Record<string, string> = { '0–1 month': '0 to 1 month', '1–3 months': '1 to 3 months', '3–6 months': '3 to 6 months', '6–12 months': '6 to 12 months', '12+ months': 'Over 12 months', '0–1 mth': '0 to 1 month', '1–3 mths': '1 to 3 months', '3–6 mths': '3 to 6 months', '6–12 mths': '6 to 12 months' };
const money = (v: string) => { const n = readMoney(v); return n !== null && Number.isNaN(n) ? undefined : n; };

export function NextPerson(p: P) {
  const { l, r, store, home, deal, d, house, moved } = p, [menu, setMenu] = useState<M | null>(null), [draft, setDraft] = useDraft('note:' + l.id), [busy, setBusy] = useState(false), [area, setArea] = useState(false), [askNode, ask] = useAsk(), narrow = useNarrow(), list = useContext(NextList), step = useContext(StepCtx);
  const full = [l.address, l.suburb].filter(Boolean).join(', '), pid = (r.property_id ?? deal?.property_id) as number | undefined, phone = (r.phone as string) || l.phone, tel = tel1(phone), first = l.name.split(/\s*(?:&| and )\s*/)[0].split(' ')[0];
  const go = list ? { i: list.at, n: list.items.length, onGo: list.onGo } : step;
  async function save(then?: () => void) { const b = draft.trim(); if (at.caps.length) { at.save(store); return then?.(); } if (b && !busy) { setBusy(true); setDraft(''); if (!(await p.addNote(b))) setDraft(b); setBusy(false); } then?.(); }
  async function files(f: FileList | File[], typed?: string, n?: Note) { const t = n ? '' : draft.trim(); if (!n) setDraft(''); if (!(await p.addFiles(f, t, n)) && !n) setDraft(t); }
  const box = useRef<HTMLTextAreaElement>(null), about = aboutLead(l, r), at = useAt({ value: draft, set: setDraft, box, about }), [share, setShare] = useState(false);
  const flush = () => { if (draft.trim()) save(); };   // words still in the box are kept with whatever is pressed
  // ---- results ----
  const results: Res[] = d && d.acts.length ? dealResults(d, flush) : d?.near ? [{ label: 'Follow up', icon: 'clock', tone: 'later', on: el => { flush(); p.openMenu(el, 'fu'); } }, { label: 'Neighbours', icon: 'phone', tone: 'lead', on: () => d.near!() }]
    : [{ label: 'No answer', icon: 'na', tone: 'nothing', on: async () => { const t = at.caps.length ? '' : draft.trim(); if (at.caps.length) at.save(store); else setDraft(''); if (!(await p.noAnswer(t)) && t) setDraft(t); } }, { label: 'Not ready', icon: 'x', tone: 'bad', on: el => { flush(); setMenu({ at: el, k: 'ready' }); } },
      { label: 'Follow up', icon: 'clock', tone: 'later', on: el => { flush(); p.openMenu(el, 'fu'); } }, ...(p.canAppraise ? [{ label: 'Appraisal', icon: 'appr', tone: 'win' as const, on: (el: HTMLElement) => { flush(); p.apTap(el); } }] : [])];
  // ---- facts ----
  const today = dayKey(0), df = d ? dealFacts(d) : [], done = /^(Done|Add details)/.test(p.ap), hasAp = df.some(f => f.label === 'Appraisal');
  const forSale = deal && deal.stage === 'listed' ? stockOf(deal) : undefined;   // their home in Stock
  const src = deal ? SOURCES[deal.source || 'calls'] : p.det.source;
  const facts: FactD[] = [...(p.canAppraise && !hasAp && !/^(Not yet|Book one)$/.test(p.ap) ? [{ k: 'ap', label: 'Appraisal', value: p.ap, on: p.apTap }] : []), ...df,
    ...(forSale ? [{ k: 'sk', label: 'In Stock', value: shortAddr(String(forSale.address || '')), on: () => toStock(+forSale.id) }] : []),
    { k: 'fu', label: 'Follow up', value: p.followUp, late: !!p.fuDay && p.fuDay < today, on: el => p.openMenu(el, 'fu') }, { k: 'src', label: 'Came from', value: src || undefined, on: el => d && deal ? d.source(el) : setMenu({ at: el, k: 'src' }) }];
  const role = l.role, sells = role === 'Seller' || role === 'Buying and selling', b = l.buy, buys = role === 'Buyer' || role === 'Buying and selling' || (role !== 'Seller' && (!!b || Object.keys(p.buy).length > 0));
  const hope = (r.expect_price ? +r.expect_price : 0), tf = (r.timeframe as string) || l.timeframe || '';
  const selling: FactD[] = [{ k: 'tf', label: 'Timeframe', value: TF[tf] || tf || undefined, on: el => setMenu({ at: el, k: 'tf' }) },
    { k: 'pr', label: 'Their price', value: l.theirPrice, type: { start: l.theirPrice || '', hint: '$1.4m', save: v => { const n = money(v); if (n === undefined) return 'Type the price like 1.4m or 950k'; p.saveFact({ expect_price: n }, { theirPrice: showMoney(n) || undefined }); } } },
    { k: 'mo', label: 'Motivation', value: (r.motivation as string) || l.motivation, type: { start: (r.motivation as string) || l.motivation || '', hint: 'Why they would sell', save: v => p.saveFact({ motivation: v || null }, { motivation: v || undefined }) } }]; void hope;
  // the demo's people only have the words, so they're read back into the same shape
  const raw: BuyRaw = Object.keys(p.buy).length ? p.buy : b ? { ...readRange((b.price || '').replace(/^\$?([\d.]+)([mk])? to /i, (_, n, u) => n + (u || '') + ' to ')), beds: b.beds, baths: b.baths, cars: b.cars, types: b.type?.split('/'), suburbs: b.suburbs, near: b.near, musts: b.musts } : {};
  const setBuy = (x: Partial<BuyRaw>) => { const n = { ...raw, ...x } as Record<string, unknown>; if (!subList(n.suburbs as string[]).length) delete n.near; Object.keys(n).forEach(k => { if (n[k] == null || n[k] === false || (Array.isArray(n[k]) && !(n[k] as unknown[]).length)) delete n[k]; }); const q = n as BuyRaw;
    p.saveFact({ buy: n }, { buy: Object.keys(n).length ? { price: showRange(q.min, q.max) || undefined, beds: q.beds, baths: q.baths, cars: q.cars, type: q.types?.join('/'), suburbs: q.suburbs || [], near: q.near, musts: [...(q.flat ? ['Flat block'] : []), ...(q.musts || [])] } : undefined }); };
  const buying: FactD[] = [
    ...(p.matches.length ? [{ k: 'hm', label: 'Matches', value: `${p.matches.length} home${p.matches.length > 1 ? 's' : ''}${p.fresh.length ? `, ${p.fresh.length} new` : ''}`, chev: true, on: (el: HTMLElement) => setMenu({ at: el, k: 'homes' }) }] : [])];
  // ---- the three dots ----
  const items: Record<string, MenuItem[]> = { dots: [...(narrow && step && step.i > 0 ? [{ v: 'back1', label: 'Previous person', icon: 'upc' }] : []), ...(narrow ? [{ v: 'text1', label: 'Text them', icon: 'msg' }, { v: 'share1', label: 'Share', icon: 'users' }] : []), { v: 'edit', label: 'Edit details', icon: 'pencil' }, { v: 'send', label: 'Send info', icon: 'msg' }, { v: 'refer', label: 'Refer to an agent', icon: 'user' }, ...(pid ? [{ v: 'area', label: 'Radius list', icon: 'pin' }] : []), ...(full ? [{ v: 'id4', label: 'iD4me', icon: 'ext', line: true }] : []), ...(home || full ? [{ v: 'map', label: 'Google Maps', icon: 'map', line: !full }] : []), { v: 'dnc', label: 'Do not call', icon: 'ban', line: true }, { v: 'del', label: 'Delete', icon: 'bin' }],
    ready: [['In a month', 30], ['In 3 months', 91], ['In 6 months', 182], ['In a year', 365]].map(([label, n]) => ({ v: String(n), label: String(label) })).concat({ v: '', label: 'No follow up' }), src: CAME.map(v => ({ v, label: v, on: v === p.det.source })), tf: TIMEFRAMES.map(v => ({ v, label: TF[v] || v, on: v === tf })),
    };
  async function choose(v: string) { const m = menu!; setMenu(null);
    if (m.k === 'ready') return p.notReady(v ? dayKey(+v) : null); if (m.k === 'src') return p.saveFact({ source: v }, {}); if (m.k === 'tf') return p.saveFact({ timeframe: v }, { timeframe: TF[v] || v });
    if (v === 'back1') return step!.onGo(step!.i - 1);
    if (v === 'text1') { if (tel) location.href = 'sms:' + tel; else p.pass('send'); return; }
    if (v === 'share1') { flush(); return setShare(true); }
    if (v === 'area') setArea(true); else if (v === 'id4') openId4me(full); else if (v === 'map') openMaps(house || { street_address: l.address, suburb: l.suburb }); else if (v === 'dnc') { if (await ask(`Do not call ${first} again?`, 'Do not call', phone || undefined)) moveTo(store, [l], 'Do Not Contact', true); }
    else if (v === 'del') { if (await ask(`Delete ${l.name}?`, 'Delete', [l.address, l.suburb].filter(Boolean).join(', ') || undefined)) p.del(); } else p.pass(v); }
  const asks = <>{((deal?.stage === 'appraisal' && !deal.appraised_on && done) || p.ap === 'Add details') && <Ask label="Add" go={() => d ? d.form() : p.apTap(document.body)}>How did the appraisal go?</Ask>}{p.dupes.map(x => <Ask key={x.id} label="Merge" go={() => p.merge(x)}><i>{x.why}</i> {x.name}</Ask>)}</>;
  const res = <Results items={results} />, side = list && list.items.length > 1 ? <Side rows={list.items.map((x, i) => ({ k: i, name: x.name, group: x.group, on: i === list.at, go: () => list.onGo(i) }))} /> : undefined;
  return <>    <Page k={l.id} side={side} second="Details" asks={asks} results={res}
      head={<Head wrap={phList(phone || '').length > 1} name={l.name} onName={() => p.setEditing(true)} addr={[l.address && shortAddr(l.address), l.suburb].filter(Boolean).join(', ')} full={full} chips={<><button aria-haspopup="menu" aria-label={`Stage: ${p.stage[0]}. Change`} onClick={e => p.openMenu(e.currentTarget, 'stage')} className="n-chip"><i style={{ background: p.stage[1] }} />{p.stage[0]}</button>
          <WithChip l={l} store={store} /><button className="n-chip" aria-haspopup="dialog" aria-label={`${role}. Change`} onClick={e => p.openMenu(e.currentTarget, 'tag')}><i style={{ background: roleDot(role) }} />{role}</button>{(l.tags || []).map(t => <button key={t} className="n-chip" aria-label={`Tag ${t}. Change tags`} onClick={e => p.openMenu(e.currentTarget, 'tag')}><i style={{ background: tint('win') }} />{t}</button>)}
          <button data-add="" aria-haspopup="dialog" aria-label="Add a tag" onClick={e => p.openMenu(e.currentTarget, 'tag')}><Icon name="plus" px={14} />Tag</button></>}>
        <Numbers phone={phone} name={l.name} home={home} /><Dots on={el => setMenu({ at: el, k: 'dots' })} />
        {!narrow && <><a className="n-q" href={tel ? 'sms:' + tel : undefined} aria-disabled={!tel || undefined} onClick={tel ? undefined : () => p.pass('send')}>Text</a><button className="n-q" aria-haspopup="dialog" onClick={() => { flush(); setShare(true); }}>Share</button></>}{go && go.n > 1 && <button className="n-q" data-go="" disabled={go.i >= go.n - 1} data-tip="Next (J)" onClick={() => go.onGo(go.i + 1)}>Next</button>}</Head>}
      body={<Timeline evs={[...noteEvents(p.notes), ...dealEvents(deal), ...pastEvents(r.homes as Raw[] | undefined, { home: home?.property_id, deal: deal?.property_id }), ...homeEvents(home, l.id).map(e => moved && e.key[0] === 's' && home?.street_address ? { ...e, text: [shortAddr(home.street_address), e.text].filter(Boolean).join(' · ') } : e)]} urls={p.urls} onEdit={p.editNote} onDelete={p.deleteNote} onFiles={files} onRemoveFile={p.removeFile} />}
      note={<div className="n-aw">{at.pops}<NoteBar boxRef={box} at={at.bar} value={draft} onChange={setDraft} onSave={() => save()} onFiles={files} /></div>}
      info={<House r={house} photo={moved ? undefined : l.photo} rooms={house ? roomsOf(house) : []}><FactRows items={facts} />
        {sells && <section><h2>Selling</h2><FactRows items={selling} /></section>}{buys && <section><h2>Buying</h2><BuyRows key={l.id} b={raw} save={setBuy} />{buying.length > 0 && <FactRows items={buying} />}</section>}
        <div className="n-tasks"><LeadTasks address={full} property_id={pid ?? null} lead_id={l.id} /></div></House>} />
    {menu && menu.k !== 'homes' && <Menu key={menu.k} at={menu.at} items={items[menu.k]} onClose={() => setMenu(null)} onPick={choose} />}
    {menu?.k === 'homes' && <Homes at={menu.at} list={p.matches} fresh={p.fresh} who={first} sms={p.sms} onNo={p.noToHome} onClose={() => setMenu(null)} />}
    {share && <ShareSheet a={about} store={store} onClose={() => setShare(false)} />}
    {p.editing && <Sheet title="Edit details" onClose={() => p.setEditing(false)}>{p.form}</Sheet>}
    {area && pid && <AreaSheet pid={(house?.property_id as number) || pid} onClose={() => setArea(false)} />}{askNode}</>;
}
// the homes that fit them, opened from the Matches row: a photo and the price; press one to open it, text it, or say it's not for them
function Homes({ at, list, fresh, who, sms, onNo, onClose }: { at: HTMLElement; list: Match[]; fresh: number[]; who: string; sms?: (m: Match) => string; onNo: (m: Match) => void; onClose: () => void }) { const [op, setOp] = useState<number | null>(null);
  return <Anchored at={at} title="Homes that match" label="Homes that match" width={at.offsetWidth || 360} onClose={onClose}><div ref={flow} className="n-pop">{list.map(m => { const t = m.t, id = +t.id, on = op === id;
    return <div key={id}><button className="n-mh" aria-expanded={on} onClick={() => setOp(on ? null : id)}>{t.photo ? <img src={t.photo} alt="" loading="lazy" /> : <i><Icon name="house" px={18} /></i>}<span><b>{fresh.includes(id) && <em>New</em>}{shortAddr(t.address)}{t.suburb ? ', ' + t.suburb : ''}</b><small>{m.tier === 2 ? 'Other area · ' : ''}{listingLine(t)}{m.unknown.length ? ` · check ${m.unknown.join(', ')}` : ''}</small></span></button>
      {on && <div className="n-ha"><button onClick={() => { onNo(m); setOp(null); if (list.length < 2) onClose(); }}>Not for {who}</button>{t.url && <a href={t.url} target="_blank" rel="noopener noreferrer">Website</a>}<button onClick={() => { onClose(); toStock(id); }}>Open</button>{sms && <a href={sms(m)}>Text it</a>}</div>}</div>; })}</div></Anchored>; }

// a home in the pipeline with nobody on it yet
export function NextDeal({ x, d, name, phone, menu, onMenu, home }: { x: Raw; d: DealParts; name: string; phone?: string; menu: MenuItem[]; onMenu: (v: string) => void; home?: Raw | null }) {
  const [at, setAt] = useState<HTMLElement | null>(null), [area, setArea] = useState(false), narrow = useNarrow(), list = useContext(NextList), step = useContext(StepCtx), go = list ? { i: list.at, n: list.items.length, onGo: list.onGo } : step, full = [x.street_address, x.suburb].filter(Boolean).join(', '), tel = tel1(phone);
  const res = <Results items={d.acts.length ? dealResults(d) : d.near ? [{ label: 'Neighbours', icon: 'phone', tone: 'lead', on: () => d.near!() }] : []} />;
  const facts: FactD[] = [...dealFacts(d), { k: 'src', label: 'Came from', value: SOURCES[x.source || 'calls'], on: d.source }];
  return <>    <Page k={x.property_id} second="Details" side={list && list.items.length > 1 ? <Side rows={list.items.map((y, i) => ({ k: i, name: y.name, group: y.group, on: i === list.at, go: () => list.onGo(i) }))} /> : undefined} results={res}
      asks={x.stage === 'appraisal' && !x.appraised_on && x.appt_at && Date.parse(x.appt_at) < Date.now() ? <Ask label="Add" go={d.form}>How did the appraisal go?</Ask> : undefined}
      head={<Head wrap={phList(phone || '').length > 1} name={name} addr={[x.street_address && shortAddr(x.street_address), x.suburb].filter(Boolean).join(', ')} full={full}><Numbers phone={phone} name={name} home={home} /><Dots on={setAt} />
        {tel && !narrow && <a className="n-q" href={'sms:' + tel}>Text</a>}{go && go.n > 1 && <button className="n-q" data-go="" disabled={go.i >= go.n - 1} onClick={() => go.onGo(go.i + 1)}>Next</button>}</Head>}
      body={<Timeline evs={[...(x.notes ? [{ key: 'x', iso: null, tone: 'lead' as const, label: 'Note', when: '', text: String(x.notes) }] : []), ...dealEvents(x), ...homeEvents(home, x.lead_id || undefined)]} />}
      info={<House r={home} photo={aerial(x)} rooms={home ? roomsOf(home) : []}><FactRows items={facts} /><div className="n-tasks"><LeadTasks address={full} property_id={x.property_id ?? null} /></div></House>} />
    {at && <Menu at={at} items={[...(narrow && step && step.i > 0 ? [{ v: 'back1', label: 'Previous person' }] : []), ...(narrow && tel ? [{ v: 'text1', label: 'Text them' }] : []), ...menu.filter(m => m.v !== 'del'), { v: 'area', label: 'Radius list' }, { v: 'map', label: 'Google Maps' }, ...menu.filter(m => m.v === 'del')]} onClose={() => setAt(null)} onPick={v => { setAt(null); if (v === 'back1') step!.onGo(step!.i - 1); else if (v === 'text1') location.href = 'sms:' + tel; else if (v === 'area') setArea(true); else if (v === 'map') openMaps(home || x); else onMenu(v); }} />}
    {area && <AreaSheet pid={x.property_id} onClose={() => setArea(false)} />}</>;
}
