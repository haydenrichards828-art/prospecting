// The line with the dots (Hayden's picks, 13 Dec): a thick line down the left, a solid dot for each step, green as far
// down as everything is done; each stage is a big dot with its name; each step beside its dot is a filled block with a
// coloured edge. Tapping a dot moves the step on (not started, doing, done); tapping the block opens the step.
import * as stylex from '@stylexjs/stylex';
import { useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { look, rows, overdue, finished, newId, stageName, fill, when, ACT, type Act, type Flow, type Step } from './logic';
import { NameChip, stepCal, tapStep, LOOK, u } from './ui';
import { useEd } from './ed';

type Seg = 'done' | 'todo' | 'none';
const tone = (f: Flow, x: Step) => { const k = look(x, f.steps); return k === 'done' ? 'done' : k === 'stuck' || overdue(x, f.steps) ? 'bad' : k === 'waiting' || k === 'skipped' ? 'wait' : fill(x, f.steps) > 0 ? 'doing' : 'ready'; };

// one place on the line: the line above, the line below, and the dot on it
function Rail({ above, below, dot, big }: { above: Seg; below: Seg; dot: ReactNode; big?: boolean }) {
  return <span {...stylex.props(l.rail)}>
    {above !== 'none' && <i {...stylex.props(l.seg, l.above, big && l.aboveBig, above === 'done' && l.segDone)} />}
    {below !== 'none' && <i {...stylex.props(l.seg, l.below, big && l.belowBig, below === 'done' && l.segDone)} />}
    <span {...stylex.props(l.dotAt, big && l.dotAtBig)}>{dot}</span></span>;
}

export function StepLine({ f, onOpen, openId }: { f: Flow; onOpen: (id: string) => void; openId: string | null }) {
  const ed = useEd(), rs = rows(f.steps), [adding, setAdding] = useState<number | null>(null), [n, setN] = useState(''), [naming, setNaming] = useState<{ i: number; v: string } | null>(null);
  const add = (i: number) => { const name = n.trim(); if (!name) return; const r = rs[i], prev = rs[i - 1] || [];
    const id = newId(f.steps); ed.save(f, [...f.steps, { id, name, who: '', waits: prev.map(x => x.id), ...(r?.[0]?.stage ? { stage: r[0].stage } : i >= rs.length ? { stage: '' } : {}) }]); setN(''); onOpen(id); };
  const rename = (i: number, v: string) => { const ids = new Set(rs[i].map(x => x.id)); ed.save(f, f.steps.map(x => ids.has(x.id) ? { ...x, stage: v.trim() || undefined } : x)); setNaming(null); };
  let allDone = !ed.tpl; const total = rs.length + (adding === rs.length ? 1 : 0);
  return <div {...stylex.props(l.wrap)}>
    {[...rs, ...(adding === rs.length ? [[] as Step[]] : [])].map((r, i) => {
      const cur = !ed.tpl && !r.every(finished) && rs.slice(0, i).every(rr => rr.every(finished)), done = !ed.tpl && r.length > 0 && r.every(finished);
      const aboveS: Seg = i === 0 ? 'none' : allDone ? 'done' : 'todo';
      const stageRow = <div key={'g' + i} {...stylex.props(l.row)}>
        <Rail big above={aboveS} below={r.length || adding === i ? (allDone ? 'done' : 'todo') : i < total - 1 ? 'todo' : 'none'} dot={<i {...stylex.props(l.node, done && l.nodeDone, cur && l.nodeNow)} />} />
        <div {...stylex.props(l.stage)}>
          {naming?.i === i ? <input {...stylex.props(l.stageIn)} autoFocus value={naming.v} maxLength={40} aria-label="Stage name" onChange={e => setNaming({ i, v: e.target.value })} onBlur={() => rename(i, naming.v)} onKeyDown={e => { if (e.key === 'Enter') rename(i, naming.v); if (e.key === 'Escape') setNaming(null); }} />
            : <button {...stylex.props(l.stageName)} title="Rename this stage" onClick={() => r.length && setNaming({ i, v: r.find(x => x.stage)?.stage || '' })}>{r.length ? stageName(r, i) : 'New stage'}</button>}
          <span {...stylex.props(l.dim)}>Stage {i + 1}{r.length > 1 ? ` · ${r.length} at the same time` : ''}</span><span {...stylex.props(u.grow)} />
          {r.length > 0 && !ed.tpl && <span {...stylex.props(l.dim)}>{r.filter(finished).length}/{r.length}</span>}
          <button {...stylex.props(l.plus)} aria-label={`Add a step to ${stageName(r, i)}`} title="Add a step" onClick={() => setAdding(i)}><Icon name="plus" px={14} /></button></div></div>;
      const steps = r.map((x, j) => { const above: Seg = allDone ? 'done' : 'todo'; if (!finished(x) || ed.tpl) allDone = false;
        const last = i === total - 1 && j === r.length - 1 && adding !== i, t = tone(f, x);
        return <div key={x.id} {...stylex.props(l.row)}>
          <Rail above={above} below={last ? 'none' : allDone ? 'done' : 'todo'} dot={ed.tpl ? <i {...stylex.props(l.dot, l.d_wait)} /> :
            <button {...stylex.props(l.dotBtn)} aria-label={`${x.name}: ${LOOK[look(x, f.steps)]}`} title="Tap to move on" onClick={() => tapStep(f, x)}><i {...stylex.props(l.dot, l[('d_' + t) as 'd_done'])} /></button>} />
          <Block f={f} x={x} t={ed.tpl ? 'wait' : t} on={openId === x.id} onOpen={() => onOpen(x.id)} />
        </div>; });
      const adder = adding === i && <div key={'a' + i} {...stylex.props(l.row)}><Rail above={allDone ? 'done' : 'todo'} below={i === total - 1 ? 'none' : 'todo'} dot={<i {...stylex.props(l.dot, l.d_wait)} />} />
        <div {...stylex.props(l.block, l.e_wait)}><input {...stylex.props(u.ghostIn)} autoFocus value={n} maxLength={120} placeholder="Step name, then Enter" aria-label="New step name"
          onChange={e => setN(e.target.value)} onBlur={() => { if (!n.trim()) setAdding(null); }} onKeyDown={e => { if (e.key === 'Enter') add(i); if (e.key === 'Escape') { setN(''); setAdding(null); } }} /></div></div>;
      return [stageRow, ...steps, adder]; })}
    <button {...stylex.props(l.addStage)} onClick={() => setAdding(rs.length)}><Icon name="plus" px={14} />Add a stage</button>
  </div>;
}

// a step as a filled block with a coloured edge: the name, its person and date, and the one thing to know
function Block({ f, x, t, on, onOpen }: { f: Flow; x: Step; t: string; on: boolean; onOpen: () => void }) {
  const ed = useEd(), k = look(x, f.steps), late = overdue(x, f.steps), files = (x.files || []).length, checks = x.checks || [];
  const waits = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(y => y && !finished(y)) as Step[];
  const what = ed.tpl ? [x.needs_doc && 'Needs a file', x.needs_date && 'Needs a date', x.due_days && `Due ${x.due_days} day${x.due_days > 1 ? 's' : ''} after it's ready`].filter(Boolean).join(' · ')
    : k === 'stuck' ? <span {...stylex.props(l.bad)}>{x.reason || 'Stuck'}</span> : late ? <span {...stylex.props(l.bad)}>Overdue</span>
    : k === 'needsfile' ? <span {...stylex.props(l.warn)}>Needs a file</span> : k === 'waiting' ? `Waiting on ${waits.map(w => w.name).join(', ')}` : k === 'skipped' ? 'Skipped' : '';
  return <div role="button" tabIndex={0} {...stylex.props(l.block, l[('e_' + t) as 'e_done'], on && l.blockOn)} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <div {...stylex.props(l.words)}>
      <span {...stylex.props(l.name, (k === 'waiting' || k === 'skipped') && !ed.tpl && l.faint, k === 'done' && !ed.tpl && l.doneName)}>{x.name}</span>
      <span {...stylex.props(l.sub)}>{what}{checks.length > 0 && <span>{what ? ' · ' : ''}{checks.filter(c => c.done).length} of {checks.length}</span>}{files > 0 && <span {...stylex.props(l.clip)}><Icon name="clip" px={11} />{files}</span>}</span>
    </div>
    <NameChip name={x.who} />{!ed.tpl && stepCal(f, x)}
  </div>;
}

// what has happened, newest first, as small dots down a thin line
const actTone = (w: string) => w === 'done' ? l.d_done : w === 'stuck' ? l.d_bad : w === 'started' || w === 'doing' ? l.d_ready : w === 'file added' ? l.d_doing : l.d_grey;
export function ActLine({ acts, step }: { acts: Act[]; step?: boolean }) {
  if (!acts.length) return <div {...stylex.props(u.empty)}>Nothing yet</div>;
  return <div>{acts.map((a, i) => <div key={i} {...stylex.props(l.row, l.actRow)}>
    <span {...stylex.props(l.rail)}>{i > 0 && <i {...stylex.props(l.seg, l.thin, l.aboveA)} />}{i < acts.length - 1 && <i {...stylex.props(l.seg, l.thin, l.belowA)} />}<span {...stylex.props(l.dotAtA)}><i {...stylex.props(l.small, actTone(a.what))} /></span></span>
    <div {...stylex.props(l.act)}><span {...stylex.props(l.actW)}><b>{ACT[a.what] || a.what}</b>{!step && a.step ? ' · ' + a.step : ''}{a.detail ? ' · ' + a.detail : ''}</span><span {...stylex.props(l.dim)}>{when(a.at)}</span></div>
  </div>)}</div>;
}

const l = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', paddingInline: space.s3, paddingBottom: space.s5 },
  row: { display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', columnGap: space.s3 },
  rail: { position: 'relative', minHeight: '100%' },
  seg: { position: 'absolute', left: '12px', width: '4px', backgroundColor: color.lineStrong, display: 'block' },
  segDone: { backgroundColor: color.done },
  above: { top: 0, height: '30px' }, below: { top: '30px', bottom: 0 },
  aboveBig: { height: '22px' }, belowBig: { top: '22px' },
  dotAt: { position: 'absolute', top: '30px', left: '14px', transform: 'translate(-50%, -50%)', display: 'grid', placeItems: 'center' },
  dotAtBig: { top: '22px' },
  dotBtn: { width: '26px', height: '26px', display: 'grid', placeItems: 'center', borderWidth: 0, padding: 0, borderRadius: '50%', backgroundColor: 'transparent', cursor: 'pointer' },
  dot: { width: '14px', height: '14px', borderRadius: '50%', display: 'block' },
  d_done: { backgroundColor: color.done }, d_bad: { backgroundColor: color.late }, d_doing: { backgroundColor: color.warn }, d_ready: { backgroundColor: color.accent },
  d_wait: { backgroundColor: color.bg, boxShadow: `inset 0 0 0 2px ${color.text4}` }, d_grey: { backgroundColor: color.text3 },
  node: { width: '20px', height: '20px', borderRadius: '50%', display: 'block', backgroundColor: color.bg, boxShadow: `inset 0 0 0 3px ${color.text3}` },
  nodeDone: { boxShadow: `inset 0 0 0 3px ${color.done}` }, nodeNow: { boxShadow: `inset 0 0 0 3px ${color.accent}` },
  stage: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '44px', minWidth: 0 },
  stageName: { borderWidth: 0, padding: 0, backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontWeight: 700, fontFamily: 'inherit', cursor: 'text', whiteSpace: 'nowrap' },
  stageIn: { height: '28px', width: '180px', paddingInline: space.s2, borderWidth: 0, outline: 'none', backgroundColor: color.surface, color: color.text1, fontSize: size.md, fontWeight: 700, fontFamily: 'inherit', boxShadow: `inset 0 -2px 0 ${color.accent}` },
  dim: { color: color.text3, fontSize: size.xs, whiteSpace: 'nowrap' },
  plus: { width: '26px', height: '26px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, cursor: 'pointer' },
  block: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '56px', marginBottom: '4px', paddingBlock: space.s2, paddingLeft: space.s5, paddingRight: space.s3, backgroundColor: { default: color.surface, ':hover': color.hover }, cursor: 'pointer', outline: 'none', minWidth: 0 },
  blockOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  e_done: { boxShadow: `inset 4px 0 0 ${color.done}` }, e_bad: { boxShadow: `inset 4px 0 0 ${color.late}` }, e_doing: { boxShadow: `inset 4px 0 0 ${color.warn}` },
  e_ready: { boxShadow: `inset 4px 0 0 ${color.accent}` }, e_wait: { boxShadow: `inset 4px 0 0 ${color.lineStrong}` },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  name: { fontSize: size.md, fontWeight: 600, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  faint: { color: color.text3, fontWeight: 500 }, doneName: { color: color.text2, fontWeight: 500 },
  sub: { display: 'flex', alignItems: 'center', gap: space.s1, fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minHeight: '16px' },
  clip: { display: 'inline-flex', alignItems: 'center', gap: '2px', marginLeft: space.s2 },
  bad: { color: color.badText, fontWeight: 600 }, warn: { color: color.warnText, fontWeight: 600 },
  addStage: { display: 'flex', alignItems: 'center', gap: space.s2, height: '36px', marginLeft: '40px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer', alignSelf: 'flex-start' },
  thin: { width: '2px', left: '13px', backgroundColor: color.line },
  aboveA: { top: 0, height: '16px' }, belowA: { top: '16px', bottom: 0 }, dotAtA: { position: 'absolute', top: '16px', left: '14px', transform: 'translate(-50%, -50%)' },
  small: { width: '8px', height: '8px', borderRadius: '50%', display: 'block' },
  actRow: {},
  act: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '32px', fontSize: size.sm, color: color.text2, minWidth: 0 },
  actW: { flexGrow: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
});
