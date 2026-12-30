// Tasks (Hayden's picks, 13 Dec): a joined tab bar with a green New, then My tasks as a list where each task's circle
// shows how far along it is (tap it to move on), Workflows as filled blocks with their stages as a line of dots, Team,
// and Templates. Opening a workflow shows its steps on a line with the step you pick open beside it; opening a
// template shows it on that same screen to edit.
import { isNext } from '../next/look';
import { PhonePage } from '../ui/phone';
import { isPhone, useNarrow } from '../ui/stack';
import { flow as glides } from '../ui/motion';
import * as stylex from '@stylexjs/stylex';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useKept as useScroll } from '../ui/keep';
import { cameBack } from '../ui/leave';
import { Marked } from '../ui/marked';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, Skeleton, Empty } from '../ui/parts';
import { useBoards, PENDING, saveTpl, startFlow, reassignAll } from '../tasks/store';
import { toast } from '../live';
import { look, isReady, overdue, holding, finished, dueAt, dayGap, dateStep, type Flow, type Step, type Tpl } from '../tasks/logic';
import { Tabs, Group, CircleButton, NameChip, StepWho, StepWhen, TaskWhen, cx, CircleArt, stepCal, Avatar, Pop, WhenPick, whenTxt, u } from '../tasks/ui';
import { FlowView, health, StageDots } from '../tasks/FlowView';
import { StepPanel } from '../tasks/StepPanel';
import { StartSheet } from '../tasks/Templates';
import { askMate, useAt } from '../next/share';
import { useWhose, setWhose } from '../tasks/who';
import { useVisit } from '../ui/visit';
import { mateOf, noteText, openWay, remindMsg, shareSave, short, useShare, wayOf } from '../share';

type Tab = 'mine' | 'flows';
function useKept<T extends string>(k: string, d: T): [T, (v: T) => void] { const [v, set] = useState<T>(() => { try { return (localStorage.getItem(k) as T) || d; } catch { return d; } });
  return [v, (x: T) => { set(x); try { localStorage.setItem(k, x); } catch { /* */ } }]; }

