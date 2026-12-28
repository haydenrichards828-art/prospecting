// The deal at the top of a person (js/91-standard.js section, 11 Dec: "context is needed if you are in appraisals"):
// what matters at each stage as tiles, the result buttons (negative left, positive right), where the deal came from, and
// the appraisal result form (js/39 apprEdit39, set_appraisal). Same requests as the current app.
import { toBox } from './missed';
import * as stylex from '@stylexjs/stylex';
import { isNext } from '../next/look';
import { In, B, Foot, Two, Bit } from '../next/pop';
import { DateField } from './datefield';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Section, Facts, Results, Menu, Sheet, useAsk, type Fact, type Meaning } from './parts';
import { readMoney, showMoney } from './factedit';
import { isDemo, send, toast, type Raw } from '../live';
import { setStage, loadPipe, patchPipe, putBack, apptTxt, sydInput, money2, rangeOf, apprNoResult, AGENTS, PNEXT, SOURCES, pipeCache } from '../pipe';
import { soldOf, useSales, noon, exact } from '../sold';
import { AreaSheet } from '../calls/area';
import { openSold } from './soldsheet';

const TZ = 'Australia/Sydney';
const todayK = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const addDaysKey = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: TZ });
const dueIn = (k: string) => Math.round((Date.parse(k + 'T00:00:00Z') - Date.parse(todayK() + 'T00:00:00Z')) / 864e5);
const day = (k?: string) => k ? new Date(k + 'T00:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '';
const dayOf = (iso?: string) => iso ? day(sydInput(new Date(iso)).slice(0, 10)) : '';
const rel = (iso: string) => { const n = dueIn(sydInput(new Date(iso)).slice(0, 10)); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 1 ? `In ${n} days` : `${-n} days ago`; };
const days = (n: number) => n === 1 ? '1 day' : n + ' days';
const ago = (k: string) => { const n = -dueIn(k); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? `${n} days ago` : n < 30 ? `${Math.round(n / 7)} week${Math.round(n / 7) > 1 ? 's' : ''} ago` : `${Math.round(n / 30.4)} month${Math.round(n / 30.4) > 1 ? 's' : ''} ago`; };
export const PLAB: Record<string, string> = { appraisal: 'Appraisal', listed: 'Listing', sold: 'Sold', withdrawn: 'Withdrawn', listed_other: 'Listed elsewhere', lost: 'Lost', no_decision: 'No decision' };
const RIC: Record<string, string> = { listed: 'star', sold: 'tag', appraisal: 'check', listed_other: 'house', withdrawn: 'ban', no_decision: 'clock', lost: 'x' };
const RES: Record<string, Meaning> = { listed: 'win', sold: 'win', appraisal: 'win', listed_other: 'none', withdrawn: 'none', no_decision: 'nothing', lost: 'bad' };
export const ON_DEAL = ['Appraisal Booked', 'Appraisal', 'Listed', 'Sold', 'Listed Elsewhere'];

// p: the person's raw row (may be missing for a deal with nobody on it); onPerson: their row changed
// render (28 Dec): the new person page lays the same facts, results and forms out its own way
export type DealParts = { facts: Fact[]; acts: { v: string; label: string; icon: string; on: () => void }[]; near?: () => void; source: (el: HTMLElement) => void; form: () => void };
export function DealBlock({ x, p, onBook, onTheirPrice, onPerson, render }: { render?: (d: DealParts) => React.ReactNode; x: Raw; p?: Raw; onBook: (el: HTMLElement) => void; onTheirPrice?: () => void; onPerson?: (patch: Raw | null) => void }) {
  const [menu, setMenu] = useState<HTMLElement | null>(null), [form, setForm] = useState(false), [est, setEst] = useState(false), [askNode, ask] = useAsk();
  const pid = x.property_id, s = x.stage, t: Fact[] = [], sales = useSales(s === 'sold'), [area, setArea] = useState(false);
  const price = rangeOf(x), apForm = () => setForm(true);
  // the Appraisal chip at the top opens the same form, so a done appraisal can still be changed (Hayden, 14 Dec)
  useEffect(() => { const f = (e: Event) => { if ((e as CustomEvent).detail === pid) setForm(true); }; addEventListener('v2apprform', f); return () => removeEventListener('v2apprform', f); }, [pid]);
  if (s === 'appraisal' && !x.appraised_on) {
    const at = x.appt_at, late = apprNoResult(x) || p?.status === 'Appraisal';
    if (at || !late) t.push(at ? { icon: 'cal', label: late ? 'Booked' : 'Booked, ' + rel(at).toLowerCase(), value: apptTxt(at), tone: rel(at) === 'Today' && !late ? 'today' : undefined, onClick: onBook } : { icon: 'cal', label: 'Booked', value: 'Add time', tone: 'add', onClick: onBook });
    if (late) t.push({ icon: 'chart', label: 'Our price', value: price || 'Add', tone: price ? undefined : 'add', onClick: apForm });
    else t.push({ icon: 'trend', label: 'Our estimate', value: x.value_est ? money2(+x.value_est) : 'Add', tone: x.value_est ? undefined : 'add', onClick: () => setEst(true) });
  } else if (s === 'appraisal') {   // just Our price (Hayden, 14 Dec: "we just need our price nothing else"); Gap and Deciding by stay in How did it go
    const hope = +(p?.expect_price || x.expect_price) || 0, top = +(x.appr_high || x.appr_low) || 0, over = hope && top && hope > top ? Math.round((hope - top) / top * 100) : 0;
    t.push({ icon: 'chart', label: 'Our price', value: price || 'Add', tone: price ? undefined : 'add', onClick: apForm });
  } else if (s === 'listed') { const n = x.listed_at ? Math.max(0, Math.round((Date.now() - Date.parse(x.listed_at)) / 864e5)) : null;
    const spoke = p?.last_contact as string | undefined, rang = x.last_call ? sydInput(new Date(x.last_call)).slice(0, 10) : undefined, only = !!rang && (!spoke || rang > spoke), last = only ? rang : spoke,   // a call nobody answered isn't speaking to them, so it says called
      q = last ? Math.round((Date.now() - Date.parse(last + 'T12:00:00')) / 864e5) : null;
    t.push({ icon: 'star', label: 'On market', value: n == null ? 'Not known' : days(n) });
    t.push({ icon: 'phone', label: only ? 'Last called' : 'Last spoke', value: last ? ago(last) : 'Not yet', tone: q == null || q >= 7 ? 'bad' : undefined });
    if (price) t.push({ icon: 'chart', label: 'Our price', value: price, onClick: apForm });
  } else if (s === 'sold') { const so = soldOf(x), d0 = so.d;   // when the house sold, not the day it was moved here (25 Dec)
    t.push({ icon: 'tag', label: so.sure ? 'Sold' : 'Moved here', value: d0 ? dayOf(d0 + 'T12:00:00') : sales === undefined ? '' : 'Date not set', onClick: () => openSold(pid) });
    t.push({ icon: 'chart', label: 'Price', value: so.price ? exact(so.price) : sales === undefined ? '' : 'Add', tone: so.price || sales === undefined ? undefined : 'add', onClick: () => openSold(pid) });
    const n = d0 && x.listed_at ? Math.round((noon(d0) - Date.parse(x.listed_at)) / 864e5) : -1; if (n >= 0) t.push({ icon: 'star', label: 'On market', value: days(n) });
  } else { const at = x[({ withdrawn: 'withdrawn_at', listed_other: 'listed_other_at', lost: 'lost_at', no_decision: 'no_decision_at' } as Record<string, string>)[s]];
    t.push({ icon: 'x', label: PLAB[s] || s, value: dayOf(at) || 'Date not set' });
    if (price) t.push({ icon: 'chart', label: 'Our price', value: price }); }
  const acts = (PNEXT[s] || []).map(([s2, lb]) => ({ v: s2, label: lb, kind: RES[s2] || 'win', icon: RIC[s2], on: () => move(s2) }));
  async function move(s2: string) {
    if (s2 !== 'no_decision') return setStage(pid, s2, ask, () => onPerson?.(null));
    // No decision (js/93, 11 Dec): back to Not ready with a follow up in 3 months unless one is booked; Undo puts it back
    if (!p) return toast("Couldn't find who this is");
    const prev = { stage: x.stage, at: x.no_decision_at }, pl = { status: p.status, follow_up: p.follow_up }, fu = p.follow_up && p.follow_up > todayK() ? p.follow_up : addDaysKey(91);
    patchPipe(pid, { stage: 'no_decision', no_decision_at: new Date().toISOString() }); onPerson?.({ status: 'Not Ready', follow_up: fu });
    try { if (!isDemo()) await send('save_lead', { id: p.id, lead: { status: 'Not Ready', follow_up: fu } }); }
    catch (e) { patchPipe(pid, { stage: prev.stage, no_decision_at: prev.at }); onPerson?.(pl); return toast("Didn't save. " + (e as Error).message); }
    toast('No decision. Follow up ' + day(fu), { label: 'Undo', run: async () => { patchPipe(pid, { stage: prev.stage, no_decision_at: prev.at }); onPerson?.(pl);
      try { if (!isDemo()) { await send('set_stage', { property_id: pid, stage: prev.stage }); await send('save_lead', { id: p.id, lead: { follow_up: pl.follow_up || null } }); } } catch (e) { toast("Couldn't undo. " + (e as Error).message); } } }); }
  async function source(v: string) { setMenu(null); const prev = x.source; if (v === (prev || 'calls')) return; patchPipe(pid, { source: v });
    try { if (!isDemo()) await send('set_source', { property_id: pid, source: v });
      toast('Saved', { label: 'Undo', run: async () => { patchPipe(pid, { source: prev }); try { if (!isDemo()) await send('set_source', { property_id: pid, source: prev }); } catch { /* shown */ } } }); }
    catch (e) { patchPipe(pid, { source: prev }); toast("Didn't save. " + (e as Error).message); } }
  async function saveEst(v: number | null) { setEst(false); const was = { value_est: x.value_est, value_at: x.value_at };
    if (v && (v < 50000 || v > 1e8)) return toast('That value looks wrong. Type it like 1.25m');
    patchPipe(pid, { value_est: v, value_at: v ? new Date().toISOString() : null });
    try { if (!isDemo()) await send('set_value', { property_id: pid, value: v || null }); toast(v ? `Value saved: ${money2(v)}` : 'Value cleared'); } catch (e) { patchPipe(pid, was); toast("Couldn't save the value. " + (e as Error).message); } }
  const pops = <>{est && <Sheet title="Our estimate" onClose={() => setEst(false)}><EstEdit value={x.value_est} onSave={saveEst} onClose={() => setEst(false)} /></Sheet>}
    {form && <ApprForm x={x} p={p} onClose={() => setForm(false)} onSaved={hope => onPerson?.({ expect_price: hope })} />}
    {menu && <Menu at={menu} items={Object.entries(SOURCES).map(([v, label]) => ({ v, label, on: (x.source || 'calls') === v }))} onPick={source} onClose={() => setMenu(null)} />}
    {askNode}{area && <AreaSheet pid={pid} onClose={() => setArea(false)} />}</>;
  if (render) return <>{render({ facts: t, acts, near: s === 'sold' ? () => setArea(true) : undefined, source: setMenu, form: apForm })}{pops}</>;
  return <Section title={s === 'sold' ? 'Sale' : PLAB[s] || 'Deal'} >
    <div><Facts items={t} joined={acts.length > 0} />
      {acts.length > 0 && <Results items={acts} />}{s === 'sold' && <button {...stylex.props(d.near)} onClick={() => setArea(true)}><Icon name="phone" px={15} />Call the neighbours</button>}   {/* one thin bar, icon beside the word (Hayden, 14 Dec: the appraisal block was too heavy) */}</div>
    {pops}
  </Section>;
}
function EstEdit({ value, onSave, onClose }: { value?: number | null; onSave: (v: number | null) => void; onClose: () => void }) {
  const [v, setV] = useState(value ? showMoney(value) : ''), n = readMoney(v);
  return <><In autoFocus {...stylex.props(d.input)} value={v} placeholder="1.25m" aria-label="Our estimate" onChange={e => setV(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { if (n === null || !isNaN(n as number)) onSave(n as number | null); else toast('Type a number, like 1.25m or 950000'); } }} />
    <Foot only cancel={onClose}><B k="go" {...stylex.props(d.go)} onClick={() => { if (n === null || !isNaN(n as number)) onSave(n as number | null); else toast('Type a number, like 1.25m or 950000'); }}>Save</B></Foot></>;
}

// How did it go? (js/39 apprEdit39 and apprSave39)
function ApprForm({ x, p, onClose, onSaved }: { x: Raw; p?: Raw; onClose: () => void; onSaved: (hope: number | null) => void }) {
  const on0 = x.appraised_on || (x.appt_at && Date.parse(x.appt_at) < Date.now() ? sydInput(new Date(x.appt_at)).slice(0, 10) : todayK());
  const [low, setLow] = useState(x.appr_low ? showMoney(+x.appr_low) : ''), [high, setHigh] = useState(x.appr_high ? showMoney(+x.appr_high) : ''), [hope, setHope] = useState(x.expect_price ? showMoney(+x.expect_price) : '');
  // Other agents removed (Hayden, 14 Dec: not relevant); anything saved before is left as it was
  const [dec, setDec] = useState(x.decide_by || ''), [ddOn, setDdOn] = useState<number | null>(null), [on, setOn] = useState(on0), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  async function save() { const v: Raw = {};
    for (const [raw, k] of [[low, 'appr_low'], [high, 'appr_high'], [hope, 'expect_price']] as [string, string][]) { const n = raw.trim() ? readMoney(raw.trim()) : null;
      if (raw.trim() && (n == null || isNaN(n))) { setBad(k); toBox({ appr_low: 'Our price from', appr_high: 'Our price to' }[k] || 'They hope for'); return toast('Type the price like 1.2m or 950k'); } v[k] = n || null; }
    if (v.appr_low && v.appr_high && v.appr_low > v.appr_high) [v.appr_low, v.appr_high] = [v.appr_high, v.appr_low];
    if (!v.appr_high && v.appr_low) v.appr_high = v.appr_low;
    v.decide_by = dec || null; v.appraised_on = on || todayK();
    setBusy(true); const first = +x.fu_step === 0;
    try { if (isDemo()) patchPipe(x.property_id, v); else { await send('set_appraisal', { property_id: x.property_id, ...v }); await loadPipe(); }
      onSaved(v.expect_price); onClose(); toast(first ? 'Saved. Follow up 1 is booked in Call backs' : 'Saved'); }
    catch (e) { setBusy(false); toast("Couldn't save that. " + (e as Error).message); } }
  const dd: [string, number][] = [['1 week', 7], ['2 weeks', 14], ['1 month', 30]];
  void p; void putBack; void pipeCache;
  return <Sheet title={'How did it go?'} onClose={onClose}>
    <Two n={3} {...stylex.props(d.three)}>
      <In bad={bad === 'appr_low'} {...stylex.props(d.input, bad === 'appr_low' && d.bad)} inputMode="decimal" autoComplete="off" placeholder="Our price from" aria-label="Our price from" value={low} onChange={e => setLow(e.target.value)} />
      <In bad={bad === 'appr_high'} {...stylex.props(d.input, bad === 'appr_high' && d.bad)} inputMode="decimal" autoComplete="off" placeholder="Our price to" aria-label="Our price to" value={high} onChange={e => setHigh(e.target.value)} />
      <In bad={bad === 'expect_price'} {...stylex.props(d.input, bad === 'expect_price' && d.bad)} inputMode="decimal" autoComplete="off" placeholder="They hope for" aria-label="They hope for" value={hope} onChange={e => setHope(e.target.value)} /></Two>
    <Bit as="span" c="np-l" {...stylex.props(d.lab)}>Deciding by</Bit>
    <Bit c="np-dec" {...stylex.props(d.chips)}>{dd.map(([l, n]) => <button key={l} type="button" {...stylex.props(d.chip, ddOn === n && d.chipOn)} onClick={() => { setDdOn(n); setDec(addDaysKey(n)); }}>{l}</button>)}
      <DateField sx={[d.input, d.date]} future label={isNext() ? 'Or pick a date' : 'Deciding by'} value={dec} onChange={v => { setDec(v); setDdOn(null); }} /></Bit>
    <Bit as="span" c="np-gone" {...stylex.props(d.lab)}>Appraised on</Bit>
    <DateField sx={d.input} label="Appraised on" past value={on} onChange={v => setOn(v > todayK() ? todayK() : v)} />
    <Foot {...stylex.props(d.pair)}><B k="no" {...stylex.props(d.grey)} onClick={onClose}>Cancel</B><B k="go" {...stylex.props(d.go)} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</B></Foot>
  </Sheet>;
}

const d = stylex.create({
  near: { width: '100%', height: { default: '40px', '@media (max-width: 700px)': '48px' }, marginTop: { default: '2px', '@media (max-width: 700px)': '1px' }, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: { default: color.accentText, '@media (max-width: 700px)': color.text1 }, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },
  src: { height: '28px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text2, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  input: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', width: '100%', minWidth: 0 },
  bad: { boxShadow: `inset 3px 0 0 ${color.bad}` },
  three: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2px' },
  lab: { fontSize: size.xs, color: color.text3, paddingInline: space.s4, paddingTop: space.s3 },
  chips: { display: 'flex', gap: '2px', flexWrap: 'wrap' },
  chip: { flex: '1 1 auto', height: '40px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' },
  chipOn: { backgroundColor: { default: color.accent, ':hover': color.accent, '@media (max-width: 700px)': color.accentSoft }, color: { default: color.onColour, '@media (max-width: 700px)': color.selectedText } },
  date: { flex: '1 1 140px', width: 'auto' },
  pair: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px', marginTop: space.s2 },
  grey: { height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  go: { height: '44px', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});
