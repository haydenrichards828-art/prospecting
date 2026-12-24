// The line with the dots (Hayden's picks, 13 Dec): a thick line down the left, a solid dot for each step, green as far
// down as everything is done; each stage is a big dot with its name; each step beside its dot is a filled block with a
// coloured edge. Tapping a dot moves the step on (not started, doing, done); tapping the block opens the step.
import { flow } from '../ui/motion';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useNarrow } from '../ui/parts';
import { look, rows, overdue, finished, newId, stageName, fill, when, stagesOf, fromStages, ACT, type Act, type Flow, type Step } from './logic';
import { NameChip, StepWho, StepWhen, stepCal, CircleButton, u, cx } from './ui';
import { useEd } from './ed';

const tone = (f: Flow, x: Step) => { const k = look(x, f.steps); return k === 'done' ? 'done' : k === 'stuck' || overdue(x, f.steps) ? 'bad' : k === 'waiting' || k === 'skipped' ? 'wait' : fill(x, f.steps) > 0 ? 'doing' : 'ready'; };

// one place on the line (HAY-114): the half of the line above its dot, the half below, and the dot, cut out of the
// line by a small gap so the line never runs through a ring. The green is one fill that runs down from the top to the
// first step not done yet; when that changes it flows down (or back up) half a step at a time, so ticking a step
// visibly carries the line on to the next one. p is this place's number down the line, g where the green stops now
// and was where it stopped before the last change, so each half knows when its turn comes. Stages have no dot.
const FLOW = 70; // ms per half step
function Rail({ p, n, g, was, dot }: { p: number; n: number; g: number; was: number; dot: ReactNode }) {
  const half = (h: number, at: stylex.StyleXStyles) => { const on = h < 2 * g, d = g > was ? (h - 2 * was) * FLOW : g < was ? (2 * was - 1 - h) * FLOW : 0;
    return <i {...stylex.props(l.seg, at)}><i {...stylex.props(l.fill, on && l.fillOn)} style={d > 0 ? { transitionDelay: d + 'ms' } : undefined} /></i>; };
  return <span {...stylex.props(l.rail)}>
    {p > 0 && half(2 * p - 1, l.above)}
    {p < n - 1 && half(2 * p, l.below)}
    {dot && <span {...stylex.props(l.dotAt)}><span {...stylex.props(l.cut)}>{dot}</span></span>}</span>;
}

