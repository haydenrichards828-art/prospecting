// One workflow (Hayden's picks, 13 Dec): the stages as a line of dots in the top bar, a joined tab bar, then the steps
// on a line down the left with the step you pick open on the right. Table, Chart, Files and Activity are the other
// tabs. A template opens on this same screen to be edited, with Save in place of the workflow's buttons.
import { edge } from '../ui/motion';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, useAsk } from '../ui/parts';
import { toast } from '../live';
import { setSteps, archiveFlow, addFile, removeFile, openFile, saveTpl } from './store';
import { look, rows, overdue, lateFlow, dueText, dueAt, newId, ago, when, isReady, finished, stageName, type Flow, type Step, type Look, type WFile } from './logic';
import { BarButton, PhonePage } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { Pop, StatusButton, StatusIcon, StatusCell, Avatar, Chip, NameChip, TaskWhen, u } from './ui';
import { StepLine, ActLine } from './Line';
import { EdCtx, type Ed } from './ed';
import { StepPanel } from './StepPanel';

type View = 'steps' | 'table' | 'chart' | 'files' | 'activity';
export const health = (f: Flow): { label: string; tone: 'done' | 'bad' | 'warn' | 'ok' } => f.status === 'done' ? { label: 'Done', tone: 'done' }
  : f.steps.some(s => s.state === 'stuck') ? { label: 'Urgent', tone: 'bad' } : f.steps.some(s => overdue(s, f.steps)) || lateFlow(f) ? { label: 'Late', tone: 'warn' } : { label: 'On track', tone: 'ok' };
