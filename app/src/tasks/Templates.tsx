// Templates: the agency's workflows, built once and started on any home. Laid out like the sample listing in Asana,
// monday.com, Notion and Trello: steps grouped by stage (a stage is the steps that can run at the same time), each
// with an owner, a due time, whether it needs a file, and what it's blocked by. Starting one copies the steps, so
// editing a template never changes workflows already running.
import { toBox } from '../ui/missed';
import * as stylex from '@stylexjs/stylex';
import { isNext } from '../next/look';
import { In, Area, B as PB, Two, Tile, Bit } from '../next/pop';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Bin, useAsk } from '../ui/parts';
import { toast } from '../live';
import { startFlow, saveTpl, archiveTpl, B } from './store';
import { rows, newId, people, ICONS, dateStep, type Flow, type Step, type Tpl } from './logic';
import { Modal, Pop, Avatar, Group, WhenPick, whenTxt, u } from './ui';

export function TemplateList({ tpls, onStart, onEdit }: { tpls: Tpl[]; onStart: (t: Tpl) => void; onEdit: (t: Tpl | null) => void }) {
  return <div {...stylex.props(s.list)}>
    {tpls.map(t => { const one = t.key === 'task', open = () => one ? onStart(t) : onEdit(t), rs = rows(t.steps);
      return <div key={t.id} role="button" tabIndex={0} {...stylex.props(s.blk)} onClick={open} onKeyDown={e => { if (e.key === 'Enter') open(); }}>
        <span {...stylex.props(s.tIcon)}><Icon name={t.icon} px={16} /></span>
        <span {...stylex.props(s.words)}><b {...stylex.props(u.rowName)}>{t.name}</b><span {...stylex.props(s.mute)}>{one ? 'One step' : `${t.steps.length} steps · ${rs.length} stages`}{t.steps.some(x => x.needs_doc) ? ' · files' : ''}{t.steps.some(x => x.needs_date) ? ' · dates' : ''}</span></span>
        {!one && <span {...stylex.props(s.dots)} aria-hidden="true">{rs.map((_, i) => <span key={i} {...stylex.props(s.dpart, i === 0 && s.dfirst)}>{i > 0 && <i {...stylex.props(s.dline)} />}<i {...stylex.props(s.ddot)} /></span>)}</span>}
        <button {...stylex.props(s.startBtn)} onClick={e => { e.stopPropagation(); onStart(t); }}><Icon name="play" px={14} />Start</button>
      </div>; })}
    <button {...stylex.props(s.add)} onClick={() => onEdit(null)}><Icon name="plus" px={14} />New template</button>
  </div>;
}

// the steps by stage, read only, as they'll start
function Stages({ steps }: { steps: Step[] }) {
  // a timeline down the side (Hayden, 14 Dec, option D with circles): Stage 1, 2, 3, steps that happen together
  // share one point; who does it, how long it has and whether it needs a file stay on each step
  const rs = rows(steps);
  return <div {...stylex.props(s.tl)}>{rs.map((r, i) => <div key={i} {...stylex.props(s.tlStage)}>
    <i {...stylex.props(s.tlDot)} aria-hidden="true" /><span {...stylex.props(s.tlWhen)}>Stage {i + 1}</span>
    {r.map(x => <div key={x.id} {...stylex.props(s.pRow)}><span {...stylex.props(u.rowName)}>{x.name}</span><span {...stylex.props(u.grow)} />
      {x.needs_doc && <span {...stylex.props(s.fileChip)} data-tip="Needs a file" aria-label="Needs a file"><Icon name="clip" px={14} /></span>}
      {x.needs_date && <span {...stylex.props(s.fileChip)} data-tip="Task date" aria-label="Task date"><Icon name="cal" px={14} /></span>}
      {x.who && <span {...stylex.props(s.pMeta, s.pWho)}>{x.who}</span>}</div>)}</div>)}</div>;
}

