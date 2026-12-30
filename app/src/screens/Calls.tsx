// Calls (13 Dec): the real call screen and list, rebuilt from the current app (see docs/rebuild/calls.md for every rule
// it carries over and where each came from). The call screen keeps Hayden's layout: left is the person (name, address,
// number, why they are on the list, notes, results), right is the home (photo, facts, history, sales, their street).
import { cachedRead, readNow } from '../reads';
import { flow, mo } from '../ui/motion';
import { useKept } from '../ui/keep';
import { cameBack } from '../ui/leave';
import * as stylex from '@stylexjs/stylex';
import { CalIn } from '../next/cal';
import { In, Area, B, Foot, Bit } from '../next/pop';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { color, size, space, radius } from '../tokens.stylex';
import { Icon, Menu, Results as OldResults, Sheet, SheetRow, Empty, Skeleton, useAsk, useNarrow, Section, type MenuItem } from '../ui/parts';
import { PhonePage, PRow, Tabs } from '../ui/phone';
import { isPhone, useLayer } from '../ui/stack';
import { TimeWheel } from '../ui/wheel';
import { openAdd } from '../ui/addperson';
import { EditContact } from '../calls/contact';
import { ElistPane, OhDial, ImportSheet, demoElists, elAddr } from '../calls/openhomes';
import { AreaSheet } from '../calls/area';
import { openId4me } from '../calls/id4me';
import { svGet, svDate } from '../calls/streetview';
import { BlockView, LotLines } from '../ui/block';
import { HistFilter, callExtras, saleExtras, histNodes, useHistKind } from '../ui/history';
import { openText } from '../ui/textsheet';
import { openLater } from '../ui/later';
import { isDemo, send, toast } from '../live';
import { sydToISO, sydInput } from '../pipe';
import { useCalls, refreshCalls, record, undoToday, notes, nav, setNav, markShown, markDial, tm, autodial, setType, type Calls } from '../calls/store';
import { OUT, LABEL, TONE, LATER, SOL_GROUP, LL, campName, queue, grp, grpOf, people, firstName, fmtPh, telOf, price2, yrsSince, dayMon, monShort, whyRows, STRENGTH, sales, timeline, whenShort,
  extraFacts, aerialUrl, mapsUrl, callingAllowed, callbackPicks, monthsAhead, longLab, callGroups } from '../calls/logic';
import { telTyped } from '../phone';
import { isNext, setMenu, useNext } from '../next/look';
import { callFits, countF, useF } from '../next/filter';
import { Ask, Groups, House, NoteBar, Results, Timeline, homeEvents, openMaps, shortAddr, tint, type RowD } from '../next/parts';
import { Head, Page, Side, inits, Dots } from '../next/Person';
import { Wrap } from '../next/Bar';
type Raw = Record<string, any>;

const oldApp = (q: string) => { location.href = '../index.html' + (q ? '?' + q : '') + (isDemo() ? '#demo' : ''); };
// the people being called in the group you started from, never falling through to another group (js/02 callQ, curCall)
function callQ(c: Calls) { const q0 = queue(c.rows, c.callbacks, nav.focus), all = isNext() && countF('calls') ? q0.filter(callFits) : q0, f = nav.lsub || nav.focus; return f ? all.filter(r => grpOf(r) === f) : all; }
function curCall(c: Calls) { const all = callQ(c); if (nav.pick) { const p = all.find(r => r.property_id === nav.pick); if (p) return p; nav.pick = null; } return all.find(r => !r.today_outcome && !nav.skipped.has(r.property_id)); }

export function CallsScreen({ onLead }: { onLead: (id: number) => void }) {
  const c = useCalls(), narrow = useNarrow(), first = useRef(true); useNext(); useF(); useEffect(() => { if (c.loaded) first.current = false; }, [c.loaded]);
  if (!c.loaded) return c.signedOut ? <Empty line="Signed out" action="Sign in" onClick={() => { try { localStorage.removeItem('dp_token'); } catch { /* private */ } location.reload(); }} /> : c.error ? <Empty line={c.error} action="Retry" onClick={() => refreshCalls(true)} /> : <Skeleton rows={8} />;
  demoElists(c);
  // phones: the call is a page over its list, like a person is over Leads, so a swipe right shows the list again
  if (isNext() && narrow) { const el = nav.elist != null, on = el ? nav.ohd != null : nav.view !== 'list', tg = c.ov?.settings?.daily_target || 100;
    return <Wrap menu={<Rail c={c} onPick={() => setMenu(false)} />}><CallList c={c} />{on && <PhonePage quiet={first.current} label="Call" title={el ? elAddr(c.el.find(x => x.id === nav.elist) || {}, false) || 'Buyers' : campName(nav.lsub || nav.focus || (c.callbacks.some(x => !x.done) ? 'Call backs' : '')) || 'Calls'} onBack={() => setNav(el ? { ohd: null } : { view: 'list' })}
      actions={c.ov && <span className="n-cnt"><span><b>{c.ov.today_calls || 0}</b> / {tg}</span></span>}>{el ? <OhDial c={c} /> : <CallOne c={c} onLead={onLead} />}</PhonePage>}<Booked c={c} /></Wrap>; }
  if (isNext() && nav.elist != null && nav.ohd != null) return <Wrap menu={<Rail c={c} onPick={() => setMenu(false)} />}><OhDial c={c} /></Wrap>;
  if (nav.elist != null && nav.ohd != null && !isPhone()) return <OhDial c={c} />;   // a phone opens it as a page over the list (ElistPane)
  if (isNext()) return <Wrap menu={<Rail c={c} onPick={() => setMenu(false)} />}>{nav.view === 'list' || nav.elist != null ? <CallList c={c} /> : <CallOne c={c} onLead={onLead} />}<Booked c={c} /></Wrap>;
  return nav.view === 'list' || nav.elist != null ? <CallList c={c} /> : <CallOne c={c} onLead={onLead} />;
}
// the header numbers: today's calls of the daily target, and appraisals (js/09 drawProg)
export function CallProgress() { const c = useCalls(), narrow = useNarrow(); if (!c.ov) return null; const tg = c.ov.settings?.daily_target || 100;
  if (narrow) return <div {...stylex.props(s.progS)} aria-label={`${c.ov.today_calls || 0} of ${tg} calls, ${c.ov.today_appraisals || 0} appraisals`}><span><b {...stylex.props(s.progB)}>{c.ov.today_calls || 0}</b>/{tg}</span>{nav.view !== 'call' && <span {...stylex.props(s.progA)}><Icon name="appr" px={16} />{c.ov.today_appraisals || 0}</span>}</div>;
  return <div {...stylex.props(s.prog)}><span><b {...stylex.props(s.progN)}>{c.ov.today_calls || 0}</b> / {tg} calls</span><span><b {...stylex.props(s.progN, s.progWin)}>{c.ov.today_appraisals || 0}</b> appraisals</span></div>; }

