// Templates: the agency's workflows, built once and started on any home. Each step names who does it, what it waits
// for, whether it needs a file, and when it's due once it's ready. Starting one copies the steps, so editing a template
// never changes workflows already running.
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useAsk } from '../ui/parts';
import { toast } from '../live';
import { startFlow, saveTpl, archiveTpl } from './store';
import { rows, rowOf, newId, ICONS, type Flow, type Step, type Tpl } from './logic';
import { Wide, u } from './ui';

export function TemplateList({ tpls, onStart, onEdit }: { tpls: Tpl[]; onStart: (t: Tpl) => void; onEdit: (t: Tpl | null) => void }) {
  return <div>
    {tpls.map(t => <div key={t.id} {...stylex.props(u.row, u.e_ready, s.tRow)}>
      <span {...stylex.props(s.icon)}><Icon name={t.icon} px={18} /></span>
      <button {...stylex.props(u.rowBody)} onClick={() => onEdit(t)}><b {...stylex.props(u.rowName)}>{t.name}</b>
        <span {...stylex.props(u.rowSub)}>{t.key === 'task' ? 'One step' : `${t.steps.length} steps · ${rows(t.steps).length} rows`}{t.steps.some(x => x.needs_doc) ? ' · files' : ''}</span></button>
      <span {...stylex.props(s.mini)} aria-hidden="true">{rows(t.steps).map((r, i) => <span key={i} {...stylex.props(s.miniRow)}>{r.map(x => <i key={x.id} {...stylex.props(s.miniB, x.needs_doc && s.miniW)} />)}</span>)}</span>
      {t.key !== 'task' && <button {...stylex.props(u.tile, u.tileBig, s.edit)} aria-label={`Edit ${t.name}`} title="Edit" onClick={() => onEdit(t)}><Icon name="pencil" px={16} /></button>}
      <button {...stylex.props(u.tile, u.tileBig, u.t_ready)} aria-label={`Start ${t.name}`} title="Start" onClick={() => onStart(t)}><Icon name="play" px={16} /></button>
    </div>)}
    <button {...stylex.props(s.newRow)} onClick={() => onEdit(null)}><Icon name="plus" px={16} />New template</button>
  </div>;
}

// the start sheet: pick a template (or come in with one), say which home, see the steps, start
export function StartSheet({ tpls, first, at, onClose, onStarted }: { tpls: Tpl[]; first?: Tpl | null; at?: { address?: string; property_id?: number | null }; onClose: () => void; onStarted: (f: Flow | null) => void }) {
  const [t, setT] = useState<Tpl | null>(first || null), [addr, setAddr] = useState(at?.address || ''), [name, setName] = useState(''), [who, setWho] = useState(''), [doc, setDoc] = useState(false), [busy, setBusy] = useState(false);
  const single = t?.key === 'task';
  const go = async () => { if (!t || busy) return; if (single && !name.trim()) return toast('Say what needs doing');
    setBusy(true); const f = await startFlow(t, { name: single ? name.trim() : '', address: addr.trim(), property_id: at?.property_id ?? null, steps: single ? [{ id: 'a', name: name.trim(), who: who.trim(), waits: [], ...(doc ? { needs_doc: true } : {}) }] : undefined });
    setBusy(false); if (f) toast(`${f.name} started`); onStarted(f); };
  if (!t) return <Wide title="Start a workflow" onClose={onClose}>
    <div {...stylex.props(s.grid)}>{tpls.map(x => <button key={x.id} {...stylex.props(s.tplBtn)} onClick={() => setT(x)}>
      <span {...stylex.props(s.icon)}><Icon name={x.icon} px={18} /></span><span {...stylex.props(s.tplWords)}><b>{x.name}</b><span {...stylex.props(u.rowSub)}>{x.key === 'task' ? 'One step' : `${x.steps.length} steps`}</span></span></button>)}</div>
  </Wide>;
  return <Wide title={t.name} onClose={onClose} foot={<>
    <button {...stylex.props(u.btn)} onClick={() => first ? onClose() : setT(null)}>{first ? 'Cancel' : 'Back'}</button>
    <button {...stylex.props(u.btn, u.btnAcc, u.btnGrow)} disabled={busy || (single && !name.trim())} onClick={go}><Icon name="play" px={16} />{busy ? 'Starting' : 'Start'}</button></>}>
    {single && <><label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Task</span><input {...stylex.props(u.in)} autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="What needs doing" maxLength={120} /></label>
      <div {...stylex.props(s.two)}><label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Who</span><input {...stylex.props(u.in)} value={who} onChange={e => setWho(e.target.value)} placeholder="Anyone" maxLength={40} /></label>
        <button {...stylex.props(s.toggle, doc && s.toggleOn)} aria-pressed={doc} onClick={() => setDoc(!doc)}><span {...stylex.props(s.tTile, doc && s.tTileWarn)}><Icon name="clip" px={16} /></span>Needs a file</button></div></>}
    <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Address</span><input {...stylex.props(u.in)} autoFocus={!single} value={addr} onChange={e => setAddr(e.target.value)} placeholder="12 Example St, Thirroul" maxLength={160} onKeyDown={e => { if (e.key === 'Enter') go(); }} /></label>
    {!single && <Preview steps={t.steps} />}
  </Wide>;
}

