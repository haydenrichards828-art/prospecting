// Tasks (13 Dec, from the workflow audit, "boards first"): the agency's running workflows. Each row is one workflow
// (photos, signboard, open home or a single task) with a block per step and what is holding it up. Opening one shows
// its steps in rows: steps on the same row can happen at the same time. A ready step is ticked with its tile; a step
// waiting on another is locked until that one is done. When every step is done the workflow finishes by itself.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet, Skeleton, Empty, GroupBar } from '../ui/parts';
import { toast } from '../live';
import { useBoards, loadBoards, startFlow, stepAct, setSteps, archiveFlow } from '../tasks/store';
import { look, rows, progress, holding, newId, type Flow, type Step, type Tpl, type Look } from '../tasks/logic';

const LOOK: Record<Look, string> = { done: 'Done', skipped: 'Skipped', stuck: 'Stuck', ready: 'Ready', waiting: 'Waiting' };
const ago = (d?: string | null) => { if (!d) return ''; const n = Math.round((Date.now() - +new Date(d)) / 864e5); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };

export function TasksScreen() {
  const B = useBoards(), [pick, setPick] = useState<number | null>(null), [start, setStart] = useState(false);
  useEffect(() => { const f = () => setStart(true); addEventListener('v2startflow', f); return () => removeEventListener('v2startflow', f); }, []);
  useEffect(() => { const t = setInterval(() => { if (document.visibilityState === 'visible') loadBoards(); }, 60e3); return () => clearInterval(t); }, []);
  const live = B.flows.filter(f => f.status !== 'archived');
  const groups = useMemo(() => [
    { name: 'Stuck', edge: color.bad, hot: true, rows: live.filter(f => f.status === 'running' && f.steps.some(s => s.state === 'stuck')) },
    { name: 'In progress', edge: color.accent, rows: live.filter(f => f.status === 'running' && !f.steps.some(s => s.state === 'stuck')) },
    { name: 'Done this month', edge: color.win, rows: live.filter(f => f.status === 'done') }].filter(g => g.rows.length), [live]);
  const open = B.flows.find(f => f.id === pick) || null;
  if (!B.loaded) return <Skeleton rows={6} />;
  const list = !live.length ? <Empty line={B.error || 'Nothing running'} action="Start a workflow" onClick={() => setStart(true)} />
    : <div {...stylex.props(s.list)}>{groups.map(g => <div key={g.name}><GroupBar name={g.name} n={g.rows.length} edge={g.edge} hot={g.hot} />
      {g.rows.map(f => <FlowRow key={f.id} f={f} on={f.id === pick} onClick={() => setPick(f.id === pick ? null : f.id)} />)}</div>)}</div>;
  return <div {...stylex.props(s.wrap)}>
    {!open && list}
    {open && <FlowPanel f={open} full onClose={() => setPick(null)} />}
    {start && <StartSheet tpls={B.tpls} onClose={() => setStart(false)} onStarted={f => { setStart(false); if (f) setPick(f.id); }} />}
  </div>;
}

// one block per step, in step order: green done, blue ready, red stuck, grey waiting
const Blocks = ({ f, big }: { f: Flow; big?: boolean }) => <span {...stylex.props(s.blocks)} aria-label={`${progress(f)} of ${f.steps.length} done`}>
  {f.steps.map(x => <i key={x.id} {...stylex.props(s.blk, big && s.blkBig, s[('b_' + look(x, f.steps)) as 'b_done'])} />)}</span>;

function FlowRow({ f, on, onClick }: { f: Flow; on: boolean; onClick: () => void }) {
  const h = holding(f), stuck = h[0]?.state === 'stuck', done = f.status === 'done';
  const next = done ? `Finished ${ago(f.done_at)}` : stuck ? h[0].reason || 'Stuck' : h.length ? h.map(x => x.name).slice(0, 2).join(', ') + (h.length > 2 ? ` and ${h.length - 2} more` : '') : '';
  const who = done ? '' : [...new Set(h.map(x => x.who).filter(Boolean))].join(', ');
  return <button {...stylex.props(s.row, on && s.rowOn, stuck ? s.edgeBad : done ? s.edgeWin : s.edgeAcc)} onClick={onClick} aria-pressed={on}>
    <span {...stylex.props(s.tile, done && s.tileDone)}><Icon name={done ? 'check' : f.icon} px={18} /></span>
    <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{f.name}</b><span {...stylex.props(s.dim, s.ellip)}>{f.address || 'No address'}</span></span>
    <span {...stylex.props(s.stack, s.mid)}><Blocks f={f} /><span {...stylex.props(s.dim)}>{progress(f)}/{f.steps.length}</span></span>
    <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip, stuck && s.badT)}>{next}</b>{who && <span {...stylex.props(s.dim, s.ellip)}>{who}</span>}</span>
  </button>;
}