let lastRow: number | null = null;   // who was open, so their row is lit when you come back to the list
let ringNow: number | null = null;   // the phone on a row of the new list: open them, then ring, with the same hours check
let fromCall = false;   // the list was reached by going back from a call, so it opens on those people
type SheetKind = { kind: 'callback' | 'pick' | 'later' | 'more' | 'dnc' | 'wrong' | 'sol'; id: number } | null;
async function buildNow() { toast('Building list'); try { const r = isDemo() ? { rows: 0 } : await send('regenerate', {}); toast(r.rows >= 0 ? `List rebuilt (${r.rows} new)` : 'Build failed, see Insights'); refreshCalls(); } catch (e) { toast((e as Error).message); } }
function CallOne({ c, onLead }: { c: Calls; onLead: (id: number) => void }) {
  const [editC, setEditC] = useState(false), [id4, setId4] = useState(false), [dots, setDots] = useState<HTMLElement | null>(null), [area, setArea] = useState(false);
  const r = curCall(c), [sheet, setSheet] = useState<SheetKind>(null), [appt, setAppt] = useState<HTMLElement | null>(null), [askNode, ask] = useAsk();
  const [note, setNote] = useState(''), noteRef = useRef<HTMLTextAreaElement>(null), callRef = useRef<HTMLAnchorElement>(null), apprRef = useRef<HTMLDivElement>(null);
  const id = r?.property_id;
  useEffect(() => { if (id) { markShown(id); setNote(notes[id] || ''); } }, [id]);
  useEffect(() => { if (!id || ringNow !== id) return; ringNow = null; const t = setTimeout(() => callRef.current?.click(), 60); return () => clearTimeout(t); }, [id]);
  const dialer = true;
  const log = (o: string, cb?: string | null, apptAt?: string | null) => { if (!r) return; setSheet(null); if (nav.pick === r.property_id) nav.pick = null;
    const pid = r.property_id; record(pid, o, { cb, appt: apptAt || null, dialer, onLead, after: x => { if (x === 'appraisal') setTimeout(() => openLater(pid, 'appraisal', apptAt || null), 150); } }); };
  // a result button (js/02 act2, index.html outcome, js/06 appraisal books a time first)
  const act = (o: string) => { if (!r) return; (document.activeElement as HTMLElement)?.blur?.();
    if (o === 'call_back') return setSheet({ kind: 'callback', id: r.property_id });
    if (o === 'appraisal') { const b = apprRef.current?.querySelectorAll('button')[4] as HTMLElement | undefined; return setAppt(b || apprRef.current); }
    if (autodial() && (o === 'no_answer' || o === 'not_interested')) { const nx = callQ(c).find(x => !x.today_outcome && x.property_id !== r.property_id && !nav.skipped.has(x.property_id) && x.phone && (!(x.signals || []).includes('probate') || x.solicitor));
      if (tm.pid === r.property_id) { /* the timing goes with this call */ } if (nx) { location.href = 'tel:' + telOf(nx.phone); log(o, null); markDial(nx.property_id); return; } }
    log(o, null); };
  const skip = () => { if (!r) return; const ms = tm.pid === r.property_id && tm.shown ? Date.now() - tm.shown : 0;
    if (!isDemo()) send('work_event', { kind: 'skip', property_id: r.property_id, ms }).catch(() => {});
    if (nav.pick === r.property_id) nav.pick = null; nav.skipped.add(r.property_id); setNav({}); };
  const copy = async () => { if (!r) return; const t = [r.street_address, r.suburb].filter(Boolean).join(', '); try { await navigator.clipboard.writeText(t); } catch { /* old browsers */ } toast('Copied: ' + t); };
  const dial = async (e: React.MouseEvent) => { if (!r) return; if (!callingAllowed(c.holidays)) { e.preventDefault(); const href = (e.currentTarget as HTMLAnchorElement).href;
      if (!(await ask("It's outside legal calling hours. Only call now if this person asked you to call at this time.", 'Call anyway'))) return; markDial(r.property_id); location.href = href; return; }
    markDial(r.property_id); };
  // keys (js/02): 1 to 5 results, C call, N note, A copy address, S skip, M more
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && /INPUT|TEXTAREA/.test((document.activeElement as HTMLElement)?.tagName || '') && !document.querySelector('[role=dialog]:not(.toast)')) { (document.activeElement as HTMLElement).blur(); return; }
      if (!r || sheet || appt || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName || '') || document.querySelector('[role=dialog]:not(.toast),[role=alertdialog],[role=menu]')) return;
      const o = OUT.find(x => x.key === e.key), key = e.key.toLowerCase(); if (o) { e.preventDefault(); return act(o.o); }
      if (key === 't') openText({ name: people(r.owner_name)[0] || '', phone: r.owner_phone || r.phone || '', property_id: r.property_id, call: true }); else if (key === 's') skip(); else if (key === 'm') setSheet({ kind: 'more', id: r.property_id }); else if (key === 'n') noteRef.current?.focus(); else if (key === 'c') callRef.current?.click(); else if (key === 'a') copy(); else return; e.preventDefault(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); });

  const narrow = useNarrow(), [pane, setPane] = useState<'call' | 'house' | 'hist'>('call'), [hk, setHk] = useHistKind();
  useEffect(() => { setPane('call'); }, [r?.property_id]);
  useEffect(() => { if (!narrow || !r) return; const f = () => setSheet({ kind: 'more', id: r.property_id }); addEventListener('v2callmore', f); return () => removeEventListener('v2callmore', f); }, [narrow, r?.property_id]);   // the dots are in the bar at the top
  useLayer(narrow && !isNext(), () => setNav({ view: 'list' }));   // the phone's own back goes to the list, not out of the app
  useEffect(() => { if (narrow) fromCall = true; }, [narrow]);
  if (!c.rows.length && !callQ(c).length) return <Empty line="No list yet for today" action="Build it now" onClick={buildNow} />;
  if (!r) { const f = nav.lsub || nav.focus, all = queue(c.rows, c.callbacks, nav.focus);
    return <div {...stylex.props(s.done)}><b {...stylex.props(s.doneLine)}>{f && (f === nav.focus || all.some(x => grpOf(x) === f)) ? `That's everyone in ${f.replace(/^(around|near)\s+/i, '')}` : "That's everyone for today"}</b>
      <div {...stylex.props(s.doneRow)}>{nav.skipped.size > 0 && <button {...stylex.props(s.grey)} onClick={() => { nav.skipped.clear(); setNav({}); }}>Go back to {nav.skipped.size} skipped</button>}
        <button {...stylex.props(s.blue)} onClick={() => setNav({ view: 'list' })}>Open the list</button></div></div>; }

  const ppl = people(r.owner_name), nm = ppl[0] || 'Owner unknown', probate = (r.signals || []).includes('probate');
  const two = r.owner2_name && !ppl.map(x => x.toLowerCase()).includes(String(r.owner2_name).toLowerCase());
  const rooms = ([['bed', r.bedrooms, 'bed'], ['bath', r.baths, 'bath'], ['car', r.cars, 'car']] as [string, number, string][]).filter(x => x[1] > 0 || (x[0] === 'car' && x[1] === 0 && false));
  const why = whyRows(r).slice(0, 4), today = r.today_outcome ? (r.history || []).find((h: Raw) => h.id && h.outcome === r.today_outcome) : null;
  const pops = <>
    {(editC || id4) && <EditContact r={r} focusPhone={id4} onClose={() => { setEditC(false); setId4(false); }} />}
    {sheet?.kind === 'callback' && <Sheet title={`When to call ${people(r.owner_name)[0] || 'them'} back?`} list onClose={() => setSheet(null)}>
      {callbackPicks(c.holidays).map(p => <SheetRow key={p.label} icon="clock" tone="later" title={p.label} sub={p.when} onClick={() => log('call_back', p.at)} />)}
      <SheetRow icon="cal" title={isNext() ? 'Pick a day' : 'Pick a day and time'} chev onClick={() => setSheet({ kind: 'pick', id: r.property_id })} />
      {!isNext() && <SheetRow icon="clock" title="Months or years from now" chev onClick={() => setSheet({ kind: 'later', id: r.property_id })} />}</Sheet>}
    {sheet?.kind === 'pick' && <PickSheet onBack={() => setSheet({ kind: 'callback', id: r.property_id })} onClose={() => setSheet(null)} onSave={iso => log('call_back', iso)} />}
    {sheet?.kind === 'later' && <Sheet list title="Call back in" onClose={() => setSheet(null)} onBack={() => setSheet({ kind: 'callback', id: r.property_id })}>
      {LATER.map(([l, m]) => <SheetRow key={l} icon="clock" tone="later" title={l} sub={longLab(monthsAhead(m))} onClick={() => log('call_back', monthsAhead(m))} />)}</Sheet>}
    {sheet?.kind === 'more' && <Sheet title="More" list onClose={() => setSheet(null)}>
      <SheetRow icon="msg" tone="accent" title="Text them" onClick={() => { setSheet(null); openText({ name: people(r.owner_name)[0] || '', phone: r.owner_phone || r.phone || '', property_id: r.property_id, call: true }); }} />
      <SheetRow icon="star" tone="win" title="Listed with us" onClick={async () => { setSheet(null); if (await ask('Mark as Listed with Dignam?', 'Yes, listed', r.street_address || undefined)) log('listed'); }} />
      <SheetRow icon="warn" title="Something is wrong" chev onClick={() => setSheet({ kind: 'wrong', id: r.property_id })} />
      <SheetRow icon="ban" tone="bad" title="Do not call" onClick={() => setSheet({ kind: 'dnc', id: r.property_id })} /></Sheet>}
    {sheet?.kind === 'dnc' && <Sheet title="Do not call" onClose={() => setSheet(null)} onBack={() => setSheet({ kind: 'more', id: r.property_id })}>
      <Bit c="np-n np-q2" {...stylex.props(s.dnc)}><b>Never call {firstName(r.owner_name)} again?</b><span>{r.phone ? fmtPh(r.phone) : 'This person'}</span></Bit>
      <Foot {...stylex.props(s.pair)}><B k="no" {...stylex.props(s.grey)} onClick={() => setSheet({ kind: 'more', id: r.property_id })}>Cancel</B><B k="bad" {...stylex.props(s.red)} onClick={() => log('do_not_call')}>Do not call</B></Foot></Sheet>}
    {sheet?.kind === 'sol' && <SolSheet id={r.property_id} onClose={() => setSheet(null)} />}
    {sheet?.kind === 'wrong' && <WrongSheet id={r.property_id} onBack={() => setSheet({ kind: 'more', id: r.property_id })} onClose={() => setSheet(null)} />}
    {appt && <TimeWheel at={appt} title={`Appraisal with ${firstName(r.owner_name) || nm}`} onClose={() => setAppt(null)} onGo={v => { setAppt(null); log('appraisal', null, v); }} onSkip={() => { setAppt(null); log('appraisal', null, ''); }} />}
    {askNode}
  </>;
  const addr = [r.street_address, r.suburb].filter(Boolean).join(', '), note1 = (v: string) => { setNote(v); if (v.trim()) notes[r.property_id] = v; else delete notes[r.property_id]; };
  const callOnly = <>
    {probate && !(r.solicitor && r.phone) ? <button {...stylex.props(s.call, s.callSol)} onClick={() => setSheet({ kind: 'sol', id: r.property_id })}><Icon name="plus" px={16} />Add solicitor's number</button>
      : !r.phone ? <div {...stylex.props(s.call, s.callNone)}>No phone number yet</div>
      : <a ref={callRef} {...stylex.props(s.call, narrow && !!r.phone2 && s.callHalf)} href={'tel:' + telOf(r.phone)} onClick={dial}><Icon name="phone" px={narrow ? 18 : 16} />{probate ? 'Solicitor ' : ''}{fmtPh(r.phone)}</a>}
    {r.phone2 && !probate && <a {...stylex.props(s.call, s.call2, narrow && s.callHalf)} href={'tel:' + telOf(r.phone2)} onClick={dial}><Icon name="phone" px={16} />{fmtPh(r.phone2)}</a>}
  </>, dialBtns = <>{callOnly}
    {!probate && <button {...stylex.props(s.id4)} data-tip="Copy the address, open iD4me, then copy the number there" aria-label="Find the number on iD4me" onClick={() => { openId4me(addr); setId4(true); }}><Icon name="search" px={16} /><span>iD4me</span></button>}</>;
  const ex = [...(hk === 'sales' ? [] : callExtras(r)), ...(hk === 'calls' ? [] : saleExtras(r))];
  // phones (25 Dec, Hayden: "it has to look like the desktop version but there's too much stuff in a small space"): the computer's
  // panels one at a time behind a joined bar. Call is its left panel as it is, in the same order; House and History are its right one.
  const last = callExtras(r).slice(0, 1), said = r.callback && r.notes ? <span {...stylex.props(s.ev)}><i {...stylex.props(s.evBar, s.later)} /><span {...stylex.props(s.evHead)}><b {...stylex.props(s.laterT)}>Call back note</b><span {...stylex.props(s.dim)}>{dayMon(r.callback_at)}</span></span><span {...stylex.props(s.evTextN, s.clampP)}>{r.notes}</span></span> : last.length ? histNodes(last) : null;
  // phones (25 Dec, Hayden: "still too busy, look at Linear in terms of spacing and visual cohesion"): one blue button on the screen,
  // Call, always in the same place; everything else is one shade with its colour in the icon. 24 between groups, 1 inside them.
  // the new look (28 Dec): the same call, laid out as Hayden shaped it on the test page (next/Person.tsx Page)
  if (isNext()) { const rows = groupRows(c).rows, dial1 = (n: string, two: boolean) => <a key={n} ref={n === r.phone ? callRef : undefined} className="n-tel" data-two={two ? '' : undefined} href={'tel:' + telOf(n)} onClick={dial}><Icon name="phone" px={18} />{probate ? 'Solicitor ' : ''}{fmtPh(n)}{two && (o => o ? <i>{o}</i> : null)(inits(n === r.phone ? r.owner_name : r.owner2_name))}</a>, two2 = !!r.phone2 && !probate;
    const evs = [...(r.callback && r.notes ? [{ key: 'cb', iso: r.last_at || new Date().toISOString(), tone: 'later' as const, label: 'Call back note', when: 'for ' + dayMon(r.callback_at), text: String(r.notes) }] : []), ...homeEvents(r)];
    const id4me = () => { openId4me(addr); setId4(true); };
    const menu: MenuItem[] = [...(narrow && !probate ? [{ v: 'id4', label: 'iD4me', icon: 'ext' }] : []), { v: 'text', label: 'Text them', icon: 'msg' }, { v: 'edit', label: 'Edit names and numbers', icon: 'pencil' }, { v: 'area', label: 'Radius list', icon: 'pin' }, { v: 'map', label: 'Google Maps', icon: 'map' }, { v: 'listed', label: 'Listed with us', icon: 'star', line: true }, { v: 'wrong', label: 'Something is wrong', icon: 'warn' }, { v: 'dnc', label: 'Do not call', icon: 'ban', line: true }];
    const pickM = async (v: string) => { setDots(null); if (v === 'id4') id4me(); else if (v === 'text') openText({ name: people(r.owner_name)[0] || '', phone: r.owner_phone || r.phone || '', property_id: r.property_id, call: true }); else if (v === 'edit') setEditC(true); else if (v === 'area') setArea(true); else if (v === 'map') openMaps(r); else if (v === 'listed') { if (await ask('Mark as Listed with Dignam?', 'Yes, listed', r.street_address || undefined)) log('listed'); } else if (v === 'dnc') { if (await ask(`Do not call ${firstName(r.owner_name)} again?`, 'Do not call', r.phone ? fmtPh(r.phone) : undefined)) log('do_not_call'); } else setSheet({ kind: v as 'wrong', id: r.property_id }); };
    return <><Page k={r.property_id} side={<Side rows={rows.map(x => ({ k: x.property_id, name: listName(x), end: x.today_outcome ? LABEL[x.today_outcome] : x.callback ? dayMon(x.callback_at) : '', on: x.property_id === r.property_id, done: !!x.today_outcome, go: () => setNav({ pick: x.property_id }) }))} />}
        head={<Head reason={narrow && why.length ? why[0].text : undefined} wrap={two2} name={<>{nm}{two && <> &amp; {firstName(r.owner2_name)}</>}</>} onName={() => setEditC(true)} addr={[r.street_address && shortAddr(r.street_address), r.suburb].filter(Boolean).join(', ')} full={addr} also={[ppl.length > 1 ? 'Also on file: ' + ppl.slice(1).join(', ') : '', two ? 'Second owner: ' + r.owner2_name : ''].filter(Boolean).join(' · ')}>
          {probate && !(r.solicitor && r.phone) ? <button className="n-tel" data-two="" onClick={() => setSheet({ kind: 'sol', id: r.property_id })}><Icon name="plus" px={16} />Add solicitor's number</button> : !r.phone && narrow ? <button className="n-tel" data-two="" onClick={id4me}><Icon name="ext" px={16} />Find it on iD4me</button> : !r.phone ? <span className="n-tel" data-no="">No phone number yet</span> : dial1(r.phone, two2)}{two2 && dial1(r.phone2, true)}
          <Dots on={setDots} />
          {!probate && !narrow && <button className="n-q" data-tip="Copy the address, open iD4me, then copy the number there" onClick={id4me}>iD4me</button>}<button className="n-q" data-go="" data-tip="Skip (S)" onClick={skip}>Skip</button></Head>}
        asks={r.today_outcome ? <Ask label={today ? 'Change result' : undefined} go={() => undoToday(r.property_id, today!.id)}>Called today: {LABEL[r.today_outcome] || r.today_outcome}</Ask> : undefined}
        body={<Timeline evs={evs} />} note={<NoteBar boxRef={noteRef} value={note} onChange={note1} />} results={<Results boxRef={apprRef} items={OUT.map(o => ({ label: o.label, icon: o.icon, tone: o.kind, on: () => act(o.o) }))} />}
        info={<House r={r} rooms={rooms}><HomeExtras r={r} why={why} /></House>} />
      {dots && <Menu at={dots} items={menu} onClose={() => setDots(null)} onPick={pickM} />}{area && <AreaSheet pid={r.property_id} onClose={() => setArea(false)} />}{pops}</>; }
  if (narrow) return <><div key={r.property_id} {...stylex.props(s.phN)}>
      <div data-kb-hide="" {...stylex.props(s.headP)}><div {...stylex.props(s.whoP)}><h1 {...stylex.props(s.nameP)} role="button" tabIndex={0} aria-label={`${nm}. Edit names and numbers`} onClick={() => setEditC(true)}>{nm}{two && <span {...stylex.props(s.and)}> &amp; {firstName(r.owner2_name)}</span>}</h1>
        <button {...stylex.props(s.addrP)} onClick={copy}><span {...stylex.props(s.addrT)}>{addr}</span><span {...stylex.props(s.copy)} aria-label="Copy address"><Icon name="copy" px={16} /></span></button>
        {(ppl.length > 1 || two) && <div {...stylex.props(s.alsoP)}>{[ppl.length > 1 ? 'Also on file: ' + ppl.slice(1).join(', ') : '', two ? 'Second owner: ' + r.owner2_name : ''].filter(Boolean).join(' · ')}</div>}</div><HouseShot r={r} onClick={() => setPane('house')} /></div>
      <div data-kb-hide=""><Tabs label="This person" at={pane} onPick={setPane} items={[{ v: 'call', label: 'Call' }, { v: 'house', label: 'House' }, { v: 'hist', label: 'History' }]} /></div>
      {pane === 'call' ? <div {...stylex.props(s.paneN)}>
        {(why.length > 0 || said || r.today_outcome) && <div data-kb-hide="" {...stylex.props(s.boardP)}>
          {r.today_outcome && <div {...stylex.props(s.today)}><Icon name="check" /><span {...stylex.props(s.grow)}>Called today: {LABEL[r.today_outcome] || r.today_outcome}</span>
            {today && <B k="no" {...stylex.props(s.change)} onClick={() => undoToday(r.property_id, today.id)}>Change result</B>}</div>}
          {why.length > 0 && <Why why={why} />}
          {said && <button {...stylex.props(s.saidP)} aria-label="What was said last. Open the history" onClick={() => setPane('hist')}>{said}</button>}</div>}
        <Area ref={noteRef} {...stylex.props(s.noteP)} placeholder="Notes" aria-label="Notes" value={note} onChange={e => note1(e.target.value)} />
        <div ref={apprRef}><OldResults alone tall items={OUT.map(o => ({ label: o.label, kind: o.kind, icon: o.icon, on: () => act(o.o) }))} /></div>
        <div data-kb-hide="" data-callfoot="" {...stylex.props(s.callRow)}>{!probate && <button {...stylex.props(s.id4)} aria-label="Find the number on iD4me" onClick={() => { openId4me(addr); setId4(true); }}><Icon name="search" px={18} /><span>iD4me</span></button>}{callOnly}
          <button {...stylex.props(s.id4)} aria-label="Skip" onClick={skip}><Icon name="skip" px={18} /><span>Skip</span></button></div></div>
        : <div {...stylex.props(s.scrN)}>{pane === 'house' ? <Home r={r} rooms={rooms} phone /> : <div {...stylex.props(s.histP)}>
          <Section title="History" aside={<HistFilter k={hk === 'notes' ? 'all' : hk} set={setHk} noNotes />}>
            <div {...stylex.props(s.boardP)}>{r.callback && r.notes && hk !== 'sales' && <div {...stylex.props(s.ev)}><i {...stylex.props(s.evBar, s.later)} /><span {...stylex.props(s.evHead)}><b {...stylex.props(s.laterT)}>Call back note</b><span {...stylex.props(s.dim)}>{dayMon(r.callback_at)}</span></span><span {...stylex.props(s.evTextN)}>{r.notes}</span></div>}
            {histNodes(ex)}</div>{!ex.length && !(r.callback && r.notes) && <span {...stylex.props(s.dash)}>No calls yet</span>}</Section></div>}</div>}
    </div>{pops}</>;
  return <div key={r.property_id} {...stylex.props(s.page)}>
    <div {...stylex.props(s.left)}>
      <div>
        <h1 {...stylex.props(s.name)} data-tip="Tap to edit names and numbers" onClick={() => setEditC(true)}>{nm}{two && <span {...stylex.props(s.and)}> &amp; {firstName(r.owner2_name)}</span>}</h1>
        {(ppl.length > 1 || two) && <div {...stylex.props(s.also)}>{[ppl.length > 1 ? 'Also on file: ' + ppl.slice(1).join(', ') : '', two ? 'Second owner: ' + r.owner2_name : ''].filter(Boolean).join(' · ')}</div>}
        <button {...stylex.props(s.addr)} onClick={copy} data-tip="Copy address for RP Data"><span {...stylex.props(s.addrT)}>{[r.street_address, r.suburb].filter(Boolean).join(', ')}</span><span {...stylex.props(s.copy)} aria-label="Copy address"><Icon name="copy" px={14} /></span></button>
      </div>
      {r.today_outcome && <div {...stylex.props(s.today)}><Icon name="check" /><span {...stylex.props(s.grow)}>Called today: {LABEL[r.today_outcome] || r.today_outcome}</span>
        {today && <B k="no" {...stylex.props(s.change)} onClick={() => undoToday(r.property_id, today.id)}>Change result</B>}</div>}
      <div {...stylex.props(s.callRow)}>{dialBtns}</div>
      {why.length > 0 && <Why why={why} />}
      <Area ref={noteRef} {...stylex.props(s.note)} placeholder="Notes" aria-label="Notes" value={note} onChange={e => note1(e.target.value)} />
      <div {...stylex.props(s.spacer)} />
      <div ref={apprRef}><OldResults alone tall items={OUT.map(o => ({ label: o.label, kind: o.kind, icon: o.icon, on: () => act(o.o) }))} /></div>
      <div {...stylex.props(s.tail)}><button {...stylex.props(s.skip)} onClick={skip}>Skip</button><button {...stylex.props(s.more)} aria-label="More" data-tip="More" onClick={() => setSheet({ kind: 'more', id: r.property_id })}><Icon name="more" /></button></div>
    </div>
    <Home r={r} rooms={rooms} />
    {pops}
  </div>;
}