const wide = () => typeof matchMedia !== 'undefined' && matchMedia('(min-width: 900px)').matches;
function useWide() { const [w, setW] = useState(wide); useEffect(() => { const m = matchMedia('(min-width: 900px)'), f = () => setW(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return w; }
// the step to show first: stuck, then overdue, then under way, then ready, then the first
const firstStep = (f: Flow) => { const L = (x: Step) => look(x, f.steps);
  return (f.steps.find(x => L(x) === 'stuck') || f.steps.find(x => overdue(x, f.steps)) || f.steps.find(x => L(x) === 'doing') || f.steps.find(x => isReady(L(x))) || f.steps[0])?.id || null; };

// the stages as a line of dots (Hayden's pick for progress): green done, blue the stage it's on, grey to come
export function StageDots({ f, max }: { f: Flow; max?: number }) {
  const rs = rows(f.steps), cur = rs.findIndex(r => !r.every(finished)), at = cur < 0 ? rs.length : cur;
  return <span {...stylex.props(s.sd)} style={max ? { maxWidth: max } : undefined} aria-label={cur < 0 ? 'All stages done' : `Stage ${at + 1} of ${rs.length}, ${stageName(rs[at], at)}`}>
    {rs.map((r, i) => <span key={i} {...stylex.props(s.sdPart, i === 0 && s.sdFirst)}>{i > 0 && <i {...stylex.props(s.sdLine, i <= at && s.sdLineDone)} />}
      <i data-tip={stageName(r, i)} {...stylex.props(s.sdDot, i < at && s.sdDone, i === at && s.sdNow)} /></span>)}</span>;
}

export function FlowView({ f, onBack, openStep, tpl, onSaveTpl, onFull }: { f: Flow; onBack: () => void; openStep?: string | null; tpl?: boolean; onSaveTpl?: (f: Flow) => Promise<boolean>; onFull?: (step: string) => void }) {
  const big = useWide(), narrow = useNarrow(), view: View = 'steps', [more, setMore] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState<string | null>(narrow ? null : openStep || (big ? firstStep(f) : null)), [stuckNow, setStuckNow] = useState(false), [askNode, ask] = useAsk();
  // a template is edited here too; its changes stay on this page until Save
  const [draft, setDraft] = useState<Flow | null>(tpl ? f : null), F = draft || f, [title, setTitle] = useState(f.name), [busy, setBusy] = useState(false);
  const ed: Ed = tpl ? { tpl: true, save: (_f, steps, name) => setDraft(d => ({ ...(d || f), steps, name: name || (d || f).name })) } : { tpl: false, save: (ff, steps, name) => { setSteps(ff, steps, name); } };
  const files = [...(F.files || []).map(x => ({ x, step: null as Step | null })), ...F.steps.flatMap(s => (s.files || []).map(x => ({ x, step: s })))];
  const remove = () => { archiveFlow(F); onBack(); toast('Workflow removed', { label: 'Undo', run: () => archiveFlow(F, true) }); };
  const asTpl = async () => { const t = await saveTpl({ name: F.name, icon: F.icon, steps: F.steps.map(({ state: _s, done_at: _d, ready_at: _r, files: _f, reason: _re, date: _dt, ...x }) => ({ ...x, checks: x.checks?.map(c => ({ id: c.id, name: c.name })) })) }); if (t) toast(`Saved as the ${t.name} template`); };
  const h = health(F), step = open ? F.steps.find(s => s.id === open) : null, rs = rows(F.steps), cur = rs.findIndex(r => !r.every(finished));
  const owners = [...new Set(F.steps.map(x => (x.who || '').trim()).filter(Boolean))];
  // drag the edge between the line and the step to make either side bigger, like the lead panel (Hayden, 14 Dec); kept on this device
  const colRef = useRef<HTMLDivElement>(null), [lineW, setLineWS] = useState(() => { try { return +(localStorage.getItem('dp_flow_w') || 0); } catch { return 0; } });
  const setLineW = (w: number) => { setLineWS(w); try { localStorage.setItem('dp_flow_w', String(w || '')); } catch { /* private */ } };
  function dragSplit(e: React.PointerEvent<HTMLDivElement>) { if (e.button) return; e.preventDefault(); const col = colRef.current; if (!col) return;
    const left = col.getBoundingClientRect().left, max = (col.parentElement?.getBoundingClientRect().width || 1200) - 360, h = e.currentTarget; h.setPointerCapture(e.pointerId);
    const mv = (ev: PointerEvent) => setLineW(Math.round(Math.max(320, Math.min(max, ev.clientX - left))));
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); }
  const panel = step && <StepPanel key={step.id + (stuckNow ? 's' : '')} f={F} x={step} stuckNow={stuckNow} inline={big && view === 'steps'} onFull={!tpl && onFull ? () => onFull(step.id) : undefined} onClose={() => { setOpen(null); setStuckNow(false); }} />;
  const menu = more && <Pop at={more} onClose={() => setMore(null)} onPick={v => v === 'tpl' ? asTpl() : v === 'step' || v === 'stage' ? setTimeout(() => dispatchEvent(new CustomEvent('v2flowadd', { detail: v })), 60) : remove()} items={[...(narrow ? [{ v: 'step', label: 'Add a step', icon: <Icon name="plus" px={14} /> }, { v: 'stage', label: 'Add a stage', icon: <Icon name="menu" px={14} /> }] : []), { v: 'tpl', label: 'Save as a template', icon: <Icon name="copy" px={14} /> }, { v: 'rm', label: 'Remove this workflow', icon: <Icon name="bin" px={14} /> }]} />;
  // phones: a page over the list. The home and the workflow's kind at the top, its date and how far along it is under them
  if (narrow) return <EdCtx.Provider value={ed}><PhonePage label={F.address || F.name} onBack={onBack}
      title={tpl ? 'Template' : <h1 {...stylex.props(s.nTitle)}>{F.address || F.name}</h1>}
      actions={tpl ? <button {...stylex.props(s.nSave)} disabled={busy} onClick={async () => { setBusy(true); const ok = await onSaveTpl?.(F); setBusy(false); if (ok) onBack(); }}>{busy ? 'Saving' : 'Save'}</button> : <BarButton icon="more" label="More" onClick={setMore} />}>
      {tpl ? <input {...stylex.props(s.nName2)} value={title} maxLength={80} aria-label="Template name" onChange={e => { setTitle(e.target.value); setDraft(d => ({ ...(d || f), name: e.target.value })); }} />
        : <div {...stylex.props(s.nHead)}><span {...stylex.props(s.nKind)}>{F.address ? F.name : F.status === 'done' ? 'Finished ' + ago(F.done_at) : ''}</span>{F.status !== 'done' && <TaskWhen f={F} />}</div>}
      <StepLine f={F} openId={null} onOpen={id => { setStuckNow(false); if (onFull) onFull(id); else setOpen(id); }} />
      {panel}{menu}</PhonePage>{askNode}</EdCtx.Provider>;
  return <EdCtx.Provider value={ed}><div {...stylex.props(s.wrap)}>
    <div {...stylex.props(s.top)}>
      <Back onClick={onBack} label={tpl ? 'Back to templates' : 'Back to all workflows'} px={14}>{tpl ? 'Templates' : 'Workflows'}</Back>
      {tpl ? <input {...stylex.props(s.tplName)} value={title} maxLength={80} aria-label="Template name" onChange={e => { setTitle(e.target.value); setDraft(d => ({ ...(d || f), name: e.target.value })); }} />
        : <span {...stylex.props(s.crumbHere)}><b>{F.address || F.name}</b>{F.address && <span {...stylex.props(s.dimT)}>{F.name}</span>}</span>}
      {!tpl && F.status !== 'done' && <TaskWhen f={F} />}
      <span {...stylex.props(u.grow)} />
      {!tpl && <><StageDots f={F} max={260} /><span {...stylex.props(s.dimT, s.hideI)}>{F.status === 'done' ? 'Finished ' + ago(F.done_at) : `${cur < 0 ? rs.length : cur + 1}/${rs.length}`}</span>
        </>}
      {tpl ? <><button {...stylex.props(u.btn)} onClick={onBack}>Cancel</button><button {...stylex.props(u.btn, u.btnAcc)} disabled={busy} onClick={async () => { setBusy(true); const ok = await onSaveTpl?.(F); setBusy(false); if (ok) onBack(); }}>{busy ? 'Saving' : 'Save'}</button></>
        : <button {...stylex.props(u.x)} aria-label="More" data-tip="More" onClick={e => setMore(e.currentTarget)}><Icon name="more" px={16} /></button>}
      {menu}
    </div>
    {view === 'steps' ? <div {...stylex.props(s.split)}>
        <div ref={colRef} {...edge(stylex.props(s.lineCol, big && s.lineColBig))} style={big && lineW ? { width: lineW } : undefined}><StepLine f={F} openId={open} onOpen={id => { setStuckNow(false); if (!big && onFull) onFull(id); else setOpen(id); }} /></div>
        {big && <div {...stylex.props(s.grab)} role="separator" aria-orientation="vertical" aria-label="Drag to resize" data-tip="Drag to resize. Double click to reset" onPointerDown={dragSplit} onDoubleClick={() => setLineW(0)} />}
        {big && <div {...stylex.props(s.detail)}>{panel || <div {...stylex.props(u.empty)}>Pick a step</div>}</div>}</div>
      : <div {...edge(stylex.props(s.main))}>
        {view === 'table' && <TableView f={F} onOpen={id => { setStuckNow(false); setOpen(id); }} onStuck={id => { setStuckNow(true); setOpen(id); }} openId={open} />}
        {view === 'chart' && <Chart f={F} onOpen={setOpen} />}
        {view === 'files' && <Files f={F} files={files} />}
        {view === 'activity' && <div {...stylex.props(s.actWrap)}><ActLine acts={[...(F.activity || [])].reverse()} /></div>}</div>}
    {(!big || view !== 'steps') && panel}
    {askNode}
  </div></EdCtx.Provider>;
}

function Chart({ f, onOpen }: { f: Flow; onOpen: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null), [lines, setLines] = useState<{ d: string; done: boolean; k: string }[]>([]), [wh, setWh] = useState([0, 0]);
  const rs = rows(f.steps), key = f.steps.map(x => x.id + (x.waits || []).join('') + (x.state || '') + x.name).join('|');
  useLayoutEffect(() => { const el = box.current; if (!el) return;
    const draw = () => { const o = el.getBoundingClientRect(), at = (id: string) => el.querySelector<HTMLElement>(`[data-step="${id}"]`)?.getBoundingClientRect();
      const out: { d: string; done: boolean; k: string }[] = [];
      for (const x of f.steps) for (const w of x.waits || []) { const a = at(w), b = at(x.id); if (!a || !b) continue;
        const x1 = Math.round(a.left + a.width / 2 - o.left), y1 = Math.round(a.bottom - o.top), x2 = Math.round(b.left + b.width / 2 - o.left), y2 = Math.round(b.top - o.top - 4), m = Math.round(b.top - o.top - 18), d = Math.sign(x2 - x1) * 6;
        out.push({ k: w + '>' + x.id, done: finished(f.steps.find(y => y.id === w)!), d: Math.abs(x1 - x2) < 2 ? `M${x1},${y1}V${y2}` : `M${x1},${y1}V${m - 6}Q${x1},${m} ${x1 + d},${m}H${x2 - d}Q${x2},${m} ${x2},${m + 6}V${y2}` }); }
      setLines(out); setWh([el.scrollWidth, el.scrollHeight]); };
    draw(); const ro = new ResizeObserver(draw); ro.observe(el); return () => ro.disconnect(); }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={box} {...stylex.props(s.chart)}>
    <svg {...stylex.props(s.svg)} width={wh[0]} height={wh[1]} aria-hidden="true">
      <defs><marker id="wfa" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--p-text4)" /></marker>
        <marker id="wfd" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--p-done)" /></marker></defs>
      {lines.filter(l => !l.done).map(l => <path key={l.k} d={l.d} fill="none" strokeWidth="1.5" stroke="var(--p-text4)" markerEnd="url(#wfa)" />)}
      {lines.filter(l => l.done).map(l => <path key={l.k} d={l.d} fill="none" strokeWidth="1.5" stroke="var(--p-done)" markerEnd="url(#wfd)" />)}</svg>
    {rs.map((r, i) => <div key={i} {...stylex.props(s.band)}>{r.map(x => { const lk = look(x, f.steps), late = overdue(x, f.steps);
      return <div key={x.id} data-step={x.id} role="button" tabIndex={0} {...stylex.props(s.node, s[('n_' + lk) as 'n_ready'], late && s.nLate)} onClick={() => onOpen(x.id)} onKeyDown={e => { if (e.key === 'Enter') onOpen(x.id); }}>
        <div {...stylex.props(s.nTop)}><StatusButton f={f} s={x} /><span {...stylex.props(s.nName, (lk === 'waiting' || finished(x)) && s.nMute)}>{x.name}</span></div>
        <div {...stylex.props(s.nSub)}><Avatar name={x.who} px={16} /><span {...stylex.props(s.nWho)}>{x.who || 'Anyone'}</span><span {...stylex.props(u.grow)} />{nodeTag(x, lk, late)}</div>
      </div>; })}</div>)}
  </div>;
}
const nodeTag = (x: Step, lk: Look, late: boolean) => lk === 'stuck' ? <span {...stylex.props(s.tagBad)}>Urgent</span> : late ? <span {...stylex.props(s.tagBad)}>Overdue</span>
  : lk === 'needsfile' ? <span {...stylex.props(s.tagWarn)}><Icon name="clip" px={14} />File</span> : lk === 'done' ? <span {...stylex.props(s.tag)}>{ago(x.done_at)}</span>
  : lk === 'ready' && dueText(x) ? <span {...stylex.props(s.tag)}>{dueText(x).replace(/^due /, '')}</span> : null;

// Table (from Asana, monday.com, Trello and Notion, which all lay a listing out this way): the steps grouped by stage,
// a stage being the steps that can happen at the same time, with Owner, a solid Status cell, Due and Files.
function TableView({ f, onOpen, onStuck, openId }: { f: Flow; onOpen: (id: string) => void; onStuck: (id: string) => void; openId: string | null }) {
  const [adding, setAdding] = useState<number | null>(null), [n, setN] = useState(''), rs = rows(f.steps);
  const add = (stage: number) => { const name = n.trim(); if (!name) return; const before = rs[stage - 1] || [];
    setSteps(f, [...f.steps, { id: newId(f.steps), name, who: '', waits: before.map(x => x.id) }]); setN(''); };
  return <div {...stylex.props(s.table)} role="table" aria-label="Steps">
    <div {...stylex.props(s.tr, s.th)} role="row"><span>Step</span><span>Owner</span><span>Status</span><span {...stylex.props(s.hideN)}>Due</span><span {...stylex.props(s.hideN)}>Files</span></div>
    {[...rs, []].map((r, i) => (r.length > 0 || adding === i) && <div key={i} role="rowgroup">
      {r.length > 0 && <div {...stylex.props(s.stage)}><b>Stage {i + 1}</b><span {...stylex.props(s.dimT)}>{r.length > 1 ? `${r.length} at the same time` : ''}</span><span {...stylex.props(u.grow)} />
        <span {...stylex.props(s.dimT)}>{r.filter(finished).length}/{r.length}</span><button {...stylex.props(u.groupAdd)} aria-label={`Add a step to stage ${i + 1}`} onClick={() => setAdding(i)}><Icon name="plus" px={14} /></button></div>}
      {r.map(x => { const ws = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(Boolean) as Step[], late = overdue(x, f.steps);
        return <div key={x.id} role="row" tabIndex={0} {...stylex.props(s.tr, s.td, openId === x.id && s.trOn)} onClick={() => onOpen(x.id)} onKeyDown={e => { if (e.key === 'Enter') onOpen(x.id); }}>
          <span {...stylex.props(s.nameCell)}><StatusButton f={f} s={x} /><span {...stylex.props(u.rowName, finished(x) && s.mute)}>{x.name}</span></span>
          <span {...stylex.props(s.ownerCell)}><Avatar name={x.who} /><span {...stylex.props(s.ellip, !x.who && s.mute)}>{x.who || 'Anyone'}</span></span>
          <span {...stylex.props(s.statusCell)}><StatusCell f={f} s={x} onStuck={() => onStuck(x.id)} /></span>
          <span {...stylex.props(s.hideN, s.ellip, late && s.badT)}>{look(x, f.steps) === 'done' ? ago(x.done_at) : late ? new Date(dueAt(x)!).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : dueText(x).replace(/^due /, '') || '—'}</span>
          
          <span {...stylex.props(s.hideN, s.mute)}>{(x.files || []).length ? <><Icon name="clip" px={14} /> {(x.files || []).length}</> : x.needs_doc ? <span {...stylex.props(s.warnT)}>Needed</span> : '—'}</span>
        </div>; })}
      {adding === i && <div {...stylex.props(s.tr, s.td)}><span {...stylex.props(s.nameCell)}><StatusIcon k="waiting" /><input {...stylex.props(u.ghostIn)} autoFocus value={n} maxLength={120} placeholder="Step name, then Enter"
        onChange={e => setN(e.target.value)} onBlur={() => { if (!n.trim()) setAdding(null); }} onKeyDown={e => { if (e.key === 'Enter') add(i); if (e.key === 'Escape') { setN(''); setAdding(null); } }} /></span></div>}
    </div>)}
    <button {...stylex.props(s.addBtn)} onClick={() => setAdding(rs.length)}><Icon name="plus" px={14} />Add a stage</button>
  </div>;
}

function Files({ f, files }: { f: Flow; files: { x: WFile; step: Step | null }[] }) {
  const pick = useRef<HTMLInputElement>(null);
  return <div>
    <div {...stylex.props(s.filesHead)}><span {...stylex.props(u.lab)}>{files.length} file{files.length === 1 ? '' : 's'}</span><button {...stylex.props(u.btn)} onClick={() => pick.current?.click()}><Icon name="clip" px={14} />Add a file</button></div>
    <input ref={pick} type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={async e => { const l = [...(e.target.files || [])]; e.target.value = ''; for (const x of l) await addFile(f, null, x); }} />
    {files.map(({ x, step }) => <div key={x.path} role="button" tabIndex={0} {...stylex.props(u.row)} onClick={() => openFile(x)} onKeyDown={e => { if (e.key === 'Enter') openFile(x); }}>
      <Icon name="clip" px={14} /><span {...stylex.props(u.rowName)}>{x.name}</span><span {...stylex.props(u.grow)} />{step && <Chip>{step.name}</Chip>}
      <span {...stylex.props(u.due, s.actWhen)}>{when(x.at)}</span>
      <button {...stylex.props(u.x)} aria-label={`Remove ${x.name}`} onClick={e => { e.stopPropagation(); removeFile(f, step?.id || null, x); toast('File removed'); }}><Icon name="x" px={14} /></button></div>)}
    {!files.length && <div {...stylex.props(u.empty)}>No files yet</div>}
  </div>;
}

const s = stylex.create({
  nTitle: { margin: 0, fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  nHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: space.s4, minHeight: '52px', paddingInline: space.s5, flexShrink: 0 },
  nKind: { minWidth: 0, color: color.text2, fontSize: size.md, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  nSave: { height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: 'transparent', color: color.accentText, fontFamily: 'inherit', fontSize: size.md, fontWeight: 600, cursor: 'pointer' },
  nName2: { height: '52px', flexShrink: 0, paddingInline: space.s5, borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontWeight: 600, fontFamily: 'inherit' },
  wrap: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, minWidth: 0, height: '100%' },
  tabsRow: { display: 'flex', alignItems: 'center', gap: space.s3, paddingInline: space.s3, paddingBlock: space.s2, flexShrink: 0 },
  owners: { display: { default: 'flex', '@media (max-width: 900px)': 'none' }, gap: space.s1 },
  split: { display: 'flex', flexGrow: 1, minHeight: 0 },
  grab: { width: '6px', marginLeft: '-3px', marginRight: '-3px', flexShrink: 0, cursor: 'col-resize', zIndex: 5, position: 'relative', touchAction: 'none', backgroundColor: { default: 'transparent', ':hover': color.accent } },
  lineCol: { flexGrow: 1, minWidth: 0, overflowY: 'auto', paddingTop: space.s2 },
  lineColBig: { flexGrow: 0, width: 'min(560px, 48%)', flexShrink: 0, borderRightWidth: '1px', borderRightStyle: 'solid', borderRightColor: color.line },
  detail: { flexGrow: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' },
  actWrap: { padding: space.s4 },
  tplName: { flexGrow: 1, minWidth: 0, height: '32px', paddingInline: space.s2, borderWidth: 0, outline: 'none', backgroundColor: { default: 'transparent', ':focus': color.surface }, color: color.text1, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit' },
  sd: { display: { default: 'flex', '@media (max-width: 700px)': 'none' }, alignItems: 'center', flexGrow: 1, minWidth: '80px' },
  sdPart: { display: 'flex', alignItems: 'center', flexGrow: 1 }, sdFirst: { flexGrow: 0 },
  sdLine: { flexGrow: 1, height: '3px', backgroundColor: color.lineStrong, display: 'block', minWidth: '6px' }, sdLineDone: { backgroundColor: color.done },
  sdDot: { width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0, display: 'block', backgroundColor: color.bg, boxShadow: `inset 0 0 0 2px ${color.lineStrong}` },
  sdDone: { backgroundColor: color.done, boxShadow: 'none' }, sdNow: { backgroundColor: color.text1, boxShadow: 'none', width: '12px', height: '12px' },
  hideI: { display: { default: 'inline', '@media (max-width: 700px)': 'none' } },
  top: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s4, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, flexShrink: 0, minWidth: 0 },
  sep: { color: color.text4 },
  crumbHere: { display: { default: 'inline-flex', '@media (max-width: 700px)': 'none' }, alignItems: 'center', gap: space.s2, fontSize: size.sm, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginRight: space.s4, minWidth: 0 },
  cols: { display: 'flex', flexGrow: 1, minHeight: 0 },
  main: { flexGrow: 1, minWidth: 0, overflow: 'auto' },
  hero: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: space.s4, paddingInline: space.s5, paddingTop: space.s5, paddingBottom: space.s4 },
  heroWords: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  table: { display: 'flex', flexDirection: 'column', paddingInline: space.s5, paddingBottom: space.s6 },
  tr: { display: 'grid', gridTemplateColumns: { default: 'minmax(220px, 2.4fr) minmax(120px, 1fr) 120px 96px 64px', '@media (max-width: 700px)': 'minmax(0, 1fr) 40px 96px' }, alignItems: 'center', columnGap: space.s4, minHeight: '36px', paddingInline: space.s3, fontSize: size.sm },
  th: { minHeight: '32px', color: color.text3, fontSize: size.xs, fontWeight: 600, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  td: { borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, cursor: 'pointer', backgroundColor: { default: 'transparent', ':hover': color.hover }, outline: 'none' },
  trOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  stage: { display: 'flex', alignItems: 'center', gap: space.s3, height: '32px', marginTop: space.s3, paddingInline: space.s3, borderBottomWidth: '2px', borderBottomStyle: 'solid', borderBottomColor: color.lineStrong, fontSize: size.sm },
  nameCell: { display: 'flex', alignItems: 'center', gap: space.s2, minWidth: 0 },
  ownerCell: { display: 'flex', alignItems: 'center', gap: space.s2, minWidth: 0 },
  statusCell: { alignSelf: 'stretch', display: 'flex', paddingBlock: '2px' },
  ellip: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0, display: { default: 'block', '@media (max-width: 700px)': 'none' } },
  hideN: { display: { default: 'block', '@media (max-width: 700px)': 'none' } },
  mute: { color: color.text3 }, badT: { color: color.badText, fontWeight: 600 }, warnT: { color: color.warnText, fontWeight: 600 },
  icon: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: 0, backgroundColor: color.raised2, color: color.text1 },
  h1: { margin: 0, fontSize: size.xl, fontWeight: 600, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  summary: { borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text3, fontSize: size.sm, fontFamily: 'inherit', padding: 0 },
  chips: { display: 'flex', flexWrap: 'wrap', gap: space.s2 },
  hChip: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '26px', paddingInline: space.s3, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: '13px', fontSize: size.xs, fontWeight: 600, color: color.text2 },
  h_ok: { color: color.text1 }, h_bad: { color: color.badText }, h_warn: { color: color.warnText }, h_done: { color: color.text1 },
  dot: { width: '7px', height: '7px', borderRadius: '50%', display: 'inline-block', flexShrink: 0 },
  d_ok: { backgroundColor: color.done }, d_bad: { backgroundColor: color.late }, d_warn: { backgroundColor: color.warn }, d_done: { backgroundColor: color.done },
  // chart
  chart: { position: 'relative', display: 'flex', flexDirection: 'column', gap: { default: '40px', '@media (max-width: 700px)': '10px' }, paddingInline: { default: space.s7, '@media (max-width: 700px)': space.s4 }, paddingBottom: space.s7, paddingTop: space.s4, minWidth: 'min-content' },
  svg: { display: { default: 'block', '@media (max-width: 700px)': 'none' }, position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' },
  band: { display: 'flex', flexWrap: { default: 'nowrap', '@media (max-width: 700px)': 'wrap' }, justifyContent: 'center', gap: space.s5 },
  node: { width: { default: '232px', '@media (max-width: 700px)': '100%' }, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: space.s2, padding: space.s3, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, cursor: 'pointer', outline: 'none', boxSizing: 'border-box' },
  n_ready: { borderColor: color.accent }, n_needsfile: { borderColor: color.warn }, n_stuck: { borderColor: color.late }, n_waiting: {}, n_done: {}, n_skipped: {},
  nLate: { borderColor: color.late },
  nTop: { display: 'flex', alignItems: 'flex-start', gap: space.s2 },
  nName: { fontSize: size.sm, fontWeight: 600, lineHeight: 1.35, paddingTop: '3px' }, nMute: { color: color.text3, fontWeight: 500 },
  nSub: { display: 'flex', alignItems: 'center', gap: space.s2, paddingLeft: '4px' }, nWho: { fontSize: size.xs, color: color.text3 },
  tag: { fontSize: size.xs, color: color.text3 }, tagBad: { fontSize: size.xs, color: color.badText, fontWeight: 600 }, tagWarn: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: size.xs, color: color.warnText, fontWeight: 600 },
  // steps
  addRow: { cursor: 'text' },
  addBtn: { display: 'flex', alignItems: 'center', gap: space.s3, width: '100%', height: '40px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' },
  filesHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '48px', paddingInline: space.s4 },
  actRow: { cursor: 'default' }, actWhen: { width: '120px' },
  actDot: { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: color.text4, flexShrink: 0 }, aDone: { backgroundColor: color.done }, aBad: { backgroundColor: color.late },
  // right column
  props: { width: '300px', flexShrink: 0, display: { default: 'flex', '@media (max-width: 1100px)': 'none' }, flexDirection: 'column', gap: space.s3, padding: space.s4, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line, overflowY: 'auto' },
  box: { display: 'flex', flexDirection: 'column', gap: space.s3, padding: space.s4, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: 0, backgroundColor: color.surface },
  kv: { display: 'grid', gridTemplateColumns: '72px minmax(0, 1fr)', rowGap: space.s3, fontSize: size.sm },
  k: { color: color.text3 }, v: { display: 'flex', alignItems: 'center', gap: space.s2, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  prog: { display: 'flex', alignItems: 'center', gap: space.s4 }, big: { fontSize: size.xl },
  dimT: { fontSize: size.xs, color: color.text3 },
  person: { display: 'flex', alignItems: 'center', gap: space.s3, fontSize: size.sm }, pName: { flexGrow: 1 },
  actMini: { display: 'flex', flexDirection: 'column', gap: '2px', fontSize: size.xs, color: color.text2 },
});
