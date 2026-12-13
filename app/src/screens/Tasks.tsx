// Tasks (13 Dec, from the workflow audit): the agency's workflows. My tasks shows only steps that are ready, with one
// tile that does the job; Workflows is one row per running workflow with what's holding it up; Team shows who has what
// and what's stuck; Templates are the agency's workflows, built once. Opening a workflow shows it as a flow chart.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useMemo, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Skeleton, Empty } from '../ui/parts';
import { useBoards, PENDING } from '../tasks/store';
import { look, isReady, overdue, holding, progress, ago, dueAt, type Flow, type Step, type Tpl } from '../tasks/logic';
import { Tabs, Bar, StepRow, u } from '../tasks/ui';
import { FlowView } from '../tasks/FlowView';
import { StepSheet } from '../tasks/StepSheet';
import { Team } from '../tasks/Team';
import { TemplateList, StartSheet, TemplateEditor } from '../tasks/Templates';

type Tab = 'mine' | 'flows' | 'team' | 'tpls';
type Mine = 'ready' | 'waiting' | 'done';
function useKept<T extends string>(k: string, d: T): [T, (v: T) => void] { const [v, set] = useState<T>(() => { try { return (localStorage.getItem(k) as T) || d; } catch { return d; } });
  return [v, (x: T) => { set(x); try { localStorage.setItem(k, x); } catch { /* */ } }]; }

export function TasksScreen() {
  const B = useBoards(), [tab, setTab] = useKept<Tab>('dp_ttab', 'mine'), [mine, setMine] = useKept<Mine>('dp_tmine', 'ready'), [who, setWho] = useKept<string>('dp_twho', '');
  const [open, setOpen] = useState<number | null>(null), [step, setStep] = useState<{ f: number; s: string } | null>(null);
  const [start, setStart] = useState<{ t?: Tpl | null; at?: { address?: string; property_id?: number | null } } | null>(null), [editTpl, setEditTpl] = useState<Tpl | null | undefined>(undefined);
  useEffect(() => { const f = () => setStart({}); addEventListener('v2startflow', f); return () => removeEventListener('v2startflow', f); }, []);
  useEffect(() => { const take = () => { if (PENDING.open) { setOpen(PENDING.open); delete PENDING.open; } if (PENDING.start) { setStart({ at: PENDING.start }); delete PENDING.start; } };
    take(); addEventListener('v2taskspending', take); return () => removeEventListener('v2taskspending', take); }, []);
  const live = B.flows.filter(f => f.status !== 'archived'), run = live.filter(f => f.status === 'running');
  const all = useMemo(() => run.flatMap(f => f.steps.map(s => ({ f, s, lk: look(s, f.steps) }))), [run]);
  const names = useMemo(() => [...new Set(all.map(x => (x.s.who || '').trim()).filter(Boolean))].sort(), [all]);
  const mineOf = (x: { s: Step }) => !who || (x.s.who || '').trim().toLowerCase() === who.toLowerCase();
  const ready = all.filter(x => mineOf(x) && (isReady(x.lk) || x.lk === 'stuck')), waiting = all.filter(x => mineOf(x) && x.lk === 'waiting');
  const doneSteps = live.flatMap(f => f.steps.filter(s => s.state === 'done' && s.done_at && Date.now() - +new Date(s.done_at) < 30 * 864e5).map(s => ({ f, s }))).filter(mineOf);
  const hot = all.filter(x => x.lk === 'stuck' || overdue(x.s, x.f.steps)).length;
  const flow = live.find(f => f.id === open) || null, stepF = step ? live.find(f => f.id === step.f) : null, stepS = stepF?.steps.find(s => s.id === step!.s);
  const openFlow = (f: Flow, s?: Step) => { setOpen(f.id); if (s) setStep({ f: f.id, s: s.id }); };
  if (!B.loaded) return <Skeleton rows={6} />;
  return <div {...stylex.props(s.wrap)}>
    {flow ? <FlowView f={flow} onBack={() => setOpen(null)} /> : <>
      <Tabs on={tab} set={setTab} items={[{ v: 'mine', label: 'My tasks', n: ready.length, hot: hot > 0 }, { v: 'flows', label: 'Workflows', n: run.length }, { v: 'team', label: 'Team', n: hot, hot: true }, { v: 'tpls', label: 'Templates' }]} />
      <div {...stylex.props(s.body)}>
        {B.error && <div {...stylex.props(s.err)}><Icon name="warn" px={16} />{B.error}</div>}
        {tab === 'mine' && (!run.length ? <Empty line="No workflows running" action="Start a workflow" onClick={() => setStart({})} /> : <>
          <div {...stylex.props(s.subBar)}>
            <div {...stylex.props(s.subTabs)}><Tabs small on={mine} set={setMine} items={[{ v: 'ready', label: 'Ready', n: ready.length }, { v: 'waiting', label: 'Waiting', n: waiting.length }, { v: 'done', label: 'Done', n: doneSteps.length }]} /></div>
            {names.length > 0 && <select {...stylex.props(s.who)} aria-label="Whose tasks" value={who} onChange={e => setWho(e.target.value)}>
              <option value="">Everyone</option>{names.map(n => <option key={n} value={n}>{n}</option>)}</select>}
          </div>
          {mine === 'ready' && <ReadyList items={ready} onOpen={x => setStep({ f: x.f.id, s: x.s.id })} />}
          {mine === 'waiting' && (waiting.length ? <><Bar tone="grey" label="Waiting" n={waiting.length} />{waiting.map(x => <StepRow key={x.f.id + x.s.id} f={x.f} s={x.s} place onOpen={() => setStep({ f: x.f.id, s: x.s.id })} />)}</> : <None line="Nothing waiting" />)}
          {mine === 'done' && (doneSteps.length ? <><Bar tone="win" label="Done in the last 30 days" n={doneSteps.length} />
            {[...doneSteps].sort((a, b) => +new Date(b.s.done_at!) - +new Date(a.s.done_at!)).map(x => <StepRow key={x.f.id + x.s.id} f={x.f} s={x.s} place onOpen={() => setStep({ f: x.f.id, s: x.s.id })} />)}</> : <None line="Nothing done yet" />)}
        </>)}
        {tab === 'flows' && (live.length ? <Board flows={live} onOpen={f => setOpen(f.id)} /> : <Empty line="No workflows running" action="Start a workflow" onClick={() => setStart({})} />)}
        {tab === 'team' && <Team flows={live} onOpen={openFlow} />}
        {tab === 'tpls' && <TemplateList tpls={B.tpls} onStart={t => setStart({ t })} onEdit={t => setEditTpl(t)} />}
      </div></>}
    {stepF && stepS && <StepSheet f={stepF} x={stepS} onClose={() => setStep(null)} />}
    {start && <StartSheet tpls={B.tpls} first={start.t} at={start.at} onClose={() => setStart(null)} onStarted={f => { setStart(null); if (f) setOpen(f.id); }} />}
    {editTpl !== undefined && <TemplateEditor t={editTpl} onClose={() => setEditTpl(undefined)} />}
  </div>;
}

