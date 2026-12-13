// The line with the dots (Hayden's picks, 13 Dec): a thick line down the left, a solid dot for each step, green as far
// down as everything is done; each stage is a big dot with its name; each step beside its dot is a filled block with a
// coloured edge. Tapping a dot moves the step on (not started, doing, done); tapping the block opens the step.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { look, rows, overdue, finished, newId, stageName, fill, when, stagesOf, fromStages, ACT, type Act, type Flow, type Step } from './logic';
import { NameChip, StepWho, StepWhen, stepCal, CircleButton, u, cx } from './ui';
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

// dragging (Hayden, 14 Dec): hold the grip on a step to move it to another place or stage, or the grip on a stage to
// move the whole stage. Works with a mouse or a finger; a line shows where it will land.
type Drag = { kind: 'step'; id: string } | { kind: 'stage'; i: number };
type Over = { st: number; pos: number } | null;
export function StepLine({ f, onOpen, openId }: { f: Flow; onOpen: (id: string) => void; openId: string | null }) {
  const ed = useEd(), rs = rows(f.steps), [adding, setAdding] = useState<number | null>(null), [n, setN] = useState(''), [naming, setNaming] = useState<{ i: number; v: string } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null), [over, setOver] = useState<Over>(null), overRef = useRef<Over>(null);
  const add = (i: number) => { const name = n.trim(); if (!name) return; const gs = stagesOf(f.steps), id = newId(f.steps), x: Step = { id, name, who: '', waits: [] };
    if (gs[i]) gs[i].steps.push(x); else gs.push({ steps: [x] }); ed.save(f, fromStages(gs)); setN(''); setAdding(null); onOpen(id); };
  const rename = (i: number, v: string) => { const ids = new Set(rs[i].map(x => x.id)); ed.save(f, f.steps.map(x => ids.has(x.id) ? { ...x, stage: v.trim() || undefined } : x)); setNaming(null); };
  useEffect(() => { if (!drag) return;
    const move = (e: PointerEvent) => { const el = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('[data-st]') as HTMLElement | null; let o: Over = null;
      if (el) { const st = Number(el.dataset.st), sp = Number(el.dataset.sp), r = el.getBoundingClientRect(), low = e.clientY > r.top + r.height / 2;
        if (drag.kind === 'step') o = sp >= 0 ? { st, pos: sp + (low ? 1 : 0) } : { st, pos: 0 };
        else o = { st: sp === -1 ? st + (low ? 1 : 0) : st + 1, pos: 0 }; }
      overRef.current = o; setOver(o); };
    const up = () => { const o = overRef.current; setDrag(null); setOver(null); overRef.current = null; if (!o) return;
      const gs = stagesOf(f.steps);
      if (drag.kind === 'step') { const from = gs.findIndex(g => g.steps.some(x => x.id === drag.id)), at = gs[from].steps.findIndex(x => x.id === drag.id), x = gs[from].steps[at];
        let pos = o.pos; if (o.st === from && at < pos) pos--; gs[from].steps.splice(at, 1);
        if (o.st >= gs.length) gs.push({ steps: [x] }); else gs[o.st].steps.splice(pos, 0, x); }
      else { const [g] = gs.splice(drag.i, 1); gs.splice(o.st > drag.i ? o.st - 1 : o.st, 0, g); }
      ed.save(f, fromStages(gs)); };
    addEventListener('pointermove', move); addEventListener('pointerup', up, { once: true });
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); }; }, [drag, f, ed]);
  const grip = (d: Drag, label: string) => <span role="button" tabIndex={-1} aria-label={label} title="Drag to move" {...cx(stylex.props(l.grip), "hv")} onPointerDown={e => { e.preventDefault(); e.stopPropagation(); setDrag(d); }} onClick={e => e.stopPropagation()}><Icon name="menu" px={14} /></span>;
  const lineAt = (st: number, pos: number) => drag?.kind === 'step' && over?.st === st && over.pos === pos && <i {...stylex.props(l.drop)} />;
  const stageLine = (st: number) => drag?.kind === 'stage' && over?.st === st && <i {...stylex.props(l.drop)} />;
  let allDone = false, seenUnfinished = !!ed.tpl; const total = rs.length + (adding === rs.length ? 1 : 0);
  return <div {...stylex.props(l.wrap, !!drag && l.dragging)}>
    {[...rs, ...(adding === rs.length ? [[] as Step[]] : [])].map((r, i) => {
      const cur = !ed.tpl && !r.every(finished) && rs.slice(0, i).every(rr => rr.every(finished)), done = !ed.tpl && r.length > 0 && r.every(finished);
      const aboveS: Seg = i === 0 ? 'none' : allDone ? 'done' : 'todo';
      const stageRow = <div key={'g' + i} data-st={i} data-sp={-1} {...stylex.props(l.row, l.rel, drag?.kind === 'stage' && drag.i === i && l.lifted)}>{stageLine(i)}
        <Rail big above={aboveS} below={r.length || adding === i ? (allDone ? 'done' : 'todo') : i < total - 1 ? 'todo' : 'none'} dot={null} />   {/* stages are headings on the line, not circles (Hayden, 14 Dec) */}
        <div {...cx(stylex.props(l.stage), "hvp")}>
          {naming?.i === i ? <input {...stylex.props(l.stageIn)} autoFocus value={naming.v} maxLength={40} aria-label="Stage name" onChange={e => setNaming({ i, v: e.target.value })} onBlur={() => rename(i, naming.v)} onKeyDown={e => { if (e.key === 'Enter') rename(i, naming.v); if (e.key === 'Escape') setNaming(null); }} />
            : <button {...stylex.props(l.stageName)} title="Rename this stage" onClick={() => r.length && setNaming({ i, v: r.find(x => x.stage)?.stage || '' })}>{r.length ? stageName(r, i) : 'New stage'}</button>}
          <span {...stylex.props(u.grow)} />
          <button {...cx(stylex.props(l.plus), "hv")} aria-label={`Add a step to ${stageName(r, i)}`} title="Add a step" onClick={() => setAdding(i)}><Icon name="plus" px={14} /></button>
          {r.length > 0 && rs.length > 1 && grip({ kind: 'stage', i }, `Move ${stageName(r, i)}`)}</div></div>;
      const steps = r.map((x, j) => { const above: Seg = allDone || (!ed.tpl && finished(x) && !seenUnfinished) ? 'done' : 'todo'; if (!finished(x) || ed.tpl) { allDone = false; seenUnfinished = true; } else if (!seenUnfinished) allDone = true;
        const last = i === total - 1 && j === r.length - 1 && adding !== i, t = tone(f, x);
        return <div key={x.id} data-st={i} data-sp={j} {...stylex.props(l.row, l.rel, drag?.kind === 'step' && drag.id === x.id && l.lifted)}>{lineAt(i, j)}
          <Rail above={above} below={last ? 'none' : allDone ? 'done' : 'todo'} dot={ed.tpl ? <i {...stylex.props(l.dot, l.d_wait)} /> :
            <CircleButton f={f} s={x} px={18} />} />
          <Block f={f} x={x} t={ed.tpl ? 'wait' : t} on={openId === x.id} onOpen={() => onOpen(x.id)} grip={grip({ kind: 'step', id: x.id }, `Move ${x.name}`)} />
          {j === r.length - 1 && lineAt(i, j + 1) && <i {...stylex.props(l.drop, l.dropLow)} />}
        </div>; });
      const adder = adding === i && <div key={'a' + i} {...stylex.props(l.row)}><Rail above={allDone ? 'done' : 'todo'} below={i === total - 1 ? 'none' : 'todo'} dot={<i {...stylex.props(l.dot, l.d_wait)} />} />
        <div {...stylex.props(l.block, l.e_wait)}><input {...stylex.props(u.ghostIn)} autoFocus value={n} maxLength={120} placeholder="Step name, then Enter" aria-label="New step name"
          onChange={e => setN(e.target.value)} onBlur={() => { if (!n.trim()) setAdding(null); }} onKeyDown={e => { if (e.key === 'Enter') add(i); if (e.key === 'Escape') { setN(''); setAdding(null); } }} /></div></div>;
      return [stageRow, ...steps, adder]; })}
    <div data-st={rs.length} data-sp={-2} {...stylex.props(l.rel)}>{(lineAt(rs.length, 0) || stageLine(rs.length)) && <i {...stylex.props(l.drop)} />}
      <button {...stylex.props(l.addStage)} onClick={() => setAdding(rs.length)}><Icon name="plus" px={14} />{drag?.kind === 'step' ? 'Drop here for a new stage' : 'Add a stage'}</button></div>
  </div>;
}

