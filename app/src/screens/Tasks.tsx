// Tasks (13 Dec). Laid out the way Asana, ClickUp, monday.com, Notion, Trello and Linear all hold the sample listing Duet
// built in each: one bar of view pills with a single New button, then plain tables grouped under headers.
// My tasks is Asana's and Linear's "my issues" (Stuck, Overdue, Ready, then Waiting and Done folded away); Workflows
// is monday's board and Linear's projects list (Health, Progress, Owners, Next); Team and Templates are the same table.
// Opening a step opens its side panel; opening a workflow shows its steps grouped by stage.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useMemo, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Skeleton, Empty } from '../ui/parts';
import { useBoards, PENDING } from '../tasks/store';
import { look, isReady, overdue, holding, progress, ago, dueAt, dayOf, type Flow, type Step, type Tpl } from '../tasks/logic';
import { Pills, Group, StepRow, Avatar, Ring, Pop, u } from '../tasks/ui';
import { FlowView, health } from '../tasks/FlowView';
import { StepPanel } from '../tasks/StepPanel';
import { Team } from '../tasks/Team';
import { TemplateList, StartSheet, TemplateEditor } from '../tasks/Templates';

type Tab = 'mine' | 'flows' | 'team' | 'tpls';
function useKept<T extends string>(k: string, d: T): [T, (v: T) => void] { const [v, set] = useState<T>(() => { try { return (localStorage.getItem(k) as T) || d; } catch { return d; } });
  return [v, (x: T) => { set(x); try { localStorage.setItem(k, x); } catch { /* */ } }]; }

export function TasksScreen() {
  const B = useBoards(), [tab, setTab] = useKept<Tab>('dp_ttab', 'mine'), [who, setWho] = useKept<string>('dp_twho', '');
  const [open, setOpen] = useState<{ id: number; step?: string } | null>(null), [step, setStep] = useState<{ f: number; s: string } | null>(null), [whoAt, setWhoAt] = useState<HTMLElement | null>(null);
  const [start, setStart] = useState<{ t?: Tpl | null; at?: { address?: string; property_id?: number | null } } | null>(null), [editTpl, setEditTpl] = useState<Tpl | null | undefined>(undefined);
  useEffect(() => { const f = () => setStart({}); addEventListener('v2startflow', f); return () => removeEventListener('v2startflow', f); }, []);
  useEffect(() => { const take = () => { if (PENDING.open) { setOpen({ id: PENDING.open }); delete PENDING.open; } if (PENDING.start) { setStart({ at: PENDING.start }); delete PENDING.start; } };
    take(); addEventListener('v2taskspending', take); return () => removeEventListener('v2taskspending', take); }, []);
  const live = B.flows.filter(f => f.status !== 'archived'), run = live.filter(f => f.status === 'running');
  const all = useMemo(() => run.flatMap(f => f.steps.map(s => ({ f, s, lk: look(s, f.steps) }))), [run]);
  const names = useMemo(() => [...new Set(all.map(x => (x.s.who || '').trim()).filter(Boolean))].sort(), [all]);
  const mineOf = (x: { s: Step }) => !who || (x.s.who || '').trim().toLowerCase() === who.toLowerCase();
  const ready = all.filter(x => mineOf(x) && (isReady(x.lk) || x.lk === 'stuck'));
  const flow = open ? live.find(f => f.id === open.id) || null : null, stepF = step ? live.find(f => f.id === step.f) : null, stepS = stepF?.steps.find(s => s.id === step!.s);
  if (!B.loaded) return <Skeleton rows={6} />;
  if (flow) return <FlowView key={flow.id} f={flow} openStep={open?.step} onBack={() => setOpen(null)} />;
  return <div {...stylex.props(s.wrap)}>
    <div {...stylex.props(s.bar)}>
      <Pills on={tab} set={setTab} items={[{ v: 'mine', label: 'My tasks', n: ready.length }, { v: 'flows', label: 'Workflows', n: run.length }, { v: 'team', label: 'Team' }, { v: 'tpls', label: 'Templates' }]} />
      <span {...stylex.props(u.grow)} />
      {tab === 'mine' && names.length > 0 && <button {...stylex.props(s.who)} aria-label="Whose tasks" onClick={e => setWhoAt(e.currentTarget)}>{who ? <Avatar name={who} /> : <Icon name="users" px={14} />}<span {...stylex.props(s.whoName)}>{who || 'Everyone'}</span><Icon name="down" px={12} /></button>}
      <button {...stylex.props(u.btn, u.btnAcc, s.newBtn)} onClick={() => setStart({})}><Icon name="plus" px={14} />New workflow</button>
    </div>
    {B.error && <div {...stylex.props(s.err)}><Icon name="warn" px={16} />{B.error}</div>}
    <div {...stylex.props(s.body)}>
      {tab === 'mine' && (!run.length ? <Empty line="No workflows running" action="Start a workflow" onClick={() => setStart({})} />
        : <MyTasks items={all.filter(mineOf)} onOpen={x => setStep({ f: x.f.id, s: x.s.id })} on={step} />)}
      {tab === 'flows' && (live.length ? <Flows flows={live} onOpen={f => setOpen({ id: f.id })} /> : <Empty line="No workflows running" action="Start a workflow" onClick={() => setStart({})} />)}
      {tab === 'team' && <Team flows={live} onStep={(f, x) => setStep({ f: f.id, s: x.id })} onPerson={p => { setWho(p); setTab('mine'); }} />}
      {tab === 'tpls' && <TemplateList tpls={B.tpls} onStart={t => setStart({ t })} onEdit={t => setEditTpl(t)} />}
    </div>
    {whoAt && <Pop at={whoAt} onClose={() => setWhoAt(null)} onPick={v => setWho(v === '*' ? '' : v)}
      items={[{ v: '*', label: 'Everyone', icon: <Icon name="users" px={14} />, on: !who }, ...names.map(n => ({ v: n, label: n, icon: <Avatar name={n} />, on: n === who }))]} />}
    {stepF && stepS && <StepPanel key={stepF.id + stepS.id} f={stepF} x={stepS} onClose={() => setStep(null)} onOpenFlow={() => { setStep(null); setOpen({ id: stepF.id, step: stepS.id }); }} />}
    {start && <StartSheet tpls={B.tpls} first={start.t} at={start.at} onClose={() => setStart(null)} onStarted={f => { setStart(null); if (f) setOpen({ id: f.id }); }} />}
    {editTpl !== undefined && <TemplateEditor t={editTpl} onClose={() => setEditTpl(undefined)} />}
  </div>;
}

