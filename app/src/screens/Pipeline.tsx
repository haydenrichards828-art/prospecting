// Appraisals, Listings and Sold (js/07 pipeTable3, js/93-pipe-list.js): one line rows lined up in columns (name, address,
// their note, what is next), grouped by when they are due (Overdue, Today, Next 7 days, Later, No date; Sold is newest
// first). A row opens the person with the deal at the top; a deal with nobody on it opens its own panel. On a wide screen
// the first one opens beside the list on arrival, so the page is never empty.
import { animateIn, animateOut, departing } from '../ui/leave';
import { flow } from '../ui/motion';
import { LeadTasks } from '../tasks/LeadTasks';
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { GroupBar, Panel, PanelTop, Empty, useAsk, ToolButton, Menu, toggleFull, usePanelSize, useNarrow } from '../ui/parts';
import { Detail, Details, PhoneMenu, PRow } from '../ui/phone';
import { DealBlock, PLAB } from '../ui/deal';
import { TimeWheel } from '../ui/wheel';
import { openAdd } from '../ui/addperson';
import { openText } from '../ui/textsheet';
import { isDemo, send, toast, type LeadStore, type Raw } from '../live';
import { usePipe, loadPipe, patchPipe, apptTxt, pName, ptab, apprCard, apprNoResult, sydInput, money2, PST } from '../pipe';
import { fmtPh, telOf } from '../calls/logic';
import type { Pick } from './Board';

