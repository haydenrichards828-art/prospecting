// Open home calls (js/04 viewEnquiry, eMore, elSettings, importSheet; js/65 the dial mode; js/07 inside Calls). Buyer
// enquiry lists from the CRM, one per Dignam listing. The list looks like every other call sheet: Start calling, then a
// row a person. Start calling, or tapping a person, opens the dial mode: name, the big number, notes and five results
// (keys 1 to 5, Coming on the far right); the open home, the invite text and what they asked on the right.

import { toBox } from '../ui/missed';
import * as stylex from '@stylexjs/stylex';
import { In, Area, B, Foot, Bit } from '../next/pop';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, Sheet, SheetRow, useAsk, Results } from '../ui/parts';
import { BarButton, InBar, InFoot, PhonePage, PRow, Tabs } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { isNext } from '../next/look';
import { BuyerCall, BuyerRows } from '../next/Buyers';
import { isDemo, send, toast, type Raw } from '../live';
import { sydToISO, sydInput, later } from '../pipe';
import { smsLink } from '../matches';
import { fmtPh, firstName } from './logic';
import { useCalls, tell, nav, setNav, refreshCalls, type Calls } from './store';
import { pdfPages, buyerReport, isCrmReport, listTitle, listingFor } from '../import/readers';

export const EOUT: Record<string, [string, string]> = { coming: ['Coming', 'win'], maybe: ['Maybe', 'later'], no_answer: ['No answer', 'nothing'], not_coming: ["Can't make it", 'away'], not_looking: ['Not looking now', 'none'], bought: ['Bought elsewhere', 'none'], wrong_number: ['Wrong number', 'none'], do_not_call: ['Do not call', 'bad'] };
const RES: [string, string, string, string][] = ([['coming', 'Coming', 'win', 'check'], ['maybe', 'Maybe', 'later', 'clock'], ['no_answer', 'No answer', 'nothing', 'na'], ['not_coming', "Can't make it", 'away', 'cal'], ['not_looking', 'Not looking', 'bad', 'x']] as [string, string, string, string][]).reverse();
export const ohWhen = (iso?: string | null) => iso ? new Date(iso).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(/:00/, '').replace(' am', 'am').replace(' pm', 'pm') : '';
export const shortAddr = (a: string) => String(a || '').replace(/\s+(Street|Road|Avenue|Drive|Place|Crescent|Parade|Close|Court|Lane|Circuit|Terrace|Way)\b/i, m => ' ' + ({ street: 'St', road: 'Rd', avenue: 'Ave', drive: 'Dr', place: 'Pl', crescent: 'Cres', parade: 'Pde', close: 'Cl', court: 'Ct', lane: 'La', circuit: 'Cct', terrace: 'Tce', way: 'Way' } as Record<string, string>)[m.trim().toLowerCase()]);
// CRM exports glue status junk onto names; show just the person (js/04 eName)
export function eName(c: Raw) { let n = String(c.name || c.email || 'Name unknown').trim(), extra = '';
  const m = n.match(/^\((.+?)\)\s*Person\s*\[\w+\]:\s*(.*)$/i); if (m) { n = m[1]; extra = m[2].split(/\s+(Residential|Currently|Owner|\d{1,2}\s\w{3}\s\d{4})/)[0].trim(); }
  n = n.replace(/\s+Status:.*$/i, '').replace(/\s*\[\w+\]:.*$/, '').trim() || 'Name unknown'; return { name: n, extra: extra.slice(0, 40) }; }
const enq = (c: Raw) => c.enquired_on ? 'Enquired ' + new Date(c.enquired_on + 'T00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '';
const ini = (n: string) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const telOf = (p: string) => String(p || '').replace(/[^\d+]/g, '');

// Dignam listings, for linking an import to a home (set by the app)
export const known: { listings: Raw[] } = { listings: [] };
// ---- data: one list's people, kept while the app is open; demo is the current app's made up list ----
const D: { rows: Record<number, Raw[]>; demoEl?: Raw[] } = { rows: {} };
function demoBase() { if (!D.demoEl) { D.demoEl = [{ id: 1, listing_id: 11, title: '14 Hill View Cl', address: '14 Hill View Cl', suburb: 'Tarrawanna', open_at: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 11) + '00:00:00Z', archived: false }];
  D.rows[1] = ['Priya Shah', 'Tom Walsh', 'Kate Nguyen', 'Ben Carter', 'Lucy Moore', 'Sam Patel'].map((n, i) => ({ id: i + 1, list_id: 1, name: n, phone: '04' + (12345670 + i * 1111), email: null, enquired_on: `2026-11-${10 + i}`, crm_note: i === 0 ? 'Bought: 3/8 Lawrence Hargrave Dr, Austinmer · settled 2 Dec 2026\n3 Dec 2026: No Answer (Marlowe Richards)\n12 Nov 2026: Loved the deck, wants a second look (MF)\nWith: Dev Shah (spouse) · 0412 555 018 · dev@example.com\nWants: Buy House in Thirroul $1,200,000 to $1,400,000 Bed: 3+ | Bath: 2+ | Park: 1+; Buy Unit in Thirroul $844,200 to $1,031,800\nLives: 3/8 Lawrence Hargrave Dr, Austinmer, 2515\nAgent: Max Fairnie\nClasses: Buyer, Owner' : i % 2 ? 'Asked about strata levies' : 'Wants the contract', outcome: null, attempts: 0, note: null, lead_id: null, dnc: false })); } }
const counts = (l: Raw) => { const r = D.rows[l.id]; if (!r) return l; return { ...l, total: r.length, done: r.filter(c => c.outcome && c.outcome !== 'no_answer').length, coming: r.filter(c => c.outcome === 'coming').length, maybe: r.filter(c => c.outcome === 'maybe').length }; };
export function demoElists(c: Calls) { if (!isDemo()) return; demoBase(); if (!c.el.length || c.el.length !== D.demoEl!.length || c.el.some(x => !D.demoEl!.some(y => y.id === x.id))) { c.el = D.demoEl!.map(counts); } }
export async function loadElist(id: number, force = false) { if (D.rows[id] && !force) return D.rows[id]; if (isDemo()) { demoBase(); return D.rows[id] || []; }
  const r = await send('elist', { id }); D.rows[id] = r.rows || []; return D.rows[id]; }
