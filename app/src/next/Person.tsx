// The person page's new layout (28 Dec): who and the call across the top, what happened in the middle, notes and results along
// the bottom, the house and the facts on the right. screens/Leads.tsx LeadPanel and Pipeline.tsx DealPanel still do all the work.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Menu, Sheet, StepCtx, useAsk, useNarrow, type MenuItem } from '../ui/parts';
import { BarButton, InBar, InFoot } from '../ui/phone';
import { Anchored } from '../ui/float';
import { useDraft } from '../ui/keep';
import { flow } from '../ui/motion';
import { useStay } from '../ui/keep';
import { LeadTasks } from '../tasks/LeadTasks';
import { AreaSheet } from '../calls/area';
import { openId4me } from '../calls/id4me';
import { BuyEdit, TIMEFRAMES, readMoney, showMoney, type BuyRaw } from '../ui/factedit';
import { SOURCES as CAME } from '../ui/details';
import { SOURCES } from '../pipe';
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
import { Ask, FactRows, House, NoteBar, Results, Timeline, copyAddr, homeEvents, dealEvents, noteEvents, openMaps, roleDot, shortAddr, tint, type FactD, type Res } from './parts';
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
export type SideRow = { k: string | number; name: string; end?: string; group?: string; on?: boolean; done?: boolean; go: () => void };
export function Side({ rows }: { rows: SideRow[] }) { const box = useRef<HTMLDivElement>(null), at = rows.findIndex(r => r.on), [shut, setShut] = useStay<Record<string, boolean>>('n:side', {});
  useEffect(() => { box.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); }, [at]);
  return <nav className="n-side" aria-label="The list"><div ref={box}>{rows.map((r, i) => { const head = r.group && (i === 0 || rows[i - 1].group !== r.group), no = !!r.group && !!shut[r.group];
    return <div key={r.k}>{head && <button className="n-gh" aria-expanded={!no} onClick={() => setShut({ ...shut, [r.group!]: !no })}>{r.group}<span><Icon name="down" px={16} /></span></button>}
      {(!no || r.on) && <button className="n-sr" data-done={r.done ? '' : undefined} aria-current={r.on ? 'true' : undefined} onClick={r.go}><b>{r.name}</b>{r.end && <i>{r.end}</i>}</button>}</div>; })}</div></nav>; }
// the page itself: every person, home or call fills the same places
export function Page({ side, head, asks, body, note, results, info, k, flush, swap }: { swap?: boolean; flush?: boolean; k: string | number; side?: ReactNode; head: ReactNode; asks?: ReactNode; body: ReactNode; note?: ReactNode; results?: ReactNode; info: ReactNode }) {
  const bar = useBar(), narrow = useNarrow(), hist = useRef<HTMLDivElement>(null);
  useEffect(() => { hist.current?.scrollTo(0, 0); }, [k]);
  const page = narrow ? 0 : side ? 2 : 1; useLayoutEffect(() => { setPage(page); return () => setPage(0); }, [page]); usePeek(page === 2);
  return <div className="n n-page" data-person="" data-swap={swap ? '' : undefined} data-peek={page === 2 && bar.peek ? '' : undefined} data-side={!narrow && (bar.menu || (side && bar.side)) ? '' : undefined}>{!narrow && (side || <nav className="n-side" />)}
    <div className="n-mid" data-flush={flush ? '' : undefined}>{head}<div ref={hist} className="n-hist" data-flush={flush ? '' : undefined}>{asks}{body}</div>{note}</div>{info}{results}</div>; }
// name, address, the number, and the few buttons beside it
export function Head({ wrap, name, onName, addr, full, also, children, chips }: { wrap?: boolean; name: ReactNode; onName?: () => void; addr: string; full: string; also?: ReactNode; children: ReactNode; chips?: ReactNode }) {
  return <div className="n-bar"><div className="n-nm"><h1>{onName ? <button data-hit="" data-tip="Edit names and numbers" onClick={onName}>{name}</button> : name}</h1>
      {addr && <button data-hit="" className="n-ad" aria-label={`Copy ${full}`} data-tip="Copy the address" onClick={() => copyAddr(full)}>{addr}<Icon name="copy" px={14} /></button>}{also && <div className="n-also">{also}</div>}</div>
    <div className="n-acts" data-wrap={wrap ? '' : undefined}>{children}</div>{chips && <div ref={flow} className="n-chips">{chips}</div>}</div>; }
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
type M = { at: HTMLElement; k: 'dots' | 'send' | 'gone' | 'ready' | 'src' | 'tf' | 'beds' | 'homes' };
const TF: Record<string, string> = { '0–1 month': '0 to 1 month', '1–3 months': '1 to 3 months', '3–6 months': '3 to 6 months', '6–12 months': '6 to 12 months', '12+ months': 'Over 12 months', '0–1 mth': '0 to 1 month', '1–3 mths': '1 to 3 months', '3–6 mths': '3 to 6 months', '6–12 mths': '6 to 12 months' };
const money = (v: string) => { const n = readMoney(v); return n !== null && Number.isNaN(n) ? undefined : n; };