function FlowPanel({ f, full, onClose }: { f: Flow; full: boolean; onClose: () => void }) {
  const [edit, setEdit] = useState<Step | null>(null), [add, setAdd] = useState(''), [addWho, setAddWho] = useState('');
  const rs = rows(f.steps);
  const tick = (x: Step) => { stepAct(f, x.id, { state: 'done' }); };
  const addStep = () => { const n = add.trim(); if (!n) return; const last = rs[rs.length - 1] || [];
    setSteps(f, [...f.steps, { id: newId(f.steps), name: n, who: addWho.trim(), waits: last.filter(x => x.state !== 'skipped').map(x => x.id) }]); setAdd(''); };
  const remove = () => { archiveFlow(f); onClose(); toast('Workflow removed', { label: 'Undo', run: () => archiveFlow(f, true) }); };
  return <aside {...stylex.props(s.panel, full && s.panelFull)} aria-label={f.name}>
    <div {...stylex.props(s.pHead)}><button {...stylex.props(s.back)} aria-label="Back to all tasks" onClick={onClose}><Icon name="back" /></button><span {...stylex.props(s.tile)}><Icon name={f.icon} px={18} /></span>
      <span {...stylex.props(s.stack)}><b {...stylex.props(s.pName)}>{f.name}</b><span {...stylex.props(s.dim)}>{f.address || 'No address'} · started {ago(f.started_at)}</span></span>
      </div>
    <div {...stylex.props(s.facts)}>
      <span {...stylex.props(s.fact)}><span {...stylex.props(s.fTile, s.fWin)}><Icon name="check" px={16} /></span><b>{progress(f)}/{f.steps.length}</b></span>
      <span {...stylex.props(s.fact)}><span {...stylex.props(s.fTile, s.fAcc)}><Icon name="play" px={16} /></span><b>{f.steps.filter(x => look(x, f.steps) === 'ready').length}</b></span>
      <span {...stylex.props(s.fact)}><span {...stylex.props(s.fTile, s.fBad)}><Icon name="warn" px={16} /></span><b>{f.steps.filter(x => x.state === 'stuck').length}</b></span>
      <span {...stylex.props(s.fact)}><span {...stylex.props(s.fTile, s.fDone)}><Icon name="clock" px={16} /></span><b>Day {Math.max(1, Math.ceil((Date.now() - +new Date(f.started_at)) / 864e5))}</b></span></div>
    <div {...stylex.props(s.segs)}>{f.steps.map(x => <i key={x.id} {...stylex.props(s.seg, s[('b_' + look(x, f.steps)) as 'b_done'])} />)}</div>
    <div {...stylex.props(s.pBody)}>
      <Chart f={f} rs={rs} onEdit={setEdit} onTick={tick} />
      <div {...stylex.props(s.addRow)}>
        <input {...stylex.props(s.in)} value={add} onChange={e => setAdd(e.target.value)} placeholder="Add a step" aria-label="Add a step" maxLength={120} onKeyDown={e => { if (e.key === 'Enter') addStep(); }} />
        <input {...stylex.props(s.in, s.inWho)} value={addWho} onChange={e => setAddWho(e.target.value)} placeholder="Who" aria-label="Who does it" maxLength={40} onKeyDown={e => { if (e.key === 'Enter') addStep(); }} />
        <button {...stylex.props(s.addBtn)} aria-label="Add the step" disabled={!add.trim()} onClick={addStep}><Icon name="plus" /></button></div>
    </div>
    <div {...stylex.props(s.pFoot)}><button {...stylex.props(s.btn, s.btnBad)} onClick={remove}><Icon name="bin" px={16} />Remove</button></div>
    {edit && <StepSheet f={f} x={edit} onClose={() => setEdit(null)} />}
  </aside>;
}