// start a workflow: pick a template (or come in with one), say which home, check the stages, start
export function StartSheet({ tpls, first, at, onClose, onStarted, onEditTpl }: { tpls: Tpl[]; first?: Tpl | null; at?: { address?: string; property_id?: number | null }; onClose: () => void; onStarted: (f: Flow | null) => void; onEditTpl?: (t: Tpl | null) => void }) {
  const [t, setT] = useState<Tpl | null>(first || null), [addr, setAddr] = useState(at?.address || ''), [name, setName] = useState(''), [who, setWho] = useState(''), [doc, setDoc] = useState(false), [busy, setBusy] = useState(false);
  const [blank, setBlank] = useState(false), [lines, setLines] = useState(''), [date, setDate] = useState('');
  const single = t?.key === 'task', taskT = tpls.find(x => x.key === 'task');
  // the whole task's one date (HAY-114): it goes on the step marked Task date, else the last step
  const withDate = (st: Step[]) => { const d = date && dateStep(st); return d ? st.map(x => x.id === d.id ? { ...x, date } : x) : st; };
  const go = async () => { if (!t || busy) return; if (single && !name.trim()) return toast('Say what needs doing');
    const ls = lines.split('\n').map(x => x.trim()).filter(Boolean); if (blank && (!name.trim() || !ls.length)) { toBox(name.trim() ? 'Steps, one per line' : 'Workflow name'); return toast('Give it a name and at least one step'); }
    setBusy(true); const f = await startFlow(t, { name: single || blank ? name.trim() : '', address: addr.trim(), property_id: at?.property_id ?? null,
      steps: blank ? withDate(ls.map((n, i) => ({ id: 's' + i, name: n, who: '', waits: i ? ['s' + (i - 1)] : [] }))) : single ? [{ id: 'a', name: name.trim(), who: who.trim(), waits: [], ...(doc ? { needs_doc: true } : {}), ...(date ? { date } : {}) }] : date ? withDate(t.steps) : undefined });
    setBusy(false); if (f) toast(`${f.name} started`); onStarted(f); };
  if (!t) return <Modal title="New" onClose={onClose}>
    {taskT && <PB k="row" {...stylex.props(s.pick)} onClick={() => { setBlank(true); setT(taskT); }}><Tile {...stylex.props(s.tIcon, s.tIconGrey)}><Icon name="plus" px={14} /></Tile><b {...stylex.props(u.rowName)}>Blank workflow</b><Tile {...stylex.props(u.grow)} /><Bit as="span" c="np-end" {...stylex.props(s.mute)}>Type the steps</Bit></PB>}
    {tpls.map(x => <PB k="row" key={x.id} {...stylex.props(s.pick)} onClick={() => setT(x)}><Tile {...stylex.props(s.tIcon)}><Icon name={x.icon} px={14} /></Tile>
      <b {...stylex.props(u.rowName)}>{x.name}</b><Tile {...stylex.props(u.grow)} /><Bit as="span" c="np-end" {...stylex.props(s.mute)}>{x.key === 'task' ? '1 step' : `${x.steps.length} steps`}</Bit>
      {onEditTpl && x.key !== 'task' && <span role="button" tabIndex={0} {...stylex.props(u.x)} aria-label={`Change the ${x.name} template`} data-tip="Change template" onClick={e => { e.stopPropagation(); onEditTpl(x); }} onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onEditTpl(x); } }}><Icon name="pencil" px={14} /></span>}</PB>)}
    {onEditTpl && <PB k="row" {...stylex.props(s.add)} onClick={() => onEditTpl(null)}><Icon name="plus" px={14} />New template</PB>}
  </Modal>;
  return <Modal title={blank ? 'Blank workflow' : t.name} onClose={onClose} foot={<>
    <PB k="no" {...stylex.props(u.btn)} onClick={() => first ? onClose() : (setT(null), setBlank(false))}>{first ? 'Cancel' : 'Back'}</PB>
    <PB k="go" {...stylex.props(u.btn, u.btnAcc)} disabled={busy || ((single || blank) && !name.trim())} onClick={go}>{busy ? 'Starting' : 'Start'}</PB></>}>
    {blank && <><In {...stylex.props(u.in)} autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Name it" aria-label="Workflow name" maxLength={120} />
      <Area {...stylex.props(u.in, s.lines)} value={lines} onChange={e => setLines(e.target.value)} placeholder={'One step per line\nThey happen in this order'} aria-label="Steps, one per line" rows={6} /></>}
    {single && !blank && <>
      <In {...stylex.props(u.in)} autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="What needs doing" aria-label="Task" maxLength={120} />
      <Two {...stylex.props(s.two)}><In {...stylex.props(u.in)} value={who} onChange={e => setWho(e.target.value)} placeholder="Owner" aria-label="Owner" maxLength={40} list="tpl-people" />
        <PB k="row" {...stylex.props(u.btn, doc && s.fileOn)} aria-pressed={doc} onClick={() => setDoc(!doc)}><Icon name="clip" px={14} />Needs a file</PB></Two></>}
    <WhenPick date={date || undefined} title="When" onPick={setDate}>{open => isNext() ? <button type="button" className={'np-c np-pick' + (date ? '' : ' np-none')} aria-label="When" aria-haspopup="dialog" onClick={e => open(e.currentTarget)}><small>When</small>{date && <span>{whenTxt(date)}</span>}<Icon name="down" px={16} /></button> : <button {...stylex.props(u.btn, !!date && s.fileOn)} aria-label="When" onClick={e => open(e.currentTarget)}><Icon name="cal" px={14} />{date ? whenTxt(date) : 'When'}</button>}</WhenPick>
    <In {...stylex.props(u.in)} autoFocus={!single} value={addr} onChange={e => setAddr(e.target.value)} placeholder="Address" aria-label="Address" maxLength={160} onKeyDown={e => { if (e.key === 'Enter') go(); }} />
    {!single && !blank && (isNext() ? <div className="np-pad"><Stages steps={t.steps} /></div> : <Stages steps={t.steps} />)}
    <PeopleList />
  </Modal>;
}
const PeopleList = () => <datalist id="tpl-people">{[...new Set([...people(B.flows).map(p => p.who), 'Agent', 'Associate', 'Admin', 'Photographer'])].map(n => <option key={n} value={n} />)}</datalist>;