// 24 Dec: on a phone a task, and a workflow, are pages over the list, one on top of the other in the order they were opened
type Pg = { k: number; id: number; step?: string; full?: boolean };
let pgk = 0;
export function TasksScreen() { const narrow = useNarrow(), [pages, setPages0] = useVisit<Pg[]>('tasks/pages', []), pg0 = useRef(pages); pg0.current = pages; const setPages = (f: Pg[] | ((p: Pg[]) => Pg[])) => setPages0(pg0.current = typeof f === 'function' ? f(pg0.current) : f);
 
  const push = (id: number, step?: string, full?: boolean) => setPages(p => [...p, { k: pgk = Math.max(pgk, ...p.map(x => x.k)) + 1, id, step, full }]), pop = (k: number) => setPages(p => p.filter(x => x.k !== k));
  const B = useBoards(), [tab0, setTab] = useKept<Tab>('dp_ttab', 'mine'), tab: Tab = tab0 === 'flows' ? 'flows' : 'mine', who = useWhose(), setWho = setWhose, [q, setQ] = useState(''), [finding, setFinding] = useState(false), [hand, setHand] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useVisit<{ id: number; step?: string } | null>('tasks/open', null), [step, setStep] = useVisit<{ f: number; s: string } | null>('tasks/step', null);
  const [start, setStart] = useState<{ t?: Tpl | null; at?: { address?: string; property_id?: number | null } } | null>(null), [editTpl, setEditTpl] = useState<Tpl | null | undefined>(undefined);
  useEffect(() => { const f = () => setStart({}); addEventListener('v2startflow', f); return () => removeEventListener('v2startflow', f); }, []);
  useEffect(() => { const take = () => { if (PENDING.open) { if (isPhone()) setPages([{ k: ++pgk, id: PENDING.open, step: PENDING.step, full: !!PENDING.step }]); else setOpen({ id: PENDING.open }); delete PENDING.open; delete PENDING.step; } if (PENDING.start) { setStart({ at: PENDING.start }); delete PENDING.start; } };
    take(); addEventListener('v2taskspending', take); return () => removeEventListener('v2taskspending', take); }, []);
  const live = B.flows.filter(f => f.status !== 'archived'), run = live.filter(f => f.status === 'running');
  const all = useMemo(() => live.flatMap(f => f.steps.map(s => ({ f, s, lk: look(s, f.steps) }))), [live]);
  const todo = (x: X) => x.f.status === 'running' && (isReady(x.lk) || x.lk === 'stuck');
  // everyone with something to do, busiest first, so anyone's list is one tap away
  const ppl = useMemo(() => { const m = new Map<string, number>(); for (const x of all) { const n = (x.s.who || '').trim() || 'Anyone'; if (todo(x)) m.set(n, (m.get(n) || 0) + 1); else if (!m.has(n) && !finished(x.s)) m.set(n, 0); }
    return [...m.entries()].filter(([n, c]) => n !== 'Anyone' || c > 0).sort((a, b) => (a[0] === 'Anyone' ? 1 : 0) - (b[0] === 'Anyone' ? 1 : 0) || a[0].localeCompare(b[0])); }, [all]);
  const whoOf = (x: X) => (x.s.who || '').trim() || 'Anyone';
  const ql = q.trim().toLowerCase(), match = (x: X) => !ql || [x.s.name, x.f.address, x.f.name, x.s.who].some(v => (v || '').toLowerCase().includes(ql));
  const shown = all.filter(x => (!who || whoOf(x) === who) && match(x));
  // workflows in the same list: the ones that have a step for the person picked, or match what's typed
  const flowsShown = run.filter(f => (f.steps.length > 1 || f.address) && (!who || f.steps.some(x => ((x.who || '').trim() || 'Anyone') === who)) && (!ql || [f.address, f.name].some(v => (v || '').toLowerCase().includes(ql)) || f.steps.some(x => x.name.toLowerCase().includes(ql))));
  const flow = open ? live.find(f => f.id === open.id) || null : null, stepF = step ? live.find(f => f.id === step.f) : null, stepS = stepF?.steps.find(s => s.id === step!.s);
  // back at the list: it's where you left it, and the task you had open is lit for a moment
  const body = useScroll('tasks', glides), came = useRef(''), away = !!open || !!step || !!pages.length, wasAway = useRef(false), from = useCallback((k: string) => { came.current = k; }, []);
  useLayoutEffect(() => { if (!away && wasAway.current && came.current) cameBack([came.current]); wasAway.current = away; }, [away]);
  if (!B.loaded) return <Skeleton rows={6} />;
  const editing = () => { const t = editTpl, fake: Flow = { id: -(t?.id || 1), name: t?.name || 'New template', icon: t?.icon || 'check', steps: t?.steps.map(x => ({ ...x })) || [{ id: 'a', name: 'First step', who: '', waits: [] }], status: 'running', started_at: new Date().toISOString() };
    return <FlowView key={'t' + (t?.id || 'new')} tpl f={fake} onBack={() => setEditTpl(undefined)} onSaveTpl={async d => !!await saveTpl({ id: t?.id, key: t?.key, name: d.name.trim() || 'New template', icon: d.icon, steps: d.steps })} />; };
  if (editTpl !== undefined && !narrow) return editing();
  if (flow && !(stepF && stepS)) return <FlowView key={flow.id} f={flow} openStep={open?.step} onBack={() => setOpen(null)} onFull={id => setStep({ f: flow.id, s: id })} />;
  // one task open: it fills the screen; where it sits is one line at the top
  if (stepF && stepS) return <div {...stylex.props(s.wrap)}>
    <div {...stylex.props(s.pageTop)}><Back onClick={() => { if (open && open.id === stepF.id) setOpen({ id: stepF.id, step: stepS.id }); setStep(null); }} label={open && open.id === stepF.id ? 'Back to the workflow' : 'Back to tasks'} px={14}>{open && open.id === stepF.id ? (stepF.address || stepF.name) : 'Tasks'}</Back></div>
    <div {...stylex.props(s.body)}><StepPanel key={stepF.id + stepS.id} focus f={stepF} x={stepS} onClose={() => setStep(null)} onOpenFlow={stepF.steps.length > 1 ? () => { setStep(null); setOpen({ id: stepF.id, step: stepS.id }); } : undefined} /></div></div>;
  return <div {...stylex.props(s.wrap)}>
    {/* 29 Dec, the new look (Hayden: "just have tasks"): no boxes along the top, whose tasks is one word in the top bar and finding is the search there */}
    {/* one row (Hayden, 14 Dec: simplify): whose tasks, and find. Tasks and workflows share one list. New is the + at the top. */}
    {!isNext() && <div {...stylex.props(s.bar)}>
      {(finding ? <label {...stylex.props(s.search)}><Icon name="search" px={14} /><input {...stylex.props(s.searchIn)} autoFocus value={q} onChange={e => setQ(e.target.value)} onBlur={() => { if (!q) setFinding(false); }} placeholder="Find a task, home or person" aria-label="Find a task" />
          <button {...stylex.props(u.x)} aria-label="Stop finding" onClick={() => { setQ(''); setFinding(false); }}><Icon name="x" px={14} /></button></label>
        : <><div {...stylex.props(s.people)} role="radiogroup" aria-label="Whose tasks">
          <button data-hit="" role="radio" aria-checked={!who} {...stylex.props(s.pChip, !who && s.pOn)} onClick={() => setWho('')}>Everyone<span {...stylex.props(s.pN)}>{all.filter(todo).length}</span></button>
          {ppl.map(([n, c]) => <button key={n} data-hit="" role="radio" aria-checked={who === n} {...stylex.props(s.pChip, who === n && s.pOn)} onClick={() => setWho(who === n ? '' : n)}>{n}<span {...stylex.props(s.pN)}>{c}</span></button>)}
        </div>{who && who !== 'Anyone' && <button data-hit="" {...stylex.props(s.findBtn)} aria-label={`Hand ${who}'s tasks to someone else`} data-tip="Hand over" onClick={e => setHand(e.currentTarget)}><Icon name="users" px={16} /></button>}
        {!narrow && <button data-hit="" {...stylex.props(s.findBtn)} aria-label="Find a task" data-tip="Find a task" onClick={() => setFinding(true)}><Icon name="search" px={16} /></button>}</>)}
    </div>}
    {B.error && <div {...stylex.props(s.err)}><Icon name="warn" px={16} />{B.error}</div>}
    <div ref={body} {...stylex.props(s.body)}>
      <AddTask tpl={B.tpls.find(t => t.key === 'task')} names={[...new Set([...ppl.map(p => p[0]).filter(n => n !== 'Anyone'), 'Agent', 'Associate'])]} who={who} />
      {isNext() ? <JustTasks items={shown} one={!!who} onOpen={x => { if (x.f.lead_id && x.f.steps.length === 1) return void dispatchEvent(new CustomEvent('v2lead', { detail: { id: x.f.lead_id, back: 'tasks' } })); from(`task-${x.f.id}-${x.s.id}`); if (narrow) push(x.f.id, x.s.id, true); else setStep({ f: x.f.id, s: x.s.id }); }} />
        : !live.length ? <Empty line="Nothing to do yet" action="Start a workflow" onClick={() => setStart({})} /> : <MyTasks items={shown} one={!!who} q={q} onOpen={x => { from(`task-${x.f.id}-${x.s.id}`); if (narrow) return push(x.f.id, x.s.id, true); if (x.f.steps.length > 1) setOpen({ id: x.f.id, step: x.s.id }); if (x.f.steps.length < 2 || !matchMedia('(min-width: 900px)').matches) setStep({ f: x.f.id, s: x.s.id }); }} searching={!!ql}
        flows={flowsShown} onOpenFlow={f => { from(`flow-${f.id}`); if (narrow) push(f.id); else setOpen({ id: f.id }); }} />}
    </div>
    {hand && <Pop at={hand} onClose={() => setHand(null)} onPick={async to => { const n = await reassignAll(who, to); toast(`${n} task${n === 1 ? '' : 's'} handed to ${to}`); setWho(to); }}
      items={[...new Set([...ppl.map(p => p[0]), 'Agent', 'Associate'])].filter(n => n !== who && n !== 'Anyone').map(n => ({ v: n, label: `Hand to ${n}`, icon: <Avatar name={n} px={18} /> }))} />}
    {start && <StartSheet tpls={B.tpls} first={start.t} at={start.at} onEditTpl={t => { setStart(null); setEditTpl(t); }} onClose={() => setStart(null)} onStarted={f => { setStart(null); if (f && f.steps.length > 1) { if (narrow) push(f.id); else setOpen({ id: f.id }); } }} />}
    {narrow && pages.map(g => { const f = live.find(x => x.id === g.id), x = g.full ? f?.steps.find(y => y.id === g.step) : null; if (!f || (g.full && !x)) return null; const back = () => pop(g.k);
      return x ? <PhonePage key={g.k} label={x.name} title="Task" onBack={back} line={false}><StepPanel focus f={f} x={x} onClose={back} onOpenFlow={f.steps.length > 1 ? () => push(f.id, x.id) : undefined} /></PhonePage>
        : <FlowView key={g.k} f={f} openStep={g.step} onBack={back} onFull={id => push(f.id, id, true)} />; })}
    {narrow && editTpl !== undefined && editing()}
  </div>;
}