const None = ({ line }: { line: string }) => <div {...stylex.props(s.none)}>{line}</div>;

// ready now: stuck first, then overdue, then the rest soonest due first
function ReadyList({ items, onOpen }: { items: { f: Flow; s: Step }[]; onOpen: (x: { f: Flow; s: Step }) => void }) {
  const stuck = items.filter(x => x.s.state === 'stuck'), late = items.filter(x => x.s.state !== 'stuck' && overdue(x.s, x.f.steps));
  const rest = items.filter(x => x.s.state !== 'stuck' && !overdue(x.s, x.f.steps)).sort((a, b) => (dueAt(a.s) ?? 9e15) - (dueAt(b.s) ?? 9e15));
  if (!items.length) return <None line="Nothing ready" />;
  const g = (label: string, tone: 'bad' | 'win', xs: typeof items) => xs.length > 0 && <><Bar tone={tone} label={label} n={xs.length} />{xs.map(x => <StepRow key={x.f.id + x.s.id} f={x.f} s={x.s} place onOpen={() => onOpen(x)} />)}</>;
  return <>{g('Stuck', 'bad', stuck)}{g('Overdue', 'bad', late)}{g('Ready now', 'win', rest)}</>;
}

// one row per workflow: where, what it is, a block per step, and what's holding it up
function Board({ flows, onOpen }: { flows: Flow[]; onOpen: (f: Flow) => void }) {
  const run = flows.filter(f => f.status === 'running'), stuck = run.filter(f => f.steps.some(x => x.state === 'stuck' || overdue(x, f.steps)));
  const going = run.filter(f => !stuck.includes(f)), done = flows.filter(f => f.status === 'done');
  const g = (label: string, tone: 'bad' | 'accent' | 'win', xs: Flow[]) => xs.length > 0 && <><Bar tone={tone} label={label} n={xs.length} />{xs.map(f => <FlowRow key={f.id} f={f} onClick={() => onOpen(f)} />)}</>;
  return <>{g('Stuck or overdue', 'bad', stuck)}{g('In progress', 'accent', going)}{g('Done this month', 'win', done)}</>;
}
function FlowRow({ f, onClick }: { f: Flow; onClick: () => void }) {
  const h = holding(f), stuck = h.some(x => x.state === 'stuck'), late = f.steps.some(x => overdue(x, f.steps)), done = f.status === 'done';
  const next = done ? 'Finished ' + ago(f.done_at) : h.length ? h.slice(0, 2).map(x => x.name).join(', ') + (h.length > 2 ? ` and ${h.length - 2} more` : '') : '';
  const sub = done ? '' : stuck ? h.find(x => x.state === 'stuck')?.reason : [...new Set(h.map(x => x.who).filter(Boolean))].join(', ');
  return <button {...stylex.props(u.row, s.fRow, stuck || late ? u.e_stuck : done ? u.e_done : u.e_ready)} onClick={onClick}>
    <span {...stylex.props(s.icon, done && s.iconDone)}><Icon name={done ? 'check' : f.icon} px={18} /></span>
    <span {...stylex.props(s.stack)}><b {...stylex.props(u.rowName)}>{f.address || f.name}</b><span {...stylex.props(u.rowSub)}>{f.address ? f.name : 'No address'}</span></span>
    <span {...stylex.props(s.prog, s.hideN)}><span {...stylex.props(s.blocks)}>{f.steps.map(x => <i key={x.id} {...stylex.props(s.blk, s[('b_' + look(x, f.steps)) as 'b_done'])} />)}</span><span {...stylex.props(u.rowSub)}>{progress(f)} of {f.steps.length}</span></span>
    <span {...stylex.props(s.stack, s.hideN)}><b {...stylex.props(u.rowName, (stuck || late) && u.badT)}>{next}</b>{sub && <span {...stylex.props(u.rowSub, stuck && u.badT)}>{sub}</span>}</span>
    <span {...stylex.props(s.chev)}><Icon name="chev" /></span>
  </button>;
}