// build or change a template: a table of steps grouped by stage. What a step is blocked by decides its stage, so
// adding a step to a stage makes it wait on the stage before, and changing Blocked by moves it.
export function TemplateEditor({ t, onClose }: { t: Tpl | null; onClose: () => void }) {
  const [name, setName] = useState(t?.name || ''), [icon, setIcon] = useState(t?.icon || 'check'), [busy, setBusy] = useState(false), [askNode, ask] = useAsk();
  const [steps, setStepsS] = useState<Step[]>(t?.steps.map(x => ({ ...x, waits: [...(x.waits || [])] })) || [{ id: 'a', name: '', who: '', waits: [] }]);
  const [menu, setMenu] = useState<{ at: HTMLElement; id?: string } | null>(null);
  const rs = rows(steps);
  const set = (id: string, p: Partial<Step>) => setStepsS(st => st.map(x => x.id === id ? { ...x, ...p } : x));
  const addTo = (i: number) => setStepsS(st => { const r = rows(st); return [...st, { id: newId(st), name: '', who: '', waits: (r[i - 1] || []).map(x => x.id) }]; });
  const del = (id: string) => setStepsS(st => { const gone = st.find(x => x.id === id)!; return st.filter(x => x.id !== id).map(x => ({ ...x, waits: (x.waits || []).includes(id) ? [...new Set([...(x.waits || []).filter(w => w !== id), ...(gone.waits || [])])] : x.waits })); });
  // a step can be blocked by any step that isn't itself and doesn't already wait on it
  const later = (id: string) => { const out = new Set<string>([id]); const walk = (k: string) => { for (const y of steps) if ((y.waits || []).includes(k) && !out.has(y.id)) { out.add(y.id); walk(y.id); } }; walk(id); return out; };
  const label = (y: Step) => y.name.trim() || 'Step ' + (steps.indexOf(y) + 1);
  const save = async () => { const clean = steps.filter(x => x.name.trim()).map(x => ({ ...x, name: x.name.trim(), who: (x.who || '').trim() }));
    if (!name.trim() || !clean.length) { if (!name.trim()) toBox('Template name'); return toast('Give it a name and at least one step'); }
    setBusy(true); const r = await saveTpl({ id: t?.id, key: t?.key, name: name.trim(), icon, steps: clean }); setBusy(false); if (r) { toast('Template saved'); onClose(); } };
  const remove = async () => { if (!t || !await ask(`Remove the ${t.name} template? Workflows already running keep going.`, 'Remove')) return; archiveTpl(t); onClose(); toast('Template removed', { label: 'Undo', run: () => archiveTpl(t, true) }); };
  const m = menu?.id ? steps.find(x => x.id === menu.id) : null;
  return <Modal wide title={t ? 'Edit template' : 'New template'} onClose={onClose} foot={<>
    {t && (isNext() ? <button className="np-b np-del" onClick={remove}>Remove</button> : <Bin onClick={remove} label="Remove this template" px={14}>Remove</Bin>)}{!isNext() && <span {...stylex.props(u.grow)} />}
    <PB k="no" {...stylex.props(u.btn)} onClick={onClose}>Cancel</PB>
    <PB k="go" {...stylex.props(u.btn, u.btnAcc)} disabled={busy} onClick={save}>{busy ? 'Saving' : 'Save'}</PB></>}>
    <div {...stylex.props(s.head)}>
      <button {...stylex.props(s.iconBtn)} aria-label="Icon" data-tip="Icon" onClick={e => setMenu({ at: e.currentTarget })}><Icon name={icon} px={16} /></button>
      <input {...stylex.props(s.title)} autoFocus={!t} value={name} onChange={e => setName(e.target.value)} placeholder="Template name" aria-label="Template name" maxLength={80} />
    </div>
    <div role="table" aria-label="Steps" {...stylex.props(s.scrollX)}>
      <div role="row" {...stylex.props(s.er, s.th)}><span>Step</span><span>Owner</span><span>Due in</span><span>File</span><span>Blocked by</span><span /></div>
      {[...rs, []].map((r, i) => r.length > 0 && <div key={i} role="rowgroup">
        <Group label={`Stage ${i + 1}`} n={r.length} add={() => addTo(i)} />
        {r.map(x => { const ws = (x.waits || []).map(w => steps.find(y => y.id === w)).filter(Boolean) as Step[];
          return <div key={x.id} role="row" {...stylex.props(s.er, s.erRow)}>
            <input {...stylex.props(u.ghostIn)} value={x.name} placeholder="Step name" aria-label="Step name" maxLength={120} autoFocus={!x.name && steps.length > 1} onChange={e => set(x.id, { name: e.target.value })} />
            <input {...stylex.props(u.ghostIn)} value={x.who || ''} placeholder="Anyone" aria-label="Owner" maxLength={40} list="tpl-people" onChange={e => set(x.id, { who: e.target.value })} />
            <input {...stylex.props(u.ghostIn)} value={x.due_days ? String(x.due_days) : ''} placeholder="Days" aria-label="Due within days of being ready" inputMode="numeric" onChange={e => set(x.id, { due_days: Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || undefined })} />
            <button {...stylex.props(s.fileBtn, x.needs_doc && s.fileOn)} aria-pressed={!!x.needs_doc} aria-label="Needs a file" data-tip="Needs a file" onClick={() => set(x.id, { needs_doc: !x.needs_doc || undefined })}><Icon name="clip" px={14} /></button>
            <button {...stylex.props(s.waitBtn, !ws.length && s.mute)} onClick={e => setMenu({ at: e.currentTarget, id: x.id })}>{ws.length ? ws.map(label).join(', ') : 'Nothing'}</button>
            <button {...stylex.props(u.x)} aria-label={`Delete ${label(x)}`} data-tip="Delete step" disabled={steps.length < 2} onClick={() => del(x.id)}><Icon name="x" px={14} /></button>
          </div>; })}
      </div>)}
      <PB k="no" {...stylex.props(s.add)} onClick={() => addTo(rs.length)}><Icon name="plus" px={14} />Add a stage</PB>
    </div>
    {menu && !menu.id && <Pop at={menu.at} onClose={() => setMenu(null)} onPick={setIcon} items={ICONS.map(i => ({ v: i, label: i, icon: <Icon name={i} px={14} />, on: i === icon }))} />}
    {menu && m && <Pop keep at={menu.at} onClose={() => setMenu(null)} onPick={v => { const w = m.waits || []; set(m.id, { waits: w.includes(v) ? w.filter(y => y !== v) : [...w, v] }); }}
      items={steps.filter(y => !later(m.id).has(y.id)).map(y => ({ v: y.id, label: label(y), on: (m.waits || []).includes(y.id) }))} />}
    <PeopleList />
    {askNode}
  </Modal>;
}