export function NextPerson(p: P) {
  const { l, r, store, home, deal, d, house, moved } = p, [menu, setMenu] = useState<M | null>(null), [draft, setDraft] = useDraft('note:' + l.id), [busy, setBusy] = useState(false), [area, setArea] = useState(false), [wants, setWants] = useState(false), [askNode, ask] = useAsk(), narrow = useNarrow(), list = useContext(NextList), step = useContext(StepCtx);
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
  const src = deal ? SOURCES[deal.source || 'calls'] : p.det.source;
  const facts: FactD[] = [...(p.canAppraise && !hasAp && !/^(Not yet|Book one)$/.test(p.ap) ? [{ k: 'ap', label: 'Appraisal', value: p.ap, on: p.apTap }] : []), ...df,
    { k: 'fu', label: 'Follow up', value: p.followUp, late: !!p.fuDay && p.fuDay < today, on: el => p.openMenu(el, 'fu') }, { k: 'src', label: 'Came from', value: src || undefined, on: el => d && deal ? d.source(el) : setMenu({ at: el, k: 'src' }) }];
  const role = l.role, sells = role === 'Seller' || role === 'Buying and selling', b = l.buy, buys = role === 'Buyer' || role === 'Buying and selling' || (role !== 'Seller' && (!!b || Object.keys(p.buy).length > 0));
  const hope = (r.expect_price ? +r.expect_price : 0), tf = (r.timeframe as string) || l.timeframe || '';
  const selling: FactD[] = [{ k: 'tf', label: 'Timeframe', value: TF[tf] || tf || undefined, on: el => setMenu({ at: el, k: 'tf' }) },
    { k: 'pr', label: 'Their price', value: l.theirPrice, type: { start: l.theirPrice || '', hint: '$1.4m', save: v => { const n = money(v); if (n === undefined) return 'Type the price like 1.4m or 950k'; p.saveFact({ expect_price: n }, { theirPrice: showMoney(n) || undefined }); } } },
    { k: 'mo', label: 'Motivation', value: (r.motivation as string) || l.motivation, type: { start: (r.motivation as string) || l.motivation || '', hint: 'Why they would sell', save: v => p.saveFact({ motivation: v || null }, { motivation: v || undefined }) } }]; void hope;
  const setBuy = (x: Partial<BuyRaw>) => { const n = { ...p.buy, ...x } as Record<string, unknown>; Object.keys(n).forEach(k => { if (n[k] == null || (Array.isArray(n[k]) && !(n[k] as unknown[]).length)) delete n[k]; }); p.saveFact({ buy: n }, { wants: Object.keys(n).length ? 'Edited' : undefined }); };
  const look = b ? [b.type, b.baths && `${b.baths} bath`, b.cars && `${b.cars} car`, b.land && `${b.land} m²`, ...(b.musts || [])].filter(Boolean).join(', ') : '', where = subList(b?.suburbs).join(', ') + (b?.near && b.suburbs?.length ? ' and nearby' : '');
  const buying: FactD[] = [{ k: 'bud', label: 'Budget', value: b?.price, type: { start: p.buy.min && p.buy.max ? `${showMoney(p.buy.min)} to ${showMoney(p.buy.max)}` : p.buy.max || p.buy.min ? showMoney(p.buy.max || p.buy.min) : b?.price || '', hint: '$900k to $1.2m', save: v => { const q = v.toLowerCase().replace(/up to|max|under|around/g, '').split(/\s*(?:to|-|–)\s*/).filter(x => x.trim()), u = /[km]\s*$/.exec(q[q.length - 1] || '')?.[0].trim() || '', ns = q.map(x => money(/[km]/.test(x) || +x.replace(/[$,]/g, '') >= 1000 ? x : x + u));
        if (q.length > 2 || ns.some(x => x === undefined)) return 'Type it like 900k to 1.2m'; const [a, z] = ns as (number | null)[]; if (!q.length) return setBuy({ min: undefined, max: undefined }); setBuy(q.length === 1 ? { min: undefined, max: a || undefined } : { min: Math.min(a || 0, z || 0) || undefined, max: Math.max(a || 0, z || 0) || undefined }); } } },
    { k: 'bed', label: 'Bedrooms', value: b?.beds ? `${b.beds} or more` : undefined, on: el => setMenu({ at: el, k: 'beds' }) }, { k: 'sub', label: 'Suburbs', value: where || undefined, on: () => setWants(true) }, { k: 'look', label: 'Looking for', value: look || undefined, on: () => setWants(true) },
    ...(p.matches.length ? [{ k: 'hm', label: 'Matches', value: `${p.matches.length} home${p.matches.length > 1 ? 's' : ''}${p.fresh.length ? `, ${p.fresh.length} new` : ''}`, chev: true, on: (el: HTMLElement) => setMenu({ at: el, k: 'homes' }) }] : [])];
  // ---- the three dots ----
  const items: Record<string, MenuItem[]> = { dots: [{ v: 'edit', label: 'Edit details', icon: 'pencil' }, { v: 'send', label: 'Send info', icon: 'msg' }, { v: 'refer', label: 'Refer to an agent', icon: 'user' }, ...(pid ? [{ v: 'area', label: 'Radius list', icon: 'pin' }] : []), ...(full ? [{ v: 'id4', label: 'iD4me', icon: 'ext', line: true }] : []), ...(home || full ? [{ v: 'map', label: 'Google Maps', icon: 'map', line: !full }] : []), { v: 'dnc', label: 'Do not call', icon: 'ban', line: true }, { v: 'del', label: 'Delete', icon: 'bin' }],
    ready: [['In a month', 30], ['In 3 months', 91], ['In 6 months', 182], ['In a year', 365]].map(([label, n]) => ({ v: String(n), label: String(label) })).concat({ v: '', label: 'No follow up' }), src: CAME.map(v => ({ v, label: v, on: v === p.det.source })), tf: TIMEFRAMES.map(v => ({ v, label: TF[v] || v, on: v === tf })),
    beds: [1, 2, 3, 4, 5, 6].map(n => ({ v: String(n), label: `${n} or more`, on: b?.beds === n })).concat(b?.beds ? [{ v: '', label: 'Any', on: false }] : []) };
  async function choose(v: string) { const m = menu!; setMenu(null);
    if (m.k === 'ready') return p.notReady(v ? dayKey(+v) : null); if (m.k === 'src') return p.saveFact({ source: v }, {}); if (m.k === 'tf') return p.saveFact({ timeframe: v }, { timeframe: TF[v] || v }); if (m.k === 'beds') return setBuy({ beds: v ? +v : undefined });
    if (v === 'area') setArea(true); else if (v === 'id4') openId4me(full); else if (v === 'map') openMaps(house || { street_address: l.address, suburb: l.suburb }); else if (v === 'dnc') { if (await ask(`Do not call ${first} again?`, 'Do not call', phone || undefined)) moveTo(store, [l], 'Do Not Contact', true); }
    else if (v === 'del') { if (await ask(`Delete ${l.name}?`, 'Delete', [l.address, l.suburb].filter(Boolean).join(', ') || undefined)) p.del(); } else p.pass(v); }
  const asks = <>{((deal?.stage === 'appraisal' && !deal.appraised_on && done) || p.ap === 'Add details') && <Ask label="Add" go={() => d ? d.form() : p.apTap(document.body)}>How did the appraisal go?</Ask>}{p.dupes.map(x => <Ask key={x.id} label="Merge" go={() => p.merge(x)}><i>{x.why}</i> {x.name}</Ask>)}</>;
  const res = <Results items={results} />, side = list && list.items.length > 1 ? <Side rows={list.items.map((x, i) => ({ k: i, name: x.name, group: x.group, on: i === list.at, go: () => list.onGo(i) }))} /> : undefined;
  return <>{narrow && step && step.n > 1 && step.i >= 0 && <InBar><BarButton icon="upc" label="Previous person" disabled={step.i <= 0} onClick={() => step.onGo(step.i - 1)} /><BarButton icon="down" label="Next person" disabled={step.i >= step.n - 1} onClick={() => step.onGo(step.i + 1)} /></InBar>}{narrow && <InFoot><div className="n">{res}</div></InFoot>}
    <Page k={l.id} side={side} asks={asks} results={narrow ? undefined : res}
      head={<Head wrap={phList(phone || '').length > 1} name={l.name} onName={() => p.setEditing(true)} addr={[l.address && shortAddr(l.address), l.suburb].filter(Boolean).join(', ')} full={full} chips={<><button aria-haspopup="menu" aria-label={`Stage: ${p.stage[0]}. Change`} onClick={e => p.openMenu(e.currentTarget, 'stage')} className="n-chip"><i style={{ background: p.stage[1] }} />{p.stage[0]}</button>
          <WithChip l={l} store={store} /><button className="n-chip" aria-haspopup="dialog" aria-label={`${role}. Change`} onClick={e => p.openMenu(e.currentTarget, 'tag')}><i style={{ background: roleDot(role) }} />{role}</button>{(l.tags || []).map(t => <button key={t} className="n-chip" aria-label={`Tag ${t}. Change tags`} onClick={e => p.openMenu(e.currentTarget, 'tag')}><i style={{ background: tint('win') }} />{t}</button>)}
          <button data-add="" aria-haspopup="dialog" aria-label="Add a tag" onClick={e => p.openMenu(e.currentTarget, 'tag')}><Icon name="plus" px={14} />Tag</button></>}>
        <Numbers phone={phone} name={l.name} home={home} /><button className="n-q" data-dots="" aria-label="More" data-tip="More" aria-haspopup="menu" onClick={e => setMenu({ at: e.currentTarget, k: 'dots' })}><Icon name="more" px={16} /></button>
        <a className="n-q" href={tel ? 'sms:' + tel : undefined} aria-disabled={!tel || undefined} onClick={tel ? undefined : () => p.pass('send')}>Text</a><button className="n-q" aria-haspopup="dialog" onClick={() => { flush(); setShare(true); }}>Share</button>{go && go.n > 1 && <button className="n-q" disabled={go.i >= go.n - 1} data-tip="Next (J)" onClick={() => go.onGo(go.i + 1)}>Next</button>}</Head>}
      body={<Timeline evs={[...noteEvents(p.notes), ...dealEvents(deal), ...homeEvents(home).map(e => moved && e.key[0] === 's' && home?.street_address ? { ...e, text: [shortAddr(home.street_address), e.text].filter(Boolean).join(' · ') } : e)]} urls={p.urls} onEdit={p.editNote} onDelete={p.deleteNote} onFiles={files} onRemoveFile={p.removeFile} />}
      note={<div className="n-aw">{at.pops}<NoteBar boxRef={box} at={at.bar} value={draft} onChange={setDraft} onSave={() => save()} onFiles={files} /></div>}
      info={<House r={house} photo={moved ? undefined : l.photo} rooms={house ? roomsOf(house) : []}><FactRows items={facts} />
        {sells && <section><h2>Selling</h2><FactRows items={selling} /></section>}{buys && <section><h2>Buying</h2><FactRows items={buying} /></section>}
        <div className="n-tasks"><LeadTasks address={full} property_id={pid ?? null} lead_id={l.id} /></div></House>} />
    {menu && menu.k !== 'homes' && <Menu key={menu.k} at={menu.at} items={items[menu.k]} onClose={() => setMenu(null)} onPick={choose} />}
    {menu?.k === 'homes' && <Homes at={menu.at} list={p.matches} fresh={p.fresh} who={first} sms={p.sms} onNo={p.noToHome} onClose={() => setMenu(null)} />}
    {share && <ShareSheet a={about} store={store} onClose={() => setShare(false)} />}
    {p.editing && <Sheet title="Edit details" onClose={() => p.setEditing(false)}>{p.form}</Sheet>}
    {wants && <Sheet title="What they want to buy" onClose={() => setWants(false)}><BuyEdit value={p.buy} onCancel={() => setWants(false)} onSave={x => { setWants(false); p.saveFact({ buy: x }, { wants: Object.keys(x).length ? 'Edited' : undefined }); }} /></Sheet>}
    {area && pid && <AreaSheet pid={(house?.property_id as number) || pid} onClose={() => setArea(false)} />}{askNode}</>;
}
// the homes that fit them, opened from the Matches row: a photo and the price; press one to open it, text it, or say it's not for them
function Homes({ at, list, fresh, who, sms, onNo, onClose }: { at: HTMLElement; list: Match[]; fresh: number[]; who: string; sms?: (m: Match) => string; onNo: (m: Match) => void; onClose: () => void }) { const [op, setOp] = useState<number | null>(null);
  return <Anchored at={at} title="Homes that match" label="Homes that match" width={at.offsetWidth || 360} onClose={onClose}><div ref={flow} className="n-pop">{list.map(m => { const t = m.t, id = +t.id, on = op === id;
    return <div key={id}><button className="n-mh" aria-expanded={on} onClick={() => setOp(on ? null : id)}>{t.photo ? <img src={t.photo} alt="" loading="lazy" /> : <i><Icon name="house" px={18} /></i>}<span><b>{fresh.includes(id) && <em>New</em>}{shortAddr(t.address)}{t.suburb ? ', ' + t.suburb : ''}</b><small>{m.tier === 2 ? 'Other area · ' : ''}{listingLine(t)}{m.unknown.length ? ` · check ${m.unknown.join(', ')}` : ''}</small></span></button>
      {on && <div className="n-ha"><button onClick={() => { onNo(m); setOp(null); if (list.length < 2) onClose(); }}>Not for {who}</button>{t.url && <a href={t.url} target="_blank" rel="noopener noreferrer">Open</a>}{sms && <a href={sms(m)}>Text it</a>}</div>}</div>; })}</div></Anchored>; }