// a step as a filled block with a coloured edge: the name, its person and date, and the one thing to know
function Block({ f, x, t, on, onOpen, grip }: { f: Flow; x: Step; t: string; on: boolean; onOpen: () => void; grip?: ReactNode }) {
  const ed = useEd(), k = look(x, f.steps), late = overdue(x, f.steps), files = (x.files || []).length, checks = x.checks || [];
  const what = ed.tpl ? [x.needs_doc && 'Needs a file', x.needs_date && 'Needs a date', x.due_days && `Due ${x.due_days} day${x.due_days > 1 ? 's' : ''} after it's ready`].filter(Boolean).join(' · ')
    : k === 'stuck' ? (x.reason || 'Urgent') : late ? ''
    : k === 'needsfile' ? <span {...stylex.props(l.warn)}>Needs a file</span> : k === 'waiting' ? 'Waiting' : k === 'skipped' ? 'Skipped' : '';
  return <div role="button" tabIndex={0} {...cx(stylex.props(l.block, l[('e_' + t) as 'e_done'], on && l.blockOn), 'hvp')} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <div {...stylex.props(l.words)}>
      <span {...stylex.props(l.name, (k === 'waiting' || k === 'skipped') && !ed.tpl && l.faint, k === 'done' && !ed.tpl && l.doneName)}>{x.name}</span>
      {(what || checks.length > 0 || files > 0) && <span {...stylex.props(l.sub)}>{what}{checks.length > 0 && <span>{what ? ' · ' : ''}{checks.filter(c => c.done).length} of {checks.length}</span>}{files > 0 && <span {...stylex.props(l.clip)}><Icon name="clip" px={11} />{files}</span>}</span>}
    </div>
    <StepWho f={f} s={x} onPick={ed.tpl ? w => ed.save(f, f.steps.map(y => y.id === x.id ? { ...y, who: w } : y)) : undefined} />{!ed.tpl && <StepWhen f={f} s={x} />}{grip}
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
  e_done: {}, e_bad: {}, e_doing: {}, e_ready: {}, e_wait: {},
  rel: { position: 'relative' },
  dragging: { userSelect: 'none', cursor: 'grabbing' },
  lifted: { opacity: 0.35 },
  drop: { position: 'absolute', left: '40px', right: 0, top: '-3px', height: '3px', backgroundColor: color.accent, display: 'block', zIndex: 2, pointerEvents: 'none' },
  dropLow: { top: 'auto', bottom: '1px' },
  grip: { width: '28px', height: '32px', flexShrink: 0, display: 'grid', placeItems: 'center', color: color.text4, cursor: 'grab', touchAction: 'none' },
  wrap: { display: 'flex', flexDirection: 'column', paddingInline: space.s3, paddingBottom: space.s5 },
  row: { display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', columnGap: space.s3 },
  rail: { position: 'relative', minHeight: '100%' },
  seg: { position: 'absolute', left: '13px', width: '2px', backgroundColor: color.lineStrong, display: 'block', transitionProperty: 'background-color', transitionDuration: '.3s', transitionTimingFunction: 'ease-out' },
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
  nodeDone: { boxShadow: `inset 0 0 0 3px ${color.done}` }, nodeNow: { boxShadow: `inset 0 0 0 3px ${color.text1}` },
  stage: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '44px', minWidth: 0 },
  stageName: { userSelect: 'none', borderWidth: 0, padding: 0, backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontWeight: 700, fontFamily: 'inherit', cursor: 'text', whiteSpace: 'nowrap' },
  stageIn: { height: '28px', width: '180px', paddingInline: space.s2, borderWidth: 0, outline: 'none', backgroundColor: color.surface, color: color.text1, fontSize: size.md, fontWeight: 700, fontFamily: 'inherit', boxShadow: `inset 0 -2px 0 ${color.accent}` },
  dim: { color: color.text3, fontSize: size.xs, whiteSpace: 'nowrap' },
  plus: { width: '26px', height: '26px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, cursor: 'pointer' },
  block: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '48px', marginBottom: '2px', paddingBlock: space.s2, paddingLeft: space.s4, paddingRight: space.s3, backgroundColor: { default: color.surface, ':hover': color.hover }, transitionProperty: 'background-color', transitionDuration: '.12s', cursor: 'pointer', outline: 'none', minWidth: 0 },
  blockOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  name: { fontSize: size.md, fontWeight: 600, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  faint: { color: color.text3, fontWeight: 500 }, doneName: { color: color.text2, fontWeight: 500 },
  sub: { display: 'flex', alignItems: 'center', gap: space.s1, fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minHeight: '16px' },
  clip: { display: 'inline-flex', alignItems: 'center', gap: '2px', marginLeft: space.s2 },
  bad: { color: color.text3 }, warn: { color: color.text3 },
  addStage: { display: 'flex', alignItems: 'center', gap: space.s2, height: '36px', marginLeft: '40px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer', alignSelf: 'flex-start' },
  thin: { width: '2px', left: '13px', backgroundColor: color.line },
  aboveA: { top: 0, height: '16px' }, belowA: { top: '16px', bottom: 0 }, dotAtA: { position: 'absolute', top: '16px', left: '14px', transform: 'translate(-50%, -50%)' },
  small: { width: '8px', height: '8px', borderRadius: '50%', display: 'block' },
  actRow: {},
  act: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '32px', fontSize: size.sm, color: color.text2, minWidth: 0 },
  actW: { flexGrow: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
});