// Add a task, as in Microsoft To Do (Hayden, 14 Dec): type it, then only a date and who it's for. It's a single task,
// so it sits in the list by its date with everything else.
function AddTask({ tpl, names, who }: { tpl?: Tpl; names: string[]; who: string }) {
  const [name, setName] = useState(''), [date, setDate] = useState(''), [to, setTo] = useState(who), [at, setAt] = useState<HTMLElement | null>(null), [busy, setBusy] = useState(false), box = useRef<HTMLInputElement>(null), at2 = useAt({ value: name, set: setName, box, about: null }), next = isNext(), named = next && at2.caps.length > 0, mates = useShare().people.filter(p => !p.outside).map(p => p.name);
  useEffect(() => setTo(who), [who]);
  const add = async () => { if (named) return at2.save(null); const n = name.trim(); if (!n || !tpl || busy) return; setBusy(true);
    await startFlow(tpl, { name: n, steps: [{ id: 'a', name: n, who: to, waits: [], ...(date ? { date } : {}) }] }); setBusy(false); setName(''); setDate(''); };
  return <div className="n-aw" data-down=""><div ref={glides} {...stylex.props(s.add, next && s.addN)}>
    <div {...stylex.props(s.addTop, next && s.addTopN)}><span {...stylex.props(s.addPlus)}><Icon name="plus" px={16} /></span><input ref={box} {...stylex.props(s.addIn)} value={name} maxLength={120} placeholder="Add a task" aria-label="Add a task" onChange={e => setName(e.target.value)} onKeyDown={e => { if (next && at2.bar.onKey(e)) return; if (e.key === 'Enter') add(); if (e.key === 'Escape') setName(''); }} /></div>
    {next && <div className="n n-tset">{at2.pops}</div>}
    {name.trim() !== '' && <div {...stylex.props(s.addBar)}>
      {!named && <><WhenPick date={date || undefined} title="When" onPick={setDate}>{open => <button {...stylex.props(s.addTool, !!date && s.addToolOn)} aria-label="When" data-tip="When" onClick={e => open(e.currentTarget)}><Icon name="cal" px={16} />{date && whenTxt(date)}</button>}</WhenPick>
      <button {...stylex.props(s.addTool, !!to && s.addToolOn)} aria-label="Who it's for" data-tip="Who it's for" onClick={e => setAt(e.currentTarget)}>{to ? <Avatar name={to} px={18} /> : <Icon name="user" px={16} />}{to}</button></>}
      <span {...stylex.props(u.grow)} /><button {...stylex.props(u.btn, u.btnAcc)} disabled={busy} onClick={add}>Add</button></div>}
    {at && <Pop at={at} onClose={() => setAt(null)} onPick={v => setTo(v === '*' ? '' : v)} items={[{ v: '*', label: 'Anyone', icon: <Avatar px={18} />, on: !to }, ...[...new Set([...names, ...mates])].map(n => ({ v: n, label: n, icon: <Avatar name={n} px={18} />, on: n === to }))]} />}
  </div></div>;
}

