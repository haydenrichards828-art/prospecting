// One step: what state it's in and what it waits for, who does it, a note, its files, then the buttons for what can
// happen next. Edit changes the step itself (name, what it waits for, needs a file, due within) for this workflow only.
import * as stylex from '@stylexjs/stylex';
import { useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { stepAct, setSteps, addFile, removeFile, openFile, B } from './store';
import { look, finished, dueText, overdue, rowOf, people, when, type Flow, type Step } from './logic';
import { Wide, LOOK, u } from './ui';

export function StepSheet({ f, x, onClose }: { f: Flow; x: Step; onClose: () => void }) {
  const lk = look(x, f.steps), late = overdue(x, f.steps), [who, setWho] = useState(x.who || ''), [note, setNote] = useState(x.note || ''), [reason, setReason] = useState('');
  const [mode, setMode] = useState<'main' | 'stuck' | 'edit'>('main'), pick = useRef<HTMLInputElement>(null);
  const [nm, setNm] = useState(x.name), [waits, setWaits] = useState<string[]>(x.waits || []), [doc, setDoc] = useState(!!x.needs_doc), [due, setDue] = useState(x.due_days ? String(x.due_days) : '');
  const waitingOn = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(y => y && !finished(y)) as Step[];
  const names = people(B.flows).map(p => p.who), rowN = rowOf(f.steps);
  // steps this one could wait for: any step that doesn't already wait on this one (no loops)
  const after = new Set<string>(); const walk = (id: string) => { for (const y of f.steps) if ((y.waits || []).includes(id) && !after.has(y.id)) { after.add(y.id); walk(y.id); } }; walk(x.id);
  const can = f.steps.filter(y => y.id !== x.id && !after.has(y.id));
  const keep = () => ({ ...(who.trim() !== (x.who || '') ? { who: who.trim() } : {}), ...(note.trim() !== (x.note || '') ? { note: note.trim() } : {}) });
  const go = (state?: string) => { const ch = { ...keep(), ...(state ? { state } : {}), ...(state === 'stuck' ? { reason: reason.trim() } : {}) }; if (Object.keys(ch).length) stepAct(f, x.id, ch); onClose(); };
  const saveEdit = () => { const n = nm.trim(); if (!n) return; const d = Number(due);
    setSteps(f, f.steps.map(y => y.id === x.id ? { ...y, name: n, waits, needs_doc: doc || undefined, due_days: d > 0 ? Math.round(d) : undefined } : y)); onClose(); };
  const delStep = () => { setSteps(f, f.steps.filter(y => y.id !== x.id).map(y => ({ ...y, waits: (y.waits || []).filter(w => w !== x.id).concat((y.waits || []).includes(x.id) ? (x.waits || []) : []) }))); onClose(); };

  if (mode === 'edit') return <Wide title="Edit step" onClose={onClose} foot={<>
    <button {...stylex.props(u.btn, u.btnBad)} disabled={f.steps.length < 2} onClick={delStep}><Icon name="bin" px={16} />Delete step</button>
    <button {...stylex.props(u.btn)} onClick={() => setMode('main')}>Cancel</button>
    <button {...stylex.props(u.btn, u.btnAcc, u.btnGrow)} disabled={!nm.trim()} onClick={saveEdit}>Save</button></>}>
    <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Step</span><input {...stylex.props(u.in)} autoFocus value={nm} maxLength={120} onChange={e => setNm(e.target.value)} /></label>
    <div {...stylex.props(s.two)}>
      <button {...stylex.props(s.toggle, doc && s.toggleOn)} aria-pressed={doc} onClick={() => setDoc(!doc)}><span {...stylex.props(s.tTile, doc && s.tTileWarn)}><Icon name="clip" px={16} /></span>Needs a file</button>
      <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Due within (days)</span><input {...stylex.props(u.in)} inputMode="numeric" value={due} placeholder="No due date" onChange={e => setDue(e.target.value.replace(/\D/g, '').slice(0, 3))} /></label></div>
    <div {...stylex.props(s.secT)}>Waits for</div>
    <div {...stylex.props(s.chips)}>{can.map(y => { const on = waits.includes(y.id);
      return <button key={y.id} {...stylex.props(s.chip, on && s.chipOn)} aria-pressed={on} onClick={() => setWaits(on ? waits.filter(w => w !== y.id) : [...waits, y.id])}>
        <span {...stylex.props(s.chipN)}>{rowN.get(y.id)}</span>{y.name}</button>; })}
      {!can.length && <span {...stylex.props(s.none)}>No other steps</span>}</div>
  </Wide>;

  const files = x.files || [];
  return <Wide title={x.name} onClose={onClose} foot={mode === 'stuck' ? <>
      <button {...stylex.props(u.btn)} onClick={() => setMode('main')}>Cancel</button>
      <button {...stylex.props(u.btn, u.btnBad, u.btnGrow)} onClick={() => go('stuck')}><Icon name="warn" px={16} />Mark stuck</button></>
    : <>
      <button {...stylex.props(u.btn)} onClick={() => setMode('edit')}><Icon name="pencil" px={16} />Edit</button>
      {(lk === 'ready' || lk === 'needsfile') && <><button {...stylex.props(u.btn, u.btnBad)} onClick={() => setMode('stuck')}><Icon name="warn" px={16} />Stuck</button>
        <button {...stylex.props(u.btn)} onClick={() => go('skipped')}><Icon name="skip" px={16} />Skip</button>
        {lk === 'needsfile' ? <button {...stylex.props(u.btn, u.btnWarn, u.btnGrow)} onClick={() => pick.current?.click()}><Icon name="clip" px={16} />Attach the file</button>
          : <button {...stylex.props(u.btn, u.btnWin, u.btnGrow)} onClick={() => go('done')}><Icon name="check" px={16} />Done</button>}</>}
      {lk === 'stuck' && <><button {...stylex.props(u.btn)} onClick={() => go('open')}>Not stuck</button>
        <button {...stylex.props(u.btn, u.btnWin, u.btnGrow)} disabled={!!x.needs_doc && !files.length} onClick={() => go('done')}><Icon name="check" px={16} />Done</button></>}
      {(lk === 'done' || lk === 'skipped') && <button {...stylex.props(u.btn, u.btnGrow)} onClick={() => go('open')}><Icon name="back" px={16} />Reopen</button>}
      {lk === 'waiting' && <button {...stylex.props(u.btn, u.btnAcc, u.btnGrow)} onClick={() => go()}>Save</button>}
    </>}>
    <div {...stylex.props(s.state, s[('st_' + (late ? 'late' : lk)) as 'st_done'])}>
      <b>{late ? 'Overdue' : LOOK[lk]}</b>
      <span>{lk === 'stuck' ? x.reason : lk === 'waiting' ? 'Waits for ' + waitingOn.map(w => w.name).join(', ') : lk === 'done' ? when(x.done_at) : dueText(x)}</span></div>
    {mode === 'stuck' ? <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>What's holding it up</span>
      <input {...stylex.props(u.in)} autoFocus value={reason} maxLength={200} onChange={e => setReason(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') go('stuck'); }} /></label>
    : <>
      <div {...stylex.props(s.two)}>
        <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Who</span>
          <input {...stylex.props(u.in)} list="wf-people" value={who} onChange={e => setWho(e.target.value)} onBlur={() => { if (who.trim() !== (x.who || '')) stepAct(f, x.id, { who: who.trim() }); }} placeholder="Anyone" maxLength={40} />
          <datalist id="wf-people">{names.map(n => <option key={n} value={n} />)}</datalist></label>
        <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Note</span>
          <input {...stylex.props(u.in)} value={note} onChange={e => setNote(e.target.value)} onBlur={() => { if (note.trim() !== (x.note || '')) stepAct(f, x.id, { note: note.trim() }); }} placeholder="Add a note" maxLength={500} /></label></div>
      <div {...stylex.props(s.secT)}>Files{x.needs_doc && <span {...stylex.props(s.need)}>needed to finish</span>}</div>
      {files.map(fl => <div key={fl.path} {...stylex.props(u.row, u.e_ready)}>
        <button {...stylex.props(u.rowBody)} onClick={() => openFile(fl)}><b {...stylex.props(u.rowName)}>{fl.name}</b><span {...stylex.props(u.rowSub)}>{when(fl.at)}</span></button>
        <button {...stylex.props(u.tile, s.binTile)} aria-label={`Remove ${fl.name}`} onClick={() => removeFile(f, x.id, fl)}><Icon name="bin" px={16} /></button></div>)}
      <button {...stylex.props(s.addFile)} onClick={() => pick.current?.click()}><Icon name="clip" px={16} />Add a file</button>
    </>}
    <input ref={pick} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={e => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) addFile(f, x.id, fl); }} />
  </Wide>;
}

const s = stylex.create({
  state: { display: 'flex', flexDirection: 'column', gap: '2px', paddingInline: space.s5, paddingBlock: space.s4, color: color.onColour, fontSize: size.sm },
  st_done: { backgroundColor: color.win }, st_skipped: { backgroundColor: color.raised2, color: color.text1 }, st_stuck: { backgroundColor: color.bad }, st_late: { backgroundColor: color.bad },
  st_ready: { backgroundColor: color.accent }, st_needsfile: { backgroundColor: color.warn }, st_waiting: { backgroundColor: color.raised2, color: color.text1 },
  two: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  secT: { display: 'flex', alignItems: 'center', gap: space.s3, height: '36px', paddingInline: space.s5, backgroundColor: color.surface, color: color.text3, fontSize: size.sm, fontWeight: 700 },
  need: { color: color.warnText, fontWeight: 400 },
  binTile: { width: '56px', backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.badText },
  addFile: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, height: '44px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontWeight: 700, fontFamily: 'inherit', fontSize: size.sm, cursor: 'pointer' },
  toggle: { display: 'flex', alignItems: 'center', gap: space.s3, paddingInline: space.s4, minHeight: '68px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left' },
  toggleOn: { color: color.warnText },
  tTile: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', backgroundColor: color.raised2, color: color.text3 },
  tTileWarn: { backgroundColor: color.warn, color: color.onColour },
  chips: { display: 'flex', flexWrap: 'wrap', gap: '2px', padding: space.s3, backgroundColor: color.surface },
  chip: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '36px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer' },
  chipOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  chipN: { fontSize: size.xs, fontWeight: 700, opacity: 0.7 },
  none: { color: color.text3, fontSize: size.sm, padding: space.s3 },
});
