// One workflow (from the audit's Workflow screen): a strip of facts, a progress bar with a block per step, then Chart,
// List, Files and Activity. The chart draws each row of steps side by side with arrows to the steps that wait on them;
// arrows turn green once the step they come from is done.
import * as stylex from '@stylexjs/stylex';
import { useLayoutEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useAsk } from '../ui/parts';
import { toast } from '../live';
import { stepAct, setSteps, archiveFlow, addFile, removeFile, openFile } from './store';
import { look, rows, progress, overdue, dueText, newId, ago, when, dayOf, isReady, finished, ACT, type Flow, type Step, type WFile, type Look } from './logic';
import { Tabs, StepRow, StepTile, Bar, LOOK, u } from './ui';
import { StepSheet } from './StepSheet';

type View = 'chart' | 'list' | 'files' | 'activity';
export function FlowView({ f, onBack }: { f: Flow; onBack: () => void }) {
  const [view, setView] = useState<View>(() => (localStorage.getItem('dp_tview') as View) || 'chart'), [edit, setEdit] = useState<Step | null>(null), [askNode, ask] = useAsk();
  const [naming, setNaming] = useState(false), [nm, setNm] = useState(f.name);
  const go = (v: View) => { setView(v); try { localStorage.setItem('dp_tview', v); } catch { /* */ } };
  const files = [...(f.files || []).map(x => ({ x, step: null as Step | null })), ...f.steps.flatMap(s => (s.files || []).map(x => ({ x, step: s })))];
  const ready = f.steps.filter(s => isReady(look(s, f.steps))).length, need = f.steps.filter(s => look(s, f.steps) === 'needsfile').length, stuck = f.steps.filter(s => s.state === 'stuck').length;
  const late = f.steps.filter(s => overdue(s, f.steps)).length;
  const remove = async () => { if (!await ask(`Remove ${f.name}${f.address ? ' for ' + f.address : ''}?`, 'Remove')) return; archiveFlow(f); onBack(); toast('Workflow removed', { label: 'Undo', run: () => archiveFlow(f, true) }); };
  const rename = () => { setNaming(false); const n = nm.trim(); if (n && n !== f.name) setSteps(f, f.steps, n); else setNm(f.name); };
  return <div {...stylex.props(s.wrap)}>
    <div {...stylex.props(s.head)}>
      <button {...stylex.props(s.sq)} aria-label="Back to all workflows" onClick={onBack}><Icon name="back" /></button>
      <span {...stylex.props(s.icon, f.status === 'done' && s.iconDone)}><Icon name={f.status === 'done' ? 'check' : f.icon} px={20} /></span>
      <span {...stylex.props(s.titles)}>
        {naming ? <input {...stylex.props(u.in, s.nameIn)} autoFocus value={nm} maxLength={120} aria-label="Workflow name" onChange={e => setNm(e.target.value)} onBlur={rename} onKeyDown={e => { if (e.key === 'Enter') rename(); if (e.key === 'Escape') { setNm(f.name); setNaming(false); } }} />
          : <button {...stylex.props(s.name)} title="Rename" onClick={() => setNaming(true)}>{f.name}</button>}
        <span {...stylex.props(s.addr)}>{f.address || 'No address'}</span></span>
      <button {...stylex.props(s.sq, s.sqBad)} aria-label="Remove this workflow" title="Remove" onClick={remove}><Icon name="bin" /></button>
    </div>
    <div {...stylex.props(s.facts)}>
      <Fact icon="check" tone="win" v={`${progress(f)}/${f.steps.length}`} label="Done" />
      <Fact icon="play" tone="accent" v={String(ready)} label="Ready" />
      <Fact icon="clip" tone="warn" v={String(need)} label="Need a file" dim={!need} />
      <Fact icon="warn" tone="bad" v={String(stuck + late)} label={late && !stuck ? 'Overdue' : 'Stuck'} dim={!(stuck + late)} />
      <Fact icon="clock" tone="done" v={f.status === 'done' ? 'Done' : `Day ${dayOf(f)}`} label={f.status === 'done' ? ago(f.done_at) : 'Running'} />
    </div>
    <div {...stylex.props(s.segs)} aria-hidden="true">{f.steps.map(x => <i key={x.id} {...stylex.props(s.seg, s[('b_' + look(x, f.steps)) as 'b_done'])} />)}</div>
    <Tabs small on={view} set={go} items={[{ v: 'chart', label: 'Chart' }, { v: 'list', label: 'List' }, { v: 'files', label: 'Files', n: files.length }, { v: 'activity', label: 'Activity' }]} />
    <div {...stylex.props(s.body)}>
      {view === 'chart' && <><Chart f={f} onEdit={setEdit} /><AddStep f={f} /></>}
      {view === 'list' && <><ListView f={f} onEdit={setEdit} /><AddStep f={f} /></>}
      {view === 'files' && <Files f={f} files={files} />}
      {view === 'activity' && <Activity f={f} />}
    </div>
    {edit && <StepSheet f={f} x={f.steps.find(y => y.id === edit.id) || edit} onClose={() => setEdit(null)} />}
    {askNode}
  </div>;
}

