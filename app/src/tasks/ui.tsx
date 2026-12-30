// Shared pieces for Tasks, copied from Linear (Hayden, 13 Dec: "copy from the software"): small pill tabs, group
// header rows with a status icon and count, quiet one line rows with the status icon on the left and chips, person
// and date on the right, and a side panel for one step. The status icon is the only control on a row.
import { TimeWheel } from '../ui/wheel';
import * as stylex from '@stylexjs/stylex';
import { isNext } from '../next/look';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, byNumber } from '../ui/parts';
import { mo, out, useBoth, useLit } from '../ui/motion';
import { Box } from '../ui/box';
import { Anchored } from '../ui/float';
import { BottomSheet, PGroup, PhoneMenu, PhonePage } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { Menu as BMenu } from '@base-ui/react/menu';
import { Dialog } from '@base-ui/react/dialog';
import { addFile, stepAct, setSteps, B } from './store';
import { finished, dueText, dueAt, fill, look, overdue, lateFlow, dateStep, type Flow, type Look, type Step , dateOf, dayGap, people } from './logic';
import { toast } from '../live';
import { WAY, askMsg, mateOf, openWay, short, useShare, wayOf } from '../share';
// stylex reads these from this file (it can't follow plain constants imported from elsewhere); same values as ui/motion.ts
const MOVE = '@media (prefers-reduced-motion: no-preference)', EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

export const LOOK: Record<Look, string> = { done: 'Done', skipped: 'Skipped', stuck: 'Urgent', doing: 'Doing', ready: 'Not started', needsfile: 'Needs a file', waiting: 'Waiting' };