// dragging (Hayden, 14 Dec): hold the grip on a step to move it to another place or stage, or the grip on a stage to
// move the whole stage. Works with a mouse or a finger; a line shows where it will land.
type Drag = { kind: 'step'; id: string } | { kind: 'stage'; i: number };
type Over = { st: number; pos: number } | null;
export function StepLine({ f, onOpen, openId }: { f: Flow; onOpen: (id: string) => void; openId: string | null }) {
  const ed = useEd(), narrow = useNarrow(), rs = rows(f.steps), [adding, setAdding] = useState<number | null>(null), [n, setN] = useState(''), [naming, setNaming] = useState<{ i: number; v: string } | null>(null);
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
  // phones: the handles only show while a template is being built; on a live workflow they were a second column of noise
  const grip = (d: Drag, label: string) => (!narrow || ed.tpl) && <span role="button" tabIndex={-1} aria-label={label} data-tip="Drag to move" {...cx(stylex.props(l.grip), "hv")} onPointerDown={e => { e.preventDefault(); e.stopPropagation(); setDrag(d); }} onClick={e => e.stopPropagation()}><Icon name="menu" px={14} /></span>;
  const live = narrow && !ed.tpl;   // a phone: no + and no count on every stage, they're in the menu and on the line (25 Dec)
  useEffect(() => { const f = (e: Event) => { const k = rs.findIndex(r => r.some(x => !finished(x))); setAdding((e as CustomEvent).detail === 'stage' ? rs.length : k < 0 ? Math.max(0, rs.length - 1) : k); }; addEventListener('v2flowadd', f); return () => removeEventListener('v2flowadd', f); });
  const lineAt = (st: number, pos: number) => drag?.kind === 'step' && over?.st === st && over.pos === pos && <i {...stylex.props(l.drop)} />;
  const stageLine = (st: number) => drag?.kind === 'stage' && over?.st === st && <i {...stylex.props(l.drop)} />;
  // every place on the line in order, so the green can be one run from the top
  const groups = [...rs, ...(adding === rs.length ? [[] as Step[]] : [])], pts: string[] = [];
  groups.forEach((r, i) => { pts.push('g' + i); r.forEach(x => pts.push(x.id)); if (adding === i) pts.push('a' + i); });
  const firstOpen = ed.tpl ? 0 : pts.findIndex(k => { const x = f.steps.find(y => y.id === k); return !!x && !finished(x); });
  // where the green stopped before the last change: kept until the next change, so a later redraw can't cut a flow short
  const g = ed.tpl ? 0 : firstOpen < 0 ? pts.length - 1 : firstOpen, last = useRef({ g, from: g });
  if (last.current.g !== g) last.current = { g, from: last.current.g };
  const rail = (key: string, dot: ReactNode) => <Rail p={pts.indexOf(key)} n={pts.length} g={g} was={last.current.from} dot={dot} />;
  return <div ref={flow} {...stylex.props(l.wrap, !!drag && l.dragging)}>
    {groups.flatMap((r, i) => {
      const stageRow = <div key={'g' + i} data-st={i} data-sp={-1} {...stylex.props(l.row, l.rel, drag?.kind === 'stage' && drag.i === i && l.lifted)}>{stageLine(i)}
        {rail('g' + i, null)}   {/* stages are headings on the line, not circles (Hayden, 14 Dec) */}
        <div {...cx(stylex.props(l.stage), "hvp")}>
          {naming?.i === i ? <input {...stylex.props(l.stageIn)} autoFocus value={naming.v} maxLength={40} aria-label="Stage name" onChange={e => setNaming({ i, v: e.target.value })} onBlur={() => rename(i, naming.v)} onKeyDown={e => { if (e.key === 'Enter') rename(i, naming.v); if (e.key === 'Escape') setNaming(null); }} />
            : <button data-hit="" {...stylex.props(l.stageName)} data-tip="Rename this stage" onClick={() => r.length && setNaming({ i, v: r.find(x => x.stage)?.stage || '' })}>{r.length ? stageName(r, i) : 'New stage'}</button>}
          {r.length > 0 && !ed.tpl && !live && (() => { const d = r.filter(finished).length; return <span {...stylex.props(l.count, d === r.length && l.countDone)} aria-label={`${d} of ${r.length} done`}>{d}/{r.length}</span>; })()}
          <span {...stylex.props(u.grow)} />
          {!live && <button data-hit="" {...cx(stylex.props(l.plus), "hv")} aria-label={`Add a step to ${stageName(r, i)}`} data-tip="Add a step" onClick={() => setAdding(i)}><Icon name="plus" px={14} /></button>}
          {r.length > 0 && rs.length > 1 && grip({ kind: 'stage', i }, `Move ${stageName(r, i)}`)}</div></div>;
      const steps = r.map((x, j) => { const t = tone(f, x);
        return <div key={x.id} data-st={i} data-sp={j} {...stylex.props(l.row, l.rel, drag?.kind === 'step' && drag.id === x.id && l.lifted)}>{lineAt(i, j)}
          {rail(x.id, ed.tpl ? <i {...stylex.props(l.dot, l.d_wait)} /> : <CircleButton f={f} s={x} px={20} />)}
          <Block f={f} x={x} t={ed.tpl ? 'wait' : t} on={openId === x.id} onOpen={() => onOpen(x.id)} grip={grip({ kind: 'step', id: x.id }, `Move ${x.name}`)} />
          {j === r.length - 1 && lineAt(i, j + 1) && <i {...stylex.props(l.drop, l.dropLow)} />}
        </div>; });
      const adder = adding === i && <div key={'a' + i} {...stylex.props(l.row)}>{rail('a' + i, <i {...stylex.props(l.dot, l.d_wait)} />)}
        <div {...stylex.props(l.block, l.e_wait)}><input {...stylex.props(u.ghostIn)} autoFocus value={n} maxLength={120} placeholder="Step name, then Enter" aria-label="New step name"
          onChange={e => setN(e.target.value)} onBlur={() => { if (!n.trim()) setAdding(null); }} onKeyDown={e => { if (e.key === 'Enter') add(i); if (e.key === 'Escape') { setN(''); setAdding(null); } }} /></div></div>;
      return [stageRow, ...steps, adder]; })}
    <div data-st={rs.length} data-sp={-2} {...stylex.props(l.rel)}>{(lineAt(rs.length, 0) || stageLine(rs.length)) && <i {...stylex.props(l.drop)} />}
      {!live && <button {...stylex.props(l.addStage)} onClick={() => setAdding(rs.length)}><Icon name="plus" px={14} />{drag?.kind === 'step' ? 'Drop here for a new stage' : 'Add a stage'}</button>}</div>
  </div>;
}