// the flow chart (Hayden, 13 Dec: "more like a flow chart"): one band per row, steps side by side in it, and a line
// from every step to each step that waits for it. Lines turn green once the step they come from is done.
function Chart({ f, rs, onEdit, onTick }: { f: Flow; rs: Step[][]; onEdit: (x: Step) => void; onTick: (x: Step) => void }) {
  const box = useRef<HTMLDivElement>(null), [lines, setLines] = useState<{ d: string; done: boolean; k: string }[]>([]), [wh, setWh] = useState([0, 0]);
  const key = f.steps.map(x => x.id + (x.waits || []).join('') + (x.state || '')).join('|');
  useLayoutEffect(() => { const el = box.current; if (!el) return;
    const draw = () => { const o = el.getBoundingClientRect(), at = (id: string) => el.querySelector<HTMLElement>(`[data-step="${id}"]`)?.getBoundingClientRect();
      const out: { d: string; done: boolean; k: string }[] = [];
      for (const x of f.steps) for (const w of x.waits || []) { const a = at(w), b = at(x.id); if (!a || !b) continue;
        const x1 = a.left + a.width / 2 - o.left + el.scrollLeft, y1 = a.bottom - o.top + el.scrollTop, x2 = b.left + b.width / 2 - o.left + el.scrollLeft, y2 = b.top - o.top + el.scrollTop - 4, m = b.top - o.top + el.scrollTop - 24;
        const from = f.steps.find(y => y.id === w)!; out.push({ k: w + '>' + x.id, done: from.state === 'done' || from.state === 'skipped', d: Math.abs(x1 - x2) < 1 ? `M${x1},${y1}V${y2}` : `M${x1},${y1}V${m}H${x2}V${y2}` }); }
      setLines(out); setWh([el.scrollWidth, el.scrollHeight]); };
    draw(); const ro = new ResizeObserver(draw); ro.observe(el); return () => ro.disconnect(); }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} {...stylex.props(s.chart)}>
    <svg {...stylex.props(s.svg)} width={wh[0]} height={wh[1]} aria-hidden="true">
      <defs><marker id="ah" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--p-text4)" /></marker>
        <marker id="ahd" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--p-win)" /></marker></defs>
      {lines.map(l => <path key={l.k} d={l.d} fill="none" strokeWidth="2" stroke={l.done ? 'var(--p-win)' : 'var(--p-text4)'} markerEnd={`url(#${l.done ? 'ahd' : 'ah'})`} />)}</svg>
    {rs.map((r, i) => <div key={i} {...stylex.props(s.bandRow)}><span {...stylex.props(s.bandN)}>{i + 1}</span><div {...stylex.props(s.band)}>{r.map(x => { const lk = look(x, f.steps);
      return <div key={x.id} data-step={x.id} {...stylex.props(s.node, s[('n_' + lk) as 'n_done'])}>
        <button {...stylex.props(s.stepBody, s.inherit)} onClick={() => onEdit(x)} aria-label={`${x.name}, ${LOOK[lk]}`}>
          <b {...stylex.props(s.stepName, (lk === 'skipped') && s.struck, lk === 'waiting' && s.faint)}>{x.name}</b>
          <span {...stylex.props(s.sub, s.ellip, lk === 'waiting' && s.faint)}>{lk === 'stuck' ? x.reason : lk === 'waiting' ? 'Waiting · ' + (x.who || 'Anyone') : lk === 'done' ? `${x.who ? x.who + ' · ' : ''}${ago(x.done_at)}` : x.who || 'Anyone'}</span>
          {x.note && <span {...stylex.props(s.note)}>{x.note}</span>}</button>
        {lk === 'ready' ? <button {...stylex.props(s.tickN)} aria-label={`Done: ${x.name}`} title="Done" onClick={() => onTick(x)}><Icon name="check" px={18} /></button>
          : <span {...stylex.props(s.state)} aria-hidden="true"><Icon name={lk === 'done' ? 'check' : lk === 'stuck' ? 'warn' : lk === 'skipped' ? 'skip' : 'lock'} px={16} /></span>}
      </div>; })}</div></div>)}
  </div>;
}

