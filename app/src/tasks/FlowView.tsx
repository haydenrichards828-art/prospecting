// One workflow, as a Linear project page: pills for Overview, Steps, Files and Activity across the top, the page on
// the left and its properties, progress and people down the right. Overview shows the steps as a flow chart, each row
// of steps side by side with lines to the steps that wait on them; lines turn green once the step they come from is done.
import * as stylex from '@stylexjs/stylex';
import { useLayoutEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, useAsk } from '../ui/parts';
import { toast } from '../live';
import { setSteps, archiveFlow, addFile, removeFile, openFile } from './store';
import { look, rows, progress, overdue, dueText, dueAt, newId, ago, when, dayOf, isReady, finished, ACT, type Flow, type Step, type Look, type WFile } from './logic';
import { Pills, StatusButton, StatusIcon, StatusCell, Avatar, Chip, Ring, u } from './ui';
import { StepPanel } from './StepPanel';

type View = 'table' | 'chart' | 'files' | 'activity';
export const health = (f: Flow): { label: string; tone: 'done' | 'bad' | 'warn' | 'ok' } => f.status === 'done' ? { label: 'Done', tone: 'done' }
  : f.steps.some(s => s.state === 'stuck') ? { label: 'Stuck', tone: 'bad' } : f.steps.some(s => overdue(s, f.steps)) ? { label: 'Overdue', tone: 'warn' } : { label: 'On track', tone: 'ok' };