// My tasks: one list, the ones needing you first, soonest due next; Waiting and Done folded underneath.
// A single task that isn't part of a workflow sits in the same list by its date.
type X = { f: Flow; s: Step; lk: ReturnType<typeof look> };
// asks them how it's going, in their own Messages, and says so in the person's history
function remind(f: Flow, who: string) { const m = mateOf(who), way = wayOf(m); if (!m) return; if (!way) return askMate(m, () => remind(f, who)); const msg = remindMsg(m, f.name, f.about), l = f.lead_id;
  shareSave(null, { kind: 'remind', leadId: l || undefined, mate: m, who: m.name, by: way, about: f.about || undefined, note: l ? noteText(`Reminded ${m.name}`, f.name, null, way, msg) : undefined }, `Reminded ${short(m.name)}`); openWay(m, way, msg, f.name); }
export function TaskRow({ f, s: x, onOpen, noWho, leaving, q }: { f: Flow; s: Step; onOpen: () => void; noWho?: boolean; leaving?: boolean; q?: string }) {
  const k = look(x, f.steps), late = overdue(x, f.steps), bad = k === 'stuck' || late, loose = f.steps.length === 1 && !f.address, checks = x.checks || [];
  // the second line only when it says something: where it is, why it's urgent, the checklist (no "Single task")
  const sub = [loose ? (f.about && !f.name.includes(f.about) ? f.about : '') : f.address || f.name, k === 'stuck' ? x.reason || 'Urgent' : '', checks.length ? `${checks.filter(c => c.done).length}/${checks.length}` : ''].filter(Boolean).join(' · ');
  return <div role="button" tabIndex={0} data-back={`task-${f.id}-${x.id}`} {...cx(stylex.props(s.task, bad && s.taskBad, leaving && s.leaving), "hvp")} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <CircleButton f={f} s={x} px={20} />
    <span {...stylex.props(s.taskWords)}><span {...stylex.props(s.taskName, finished(x) && s.taskDone, (k === 'waiting' || k === 'skipped') && s.taskFaint)}><Marked t={x.name} q={q} /></span>
      {sub && <span {...stylex.props(s.taskSub)}><Marked t={sub} q={q} /></span>}</span>
    {!noWho && <StepWho short f={f} s={x} />}<StepWhen short plain={isNext()} f={f} s={x} />{isNext() && (loose && !finished(x) && mateOf(x.who) ? <button className="n-rm" aria-label={`Remind ${x.who}`} data-tip={`Remind ${short(x.who!)}`} onClick={e => { e.stopPropagation(); remind(f, x.who!); }}><Icon name="send" px={16} /></button> : <span className="n-icg" />)}
  </div>;
}
// 29 Dec, the new look: nothing but tasks. One list, urgent first, then by date, then the rest. A workflow is not a thing here:
// its steps are tasks like any other, each comes up when it's time, and the workflow is one press away inside the task.
function JustTasks({ items, onOpen, one }: { items: X[]; onOpen: (x: X) => void; one?: boolean }) {
  const [old, setOld] = useState(false), key = (x: X) => x.f.id + '/' + x.s.id;
  const due = (x: X) => { const d = x.f.steps.length > 1 ? dateStep(x.f.steps) : undefined; return dueAt(x.s) ?? (d && !finished(d) ? dueAt(d) : null) ?? 9e15; };
  const open = items.filter(x => x.f.status === 'running' && (isReady(x.lk) || x.lk === 'stuck')).sort((a, b) => +(b.lk === 'stuck') - +(a.lk === 'stuck') || due(a) - due(b));
  const done = items.filter(x => x.s.state === 'done' && x.s.done_at && Date.now() - +new Date(x.s.done_at) < 30 * 864e5).sort((a, b) => +new Date(b.s.done_at!) - +new Date(a.s.done_at!));
  // ticked off, it stays where it was for a moment so the tick is seen, then goes
  const was = useRef<string[]>([]), going = useRef(new Map<string, { i: number; until: number }>()), [, wake] = useState(0), by = new Map(items.map(x => [key(x), x])), keys = new Set(open.map(key)), t0 = Date.now();
  was.current.forEach((k, i) => { const x = by.get(k); if (!keys.has(k) && x && finished(x.s) && !going.current.has(k)) going.current.set(k, { i, until: t0 + 560 }); });
  for (const [k, v] of going.current) if (v.until <= t0 || keys.has(k) || !by.has(k)) going.current.delete(k);
  const xs: (X & { out?: boolean })[] = [...open]; for (const [k, v] of going.current) xs.splice(Math.min(v.i, xs.length), 0, { ...by.get(k)!, out: true });
  useEffect(() => { was.current = open.map(key); if (!going.current.size) return; const id = setTimeout(() => wake(n => n + 1), Math.max(0, Math.min(...[...going.current.values()].map(v => v.until)) - Date.now()) + 20); return () => clearTimeout(id); });
  const row = (x: X & { out?: boolean }) => <TaskRow key={x.f.id + x.s.id} f={x.f} s={x.s} noWho={one} leaving={x.out} onOpen={() => onOpen(x)} />;
  return <div ref={glides} {...stylex.props(s.list)}>{xs.map(row)}
    {done.length > 0 && <button className="n n-old" aria-expanded={old} onClick={() => setOld(!old)}>Done<Icon name="down" px={16} /></button>}{old && done.map(row)}</div>;
}
function MyTasks({ items, onOpen, searching, flows, onOpenFlow, one, q }: { q?: string; items: X[]; onOpen: (x: X) => void; searching?: boolean; flows: Flow[]; onOpenFlow: (f: Flow) => void; one?: boolean }) {
  const [shut, setShut] = useKept<string>('dp_tshut2', 'waiting,done'), closed = new Set(searching ? [] : shut.split(','));
  const toggle = (k: string) => { const n = new Set(closed); if (n.has(k)) n.delete(k); else n.add(k); setShut([...n].join(',')); };
  const due = (x: X) => { const d = x.f.steps.length > 1 ? dateStep(x.f.steps) : undefined; return dueAt(x.s) ?? (d && !finished(d) ? dueAt(d) : null) ?? 9e15; }, soon = (a: X, b: X) => due(a) - due(b), run = items.filter(x => x.f.status === 'running');
  // by when (HAY-114, Hayden 14 Dec: "they should never need to hesitate"): what's late, what's for today, then the rest.
  // Only a whole task has a date (16 Dec), so a workflow's steps sit in To do, the ones whose task comes soonest first.
  const bad = run.filter(x => x.lk === 'stuck' || overdue(x.s, x.f.steps)).sort(soon), ready = run.filter(x => isReady(x.lk) && !overdue(x.s, x.f.steps)).sort(soon);
  const isToday = (x: X) => { const d = dueAt(x.s); return d != null && dayGap(new Date(d)) <= 0; }, today = ready.filter(isToday), later = ready.filter(x => !isToday(x));
  const waiting = run.filter(x => x.lk === 'waiting'), done = items.filter(x => x.s.state === 'done' && x.s.done_at && Date.now() - +new Date(x.s.done_at) < 30 * 864e5).sort((a, b) => +new Date(b.s.done_at!) - +new Date(a.s.done_at!));
  const order = (f: Flow) => ({ bad: 0, warn: 1, ok: 2, done: 3 })[health(f).tone], fs = [...flows].sort((a, b) => order(a) - order(b));
  // a task ticked off stays where it was for a moment, so the tick is seen, then folds away (HAY-114: changes animate well)
  const key = (x: X) => x.f.id + '/' + x.s.id, openList: [string, X[]][] = [['bad', bad], ['today', today], ['later', later]], openKeys = new Set(openList.flatMap(([, xs]) => xs.map(key)));
  const was = useRef<Map<string, { g: string; i: number }> | null>(null), going = useRef(new Map<string, { g: string; i: number; until: number }>()), [, wake] = useState(0);
  const byKey = new Map(items.map(x => [key(x), x])), t0 = Date.now();
  if (was.current) for (const [k, v] of was.current) { const x = byKey.get(k); if (!openKeys.has(k) && x && finished(x.s) && !going.current.has(k)) going.current.set(k, { ...v, until: t0 + 560 }); }
  for (const [k, v] of going.current) if (v.until <= t0 || openKeys.has(k) || !byKey.has(k)) going.current.delete(k);
  const shown = new Map<string, (X & { out?: boolean })[]>(openList.map(([g, xs]) => [g, [...xs]]));
  for (const [k, v] of going.current) { const xs = shown.get(v.g)!; xs.splice(Math.min(v.i, xs.length), 0, { ...byKey.get(k)!, out: true }); }
  useEffect(() => { was.current = new Map(openList.flatMap(([g, xs]) => xs.map((x, i) => [key(x), { g, i }] as const)));
    if (!going.current.size) return; const next = Math.min(...[...going.current.values()].map(v => v.until)), id = setTimeout(() => wake(n => n + 1), Math.max(0, next - Date.now()) + 20); return () => clearTimeout(id); });
  const groups: { k: string; label: string; n: number; xs: (X & { out?: boolean })[] | Flow[]; bad?: boolean }[] = [{ k: 'bad', label: bad.every(x => x.lk !== 'stuck') ? 'Late' : 'Urgent', n: bad.length, xs: shown.get('bad')!, bad: true }, { k: 'today', label: 'Today', n: today.length, xs: shown.get('today')! },
    { k: 'later', label: 'To do', n: later.length, xs: shown.get('later')! }, { k: 'flows', label: 'Workflows', n: fs.length, xs: fs }, { k: 'waiting', label: 'Waiting', n: waiting.length, xs: waiting }, { k: 'done', label: 'Done', n: done.length, xs: done }].filter(g => g.xs.length);
  if (!groups.length) return <div {...stylex.props(u.empty)}>{searching ? 'No tasks match' : 'Nothing here'}</div>;
  return <div ref={glides} {...stylex.props(s.list)}>{groups.map(g => <div key={g.k} ref={glides} {...stylex.props(s.fold)}>
    <Group label={g.label} n={g.n} bad={g.bad} open={!closed.has(g.k)} onToggle={() => toggle(g.k)} />
    {!closed.has(g.k) && (g.k === 'flows' ? (g.xs as Flow[]).map(f => <FlowBlock key={f.id} f={f} q={q} onOpen={() => onOpenFlow(f)} />)
      : (g.xs as (X & { out?: boolean })[]).map(x => <TaskRow key={x.f.id + x.s.id} f={x.f} s={x.s} q={q} noWho={one} leaving={x.out} onOpen={() => onOpen(x)} />))}</div>)}</div>;
}