const TZ = 'Australia/Sydney', syd = (d: string | number | Date) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });
const day = (d?: string | Date) => d ? new Date(d).toLocaleDateString('en-AU', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') : '';
// who needs calling: no result yet is overdue, else the next follow up or the appraisal time; a vendor is due a call a week after the last one
function dueOf(x: Raw): Date | null { if (x.stage === 'appraisal') { if (apprNoResult(x)) return new Date(x.appt_at || x.updated_at); if (x.fu_at) return new Date(x.fu_at); if (x.appt_at) return new Date(x.appt_at); return null; }
  if (x.stage === 'listed') { const b = x.last_call || x[PST.listed[2]] || x.updated_at; return b ? new Date(new Date(b).getTime() + 7 * 864e5) : null; } return null; }
function bucket(x: Raw) { const d = dueOf(x), today = syd(Date.now()); if (!d) return 4; const k = syd(d); if (k < today || (x.stage === 'appraisal' && apprNoResult(x))) return 0; if (k === today) return 1; if (+d - Date.now() < 7 * 864e5) return 2; return 3; }
const GN: [string, string | undefined, boolean][] = [['Overdue', 'var(--p-late)', true], ['Today', 'var(--p-accent)', false], ['Next 7 days', undefined, false], ['Later', undefined, false], ['No date', undefined, false]];
const late = (d: Date | null) => { if (!d) return ''; const n = Math.round((+new Date(syd(d)) - +new Date(syd(Date.now()))) / 864e5); return n < 0 ? 'Overdue' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : day(d); };
const tm = (d: string) => new Date(d).toLocaleString('en-AU', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(/:00/, '').replace(',', '');
// what is next: what to do on top, when (or how late) under it
function nextOf(x: Raw): [string, string, '' | 'od' | 'td' | 'q'] { const b = bucket(x), c = b === 0 ? 'od' : b === 1 ? 'td' : '';
  if (x.stage === 'sold') return ['', '', ''];
  if (x.stage === 'appraisal') { const r = apprCard(x); if (r) { const m = String(r.key).match(/^Follow up (.+)$/); return m ? ['Follow up', m[1].replace(/^(\w)/, v => v.toUpperCase()), r.cls] : [r.key, r.sub || '', r.cls]; }
    if (apprNoResult(x)) return ['Add the result', x.appt_at ? 'Appraised ' + day(x.appt_at) : '', 'od']; if (x.appt_at) return ['Appraisal', tm(x.appt_at), c]; return ['Set a time', 'No time yet', 'q']; }
  if (x.stage === 'listed') return ['Call the vendor', late(dueOf(x)), c];
  return [PST[x.stage] ? PST[x.stage][1] : x.stage, day(x[PST[x.stage]?.[2]] || x.updated_at), '']; }

// the list in the order it shows, for the person page's 3 of 12 and J and K (17 Dec)
export const pipeGroup = (x: Raw) => x.stage === 'sold' ? undefined : GN[bucket(x)][0];
export function pipeOrder(all: Raw[], stage: string): Raw[] { const list = all.filter(x => ptab(x.stage) === stage);
  if (stage === 'sold') return list.slice().sort((a, b) => String(b.sold_at || '').localeCompare(String(a.sold_at || '')));
  return GN.flatMap((_, i) => list.filter(x => bucket(x) === i).sort((a, b) => +(dueOf(a) || 0) - +(dueOf(b) || 0))); }
export function PipelineList({ stage, store, pick, setPick }: { stage: 'appraisal' | 'listed' | 'sold'; store: LeadStore; pick: Pick; setPick: (p: Pick) => void }) {
  const [shut, setShut] = useState<Record<string, boolean>>({}), narrow = useNarrow();
  const pipe = usePipe(), list = pipe.filter(x => ptab(x.stage) === stage);
  const open = (x: Raw) => { const all = store.all(), who = (x.lead_id && all.find(l => l.id === x.lead_id)) || all.find(l => l.property_id === x.property_id) || (x.lead_id && store.more.find(l => l.id === x.lead_id));
    setPick(who ? { lead: who.id, deal: x.property_id } : { deal: x.property_id }); };
  // 17 Dec: nobody opens by themselves any more; on a computer a person fills the screen (PersonPage), so the list shows first
  if (!list.length) return stage === 'appraisal' ? <Empty line="No appraisals yet" action="Start calling" onClick={() => window.dispatchEvent(new CustomEvent('v2tab', { detail: 'calls' }))} />
    : <Empty line={stage === 'sold' ? 'Nothing sold yet' : 'No listings yet'} action="Add" onClick={() => openAdd({ kind: stage })} />;
  const hasNote = list.some(x => x.notes), cols = hasNote ? undefined : p.noNote;
  const what = stage === 'appraisal' ? 'Appraisal' : stage === 'listed' ? 'Listing' : 'Sale';
  const row = (x: Raw) => { const [nx, nw, nc] = nextOf(x), b = bucket(x), on = pick.deal === x.property_id, since = day(x[PST[x.stage]?.[2]] || x.updated_at);
    if (narrow) return <PRow key={x.property_id} row={`deal-${x.property_id}${x.lead_id ? ' lead-' + x.lead_id : ''}`} name={pName(x) || 'Owner unknown'} sub={[x.street_address, x.suburb].filter(Boolean).join(', ')} on={on} onClick={() => open(x)}
      right={stage === 'sold' ? since : nx} end={stage === 'sold' || b === 0 && nw === 'Overdue' ? undefined : <span {...stylex.props(p.when, nc === 'td' && p.todayT)}>{nw}</span>} />;
    return <button key={x.property_id} data-row={`deal-${x.property_id}${x.lead_id ? ' lead-' + x.lead_id : ''}`} {...stylex.props(p.row, cols, on && p.on, stage !== 'sold' && b === 0 && p.lateEdge, stage !== 'sold' && b === 1 && p.todayEdge)} onClick={() => open(x)}>
      <span {...stylex.props(p.who)}><b {...stylex.props(p.cell)}>{pName(x) || 'Owner unknown'}</b><span {...stylex.props(p.cell, p.dim, p.phoneOnly)}>{x.street_address || x.suburb || ''}</span></span><span {...stylex.props(p.cell, p.dim, p.wide)}>{[x.street_address, x.suburb].filter(Boolean).join(', ')}</span>
      {hasNote && <span {...stylex.props(p.cell, p.dim, p.wide)} data-tip={x.notes || ''}>{x.notes || ''}</span>}
      <span {...stylex.props(p.next)}>{stage === 'sold' ? <b>{since}</b> : <><b {...stylex.props(nc === 'od' && p.lateT, nc === 'td' && p.todayT)}>{nw}</b><i {...stylex.props(p.dim)}>{nx}</i></>}</span></button>; };
  return <div ref={flow}>
    <div {...stylex.props(p.head, cols)}>{[what, 'Address', ...(hasNote ? ['Note'] : []), stage === 'sold' ? 'Sold' : 'Next'].map(c => <span key={c}>{c}</span>)}</div>
    {stage === 'sold' ? list.slice().sort((a, b) => String(b.sold_at || '').localeCompare(String(a.sold_at || ''))).map(row)
      : GN.map(([g, edge, hot], i) => { const xs = list.filter(x => bucket(x) === i).sort((a, b) => +(dueOf(a) || 0) - +(dueOf(b) || 0)); if (!xs.length) return null;
        const isShut = !!shut[stage + g]; return <div key={g} ref={flow}><GroupBar name={g} n={xs.length} edge={edge} hot={hot} shut={isShut} onToggle={() => setShut({ ...shut, [stage + g]: !isShut })} />{!isShut && xs.map(row)}</div>; })}
  </div>;
}

// a deal with nobody on it (the current app's deal sheet): the deal, its value, make a lead, or delete it
export function DealPanel({ x, store, onClose, onLead, page }: { x: Raw; store: LeadStore; onClose: () => void; onLead: (id: number) => void; page?: boolean }) {
  const [wheel, setWheel] = useState<HTMLElement | null>(null), [askNode, ask] = useAsk(), [more, setMore] = useState<HTMLElement | null>(null), full = usePanelSize().full, narrow = useNarrow();
  const name = pName(x) || 'Owner unknown', ph = x.lead_phone || x.phone;
  async function makeLead() { if (isDemo()) return toast('Made a lead'); try { const r = await send('make_lead', { property_id: x.property_id }); patchPipe(x.property_id, { lead_id: r.lead_id }); store.refresh(); onLead(r.lead_id); } catch (e) { toast((e as Error).message); } }
  async function del() { const where = PLAB[x.stage] === 'Listing' ? 'Listings' : PLAB[x.stage] === 'Appraisal' ? 'Appraisals' : (PLAB[x.stage] || 'the pipeline');
    if (!(await ask(`Delete ${name} from ${where}?${x.lead_id ? ' Their lead and notes go too.' : ''} You can undo it straight after.`, 'Delete'))) return;
    const keys = [`deal-${x.property_id}`, x.lead_id && `lead-${x.lead_id}`];
    if (isDemo()) { onClose(); await new Promise(r => setTimeout(r, 120)); await animateOut(keys); return toast(`${name} deleted`); }
    const req = send('delete_pipeline', { property_id: x.property_id, with_lead: true });   // 14 Dec: gone at once, back with a message if the server says no
    onClose(); await new Promise(r => setTimeout(r, 120));
    let r: Raw; try { r = await departing(keys, req); } catch (e) { return toast("Couldn't delete. " + (e as Error).message); }
    loadPipe(); store.refresh();
    toast(`${name} deleted`, { label: 'Undo', run: async () => { try { await send('restore_trash', { id: r.trash_id }); loadPipe(); store.refresh(); animateIn(keys); toast('Brought back'); } catch (e) { toast("Couldn't bring it back. " + (e as Error).message); } } }); }
  async function setAppt(v: string | null) { setWheel(null); if (!v) return; const prev = x.appt_at; patchPipe(x.property_id, { appt_at: v });
    try { if (!isDemo()) await send('set_appt', { property_id: x.property_id, appt_at: v }); toast('Appraisal time saved'); } catch (e) { patchPipe(x.property_id, { appt_at: prev }); toast("Couldn't save that. " + (e as Error).message); } }
  const body = <>
    <PanelTop noClose={page} name={name} role="Seller" status={PLAB[x.stage] || x.stage} statusColor="var(--p-text3)" address={[x.street_address, x.suburb].filter(Boolean).join(', ')} spoke={x.value_est ? 'Worth ' + money2(+x.value_est) : ''} phone={ph ? fmtPh(ph) : ''} onClose={onClose}
      tools={<>{!page && !narrow && <ToolButton icon={full ? 'shrink' : 'grow'} label={full ? 'Make smaller' : 'Full screen'} menu={false} onClick={toggleFull} />}<ToolButton icon="more" label="More" onClick={setMore} /></>} />
    <DealBlock x={x} onBook={setWheel} />
    {narrow && x.value_est && <Details><Detail label="Worth" value={money2(+x.value_est)} /></Details>}
    <LeadTasks address={[x.street_address, x.suburb].filter(Boolean).join(', ')} property_id={x.property_id ?? null} />
    {/* the Person buttons moved into the ⋯ menu at the top, like a lead's panel (Hayden, 14 Dec) */}
    {more && narrow && <PhoneMenu label="More" items={[{ v: 'text', label: 'Send info', icon: 'msg' }, { v: 'lead', label: 'Make a lead', icon: 'lead' }, { v: 'task', label: 'Start a task', icon: 'check' }, { v: 'del', label: 'Delete', icon: 'bin', bad: true }]} onClose={() => setMore(null)}
      onPick={v => { setMore(null); if (v === 'task') dispatchEvent(new Event('v2starttask')); else if (v === 'text') openText({ name: pName(x) || '', phone: x.lead_phone || x.phone || '', property_id: x.property_id, lead_id: x.lead_id || null }); else if (v === 'lead') makeLead(); else del(); }} />}
    {more && !narrow && <Menu at={more} items={[{ v: 'text', label: 'Text them' }, { v: 'lead', label: 'Make a lead' }, { v: 'del', label: 'Delete' }]} onClose={() => setMore(null)}
      onPick={v => { setMore(null); if (v === 'text') openText({ name: pName(x) || '', phone: x.lead_phone || x.phone || '', property_id: x.property_id, lead_id: x.lead_id || null }); else if (v === 'lead') makeLead(); else del(); }} />}
    {wheel && <TimeWheel at={wheel} title="Appraisal time" iso={x.appt_at} label="Save" onClose={() => setWheel(null)} onGo={v => setAppt(v)} onSkip={() => setWheel(null)} />}
    {askNode}
  </>;
  void telOf; void sydInput; void apptTxt;
  return page ? body : <Panel onClose={onClose} label={name}>{body}</Panel>;
}

const p = stylex.create({
  row: { display: 'grid', gridTemplateColumns: { default: 'minmax(180px,1.15fr) minmax(160px,1fr) minmax(0,1.4fr) 230px', '@media (max-width: 599px)': 'minmax(0,1fr) auto' }, alignItems: 'center', columnGap: space.s5, width: '100%', height: { default: '48px', '@media (max-width: 599px)': 'auto' }, minHeight: { default: null, '@media (max-width: 599px)': '58px' }, paddingBlock: { default: 0, '@media (max-width: 599px)': space.s2 }, marginTop: '2px', paddingInline: space.s5, borderWidth: 0,
    backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  on: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  noNote: { gridTemplateColumns: { default: 'minmax(180px,1.15fr) minmax(160px,1.6fr) 230px', '@media (max-width: 599px)': 'minmax(0,1fr) auto' } },
  // phone (13 Dec): rows are the name and the next step, like Leads; the address and note show in the panel
  wide: { display: { default: null, '@media (max-width: 599px)': 'none' } },
  head: { display: { default: 'grid', '@media (max-width: 599px)': 'none' }, gridTemplateColumns: 'minmax(180px,1.15fr) minmax(160px,1fr) minmax(0,1.4fr) 230px', columnGap: space.s5, alignItems: 'center', height: '28px', paddingInline: space.s5, fontSize: size.xs, color: color.text3, fontWeight: 500 },
  lateEdge: { boxShadow: `inset 3px 0 0 ${color.late}` }, todayEdge: { boxShadow: `inset 3px 0 0 ${color.accent}` },
  cell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  dim: { color: color.text2, fontSize: size.sm, fontStyle: 'normal' },
  // 14 Dec, phones hide instead of squeeze: left is the name over the street, right is what's next over its hint
  next: { display: 'flex', flexDirection: { default: 'row', '@media (max-width: 599px)': 'column' }, alignItems: { default: 'baseline', '@media (max-width: 599px)': 'flex-end' }, gap: { default: space.s3, '@media (max-width: 599px)': '2px' }, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', fontSize: { default: null, '@media (max-width: 599px)': size.sm } },
  who: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  phoneOnly: { display: { default: 'none', '@media (max-width: 599px)': 'block' }, fontSize: size.sm },
  lateT: { color: color.lateText }, todayT: { color: color.accentText },
  do: { color: color.text1 }, when: { flexShrink: 0, color: color.text2, fontSize: size.sm, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  acts: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2px' },
  grey: { height: '40px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  blue: { height: '40px', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});