function recount(c: Calls, id: number) { const i = c.el.findIndex(x => x.id === id); if (i >= 0) c.el[i] = counts(c.el[i]); tell(); }
// a result shows at once and goes to the server 7 seconds later, so Undo puts it back (js/36 eSet)
export function eSet(c: Calls, listId: number, id: number, outcome: string | null, note?: string) { const row = (D.rows[listId] || []).find(x => x.id === id); if (!row) return;
  const prev = { ...row }; row.outcome = outcome; if (outcome) row.attempts = (row.attempts || 0) + 1; if (typeof note === 'string') row.note = note; recount(c, listId);
  later(outcome ? `${firstName(row.name)}: ${EOUT[outcome][0]}` : 'Cleared', async keep => { if (isDemo()) return;
      try { await send('econtact', { id, outcome, note }, keep); if (outcome === 'do_not_call') { row.dnc = true; tell(); } } catch (e) { Object.assign(row, prev); recount(c, listId); toast("Couldn't save that. " + (e as Error).message); } },
    () => { Object.keys(row).forEach(k => delete row[k]); Object.assign(row, prev); recount(c, listId); }); }
const queueOf = (rows: Raw[]) => { const open = (x: Raw) => !x.dnc && !!x.phone && (!x.outcome || x.outcome === 'no_answer'); return rows.filter(x => open(x) && !x.outcome).concat(rows.filter(x => open(x) && x.outcome === 'no_answer')); };
// the list's address as it should read: a Mac file name saves 7/24 as 7:24, so lists made before HAY-134 still say 7:24 (HAY-136)
export const elAddr = (l: Raw, full = true) => String((l.address ? (full && l.suburb ? `${l.address}, ${l.suburb}` : l.address) : l.title) || '').replace(/^(\s*\d+[a-z]?):(\d+[a-z]?\s)/i, '$1/$2');
const invite = (l: Raw, x: Raw) => { const a = elAddr(l, false) || 'the property'; return `Hi ${firstName(x.name)}, it's Marlowe from Dignam. Thanks for your enquiry on ${a}.${l.open_at ? ` We're open ${ohWhen(l.open_at)}, would you like to come through?` : ''}`; };

function useRows(id: number) { const [rows, setRows] = useState<Raw[] | null>(D.rows[id] || null), c = useCalls();
  useEffect(() => { let gone = false; loadElist(id).then(r => { if (!gone) { setRows([...r]); recount(c, id); } }).catch(e => toast((e as Error).message)); return () => { gone = true; }; }, [id]);   // eslint-disable-line react-hooks/exhaustive-deps
  return rows ? D.rows[id] : null; }

// the list, in the call list's main area
export function ElistPane({ c, id, s0 }: { c: Calls; id: number; s0: Raw }) {
  const rows = useRows(id), narrow = useNarrow(), [more, setMore] = useState<number | null>(null), [opt, setOpt] = useState(false), l = c.el.find(x => x.id === id) || {};
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Enter' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test((document.activeElement as HTMLElement)?.tagName || '') && !document.querySelector('[role=dialog]:not(.toast)')) { const q = queueOf(D.rows[id] || []); if (q.length) { e.preventDefault(); setNav({ ohd: q[0].id }); } } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const start = () => { const q = queueOf(D.rows[id] || []); if (q.length) setNav({ ohd: q[0].id }); else toast('Everyone has been called'); };
  useEffect(() => { const g = () => setOpt(true); addEventListener('v2startcalls', start); addEventListener('v2listsettings', g); return () => { removeEventListener('v2startcalls', start); removeEventListener('v2listsettings', g); }; });   // the new screens' top bar
  if (!rows) return <div {...stylex.props(s0.lm)}><span {...stylex.props(s.note)}>Loading</span></div>;
  const q = queueOf(rows);
  if (isNext()) return <><BuyerRows rows={rows} left={q.length} start={start} />{opt && <ElSettings c={c} l={l} onClose={() => setOpt(false)} />}</>;
  // phones (24 Dec): this is inside the list's own page, so the settings go in its bar and Call in its foot
  if (narrow) return <>
    <InBar><BarButton icon="more" label="List settings" onClick={() => setOpt(true)} /></InBar>
    <InFoot>{q.length > 0 && <div {...stylex.props(s0.goN)}><button {...stylex.props(s0.go, s0.goB)} onClick={() => setNav({ ohd: q[0].id })}><Icon name="phone" px={18} /><b>Call {q.length} {q.length === 1 ? 'person' : 'people'}</b></button></div>}</InFoot>
    {rows.map(x => { const nm = eName(x), last = x.dnc ? ['Do not call', 'bad'] : EOUT[x.outcome];
      return <PRow key={x.id} name={nm.name} done={!!x.outcome && x.outcome !== 'no_answer'} right={last ? <span {...stylex.props(s[(last[1] + 'T') as 'winT'])}>{last[0]}</span> : enq(x).replace('Enquired ', '')} sub={x.crm_note ? x.crm_note.split('\n')[0] : x.note || (x.phone ? fmtPh(x.phone) : 'No phone')} end={x.lead_id ? <span>Lead</span> : undefined} onClick={() => setNav({ ohd: x.id })} />; })}
    {!rows.length && <p {...stylex.props(s.note)}>Nobody on this list</p>}
    {nav.ohd != null && <OhDial c={c} />}
    {opt && <ElSettings c={c} l={l} onClose={() => setOpt(false)} />}</>;
  return <div {...stylex.props(s0.lm)}>
    {/* the open home's time, more enquiries and finished moved here from the dial (HAY-136) */}
    <div {...stylex.props(s.goRow)}><button {...stylex.props(s0.go, s0.grow)} disabled={!q.length} onClick={() => setNav({ ohd: q[0].id })}><Icon name="phone" px={16} /><b {...stylex.props(s0.grow, s0.left0)}>{q.length ? 'Start calling' : 'Everyone has been called'}</b><span>{q.length} left</span></button>
      <button {...stylex.props(s.opt)} onClick={() => setOpt(true)} aria-label="List settings" data-tip="List settings"><Icon name="more" px={16} /></button></div>
    <div {...stylex.props(s0.rows)} aria-label="Open home call list">{rows.length ? rows.map(x => { const nm = eName(x), o = EOUT[x.outcome], last = x.dnc ? ['Do not call', 'bad'] : o;
      return <button key={x.id} {...stylex.props(s0.row, !!x.outcome && x.outcome !== 'no_answer' && s0.rowDone)} onClick={() => setNav({ ohd: x.id })} data-tip={x.name || ''}>
        <span {...stylex.props(s0.thumb, s.ini)}>{ini(nm.name)}</span>
        <span {...stylex.props(s0.stack)}><b {...stylex.props(s0.ellip)}>{nm.name}{x.lead_id ? <span {...stylex.props(s.tag)}>Lead</span> : null}</b><span {...stylex.props(s0.dim, s0.ellip)}>{[x.phone ? fmtPh(x.phone) : 'No phone', nm.extra].filter(Boolean).join(' · ')}</span></span>
        <span {...stylex.props(s0.stack)}><b {...stylex.props(s0.ellip)}>{x.crm_note || x.note || 'Enquired on this home'}</b><span {...stylex.props(s0.dim, s0.ellip)}>{[enq(x), x.attempts > 1 ? x.attempts + ' tries' : ''].filter(Boolean).join(' · ')}</span></span>
        <span {...stylex.props(s0.stack)}>{last && <><b {...stylex.props(s0.ellip, s[(last[1] + 'T') as 'winT'])}>{last[0]}</b><span {...stylex.props(s0.dim)}>{x.attempts ? x.attempts + (x.attempts === 1 ? ' call' : ' calls') : ''}</span></>}</span>
        <span {...stylex.props(s0.dim)}><Icon name="chev" /></span></button>; }) : <p {...stylex.props(s.note)}>Nobody on this list</p>}</div>
    {more != null && <EMore c={c} listId={id} id={more} onClose={() => setMore(null)} />}
    {opt && <ElSettings c={c} l={l} onClose={() => setOpt(false)} />}
  </div>;
}

// the dial mode, in place of the call screen
export function OhDial({ c }: { c: Calls }) {
  const id = nav.elist!, narrow = useNarrow(), l = c.el.find(x => x.id === id) || {}, rows = useRows(id), [more, setMore] = useState(false), [dots, setDots] = useState<HTMLElement | null>(null), [pane, setPane] = useState<'call' | 'notes' | 'text'>('call'), noteRef = useRef<HTMLTextAreaElement>(null);
  const x = rows?.find(r => r.id === nav.ohd);
  const q = rows ? queueOf(rows) : [], pos = x ? q.findIndex(r => r.id === x.id) : -1;
  const nextAfter = (cid: number) => { const qq = q.filter(r => r.id !== cid), all = rows || [], i = all.findIndex(r => r.id === cid); return (qq.find(r => all.indexOf(r) > i && !r.outcome) || qq.find(r => !r.outcome) || qq[0] || {}).id || null; };
  const act = (o: string) => { if (!x) return; const nx = nextAfter(x.id); eSet(c, id, x.id, o, noteRef.current?.value); setNav({ ohd: nx }); if (!nx) setTimeout(() => toast('That was the last one on the list'), 300); };
  const skip = () => { if (!x) return; setNav({ ohd: nextAfter(x.id) || x.id }); };
  const exit = () => setNav({ ohd: null });
  // rang someone and moved on without a result: the same message as the call screen (store.ts unlogged)
  const rang = useRef<number | null>(null);
  useEffect(() => { const f = (e: MouseEvent) => { if ((e.target as Element).closest?.('a[data-dial]')) rang.current = nav.ohd; }; document.addEventListener('click', f, true); return () => document.removeEventListener('click', f, true); }, []);
  useEffect(() => { const id0 = rang.current; if (id0 == null || id0 === nav.ohd) return; rang.current = null; const was = rows?.find(r => r.id === id0); if (was && !was.outcome) toast(`No result for ${eName(was).name}`, { label: 'Log it', run: () => setNav({ elist: id, ohd: id0 }) }); }, [nav.ohd]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (document.querySelector('[role=dialog]:not(.toast),[role=menu]')) return; const t = e.target as HTMLElement; if (t && /^(TEXTAREA|INPUT|SELECT)$/.test(t.tagName)) { if (e.key === 'Escape') t.blur(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return; const key = e.key.toLowerCase(), i = '12345'.indexOf(key);
      if (i >= 0) { e.preventDefault(); return act(RES[i][0]); } if (key === 's') { e.preventDefault(); return skip(); } if (key === 'm') { e.preventDefault(); return isNext() ? setDots(document.querySelector<HTMLElement>('.n-q[data-dots]')) : setMore(true); }
      if (key === 'c') { const a = document.querySelector<HTMLAnchorElement>('a[data-dial]'); if (a) { e.preventDefault(); a.click(); } return; } if (key === 'escape') { e.preventDefault(); exit(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  useEffect(() => { if (rows && !x) setNav({ ohd: null }); });
  useEffect(() => { setPane('call'); }, [nav.ohd]);
  if (!rows || !x) return null;
  const nm = eName(x), o = EOUT[x.outcome], addr = elAddr(l) || 'Open home', txt = invite(l, x), can = x.phone && !x.dnc;
  if (isNext()) return <BuyerCall x={x} l={l} rows={rows} txt={txt} results={RES} noteRef={noteRef} act={act} skip={skip} set={v => eSet(c, id, x.id, v, noteRef.current?.value)} lead={() => makeLead(x)} dots={dots} setDots={setDots} />;
  // phones (25 Dec): the computer's panels one at a time, the same bar as a call
  if (narrow) { const at = pane === 'notes' && !x.crm_note ? 'call' : pane;
    return <PhonePage label={nm.name} title={<span {...stylex.props(s.countN)}>{pos >= 0 ? `${pos + 1} of ${q.length}` : `${q.length} left`}</span>} onBack={exit} line={false} still actions={<BarButton icon="more" label="More" onClick={() => setMore(true)} />}>
    <div key={x.id} {...stylex.props(s.phN)}>
      <div data-kb-hide="" {...stylex.props(s.topN)}><h1 {...stylex.props(s.nameN)}>{nm.name}</h1>
        <p {...stylex.props(s.subN)}>{[nm.extra, enq(x), x.attempts ? x.attempts + (x.attempts === 1 ? ' call' : ' calls') : '', o ? o[0] : ''].filter(Boolean).join(' · ')}</p></div>
      <div data-kb-hide=""><Tabs label="This person" at={at} onPick={setPane} items={[{ v: 'call', label: 'Call' }, ...(x.crm_note ? [{ v: 'notes', label: 'Notes' }] : []), { v: 'text', label: 'Invite text' }] as { v: 'call' | 'notes' | 'text'; label: string }[]} /></div>
      {at === 'call' ? <div {...stylex.props(s.paneN)}>
        <div data-kb-hide="" {...stylex.props(s.homeN)}><i {...stylex.props(s.homeI)}><Icon name="house" px={16} /></i><span {...stylex.props(s.grow)}><b {...stylex.props(s.homeA)}>{addr}</b>{l.open_at && <span {...stylex.props(s.dim)}>Open {ohWhen(l.open_at)}</span>}</span></div>
        <textarea ref={noteRef} {...stylex.props(s.noteP)} placeholder="Notes" aria-label="Notes" defaultValue={x.note || ''} onChange={e => { x.note = e.target.value; }} onBlur={e => { if (!isDemo()) send('econtact', { id: x.id, outcome: x.outcome || null, note: e.target.value }).catch(() => {}); }} />
        <Results alone tall items={RES.map(([k, label, tone, icon]) => ({ label, kind: tone === 'away' ? 'none' : tone as 'win', icon, on: () => act(k) }))} />
        <div data-kb-hide="" data-callfoot="" {...stylex.props(s.tailN)}>{can && <a {...stylex.props(s.sideN)} href={smsLink(x.phone, txt)} aria-label="Text them the invite"><Icon name="msg" px={18} /><span>Text</span></a>}
          {can ? <a data-dial {...stylex.props(s.numN)} href={'tel:' + telOf(x.phone)}><Icon name="phone" px={18} />{fmtPh(x.phone)}</a> : <div {...stylex.props(s.numN, s.numOff)} aria-disabled="true">{x.dnc ? 'Do not call' : 'No phone'}</div>}
          <button {...stylex.props(s.sideN)} aria-label="Skip" onClick={skip}><Icon name="skip" px={18} /><span>Skip</span></button></div></div>
        : <div {...stylex.props(s.paneN)}>{at === 'notes' ? <CrmNote t={x.crm_note} /> : <div {...stylex.props(s.card)}><p {...stylex.props(s.tx)}>{txt}</p>
          <div {...stylex.props(s.pair)}><button {...stylex.props(s.btn, s.btnP)} onClick={() => navigator.clipboard?.writeText(txt).then(() => toast('Invite copied'), () => toast("Couldn't copy"))}>Copy</button>{can && <a {...stylex.props(s.btn, s.blue, s.btnP)} href={smsLink(x.phone, txt)}><Icon name="send" />Text it</a>}</div></div>}</div>}
    </div>
    {more && <EMore c={c} listId={id} id={x.id} onClose={() => setMore(false)} />}</PhonePage>; }
  return <div {...stylex.props(s.oh)}>
    <section {...stylex.props(s.l)}>
      <div {...stylex.props(s.t)}><Back onClick={exit} label="Back to the list">{pos >= 0 ? `${pos + 1} of ${q.length}` : `${q.length} left`}</Back></div>
      <div><h1 {...stylex.props(s.name)} data-tip={x.name || ''}>{nm.name}</h1><p {...stylex.props(s.sub)}>{[nm.extra, enq(x), x.attempts ? x.attempts + (x.attempts === 1 ? ' call so far' : ' calls so far') : '', o ? 'Last: ' + o[0] : ''].filter(Boolean).join(' · ')}</p></div>
      {can ? <a data-dial {...stylex.props(s.num)} href={'tel:' + telOf(x.phone)}><Icon name="phone" px={16} /><span {...stylex.props(s.grow)}>{fmtPh(x.phone)}</span><span {...stylex.props(s.key)}>C</span></a>
        : <div {...stylex.props(s.num, s.numOff)} aria-disabled="true"><Icon name="phone" px={16} /><span>{x.dnc ? 'Do not call' : 'No phone'}</span></div>}
      <textarea key={x.id} ref={noteRef} {...stylex.props(s.note2)} placeholder="Notes" aria-label="Notes" defaultValue={x.note || ''} onChange={e => { x.note = e.target.value; }} onBlur={e => { if (!isDemo()) send('econtact', { id: x.id, outcome: x.outcome || null, note: e.target.value }).catch(() => {}); }} />
      <div {...stylex.props(s.bar)}>{RES.map(([k, t, tone, ic], i) => <button key={k} {...stylex.props(s.res, s[(tone + 'B') as 'winB'])} aria-pressed={x.outcome === k || undefined} onClick={() => act(k)}><Icon name={ic} px={16} /><span>{t}</span><span {...stylex.props(s.k)}>{i + 1}</span></button>)}</div>
      <div {...stylex.props(s.ends)}><button {...stylex.props(s.end)} onClick={skip} aria-label="Skip" data-tip="Skip"><Icon name="skip" px={16} />Skip<span {...stylex.props(s.k)}>S</span></button><button {...stylex.props(s.end)} onClick={() => setMore(true)} aria-label="More" data-tip="More"><Icon name="more" px={16} />More<span {...stylex.props(s.k)}>M</span></button></div>
    </section>
    <section {...stylex.props(s.r)}>
      {/* HAY-136: just the address; the label, the time line, the counts and Set the time are gone */}
      <div {...stylex.props(s.card)}><b {...stylex.props(s.ad)}>{addr}</b>{l.open_at && <p {...stylex.props(s.wh)}>Open {ohWhen(l.open_at)}</p>}</div>
      <div {...stylex.props(s.card)}><span {...stylex.props(s.lab)}><i {...stylex.props(s.labT, s.accentB)}><Icon name="msg" px={14} /></i>Invite text</span><p {...stylex.props(s.tx)}>{txt}</p>
        <div {...stylex.props(s.pair)}>{can && <a {...stylex.props(s.btn, s.blue)} href={smsLink(x.phone, txt)}><Icon name="send" />Text it</a>}<button {...stylex.props(s.btn)} onClick={() => navigator.clipboard?.writeText(txt).then(() => toast('Invite copied'), () => toast("Couldn't copy"))}>Copy</button></div></div>
      {x.crm_note && <CrmNote t={x.crm_note} />}
    </section>
    {more && <EMore c={c} listId={id} id={x.id} onClose={() => setMore(false)} />}
  </div>;
}

// the CRM card, one line each (HAY-134): "Bought: 7/24 Cochrane Road" shows Bought on the left, the rest beside it.
// Dated notes show the date on the left and who wrote it on the right; Wants is its own list, one row a requirement
// with the price, beds, baths and parking in columns (HAY-135: the notes were hard to read)
const MON = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec';
const short$ = (v: string) => { const n = Number(v.replace(/[$,]/g, '')); return !n || n < 1e4 ? v : '$' + (n >= 1e6 ? Math.round(n / 1e4) / 100 + 'm' : Math.round(n / 1e3) + 'k'); };
export type Want = { what: string; where: string; price: string; bed: string; bath: string; car: string };
export function readCrmNote(t: string) {
  const lines: { k: string; t: string; by: string }[] = [], wants: Want[] = [];
  for (const raw of String(t || '').split('\n')) { const b = raw.trim(); if (!b) continue;
    const d = b.match(new RegExp(`^(\\d{1,2}) (${MON}) (\\d{4}):\\s*(.*)$`));
    if (d) { const by = (d[4].match(/\s*\(([A-Z]{1,3}|[A-Z][a-z'-]+(?: [A-Z][a-z'-]+)+)\)\s*$/) || [])[1] || '';
      lines.push({ k: `${d[1]} ${d[2]} ${d[3].slice(2)}`, t: (by ? d[4].slice(0, d[4].lastIndexOf('(')) : d[4]).trim(), by }); continue; }
    const w = b.match(/^Wants:\s*(.*)$/);
    if (w) { for (const r of w[1].split(/\s*;\s*/).filter(Boolean)) {
        const pr = [...r.matchAll(/\$[\d,.]+[mk]?/g)].map(m => short$(m[0])), n = (k: string) => (r.match(new RegExp(k + ':\\s*(\\d+\\+?)', 'i')) || [])[1] || '';
        const head = r.split(/\s*\$|\s+Bed:|\s+Bath:|\s+Park:|\s+Car:|\s*\|/)[0].trim(), m = head.match(/^(.*?)\s+in\s+(.+)$/);
        wants.push({ what: (m ? m[1] : head).replace(/^Buy\s+/, ''), where: m ? m[2] : '', price: pr.join(' to '), bed: n('Bed'), bath: n('Bath'), car: n('Park') || n('Car') }); }
      continue; }
    const m = b.match(/^([^:]{1,24}):\s+(.*)$/) || b.match(/^(Bought|Also)\s+(.*)$/);
    lines.push(m ? { k: m[1], t: m[2], by: '' } : { k: '', t: b, by: '' });
  }
  return { lines, wants };
}
const NoteRows = ({ n }: { n: ReturnType<typeof readCrmNote> }) => <div {...stylex.props(s.nl)}>{n.lines.map((o, i) => <div key={i} {...stylex.props(s.nr)}><span {...stylex.props(s.nk)}>{o.k}</span><span {...stylex.props(s.nv)}>{o.t}</span>{o.by && <span {...stylex.props(s.nb)} data-tip={o.by}>{/\s/.test(o.by) ? ini(o.by) : o.by}</span>}</div>)}</div>;
const WantRows = ({ n }: { n: ReturnType<typeof readCrmNote> }) => <div {...stylex.props(s.nl)}>{n.wants.map((w, i) => <div key={i} {...stylex.props(s.nr, s.nrW)}>
  <span {...stylex.props(s.nv, s.nvW)}><b>{w.what}</b>{w.where && <span {...stylex.props(s.nw)}> {w.where}</span>}</span>
  <span {...stylex.props(s.nx)}><b {...stylex.props(s.np)}>{w.price}</b>
    <span {...stylex.props(s.nfs)}>{([['bed', w.bed], ['bath', w.bath], ['car', w.car]] as [string, string][]).map(([ic, v]) => <span key={ic} {...stylex.props(s.nf, !v && s.nfE)}>{v && <><Icon name={ic} px={14} />{v}</>}</span>)}</span></span>
</div>)}</div>;
// in the dial: Notes then Wants, each with its heading; in More (bare): the rows only
function CrmNote({ t, bare }: { t: string; bare?: boolean }) {
  const n = readCrmNote(t);
  if (bare) return <><NoteRows n={n} />{n.wants.length > 0 && <WantRows n={n} />}</>;
  return <>
    {n.lines.length > 0 && <div {...stylex.props(s.card)}><span {...stylex.props(s.lab)}><i {...stylex.props(s.labT, s.laterB, s.labLater)}><Icon name="tag" px={14} /></i>Notes</span><NoteRows n={n} /></div>}
    {n.wants.length > 0 && <div {...stylex.props(s.card)}><span {...stylex.props(s.lab)}><i {...stylex.props(s.labT, s.leadB, s.labLead)}><Icon name="search" px={14} /></i>Wants</span><WantRows n={n} /></div>}
  </>;
}

async function makeLead(x: Raw) { try { const r = isDemo() ? { lead_id: 4 } : await send('econtact_lead', { id: x.id }); x.lead_id = r.lead_id; tell(); dispatchEvent(new CustomEvent('v2lead', { detail: r.lead_id })); } catch (e) { toast((e as Error).message); } }
// More for one person (js/04 eMore)
function EMore({ c, listId, id, onClose }: { c: Calls; listId: number; id: number; onClose: () => void }) {
  const x = (D.rows[listId] || []).find(r => r.id === id); const l = c.el.find(y => y.id === listId) || {};
  if (!x) return null;
  const lead = async () => { onClose(); try { const r = isDemo() ? { lead_id: 4 } : await send('econtact_lead', { id }); x.lead_id = r.lead_id; tell(); dispatchEvent(new CustomEvent('v2lead', { detail: r.lead_id })); } catch (e) { toast((e as Error).message); } };
  const set = (o: string | null) => { onClose(); eSet(c, listId, id, o); };
  return <Sheet title={eName(x).name} onClose={onClose}>
    {x.crm_note && <Bit c="np-n" {...stylex.props(s.hint)}><CrmNote t={x.crm_note} bare /></Bit>}
    {x.phone && !x.dnc && <a {...stylex.props(s.rowA)} href={smsLink(x.phone, invite(l, x))}><SheetRow icon="msg" tone="accent" title="Text an invite" chev onClick={() => {}} /></a>}
    <SheetRow icon="users" tone="lead" title={x.lead_id ? 'Open buyer lead' : 'Make a buyer lead'} chev onClick={lead} />
    {['not_coming', 'not_looking', 'bought', 'wrong_number'].map(k => <SheetRow key={k} icon={x.outcome === k ? 'check' : 'x'} tone="plain" title={EOUT[k][0]} onClick={() => set(k)} />)}
    {x.outcome && <SheetRow icon="back" tone="plain" title="Clear the result" onClick={() => set(null)} />}
    <Area {...stylex.props(s.note3)} placeholder="Notes" aria-label="Notes" defaultValue={x.note || ''} onBlur={e => eSet(c, listId, id, x.outcome || null, e.target.value)} />
    <SheetRow icon="ban" tone="bad" title="Do not call" onClick={() => set('do_not_call')} />
  </Sheet>;
}

// the open home's time, more enquiries, finished (js/04 elSettings)
export function ElSettings({ c, l, onClose }: { c: Calls; l: Raw; onClose: () => void }) {
  const [v, setV] = useState(l.open_at ? sydInput(new Date(l.open_at)) : ''), [imp, setImp] = useState(false);
  const save = async (p: Raw, msg?: string) => { try { if (!isDemo()) await send('elist_set', { id: l.id, ...p }); } catch (e) { return toast((e as Error).message); }
    const i = c.el.findIndex(x => x.id === l.id); if (i >= 0) c.el[i] = { ...c.el[i], ...p }; if (D.demoEl) { const d = D.demoEl.find(x => x.id === l.id); if (d) Object.assign(d, p); } tell(); onClose(); if (msg) toast(msg); refreshCalls(); };
  if (imp) return <ImportSheet c={c} listId={l.id} onClose={onClose} />;
  return <Sheet title="Open home" onClose={onClose}>
    <In type="datetime-local" {...stylex.props(s.in)} aria-label="Open home day and time" value={v} onChange={e => setV(e.target.value)} />
    <Foot only cancel={onClose}><B k="go" {...stylex.props(s.btn, s.blue)} onClick={() => save({ open_at: v ? sydToISO(v) : null }, 'Saved')}>Save time</B></Foot>
    <SheetRow icon="plus" tone="later" title="Add more enquiries" chev onClick={() => setImp(true)} />
    <SheetRow icon={l.archived ? 'back' : 'check'} tone="plain" title={l.archived ? 'Move back to current' : 'Finished with this list'} chev onClick={() => { save({ archived: !l.archived }); if (!l.archived) setNav({ elist: null, ohd: null }); }} />
  </Sheet>;
}

// ---- import enquiries: a CSV, Excel or PDF export from the CRM, or rows copied straight off the screen ----
export function parseCSV(text: string) { const rows: string[][] = []; let row: string[] = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (ch === '"') q = false; else f += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); } return rows.filter(r => r.some(x => x.trim())); }
function impDate(v: string) { v = String(v || '').trim(); let m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return `${y}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`; }
  m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; const d = new Date(v); return isNaN(+d) ? '' : d.toISOString().slice(0, 10); }
function impRows(rows: unknown[][]): { out: Raw[]; msg: string } {
  const hi = rows.findIndex(r => r.some(c => /name|mobile|phone|email/i.test(String(c)))); if (hi < 0) return { out: [], msg: 'No heading row found. Include the column headings (Name, Mobile, Email).' };
  const h = rows[hi].map(c => String(c).trim().toLowerCase()), col = (...res: RegExp[]) => { for (const re of res) { const i = h.findIndex(x => re.test(x)); if (i >= 0) return i; } return -1; };
  const iFirst = col(/^first ?name$|^given/), iLast = col(/^last ?name$|^surname$|^family/), iName = col(/^(full ?)?name$|^contact( name)?$|^buyer$|^enquirer|^person/),
    iMob = col(/mobile|^cell/), iPh = col(/^phone$|phone ?number|^home ?phone|^work ?phone|^contact ?number|phone/), iEm = col(/e-?mail/),
    iDate = col(/enquir\w* ?date|^date|created|received|^when/), iNote = col(/message|comment|note|enquiry$|^enquiry ?text|^details/);
  const v = (r: unknown[], i: number) => i >= 0 ? String(r[i] ?? '').trim() : '';
  const out = rows.slice(hi + 1).map(r => { const nm = [v(r, iFirst), v(r, iLast)].filter(Boolean).join(' ') || v(r, iName), ph = [v(r, iMob), v(r, iPh)].find(x => x.replace(/\D/g, '').length >= 8) || '';
    return { name: nm, phone: ph, email: v(r, iEm), enquired_on: impDate(v(r, iDate)), note: v(r, iNote) }; }).filter(x => x.phone.replace(/\D/g, '').length >= 8);
  return { out, msg: out.length ? `${out.length} people found${out[0] ? `. First one reads as ${out[0].name || 'no name'}${out[0].phone ? ', ' + out[0].phone : ''}` : ''}${iMob < 0 && iPh < 0 ? '. No phone column found' : ''}` : 'No people found under the headings' }; }
export async function pdfRows(f: File) {
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs', pdfjs: Raw = await import(/* @vite-ignore */ PDFJS);
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, lines: { y: number; items: { s: string; x: number; y: number; w: number }[] }[] = [];
  for (let p = 1; p <= doc.numPages; p++) { const tc = await (await doc.getPage(p)).getTextContent();
    const its = (tc.items as Raw[]).filter(i => i.str && i.str.trim()).map(i => ({ s: i.str.trim(), x: i.transform[4], y: i.transform[5], w: i.width || 0 })).sort((a, b) => b.y - a.y || a.x - b.x);
    let cur: typeof lines[number] | null = null; for (const it of its) { if (!cur || Math.abs(cur.y - it.y) > 3) { cur = { y: it.y, items: [] }; lines.push(cur); } cur.items.push(it); } }
  lines.forEach(l => l.items.sort((a, b) => a.x - b.x));
  const isHead = (l: typeof lines[number]) => { const t = l.items.map(i => i.s.toLowerCase()).join(' '); return /name/.test(t) && /mobile|phone|email/.test(t); };
  const hi = lines.findIndex(isHead);
  if (hi >= 0) { const heads: { s: string; x: number; w: number }[] = []; for (const it of lines[hi].items) { const h = heads[heads.length - 1]; if (h && it.x - (h.x + h.w) < 8) { h.s += ' ' + it.s; h.w = it.x + it.w - h.x; } else heads.push({ ...it }); }
    const rows: string[][] = [heads.map(h => h.s)];
    for (const l of lines.slice(hi + 1)) { if (isHead(l)) continue; const r: string[][] = heads.map(() => []); for (const it of l.items) { let k = 0; heads.forEach((h, j) => { if (it.x >= h.x - 6) k = j; }); r[k].push(it.s); }
      const cells = r.map(c => c.join(' ')); if (!cells[0] && rows.length > 1 && !/\d{6}/.test(cells.join(''))) { const prev = rows[rows.length - 1]; cells.forEach((c, j) => { if (c) prev[j] = (prev[j] ? prev[j] + ' ' : '') + c; }); continue; } rows.push(cells); }
    return rows; }
  const out = [['Name', 'Mobile', 'Email']];
  for (const l of lines) { const t = l.items.map(i => i.s).join(' '); const ph = (t.match(/(\+?61\s?|0)4[\d ]{8,11}\d/) || t.match(/\(?0[2-8]\)?[\d ]{8,10}\d/) || [''])[0], em = (t.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0];
    if (!ph && !em) continue; out.push([t.replace(ph, '').replace(em, '').replace(/\s{2,}/g, ' ').trim(), ph.trim(), em]); }
  return out; }
// send buyers to an open home call list (elist_import); in the demo the list is made here. Buyers marked Do Not Call in
// the CRM have their numbers blocked first (import kind dncr), so the list shows them as Do not call (HAY-131).
export async function elistImport(body: { list_id: number | null; listing_id: number | null; title: string; open_at: string | null; rows: Raw[] }): Promise<Raw> {
  const dnc = [...new Set(body.rows.filter(x => x.dnc).flatMap(x => x.phones || [x.phone]).filter(Boolean))] as string[];
  const rows = body.rows.map(x => ({ name: x.name, phone: x.phone, email: x.email, enquired_on: x.enquired_on, note: x.note }));
  if (isDemo()) { demoBase(); let nid = body.list_id; if (!nid) { nid = D.demoEl!.length + 1; D.demoEl!.push({ id: nid, listing_id: body.listing_id, title: body.title, address: body.title, suburb: '', open_at: body.open_at, archived: false }); D.rows[nid] = []; }
    body.rows.forEach((x, i) => D.rows[nid!].push({ id: Date.now() + i + Math.random(), list_id: nid, ...rows[i], crm_note: x.note, outcome: null, attempts: 0, lead_id: null, dnc: !!x.dnc }));
    return { list_id: nid, added: rows.length, merged: 0, skipped: 0 }; }
  for (let i = 0; i < dnc.length; i += 500) await send('import', { kind: 'dncr', rows: dnc.slice(i, i + 500).map(p => ({ phone: p, registered: true })) });
  const r = await send('elist_import', { ...body, rows }); delete D.rows[r.list_id]; return r; }
export function ImportSheet({ c, listId, onClose }: { c: Calls; listId?: number; onClose: () => void }) {
  const [addr, setAddr] = useState(''), [lid, setLid] = useState<number | null>(null), [open, setOpen] = useState(''), [fname, setFname] = useState(''), [paste, setPaste] = useState(''), [res, setRes] = useState<{ out: Raw[]; msg: string } | null>(null), [busy, setBusy] = useState(false), bought = useRef<Raw[]>([]);
  const listings: Raw[] = known.listings, full = (t: Raw) => [t.address, t.suburb].filter(Boolean).join(', ');
  const hits = !addr.trim() || lid ? [] : listings.filter(t => full(t).toLowerCase().includes(addr.trim().toLowerCase())).slice(0, 5);
  const typed = (v: string) => { setAddr(v); const q = v.trim().toLowerCase(); setLid(listings.find(t => full(t).toLowerCase() === q || String(t.address || '').toLowerCase() === q)?.id || listingFor(v, listings)?.id || null); };
  const file = async (f?: File) => { if (!f) return; bought.current = []; setFname(f.name); setRes({ out: [], msg: 'Reading…' });
    try { let rows: unknown[][];
      if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs', pj: Raw = await import(/* @vite-ignore */ PDFJS);
        pj.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
        const pg = await pdfPages(pj, new Uint8Array(await f.arrayBuffer()), null), b = isCrmReport(pg.text) ? buyerReport(pg.pages) : null;
        if (b && b.rows.length) { bought.current = b.houses; if (!listId && !addr.trim()) typed(listTitle(f.name)); const dn = b.rows.filter((x: Raw) => x.dnc).length;
          return setRes({ out: b.rows, msg: `${b.rows.length} buyers, ${b.rows.filter((x: Raw) => x.phone).length} with a number${dn ? `, ${dn} Do Not Call` : ''}` }); }
        rows = await pdfRows(f); }
      else if (/\.xlsx?$/i.test(f.name)) { const XLSX = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs', X: Raw = await import(/* @vite-ignore */ XLSX); const wb = X.read(await f.arrayBuffer(), { cellDates: true }); rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }); }
      else rows = parseCSV(await f.text());
      setRes(impRows(rows)); } catch (e) { setRes({ out: [], msg: "Couldn't read that file. " + (e as Error).message }); } };
  const pasted = (t: string) => { setPaste(t); if (!t.trim()) return setRes(null); setRes(impRows(t.includes('\t') ? t.split(/\r?\n/).filter(l => l.trim()).map(l => l.split('\t')) : parseCSV(t))); };
  const go = async () => { if (!res?.out.length) return; if (!listId && !addr.trim()) { toBox('Property'); return toast('Type the property address'); }
    setBusy(true); try { if (bought.current.length && !isDemo()) await send('import', { kind: 'properties', rows: bought.current });
      const r = await elistImport({ list_id: listId || null, listing_id: listId ? null : lid || null, title: addr.trim(), open_at: open ? sydToISO(open) : null, rows: res.out }); if (isDemo()) c.el = D.demoEl!.map(counts);
      onClose(); toast(`${r.added} added${r.merged ? `, ${r.merged} already there` : ''}${r.skipped ? `, ${r.skipped} blank rows left out` : ''}`); await refreshCalls(); setNav({ view: 'list', elist: r.list_id, ohd: null }); }
    catch (e) { setBusy(false); toast((e as Error).message); } };
  return <Sheet title={listId ? 'Add more enquiries' : 'Import enquiries'} onClose={onClose}>
    {!listId && <><div {...stylex.props(s.rel)}><In {...stylex.props(s.in, !!lid && s.linked)} placeholder="Property address" aria-label="Property" autoComplete="off" value={addr} onChange={e => typed(e.target.value)} />
        {hits.length > 0 && <div {...stylex.props(s.hits)}>{hits.map(t => <B k="row" key={t.id} {...stylex.props(s.hit)} onClick={() => { setAddr(full(t)); setLid(+t.id); }}><Icon name="house" /><b>{full(t)}</b></B>)}</div>}</div>
      <In type="datetime-local" {...stylex.props(s.in)} aria-label="Open home day and time" value={open} onChange={e => setOpen(e.target.value)} /></>}
    <Bit as="label" c="np-r" {...stylex.props(s.file)}><Icon name="plus" /><span {...stylex.props(s.grow)}>{fname || 'CRM export: CSV, Excel or PDF'}</span><input type="file" hidden accept=".csv,.xlsx,.xls,.pdf,text/csv,application/pdf" onChange={e => file(e.target.files?.[0])} /></Bit>
    <Area {...stylex.props(s.note3)} placeholder="Or paste the rows, headings included" aria-label="Or paste the rows" value={paste} onChange={e => pasted(e.target.value)} />
    {res && <Bit c="np-n" {...stylex.props(s.hint)} aria-live="polite">{res.msg}</Bit>}
    <Foot {...stylex.props(s.pair)}><B k="no" {...stylex.props(s.btn)} onClick={onClose}>Cancel</B><B k="go" {...stylex.props(s.btn, s.blue)} disabled={busy || !res?.out.length} onClick={go}>{busy ? 'Importing…' : 'Import'}</B></Foot>
  </Sheet>;
}

const s = stylex.create({
  // phones: ui/phone.tsx Dial
  countN: { flexGrow: 1, color: color.text2, fontSize: size.sm, fontVariantNumeric: 'tabular-nums' },
  phN: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
  paneN: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: space.s5, paddingInline: space.s5, paddingTop: space.s1, paddingBottom: space.s5 },
  noteP: { minHeight: '72px', flexGrow: 1, resize: 'none', width: '100%', borderWidth: 0, borderRadius: 0, backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 2px 0 0 ${color.accent}` }, color: color.text1, padding: space.s4, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.45, outline: 'none', flexShrink: 0 },
  homeI: { flexShrink: 0, display: 'grid', color: color.accentText }, btnP: { height: '48px', flexGrow: 1, flexBasis: 0, justifyContent: 'center' },
  topN: { display: 'flex', flexDirection: 'column', paddingInline: space.s5, paddingTop: space.s1, paddingBottom: space.s5, gap: '2px', flexShrink: 0 },
  nameN: { margin: 0, fontSize: '24px', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2, overflowWrap: 'anywhere' },
  subN: { margin: 0, fontSize: size.md, color: color.text2 },
  homeN: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '52px', paddingInline: space.s4, backgroundColor: color.surface, color: color.text2 }, homeA: { display: 'block', color: color.text1, fontWeight: 500 },
  numN: { height: '56px', flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s4, backgroundColor: color.accent, color: color.onColour, fontSize: size.xl, fontWeight: 600, fontVariantNumeric: 'tabular-nums', textDecoration: 'none' },
  tailN: { display: 'flex', gap: space.s3, flexShrink: 0 }, sideN: { width: '56px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', padding: 0, borderWidth: 0, backgroundColor: color.surface, color: color.text2, fontSize: size.xs, fontWeight: 500, fontFamily: 'inherit', textDecoration: 'none', cursor: 'pointer' },
  tailB: { flex: '1 1 0', height: '44px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: color.surface, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', textDecoration: 'none', cursor: 'pointer' }, tailI: { flex: '0 0 56px' },
  note: { color: color.text3, fontSize: size.sm, padding: space.s5 },
  ini: { display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: size.sm, color: color.text2, backgroundColor: color.raised },
  tag: { marginLeft: space.s2, height: '18px', paddingInline: space.s2, display: 'inline-flex', alignItems: 'center', backgroundColor: color.lead, color: color.onColour, fontSize: size.xs, fontWeight: 600, verticalAlign: 'middle' },
  winT: { color: color.winText }, laterT: { color: color.laterText }, nothingT: { color: color.nothingText }, noneT: { color: color.text2 }, awayT: { color: color.awayText }, badT: { color: color.badText },
  winB: { backgroundColor: color.win }, laterB: { backgroundColor: color.later }, nothingB: { backgroundColor: color.nothing }, noneB: { backgroundColor: color.raised2 }, awayB: { backgroundColor: color.away }, badB: { backgroundColor: color.bad }, doneB: { backgroundColor: color.done }, accentB: { backgroundColor: color.accent },
  // phones: one column, the call side first and the open home and notes under it, the page scrolls (HAY-134)
  oh: { display: 'grid', gridTemplateColumns: { default: 'minmax(0,1fr) minmax(0,1fr)', '@media (max-width: 760px)': 'minmax(0,1fr)' }, gap: '2px', height: { default: '100%', '@media (max-width: 760px)': 'auto' }, minHeight: 0, overflowY: { default: 'visible', '@media (max-width: 760px)': 'auto' } },
  l: { display: 'flex', flexDirection: 'column', gap: space.s3, minHeight: 0, padding: { default: space.s5, '@media (max-width: 760px)': space.s4 } },
  r: { display: 'flex', flexDirection: 'column', gap: space.s4, minHeight: 0, overflowY: { default: 'auto', '@media (max-width: 760px)': 'visible' }, padding: { default: space.s5, '@media (max-width: 760px)': space.s4 }, backgroundColor: color.bg },
  t: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  dim: { color: color.text2, fontSize: size.sm },
  name: { margin: 0, fontSize: size.xl, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sub: { margin: 0, marginTop: space.s1, fontSize: size.sm, color: color.text2 },
  num: { height: '64px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: space.s4, paddingInline: space.s5, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.xl, fontWeight: 600, textDecoration: 'none' },
  numOff: { backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text2 },
  key: { height: '24px', minWidth: '24px', display: 'grid', placeItems: 'center', backgroundColor: color.shade, fontSize: size.sm },
  grow: { flexGrow: 1, minWidth: 0 },
  note2: { flexGrow: 1, minHeight: '80px', padding: space.s4, borderWidth: 0, outline: 'none', resize: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  bar: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '2px' },
  res: { position: 'relative', height: '64px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space.s1, borderWidth: 0, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  k: { position: 'absolute', top: '4px', right: '6px', fontSize: size.xs, opacity: 0.7 },
  ends: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  end: { position: 'relative', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  card: { display: 'flex', flexDirection: 'column', gap: space.s3 },
  lab: { display: 'flex', alignItems: 'center', gap: space.s3, fontSize: size.sm, fontWeight: 600, color: color.text2 },
  labT: { width: '24px', height: '24px', display: 'grid', placeItems: 'center', color: color.onColour, fontStyle: 'normal' },
  ad: { fontSize: size.xl }, wh: { margin: 0, fontSize: size.md, color: color.text2 },
  tx: { margin: 0, fontSize: size.md, lineHeight: 1.5, color: color.text2 },
  pair: { display: 'flex', gap: '2px' },
  nl: { display: 'flex', flexDirection: 'column' },
  nr: { display: 'flex', alignItems: 'baseline', gap: space.s4, paddingBlock: '6px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, fontSize: size.md, lineHeight: 1.4 },
  nrW: { flexWrap: 'wrap', columnGap: space.s3 },
  nk: { flex: '0 0 76px', color: color.text2, fontSize: size.sm, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  goRow: { display: 'flex', gap: '2px', flexShrink: 0 },
  opt: { width: '48px', height: '48px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3, ':active': color.raised3 }, color: color.text1, cursor: 'pointer', outlineOffset: '-2px' },
  nv: { flex: '1 1 0', minWidth: 0, color: color.text1, overflowWrap: 'anywhere' },
  nvW: { flexBasis: { default: '140px', '@media (max-width: 760px)': '96px' } },
  nb: { flexShrink: 0, fontSize: size.xs, fontWeight: 600, color: color.text3 },
  nw: { color: color.text2 },
  nx: { flexShrink: 0, marginLeft: 'auto', display: 'flex', alignItems: 'baseline', gap: space.s3, flexWrap: 'wrap', justifyContent: 'flex-end' },
  np: { minWidth: { default: '128px', '@media (max-width: 760px)': 0 }, textAlign: 'right', fontSize: size.sm, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
  nfs: { display: 'grid', gridTemplateColumns: { default: 'repeat(3, 36px)', '@media (max-width: 760px)': 'none' }, gridAutoFlow: 'column', gap: { default: 0, '@media (max-width: 760px)': space.s2 }, alignSelf: 'center' },
  nfE: { display: { default: null, '@media (max-width: 760px)': 'none' } },
  nf: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: size.sm, color: color.text2, whiteSpace: 'nowrap' },
  leadB: { backgroundColor: color.lead },
  labLater: { width: { default: '24px', '@media (max-width: 700px)': '16px' }, backgroundColor: { default: color.later, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.laterText } }, labLead: { width: { default: '24px', '@media (max-width: 700px)': '16px' }, backgroundColor: { default: color.lead, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.leadText } },
  btn: { flex: '1 1 0', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', textDecoration: 'none' },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  hint: { padding: space.s3, backgroundColor: color.surface, fontSize: size.sm, color: color.text2 },
  rowA: { textDecoration: 'none', color: 'inherit', display: 'block' },
  note3: { minHeight: '72px', padding: space.s3, borderWidth: 0, outline: 'none', resize: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  in: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', width: '100%', boxSizing: 'border-box' },
  linked: { boxShadow: `inset 3px 0 0 ${color.winText}` },
  rel: { position: 'relative' },
  hits: { position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 5, display: 'flex', flexDirection: 'column', backgroundColor: color.raised },
  hit: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.sm },
  file: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s4, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.sm, cursor: 'pointer' },
});