// Workflows: a filled block per home with a coloured edge for its health, who's on it, what's next, and its stages
function Flows({ flows, onOpen }: { flows: Flow[]; onOpen: (f: Flow) => void }) {
  const [showDone, setShowDone] = useState(false), run = flows.filter(f => f.status === 'running'), done = flows.filter(f => f.status === 'done');
  const order = (f: Flow) => ({ bad: 0, warn: 1, ok: 2, done: 3 })[health(f).tone];
  return <div {...stylex.props(s.list)}>
    {[...run].sort((a, b) => order(a) - order(b)).map(f => <FlowBlock key={f.id} f={f} onOpen={() => onOpen(f)} />)}
    {done.length > 0 && <div {...stylex.props(s.fold)}><Group k="done" label="Done" n={done.length} open={showDone} onToggle={() => setShowDone(!showDone)} />{showDone && done.map(f => <FlowBlock key={f.id} f={f} onOpen={() => onOpen(f)} />)}</div>}
  </div>;
}
function FlowBlock({ f, onOpen, q }: { f: Flow; onOpen: () => void; q?: string }) {
  // one row like a task (Hayden, 14 Dec: higher quality, simpler): a ring that fills as steps get done, the home and
  // workflow, what's next, the people as overlapping faces, steps done, and a word only when something is wrong
  const next = f.status === 'done' ? [] : holding(f), owners = [...new Set(f.steps.map(x => (x.who || '').trim()).filter(Boolean))];
  const done = f.steps.filter(finished).length, all = f.steps.length, n = all ? done / all : 0;
  return <div role="button" tabIndex={0} data-back={`flow-${f.id}`} {...stylex.props(s.task)} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <span {...stylex.props(s.fbRing)}><CircleArt k={n >= 1 ? 'done' : 'doing'} n={n >= 1 ? 1 : n} px={20} /></span>
    <div {...stylex.props(s.fbWords)}>
      {/* the home in full on top; what kind of workflow and what's next share the line under (HAY-114: a phone cut the home to "7 Sample R...") */}
      <b {...stylex.props(s.fbName)}><Marked t={f.address || f.name} q={q} /></b>
      <span {...stylex.props(s.fbNext)}>{[f.address ? f.name : '', f.status === 'done' ? 'All done' : next.length ? next.slice(0, 2).map(x => x.name).join(', ') + (next.length > 2 ? ` +${next.length - 2}` : '') : ''].filter(Boolean).join(' · ')}</span>
    </div>
    <span {...stylex.props(s.fbFaces)}>{owners.slice(0, 4).map(o => <span key={o} data-tip={o} {...stylex.props(s.fbFace)}><Avatar name={o} px={20} /></span>)}</span>
    {f.status !== 'done' && <TaskWhen short f={f} />}
    <span {...stylex.props(s.fbCount)}>{done}/{all}</span>
  </div>;
}