// a home in the pipeline with nobody on it yet
export function NextDeal({ x, d, name, phone, menu, onMenu, home }: { x: Raw; d: DealParts; name: string; phone?: string; menu: MenuItem[]; onMenu: (v: string) => void; home?: Raw | null }) {
  const [at, setAt] = useState<HTMLElement | null>(null), [area, setArea] = useState(false), narrow = useNarrow(), list = useContext(NextList), step = useContext(StepCtx), go = list ? { i: list.at, n: list.items.length, onGo: list.onGo } : step, full = [x.street_address, x.suburb].filter(Boolean).join(', '), tel = tel1(phone);
  const res = <Results items={d.acts.length ? dealResults(d) : d.near ? [{ label: 'Neighbours', icon: 'phone', tone: 'lead', on: () => d.near!() }] : []} />;
  const facts: FactD[] = [...dealFacts(d), { k: 'src', label: 'Came from', value: SOURCES[x.source || 'calls'], on: d.source }];
  return <>{narrow && step && step.n > 1 && <InBar><BarButton icon="upc" label="Previous person" disabled={step.i <= 0} onClick={() => step.onGo(step.i - 1)} /><BarButton icon="down" label="Next person" disabled={step.i >= step.n - 1} onClick={() => step.onGo(step.i + 1)} /></InBar>}{narrow && <InFoot><div className="n">{res}</div></InFoot>}
    <Page k={x.property_id} side={list && list.items.length > 1 ? <Side rows={list.items.map((y, i) => ({ k: i, name: y.name, group: y.group, on: i === list.at, go: () => list.onGo(i) }))} /> : undefined} results={narrow ? undefined : res}
      asks={x.stage === 'appraisal' && !x.appraised_on && x.appt_at && Date.parse(x.appt_at) < Date.now() ? <Ask label="Add" go={d.form}>How did the appraisal go?</Ask> : undefined}
      head={<Head wrap={phList(phone || '').length > 1} name={name} addr={[x.street_address && shortAddr(x.street_address), x.suburb].filter(Boolean).join(', ')} full={full}><Numbers phone={phone} name={name} home={home} /><button className="n-q" data-dots="" aria-label="More" aria-haspopup="menu" onClick={e => setAt(e.currentTarget)}><Icon name="more" px={16} /></button>
        {tel && <a className="n-q" href={'sms:' + tel}>Text</a>}{go && go.n > 1 && <button className="n-q" disabled={go.i >= go.n - 1} onClick={() => go.onGo(go.i + 1)}>Next</button>}</Head>}
      body={<Timeline evs={[...(x.notes ? [{ key: 'x', iso: null, tone: 'lead' as const, label: 'Note', when: '', text: String(x.notes) }] : []), ...dealEvents(x), ...homeEvents(home)]} />}
      info={<House r={home} photo={aerial(x)} rooms={home ? roomsOf(home) : []}><FactRows items={facts} /><div className="n-tasks"><LeadTasks address={full} property_id={x.property_id ?? null} /></div></House>} />
    {at && <Menu at={at} items={[...menu.filter(m => m.v !== 'del'), { v: 'area', label: 'Radius list' }, { v: 'map', label: 'Google Maps' }, ...menu.filter(m => m.v === 'del')]} onClose={() => setAt(null)} onPick={v => { setAt(null); if (v === 'area') setArea(true); else if (v === 'map') openMaps(home || x); else onMenu(v); }} />}
    {area && <AreaSheet pid={x.property_id} onClose={() => setArea(false)} />}</>;
}