const s = stylex.create({
  list: { display: 'flex', flexDirection: 'column', gap: '2px', paddingInline: space.s3, paddingBottom: space.s5 },
  blk: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '60px', paddingInline: space.s4, backgroundColor: { default: color.surface, ':hover': color.hover }, cursor: 'pointer', outline: 'none', minWidth: 0 },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 },
  dots: { display: { default: 'flex', '@media (max-width: 700px)': 'none' }, alignItems: 'center', width: '200px', flexShrink: 0 },
  dpart: { display: 'flex', alignItems: 'center', flexGrow: 1 }, dfirst: { flexGrow: 0 },
  dline: { flexGrow: 1, height: '3px', backgroundColor: color.lineStrong, display: 'block' },
  ddot: { width: '10px', height: '10px', borderRadius: '50%', display: 'block', flexShrink: 0, backgroundColor: color.bg, boxShadow: `inset 0 0 0 2px ${color.text3}` },
  startBtn: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '36px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', flexShrink: 0 },

  lines: { height: 'auto', minHeight: '140px', paddingBlock: space.s3, resize: 'vertical', lineHeight: 1.5 },
  tr: { display: 'grid', gridTemplateColumns: { default: 'minmax(0, 1fr) 72px 72px 72px 64px', '@media (max-width: 700px)': 'minmax(0, 1fr) 64px' }, alignItems: 'center', columnGap: space.s4, minHeight: '44px', paddingInline: space.s4, fontSize: size.sm },
  th: { minHeight: '32px', color: color.text3, fontSize: size.xs, fontWeight: 600, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  td: { borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, cursor: 'pointer', color: color.text1, backgroundColor: { default: 'transparent', ':hover': color.hover }, outline: 'none' },
  nameCell: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0 },
  tIcon: { width: { default: '32px', '@media (max-width: 700px)': '20px' }, height: '32px', flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 0, backgroundColor: { default: color.accent, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.accentText } },
  tIconGrey: { backgroundColor: { default: color.raised2, '@media (max-width: 700px)': 'transparent' }, color: { default: color.text1, '@media (max-width: 700px)': color.text2 } },
  hideN: { display: { default: 'block', '@media (max-width: 700px)': 'none' } },
  mute: { color: color.text3, fontSize: { default: size.xs, '@media (max-width: 700px)': size.sm }, whiteSpace: 'nowrap' },
  add: { display: 'flex', alignItems: 'center', gap: space.s2, height: { default: '40px', '@media (max-width: 700px)': '48px' }, flexShrink: 0, paddingInline: { default: space.s4, '@media (max-width: 700px)': 0 }, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text3, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer', width: '100%' },
  pick: { display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, minHeight: { default: '40px', '@media (max-width: 700px)': '52px' }, flexShrink: 0, paddingInline: { default: space.s3, '@media (max-width: 700px)': 0 }, borderWidth: 0, borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: { default: size.sm, '@media (max-width: 700px)': size.md }, cursor: 'pointer', textAlign: 'left' },
  two: { display: 'grid', gridTemplateColumns: '1fr auto', gap: space.s3, alignItems: 'center' },
  prev: { display: 'flex', flexDirection: 'column', gap: '2px' },
  tl: { position: 'relative', display: 'flex', flexDirection: 'column', gap: space.s3, paddingLeft: '28px',
    '::before': { content: '""', position: 'absolute', left: '9px', top: '8px', bottom: '20px', width: '2px', backgroundColor: color.accent } },
  tlStage: { position: 'relative', display: 'flex', flexDirection: 'column', gap: '2px' },
  tlDot: { position: 'absolute', left: '-26px', top: '2px', width: '14px', height: '14px', borderRadius: '50%', backgroundColor: color.accent, boxShadow: `0 0 0 3px ${color.bg}` },
  tlWhen: { fontSize: size.xs, fontWeight: 600, color: color.text3, height: '18px', display: 'flex', alignItems: 'center' },
  pNum: { width: '22px', height: '22px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: color.raised2, color: color.text2, fontSize: size.xs, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  pMeta: { fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', flexShrink: 0 }, pWho: { width: '72px', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis' },
  stage: { display: 'flex', alignItems: 'center', gap: space.s3, height: '32px', paddingInline: space.s3, backgroundColor: color.surface, fontSize: size.sm },
  pRow: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s3, backgroundColor: color.surface },
  fileChip: { display: 'inline-flex', alignItems: 'center', gap: space.s1, fontSize: size.xs, color: color.warnText, fontWeight: 600 },
  head: { display: 'flex', alignItems: 'center', gap: space.s3 },
  iconBtn: { width: '36px', height: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, cursor: 'pointer' },
  title: { flexGrow: 1, minWidth: 0, height: '40px', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.xl, fontWeight: 600, fontFamily: 'inherit' },
  scrollX: { overflowX: 'auto' },
  er: { minWidth: '540px', display: 'grid', gridTemplateColumns: 'minmax(160px, 2fr) minmax(100px, 1fr) 64px 36px minmax(120px, 1.4fr) 28px', alignItems: 'center', columnGap: space.s2, paddingInline: space.s2 },
  erRow: { minHeight: '36px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  fileBtn: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text4, cursor: 'pointer' },
  fileOn: { backgroundColor: { default: color.warn, ':hover': color.warn }, color: color.onColour },
  waitBtn: { height: '32px', minWidth: 0, paddingInline: space.s2, borderWidth: 0, borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontSize: size.sm, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
});