const Fact = ({ icon, tone, v, label, dim }: { icon: string; tone: 'win' | 'accent' | 'warn' | 'bad' | 'done'; v: string; label: string; dim?: boolean }) =>
  <span {...stylex.props(s.fact)}><span {...stylex.props(s.fTile, dim ? s.fDim : s[('f_' + tone) as 'f_win'])}><Icon name={icon} px={16} /></span>
    <span {...stylex.props(s.fWords)}><b {...stylex.props(s.fV)}>{v}</b><span {...stylex.props(s.fL)}>{label}</span></span></span>;

function Chart({ f, onEdit }: { f: Flow; onEdit: (x: Step) => void }) {
  const box = useRef<HTMLDivElement>(null), [lines, setLines] = useState<{ d: string; done: boolean; k: string }[]>([]), [wh, setWh] = useState([0, 0]);
  const rs = rows(f.steps), key = f.steps.map(x => x.id + (x.waits || []).join('') + (x.state || '') + x.name).join('|');
  useLayoutEffect(() => { const el = box.current; if (!el) return;
    const draw = () => { const o = el.getBoundingClientRect(), at = (id: string) => el.querySelector<HTMLElement>(`[data-step="${id}"]`)?.getBoundingClientRect();
      const out: { d: string; done: boolean; k: string }[] = [];
      for (const x of f.steps) for (const w of x.waits || []) { const a = at(w), b = at(x.id); if (!a || !b) continue;
        const x1 = Math.round(a.left + a.width / 2 - o.left), y1 = Math.round(a.bottom - o.top), x2 = Math.round(b.left + b.width / 2 - o.left), y2 = Math.round(b.top - o.top - 5), m = Math.round(b.top - o.top - 18);
        const from = f.steps.find(y => y.id === w)!; out.push({ k: w + '>' + x.id, done: finished(from), d: Math.abs(x1 - x2) < 2 ? `M${x1},${y1}V${y2}` : `M${x1},${y1}V${m}H${x2}V${y2}` }); }
      setLines(out); setWh([el.scrollWidth, el.scrollHeight]); };
    draw(); const ro = new ResizeObserver(draw); ro.observe(el); return () => ro.disconnect(); }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} {...stylex.props(s.chart)}>
    <svg {...stylex.props(s.svg)} width={wh[0]} height={wh[1]} aria-hidden="true">
      <defs><marker id="wfa" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--p-text4)" /></marker>
        <marker id="wfd" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--p-win)" /></marker></defs>
      {lines.filter(l => !l.done).map(l => <path key={l.k} d={l.d} fill="none" strokeWidth="2" stroke="var(--p-text4)" markerEnd="url(#wfa)" />)}
      {lines.filter(l => l.done).map(l => <path key={l.k} d={l.d} fill="none" strokeWidth="2" stroke="var(--p-win)" markerEnd="url(#wfd)" />)}</svg>
    {rs.map((r, i) => <div key={i} {...stylex.props(s.band)}><span {...stylex.props(s.bandN)} aria-label={`Row ${i + 1}`}>{i + 1}</span><div {...stylex.props(s.bandSteps)}>{r.map(x => { const lk = look(x, f.steps), late = overdue(x, f.steps);
      return <div key={x.id} data-step={x.id} {...stylex.props(s.node, s[('n_' + lk) as 'n_done'], late && s.nLate)}>
        <button {...stylex.props(s.nodeBody)} onClick={() => onEdit(x)} aria-label={`${x.name}, ${late ? 'overdue' : LOOK[lk]}`}>
          <b {...stylex.props(s.nodeName, lk === 'skipped' && u.struck)}>{x.name}</b>
          <span {...stylex.props(s.nodeSub)}>{nodeSub(x, lk, late)}</span></button>
        <StepTile f={f} s={x} inNode />
      </div>; })}</div></div>)}
  </div>;
}
const nodeSub = (x: Step, lk: Look, late: boolean) => [lk === 'stuck' ? x.reason : lk === 'done' ? 'Done ' + ago(x.done_at) : lk === 'waiting' ? 'Waiting' : lk === 'needsfile' ? 'Needs a file' : lk === 'skipped' ? 'Skipped' : late ? 'Overdue' : dueText(x) || 'Ready', x.who].filter(Boolean).join(' · ');