const s = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, minWidth: 0, height: '100%', backgroundColor: color.bg },
  bar: { display: 'flex', alignItems: 'center', gap: space.s3, paddingLeft: { default: space.s3, '@media (max-width: 700px)': space.s5 }, paddingRight: { default: space.s3, '@media (max-width: 700px)': space.s5 }, paddingBlock: { default: space.s2, '@media (max-width: 700px)': space.s3 }, flexShrink: 0, minWidth: 0 },
  tabsBox: { display: 'flex', width: { default: '240px', '@media (max-width: 700px)': '96px' }, flexShrink: 0 },
  findBtn: { width: { default: '36px', '@media (max-width: 700px)': '44px' }, height: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': 'transparent' }, color: color.text2, cursor: 'pointer' },
  newBtn: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '36px', paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s3 }, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', flexShrink: 0 },
  newWord: { display: { default: 'inline', '@media (max-width: 700px)': 'none' } },
  find: { display: 'flex', flexDirection: 'column', gap: space.s2, paddingInline: space.s3, paddingBottom: space.s2, flexShrink: 0 },
  search: { flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s3, height: '36px', paddingInline: space.s3, backgroundColor: color.surface, color: color.text3, boxShadow: 'none' },
  searchIn: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  // the padding is room for a thumb: a row that slides sideways cuts off anything outside it
  people: { display: 'flex', paddingBlock: { default: 0, '@media (max-width: 700px)': '4px' }, marginBlock: { default: 0, '@media (max-width: 700px)': '-4px' }, gap: space.s1, overflowX: 'auto', scrollbarWidth: 'none', flexGrow: 1, minWidth: 0 },
  pChip: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: { default: null, '@media (max-width: 700px)': '48px' }, gap: space.s2, height: { default: '36px', '@media (max-width: 700px)': '32px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': '11px' }, flexShrink: 0, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': 'transparent' }, color: { default: color.text2, '@media (max-width: 700px)': color.text3 }, fontSize: size.sm, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  pOn: { backgroundColor: { default: color.raised2, ':hover': color.raised3, '@media (max-width: 700px)': color.raised }, color: color.text1 },
  pN: { opacity: 0.7, fontWeight: 600 },
  pageTop: { display: 'flex', alignItems: 'center', height: '44px', paddingInline: space.s4, flexShrink: 0 },
  who: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto' },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 600, flexShrink: 0 },
  list: { display: 'flex', flexDirection: 'column', gap: { default: '2px', '@media (max-width: 700px)': 0 }, paddingInline: { default: space.s3, '@media (max-width: 700px)': 0 }, paddingBottom: space.s5 },
  add: { marginInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, marginBottom: space.s2, backgroundColor: color.surface },
  addN: { backgroundColor: 'transparent', marginBottom: 0, marginInline: { default: space.s3, '@media (max-width: 700px)': 0 } }, addTopN: { height: { default: '56px', '@media (max-width: 700px)': '60px' }, boxShadow: `inset 0 -1px 0 ${color.line}`, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s4 }, gap: { default: space.s3, '@media (max-width: 700px)': '14px' } },
  addTop: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s3 },
  addPlus: { width: '28px', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.text2 },
  addRing: { width: '20px', height: '20px', borderRadius: '50%', flexShrink: 0, boxShadow: `inset 0 0 0 1.5px ${color.text3}` },
  addIn: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit', '::placeholder': { color: color.text3 } },
  addBar: { display: 'flex', alignItems: 'center', gap: space.s2, paddingInline: space.s3, paddingBlock: space.s2, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, position: 'relative' },
  addTool: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: { default: null, '@media (max-width: 700px)': '44px' }, gap: space.s2, height: { default: '32px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  addToolOn: { color: color.text1, backgroundColor: { default: color.raised, ':hover': color.raised2 } },
  rel: { position: 'relative' },
  over: { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', borderWidth: 0, padding: 0 },
  hidden: { position: 'absolute', left: '40px', bottom: 0, opacity: 0, width: '1px', height: '1px', pointerEvents: 'none' },
  fold: { display: 'flex', flexDirection: 'column', gap: { default: '2px', '@media (max-width: 700px)': 0 }, marginTop: { default: space.s3, '@media (max-width: 700px)': 0 } },
  task: { display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': '14px' }, minHeight: { default: '56px', '@media (max-width: 700px)': '60px' }, paddingBlock: { default: 0, '@media (max-width: 700px)': space.s3 }, paddingLeft: { default: space.s3, '@media (max-width: 700px)': space.s4 }, paddingRight: { default: space.s3, '@media (max-width: 700px)': space.s5 }, backgroundColor: { default: 'transparent', ':hover': color.hover }, boxShadow: `inset 0 -1px 0 ${color.line}`, cursor: 'pointer', outline: 'none', minWidth: 0 },
  taskBad: {},
  // ticked off: holds for a beat so the tick is seen, then the list (flow, ui/motion.ts) fades it out and the rest glide up
  leaving: { pointerEvents: 'none' },
  taskWords: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  taskName: { fontSize: size.md, fontWeight: 600, color: color.text1, overflowWrap: 'anywhere' }, taskDone: { color: color.text2, fontWeight: 500 }, taskFaint: { color: color.text3, fontWeight: 500 },
  taskSub: { fontSize: { default: size.md, '@media (max-width: 700px)': size.sm }, color: color.text3, overflowWrap: 'anywhere' },
  badT: { color: color.text3 },
  fb: { display: 'flex', flexDirection: 'column', gap: space.s2, paddingBlock: space.s3, paddingLeft: space.s4, paddingRight: space.s4, backgroundColor: { default: color.surface, ':hover': color.hover }, cursor: 'pointer', outline: 'none' },
  fb_ok: {}, fb_warn: {}, fb_bad: {}, fb_done: {},
  fbTop: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0 },
  fbName: { fontSize: size.md, fontWeight: 600, overflowWrap: 'anywhere' }, fbType: { fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap' },
  fbRing: { width: '28px', display: 'grid', placeItems: 'center', flexShrink: 0 }, fbWords: { display: 'flex', flexDirection: 'column', gap: '2px', flexGrow: 1, minWidth: 0 },
  fbFaces: { display: { default: 'flex', '@media (max-width: 700px)': 'none' }, paddingLeft: '6px', justifyContent: 'flex-end', flexShrink: 0 }, fbFace: { marginLeft: '-6px', borderRadius: '50%', boxShadow: `0 0 0 2px ${color.surface}`, display: 'inline-flex' },
  fbCount: { width: { default: '44px', '@media (max-width: 640px)': '36px' }, textAlign: 'right', flexShrink: 0, fontSize: size.sm, color: color.text3, fontVariantNumeric: 'tabular-nums' },
  fbH: { fontSize: size.xs, whiteSpace: 'nowrap', color: color.text2, width: '64px', textAlign: 'right', flexShrink: 0 }, h_ok: { color: color.text3 }, h_warn: { color: color.text3 }, h_bad: { color: color.text3 }, h_done: { color: color.text3 },
  fbNext: { fontSize: { default: size.xs, '@media (max-width: 700px)': size.sm }, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minHeight: '16px' },
});