// a step as a filled block with a coloured edge: the name, its person and date, and the one thing to know
function Block({ f, x, t, on, onOpen, grip }: { f: Flow; x: Step; t: string; on: boolean; onOpen: () => void; grip?: ReactNode }) {
  const ed = useEd(), k = look(x, f.steps), late = overdue(x, f.steps), files = (x.files || []).length, checks = x.checks || [];
  const what = ed.tpl ? [x.needs_doc && 'Needs a file', x.needs_date && 'Task date'].filter(Boolean).join(' · ')
    : k === 'stuck' ? (x.reason || 'Urgent') : late ? ''
    : k === 'needsfile' ? <span {...stylex.props(l.warn)}>Needs a file</span> : k === 'waiting' ? 'Waiting' : k === 'skipped' ? 'Skipped' : '';
  return <div role="button" tabIndex={0} {...cx(stylex.props(l.block, l[('e_' + t) as 'e_done'], on && l.blockOn), 'hvp')} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter') onOpen(); }}>
    <div {...stylex.props(l.words)}>
      <span {...stylex.props(l.name, (k === 'waiting' || k === 'skipped') && !ed.tpl && l.faint, k === 'done' && !ed.tpl && l.doneName)}>{x.name}</span>
      {(what || checks.length > 0 || files > 0) && <span {...stylex.props(l.sub)}>{what}{checks.length > 0 && <span>{what ? ' · ' : ''}{checks.filter(c => c.done).length}/{checks.length}</span>}{files > 0 && <span {...stylex.props(l.clip)}><Icon name="clip" px={11} />{files}</span>}</span>}
    </div>
    <StepWho short f={f} s={x} onPick={ed.tpl ? w => ed.save(f, f.steps.map(y => y.id === x.id ? { ...y, who: w } : y)) : undefined} />{!ed.tpl && <StepWhen short f={f} s={x} />}{grip}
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
  // on a touch screen there's no hover to hide the grip, so it's narrow and faint there; still there to hold and drag
  grip: { width: { default: '28px', '@media (hover: none)': '20px' }, height: '32px', flexShrink: 0, display: 'grid', placeItems: 'center', color: color.text4, opacity: { default: null, '@media (hover: none)': 0.45 }, cursor: 'grab', touchAction: 'none' },
  wrap: { display: 'flex', flexDirection: 'column', paddingLeft: { default: space.s3, '@media (max-width: 700px)': space.s4 }, paddingRight: { default: space.s3, '@media (max-width: 700px)': space.s5 }, paddingBottom: space.s5 },
  row: { display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', columnGap: space.s3 },
  rail: { position: 'relative', minHeight: '100%' },
  seg: { position: 'absolute', left: '13px', width: '2px', backgroundColor: color.lineStrong, display: 'block', overflow: 'hidden' },
  fill: { position: 'absolute', inset: 0, display: 'block', backgroundColor: color.done, transformOrigin: 'top', transform: 'scaleY(0)',
    transitionProperty: { default: 'transform', '@media (prefers-reduced-motion: reduce)': 'none' }, transitionDuration: '70ms', transitionTimingFunction: 'linear' },
  fillOn: { transform: 'none' },
  // the middle of the block beside it, whatever its height
  above: { top: 0, height: '50%' }, below: { top: '50%', bottom: 0 },
  // centred on the line with a zero height grid, not a transform: a transform here traps the status menu (a fixed pop up)
  // inside the dot, so it opened in the wrong place under the rows below (HAY-114)
  dotAt: { position: 'absolute', top: '50%', left: 0, width: '28px', height: 0, display: 'grid', gridTemplateColumns: '28px', gridTemplateRows: '0px', placeItems: 'center' },
  cut: { display: 'grid', placeItems: 'center', padding: '3px', borderRadius: '50%', backgroundColor: color.bg },
  dotBtn: { width: '26px', height: '26px', display: 'grid', placeItems: 'center', borderWidth: 0, padding: 0, borderRadius: '50%', backgroundColor: 'transparent', cursor: 'pointer' },
  dot: { width: '14px', height: '14px', borderRadius: '50%', display: 'block' },
  d_done: { backgroundColor: color.done }, d_bad: { backgroundColor: color.late }, d_doing: { backgroundColor: color.warn }, d_ready: { backgroundColor: color.accent },
  d_wait: { backgroundColor: color.bg, boxShadow: `inset 0 0 0 2px ${color.text4}` }, d_grey: { backgroundColor: color.text3 },
  node: { width: '20px', height: '20px', borderRadius: '50%', display: 'block', backgroundColor: color.bg, boxShadow: `inset 0 0 0 3px ${color.text3}` },
  nodeDone: { boxShadow: `inset 0 0 0 3px ${color.done}` }, nodeNow: { boxShadow: `inset 0 0 0 3px ${color.text1}` },
  stage: { display: 'flex', alignItems: 'center', gap: space.s2, minHeight: { default: '40px', '@media (max-width: 700px)': '46px' }, paddingTop: { default: space.s3, '@media (max-width: 700px)': 0 }, paddingLeft: space.s3, paddingRight: space.s2, minWidth: 0, boxShadow: { default: `inset 0 -1px 0 ${color.line}`, '@media (max-width: 700px)': 'none' } },
  count: { color: color.text3, fontSize: size.xs, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  countDone: { color: color.done },
  stageName: { userSelect: 'none', borderWidth: 0, padding: 0, backgroundColor: 'transparent', color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'text', whiteSpace: 'nowrap' },
  stageIn: { height: '28px', width: '180px', paddingInline: space.s2, borderWidth: 0, outline: 'none', backgroundColor: color.surface, color: color.text1, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit', boxShadow: `inset 0 -2px 0 ${color.accent}` },
  dim: { color: color.text3, fontSize: size.xs, whiteSpace: 'nowrap' },
  plus: { width: { default: '26px', '@media (max-width: 700px)': '44px' }, height: { default: '26px', '@media (max-width: 700px)': '36px' }, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, cursor: 'pointer' },
  // rows sit flat on the page with a thin line under each, like Settings (HAY-114: the filled boxes looked unfinished at rest)
  block: { display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, minHeight: { default: '52px', '@media (max-width: 700px)': '56px' }, paddingBlock: space.s2, paddingLeft: space.s3, paddingRight: { default: space.s2, '@media (max-width: 700px)': 0 }, backgroundColor: { default: 'transparent', ':hover': { default: color.hover, '@media (max-width: 700px)': 'transparent' } }, boxShadow: { default: `inset 0 -1px 0 ${color.line}`, '@media (max-width: 700px)': 'none' }, cursor: 'pointer', outline: 'none', minWidth: 0 },
  blockOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  name: { fontSize: size.md, fontWeight: 600, color: color.text1, lineHeight: 1.3, overflowWrap: 'anywhere', transition: 'color 220ms ease-out' },
  faint: { color: color.text3, fontWeight: 500 }, doneName: { color: color.text2, fontWeight: 500 },
  sub: { display: 'flex', alignItems: 'center', gap: space.s1, fontSize: { default: size.xs, '@media (max-width: 700px)': size.sm }, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minHeight: '16px' },
  clip: { display: 'inline-flex', alignItems: 'center', gap: '2px', marginLeft: space.s2 },
  bad: { color: color.text3 }, warn: { color: color.text3 },
  addStage: { display: 'flex', alignItems: 'center', gap: space.s2, height: { default: '40px', '@media (max-width: 700px)': '44px' }, marginTop: space.s2, marginLeft: '40px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer', alignSelf: 'flex-start' },
  thin: { width: '2px', left: '13px', backgroundColor: color.line },
  aboveA: { top: 0, height: '16px' }, belowA: { top: '16px', bottom: 0 }, dotAtA: { position: 'absolute', top: '16px', left: '14px', transform: 'translate(-50%, -50%)' },
  small: { width: '8px', height: '8px', borderRadius: '50%', display: 'block' },
  actRow: {},
  act: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '32px', fontSize: size.sm, color: color.text2, minWidth: 0 },
  actW: { flexGrow: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
});