function ListView({ f, onEdit }: { f: Flow; onEdit: (x: Step) => void }) {
  return <div>{rows(f.steps).map((r, i) => <div key={i}><Bar tone="grey" label={`Row ${i + 1}`} n={r.length} />{r.map(x => <StepRow key={x.id} f={f} s={x} onOpen={() => onEdit(x)} />)}</div>)}</div>;
}

function AddStep({ f }: { f: Flow }) {
  const [n, setN] = useState(''), [who, setWho] = useState(''), [doc, setDoc] = useState(false);
  const add = () => { const name = n.trim(); if (!name) return; const rs = rows(f.steps), last = rs[rs.length - 1] || [];
    setSteps(f, [...f.steps, { id: newId(f.steps), name, who: who.trim(), waits: last.map(x => x.id), ...(doc ? { needs_doc: true } : {}) }]); setN(''); setDoc(false); };
  return <div {...stylex.props(s.add)}>
    <input {...stylex.props(u.in, s.addName)} value={n} onChange={e => setN(e.target.value)} placeholder="Add a step" aria-label="Add a step" maxLength={120} onKeyDown={e => { if (e.key === 'Enter') add(); }} />
    <input {...stylex.props(u.in, s.addWho)} value={who} onChange={e => setWho(e.target.value)} placeholder="Who" aria-label="Who does it" maxLength={40} onKeyDown={e => { if (e.key === 'Enter') add(); }} />
    <button {...stylex.props(s.sq, s.sqTall, doc && s.sqWarn)} aria-pressed={doc} aria-label="Needs a file" title="Needs a file" onClick={() => setDoc(!doc)}><Icon name="clip" /></button>
    <button {...stylex.props(s.sq, s.sqTall, s.sqAcc)} aria-label="Add the step" disabled={!n.trim()} onClick={add}><Icon name="plus" /></button>
  </div>;
}

function Files({ f, files }: { f: Flow; files: { x: WFile; step: Step | null }[] }) {
  const pick = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false);
  const up = async (list: FileList | null) => { if (!list?.length) return; setBusy(true); for (const x of [...list]) await addFile(f, null, x); setBusy(false); };
  return <div>
    <button {...stylex.props(u.btn, u.btnAcc, s.upBtn)} disabled={busy} onClick={() => pick.current?.click()}><Icon name="clip" px={16} />{busy ? 'Uploading' : 'Add a file'}</button>
    <input ref={pick} type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={e => { up(e.target.files); e.target.value = ''; }} />
    {files.map(({ x, step }) => <div key={x.path} {...stylex.props(u.row, u.e_ready)}>
      <button {...stylex.props(u.rowBody)} onClick={() => openFile(x)}><b {...stylex.props(u.rowName)}>{x.name}</b>
        <span {...stylex.props(u.rowSub)}>{[step?.name || 'Workflow', x.at ? when(x.at) : '', x.size ? Math.max(1, Math.round(x.size / 1024)) + ' KB' : ''].filter(Boolean).join(' · ')}</span></button>
      <button {...stylex.props(u.tile, u.tileBig, s.fileX)} aria-label={`Remove ${x.name}`} title="Remove" onClick={() => { removeFile(f, step?.id || null, x); toast('File removed'); }}><Icon name="bin" px={16} /></button>
      <button {...stylex.props(u.tile, u.tileBig, u.t_ready)} aria-label={`Open ${x.name}`} title="Open" onClick={() => openFile(x)}><Icon name="ext" px={16} /></button>
    </div>)}
    {!files.length && <div {...stylex.props(s.none)}>No files yet</div>}
  </div>;
}

function Activity({ f }: { f: Flow }) {
  const list = [...(f.activity || [])].reverse();
  return <div>{list.map((a, i) => <div key={i} {...stylex.props(s.act)}>
    <span {...stylex.props(s.actWhen)}>{when(a.at)}</span>
    <span {...stylex.props(s.actWhat, a.what === 'done' && s.tWin, a.what === 'stuck' && s.tBad)}>{ACT[a.what] || a.what}</span>
    <span {...stylex.props(s.actStep)}>{[a.step, a.detail].filter(Boolean).join(' · ')}</span></div>)}
    {!list.length && <div {...stylex.props(s.none)}>Nothing yet</div>}</div>;
}