function PickSheet({ onBack, onClose, onSave }: { onBack: () => void; onClose: () => void; onSave: (iso: string) => void }) {
  const [v, setV] = useState(sydInput(new Date(Date.now() + 2 * 864e5)).slice(0, 11) + '10:00');
  if (isNext()) return <Sheet w={360} title="Call back" onClose={onClose} onBack={onBack}><CalIn must time="10:00" picks={LATER.slice(1).map(([l, m]) => { const k = sydInput(new Date(monthsAhead(m))).slice(0, 10); return [l, k, new Date(k + 'T12:00').toLocaleDateString('en-AU', { month: 'short' }).slice(0, 3) + ' ' + k.slice(0, 4)]; })} min={sydInput(new Date()).slice(0, 10)} verb="Call" onClose={onBack} onGo={(d, t) => onSave(sydToISO(`${d}T${t}`))} /></Sheet>;
  return <Sheet title="Pick a day and time" onClose={onClose} onBack={onBack}>
    <In type="datetime-local" value={v} onChange={e => setV(e.target.value)} {...stylex.props(s.input)} aria-label="Day and time" />
    <Foot only cancel={onClose}><B k="go" {...stylex.props(s.blue)} onClick={() => { if (!v) return toast('Pick a date and time'); onSave(sydToISO(v)); }}>Save call back</B></Foot></Sheet>;
}

// a deceased estate's solicitor (js/49 addSolicitor, set_solicitor)
function SolSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const [firm, setFirm] = useState(''), [ph, setPh] = useState(''), f = useRef<HTMLInputElement>(null), g = useRef<HTMLInputElement>(null);
  const save = async () => { if (!firm.trim()) return f.current?.focus(); if (!ph.trim()) return g.current?.focus();
    try { if (!isDemo()) await send('set_solicitor', { property_id: id, firm: firm.trim(), phone: ph.trim() }); onClose(); toast('Solicitor saved'); refreshCalls(); } catch (e) { toast((e as Error).message); } };
  return <Sheet title="Solicitor" onClose={onClose}><In ref={f} autoFocus {...stylex.props(s.input)} placeholder="Firm" aria-label="Firm" autoComplete="off" value={firm} onChange={e => setFirm(e.target.value)} />
    <In ref={g} {...stylex.props(s.input)} inputMode="tel" placeholder="Office phone" aria-label="Office phone" autoComplete="off" value={ph} onChange={e => setPh(telTyped(e))} onBlur={() => setPh(x => fmtPh(x) || x)} />
    <Foot only cancel={onClose}><B k="go" {...stylex.props(s.blue)} onClick={save}>Save</B></Foot></Sheet>;
}
// Something is wrong (js/02 wrongSheet2 and wrong2): the person is skipped at once with the rule, the report goes behind
const WRONG: [string, string, string][] = [['sold', 'Already sold', 'Off the list for 2 years'], ['on_market', 'On the market now', 'Off until it sells, then 2 years from the sale'], ['dignam_listed', 'Listed with Dignam', 'Never called again'],
  ['rented', 'Rented out', 'Off the seller list for good, moves to the landlord list'], ['rented_dignam', 'Rented through Dignam', 'Never called again, on either list'], ['recent_buyer', 'Just bought', 'Off the list for 2 years'],
  ['wrong_names', 'Wrong names', 'Off the list for 3 months while the names get fixed'], ['wrong_reason', "Reason doesn't fit", 'Skipped today, back tomorrow'], ['other', 'Something else', 'Skipped today, back tomorrow']];
function WrongSheet({ id, onBack, onClose }: { id: number; onBack: () => void; onClose: () => void }) {
  const go = (k: string, label: string, rule: string) => { onClose(); if (tm.pid === id) tm.dial = undefined; if (nav.pick === id) nav.pick = null; nav.skipped.add(id); setNav({}); toast(`${label}. ${rule}`);
    if (!isDemo()) send('report_issue', { property_id: id, kind: k, note: notes[id] || null }).catch(e => { nav.skipped.delete(id); setNav({}); toast("Couldn't save that. " + e.message); }); };
  return <Sheet title="Something is wrong" onClose={onClose} onBack={onBack}>{WRONG.map(([k, l, rule]) => <SheetRow key={k} icon="warn" title={l} sub={rule} onClick={() => go(k, l, rule)} />)}</Sheet>;
}

// the home side: photo, facts, history, sales, their street, other units (js/02, 23, 28, 52)
const streetCache: Record<number, Raw[]> = {}, unitCache: Record<number, Raw[]> = {};
// 17 Dec: the person page shows the same house side (Hayden: "the information about a lead is separated")
export const roomsOf = (r: Raw) => ([['bed', r.bedrooms, 'bed'], ['bath', r.baths, 'bath'], ['car', r.cars, 'car']] as [string, number, string][]).filter(x => x[1] > 0);
// a phone: the house beside their name, where the computer has it. Tap it for the House panel
export function HouseShot({ r, onClick }: { r: Raw; onClick: () => void }) {
  const a = aerialUrl(r, 276, 252), id = r.property_id, [sv, setSv] = useState<string | null>(null), [ok, setOk] = useState(true), src = sv || (ok ? a : undefined);
  useEffect(() => { let gone = false; setSv(null); setOk(true); if (id) svGet(id, 'small').then(p => { if (!gone && p) setSv(p.url); }); return () => { gone = true; }; }, [id]);
  return <button {...stylex.props(s.shotP)} aria-label="The house" onClick={onClick}><Icon name="house" px={24} />{src && <img src={src} alt="" {...stylex.props(s.photoImg, s.photoLayer)} onError={() => sv ? setSv(null) : setOk(false)} />}</button>; }