function StepSheet({ f, x, onClose }: { f: Flow; x: Step; onClose: () => void }) {
  const lk = look(x, f.steps), [who, setWho] = useState(x.who || ''), [note, setNote] = useState(x.note || ''), [reason, setReason] = useState(x.reason || ''), [stuck, setStuck] = useState(false);
  const waits = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(Boolean) as Step[];
  const keep = () => ({ ...(who !== (x.who || '') ? { who } : {}), ...(note !== (x.note || '') ? { note } : {}) });
  const go = (state?: string) => { const ch = { ...keep(), ...(state ? { state } : {}), ...(state === 'stuck' ? { reason } : {}) }; if (Object.keys(ch).length) stepAct(f, x.id, ch); onClose(); };
  return <Sheet title={x.name} onClose={onClose}>
    <div {...stylex.props(s.sState, s[('e_' + lk) as 'e_done'])}><b>{LOOK[lk]}</b>{lk === 'stuck' && <span>{x.reason}</span>}
      {lk === 'waiting' && <span>Waits for {waits.filter(w => look(w, f.steps) !== 'done' && look(w, f.steps) !== 'skipped').map(w => w.name).join(', ')}</span>}</div>
    <div {...stylex.props(s.two)}>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Who</span><input {...stylex.props(s.in)} value={who} onChange={e => setWho(e.target.value)} placeholder="Anyone" maxLength={40} /></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Note</span><input {...stylex.props(s.in)} value={note} onChange={e => setNote(e.target.value)} placeholder="Add a note" maxLength={500} /></label></div>
    {stuck && <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>What's holding it up</span><input {...stylex.props(s.in)} autoFocus value={reason} onChange={e => setReason(e.target.value)} maxLength={200} onKeyDown={e => { if (e.key === 'Enter') go('stuck'); }} /></label>}
    <div {...stylex.props(s.btns)}>
      {lk === 'ready' && !stuck && <><button {...stylex.props(s.btn, s.btnBad)} onClick={() => setStuck(true)}><Icon name="warn" px={16} />Stuck</button>
        <button {...stylex.props(s.btn)} onClick={() => go('skipped')}><Icon name="skip" px={16} />Skip</button>
        <button {...stylex.props(s.btn, s.btnWin)} onClick={() => go('done')}><Icon name="check" px={16} />Done</button></>}
      {stuck && <><button {...stylex.props(s.btn)} onClick={() => setStuck(false)}>Cancel</button><button {...stylex.props(s.btn, s.btnBad)} onClick={() => go('stuck')}>Mark stuck</button></>}
      {lk === 'stuck' && <><button {...stylex.props(s.btn)} onClick={() => go('open')}>Not stuck</button><button {...stylex.props(s.btn, s.btnWin)} onClick={() => go('done')}><Icon name="check" px={16} />Done</button></>}
      {(lk === 'done' || lk === 'skipped') && <button {...stylex.props(s.btn)} onClick={() => go('open')}><Icon name="back" px={16} />Reopen</button>}
      {!stuck && <button {...stylex.props(s.btn, s.btnAcc)} onClick={() => go()}>Save</button>}
    </div>
  </Sheet>;
}

function StartSheet({ tpls, onClose, onStarted }: { tpls: Tpl[]; onClose: () => void; onStarted: (f: Flow | null) => void }) {
  const [t, setT] = useState<Tpl | null>(null), [addr, setAddr] = useState(''), [name, setName] = useState(''), [who, setWho] = useState(''), [busy, setBusy] = useState(false);
  const single = t?.key === 'task';
  const go = async () => { if (!t || busy) return; if (single && !name.trim()) return toast('Say what needs doing');
    setBusy(true); const f = await startFlow(t, single ? name.trim() : '', addr.trim(), single ? [{ id: 'a', name: name.trim(), who: who.trim(), waits: [] }] : undefined); setBusy(false); onStarted(f); };
  if (!t) return <Sheet title="Start" onClose={onClose}>
    <div {...stylex.props(s.grid)}>{tpls.map(x => <button key={x.id} {...stylex.props(s.tplBtn)} onClick={() => setT(x)}>
      <span {...stylex.props(s.tile)}><Icon name={x.icon} px={18} /></span><b>{x.name}</b>{x.key !== 'task' && <span {...stylex.props(s.dim)}>{x.steps.length} steps</span>}</button>)}</div>
  </Sheet>;
  return <Sheet title={t.name} onBack={() => setT(null)} onClose={onClose}>
    {single && <div {...stylex.props(s.two)}>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Task</span><input {...stylex.props(s.in)} autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="What needs doing" maxLength={120} /></label>
      <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Who</span><input {...stylex.props(s.in)} value={who} onChange={e => setWho(e.target.value)} placeholder="Anyone" maxLength={40} /></label></div>}
    <label {...stylex.props(s.field)}><span {...stylex.props(s.lab)}>Address</span><input {...stylex.props(s.in)} autoFocus={!single} value={addr} onChange={e => setAddr(e.target.value)} placeholder="12 Example St, Thirroul" maxLength={160} onKeyDown={e => { if (e.key === 'Enter') go(); }} /></label>
    {!single && <div {...stylex.props(s.preview)}>{rows(t.steps).map((r, i) => <div key={i} {...stylex.props(s.lvl)}><span {...stylex.props(s.lvlN)}>{i + 1}</span>
      <div {...stylex.props(s.lvlSteps)}>{r.map(x => <div key={x.id} {...stylex.props(s.pStep)}><b {...stylex.props(s.stepName)}>{x.name}</b><span {...stylex.props(s.dim)}>{x.who}</span></div>)}</div></div>)}</div>}
    <div {...stylex.props(s.btns)}><button {...stylex.props(s.btn)} onClick={onClose}>Cancel</button><button {...stylex.props(s.btn, s.btnAcc)} disabled={busy} onClick={go}>{busy ? 'Starting' : 'Start'}</button></div>
  </Sheet>;
}

const s = stylex.create({
  wrap: { display: 'flex', flexGrow: 1, minHeight: 0, minWidth: 0, height: '100%', gap: '2px' },
  list: { flexGrow: 1, minWidth: 0, overflowY: 'auto' },
  row: { display: 'grid', gridTemplateColumns: '40px minmax(160px,1.2fr) minmax(140px,1fr) minmax(180px,1.4fr)', alignItems: 'center', columnGap: space.s4, width: '100%', minHeight: '64px', marginTop: '2px', paddingInline: space.s5, borderWidth: 0, textAlign: 'left', fontFamily: 'inherit', color: color.text1, cursor: 'pointer', backgroundColor: { default: color.surface, ':hover': color.hover } },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  edgeAcc: { boxShadow: `inset 3px 0 0 ${color.accent}` }, edgeBad: { boxShadow: `inset 3px 0 0 ${color.bad}` }, edgeWin: { boxShadow: `inset 3px 0 0 ${color.win}` },
  tile: { width: '40px', height: '40px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: color.accent, color: color.onColour },
  tileDone: { backgroundColor: color.win },
  stack: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0 },
  mid: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  ellip: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text3, fontSize: size.sm, fontWeight: 400 },
  badT: { color: color.badText },
  blocks: { display: 'flex', flexWrap: 'wrap', gap: '2px', maxWidth: '100%' },
  blk: { width: '10px', height: '10px', display: 'block' },
  blkBig: { width: '16px', height: '16px' },
  b_done: { backgroundColor: color.win }, b_skipped: { backgroundColor: color.text4 }, b_stuck: { backgroundColor: color.bad }, b_ready: { backgroundColor: color.accent }, b_waiting: { backgroundColor: color.raised2 },
  panel: { width: '480px', flexShrink: 0, display: 'flex', flexDirection: 'column', minHeight: 0, backgroundColor: color.bg },
  panelFull: { width: '100%' },
  pHead: { display: 'flex', alignItems: 'center', gap: space.s4, padding: space.s4, backgroundColor: color.surface },
  pName: { fontSize: size.md },
  x: { marginLeft: 'auto', width: '36px', height: '36px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, cursor: 'pointer', flexShrink: 0 },
  pBar: { display: 'flex', alignItems: 'center', gap: space.s4, paddingInline: space.s4, paddingBlock: space.s3, marginTop: '2px', backgroundColor: color.surface },
  pBody: { flexGrow: 1, minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column', marginTop: '2px', paddingBottom: space.s5 },
  lvl: { display: 'flex', gap: '2px' },
  lvlN: { width: '28px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.text3, fontSize: size.sm, fontWeight: 700 },
  lvlSteps: { flexGrow: 1, minWidth: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '2px' },
  step: { display: 'flex', minHeight: '60px', backgroundColor: color.surface },
  e_done: { boxShadow: `inset 3px 0 0 ${color.win}` }, e_skipped: { boxShadow: `inset 3px 0 0 ${color.text4}` }, e_stuck: { boxShadow: `inset 3px 0 0 ${color.bad}` }, e_ready: { boxShadow: `inset 3px 0 0 ${color.accent}` }, e_waiting: { boxShadow: `inset 3px 0 0 ${color.raised2}` },
  stepBody: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: space.s1, paddingInline: space.s4, paddingBlock: space.s3, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text1, textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' },
  stepName: { fontSize: size.sm, lineHeight: 1.3 },
  struck: { textDecoration: 'line-through', color: color.text3 }, faint: { color: color.text2 },
  note: { fontSize: size.xs, color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  tick: { width: '52px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.win }, color: color.onColour, cursor: 'pointer' },
  state: { width: '52px', flexShrink: 0, display: 'grid', placeItems: 'center' },
  s_done: { color: color.winText }, s_skipped: { color: color.text3 }, s_stuck: { color: color.badText }, s_waiting: { color: color.text3 }, s_ready: {},
  addRow: { display: 'flex', gap: '2px', maxWidth: '640px', width: '100%', alignSelf: 'center', marginTop: space.s5 },
  bandRow: { display: 'flex', gap: space.s4, alignItems: 'stretch', width: '100%', justifyContent: 'center' },
  bandN: { width: '32px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.text3, fontWeight: 700, fontSize: size.md },
  n_done: { backgroundColor: color.win, color: color.onColour }, n_skipped: { backgroundColor: color.raised, color: color.text3 }, n_stuck: { backgroundColor: color.bad, color: color.onColour },
  n_ready: { backgroundColor: color.accent, color: color.onColour }, n_waiting: { backgroundColor: color.surface, color: color.text3 },
  inherit: { color: 'inherit', backgroundColor: { default: 'transparent', ':hover': color.shade } },
  sub: { fontSize: size.sm, fontWeight: 400, opacity: 0.9 },
  tickN: { width: '52px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.shade, ':hover': color.win }, color: color.onColour, cursor: 'pointer' },
  facts: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2px', marginTop: '2px' },
  fact: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface, fontSize: size.md },
  fTile: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', color: color.onColour, flexShrink: 0 },
  fWin: { backgroundColor: color.win }, fAcc: { backgroundColor: color.accent }, fBad: { backgroundColor: color.bad }, fDone: { backgroundColor: color.done },
  segs: { display: 'flex', gap: '2px', marginTop: '2px' },
  seg: { flex: '1 1 0', height: '8px', display: 'block' },
  chart: { position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '48px', paddingBlock: space.s6, paddingInline: space.s5, minWidth: 'min-content' },
  svg: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' },
  band: { position: 'relative', display: 'flex', justifyContent: 'center', gap: space.s6, flexWrap: 'nowrap' },
  node: { display: 'flex', width: '240px', minHeight: '68px', flexShrink: 0 },
  back: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1, cursor: 'pointer', flexShrink: 0 },
  in: { height: '40px', minWidth: 0, width: '100%', boxSizing: 'border-box', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: { default: color.surface, ':focus': color.raised }, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  inWho: { width: '120px', flexShrink: 0 },
  addBtn: { width: '44px', flexShrink: 0, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 }, color: color.onColour, cursor: 'pointer', display: 'grid', placeItems: 'center' },
  pFoot: { display: 'flex', marginTop: '2px' },
  btns: { display: 'flex', gap: '2px', marginTop: space.s3 },
  btn: { flex: '1 1 0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' },
  btnBad: { color: color.badText }, btnWin: { backgroundColor: { default: color.win, ':hover': color.win }, color: color.onColour },
  btnAcc: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  sState: { display: 'flex', flexDirection: 'column', gap: space.s1, paddingInline: space.s4, paddingBlock: space.s3, backgroundColor: color.surface, fontSize: size.sm },
  two: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px', marginTop: space.s3 },
  field: { display: 'flex', flexDirection: 'column', gap: '2px', marginTop: space.s3 },
  lab: { fontSize: size.sm, color: color.text3, paddingInline: space.s4, paddingTop: space.s2, backgroundColor: color.surface },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2px' },
  tplBtn: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s2, padding: space.s4, minHeight: '108px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer' },
  preview: { display: 'flex', flexDirection: 'column', gap: '2px', marginTop: space.s3 },
  pStep: { display: 'flex', flexDirection: 'column', gap: space.s1, padding: space.s3, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.raised2}` },
});