// My tasks: stuck, overdue and ready open; waiting and done folded, as Linear folds its backlog
type X = { f: Flow; s: Step; lk: ReturnType<typeof look> };
function MyTasks({ items, onOpen, on }: { items: X[]; onOpen: (x: X) => void; on: { f: number; s: string } | null }) {
  const [shut, setShut] = useKept<string>('dp_tshut', 'waiting,done'), closed = new Set(shut.split(','));
  const toggle = (k: string) => { const n = new Set(closed); if (n.has(k)) n.delete(k); else n.add(k); setShut([...n].join(',')); };
  const soon = (a: X, b: X) => (dueAt(a.s) ?? 9e15) - (dueAt(b.s) ?? 9e15);
  const done = items.filter(x => x.s.state === 'done' && x.s.done_at && Date.now() - +new Date(x.s.done_at) < 30 * 864e5).sort((a, b) => +new Date(b.s.done_at!) - +new Date(a.s.done_at!));
  const groups: { k: string; label: string; lk: X['lk']; xs: X[] }[] = [
    { k: 'stuck', label: 'Stuck', lk: 'stuck', xs: items.filter(x => x.lk === 'stuck') },
    { k: 'late', label: 'Overdue', lk: 'ready', xs: items.filter(x => isReady(x.lk) && overdue(x.s, x.f.steps)) },
    { k: 'ready', label: 'Ready', lk: 'ready', xs: items.filter(x => isReady(x.lk) && !overdue(x.s, x.f.steps)).sort(soon) },
    { k: 'waiting', label: 'Waiting', lk: 'waiting', xs: items.filter(x => x.lk === 'waiting') },
    { k: 'done', label: 'Done', lk: 'done', xs: done }];
  const shown = groups.filter(g => g.xs.length);
  if (!shown.length) return <div {...stylex.props(u.empty)}>Nothing here</div>;
  return <>{shown.map(g => <div key={g.k}>
    <Group k={g.lk} label={g.label} n={g.xs.length} open={!closed.has(g.k)} onToggle={() => toggle(g.k)} />
    {!closed.has(g.k) && g.xs.map(x => <StepRow key={x.f.id + x.s.id} f={x.f} s={x.s} place on={on?.f === x.f.id && on.s === x.s.id} onOpen={() => onOpen(x)} />)}
  </div>)}</>;
}