// the steps laid out in their rows, as they'll start
function Preview({ steps }: { steps: Step[] }) {
  return <div {...stylex.props(s.prev)}>{rows(steps).map((r, i) => <div key={i} {...stylex.props(s.pRow)}><span {...stylex.props(s.pN)}>{i + 1}</span>
    <div {...stylex.props(s.pSteps)}>{r.map(x => <div key={x.id} {...stylex.props(s.pStep, i === 0 ? s.pReady : null, x.needs_doc && s.pWarn)}>
      <b {...stylex.props(s.pName)}>{x.name}</b><span {...stylex.props(s.pSub)}>{[x.who, x.needs_doc ? 'needs a file' : '', x.due_days ? `due in ${x.due_days} day${x.due_days > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')}</span></div>)}</div></div>)}</div>;
}

// build or change a template: steps in order, each with who, what it waits for, needs a file and due within
export function TemplateEditor({ t, onClose }: { t: Tpl | null; onClose: () => void }) {
  const [name, setName] = useState(t?.name || ''), [icon, setIcon] = useState(t?.icon || 'check'), [busy, setBusy] = useState(false), [askNode, ask] = useAsk();
  const [steps, setStepsS] = useState<Step[]>(t?.steps.map(x => ({ ...x, waits: [...(x.waits || [])] })) || [{ id: 'a', name: '', who: '', waits: [] }]);
  const rowN = rowOf(steps.filter(x => x.name.trim() || true));
  const set = (id: string, p: Partial<Step>) => setStepsS(steps.map(x => x.id === id ? { ...x, ...p } : x));
  const add = () => { const rs = rows(steps), last = rs[rs.length - 1] || []; setStepsS([...steps, { id: newId(steps), name: '', who: '', waits: last.map(x => x.id) }]); };
  const del = (id: string) => { const gone = steps.find(x => x.id === id)!; setStepsS(steps.filter(x => x.id !== id).map(x => ({ ...x, waits: (x.waits || []).includes(id) ? [...new Set([...(x.waits || []).filter(w => w !== id), ...(gone.waits || [])])] : x.waits }))); };
  // a step can wait on any step that doesn't already wait on it
  const later = (id: string) => { const out = new Set<string>(); const walk = (k: string) => { for (const y of steps) if ((y.waits || []).includes(k) && !out.has(y.id)) { out.add(y.id); walk(y.id); } }; walk(id); return out; };
  const save = async () => { const clean = steps.filter(x => x.name.trim()).map(x => ({ ...x, name: x.name.trim(), who: (x.who || '').trim() }));
    if (!name.trim() || !clean.length) return toast('Give it a name and at least one step');
    setBusy(true); const r = await saveTpl({ id: t?.id, key: t?.key, name: name.trim(), icon, steps: clean }); setBusy(false); if (r) { toast('Template saved'); onClose(); } };
  const remove = async () => { if (!t || !await ask(`Remove the ${t.name} template? Workflows already running keep going.`, 'Remove')) return; archiveTpl(t); onClose(); toast('Template removed', { label: 'Undo', run: () => archiveTpl(t, true) }); };
  return <Wide title={t ? 'Edit template' : 'New template'} onClose={onClose} foot={<>
    {t && <button {...stylex.props(u.btn, u.btnBad)} onClick={remove}><Icon name="bin" px={16} />Remove</button>}
    <button {...stylex.props(u.btn)} onClick={onClose}>Cancel</button>
    <button {...stylex.props(u.btn, u.btnAcc, u.btnGrow)} disabled={busy} onClick={save}>{busy ? 'Saving' : 'Save'}</button></>}>
    <div {...stylex.props(s.topRow)}>
      <label {...stylex.props(u.field, s.grow)}><span {...stylex.props(u.lab)}>Name</span><input {...stylex.props(u.in)} autoFocus={!t} value={name} onChange={e => setName(e.target.value)} placeholder="Open home" maxLength={80} /></label>
      <div {...stylex.props(s.icons)} role="radiogroup" aria-label="Icon">{ICONS.map(i => <button key={i} role="radio" aria-checked={icon === i} aria-label={i} {...stylex.props(s.iconPick, icon === i && s.iconOn)} onClick={() => setIcon(i)}><Icon name={i} px={16} /></button>)}</div>
    </div>
    {steps.map((x, k) => { const bad = later(x.id); return <div key={x.id} {...stylex.props(s.ed)}>
      <span {...stylex.props(s.edN)} title="Row">{rowN.get(x.id)}</span>
      <div {...stylex.props(s.edMain)}>
        <div {...stylex.props(s.edTop)}>
          <input {...stylex.props(u.in, s.edName)} value={x.name} placeholder={`Step ${k + 1}`} aria-label={`Step ${k + 1} name`} maxLength={120} autoFocus={!x.name && k > 0} onChange={e => set(x.id, { name: e.target.value })} />
          <input {...stylex.props(u.in, s.edWho)} value={x.who || ''} placeholder="Who" aria-label="Who does it" maxLength={40} onChange={e => set(x.id, { who: e.target.value })} />
          <input {...stylex.props(u.in, s.edDue)} value={x.due_days ? String(x.due_days) : ''} placeholder="Days" aria-label="Due within days" title="Due within so many days of being ready" inputMode="numeric" onChange={e => set(x.id, { due_days: Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || undefined })} />
          <button {...stylex.props(s.sq, x.needs_doc && s.sqWarn)} aria-pressed={!!x.needs_doc} aria-label="Needs a file" title="Needs a file" onClick={() => set(x.id, { needs_doc: !x.needs_doc || undefined })}><Icon name="clip" px={16} /></button>
          <button {...stylex.props(s.sq, s.sqBad)} aria-label={`Delete step ${k + 1}`} title="Delete step" disabled={steps.length < 2} onClick={() => del(x.id)}><Icon name="bin" px={16} /></button>
        </div>
        {k > 0 && <div {...stylex.props(s.waits)}><span {...stylex.props(s.wLab)}>Waits for</span>{steps.slice(0, k).filter(y => !bad.has(y.id)).map(y => { const on = (x.waits || []).includes(y.id);
          return <button key={y.id} {...stylex.props(s.chip, on && s.chipOn)} aria-pressed={on} onClick={() => set(x.id, { waits: on ? (x.waits || []).filter(w => w !== y.id) : [...(x.waits || []), y.id] })}>{y.name.trim() || 'Step ' + (steps.indexOf(y) + 1)}</button>; })}</div>}
      </div></div>; })}
    <button {...stylex.props(s.newRow)} onClick={add}><Icon name="plus" px={16} />Add a step</button>
    <Preview steps={steps.filter(x => x.name.trim())} />
    {askNode}
  </Wide>;
}

const s = stylex.create({
  tRow: { minHeight: '64px' },
  icon: { width: '40px', height: '40px', display: 'grid', placeItems: 'center', alignSelf: 'center', marginLeft: space.s4, flexShrink: 0, backgroundColor: color.accent, color: color.onColour },
  mini: { display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px', paddingInline: space.s4, width: '120px', flexShrink: 0 },
  miniRow: { display: 'flex', gap: '2px' }, miniB: { width: '10px', height: '6px', display: 'block', backgroundColor: color.text4 }, miniW: { backgroundColor: color.warn },
  edit: { backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1 },
  newRow: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, width: '100%', height: '48px', marginTop: '2px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '2px' },
  tplBtn: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '72px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer' },
  tplWords: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  two: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  toggle: { display: 'flex', alignItems: 'center', gap: space.s3, paddingInline: space.s4, minHeight: '68px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' },
  toggleOn: { color: color.warnText },
  tTile: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', backgroundColor: color.raised2, color: color.text3 }, tTileWarn: { backgroundColor: color.warn, color: color.onColour },
  prev: { display: 'flex', flexDirection: 'column', gap: '2px', paddingTop: space.s3 },
  pRow: { display: 'flex', gap: '2px' },
  pN: { width: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.text3, fontWeight: 700 },
  pSteps: { flexGrow: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '2px' },
  pStep: { display: 'flex', flexDirection: 'column', gap: '2px', padding: space.s3, backgroundColor: color.surface, boxShadow: `inset 4px 0 0 ${color.raised2}` },
  pReady: { boxShadow: `inset 4px 0 0 ${color.accent}` }, pWarn: { boxShadow: `inset 4px 0 0 ${color.warn}` },
  pName: { fontSize: size.sm }, pSub: { fontSize: size.xs, color: color.text3 },
  topRow: { display: 'flex', gap: '2px', alignItems: 'stretch' }, grow: { flexGrow: 1 },
  icons: { display: 'grid', gridTemplateColumns: 'repeat(6, 36px)', gap: '2px', padding: space.s2, backgroundColor: color.surface, alignContent: 'center' },
  iconPick: { width: '36px', height: '32px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text2, cursor: 'pointer' },
  iconOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  ed: { display: 'flex', gap: '2px' },
  edN: { width: '36px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.surface, color: color.text3, fontWeight: 700 },
  edMain: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' },
  edTop: { display: 'flex', gap: '2px' },
  edName: { flexGrow: 1 }, edWho: { width: '140px', flexShrink: 0 }, edDue: { width: '72px', flexShrink: 0 },
  sq: { width: '44px', height: '44px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover, ':disabled': color.raised }, color: color.text2, cursor: 'pointer' },
  sqWarn: { backgroundColor: { default: color.warn, ':hover': color.warn }, color: color.onColour }, sqBad: { color: color.badText },
  waits: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px', padding: space.s2, backgroundColor: color.surface },
  wLab: { fontSize: size.xs, color: color.text3, paddingInline: space.s3 },
  chip: { height: '30px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text2, fontSize: size.xs, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', maxWidth: '220px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  chipOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