const s = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, minWidth: 0, height: '100%', gap: '2px' },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto' },
  subBar: { display: 'flex', gap: '2px' },
  subTabs: { flexGrow: 1, minWidth: 0 },
  who: { height: '36px', minWidth: '160px', paddingInline: space.s4, borderWidth: 0, backgroundColor: color.surface, color: color.text1, fontSize: size.sm, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 700 },
  none: { padding: space.s6, marginTop: '2px', backgroundColor: color.surface, color: color.text3, textAlign: 'center' },
  fRow: { width: '100%', display: 'grid', gridTemplateColumns: { default: '40px minmax(180px, 1.3fr) minmax(130px, 0.8fr) minmax(180px, 1.4fr) 24px', '@media (max-width: 700px)': '40px minmax(0, 1fr) 24px' }, alignItems: 'center', columnGap: space.s4, minHeight: '68px', paddingInline: space.s5, borderWidth: 0, textAlign: 'left', fontFamily: 'inherit', color: color.text1, cursor: 'pointer', backgroundColor: { default: color.surface, ':hover': color.hover } },
  icon: { width: '40px', height: '40px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour },
  iconDone: { backgroundColor: color.win },
  stack: { display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 },
  hideN: { display: { default: 'flex', '@media (max-width: 700px)': 'none' } },
  prog: { display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 },
  blocks: { display: 'flex', flexWrap: 'wrap', gap: '2px' },
  blk: { width: '12px', height: '12px', display: 'block' },
  b_done: { backgroundColor: color.win }, b_skipped: { backgroundColor: color.text4 }, b_stuck: { backgroundColor: color.bad }, b_ready: { backgroundColor: color.accent }, b_needsfile: { backgroundColor: color.warn }, b_waiting: { backgroundColor: color.raised2 },
  chev: { color: color.text3, display: 'grid', placeItems: 'center' },
});