// Workflows: one row per home, grouped by health, with the columns monday and Linear give a project
function Flows({ flows, onOpen }: { flows: Flow[]; onOpen: (f: Flow) => void }) {
  const [shut, setShut] = useState<Set<string>>(new Set(['done'])), toggle = (k: string) => { const n = new Set(shut); if (n.has(k)) n.delete(k); else n.add(k); setShut(n); };
  const run = flows.filter(f => f.status === 'running'), bad = run.filter(f => health(f).tone !== 'ok');
  const groups = [{ k: 'bad', label: 'Needs attention', lk: 'stuck' as const, xs: bad }, { k: 'run', label: 'In progress', lk: 'ready' as const, xs: run.filter(f => !bad.includes(f)) }, { k: 'done', label: 'Done', lk: 'done' as const, xs: flows.filter(f => f.status === 'done') }];
  return <div role="table" aria-label="Workflows">
    <div role="row" {...stylex.props(s.tr, s.th)}><span>Workflow</span><span>Health</span><span {...stylex.props(s.hideN)}>Progress</span><span {...stylex.props(s.hideN)}>Owners</span><span {...stylex.props(s.hideN)}>Next up</span><span {...stylex.props(s.hideN)}>Started</span></div>
    {groups.filter(g => g.xs.length).map(g => <div key={g.k} role="rowgroup">
      <Group k={g.lk} label={g.label} n={g.xs.length} open={!shut.has(g.k)} onToggle={() => toggle(g.k)} />
      {!shut.has(g.k) && g.xs.map(f => <FlowRow key={f.id} f={f} onOpen={() => onOpen(f)} />)}
    </div>)}
  </div>;
}
function FlowRow({ f, onOpen }: { f: Flow; onOpen: () => void }) {
  const h = health(f), next = f.status === 'done' ? [] : holding(f), owners = [...new Set(f.steps.map(x => (x.who || '').trim()).filter(Boolean))];
  const pct = Math.round(progress(f) / Math.max(1, f.steps.length) * 100);
  return <div role="row" tabIndex={0} {...stylex.props(s.tr, s.td)} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <span {...stylex.props(s.nameCell)}><span {...stylex.props(s.fIcon)}><Icon name={f.icon} px={14} /></span>
      <span {...stylex.props(s.stack)}><b {...stylex.props(u.rowName)}>{f.address || f.name}</b>{f.address && <span {...stylex.props(s.sub)}>{f.name}</span>}</span></span>
    <span {...stylex.props(s.health, s[('h_' + h.tone) as 'h_ok'])}><i {...stylex.props(s.dot, s[('d_' + h.tone) as 'd_ok'])} />{h.label}</span>
    <span {...stylex.props(s.hideN, s.inline)}><Ring pct={pct} />{progress(f)} of {f.steps.length}</span>
    <span {...stylex.props(s.hideN, s.avs)}>{owners.slice(0, 4).map(n => <Avatar key={n} name={n} px={20} />)}{!owners.length && <Avatar px={20} />}</span>
    <span {...stylex.props(s.hideB, s.ellip, next.some(x => x.state === 'stuck') && s.badT)}>{f.status === 'done' ? 'Finished ' + ago(f.done_at) : next.slice(0, 2).map(x => x.name).join(', ') + (next.length > 2 ? ` +${next.length - 2}` : '')}</span>
    <span {...stylex.props(s.hideN, s.mute)}>{f.status === 'done' ? '' : `Day ${dayOf(f)}`}</span>
  </div>;
}

const s = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, minWidth: 0, height: '100%', backgroundColor: color.bg },
  bar: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '48px', paddingInline: space.s4, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, flexShrink: 0, overflowX: 'auto' },
  who: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s3, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: '6px', backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  whoName: { display: { default: 'inline', '@media (max-width: 700px)': 'none' } },
  newBtn: { display: { default: 'inline-flex', '@media (max-width: 700px)': 'none' } },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto' },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 700, flexShrink: 0 },
  tr: { display: 'grid', gridTemplateColumns: { default: 'minmax(220px, 2fr) 110px 110px 110px minmax(140px, 1.4fr) 64px', '@media (max-width: 700px)': 'minmax(0, 1fr) 96px' }, alignItems: 'center', columnGap: space.s4, minHeight: '44px', paddingInline: space.s4, fontSize: size.sm },
  th: { minHeight: '32px', color: color.text3, fontSize: size.xs, fontWeight: 600, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  td: { borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, cursor: 'pointer', color: color.text1, backgroundColor: { default: 'transparent', ':hover': color.hover }, outline: 'none' },
  nameCell: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0 },
  fIcon: { width: '24px', height: '24px', flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: '6px', backgroundColor: color.accent, color: color.onColour },
  stack: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  sub: { fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  health: { display: 'inline-flex', alignItems: 'center', gap: space.s2, fontSize: size.xs, fontWeight: 600, whiteSpace: 'nowrap' },
  h_ok: { color: color.text2 }, h_bad: { color: color.badText }, h_warn: { color: color.warnText }, h_done: { color: color.text3 },
  dot: { width: '8px', height: '8px', borderRadius: '50%', display: 'block', flexShrink: 0 },
  d_ok: { backgroundColor: color.done }, d_bad: { backgroundColor: color.late }, d_warn: { backgroundColor: color.warn }, d_done: { backgroundColor: color.text4 },
  inline: { alignItems: 'center', gap: space.s2, color: color.text2, fontSize: size.xs, whiteSpace: 'nowrap' },
  avs: { alignItems: 'center', gap: '2px' },
  ellip: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, color: color.text2 },
  hideN: { display: { default: 'flex', '@media (max-width: 700px)': 'none' } },
  hideB: { display: { default: 'block', '@media (max-width: 700px)': 'none' } },
  mute: { color: color.text3, fontSize: size.xs }, badT: { color: color.badText },
});