const s = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, minWidth: 0, gap: '2px' },
  head: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '64px', paddingInline: space.s4, backgroundColor: color.surface, flexShrink: 0 },
  sq: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', flexShrink: 0, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover, ':disabled': color.raised }, color: color.text1, cursor: 'pointer' },
  sqBad: { color: color.badText }, sqAcc: { backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised }, color: color.onColour },
  sqWarn: { backgroundColor: { default: color.warn, ':hover': color.warn }, color: color.onColour }, sqTall: { height: '48px', width: '52px' },
  icon: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: color.accent, color: color.onColour },
  iconDone: { backgroundColor: color.win },
  titles: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  name: { alignSelf: 'flex-start', maxWidth: '100%', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontSize: size.xl, fontWeight: 700, fontFamily: 'inherit', cursor: 'text', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  nameIn: { height: '36px', fontSize: size.md, fontWeight: 700, maxWidth: '520px' },
  addr: { color: color.text3, fontSize: size.sm, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  facts: { display: 'grid', gridTemplateColumns: { default: 'repeat(5, minmax(0, 1fr))', '@media (max-width: 700px)': 'repeat(5, minmax(0, 1fr))' }, gap: '2px', flexShrink: 0 },
  fact: { display: 'flex', alignItems: 'center', gap: space.s3, paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s2 }, height: '60px', backgroundColor: color.surface, minWidth: 0 },
  fTile: { width: { default: '36px', '@media (max-width: 700px)': '28px' }, height: { default: '36px', '@media (max-width: 700px)': '28px' }, display: 'grid', placeItems: 'center', color: color.onColour, flexShrink: 0 },
  f_win: { backgroundColor: color.win }, f_accent: { backgroundColor: color.accent }, f_warn: { backgroundColor: color.warn }, f_bad: { backgroundColor: color.bad }, f_done: { backgroundColor: color.done },
  fDim: { backgroundColor: color.raised2, color: color.text3 },
  fWords: { display: 'flex', flexDirection: 'column', minWidth: 0 },
  fV: { fontSize: size.md, lineHeight: 1.15, whiteSpace: 'nowrap' }, fL: { display: { default: 'block', '@media (max-width: 700px)': 'none' }, fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  segs: { display: 'flex', gap: '2px', flexShrink: 0 },
  seg: { flex: '1 1 0', height: '8px', display: 'block' },
  b_done: { backgroundColor: color.win }, b_skipped: { backgroundColor: color.text4 }, b_stuck: { backgroundColor: color.bad }, b_ready: { backgroundColor: color.accent }, b_needsfile: { backgroundColor: color.warn }, b_waiting: { backgroundColor: color.raised2 },
  body: { flexGrow: 1, minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column' },
  chart: { position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: { default: '36px', '@media (max-width: 700px)': '12px' }, paddingBlock: space.s5, paddingInline: { default: space.s5, '@media (max-width: 700px)': space.s2 }, minWidth: 'min-content' },
  svg: { display: { default: 'block', '@media (max-width: 700px)': 'none' }, position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' },
  band: { display: 'flex', gap: space.s4, alignItems: 'stretch' },
  bandN: { width: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.text3, fontWeight: 700, fontSize: size.md },
  bandSteps: { flexGrow: 1, display: 'flex', flexWrap: { default: 'nowrap', '@media (max-width: 700px)': 'wrap' }, justifyContent: 'center', gap: space.s5 },
  node: { display: 'flex', width: { default: '250px', '@media (max-width: 700px)': '100%' }, minHeight: '62px', flexShrink: 0 },
  n_done: { backgroundColor: color.win, color: color.onColour }, n_skipped: { backgroundColor: color.raised, color: color.text3 }, n_stuck: { backgroundColor: color.bad, color: color.onColour },
  n_ready: { backgroundColor: color.accent, color: color.onColour }, n_needsfile: { backgroundColor: color.warn, color: color.onColour }, n_waiting: { backgroundColor: color.surface, color: color.text3 },
  nLate: { boxShadow: `inset 6px 0 0 ${color.bad}` },
  nodeBody: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '3px', paddingInline: space.s4, paddingBlock: space.s3, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.shade }, color: 'inherit', textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' },
  nodeName: { fontSize: size.sm, lineHeight: 1.3 },
  nodeSub: { fontSize: size.xs, opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  add: { display: 'flex', gap: '2px', width: '100%', maxWidth: '760px', alignSelf: 'center', paddingInline: space.s5, paddingBottom: space.s6, boxSizing: 'border-box' },
  addName: { height: '48px', flexGrow: 1 }, addWho: { height: '48px', width: '160px', flexShrink: 0 },
  upBtn: { width: '100%', flex: 'none' },
  fileX: { backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.badText },
  none: { padding: space.s6, color: color.text3, textAlign: 'center' },
  act: { display: 'grid', gridTemplateColumns: { default: '140px 120px minmax(0, 1fr)', '@media (max-width: 700px)': '90px 90px minmax(0, 1fr)' }, alignItems: 'center', gap: space.s4, minHeight: '44px', paddingInline: space.s5, marginTop: '2px', backgroundColor: color.surface, fontSize: size.sm },
  actWhen: { color: color.text3 }, actWhat: { fontWeight: 700 }, actStep: { color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  tWin: { color: color.winText }, tBad: { color: color.badText },
});