export function Home({ r, rooms, page, phone }: { r: Raw; rooms: [string, number, string][]; page?: boolean; phone?: boolean }) {
  const noHistory = page || phone, [hk, setHk] = useHistKind();
  const ph = aerialUrl(r, 640, 440), ev = sales(r), tl = timeline(r), xs = extraFacts(r), id = r.property_id;
  const [street, setStreet] = useState<Raw[] | null>(streetCache[id] || null), [units, setUnits] = useState<Raw[] | null>(unitCache[id] || null), [photoOk, setPhotoOk] = useState(true), [big, setBig] = useState(false);
  // the street photo shows first when Google has one; Street | Aerial switches in place (HAY-58)
  const [sv, setSv] = useState<{ url: string; date: string } | null>(null), [mode, setMode] = useState<'st' | 'ae'>('st');
  useEffect(() => { let gone = false; setSv(null); setMode('st'); svGet(id).then(p => { if (!gone) setSv(p); }); return () => { gone = true; }; }, [id]);
  const showSv = !!sv && mode === 'st';
  const quiet = !tl.length && !(r.callback && r.notes), wantStreet = ev.length <= 2 || quiet, isUnit = /\//.test(r.street_address || '') || !!r.unit;
  useEffect(() => { let gone = false; if (wantStreet && !streetCache[id]) { (isDemo() ? Promise.resolve({ rows: [{ d: '2026-08-12', price: 1250000, addr: '14 Example St' }, { d: '2026-03-02', price: 1080000, addr: '3 Example St' }] }) : send('street_update', { property_id: id }))
      .then(x => { streetCache[id] = x.rows || []; if (!gone) setStreet(streetCache[id]); }).catch(() => { if (!gone) setStreet([]); }); }
    if (isUnit && !unitCache[id]) { (isDemo() ? Promise.resolve({ rows: [{ unit: '5', d: '2025-10-10', price: 445000 }, { unit: '4', d: '2024-10-01', price: 449000 }] }) : send('building_sales', { id }))
      .then(x => { unitCache[id] = x.rows || []; if (!gone) setUnits(unitCache[id]); }).catch(() => {}); }
    return () => { gone = true; }; }, [id, wantStreet, isUnit]);
  // same address sold more than once reads as one line, lowest to highest (js/28 merge)
  const merged = (() => { const m = new Map<string, Raw[] & { a?: string }>(); (street || []).forEach(x => { const a = String(x.addr || '').replace(/,.*$/, ''), k = a.toLowerCase().replace(/\s+/g, ' ').trim(); if (!m.has(k)) { const g: Raw[] & { a?: string } = []; g.a = a; m.set(k, g); } m.get(k)!.push(x); }); return [...m.values()]; })();
  const s0 = (r.sales || [])[0], bd = s0 ? s0.d : r.last_sale_date, bp = s0 ? (s0.bulk ? 0 : s0.price) : r.last_sale_price;
  return <div {...stylex.props(s.right, page && s.rightPage, phone && s.rightPhone)}>
    <div {...stylex.props(s.photo, page && s.photoPage, phone && s.photoPhone)} role="button" tabIndex={0} aria-label={`Photo of ${r.street_address || 'the house'}`} onClick={e => { if (!(e.target as HTMLElement).closest('a') && ph) setBig(true); }} onKeyDown={e => { if (e.key === 'Enter' && ph) setBig(true); }}>
      {/* 14 Dec: both photos stay loaded and stacked; Street | Aerial fades between them. One shared img made Aerial look broken while the slow aerial downloaded. */}
      {ph && photoOk ? <img src={ph} alt={`Aerial photo of ${r.street_address || 'the house'}`} {...stylex.props(s.photoImg, s.photoLayer, showSv && s.photoHide)} onError={() => setPhotoOk(false)} /> : !sv && <span {...stylex.props(s.photoNone)}><Icon name="house" px={32} /></span>}
      {/* HAY-149: lot lines on every aerial photo, their own block outlined */}
      {ph && photoOk && <LotLines r={r} hide={showSv} />}
      {sv && <img src={sv.url} alt={`Street photo of ${r.street_address || 'the house'}`} {...stylex.props(s.photoImg, s.photoLayer, !showSv && s.photoHide)} />}
      {showSv ? <span {...stylex.props(s.credit)}>Google{sv!.date ? ' · ' + svDate(sv!.date) : ''}</span> : ph && photoOk && <span {...stylex.props(s.credit)}>Imagery © NSW Spatial Services</span>}
      {sv && ph && photoOk && <span {...stylex.props(s.svSeg)} role="group" aria-label="Photo" onClick={e => e.stopPropagation()}>
        <button {...stylex.props(s.svB, mode === 'st' && s.svOn)} aria-pressed={mode === 'st'} onClick={() => setMode('st')}>Street</button>
        <button {...stylex.props(s.svB, mode === 'ae' && s.svOn)} aria-pressed={mode === 'ae'} onClick={() => setMode('ae')}>Aerial</button></span>}
      <a {...stylex.props(s.maps)} href={mapsUrl(r)} target="_blank" rel="noopener" aria-label="Open in Google Maps" data-tip="Google Maps"><Icon name="ext" px={16} /></a></div>
    {/* HAY-149: opened big, the photo keeps Street | Aerial and the aerial becomes the block: lot lines, land size, zoning, split */}
    {big && <BlockView r={r} sv={sv} mode={mode} setMode={setMode} onClose={() => setBig(false)} />}
    {/* the house in one joined strip (Hayden, 14 Dec): rooms, value and sale side by side in equal cells, split by thin lines */}
    <div {...stylex.props(s.cells)}>
      {/* rooms keep a box each (Hayden, 14 Dec) */}
      {false ? rooms.length > 0 && <div {...stylex.props(s.cell, s.cellRooms)} aria-label={rooms.map(([, n, l]) => `${n} ${l === 'bath' ? 'baths' : l === 'car' ? 'cars' : 'beds'}`).join(', ')}>{rooms.map(([i, n]) => <b key={i} {...stylex.props(s.cellV, s.cellLi)}><Icon name={i} px={18} />{n}</b>)}</div>
        : rooms.map(([i, n, l]) => <div key={i} {...stylex.props(s.cell)} aria-label={`${n} ${l === 'bath' ? 'baths' : l === 'car' ? 'cars' : 'beds'}`}><b {...stylex.props(s.cellV, s.cellLi)}><Icon name={i} px={18} />{n}</b></div>)}
      {/* Value cell removed (Hayden, 14 Dec) */}
      {xs.map(([l, v, sub, hot]) => <div key={l} {...stylex.props(s.cell)}><span {...stylex.props(s.cellL)}>{l}</span><b {...stylex.props(s.cellV)}>{v}</b>{sub && <em {...stylex.props(s.cellS, hot && s.hot)}>{sub}</em>}</div>)}
    </div>
    {/* one History: calls, the office's notes and the home's sales together by date (Hayden, 17 Dec: the same as the person page) */}
    {!noHistory && <Sec icon="phone" tone="accent" title="History" aside={<HistFilter k={hk === 'notes' ? 'all' : hk} set={setHk} noNotes />}>
      {r.callback && r.notes && hk !== 'sales' && <div {...stylex.props(s.ev)}><i {...stylex.props(s.evBar, s.later)} /><span {...stylex.props(s.evHead)}><b {...stylex.props(s.laterT)}>Call back note</b><span {...stylex.props(s.dim)}>{dayMon(r.callback_at)}</span></span><span {...stylex.props(s.evText)}>{r.notes}</span></div>}
      {histNodes([...(hk === 'sales' ? [] : callExtras(r)), ...(hk === 'calls' ? [] : saleExtras(r))])}
      {!tl.length && !ev.length && !(r.callback && r.notes) && <span {...stylex.props(s.dash)}>No calls yet</span>}
    </Sec>}
    {/* one Their street list: other units in the building first, then the street (Hayden, 14 Dec: four sections could not fit) */}
    {!page && (wantStreet || (units && units.length > 0)) && <Sec icon="house" tone="later" title="Their street">{[
      ...(units || []).slice(0, 6).map((u, i) => <div key={i} {...stylex.props(s.line)}><span {...stylex.props(s.lineMain)}>Unit {u.unit}</span><span {...stylex.props(s.dim)}>{new Date(String(u.d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</span><span /><span {...stylex.props(s.price)}>{price2(u.price)}</span></div>),
      ...(!wantStreet ? [] : street === null ? [<span key="w" {...stylex.props(s.dash)}>…</span>] : !merged.length ? (units && units.length ? [] : [<span key="n" {...stylex.props(s.dash)}>No sales lately</span>])
        : merged.slice(0, 6).map(g => { const ps = g.map(x => x.price).filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps);
          return <div key={g.a} {...stylex.props(s.line)}><span {...stylex.props(s.lineMain)}>{g.a}</span><span {...stylex.props(s.dim)}>{g.length > 1 ? `${g.length} sales · ` : ''}{new Date(String(g[0].d).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' })}</span><span /><span {...stylex.props(s.price)}>{!ps.length ? 'Undisclosed' : lo === hi ? price2(lo) : price2(lo) + ' to ' + price2(hi)}</span></div>; }))]}</Sec>}
  </div>;
}
// the new call screen's rows under the rooms: why they're on the list, then what sold on their street (the units in their block first)
function HomeExtras({ r, why }: { r: Raw; why: WhyRow[] }) { const id = r.property_id, [street, setStreet] = useState<Raw[] | null>(streetCache[id] || null), [units, setUnits] = useState<Raw[] | null>(unitCache[id] || null), unit = /\//.test(r.street_address || '') || !!r.unit;
  useEffect(() => { let gone = false; setStreet(streetCache[id] || null); setUnits(unitCache[id] || null);
    if (!streetCache[id]) (isDemo() ? Promise.resolve({ rows: [{ d: '2026-08-12', price: 1250000, addr: '14 Example St' }, { d: '2026-03-02', price: 1080000, addr: '3 Example St' }] }) : send('street_update', { property_id: id })).then(x => { streetCache[id] = x.rows || []; if (!gone) setStreet(streetCache[id]); }).catch(() => { if (!gone) setStreet([]); });
    if (unit && !unitCache[id]) (isDemo() ? Promise.resolve({ rows: [{ unit: '5', d: '2025-10-10', price: 445000 }, { unit: '4', d: '2024-10-01', price: 449000 }] }) : send('building_sales', { id })).then(x => { unitCache[id] = x.rows || []; if (!gone) setUnits(unitCache[id]); }).catch(() => {});
    return () => { gone = true; }; }, [id, unit]);
  const by = new Map<string, Raw[]>(); (street || []).forEach(x => { const a = String(x.addr || '').replace(/,.*$/, ''), k = [...by.keys()].find(y => y.toLowerCase() === a.toLowerCase()) || a; by.set(k, [...(by.get(k) || []), x]); });
  const line = (k: string, a: string, d: string, p: string) => <div key={k} className="n-st"><span>{a}</span><i>{monShort(d)}</i><b>{p}</b></div>;
  const rows = [...(units || []).slice(0, 6).map((u, i) => line('u' + i, 'Unit ' + u.unit, u.d, price2(u.price))), ...[...by.entries()].slice(0, 6).map(([a, g]) => { const ps = g.map(x => x.price).filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps); return line(a, shortAddr(a) + (g.length > 1 ? `, ${g.length} sales` : ''), g[0].d, !ps.length ? 'Undisclosed' : lo === hi ? price2(lo) : price2(lo) + ' to ' + price2(hi)); })];
  return <>{why.length > 0 && <section><h2>Why call</h2>{why.map(w => <div key={w.text} className="n-why"><Icon name={w.icon} px={16} /><span>{w.text}</span>{w.level !== 'Note' && <em role="img" aria-label={w.level === 'Strong' ? 'Strong sign' : w.level === 'Medium' ? 'Some sign' : 'Weak sign'}>{[0, 1, 2].map(k => <i key={k} data-on={k < STRENGTH[w.level] ? '' : undefined} />)}</em>}</div>)}</section>}
    {(rows.length > 0 || street === null) && <section><h2>Their street</h2>{rows}</section>}</>; }
// reasons to call: one row to begin with, tap to see them all; the choice is remembered (Hayden, 14 Dec: they take up too much space)
type WhyRow = ReturnType<typeof whyRows>[number];
function Why({ why }: { why: WhyRow[] }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('dp_why') === '1'; } catch { return false; } });
  const flip = () => { setOpen(o => { try { localStorage.setItem('dp_why', o ? '0' : '1'); } catch { /* private mode */ } return !o; }); };
  const inner = (w: WhyRow) => <><span {...stylex.props(s.tile)}><Icon name={w.icon} px={14} /></span><span {...stylex.props(s.grow)}>{w.text}</span>
        {w.level !== 'Note' && <span {...stylex.props(s.blocks)} role="img" aria-label={w.level === 'Strong' ? 'Strong sign' : w.level === 'Medium' ? 'Some sign' : 'Weak sign'}>{[0, 1, 2].map(k => <i key={k} {...stylex.props(s.block, k < STRENGTH[w.level] && s.blockOn)} />)}</span>}</>;
  const row = (w: WhyRow) => <div key={w.text} {...stylex.props(s.reason)}>{inner(w)}</div>;
  if (why.length === 1) return <div {...stylex.props(s.strip)}>{why.map(row)}</div>;
  // open: the arrow stays where it was, turned up, on the first row; tap that row to fold them away (Hayden, HAY-144: no Show less bar under them)
  if (open) return <div {...stylex.props(s.strip)}><button {...stylex.props(s.reason, s.whyBtn, s.whyTop)} onClick={flip} aria-expanded="true" aria-label={`${why[0].text}, show fewer reasons`}>{inner(why[0])}<span {...stylex.props(s.whyUp)}><Icon name="down" px={16} /></span></button>{why.slice(1).map(w => <div key={w.text} {...stylex.props(s.reason)}>{inner(w)}<span {...stylex.props(s.whyGap)} /></div>)}</div>;
  const w = why[0];
  return <button {...stylex.props(s.reason, s.whyBtn)} onClick={flip} aria-expanded="false" aria-label={`${w.text}, and ${why.length - 1} more reasons`}>
    <span {...stylex.props(s.tile)}><Icon name={w.icon} px={14} /></span><span {...stylex.props(s.grow)}>{w.text}</span>
    {why.slice(1).map(x => <span key={x.text} {...stylex.props(s.tile)}><Icon name={x.icon} px={14} /></span>)}<span {...stylex.props(s.whyMore)}>+{why.length - 1}</span><Icon name="down" px={16} /></button>;
}
// the home's value: your guess at its price today (js/23 valueSet23, set_value)
function ValueCell({ r }: { r: Raw }) {
  const [edit, setEdit] = useState(false), [v, setV] = useState(''), [, tick] = useState(0);
  const parse = (t: string) => { const x = t.toLowerCase().replace(/[$,\s]/g, ''); if (!x) return 0; const m = x.match(/^(\d+(?:\.\d+)?)(m|k)?$/); if (!m) return NaN; return Math.round(+m[1] * (m[2] === 'm' ? 1e6 : m[2] === 'k' ? 1e3 : 1)); };
  const save = async () => { const n = parse(v); if (isNaN(n)) return toast('Type a number, like 1.25m or 950000'); if (n && (n < 50000 || n > 1e8)) return toast('That value looks wrong. Type it like 1.25m');
    let x: Raw = {}; try { if (!isDemo()) x = await send('set_value', { property_id: r.property_id, value: n || null }); } catch (e) { return toast("Couldn't save the value. " + (e as Error).message); }
    r.value_est = n || null; r.value_at = n ? (x.set_at || new Date().toISOString()) : null; setEdit(false); tick(t => t + 1); toast(n ? `Value saved: ${price2(n)}` : 'Value cleared'); };
  if (edit) return <div {...stylex.props(s.cell, s.cellEdit)}><span {...stylex.props(s.cellL)}>Value</span><In autoFocus {...stylex.props(s.valIn)} value={v} placeholder="1.25m" onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEdit(false); }} onBlur={() => v.trim() ? save() : setEdit(false)} aria-label="Value" /></div>;
  return <button aria-label={'Value: ' + (r.value_est ? price2(r.value_est) : 'add')} {...stylex.props(s.cell, s.cellBtn)} onClick={() => { setV(r.value_est ? String(r.value_est >= 1e6 ? r.value_est / 1e6 + 'm' : r.value_est / 1e3 + 'k') : ''); setEdit(true); }}>
    <span {...stylex.props(s.cellL)}>Value</span><b {...stylex.props(s.cellV, !r.value_est && s.add)}>{r.value_est ? price2(r.value_est) : 'Add'}</b>{r.value_est && r.value_at && <em {...stylex.props(s.cellS)}>Set {dayMon(r.value_at)}</em>}</button>;
}
// a section shows whole rows only: a row that would be cut off at the bottom is hidden (Hayden, 14 Dec: "this cant fit")
function fitRows(el: HTMLElement) { const lim = el.getBoundingClientRect().bottom + 0.5; let gone = false;
  for (const [i, c] of (Array.from(el.children).slice(1) as HTMLElement[]).entries()) { c.style.visibility = ''; if (gone || (i > 0 && c.getBoundingClientRect().bottom > lim)) { gone = true; c.style.visibility = 'hidden'; } } }
function Sec({ icon, tone, title, children, aside }: { icon: string; tone: 'accent' | 'win' | 'later' | 'lead'; title: string; n?: number; children: React.ReactNode; aside?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => { const el = ref.current; if (!el) return; fitRows(el); const ro = new ResizeObserver(() => fitRows(el)); ro.observe(el); return () => ro.disconnect(); });
  return <section ref={ref} {...stylex.props(s.sec)}><span {...stylex.props(s.secHead)}><i {...stylex.props(s.secTile, s[`t_${tone}`])}><Icon name={icon} px={14} /></i>{title}{aside && <span {...stylex.props(s.secAside)}>{aside}</span>}</span>{children}</section>; }

// ---- the list: pick who to call (js/02 drawList2, js/22 the rail as one list with dropdowns) ----
const R22 = 'dp_r22';
function Rail({ c, onPick }: { c: Calls; onPick?: () => void }) { const phone = !!onPick;
  const [newSheet, setNewSheet] = useState(false), [finOpen, setFinOpen] = useState(false);
  const [, tick] = useState(0), [q, setQ] = useState('');
  const sel = c.type === 'seller' ? c.rows : (c.byType.seller || []), lls = c.type === 'landlord' ? c.rows : c.byType.landlord;
  const left = (r: Raw) => !r.today_outcome && !nav.skipped.has(r.property_id);
  const camps = new Map<string, number>(), sb = new Map<string, { n: number; best: number }>();
  for (const r of sel) { if (r.campaign) { camps.set(r.campaign, (camps.get(r.campaign) || 0) + (left(r) ? 1 : 0)); continue; } if ((r.signals || []).includes('probate')) continue;
    const k = r.suburb || 'Suburb unknown', x = sb.get(k) || { n: 0, best: 1e9 }; if (left(r)) x.n++; x.best = Math.min(x.best, r.rank ?? 1e9); sb.set(k, x); }
  const subs = [...sb.entries()].sort((a, b) => a[1].best - b[1].best || a[0].localeCompare(b[0]));
  const sol = sel.filter(r => !r.campaign && (r.signals || []).includes('probate') && left(r)).length, ll = lls ? lls.filter(r => !r.callback && left(r)).length : null;
  const cbN = c.callbacks.filter(x => !x.done && !x.today_outcome).length, buyers = c.el.filter(x => !x.archived), fin = c.el.filter(x => x.archived), bl = (x: Raw) => Math.max(0, (x.total || 0) - (x.done || 0));
  const act = nav.nn ? 'nn' : nav.elist != null ? 'oh' : nav.lsub === 'Call backs' ? 'cb' : c.type === 'landlord' ? 'll' : nav.lsub === SOL_GROUP ? 'sol' : 'g:' + nav.lsub, actSec = act.startsWith('g:') ? (camps.has(nav.lsub || '') ? 'radius' : 'suburbs') : '';
  let open: Record<string, boolean> = {}; try { open = JSON.parse(localStorage.getItem(R22) || '{}') || {}; } catch { /* none */ }
  const isOpen = (k: string) => k in open ? !!open[k] : actSec === k;
  const toggle = (k: string) => { open[k] = !isOpen(k); try { localStorage.setItem(R22, JSON.stringify(open)); } catch { /* private */ } tick(t => t + 1); };
  const has = (n: number | null, k: string) => n !== 0 || act === k || actSec === k;
  const go = (k: string) => { onPick?.(); if (isNext() && nav.view === 'call') setNav({ view: 'list', pick: null });   // picking a list from a call shows that list
    nav.elist = null; nav.ohd = null; nav.nn = k === 'nn'; if (k === 'nn') return setNav({});
    if (k === 'cb') return setNav({ lsub: 'Call backs' });
    if (k === 'sol') { nav.focus = null; nav.lsub = SOL_GROUP; return c.type === 'seller' ? setNav({}) : setType('seller'); }
    if (k === 'll') { nav.focus = null; nav.lsub = LL; return c.type === 'landlord' ? setNav({}) : setType('landlord'); }
    setQ(''); nav.focus = null; nav.lsub = k.slice(2); return c.type === 'seller' ? setNav({}) : setType('seller'); };
  const Row = ({ k, label, n, icon, list }: { k: string; label: string; n: number | null; icon?: string; list?: boolean }) =>
    <button {...stylex.props(s.railB, list && !phone && s.railList, act === k && !phone && s.railOn)} aria-current={!phone && act === k || undefined} data-tip={label} onClick={() => go(k)}>{icon && <Icon name={icon} px={phone ? 18 : 14} />}<span {...stylex.props(s.grow)}>{label}</span>{n != null && <span {...stylex.props(s.railN)}>{n}</span>}</button>;
  const Sec = ({ k, label, n, children }: { k: string; label: string; n: number; children: React.ReactNode }) => <>
    <button {...stylex.props(s.railB, s.railSec)} aria-expanded={isOpen(k)} onClick={() => toggle(k)}><span {...stylex.props(s.chev, isOpen(k) && s.chevOpen)}><Icon name="chev" px={phone ? 18 : 14} /></span><span {...stylex.props(s.grow)}>{label}</span><span {...stylex.props(s.railN)}>{n}</span></button>
    {isOpen(k) && children}</>;
  const campList = [...camps.entries()].filter(([k, n]) => has(n, 'g:' + k)), sum = (a: number[]) => a.reduce((t, x) => t + x, 0);
  const subTop = (() => { const ql = q.trim().toLowerCase(); if (ql) return subs.filter(([k]) => k.toLowerCase().includes(ql)); const top = subs.filter(([, x]) => x.n > 0).slice(0, 8), on = subs.find(([k]) => 'g:' + k === act); if (on && !top.includes(on)) top.push(on); return top; })();
  if (isNext()) { const R = (k: string, label: string, n: number | null, icon?: string) => <button key={k} aria-current={act === k ? 'true' : undefined} onClick={() => go(k)}>{icon && <Icon name={icon} px={16} />}<b>{label}</b>{n != null && <i>{n}</i>}</button>;
    const S = (k: string, label: string, n: number, kids: React.ReactNode) => <div className="n-sec" key={k}><button aria-expanded={isOpen(k)} onClick={() => toggle(k)}><Icon name="chev" px={16} /><b>{label}</b><i>{n}</i></button>{isOpen(k) && <div className="n-kd">{kids}</div>}</div>;
    const el = (x: Raw) => <button key={x.id} aria-current={nav.elist === x.id ? 'true' : undefined} onClick={() => { onPick?.(); setNav({ elist: x.id, ohd: null, view: 'list' }); }}><b>{elAddr(x, false).replace(/,.*$/, '')}</b><i>{x.archived ? x.coming || 0 : bl(x)}</i></button>;
    return <nav className="n n-pk" aria-label="Lists"><div className="n-pg">{c.callbacks.some(x => !x.done) && R('cb', 'Call backs', cbN, 'clock')}
        {(buyers.length > 0 || fin.length > 0) && S('buyers', 'Buyers', sum(buyers.map(bl)), <>{buyers.filter(x => bl(x) > 0 || nav.elist === x.id).map(el)}{fin.length > 0 && <button aria-expanded={finOpen} onClick={() => setFinOpen(!finOpen)}><b>Finished open homes</b><i>{fin.length}</i></button>}{finOpen && fin.map(el)}</>)}
        {has(sum(subs.map(x => x[1].n)), 'suburbs') && S('suburbs', 'Suburbs', sum(subs.map(x => x[1].n)), <>{subs.length > 8 && <In type="search" placeholder="Find a suburb" aria-label="Find a suburb" value={q} onChange={e => setQ(e.target.value)} autoComplete="off" />}{subTop.map(([k, x]) => R('g:' + k, k, x.n))}{q && !subTop.length && <p>No suburb matches</p>}</>)}
        {campList.length > 0 && has(sum(campList.map(x => x[1])), 'radius') && S('radius', 'Radius lists', sum(campList.map(x => x[1])), campList.map(([k, n]) => R('g:' + k, campName(k), n)))}
        {has(sol, 'sol') && R('sol', 'Solicitors', sol, 'scale')}{has(ll, 'll') && R('ll', 'Landlords', ll, 'key')}</div>
      <div className="n-ft"><button onClick={() => setNewSheet(true)}>New call sheet</button><button onClick={() => { onPick?.(); openAdd({ kind: 'callback' }); }}>Add a person</button></div>
      {newSheet && <NewSheet c={c} onClose={() => setNewSheet(false)} />}</nav>; }
  return <nav ref={flow} {...stylex.props(s.rail)} aria-label="Lists">
    <div {...stylex.props(s.railTop)}><B k="go" {...stylex.props(s.blue, s.railNew)} onClick={() => setNewSheet(true)}><Icon name="plus" />New call sheet</B><button {...stylex.props(s.tileBtn)} aria-label="Add a person" data-tip="Add a person" onClick={() => openAdd({ kind: 'callback' })}><Icon name="lead" /></button></div>
    {c.callbacks.some(x => !x.done) && <Row k="cb" label="Call backs" n={cbN} icon="clock" list />}
    <Booked c={c} />
    {has(sum(campList.map(x => x[1])), 'radius') && campList.length > 0 && <Sec k="radius" label="Radius lists" n={sum(campList.map(x => x[1]))}>{campList.map(([k, n]) => <Row key={k} k={'g:' + k} label={campName(k)} n={n} icon="pin" />)}</Sec>}
    {(buyers.length > 0 || fin.length > 0) && <Sec k="buyers" label="Buyers" n={sum(buyers.map(bl))}>{[...buyers.filter(x => bl(x) > 0 || nav.elist === x.id), ...(finOpen ? fin : [])].map(x => <button key={x.id} {...stylex.props(s.railB, nav.elist === x.id && !phone && s.railOn)} aria-current={!phone && nav.elist === x.id || undefined} onClick={() => { onPick?.(); setNav({ elist: x.id, ohd: null }); }}><Icon name="house" px={phone ? 18 : 14} /><span {...stylex.props(s.grow)}>{elAddr(x, false).replace(/,.*$/, '')}</span><span {...stylex.props(s.railN)}>{x.archived ? x.coming || 0 : bl(x)}</span></button>)}
      {fin.length > 0 && <button {...stylex.props(s.railB)} aria-expanded={finOpen} onClick={() => { setFinOpen(!finOpen); }}><Icon name={finOpen ? 'down' : 'chev'} px={14} /><span {...stylex.props(s.grow)}>Finished open homes</span><span {...stylex.props(s.railN)}>{fin.length}</span></button>}</Sec>}
    {newSheet && <NewSheet c={c} onClose={() => setNewSheet(false)} />}
    {has(sum(subs.map(x => x[1].n)), 'suburbs') && <Sec k="suburbs" label="Suburbs" n={sum(subs.map(x => x[1].n))}>
      {subs.length > 8 && <In type="search" placeholder="Find a suburb" aria-label="Find a suburb" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.subQ)} autoComplete="off" />}
      {subTop.map(([k, x]) => <Row key={k} k={'g:' + k} label={k} n={x.n} />)}{q && !subTop.length && <span {...stylex.props(s.dash, s.railPad)}>No suburb matches</span>}</Sec>}
    {has(sol, 'sol') && <Row k="sol" label="Solicitors" n={sol} icon="scale" />}
    {has(ll, 'll') && <Row k="ll" label="Landlords" n={ll} icon="key" />}
  </nav>;
}
// Booked call backs (js/03 upcomingCB, moveCB, cancelCB): change the time or cancel. Opened from Settings only; the rail button went (HAY-141)
function Booked({ c }: { c: Calls }) {
  const [rows, setRows] = useState<Raw[] | null>(null), [open, setOpen] = useState(false), [move, setMove] = useState<Raw | null>(null), [v0, setV] = useState(''), v = v0, [askNode, ask] = useAsk();
  const load = async () => { const s0 = isDemo() ? null : readNow<Raw>('booked'); setRows(s0 ? s0.rows || [] : null);   // the saved list straight away, the latest behind it
    try { const x = isDemo() ? { rows: c.callbacks.map(cb => ({ ...cb, call_id: cb.call_id })) } : await cachedRead<Raw>('booked', () => send('upcoming_callbacks', {})); setRows(x.rows || []); } catch (e) { if (!s0) { toast((e as Error).message); setOpen(false); } } };
  useEffect(() => { const f = () => { setOpen(true); load(); }; addEventListener('v2booked', f); return () => removeEventListener('v2booked', f); });   // Settings, Booked call backs
  const fmt = (d: string) => new Date(d).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const save = async (v2?: string) => { const x = move!, v = v2 ?? v0; if (!v) return toast('Pick a date and time');
    if (x.reminder_id) { try { if (!isDemo()) await send('reminder', { id: x.reminder_id, callback_at: sydToISO(v) }); } catch (e) { return toast((e as Error).message); } toast('Call back moved to ' + fmt(sydToISO(v))); setMove(null); refreshCalls(); return load(); }
    try { if (!isDemo()) { await send('outcome', { property_id: x.property_id, outcome: 'call_back', callback_at: sydToISO(v), notes: x.notes || null, list_type: c.type, mode: 'list' }); await send('undo_outcome', { call_id: x.call_id }); } } catch (e) { return toast((e as Error).message); }
    toast('Call back moved to ' + fmt(sydToISO(v))); setMove(null); refreshCalls(); load(); };
  const cancel = async (x: Raw) => { if (!(await ask(`Cancel the call back with ${people(x.owner_name)[0] || 'them'}?${x.reminder_id ? '' : ' They go back into the normal list.'}`, 'Cancel call back'))) return;
    try { if (!isDemo()) await (x.reminder_id ? send('reminder', { id: x.reminder_id, cancel: true }) : send('undo_outcome', { call_id: x.call_id })); } catch (e) { return toast((e as Error).message); } toast('Call back cancelled'); refreshCalls(); load(); };
  return <>
    {open && !move && <Sheet title="Booked call backs" onClose={() => setOpen(false)}>
      <SheetRow icon="lead" tone="accent" title="Add a person" chev onClick={() => openAdd({ kind: 'callback' })} />
      {rows === null ? <span {...stylex.props(s.dash, s.railPad)}>…</span> : !rows.length ? <span {...stylex.props(s.dash, s.railPad)}>None booked</span>
        : rows.map(x => <Bit c="np-two" key={x.call_id || 'r' + x.reminder_id} {...stylex.props(s.bk)}><span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{people(x.owner_name)[0] || 'Owner unknown'}</b><span {...stylex.props(s.dim, s.ellip)}>{[fmt(x.callback_at), x.street_address, x.notes].filter(Boolean).join(' · ')}</span></span>
          <B k="no" {...stylex.props(s.change)} onClick={() => cancel(x)}>Cancel</B><B k="no" {...stylex.props(s.change)} onClick={() => { setV(sydInput(new Date(x.callback_at))); setMove(x); }}>Change</B></Bit>)}</Sheet>}
    {move && <Sheet title={'New time for ' + (people(move.owner_name)[0] || 'them')} onClose={() => { setMove(null); setOpen(false); }} onBack={() => setMove(null)} w={isNext() ? 360 : undefined}>
      {isNext() ? <CalIn must day={v.slice(0, 10)} time={v.slice(11, 16)} min={sydInput(new Date()).slice(0, 10)} verb="Call" onClose={() => setMove(null)} onGo={(d, t) => save(`${d}T${t}`)} /> : <><In type="datetime-local" value={v} onChange={e => setV(e.target.value)} {...stylex.props(s.input)} aria-label="New time" />
      <Foot only cancel={() => setMove(null)}><B k="go" {...stylex.props(s.blue)} onClick={() => save()}>Save new time</B></Foot></>}</Sheet>}
    {askNode}</>;
}
const listName = (r: Raw) => /^probate/i.test(r.owner_name || '') ? 'Deceased estate' : (people(r.owner_name)[0] || 'Owner unknown');
function groupRows(c: Calls) { const q0 = queue(c.rows, c.callbacks, nav.focus), all = countF('calls') ? q0.filter(callFits) : q0, f = nav.lsub || nav.focus, rows = (f ? all.filter(r => grpOf(r) === f) : all).slice().sort((a, b) => (+!!a.today_outcome) - (+!!b.today_outcome)); return { rows }; }
const DUE = ['Overdue', 'Today', 'Next 7 days', 'Later'];
const dueOf = (r: Raw) => { const k = (d: number | string) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' }), d = k(r.callback_at || Date.now()), t = k(Date.now()); return d < t ? 0 : d === t ? 1 : +new Date(r.callback_at) - Date.now() < 7 * 864e5 ? 2 : 3; };
function CallList({ c }: { c: Calls }) {
  const kept = useKept('calls:' + (nav.lsub || nav.focus || '')), narrow = useNarrow(), [back] = useState(() => { const v = fromCall; fromCall = false; return v; }), [openN, setOpenN] = useState(back || nav.elist != null && nav.ohd != null);   // phones: which list's people are showing
  const all = queue(c.rows, c.callbacks, nav.focus), cbs = all.filter(r => r.callback), rest = all.filter(r => !r.callback);
  const subs: string[] = []; rest.forEach(r => { const k = grp(r) || 'Suburb unknown'; if (!subs.includes(k)) subs.push(k); });
  const names = [...(cbs.length ? ['Call backs'] : []), ...subs];
  if (!nav.lsub || !names.includes(nav.lsub)) nav.lsub = nav.focus && names.includes(nav.focus) ? nav.focus : (names.find(n => n !== SOL_GROUP) || names[0] || null);
  const rows = (nav.lsub === 'Call backs' ? cbs : rest.filter(r => (grp(r) || 'Suburb unknown') === nav.lsub)).slice().sort((a, b) => (+!!a.today_outcome) - (+!!b.today_outcome));
  const left = rows.filter(r => !r.today_outcome).length;
  useLayoutEffect(() => { if (lastRow) cameBack(['call-' + lastRow]); lastRow = null; }, []);
  const open = (r: Raw) => { lastRow = r.property_id; nav.focus = nav.lsub === 'Call backs' && r.callback ? 'Call backs' : grpOf(r); setNav({ lsub: nav.focus, pick: r.property_id, view: 'call' }); };
  useEffect(() => { const f = () => start(); addEventListener('v2startcalls', f); return () => removeEventListener('v2startcalls', f); });
  const start = () => { nav.skipped.clear(); setNav({ focus: nav.lsub, pick: null, view: 'call' }); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Enter' && left && !/INPUT|TEXTAREA|SELECT|BUTTON/.test((document.activeElement as HTMLElement)?.tagName || '') && !document.querySelector('[role=dialog]:not(.toast)')) { e.preventDefault(); start(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const last = (r: Raw) => { if (r.today_outcome) return [LABEL[r.today_outcome] || r.today_outcome, 'Today'];
    const g = callGroups(r); if (g.length) return [(LABEL[g[0].o] || g[0].o) + (g[0].n > 1 ? ' ×' + g[0].n : ''), 'You · ' + dayMon(g[0].at)];
    const d = (r.crm_notes || []).filter((n: Raw) => n.on).sort((a: Raw, b: Raw) => String(b.on).localeCompare(String(a.on)))[0]; if (d) return ['Dignam', new Date(d.on).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }) + (d.by ? ' · ' + d.by : '')];
    return ['', '']; };
  if (!all.length && !c.el.length) return <Empty line="No list yet for today" action="Build it now" onClick={buildNow} />;
  const thumbOf = (r: Raw) => aerialUrl(r, 240, 240), nameOf = (r: Raw) => /^probate/i.test(r.owner_name || '') ? 'Deceased estate' : (people(r.owner_name)[0] || 'Owner unknown');
  if (isNext()) { if (nav.elist != null) return <div style={{ height: '100%' }}><ElistPane c={c} id={nav.elist} s0={s} /></div>;
    const rs = countF('calls') ? rows.filter(callFits) : rows, ring = (r: Raw) => { ringNow = r.property_id; open(r); };
    const mk = (r: Raw): RowD => { const [lt, ls] = last(r), y = yrsSince(r.last_sale_date), said = r.callback && r.notes ? r.notes : callGroups(r).find(g => g.note)?.note, why = whyRows(r)[0]?.text;
      return { k: String(r.property_id), back: 'call-' + r.property_id, photo: thumbOf(r), name: nameOf(r), addr: [r.street_address && shortAddr(r.street_address), r.suburb].filter(Boolean).join(', '), chips: y == null ? [] : [{ label: y < 1 ? 'Owned under a year' : `Owned ${y} year${y > 1 ? 's' : ''}`, dot: tint('win') }],
        said: said || why, sub: [r.callback ? 'Call back ' + dayMon(r.callback_at) : '', lt && lt + (ls ? ', ' + ls.replace(/^You · /, '') : '')].filter(Boolean).join(' · ') || (said && why) || undefined, done: !!r.today_outcome, open: () => open(r), call: { label: `Call ${nameOf(r)}`, go: () => ring(r) } }; };
    const todo = rs.filter(r => !r.today_outcome), doneT = rs.filter(r => r.today_outcome), byDue = todo.slice().sort((a, b) => String(a.callback_at || '').localeCompare(String(b.callback_at || '')));
    return <div ref={kept} className="n n-list" data-foot={narrow && todo.length > 0 ? '' : undefined} aria-label="Call list">{!rs.length ? <p className="n-none">{countF('calls') ? 'Nobody fits that filter' : 'Nobody left here today'}</p> : <div><Groups k="calls:" groups={[...(nav.lsub === 'Call backs' ? DUE.map((g, i) => ({ name: g, rows: byDue.filter(r => dueOf(r) === i).map(mk) })) : [{ name: 'To call', plain: true, rows: todo.map(mk) }]), { name: 'Called today', rows: doneT.map(mk) }]} /></div>}
      {narrow && todo.length > 0 && <button className="n-start" onClick={start}><Icon name="phone" px={18} />Call {todo.length} {todo.length === 1 ? 'person' : 'people'}</button>}</div>; }
  if (narrow) return <div {...stylex.props(s.railN2)}><Rail c={c} onPick={() => setOpenN(true)} />
    {openN && nav.elist != null ? <PhonePage quiet={back} label="Call list" title={elAddr(c.el.find(x => x.id === nav.elist) || {}, false) || 'Buyers'} onBack={() => setOpenN(false)}><ElistPane c={c} id={nav.elist} s0={s} /></PhonePage>
      : openN && <PhonePage quiet={back} label="Call list" title={campName(nav.lsub || '')} onBack={() => setOpenN(false)} foot={left > 0 && <div {...stylex.props(s.goN)}><B k="go" {...stylex.props(s.go, s.goB)} onClick={start}><Icon name="phone" px={18} /><b>Call {left} {left === 1 ? 'person' : 'people'}</b></B></div>}>
        {rows.map((r, ix) => { const ws = r.callback ? 'Call back ' + dayMon(r.callback_at) : (whyRows(r)[0]?.text || ''), [lt] = last(r);
          return <div key={r.property_id}>{r.today_outcome && (ix === 0 || !rows[ix - 1].today_outcome) && <div {...stylex.props(s.divN)}>Called today</div>}
            <PRow name={nameOf(r)} photo={thumbOf(r)} done={!!r.today_outcome} right={lt || (r.last_sale_date ? 'Bought ' + String(r.last_sale_date).slice(0, 4) : '')} sub={[r.street_address, nav.lsub === SOL_GROUP && r.suburb].filter(Boolean).join(', ')} end={<span {...stylex.props(s.wsN)}>{ws}</span>} onClick={() => open(r)} /></div>; })}
        {!rows.length && <p {...stylex.props(s.dash, s.railPad)}>Nobody left here today</p>}</PhonePage>}</div>;
  return <div {...stylex.props(s.list)}>
    <Rail c={c} />
    {nav.elist != null ? <ElistPane c={c} id={nav.elist} s0={s} /> : <div {...stylex.props(s.lm)}>
      {left > 0 && <B k="go" {...stylex.props(s.go)} onClick={start}><Icon name="phone" px={16} /><b {...stylex.props(s.grow, s.left0)}>Start calling</b><span>{left} left</span></B>}
      <div ref={kept} {...stylex.props(s.rows)} aria-label="Call list">
        {rows.map((r, ix) => { const ws = r.callback ? 'Call back ' + dayMon(r.callback_at) : (whyRows(r)[0]?.text || ''), [lt, ls] = last(r), u = aerialUrl(r, 240, 240);
          return <div key={r.property_id}>{r.today_outcome && (ix === 0 || !rows[ix - 1].today_outcome) && <div {...stylex.props(s.div)}>Called today</div>}
            <button data-back={'call-' + r.property_id} {...stylex.props(s.row, !!r.today_outcome && s.rowDone)} onClick={() => open(r)}>
              <span {...stylex.props(s.thumb)}>{u && <img src={u} alt="" loading="lazy" {...stylex.props(s.photoImg)} onError={e => { (e.target as HTMLElement).style.display = 'none'; }} />}</span>
              <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{/^probate/i.test(r.owner_name || '') ? 'Deceased estate' : (people(r.owner_name)[0] || 'Owner unknown')}</b><span {...stylex.props(s.dim, s.ellip)}>{r.street_address}{nav.lsub === SOL_GROUP && r.suburb ? ', ' + r.suburb : ''}</span></span>
              <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{ws}</b><span {...stylex.props(s.dim, s.ellip)}>{r.last_sale_date ? 'Bought ' + String(r.last_sale_date).slice(0, 4) + (r.last_sale_price ? ' for ' + price2(r.last_sale_price) : '') : 'No sale on record'}</span></span>
              <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{lt}</b><span {...stylex.props(s.dim, s.ellip)}>{ls}</span></span>
              <span {...stylex.props(s.dim)}><Icon name="chev" /></span></button></div>; })}
        {!rows.length && <p {...stylex.props(s.dash, s.railPad)}>Nobody left here today</p>}
      </div>
    </div>}
  </div>;
}

// New call sheet (js/07 newSheet5): around an address, or open home enquiries from the CRM
function NewSheet({ c, onClose }: { c: Calls; onClose: () => void }) {
  const [k, setK] = useState<'' | 'area' | 'oh'>('');
  if (k === 'oh') return <ImportSheet c={c} onClose={onClose} />;
  if (k === 'area') return <AreaSheet onClose={onClose} onBack={() => setK('')} />;
  return <Sheet title="New call sheet" onClose={onClose}>
    <SheetRow icon="pin" tone="accent" title="Around an address" sub="Everyone with a number nearby" chev onClick={() => setK('area')} />
    <SheetRow icon="house" tone="win" title="Open home enquiries" sub="Import the CRM export for a listing" chev onClick={() => setK('oh')} />
  </Sheet>;
}

const s = stylex.create({
  page: { display: 'grid', gridTemplateColumns: { default: 'minmax(0,1fr) minmax(0,1fr)', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: '2px', height: '100%', minHeight: 0, backgroundColor: color.bg },
  phN: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
  headP: { display: 'flex', alignItems: 'flex-start', gap: space.s4, paddingInline: space.s5, paddingTop: space.s4, paddingBottom: '20px', flexShrink: 0 },
  whoP: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', flexGrow: 1, minWidth: 0 },
  roomsP: { display: 'flex', gap: space.s5, height: '24px', alignItems: 'center' }, roomP: { display: 'inline-flex', alignItems: 'center', gap: space.s2, color: color.text1, fontSize: size.md, fontWeight: 600 },
  shotP: { position: 'relative', width: '56px', height: '56px', display: 'grid', placeItems: 'center', flexShrink: 0, overflow: 'hidden', padding: 0, borderWidth: 0, backgroundColor: color.surface, color: color.text3, cursor: 'pointer' },
  saidP: { display: 'block', width: '100%', flexShrink: 0, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer' }, clampP: { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },
  nameP: { position: 'relative', zIndex: 1, margin: 0, marginTop: '-12px', paddingTop: '12px', maxWidth: '100%', fontSize: '24px', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.25, overflowWrap: 'anywhere', cursor: 'pointer' },
  addrP: { position: 'relative', display: 'flex', alignItems: 'center', gap: space.s3, maxWidth: '100%', minHeight: '46px', marginBottom: '-18px', paddingBlock: 0, paddingInline: 0, paddingBottom: '18px', boxSizing: 'border-box', borderWidth: 0, backgroundColor: 'transparent', color: color.text2, fontSize: size.md, fontFamily: 'inherit', cursor: 'pointer' },
  alsoP: { color: color.text3, fontSize: size.sm },
  paneN: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: space.s5, paddingInline: space.s5, paddingTop: space.s1, paddingBottom: space.s5 },
  boardP: { display: 'flex', flexDirection: 'column', gap: '1px', flexShrink: 0, backgroundColor: color.line },
  noteP: { minHeight: '72px', flexGrow: 1, flexShrink: 0, resize: 'none', width: '100%', borderWidth: 0, borderRadius: 0, outline: 'none', padding: space.s4, backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 2px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.45 },
  scrN: { flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column' }, histP: { display: 'flex', flexDirection: 'column' },
  whoN: { display: 'flex', alignItems: 'center', paddingLeft: space.s5, paddingRight: '6px', paddingTop: space.s3, flexShrink: 0 },
  nameN: { flexGrow: 1, minWidth: 0, margin: 0, fontSize: '22px', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2, overflowWrap: 'anywhere' },
  addrN: { display: 'flex', alignItems: 'center', gap: space.s3, alignSelf: 'flex-start', maxWidth: '100%', height: '28px', flexShrink: 0, paddingInline: space.s5, paddingBlock: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text2, fontSize: size.md, fontFamily: 'inherit', cursor: 'pointer' },
  alsoN: { paddingInline: space.s5, marginTop: '2px', color: color.text3, fontSize: size.sm },
  todayN: { marginInline: space.s5, marginTop: space.s4, flexShrink: 0 },
  whyN: { display: 'flex', flexDirection: 'column', gap: '2px', paddingInline: space.s5, marginTop: space.s4, flexShrink: 0 },
  houseN: { display: 'flex', alignItems: 'center', gap: space.s4, height: '52px', padding: 0, paddingRight: space.s3, borderWidth: 0, backgroundColor: color.surface, color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer' },
  thumbN: { position: 'relative', width: '52px', height: '52px', flexShrink: 0, display: 'grid', placeItems: 'center', overflow: 'hidden', backgroundColor: color.raised, color: color.text2 },
  roomsN: { flexGrow: 1, display: 'flex', alignItems: 'center', gap: space.s4, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }, chevN: { display: 'flex', color: color.text4, flexShrink: 0 },
  histH: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingInline: space.s5, height: '44px', marginTop: space.s2, flexShrink: 0, fontSize: size.md, fontWeight: 600 },
  histN: { display: 'flex', flexDirection: 'column', gap: '2px', marginInline: space.s5, paddingBottom: space.s4, flexShrink: 0 },
  evTextN: { fontSize: size.md, lineHeight: 1.45, color: color.text1, overflowWrap: 'anywhere' },
  callHalf: { flexGrow: 1, flexBasis: '0%', fontSize: size.md, gap: space.s3 },
  progS: { display: 'flex', alignItems: 'center', gap: space.s4, marginRight: space.s2, fontSize: size.sm, color: color.text3, fontVariantNumeric: 'tabular-nums' }, progB: { color: color.text1, fontWeight: 600, fontSize: size.md }, progA: { display: 'inline-flex', alignItems: 'center', gap: '4px', color: color.winText, fontWeight: 600 },
  // the lists on a phone: one full width column, then the people in the list you pick
  railN2: { height: '100%', overflowY: 'auto', overscrollBehaviorY: 'contain' },
  goN: { paddingInline: space.s5, paddingBlock: space.s3 }, goB: { width: '100%', justifyContent: 'center' },
  divN: { position: 'sticky', top: 0, zIndex: 2, height: '36px', display: 'flex', alignItems: 'center', paddingInline: space.s5, backgroundColor: color.surface, fontSize: size.sm, fontWeight: 600, color: color.text2, flexShrink: 0 },
  left: { display: 'flex', flexDirection: 'column', gap: space.s4, padding: { default: space.s5, '@media (max-width: 700px)': space.s3 }, minHeight: 0, overflowY: 'auto', backgroundColor: color.bg },
  name: { fontSize: size.xl, fontWeight: 600, letterSpacing: '-0.02em', margin: 0, lineHeight: 1.2, cursor: 'pointer' },
  and: { color: color.text2 },
  also: { color: color.text3, fontSize: size.sm, marginTop: space.s1 },
  addr: { display: 'flex', alignItems: 'center', gap: space.s3, marginTop: space.s2, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: { default: color.text2, ':hover': color.text1 }, fontSize: size.md, fontFamily: 'inherit', cursor: 'pointer', maxWidth: '100%' },
  addrT: { minWidth: 0, textAlign: 'left', overflowWrap: 'anywhere', lineHeight: 1.3 },
  copy: { width: '20px', height: '28px', display: 'grid', placeItems: 'center', color: 'inherit', flexShrink: 0 },   // HAY-119: the icon floats, no box
  today: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '44px', paddingInline: space.s4, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.win}`, color: color.winText, fontWeight: 600 },
  change: { height: '32px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  callRow: { display: 'flex', gap: { default: '2px', '@media (max-width: 700px)': space.s3 } },
  id4: { width: { default: '72px', '@media (max-width: 700px)': '56px' }, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2, '@media (max-width: 700px)': color.surface }, color: { default: color.text1, '@media (max-width: 700px)': color.text2 }, fontSize: size.xs, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, fontFamily: 'inherit', cursor: 'pointer' },
  call: { flexGrow: 1, height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s4, borderWidth: 0, borderRadius: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.xl, fontWeight: 600, fontVariantNumeric: 'tabular-nums', cursor: 'pointer', textDecoration: 'none', fontFamily: 'inherit' },
  call2: { flexGrow: 0, flexBasis: '40%', fontSize: size.md },
  callSol: { backgroundColor: { default: color.later, ':hover': color.later }, fontSize: size.md },
  callNone: { backgroundColor: { default: color.surface, ':hover': color.surface }, color: color.text3, fontSize: size.md, cursor: 'default' },
  strip: { display: 'grid', gap: { default: '2px', '@media (max-width: 700px)': '1px' } },
  whyBtn: { width: '100%', borderWidth: 0, color: color.text1, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', height: '36px', gap: space.s3, backgroundColor: { default: color.surface, ':hover': color.hover } }, whyMore: { color: color.text2, fontSize: size.sm, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  whyTop: { height: '44px', minWidth: 0, gap: space.s4 }, whyUp: { display: 'grid', placeItems: 'center', transform: 'rotate(180deg)' }, whyGap: { width: '16px', flexShrink: 0 },
  reason: { display: 'flex', alignItems: 'center', gap: space.s4, height: { default: '44px', '@media (max-width: 700px)': '48px' }, paddingInline: space.s4, backgroundColor: color.surface, fontSize: size.md, fontWeight: { default: 600, '@media (max-width: 700px)': 500 } },
  tile: { width: { default: '24px', '@media (max-width: 700px)': '18px' }, height: '24px', borderRadius: radius.control, display: 'grid', placeItems: 'center', backgroundColor: { default: color.later, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.laterText }, flexShrink: 0 },   /* solid tile like History and Their street */
  grow: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  blocks: { display: 'flex', gap: '2px' },
  block: { width: '10px', height: '6px', borderRadius: '1px', backgroundColor: color.raised2 },
  blockOn: { backgroundColor: color.winText },   /* the Appraisal green family, not a separate bright green (Hayden, 14 Dec) */
  note: { minHeight: '72px', flexGrow: 1, resize: 'none', width: '100%', borderWidth: 0, borderRadius: radius.box, backgroundColor: 'transparent', boxShadow: `inset 3px 0 0 ${color.accent}, inset 0 0 0 1px ${color.line}`, color: color.text1, paddingBlock: space.s4, paddingRight: space.s4, paddingLeft: space.s4, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.45, outline: 'none', flexShrink: 0 },
  spacer: { flexGrow: 0 },   // the notes box takes the room now
  tail: { display: 'grid', gridTemplateColumns: '1fr 56px', gap: '2px' },
  skip: { height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, borderWidth: 0, borderRadius: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontSize: size.md, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  more: { height: '44px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer' },
  rightPhone: { overflow: 'visible', flexGrow: 0 }, photoPhone: { height: '200px', flexBasis: '200px', flexGrow: 0, borderBottomWidth: 0 },
  rightPage: { borderLeftWidth: 0 }, photoPage: { flexBasis: 'auto', flexGrow: 1 },
  right: { overflow: 'hidden', minHeight: 0, flexGrow: 1, display: 'flex', flexDirection: 'column', backgroundColor: color.bg, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  photo: { cursor: 'zoom-in', position: 'relative', flexBasis: '36%', flexGrow: 0, minHeight: '140px', backgroundColor: color.bg, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, flexShrink: 0, overflow: 'hidden' },
  photoImg: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  photoLayer: { position: 'absolute', inset: 0, opacity: 1, transition: 'opacity 150ms ease-out' },
  photoHide: { opacity: 0, pointerEvents: 'none' },
  svSeg: { position: 'absolute', left: space.s3, top: space.s3, display: 'flex', gap: '2px' },
  svB: { height: '28px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.xs, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  svOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  photoNone: { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: color.text3 },
  credit: { position: 'absolute', left: space.s3, bottom: space.s2, fontSize: size.xs, color: color.onColour, opacity: 0.7, textShadow: '0 1px 2px black' },
  maps: { position: 'absolute', right: 0, bottom: 0, width: '40px', height: '40px', display: 'grid', placeItems: 'center', backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1 },
  facts: { display: 'flex', gap: space.s6, paddingInline: space.s5, marginTop: '2px' },   // one line of facts on the 16px edge, like everything else
  fact: { display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: space.s3, height: '44px', backgroundColor: color.bg, fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', color: color.text1 },
  factIc: { color: color.text3, display: 'flex' },
  cells: { display: 'flex', flexWrap: 'wrap', gap: '2px', flexShrink: 0, marginTop: '2px', backgroundColor: color.bg },
  cell: { display: 'flex', flexDirection: 'column', flexGrow: 1, flexBasis: '96px', minWidth: 0, justifyContent: 'center', gap: '2px', minHeight: '52px', paddingInline: space.s5, backgroundColor: color.surface, textAlign: 'left', borderWidth: 0, color: color.text1, fontFamily: 'inherit' },
  cellBtn: { cursor: 'pointer', backgroundColor: { default: color.surface, ':hover': color.hover } },
  cellEdit: { boxShadow: `inset 3px 0 0 ${color.accent}` },
  cellL: { fontSize: size.xs, color: color.text3 }, cellRooms: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.s5, flexBasis: '200px' }, cellLi: { display: 'flex', alignItems: 'center', gap: space.s3, color: color.text1 },
  cellV: { fontSize: size.md, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  cellS: { fontSize: size.xs, color: color.text2, fontStyle: 'normal', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  hot: { color: color.winText }, add: { color: color.accentText },
  valIn: { height: '28px', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit', width: '100%' },
  sec: { marginTop: '2px', backgroundColor: color.surface, display: 'flex', flexDirection: 'column', gap: 0, flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minHeight: '72px', overflow: 'hidden', boxShadow: `0 2px 0 ${color.bg} inset` },   // edge to edge like the strip above, so nothing floats (Hayden, 14 Dec)
  secAside: { marginLeft: 'auto', display: 'flex' },
  secHead: { fontSize: size.sm, fontWeight: 600, color: color.text1, height: '34px', flexShrink: 0, paddingInline: space.s5, backgroundColor: color.surface, display: 'flex', alignItems: 'center', gap: space.s3 },
  secTile: { width: { default: '20px', '@media (max-width: 700px)': '16px' }, height: '20px', display: 'grid', placeItems: 'center', color: { default: color.onColour, '@media (max-width: 700px)': 'var(--sc)' } },
  t_accent: { backgroundColor: { default: color.accent, '@media (max-width: 700px)': 'transparent' }, '--sc': color.accentText }, t_win: { backgroundColor: { default: color.win, '@media (max-width: 700px)': 'transparent' }, '--sc': color.winText }, t_later: { backgroundColor: { default: color.later, '@media (max-width: 700px)': 'transparent' }, '--sc': color.laterText }, t_lead: { backgroundColor: { default: color.lead, '@media (max-width: 700px)': 'transparent' }, '--sc': color.leadText },
  accent: { backgroundColor: color.accent }, win: { backgroundColor: color.win }, later: { backgroundColor: { default: color.later, '@media (max-width: 700px)': color.laterText } }, lead: { backgroundColor: color.lead },
  nothing: { backgroundColor: color.nothing }, bad: { backgroundColor: color.bad }, office: { backgroundColor: color.doneText },
  nothingT: { color: color.nothingText }, badT: { color: color.badText }, laterT: { color: { default: color.laterText, '@media (max-width: 700px)': color.text1 }, fontWeight: { default: null, '@media (max-width: 700px)': 500 } }, leadT: { color: color.leadText }, winT: { color: color.winText }, officeT: { color: color.doneText },
  ev: { position: 'relative', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '2px', paddingBlock: { default: space.s2, '@media (max-width: 700px)': space.s4 }, paddingLeft: { default: space.s5, '@media (max-width: 700px)': '42px' }, paddingRight: space.s5, backgroundColor: color.surface },
  evBar: { position: 'absolute', left: { default: 0, '@media (max-width: 700px)': '17px' }, top: { default: 0, '@media (max-width: 700px)': '17px' }, bottom: { default: 0, '@media (max-width: 700px)': 'auto' }, width: { default: '3px', '@media (max-width: 700px)': '8px' }, height: { default: null, '@media (max-width: 700px)': '8px' }, borderRadius: { default: null, '@media (max-width: 700px)': '50%' } },
  evHead: { display: 'flex', alignItems: 'baseline', gap: space.s3, fontSize: size.sm },
  evText: { fontSize: size.sm, lineHeight: 1.4, color: color.text1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' },   // two lines at most so a call always fits (Hayden, 14 Dec: denser)
  line: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto auto', columnGap: space.s4, alignItems: 'center', minHeight: '32px', flexShrink: 0, paddingInline: space.s5, backgroundColor: color.surface, fontSize: size.sm },
  lineMain: { fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text3, fontSize: size.sm, fontVariantNumeric: 'tabular-nums', fontWeight: 400 },
  gain: { fontSize: size.sm, fontVariantNumeric: 'tabular-nums', color: color.text2 }, up: { color: color.winText }, down: { color: color.badText },
  price: { fontWeight: 600, fontVariantNumeric: 'tabular-nums', minWidth: '64px', textAlign: 'right' }, warnT: { color: color.warnText },
  dash: { color: color.text3, minHeight: '32px', paddingInline: space.s5, display: 'flex', alignItems: 'center', margin: 0, fontSize: size.sm },
  prog: { display: 'flex', alignItems: 'baseline', gap: space.s5, fontSize: size.sm, color: color.text3, fontVariantNumeric: 'tabular-nums', marginRight: space.s4 },
  progN: { fontSize: size.xl, fontWeight: 600, color: color.text1 }, progWin: { color: color.winText },
  done: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s4, padding: space.s5 },
  doneLine: { fontSize: size.md, fontWeight: 600 }, doneRow: { display: 'flex', gap: '2px' },
  grey: { height: '40px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexGrow: 1 },
  blue: { height: '40px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexGrow: 1 },
  red: { height: '40px', paddingInline: space.s5, borderWidth: 0, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexGrow: 1 },
  pair: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  dnc: { display: 'flex', flexDirection: 'column', gap: space.s2, padding: space.s5, backgroundColor: color.surface, fontSize: size.md },
  input: { height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.accent}`, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark' },
  list: { display: 'grid', gridTemplateColumns: '240px minmax(0,1fr)', gap: '2px', height: '100%', minHeight: 0 },
  rail: { display: 'flex', flexDirection: 'column', gap: '2px', overflowY: 'auto', minHeight: 0, backgroundColor: color.bg },
  bk: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', alignItems: 'center', gap: '2px', minHeight: '56px', paddingLeft: space.s5, backgroundColor: color.surface },
  // 13 Dec: same 48px as Start calling and no space below, so the two columns line up with no gap.
  railTop: { display: 'grid', gridTemplateColumns: '1fr 48px', gap: '2px', flexShrink: 0, paddingInline: { default: 0, '@media (max-width: 700px)': space.s5 }, paddingTop: { default: 0, '@media (max-width: 700px)': space.s4 }, paddingBottom: { default: 0, '@media (max-width: 700px)': space.s3 } },
  railNew: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, height: '48px' },
  tileBtn: { height: '48px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, cursor: 'pointer' },
  railSec: { color: color.text1, fontWeight: { default: 600, '@media (max-width: 700px)': 500 } },
  chev: { display: 'flex', color: color.text3, transition: { default: 'none', '@media (prefers-reduced-motion: no-preference)': 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)' } }, chevOpen: { transform: 'rotate(90deg)' },
  subQ: { flexShrink: 0, height: { default: '36px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s5, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.accent}`, color: color.text1, fontSize: size.sm, fontFamily: 'inherit' },
  railPad: { paddingInline: space.s5 }, left0: { textAlign: 'left' },
  seg: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2px', marginBottom: space.s3 },
  segB: { height: '36px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', paddingInline: space.s2 },
  segOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  wsN: { flexShrink: 0, maxWidth: '62%', color: color.text3, fontSize: size.sm, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  railB: { flexShrink: 0, display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, height: { default: '36px', '@media (max-width: 700px)': '48px' }, paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.bg, ':hover': color.hover }, color: { default: color.text2, '@media (max-width: 700px)': color.text1 }, fontSize: size.md, fontWeight: 500, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' },
  railList: { color: color.accentText },
  railOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.selectedText, fontWeight: 600 },
  railN: { fontSize: size.sm, color: color.text3, fontVariantNumeric: 'tabular-nums' },
  lm: { display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 },
  go: { display: 'flex', alignItems: 'center', gap: space.s4, height: '48px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.md, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  rows: { flexGrow: 1, minHeight: 0, overflowY: 'auto' },
  div: { height: '32px', display: 'flex', alignItems: 'center', paddingInline: space.s5, marginTop: '2px', backgroundColor: color.raised, fontSize: size.sm, fontWeight: 600, color: color.text2 },
  row: { display: 'grid', gridTemplateColumns: '48px minmax(160px,1fr) minmax(160px,1.2fr) minmax(120px,0.8fr) 16px', alignItems: 'center', columnGap: space.s4, width: '100%', minHeight: '64px', marginTop: '2px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  rowDone: { opacity: 0.55 },
  thumb: { width: '48px', height: '48px', backgroundColor: color.raised, overflow: 'hidden' },
  stack: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0 },
  ellip: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
});