export function FlowView({ f, onBack, openStep }: { f: Flow; onBack: () => void; openStep?: string | null }) {
  const [view, setView] = useState<View>(() => (localStorage.getItem('dp_tview2') as View) || 'table'), [open, setOpen] = useState<string | null>(openStep || null), [stuckNow, setStuckNow] = useState(false), [askNode, ask] = useAsk();
  const [title, setTitle] = useState(f.name);
  const files = [...(f.files || []).map(x => ({ x, step: null as Step | null })), ...f.steps.flatMap(s => (s.files || []).map(x => ({ x, step: s })))];
  const remove = async () => { if (!await ask(`Remove ${f.name}${f.address ? ' for ' + f.address : ''}?`, 'Remove')) return; archiveFlow(f); onBack(); toast('Workflow removed', { label: 'Undo', run: () => archiveFlow(f, true) }); };
  const h = health(f), pct = Math.round(progress(f) / Math.max(1, f.steps.length) * 100), step = open ? f.steps.find(s => s.id === open) : null;
  return <div {...stylex.props(s.wrap)}>
    <div {...stylex.props(s.top)}>
      <Back onClick={onBack} label="Back to all workflows" px={14}>Workflows</Back><span {...stylex.props(s.sep)}>›</span>
      <span {...stylex.props(s.crumbHere)}><Icon name={f.icon} px={14} />{f.address || f.name}</span>
      <Pills on={view} set={v => { setView(v); try { localStorage.setItem('dp_tview2', v); } catch { /* */ } }} items={[{ v: 'table', label: 'Table' }, { v: 'chart', label: 'Chart' }, { v: 'files', label: 'Files', n: files.length }, { v: 'activity', label: 'Activity' }]} />
      <span {...stylex.props(u.grow)} />
      <button {...stylex.props(u.x)} aria-label="Remove this workflow" title="Remove" onClick={remove}><Icon name="bin" px={15} /></button>
    </div>
    <div {...stylex.props(s.cols)}>
      <div {...stylex.props(s.main)}>
        <div {...stylex.props(s.hero)}>
          <span {...stylex.props(s.icon)}><Icon name={f.icon} px={18} /></span>
          <div {...stylex.props(s.heroWords)}><h1 {...stylex.props(s.h1)}>{f.address || f.name}</h1>
            <input {...stylex.props(s.summary)} value={title} maxLength={120} aria-label="Workflow name" onChange={e => setTitle(e.target.value)} onBlur={() => { const n = title.trim(); if (n && n !== f.name) setSteps(f, f.steps, n); else setTitle(f.name); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></div>
          <div {...stylex.props(s.chips)}>
            <span {...stylex.props(s.hChip, s[('h_' + h.tone) as 'h_ok'])}><i {...stylex.props(s.dot, s[('d_' + h.tone) as 'd_ok'])} />{h.label}</span>
            <span {...stylex.props(s.hChip)}><Ring pct={pct} />{progress(f)} of {f.steps.length}</span>
            <span {...stylex.props(s.hChip)}><Icon name="clock" px={12} />{f.status === 'done' ? 'Finished ' + ago(f.done_at) : `Day ${dayOf(f)}`}</span>
          </div>
        </div>
        {view === 'table' && <TableView f={f} onOpen={id => { setStuckNow(false); setOpen(id); }} onStuck={id => { setStuckNow(true); setOpen(id); }} openId={open} />}
        {view === 'chart' && <Chart f={f} onOpen={setOpen} />}
        {view === 'files' && <Files f={f} files={files} />}
        {view === 'activity' && <Activity f={f} />}
      </div>
      <Props f={f} pct={pct} h={h} />
    </div>
    {step && <StepPanel key={step.id + (stuckNow ? 's' : '')} f={f} x={step} stuckNow={stuckNow} onClose={() => { setOpen(null); setStuckNow(false); }} />}
    {askNode}
  </div>;
}

// the right hand column, as on a Linear project: properties, progress, who has what
function Props({ f, pct, h }: { f: Flow; pct: number; h: ReturnType<typeof health> }) {
  const ppl = new Map<string, { n: number; done: number }>(); for (const x of f.steps) { const k = x.who || 'Anyone'; const p = ppl.get(k) || { n: 0, done: 0 }; p.n++; if (finished(x)) p.done++; ppl.set(k, p); }
  const ready = f.steps.filter(x => isReady(look(x, f.steps))).length;
  return <aside {...stylex.props(s.props)} aria-label="Properties">
    <div {...stylex.props(s.box)}>
      <span {...stylex.props(u.lab)}>Properties</span>
      <div {...stylex.props(s.kv)}><span {...stylex.props(s.k)}>Status</span><span {...stylex.props(s.v)}><i {...stylex.props(s.dot, s[('d_' + h.tone) as 'd_ok'])} />{h.label}</span>
        <span {...stylex.props(s.k)}>Started</span><span {...stylex.props(s.v)}>{when(f.started_at)}</span>
        <span {...stylex.props(s.k)}>Address</span><span {...stylex.props(s.v)}>{f.address || '—'}</span></div>
    </div>
    <div {...stylex.props(s.box)}>
      <span {...stylex.props(u.lab)}>Progress</span>
      <div {...stylex.props(s.prog)}><Ring pct={pct} px={36} /><div><b {...stylex.props(s.big)}>{pct}%</b><div {...stylex.props(s.dimT)}>{progress(f)} of {f.steps.length} steps · {ready} ready</div></div></div>
      {[...ppl.entries()].map(([who, p]) => <div key={who} {...stylex.props(s.person)}><Avatar name={who === 'Anyone' ? undefined : who} /><span {...stylex.props(s.pName)}>{who}</span><span {...stylex.props(s.dimT)}>{p.done}/{p.n}</span></div>)}
    </div>
    <div {...stylex.props(s.box)}>
      <span {...stylex.props(u.lab)}>Activity</span>
      {[...(f.activity || [])].reverse().slice(0, 4).map((a, i) => <div key={i} {...stylex.props(s.actMini)}><span>{ACT[a.what] || a.what}{a.step ? ' · ' + a.step : ''}</span><span {...stylex.props(s.dimT)}>{when(a.at)}</span></div>)}
    </div>
  </aside>;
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
const nodeTag = (x: Step, lk: Look, late: boolean) => lk === 'stuck' ? <span {...stylex.props(s.tagBad)}>Stuck</span> : late ? <span {...stylex.props(s.tagBad)}>Overdue</span>
  : lk === 'needsfile' ? <span {...stylex.props(s.tagWarn)}><Icon name="clip" px={11} />File</span> : lk === 'done' ? <span {...stylex.props(s.tag)}>{ago(x.done_at)}</span>
  : lk === 'ready' && dueText(x) ? <span {...stylex.props(s.tag)}>{dueText(x).replace(/^due /, '')}</span> : null;

// Table (from Asana, monday.com, Trello and Notion, which all lay a listing out this way): the steps grouped by stage,
// a stage being the steps that can happen at the same time, with Owner, a solid Status cell, Due, Blocked by and Files.
function TableView({ f, onOpen, onStuck, openId }: { f: Flow; onOpen: (id: string) => void; onStuck: (id: string) => void; openId: string | null }) {
  const [adding, setAdding] = useState<number | null>(null), [n, setN] = useState(''), rs = rows(f.steps);
  const add = (stage: number) => { const name = n.trim(); if (!name) return; const before = rs[stage - 1] || [];
    setSteps(f, [...f.steps, { id: newId(f.steps), name, who: '', waits: before.map(x => x.id) }]); setN(''); };
  return <div {...stylex.props(s.table)} role="table" aria-label="Steps">
    <div {...stylex.props(s.tr, s.th)} role="row"><span>Step</span><span>Owner</span><span>Status</span><span {...stylex.props(s.hideN)}>Due</span><span {...stylex.props(s.hideN)}>Blocked by</span><span {...stylex.props(s.hideN)}>Files</span></div>
    {[...rs, []].map((r, i) => (r.length > 0 || adding === i) && <div key={i} role="rowgroup">
      {r.length > 0 && <div {...stylex.props(s.stage)}><b>Stage {i + 1}</b><span {...stylex.props(s.dimT)}>{r.length > 1 ? `${r.length} at the same time` : ''}</span><span {...stylex.props(u.grow)} />
        <span {...stylex.props(s.dimT)}>{r.filter(finished).length}/{r.length}</span><button {...stylex.props(u.groupAdd)} aria-label={`Add a step to stage ${i + 1}`} onClick={() => setAdding(i)}><Icon name="plus" px={14} /></button></div>}
      {r.map(x => { const ws = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(Boolean) as Step[], late = overdue(x, f.steps);
        return <div key={x.id} role="row" tabIndex={0} {...stylex.props(s.tr, s.td, openId === x.id && s.trOn)} onClick={() => onOpen(x.id)} onKeyDown={e => { if (e.key === 'Enter') onOpen(x.id); }}>
          <span {...stylex.props(s.nameCell)}><StatusButton f={f} s={x} /><span {...stylex.props(u.rowName, finished(x) && s.mute)}>{x.name}</span></span>
          <span {...stylex.props(s.ownerCell)}><Avatar name={x.who} /><span {...stylex.props(s.ellip, !x.who && s.mute)}>{x.who || 'Anyone'}</span></span>
          <span {...stylex.props(s.statusCell)}><StatusCell f={f} s={x} onStuck={() => onStuck(x.id)} /></span>
          <span {...stylex.props(s.hideN, s.ellip, late && s.badT)}>{look(x, f.steps) === 'done' ? ago(x.done_at) : late ? new Date(dueAt(x)!).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) : dueText(x).replace(/^due /, '') || '—'}</span>
          <span {...stylex.props(s.hideN, s.ellip, s.mute)}>{ws.length ? ws.map(w => w.name).join(', ') : '—'}</span>
          <span {...stylex.props(s.hideN, s.mute)}>{(x.files || []).length ? <><Icon name="clip" px={12} /> {(x.files || []).length}</> : x.needs_doc ? <span {...stylex.props(s.warnT)}>Needed</span> : '—'}</span>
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
      <button {...stylex.props(u.x)} aria-label={`Remove ${x.name}`} onClick={e => { e.stopPropagation(); removeFile(f, step?.id || null, x); toast('File removed'); }}><Icon name="x" px={12} /></button></div>)}
    {!files.length && <div {...stylex.props(u.empty)}>No files yet</div>}
  </div>;
}

function Activity({ f }: { f: Flow }) {
  const list = [...(f.activity || [])].reverse();
  return <div>{list.map((a, i) => <div key={i} {...stylex.props(u.row, s.actRow)}>
    <span {...stylex.props(s.actDot, a.what === 'done' && s.aDone, a.what === 'stuck' && s.aBad)} />
    <span {...stylex.props(u.rowName)}><b>{ACT[a.what] || a.what}</b>{a.step ? ' · ' + a.step : ''}{a.detail ? ' · ' + a.detail : ''}</span><span {...stylex.props(u.grow)} /><span {...stylex.props(u.due, s.actWhen)}>{when(a.at)}</span></div>)}
    {!list.length && <div {...stylex.props(u.empty)}>Nothing yet</div>}</div>;
}

const s = stylex.create({
  wrap: { display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0, minWidth: 0 },
  top: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s4, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, flexShrink: 0, minWidth: 0 },
  sep: { color: color.text4 },
  crumbHere: { display: { default: 'inline-flex', '@media (max-width: 700px)': 'none' }, alignItems: 'center', gap: space.s2, fontSize: size.sm, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginRight: space.s4, minWidth: 0 },
  cols: { display: 'flex', flexGrow: 1, minHeight: 0 },
  main: { flexGrow: 1, minWidth: 0, overflow: 'auto' },
  hero: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: space.s4, paddingInline: space.s5, paddingTop: space.s5, paddingBottom: space.s4 },
  heroWords: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  table: { display: 'flex', flexDirection: 'column', paddingInline: space.s5, paddingBottom: space.s6 },
  tr: { display: 'grid', gridTemplateColumns: { default: 'minmax(220px, 2.4fr) minmax(120px, 1fr) 120px 96px minmax(120px, 1.4fr) 64px', '@media (max-width: 700px)': 'minmax(0, 1fr) 40px 96px' }, alignItems: 'center', columnGap: space.s4, minHeight: '36px', paddingInline: space.s3, fontSize: size.sm },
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
  icon: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: '8px', backgroundColor: color.raised2, color: color.text1 },
  h1: { margin: 0, fontSize: size.xl, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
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
  node: { width: { default: '232px', '@media (max-width: 700px)': '100%' }, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: space.s2, padding: space.s3, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: '8px', backgroundColor: { default: color.surface, ':hover': color.hover }, cursor: 'pointer', outline: 'none', boxSizing: 'border-box' },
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
  box: { display: 'flex', flexDirection: 'column', gap: space.s3, padding: space.s4, borderWidth: '1px', borderStyle: 'solid', borderColor: color.line, borderRadius: '8px', backgroundColor: color.surface },
  kv: { display: 'grid', gridTemplateColumns: '72px minmax(0, 1fr)', rowGap: space.s3, fontSize: size.sm },
  k: { color: color.text3 }, v: { display: 'flex', alignItems: 'center', gap: space.s2, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  prog: { display: 'flex', alignItems: 'center', gap: space.s4 }, big: { fontSize: size.xl },
  dimT: { fontSize: size.xs, color: color.text3 },
  person: { display: 'flex', alignItems: 'center', gap: space.s3, fontSize: size.sm }, pName: { flexGrow: 1 },
  actMini: { display: 'flex', flexDirection: 'column', gap: '2px', fontSize: size.xs, color: color.text2 },
});