// Hayden's circle (13 Dec): how full it is shows how far along a step is. Empty and red is not started, part full and
// orange is under way (a checklist fills it as items are ticked), full and green is done. Waiting is a grey dashed ring.
export function Circle({ f, s, px = 20 }: { f: Flow; s: Step; px?: number }) {
  return <CircleArt k={look(s, f.steps)} n={fill(s, f.steps)} late={overdue(s, f.steps)} px={px} sid={s.id} />;
}
// the last status each step was drawn with, so a circle that is drawn afresh (a row whose button became a plain icon)
// still knows the step has just changed and animates it; a first draw never does
const LAST = new Map<string, Look>();
// HAY-114 (Hayden, 14 Dec: "the animations when a task is changed need to be very well done"): only a real change
// animates, never the first draw. Done pops in, the tick draws itself and a soft ring spreads out once; Urgent and
// Skipped pop in; the fill of a step under way rises. Nothing moves for people who ask for less motion.
export function CircleArt({ k, n, late, px = 20, sid }: { k: Look; n: number; late?: boolean; px?: number; sid?: string }) {
  const c = k === 'done' ? 'var(--p-done)' : k === 'stuck' || (n === 0 && late) ? 'var(--p-late)' : k === 'waiting' || k === 'skipped' ? 'var(--p-text4)' : n === 0 ? 'var(--p-text2)' : 'var(--p-warn)';
  const id = 'cf' + useId().replace(/:/g, ''), seen = useRef((sid && LAST.get(sid)) || k), [moved, setMoved] = useState(0);
  useLayoutEffect(() => { if (sid) LAST.set(sid, k); if (seen.current !== k) { seen.current = k; setMoved(m => m + 1); } }, [k, sid]);
  const T = { transition: 'fill 150ms ease-out, stroke 150ms ease-out, y 220ms cubic-bezier(0.32, 0.72, 0, 1), height 220ms cubic-bezier(0.32, 0.72, 0, 1), opacity 150ms ease-out' }, pop = moved > 0 && u.growIn;
  return <svg width={px} height={px} viewBox="0 0 16 16" aria-hidden="true" overflow="visible" style={{ flex: 'none', ...T }}>
    {moved > 0 && k === 'done' && <circle key={'p' + moved} cx="8" cy="8" r="8" fill="none" stroke={c} strokeWidth="1.5" {...stylex.props(u.ping)} />}
    {k === 'waiting' ? <circle key="waiting" cx="8" cy="8" r="7" fill="none" stroke={c} strokeWidth="1.6" strokeDasharray="2.4 2" {...stylex.props(moved > 0 && u.fadeIn)} />
      : k === 'stuck' ? <g key="stuck" {...stylex.props(pop)}><circle cx="8" cy="8" r="8" fill={c} /><path d="M8 4.2v4.4M8 11.3v.1" stroke="var(--p-bg)" strokeWidth="1.9" strokeLinecap="round" /></g>
      : k === 'skipped' ? <g key="skipped" {...stylex.props(pop)}><circle cx="8" cy="8" r="8" fill={c} /><path d="M5.5 5.5l5 5M10.5 5.5l-5 5" stroke="var(--p-bg)" strokeWidth="1.6" strokeLinecap="round" /></g>
      : k === 'done' ? <g key="done" {...stylex.props(pop)}><circle cx="8" cy="8" r="8" fill={c} /><path d="M4.8 8.2l2.2 2.2 4.2-4.6" fill="none" stroke="var(--p-bg)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" {...stylex.props(moved > 0 && u.tick)} /></g>
      : <g key="open" {...stylex.props(moved > 0 && u.fadeIn)}><circle cx="8" cy="8" r="7" fill="none" stroke={c} strokeWidth="1.8" style={T} /><clipPath id={id}><circle cx="8" cy="8" r="5" /></clipPath><rect x="3" width="10" y={13 - 10 * n} height={10 * n} fill={c} clipPath={`url(#${id})`} style={T} /></g>}
  </svg>;
}
// a step that needs a file asks for it, and is done once it's on
function pickThen(f: Flow, s: Step) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.pdf,.doc,.docx,.xls,.xlsx,.txt,image/*';
  i.onchange = async () => { const x = i.files?.[0]; if (!x) return; await addFile(f, s.id, x); const nf = B.flows.find(y => y.id === f.id); if (nf) stepAct(nf, s.id, { state: 'done' }); }; i.click(); }
// tapping the circle moves the step on: not started, doing, done; tapping a done step takes it back
export function tapStep(f: Flow, s: Step) { const k = look(s, f.steps);
  if (k === 'waiting') return toast('Waiting on another step');
  if (k === 'done' || k === 'skipped') return stepAct(f, s.id, { state: 'open' });
  if (k === 'stuck') return stepAct(f, s.id, { state: 'doing' });
  if (k === 'doing' || k === 'needsfile') { if (s.needs_doc && !(s.files || []).length) return pickThen(f, s);
    return stepAct(f, s.id, { state: 'done' }); }
  stepAct(f, s.id, { state: 'doing' }); }
// tapping the circle opens every status to pick from, as Linear does (Hayden, 14 Dec); 1 to 5 picks by key.
// Urgent (Hayden, 14 Dec: was Stuck) asks why; Done on a step that needs a file asks for the file first.
const STATES: { v: string; label: string; k: Look; n: number }[] = [
  { v: 'open', label: 'Not started', k: 'ready', n: 0 }, { v: 'doing', label: 'Doing', k: 'doing', n: 0.5 }, { v: 'done', label: 'Done', k: 'done', n: 1 },
  { v: 'stuck', label: 'Urgent', k: 'stuck', n: 0 }, { v: 'skipped', label: 'Skipped', k: 'skipped', n: 0 }];
// HAY-114 (Hayden, 16 Dec: "make it a 10"): one tap on the circle ticks a step done, as in Microsoft To Do, and a
// small Undo comes up; tapping a done step opens it again. Every status (Doing, Urgent, Skipped) is a hold on a phone
// or a right click away, and the circle at the top of an open step still opens them all on a tap (menu).
const tickOf = (k: Look) => k === 'done' || k === 'skipped' ? 'open' : k === 'waiting' ? '' : 'done';
export function tick(f: Flow, s: Step) { const k = look(s, f.steps), to = tickOf(k);
  if (!to) return toast('Waiting on the stage before');
  if (to === 'done' && s.needs_doc && !(s.files || []).length) return pickThen(f, s);
  const was = s.state === 'done' || s.state === 'skipped' || s.state === 'doing' || s.state === 'stuck' ? s.state : 'open', why = s.reason;
  stepAct(f, s.id, { state: to });
  toast(`${to === 'done' ? 'Done' : 'Open again'}: ${s.name}`, {   // which one, now that messages stack
     label: 'Undo', run: () => { const nf = B.flows.find(y => y.id === f.id); if (nf) stepAct(nf, s.id, { state: was, ...(was === 'stuck' ? { reason: why } : {}) }); } }); }
export function CircleButton({ f, s, px = 20, menu }: { f: Flow; s: Step; px?: number; menu?: boolean }) {
  const k = look(s, f.steps), [at, setAt] = useState<HTMLElement | null>(null), hold = useRef<{ t: number; fired: boolean } | null>(null), to = tickOf(k);
  const stop = () => { if (hold.current) clearTimeout(hold.current.t); };
  return <><button data-hit="" {...stylex.props(u.stBtn)} style={{ width: px + 8, height: px + 8 }} aria-label={menu ? `${s.name}: ${LOOK[k]}. Change status` : to === 'done' ? `Mark done: ${s.name}` : to === 'open' ? `Open again: ${s.name}` : `${s.name}: waiting`} aria-haspopup={menu ? 'menu' : undefined}
    data-tip={menu ? 'Change status' : to === 'done' ? 'Mark done' : to === 'open' ? 'Open again' : 'Waiting'}
    // a hold opens the menu when the finger lifts, and the click that follows is swallowed, so the row behind never opens
    onPointerDown={e => { if (menu || e.pointerType === 'mouse') return; hold.current = { fired: false, t: window.setTimeout(() => { hold.current!.fired = true; navigator.vibrate?.(8); }, 450) }; }}
    onPointerUp={e => { stop(); if (!hold.current?.fired) return; const el = e.currentTarget; hold.current = null; e.preventDefault();
      const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => { removeEventListener('click', eat, { capture: true }); setAt(el); }, 60); }}
    onPointerLeave={stop} onPointerCancel={() => { stop(); hold.current = null; }}
    onContextMenu={e => { e.preventDefault(); e.stopPropagation(); if (hold.current) { hold.current.fired = true; return; } setAt(e.currentTarget); }}
    onClick={e => { e.stopPropagation(); hold.current = null; if (menu) setAt(e.currentTarget); else tick(f, s); }}><Circle f={f} s={s} px={px} /></button>
    {at && <StatusMenu at={at} f={f} s={s} onClose={() => setAt(null)} />}</>;
}
function StatusMenu({ at, f, s, onClose }: { at: HTMLElement; f: Flow; s: Step; onClose: () => void }) {
  const k = look(s, f.steps), cur = k === 'needsfile' || k === 'ready' || k === 'waiting' ? 'open' : k, [why, setWhy] = useState<string | null>(null);
  const pick = (v: string) => { if (v === cur && v !== 'stuck') return onClose();
    if (v === 'stuck') return setWhy(s.reason || '');
    if (v === 'done' && s.needs_doc && !(s.files || []).length) { onClose(); return pickThen(f, s); }
    stepAct(f, s.id, { state: v }); onClose(); };
  useEffect(() => { const key = (e: KeyboardEvent) => { if (why === null && /^[1-5]$/.test(e.key)) { e.preventDefault(); pick(STATES[+e.key - 1].v); } };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true); });
  if (isNext()) return <Anchored plain at={at} onClose={onClose} label="Change status" role="menu" width={why === null ? 204 : 321} stop><div className="np-menu np-full">{why === null
    ? STATES.map(x => <button key={x.v} role="menuitemradio" aria-checked={cur === x.v} className="np-i" data-on={cur === x.v || undefined} onClick={() => pick(x.v)}><CircleArt k={x.k} n={x.n} px={16} /><span>{x.label}</span>{cur === x.v && <Icon name="check" px={16} />}</button>)
    : <><label className="np-c"><input autoFocus value={why} maxLength={200} placeholder=" " aria-label="Why is it urgent" onChange={e => setWhy(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { stepAct(f, s.id, { state: 'stuck', reason: why.trim() }); onClose(); } }} /><small>Why is it urgent</small></label>
      <div className="np-f"><button className="np-b np-no" onClick={() => setWhy(null)}>Back</button><button className="np-b np-go" onClick={() => { stepAct(f, s.id, { state: 'stuck', reason: why.trim() }); onClose(); }}>Mark urgent</button></div></>}</div></Anchored>;
  return <Anchored at={at} onClose={onClose} label="Change status" role="menu" width={260} xs={[u.pop, u.stMenu]} stop>
    {why === null ? <>
      <div {...stylex.props(u.stHead)}>{k === 'waiting' ? 'Waiting for the stage before' : 'Change status'}</div>
      {STATES.map((x, i) => <button key={x.v} role="menuitemradio" aria-checked={cur === x.v} {...stylex.props(u.popItem, cur === x.v && u.stOn)} onClick={() => pick(x.v)}>
        <CircleArt k={x.k} n={x.n} px={16} /><span {...stylex.props(u.popLab)}>{x.label}</span>{cur === x.v && <Icon name="check" px={14} />}<span {...stylex.props(u.stKey)}>{i + 1}</span></button>)}
    </> : <div {...stylex.props(u.stuckBox)}>
      <input {...stylex.props(u.in)} autoFocus value={why} maxLength={200} placeholder="Why is it urgent" aria-label="Why is it urgent" onChange={e => setWhy(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { stepAct(f, s.id, { state: 'stuck', reason: why.trim() }); onClose(); } }} />
      <div {...stylex.props(u.stuckRow)}><button {...stylex.props(u.btn)} onClick={() => setWhy(null)}>Back</button><span {...stylex.props(u.grow)} />
        <button {...stylex.props(u.btn, u.btnBadFill)} onClick={() => { stepAct(f, s.id, { state: 'stuck', reason: why.trim() }); onClose(); }}>Urgent</button></div></div>}
  </Anchored>;
}
// a person as a name chip with their initial (Hayden's pick, 13 Dec)
export const NameChip = ({ name, onClick, short }: { name?: string; onClick?: (el: HTMLElement) => void; short?: boolean }) => {
  const inner = <><Avatar name={name} px={18} /><span {...stylex.props(u.ncName, !name && u.faint, short && u.ncShort)}>{name || 'Anyone'}</span></>;
  return onClick ? <button data-hit="" {...stylex.props(u.nc, u.ncBtn, short && u.ncList)} aria-label={short ? name || 'Anyone' : undefined} onClick={e => { e.stopPropagation(); onClick(e.currentTarget); }}>{inner}</button> : <span {...stylex.props(u.nc, short && u.ncList)}>{inner}</span>; };
// a date as a small calendar tile: coloured month strip, big day. Red when late, green once booked and done.
export function CalTile({ d, tone, label, onClick }: { d: number | Date | null; tone?: 'late' | 'done' | 'booked'; label?: string; onClick?: (el: HTMLElement) => void }) {
  const t = d == null ? null : new Date(d), mon = t ? t.toLocaleString('en-AU', { month: 'short' }).toUpperCase() : (label || 'DATE'), day = t ? t.getDate() : '+';
  const body = <><b {...stylex.props(u.calM, tone === 'late' && u.calLate, (tone === 'done' || tone === 'booked') && u.calDone, !t && u.calNone)}>{mon}</b><b {...stylex.props(u.calD, !t && u.calDNone)}>{day}</b></>;
  const title = t ? t.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Pick a date';
  return onClick ? <button {...stylex.props(u.cal, u.calBtn)} data-tip={title} aria-label={title} onClick={e => { e.stopPropagation(); onClick(e.currentTarget); }}>{body}</button>
    : <span {...stylex.props(u.cal)} data-tip={title}>{body}</span>; }
export function WhenPick({ date, title, onPick, children }: { date?: string; title: string; onPick: (v: string) => void; children: (open: (el: HTMLElement) => void) => ReactNode }) {
  const [at, setAt] = useState<HTMLElement | null>(null);
  return <>{children(setAt)}{at && <span onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}><TimeWheel at={at} title={title} day={date?.slice(0, 10)} iso={date && date.length > 10 ? new Date(date).toISOString() : undefined} past allDay auto fresh={!date} onGo={v => { setAt(null); onPick(v); }} onClose={() => setAt(null)} /></span>}</>; }   // inside a row that opens on a click: picking a day must not open it
export const whenTxt = (d: string) => { const t = dateOf(d); return t.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') + (d.length > 10 ? ' ' + t.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').replace(':00', '').toLowerCase() : ''); };
// a step's person and date are buttons wherever they show (Hayden, 14 Dec): tap the name to give it to someone,
// tap the date for the wheel. The date is a calendar icon and the day in words, like the follow up button.
// given to someone we have a number for: one press sends it to them
export function tellThem(f: Flow, who: string) { const m = mateOf(who), way = wayOf(m), d = f.steps[0]?.date; if (m && way) toast(`Given to ${short(m.name)}`, { label: WAY[way] + ' it', run: () => openWay(m, way, askMsg(f.about ? { name: f.about } : null, m, f.name, d ? d.slice(0, 10) : null), f.name) }); }
export function StepWho({ f, s, onPick, short }: { f: Flow; s: Step; onPick?: (who: string) => void; short?: boolean }) {
  const [at, setAt] = useState<HTMLElement | null>(null);
  const mates = useShare().people.filter(p => !p.outside).map(p => p.name), names = [...new Set([...people(B.flows).map(p => p.who), ...mates, 'Agent', 'Associate', ...(s.who ? [s.who] : [])])].sort();
  return <><span {...stylex.props(u.whoCol, short && u.whoShort)}><NameChip name={s.who} onClick={setAt} short={short} /></span>{at && <Pop at={at} onClose={() => setAt(null)} onPick={v => { const w = v === '*' ? '' : v; if (onPick) onPick(w); else { stepAct(f, s.id, { who: w }); if (isNext() && w && f.steps.length === 1) tellThem(f, w); } }}
    items={[{ v: '*', label: 'Anyone', icon: <Avatar px={18} />, on: !s.who }, ...names.map(n => ({ v: n, label: n, icon: <Avatar name={n} px={18} />, on: n === s.who }))]} />}</>; }
// one date per task (HAY-114, 16 Dec): in a workflow only the step that holds the task's date shows one; the rest keep the
// column empty so rows still line up
export function StepWhen({ f, s, onPick, short, plain }: { f: Flow; s: Step; onPick?: (d: string) => void; short?: boolean; plain?: boolean }) {
  if (f.steps.length > 1 && !s.needs_date && !s.date) return short ? <span {...stylex.props(u.when, u.whenShort, u.whenGap)} aria-hidden="true" /> : null;
  return <StepWhenBtn f={f} s={s} onPick={onPick} short={short} plain={plain} />; }
// the whole task's date, for the top of a workflow
export const TaskWhen = ({ f, short }: { f: Flow; short?: boolean }) => { const x = dateStep(f.steps); return x ? <StepWhenBtn f={f} s={x} short={short} /> : null; };
function StepWhenBtn({ f, s, onPick, short, plain }: { f: Flow; s: Step; onPick?: (d: string) => void; short?: boolean; plain?: boolean }) {
  const d = dueAt(s), k = look(s, f.steps), late = overdue(s, f.steps) || (f.steps.length > 1 && lateFlow(f) && dateStep(f.steps) === s);
  // Today and Tomorrow in words (HAY-114, Hayden 14 Dec: no hesitating); the weekday is the part a phone drops
  const t = s.date ? dateOf(s.date) : d ? new Date(d) : null, near = t ? dayGap(t) : 99, hm = s.date && s.date.length > 10 && t ? ' ' + t.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').replace(':00', '').toLowerCase() : '';
  const wk = t && near > 1 ? t.toLocaleDateString('en-AU', { weekday: 'short' }) + ' ' : '', rest = !t ? '' : near === 0 ? 'Today' + hm : near === 1 ? 'Tomorrow' + hm : t.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + hm, txt = wk + rest;
  const shown = s.date || (d ? new Date(d - 6e4).toLocaleDateString('en-CA') : undefined);
  return <WhenPick date={shown} title="Pick the date" onPick={v => onPick ? onPick(v) : setSteps(f, f.steps.map(y => y.id === s.id ? { ...y, date: v } : y))}>
    {open => plain ? <button data-hit="" className="n-tw" data-late={t && !finished(s) && d! < Date.now() ? '' : undefined} data-none={txt ? undefined : ''} aria-label={txt ? 'Date ' + txt : 'Add a date'} data-tip={txt ? 'Change the date' : 'Add a date'} onClick={e => { e.stopPropagation(); open(e.currentTarget); }}>{txt ? rest : <Icon name="cal" px={16} />}</button> : <button data-hit="" {...cx(stylex.props(u.when, !txt && u.whenNone, k === 'done' && u.whenDone, short && u.whenShort, short && !txt && u.whenShortNone), txt ? '' : 'hv')} aria-label={txt ? 'Date ' + txt : 'Add a date'} data-tip={txt ? 'Change the date' : f.steps.length > 1 ? 'Add a date for the whole task' : 'Add a date'} onClick={e => { e.stopPropagation(); open(e.currentTarget); }}>
      {short && txt ? <span {...stylex.props(u.wkShort)}><Icon name="cal" px={14} /></span> : <Icon name="cal" px={14} />}{txt ? <span {...stylex.props(u.whenVal, k === 'done' && u.whenDone, late && u.whenLateVal)}>{short ? <><span {...stylex.props(u.wkShort)}>{wk}</span>{rest}</> : txt}</span> : <span {...stylex.props(short && u.wkShort)}>Add a date</span>}</button>}</WhenPick>; }
export const stepCal = (f: Flow, s: Step) => { const d = dueAt(s); if (!d) return null; const k = look(s, f.steps);
  return <CalTile d={s.date ? dateOf(s.date) : d} tone={k === 'done' ? 'done' : overdue(s, f.steps) ? 'late' : s.date ? 'booked' : undefined} />; };
// the joined tab bar, blue when picked (Hayden's pick, 13 Dec)
// on a phone, tabs that have an icon show only the icon (Hayden's pick, 14 Dec)
export function Tabs<T extends string>({ items, on, set }: { items: { v: T; label: string; n?: number; icon?: string }[]; on: T; set: (v: T) => void }) {
  return <div role="tablist" {...stylex.props(u.tabs)}>{items.map(x => <button key={x.v} role="tab" aria-selected={x.v === on} aria-label={x.label} data-tip={x.label} {...stylex.props(u.tab, x.v === on && u.tabOn)} onClick={() => set(x.v)}>
    {x.icon && <span {...stylex.props(u.tabIcon)}><Icon name={x.icon} px={16} /></span>}<span {...stylex.props(!!x.icon && u.tabWord)}>{x.label}</span>{x.n != null && x.n > 0 && <span {...stylex.props(u.tabN, x.v === on && u.tabNOn, !!x.icon && u.tabWord)}>{x.n}</span>}</button>)}</div>;
}

// Linear's status circles: dashed for waiting, empty for ready, half for needs a file, filled for done, stuck and skipped
export function StatusIcon({ k, late, px = 14 }: { k: Look; late?: boolean; px?: number }) {
  const c = k === 'done' ? 'var(--p-done)' : k === 'stuck' ? 'var(--p-late)' : k === 'needsfile' ? 'var(--p-warn)' : k === 'skipped' ? 'var(--p-text4)' : late ? 'var(--p-late)' : k === 'ready' ? 'var(--p-text1)' : 'var(--p-text3)';
  return <svg width={px} height={px} viewBox="0 0 14 14" aria-hidden="true" style={{ flex: 'none' }}>
    {k === 'waiting' && <circle cx="7" cy="7" r="6" fill="none" stroke={c} strokeWidth="1.5" strokeDasharray="2.2 1.8" />}
    {k === 'ready' && <circle cx="7" cy="7" r="6" fill="none" stroke={c} strokeWidth="1.5" />}
    {k === 'doing' && <><circle cx="7" cy="7" r="6" fill="none" stroke="var(--p-warn)" strokeWidth="1.5" /><path d="M1.5 7H12.5A5.5 5.5 0 0 1 1.5 7z" fill="var(--p-warn)" /></>}
    {k === 'needsfile' && <><circle cx="7" cy="7" r="6" fill="none" stroke={c} strokeWidth="1.5" /><path d="M7 3.5A3.5 3.5 0 0 1 7 10.5z" fill={c} /></>}
    {(k === 'done' || k === 'stuck' || k === 'skipped') && <circle cx="7" cy="7" r="7" fill={c} />}
    {k === 'done' && <path d="M4.2 7.2l1.9 1.9 3.7-4" fill="none" stroke="var(--p-bg)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />}
    {k === 'stuck' && <path d="M7 3.8v3.6M7 9.8v.1" stroke="var(--p-bg)" strokeWidth="1.7" strokeLinecap="round" />}
    {k === 'skipped' && <path d="M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4" stroke="var(--p-bg)" strokeWidth="1.5" strokeLinecap="round" />}
  </svg>;
}
// a project's progress ring, as on Linear's projects list
export const Ring = ({ pct, px = 14 }: { pct: number; px?: number }) => { const r = 5.5, c = 2 * Math.PI * r;
  return <svg width={px} height={px} viewBox="0 0 14 14" aria-hidden="true" style={{ flex: 'none' }}><circle cx="7" cy="7" r={r} fill="none" stroke="var(--p-raised2)" strokeWidth="2" />
    <circle cx="7" cy="7" r={r} fill="none" stroke={pct >= 100 ? 'var(--p-done)' : 'var(--p-accent)'} strokeWidth="2" strokeDasharray={`${c * Math.min(1, pct / 100)} ${c}`} transform="rotate(-90 7 7)" strokeLinecap="round" /></svg>; };

// the status icon is the button: a ready step is done with one click, a step that needs a file asks for the file
export function StatusButton({ f, s }: { f: Flow; s: Step }) {
  const lk = look(s, f.steps), pick = useRef<HTMLInputElement>(null);
  if (lk === 'ready') return <button {...stylex.props(u.stBtn)} aria-label={`Mark done: ${s.name}`} data-tip="Mark done" onClick={e => { e.stopPropagation(); stepAct(f, s.id, { state: 'done' }); }}><Circle f={f} s={s} px={14} /></button>;
  if (lk === 'needsfile') return <><button {...stylex.props(u.stBtn)} aria-label={`Attach the file for ${s.name}`} data-tip="Attach the file" onClick={e => { e.stopPropagation(); pick.current?.click(); }}><Circle f={f} s={s} px={14} /></button>
    <input ref={pick} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onClick={e => e.stopPropagation()} onChange={e => { const x = e.target.files?.[0]; e.target.value = ''; if (x) addFile(f, s.id, x); }} /></>;
  return <span {...stylex.props(u.stBtn, u.stStill)} data-tip={LOOK[lk]}><Circle f={f} s={s} px={14} /></span>;
}

// monday's status cell: a solid colour block with the word, which opens the status menu
export function StatusCell({ f, s: st, onStuck }: { f: Flow; s: Step; onStuck: () => void }) {
  const lk = look(st, f.steps), late = overdue(st, f.steps), [at, setAt] = useState<HTMLElement | null>(null), pick = useRef<HTMLInputElement>(null);
  const items = lk === 'waiting' ? [] : lk === 'done' || lk === 'skipped' ? [{ v: 'open', label: 'Reopen', icon: <StatusIcon k="ready" /> }]
    : [...(lk === 'needsfile' ? [{ v: 'file', label: 'Attach the file', icon: <StatusIcon k="needsfile" /> }] : [{ v: 'done', label: 'Done', icon: <StatusIcon k="done" /> }]),
      { v: 'skipped', label: 'Skip', icon: <StatusIcon k="skipped" /> }, ...(lk === 'stuck' ? [{ v: 'open', label: 'Not urgent', icon: <StatusIcon k="ready" /> }] : [{ v: 'stuck', label: 'Urgent', icon: <StatusIcon k="stuck" /> }])];
  return <>
    <button {...stylex.props(u.cell, u[('c_' + (late ? 'late' : lk)) as 'c_done'])} disabled={!items.length} data-tip={lk === 'waiting' ? 'Waiting on another step' : 'Change status'} onClick={e => { e.stopPropagation(); setAt(e.currentTarget); }}>{late ? 'Overdue' : LOOK[lk]}</button>
    {at && <Pop at={at} items={items} onClose={() => setAt(null)} onPick={v => { if (v === 'file') pick.current?.click(); else if (v === 'stuck') onStuck(); else stepAct(f, st.id, { state: v }); }} />}
    <input ref={pick} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={e => { const x = e.target.files?.[0]; e.target.value = ''; if (x) addFile(f, st.id, x); }} />
  </>;
}

export function Pills<T extends string>({ items, on, set }: { items: { v: T; label: string; n?: number }[]; on: T; set: (v: T) => void }) {
  return <div role="tablist" {...stylex.props(u.pills)}>{items.map(x => <button key={x.v} role="tab" aria-selected={x.v === on} {...stylex.props(u.pill, x.v === on && u.pillOn)} onClick={() => set(x.v)}>
    {x.label}{x.n != null && x.n > 0 && <span {...stylex.props(u.pillN)}>{x.n}</span>}</button>)}</div>;
}
type GroupQ = { k?: Look; label: string; n: number; open?: boolean; onToggle?: () => void; add?: () => void; bad?: boolean };
export const Group = (q: GroupQ) => useNarrow() && !q.add ? <PGroup name={q.label} n={q.n} edge={q.bad ? 'var(--p-late)' : undefined} shut={!q.open} onToggle={q.onToggle} /> : <GroupBar {...q} />;
const GroupBar = ({ k, label, n, open, onToggle, add, bad }: GroupQ) =>
  <div {...stylex.props(u.group)}>
    <button {...stylex.props(u.groupBtn)} onClick={onToggle} aria-expanded={open}>
      {onToggle && <span {...stylex.props(u.caret, !open && u.caretShut)}><Icon name="down" px={14} /></span>}
      {k && <StatusIcon k={k} />}<b {...stylex.props(u.groupName, bad && u.groupBad)}>{label}</b><span {...stylex.props(u.groupN)}>{n}</span></button>
    {add && <button {...stylex.props(u.groupAdd)} aria-label={`Add to ${label}`} onClick={add}><Icon name="plus" px={14} /></button>}
  </div>;
// one word names get two letters (Ag, As), so Agent and Associate never look the same
const ini = (n: string) => { const w = n.split(/\s+/).filter(Boolean); return w.length > 1 ? w.slice(0, 2).map(x => x[0]!.toUpperCase()).join('') : (w[0] || '?').slice(0, 2).replace(/^./, c => c.toUpperCase()); };
export const Avatar = ({ name, px: p0 = 18 }: { name?: string; px?: number }) => { const px = useNarrow() ? Math.max(24, p0) : p0;   // two letters in 18px can't be read on a phone
  if (!name) return <span {...stylex.props(u.avEmpty)} style={{ width: px, height: px }} data-tip="Anyone"><Icon name="user" px={px - 6} /></span>;
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 5;
  return <span {...stylex.props(u.av, u[('av' + h) as 'av0'])} style={{ width: px, height: px, fontSize: Math.max(10, Math.round(px * 0.48)) }} data-tip={name}>{ini(name)}</span>; };
export const Chip = ({ icon, children, tone }: { icon?: string; children: ReactNode; tone?: 'warn' | 'bad' }) =>
  <span {...stylex.props(u.chip, tone === 'warn' && u.chipWarn, tone === 'bad' && u.chipBad)}>{icon && <Icon name={icon} px={14} />}{children}</span>;

// one step as a Linear issue row: status, name, then on the right where it is, who, and when it's due
export function StepRow({ f, s, place, on, onOpen }: { f: Flow; s: Step; place?: boolean; on?: boolean; onOpen: () => void }) {
  const lk = look(s, f.steps), late = overdue(s, f.steps), waits = (s.waits || []).filter(w => { const x = f.steps.find(y => y.id === w); return x && x.state !== 'done' && x.state !== 'skipped'; }).length;
  const due = lk === 'done' || f.steps.length > 1 ? '' : late ? 'Overdue' : dueText(s).replace(/^due /, '');
  return <div role="button" tabIndex={0} {...stylex.props(u.row, on && u.rowOn)} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <StatusButton f={f} s={s} />
    <span {...stylex.props(u.rowName, (lk === 'waiting' || lk === 'skipped') && u.faint, lk === 'skipped' && u.struck)}>{s.name}</span>
    {lk === 'stuck' && s.reason && <span {...stylex.props(u.reason)}>{s.reason}</span>}
    <span {...stylex.props(u.grow)} />
    {waits > 0 && <Chip icon="flag" tone="warn">{waits === 1 ? 'Waiting on 1' : `Waiting on ${waits}`}</Chip>}
    {(s.files || []).length > 0 && <Chip icon="clip">{(s.files || []).length}</Chip>}
    {place && <Chip icon={f.icon}>{f.address || f.name}</Chip>}
    <span {...stylex.props(u.due, late && u.dueLate)}>{due}</span>
    <Avatar name={s.who} />
  </div>;
}

// a side panel over the right of the page, like Linear's issue peek
// 16 Dec: Side and Modal sit on Base UI's Dialog (focus kept inside and given back after, Escape closes the top one only)
const keepFocus = (box: { current: HTMLElement | null }) => () => box.current?.contains(document.activeElement) ? false : box.current;
export function Side(q: { children: ReactNode; onClose: () => void; label: string }) { return useNarrow() ? <PhonePage label={q.label} title="Task" onBack={q.onClose}>{q.children}</PhonePage> : <SideBox {...q} />; }
function SideBox({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  return <Dialog.Root open modal onOpenChange={o => { if (!o) onClose(); }}><Dialog.Portal><Dialog.Backdrop ref={out.shade} data-sheet="shade" {...stylex.props(u.sideShade, mo.shade)} />
    <Dialog.Popup ref={useBoth(box, out.panel)} aria-label={label} initialFocus={keepFocus(box)} render={<aside />} {...stylex.props(u.side, u.noRing, mo.panel)}>{children}</Dialog.Popup></Dialog.Portal></Dialog.Root>;
}
// a centred box for starting a workflow and building templates
type ModalQ = { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode; wide?: boolean };
export function Modal(q: ModalQ) { return useNarrow() ? <BottomSheet next={isNext()} title={q.title} onClose={q.onClose} foot={q.foot}>{q.children}</BottomSheet> : <ModalBox {...q} />; }
function ModalBox({ title, onClose, children, foot, wide }: ModalQ) {
  if (isNext()) return <Box next w={wide ? 640 : undefined} label={title} onClose={onClose} layer={60} head={<div className="np-h"><h2>{title}</h2><button aria-label="Close" onClick={onClose}><Icon name="x" px={16} /></button></div>} foot={foot && <div className="np-f" style={{ marginTop: 1 }}>{foot}</div>}>{children}</Box>;
  return <Box label={title} onClose={onClose} xs={[u.modal, wide && u.modalWide]} body={u.mBody} layer={60} head={
    <div {...stylex.props(u.mHead)}><h2 {...stylex.props(u.mTitle)}>{title}</h2><button {...stylex.props(u.x)} aria-label="Close" onClick={onClose}><Icon name="x" px={16} /></button></div>} foot={foot && <div {...stylex.props(u.mFoot)}>{foot}</div>}>{children}</Box>;
}

// a small menu under the control that opened it (above the side panel), with ticks for things that are on
type PopQ = { at: HTMLElement; items: { v: string; label: string; icon?: ReactNode; on?: boolean }[]; onPick: (v: string) => void; onClose: () => void; keep?: boolean };
// (a tap inside it must not also count as a tap on the row it was opened from)
export function Pop(q: PopQ) { return useNarrow() ? <span onClick={e => e.stopPropagation()}><PhoneMenu items={q.items} onClose={q.onClose} onPick={v => { q.onPick(v); if (!q.keep) q.onClose(); }} /></span> : <PopBox {...q} />; }
function PopBox({ at, items, onPick, onClose, keep }: PopQ) {
  useLit(at);
  if (isNext()) return <BMenu.Root open onOpenChange={o => { if (!o) onClose(); }}><BMenu.Portal><BMenu.Positioner anchor={at} side="bottom" align="start" sideOffset={0} collisionPadding={8} {...stylex.props(u.popAt)}>
    <BMenu.Popup ref={out.pop} onKeyDownCapture={byNumber(items.map(x => x.label), i => { onPick(items[i].v); if (!keep) onClose(); })} {...cx(stylex.props(mo.pop), 'np-menu')} style={{ minWidth: Math.max(at.offsetWidth, 204) }}>
      {items.map(x => keep ? <BMenu.CheckboxItem key={x.v} checked={!!x.on} closeOnClick={false} className="np-i" data-on={x.on || undefined} onClick={() => onPick(x.v)}>{x.icon}<span>{x.label}</span>{x.on && <Icon name="check" px={16} />}</BMenu.CheckboxItem>
        : <BMenu.Item key={x.v} closeOnClick={false} className="np-i" data-on={x.on || undefined} data-bad={/^(delete|remove)/i.test(x.label) || undefined} onClick={() => { onPick(x.v); onClose(); }}>{x.icon}<span>{x.label}</span>{x.on && <Icon name="check" px={16} />}</BMenu.Item>)}
      {!items.length && <div className="np-gl" style={{ paddingBottom: 12 }}>Nothing to pick</div>}
    </BMenu.Popup></BMenu.Positioner></BMenu.Portal></BMenu.Root>;
  return <BMenu.Root open onOpenChange={o => { if (!o) onClose(); }}>
    <BMenu.Portal><BMenu.Positioner anchor={at} side="bottom" align="start" sideOffset={4} collisionPadding={8} {...stylex.props(u.popAt)}>
      <BMenu.Popup ref={out.pop} onKeyDownCapture={byNumber(items.map(x => x.label), i => { onPick(items[i].v); if (!keep) onClose(); })} {...stylex.props(u.pop, mo.pop, u.popPlaced)} style={{ width: Math.min(260, innerWidth - 16) }}>
        {items.map(x => keep
          ? <BMenu.CheckboxItem key={x.v} checked={!!x.on} closeOnClick={false} {...stylex.props(u.popItem)} onClick={() => onPick(x.v)}>{x.icon}<span {...stylex.props(u.popLab)}>{x.label}</span>{x.on && <Icon name="check" px={14} />}</BMenu.CheckboxItem>
          : <BMenu.Item key={x.v} closeOnClick={false} {...stylex.props(u.popItem)} onClick={() => { onPick(x.v); onClose(); }}>{x.icon}<span {...stylex.props(u.popLab)}>{x.label}</span>{x.on && <Icon name="check" px={14} />}</BMenu.Item>)}
        {!items.length && <span {...stylex.props(u.popNone)}>Nothing to pick</span>}
      </BMenu.Popup></BMenu.Positioner></BMenu.Portal></BMenu.Root>;
}

const growIn = stylex.keyframes({ '0%': { opacity: .3, transform: 'scale(.6)' }, '60%': { opacity: 1, transform: 'scale(1.08)' }, '100%': { opacity: 1, transform: 'none' } });
const pingOut = stylex.keyframes({ from: { opacity: .55, transform: 'scale(1)' }, to: { opacity: 0, transform: 'scale(1.9)' } });
const tickDraw = stylex.keyframes({ from: { strokeDashoffset: 1 }, to: { strokeDashoffset: 0 } });
const fadeIn = stylex.keyframes({ from: { opacity: 0, transform: 'scale(.8)' }, to: { opacity: 1, transform: 'none' } });
export const cx = (p: { className?: string; style?: object }, c: string) => ({ ...p, className: ((p.className || '') + ' ' + c).trim() });
export const u = stylex.create({
  growIn: { transformOrigin: '8px 8px', animationName: { default: growIn, '@media (prefers-reduced-motion: reduce)': 'none' }, animationDuration: '260ms', animationTimingFunction: EASE },
  ping: { transformOrigin: '8px 8px', opacity: 0, pointerEvents: 'none', animationName: { default: pingOut, '@media (prefers-reduced-motion: reduce)': 'none' }, animationDuration: '480ms', animationTimingFunction: EASE, animationDelay: '60ms', animationFillMode: 'both' },
  tick: { animationName: { default: tickDraw, '@media (prefers-reduced-motion: reduce)': 'none' }, animationDuration: '200ms', animationTimingFunction: EASE, animationDelay: '70ms', animationFillMode: 'both' },
  fadeIn: { transformOrigin: '8px 8px', animationName: { default: fadeIn, '@media (prefers-reduced-motion: reduce)': 'none' }, animationDuration: '160ms', animationTimingFunction: EASE },
  ncList: { fontSize: { default: size.md, '@media (max-width: 700px)': size.xs }, fontWeight: { default: 400, '@media (max-width: 700px)': 600 } },
  nc: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '24px', paddingLeft: '3px', paddingRight: space.s3, backgroundColor: 'transparent', color: color.text2, fontSize: size.xs, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0, maxWidth: '160px', borderWidth: 0, fontFamily: 'inherit' },
  ncBtn: { cursor: 'pointer', backgroundColor: { default: 'transparent', ':hover': color.hover } },
  ncName: { overflow: 'hidden', textOverflow: 'ellipsis' },
  // on a phone, inside the step line, a person is just their initial and the date only as wide as it is, so the step name gets the room (HAY-114)
  ncShort: { display: { default: null, '@media (max-width: 700px)': 'none' } },
  // a default of null would wipe the column width at every size (Hayden, 14 Dec: keep the columns even)
  // the step line (HAY-114): person and date keep the same width on every row, so they line up down the page whether or
  // not a step has a date; on a phone the person is their initial and the date drops the weekday
  whoShort: { width: { default: '104px', '@media (max-width: 700px)': '26px' } },
  // 24 Dec: on a phone the date is only its words at the end of the row, no box; a task with no date shows nothing (open it to add one)
  whenShort: { width: { default: '124px', '@media (max-width: 700px)': 'auto' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': 0 }, gap: { default: space.s2, '@media (max-width: 700px)': '6px' }, backgroundColor: { default: color.raised, ':hover': color.raised2, '@media (max-width: 700px)': 'transparent' } },
  // an empty date on a phone is just a faint calendar icon, no box (there's no room for the words)
  whenShortNone: { display: { default: null, '@media (max-width: 700px)': 'none' }, color: color.text3 },
  wkShort: { display: { default: null, '@media (max-width: 700px)': 'none' } },
  whoCol: { display: 'flex', width: '120px', flexShrink: 0 },
  when: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '28px', width: '136px', paddingInline: space.s3, flexShrink: 0, borderWidth: 0, borderRadius: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text3, fontSize: size.sm, fontFamily: 'inherit', whiteSpace: 'nowrap', cursor: 'pointer', fontVariantNumeric: 'tabular-nums' },
  whenVal: { color: color.text1, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' },
  whenLateVal: { color: color.late },
  whenGap: { display: { default: null, '@media (max-width: 700px)': 'none' }, backgroundColor: { default: 'transparent', ':hover': 'transparent' }, cursor: 'default', width: { default: '124px', '@media (max-width: 700px)': '0px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': '0px' } },
  whenNone: { color: color.text3 }, whenDone: { color: color.text3 }, whenLate: { color: color.late, display: 'inline-flex' },
  cal: { width: '34px', flexShrink: 0, display: 'inline-flex', flexDirection: 'column', textAlign: 'center', backgroundColor: color.raised, borderWidth: 0, padding: 0, fontFamily: 'inherit', color: color.text1, overflow: 'hidden' },
  calBtn: { cursor: 'pointer', backgroundColor: { default: color.raised, ':hover': color.raised2 } },
  calM: { display: 'block', fontSize: '9px', lineHeight: '13px', letterSpacing: '0.3px', backgroundColor: color.raised2, color: color.text2 },
  calLate: { backgroundColor: color.late, color: color.onColour }, calDone: { backgroundColor: color.raised2, color: color.text3 }, calNone: { backgroundColor: color.raised2, color: color.text3 },
  calD: { display: 'block', fontSize: size.md, lineHeight: '20px' }, calDNone: { color: color.text3 },
  tabs: { display: 'flex', gap: '2px', minWidth: 0, flexGrow: 1 },
  tab: { flexGrow: 1, flexBasis: 0, minWidth: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, height: '36px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  tabOn: { backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1 },
  tabIcon: { display: { default: 'none', '@media (max-width: 700px)': 'grid' }, placeItems: 'center' },
  tabWord: { display: { default: 'inline', '@media (max-width: 700px)': 'none' } },
  tabN: { color: color.text3, fontWeight: 600 }, tabNOn: { color: color.text2 },
  cell: { width: '100%', height: '100%', minHeight: '36px', display: 'grid', placeItems: 'center', borderWidth: 0, color: color.onColour, fontSize: size.xs, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap', paddingInline: space.s2 },
  c_done: { backgroundColor: color.done }, c_ready: { backgroundColor: color.accent }, c_needsfile: { backgroundColor: color.warn }, c_stuck: { backgroundColor: color.late }, c_late: { backgroundColor: color.late },
  c_waiting: { backgroundColor: color.raised2, color: color.text2, cursor: 'default' }, c_skipped: { backgroundColor: color.raised2, color: color.text3 },
  pop: { position: 'fixed', zIndex: 71, maxHeight: '320px', overflowY: 'auto', paddingBlock: space.s2, backgroundColor: color.raised, borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong, borderRadius: 0, display: 'flex', flexDirection: 'column' },
  popItem: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: { default: '34px', '@media (max-width: 700px)': '48px' }, paddingInline: { default: space.s4, '@media (max-width: 700px)': 0 }, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, fontSize: { default: size.sm, '@media (max-width: 700px)': size.md }, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  popLab: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  popNone: { padding: space.s4, color: color.text3, fontSize: size.sm },
  // pills, as Linear's view tabs
  pills: { display: 'flex', gap: space.s1, flexShrink: 0 },
  pill: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s3, borderWidth: '1px', borderStyle: 'solid', borderColor: 'transparent', borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  pillOn: { backgroundColor: { default: color.raised2, ':hover': color.raised3 }, borderColor: color.line, color: color.text1 },
  pillN: { color: color.text3, fontWeight: 500 },
  // group headers
  // flat on the page like Settings (HAY-114, Hayden 14 Dec: more relaxed and tidy): no band, a thin line under
  group: { display: 'flex', alignItems: 'center', height: '36px', paddingInline: space.s3, backgroundColor: color.bg, boxShadow: `inset 0 -1px 0 ${color.line}`, position: 'sticky', top: 0, zIndex: 1 },
  groupBtn: { display: 'flex', alignItems: 'center', gap: space.s3, flexGrow: 1, height: '100%', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' , '--caret': { default: null, ':hover': color.text1 } },
  caret: { display: 'grid', placeItems: 'center', color: `var(--caret, ${color.text3})`, width: '12px', transition: { default: 'none', [MOVE]: `transform 160ms ${EASE}` } }, caretShut: { transform: 'rotate(-90deg)' },
  groupName: { fontSize: size.sm, fontWeight: 600 }, groupBad: { color: color.late }, groupN: { fontSize: size.sm, color: color.text3 },
  groupAdd: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, cursor: 'pointer' },
  // rows
  row: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s4, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: 'transparent', ':hover': color.hover }, cursor: 'pointer', color: color.text1, outline: 'none', minWidth: 0 },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  rowName: { fontSize: size.sm, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flexShrink: 1 },
  reason: { fontSize: size.sm, color: color.badText, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, flexShrink: 2 },
  faint: { color: color.text3 }, struck: { textDecoration: 'line-through' },
  grow: { flexGrow: 1, minWidth: space.s3 },
  stBtn: { width: '24px', height: '24px', flexShrink: 0, userSelect: 'none', WebkitTouchCallout: 'none', touchAction: 'manipulation', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: 0, padding: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, cursor: 'pointer' },
  stStill: { cursor: 'inherit', backgroundColor: 'transparent' },
  chip: { display: { default: 'inline-flex', '@media (max-width: 700px)': 'none' }, alignItems: 'center', gap: space.s2, height: '22px', paddingInline: space.s3, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: '11px', color: color.text2, fontSize: size.xs, fontWeight: 500, whiteSpace: 'nowrap', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', flexShrink: 0 },
  chipWarn: { color: color.warnText }, chipBad: { color: color.badText },
  due: { fontSize: size.xs, color: color.text3, width: '64px', textAlign: 'right', flexShrink: 0, whiteSpace: 'nowrap' }, dueLate: { color: color.badText, fontWeight: 600 },
  av: { borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.onColour, fontWeight: 600, lineHeight: 1 },
  av0: { backgroundColor: color.raised2, color: color.text1 }, av1: { backgroundColor: color.raised2, color: color.text1 }, av2: { backgroundColor: color.raised2, color: color.text1 }, av3: { backgroundColor: color.raised2, color: color.text1 }, av4: { backgroundColor: color.raised2, color: color.text1 },
  avEmpty: { borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, borderWidth: '1px', borderStyle: 'dashed', borderColor: color.text4, color: color.text4, boxSizing: 'border-box' },
  // side panel and modal
  sideShade: { position: 'fixed', inset: 0, zIndex: 50 },
  side: { position: 'fixed', top: '8px', right: '8px', bottom: '8px', zIndex: 51, width: 'min(520px, calc(100vw - 16px))', display: 'flex', flexDirection: 'column', backgroundColor: color.bg, borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong, borderRadius: 0, overflow: 'hidden' },   // square, like the rest of the app (Hayden, 14 Dec)
  shade: { position: 'fixed', inset: 0, zIndex: 60, backgroundColor: color.shade, display: 'grid', placeItems: 'start center', paddingTop: '6vh' },
  noRing: { outline: 'none' },
  popAt: { zIndex: 80 },   // LAYER in ui/float.tsx (StyleX can't read an imported constant)
  popPlaced: { position: 'relative' },
  modal: { width: 'min(560px, calc(100vw - 24px))', maxHeight: '88vh', borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong },
  modalWide: { width: 'min(860px, calc(100vw - 24px))' },
  mHead: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingInline: space.s5, flexShrink: 0 },
  mTitle: { margin: 0, fontSize: size.sm, fontWeight: 600, flexGrow: 1, color: color.text2 },
  x: { width: { default: '28px', '@media (max-width: 700px)': '44px' }, height: { default: '28px', '@media (max-width: 700px)': '44px' }, flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, cursor: 'pointer' },
  mBody: { gap: space.s3, paddingInline: space.s5, paddingBottom: space.s4 },
  mFoot: { display: 'flex', justifyContent: 'flex-end', gap: space.s3, paddingInline: space.s5, paddingBlock: space.s4, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, flexShrink: 0 },
  // buttons and boxes, Linear sized
  btn: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, height: { default: '32px', '@media (max-width: 700px)': '44px' }, flexGrow: { default: null, '@media (max-width: 700px)': 1 }, paddingInline: space.s4, borderWidth: { default: '1px', '@media (max-width: 700px)': 0 }, borderStyle: 'solid', borderColor: color.line, borderRadius: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  btnAcc: { backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 }, borderColor: 'transparent', color: color.onColour },
  btnBad: { color: color.badText },
  btnBadFill: { backgroundColor: { default: color.late, ':hover': color.late }, borderColor: 'transparent', color: color.onColour },
  stuckBox: { display: 'flex', flexDirection: 'column', padding: space.s3, gap: space.s2 }, stuckRow: { display: 'flex', gap: space.s2 },
  stMenu: { maxHeight: 'none' }, stHead: { paddingInline: space.s4, paddingBlock: space.s3, fontSize: size.sm, color: color.text3, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, marginBottom: space.s1 },
  stOn: { backgroundColor: { default: color.raised2, ':hover': color.raised3 } }, stKey: { color: color.text3, fontSize: size.sm, width: '14px', textAlign: 'right' },
  in: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, flexShrink: 0, minWidth: 0, width: '100%', boxSizing: 'border-box', paddingInline: space.s3, borderWidth: { default: '1px', '@media (max-width: 700px)': 0 }, borderStyle: 'solid', borderColor: { default: 'transparent', ':focus': color.accent }, borderRadius: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: `inset 3px 0 0 ${color.accent}`, '@media (max-width: 700px)': { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` } }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit' },
  ghostIn: { height: '32px', minWidth: 0, width: '100%', boxSizing: 'border-box', paddingInline: space.s2, borderWidth: 0, borderRadius: 0, outline: 'none', backgroundColor: { default: 'transparent', ':hover': color.hover, ':focus': color.surface }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit' },
  lab: { fontSize: size.xs, color: color.text3, fontWeight: 600 },
  empty: { padding: space.s7, color: color.text3, textAlign: 'center', fontSize: size.sm },
});
