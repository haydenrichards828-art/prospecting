// One step, open beside the line (Hayden's pick, 13 Dec: the step you pick stays open on the right; on a phone it
// opens over the line). Top to bottom: where it sits, its circle and name, the person and date, what to do next,
// what it waits for and what follows, its checklist, files, note and activity. Everything changes in place.
// In a template only the parts a template has are shown, and edits wait for Save.
import * as stylex from '@stylexjs/stylex';
import { useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { toast } from '../live';
import { stepAct, addFile, removeFile, openFile, B } from './store';
import { look, finished, overdue, people, when, rows, stageName, type Flow, type Step, type Check } from './logic';
import { Side, Pop, Avatar, CircleButton, NameChip, CalTile, stepCal, tapStep, LOOK, u } from './ui';
import { ActLine } from './Line';
import { StageDots } from './FlowView';
import { useEd } from './ed';

export function StepPanel({ f, x, onClose, onOpenFlow, stuckNow, inline, focus }: { f: Flow; x: Step; onClose: () => void; onOpenFlow?: () => void; stuckNow?: boolean; inline?: boolean; focus?: boolean }) {
  const ed = useEd(), lk = look(x, f.steps), late = overdue(x, f.steps), pick = useRef<HTMLInputElement>(null), dateIn = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<{ at: HTMLElement; kind: 'who' | 'waits' } | null>(null), [stuck, setStuck] = useState(!!stuckNow), [reason, setReason] = useState('');
  const [name, setName] = useState(x.name), [note, setNote] = useState(x.note || ''), [who, setWho] = useState(''), [due, setDue] = useState(x.due_days ? String(x.due_days) : ''), [chk, setChk] = useState('');
  const edit = (p: Partial<Step>) => ed.save(f, f.steps.map(y => y.id === x.id ? { ...y, ...p } : y));
  const setWhoTo = (v: string) => ed.tpl ? edit({ who: v }) : stepAct(f, x.id, { who: v });
  const waits = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(Boolean) as Step[], unlocks = f.steps.filter(y => (y.waits || []).includes(x.id));
  const after = new Set<string>(); const walk = (id: string) => { for (const y of f.steps) if ((y.waits || []).includes(id) && !after.has(y.id)) { after.add(y.id); walk(y.id); } }; walk(x.id);
  const can = f.steps.filter(y => y.id !== x.id && !after.has(y.id));
  const names = [...new Set([...people(B.flows).map(p => p.who), 'Agent', 'Associate'])];
  const rs = rows(f.steps), si = rs.findIndex(r => r.some(y => y.id === x.id));
  const checks = x.checks || [], setChecks = (c: Check[]) => edit({ checks: c.length ? c : undefined });
  const del = () => { if (f.steps.length < 2) return toast(ed.tpl ? 'A template needs at least one step' : 'A workflow needs at least one step');
    ed.save(f, f.steps.filter(y => y.id !== x.id).map(y => ({ ...y, waits: (y.waits || []).includes(x.id) ? [...new Set([...(y.waits || []).filter(w => w !== x.id), ...(x.waits || [])])] : y.waits }))); onClose(); toast('Step deleted'); };
  const next = lk === 'done' || lk === 'skipped' ? 'Reopen' : lk === 'doing' ? 'Done' : lk === 'stuck' ? 'Carry on' : 'Start';
  const acts = (f.activity || []).filter(a => a.step === x.name).reverse().slice(0, 8);
  const head = <div {...stylex.props(s.head)}>
    {!inline && <><button {...stylex.props(s.crumb)} onClick={onOpenFlow} disabled={!onOpenFlow}><Icon name={f.icon} px={14} /><span {...stylex.props(s.crumbT)}>{f.address || f.name}</span></button><span {...stylex.props(s.sep)}>›</span></>}
    <span {...stylex.props(s.crumbT, s.dim)}>{si >= 0 ? `${stageName(rs[si], si)} · Stage ${si + 1}` : ''}</span>
    <span {...stylex.props(u.grow)} />{!inline && <button {...stylex.props(u.x)} aria-label="Close" onClick={onClose}><Icon name="x" px={16} /></button>}</div>;
  const body = <div {...stylex.props(s.body)}>
    {focus && <FlowCard f={f} si={si} rs={rs} onOpenFlow={onOpenFlow} />}
    <div {...stylex.props(s.titleRow)}>{!ed.tpl && <CircleButton f={f} s={x} px={26} />}
      <input {...stylex.props(s.title)} value={name} maxLength={120} aria-label="Step name" onChange={e => setName(e.target.value)} onBlur={() => { const n = name.trim(); if (n && n !== x.name) edit({ name: n }); else setName(x.name); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} /></div>
    <div {...stylex.props(s.chips)}>
      <NameChip name={x.who} onClick={el => setMenu({ at: el, kind: 'who' })} />
      {(x.needs_date || x.date) && !ed.tpl && <><CalTile d={x.date ? new Date(x.date + 'T12:00:00') : null} tone={lk === 'done' ? 'done' : late ? 'late' : x.date ? 'booked' : undefined} label="BOOK" onClick={() => dateIn.current?.showPicker?.() ?? dateIn.current?.click()} />
        <input ref={dateIn} type="date" {...stylex.props(s.hiddenDate)} value={x.date || ''} aria-label="Date" onChange={e => edit({ date: e.target.value || undefined })} /></>}
      {!(x.needs_date || x.date) && !ed.tpl && stepCal(f, x)}
    </div>
    {lk === 'stuck' && !ed.tpl && <div {...stylex.props(s.stuckBox)}><Icon name="warn" px={14} />{x.reason || 'Stuck'}</div>}
    {lk === 'waiting' && !ed.tpl && <div {...stylex.props(s.banner)}><Icon name="clock" px={14} />Waiting on {waits.filter(w => !finished(w)).map(w => w.name + (w.who ? ' from ' + w.who : '')).join(', ')}</div>}

    <Sec title="Checklist">
      {checks.map(c => <div key={c.id} {...stylex.props(s.chk)}>
        <button {...stylex.props(s.tick, c.done && s.tickOn)} aria-label={c.done ? `Untick ${c.name}` : `Tick ${c.name}`} disabled={ed.tpl} onClick={() => { const nc = checks.map(y => y.id === c.id ? { ...y, done: !y.done || undefined } : y); setChecks(nc);
          if (!ed.tpl && lk !== 'doing' && nc.some(y => y.done) && (lk === 'ready' || lk === 'needsfile')) stepAct(f, x.id, { state: 'doing' }); }}>{c.done && <Icon name="check" px={11} />}</button>
        <span {...stylex.props(s.chkName, c.done && s.dim)}>{c.name}</span>
        <button {...stylex.props(s.relX)} aria-label={`Remove ${c.name}`} onClick={() => setChecks(checks.filter(y => y.id !== c.id))}><Icon name="x" px={11} /></button></div>)}
      <input {...stylex.props(u.ghostIn)} value={chk} maxLength={120} placeholder="Add an item, then Enter" aria-label="Add a checklist item" onChange={e => setChk(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && chk.trim()) { setChecks([...checks, { id: 'c' + Date.now().toString(36), name: chk.trim() }]); setChk(''); } }} />
    </Sec>

    {!ed.tpl && <Sec title="Files" add={() => pick.current?.click()}>
      {(x.files || []).map(fl => <div key={fl.path} {...stylex.props(s.file)}><Icon name="clip" px={14} /><button {...stylex.props(s.fileName)} onClick={() => openFile(fl)}>{fl.name}</button><span {...stylex.props(s.dim)}>{when(fl.at)}</span>
        <button {...stylex.props(s.relX)} aria-label={`Remove ${fl.name}`} onClick={() => removeFile(f, x.id, fl)}><Icon name="x" px={11} /></button></div>)}
      {!(x.files || []).length && <span {...stylex.props(s.none)}>{x.needs_doc ? 'Attach the file to finish' : 'No files'}</span>}
      <input ref={pick} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={e => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) addFile(f, x.id, fl); }} /></Sec>}

    <textarea {...stylex.props(s.note)} value={note} rows={2} maxLength={500} placeholder="Add a note" aria-label="Note" onChange={e => setNote(e.target.value)} onBlur={() => { if (note.trim() !== (x.note || '')) ed.tpl ? edit({ note: note.trim() || undefined }) : stepAct(f, x.id, { note: note.trim() }); }} />
    {!ed.tpl && acts.length > 0 && <Sec title="Activity"><ActLine acts={acts} step /></Sec>}
    <details {...stylex.props(s.details)} open={ed.tpl || undefined}><summary {...stylex.props(s.sum)}>Details</summary><div {...stylex.props(s.detBody)}>
    <div {...stylex.props(s.kv)}>
      <span {...stylex.props(s.k)}>Waits for</span>
      <div {...stylex.props(s.vals)}>{waits.map(w => <span key={w.id} {...stylex.props(s.rel)}>{!ed.tpl && finished(w) && <Icon name="check" px={12} />}{w.name}<button {...stylex.props(s.relX)} aria-label={`Stop waiting for ${w.name}`} onClick={() => edit({ waits: (x.waits || []).filter(i => i !== w.id) })}><Icon name="x" px={11} /></button></span>)}
        {can.length > 0 && <button {...stylex.props(s.addLink)} onClick={e => setMenu({ at: e.currentTarget, kind: 'waits' })}>{waits.length ? '+' : 'Nothing · add'}</button>}</div>
      <span {...stylex.props(s.k)}>Then</span>
      <div {...stylex.props(s.vals)}>{unlocks.length ? unlocks.map(w => <span key={w.id} {...stylex.props(s.rel)}>{w.name}</span>) : <span {...stylex.props(s.dim)}>The end</span>}</div>
      <span {...stylex.props(s.k)}>Needs</span>
      <div {...stylex.props(s.vals)}>
        <button {...stylex.props(s.tog, x.needs_doc && s.togOn)} aria-pressed={!!x.needs_doc} onClick={() => edit({ needs_doc: !x.needs_doc || undefined })}><Icon name="clip" px={13} />A file</button>
        <button {...stylex.props(s.tog, x.needs_date && s.togOn)} aria-pressed={!!x.needs_date} onClick={() => edit({ needs_date: !x.needs_date || undefined })}><Icon name="cal" px={13} />A date</button></div>
    </div>

    <div {...stylex.props(s.kv)}><span {...stylex.props(s.k)}>Due</span>      <span {...stylex.props(s.dueBox)}><input {...stylex.props(s.days)} inputMode="numeric" value={due} placeholder="–" aria-label="Days to do it once ready" onChange={e => setDue(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={() => { const d = Number(due) || undefined; if (d !== x.due_days) edit({ due_days: d }); }} /><span {...stylex.props(s.dim)}>days once ready</span></span>
    </div>
    <button {...stylex.props(s.del)} onClick={del}><Icon name="bin" px={14} />Delete step</button>
    </div></details>
    {menu?.kind === 'who' && <WhoPop at={menu.at} names={names} cur={x.who} who={who} setWho={setWho} onPick={setWhoTo} onClose={() => setMenu(null)} />}
    {menu?.kind === 'waits' && <Pop keep at={menu.at} items={can.map(y => ({ v: y.id, label: y.name, on: (x.waits || []).includes(y.id) }))}
      onPick={v => { const on = (x.waits || []).includes(v); edit({ waits: on ? (x.waits || []).filter(i => i !== v) : [...(x.waits || []), v] }); }} onClose={() => setMenu(null)} />}
  </div>;
  void LOOK;
  if (focus) return <div {...stylex.props(s.focus)} aria-label={x.name}>{body}</div>;
  if (inline) return <div {...stylex.props(s.inline)} aria-label={x.name}>{head}{body}</div>;
  return <Side label={x.name} onClose={onClose}>{head}{body}</Side>;
}

// where the task sits: the home, the workflow, its stages, and a way into the whole workflow
function FlowCard({ f, si, rs, onOpenFlow }: { f: Flow; si: number; rs: Step[][]; onOpenFlow?: () => void }) {
  if (f.steps.length < 2 && !f.address) return null;
  return <button {...stylex.props(s.fc)} onClick={onOpenFlow} disabled={!onOpenFlow}>
    <span {...stylex.props(s.fcWords)}><b {...stylex.props(s.fcName)}>{f.address || f.name}</b><span {...stylex.props(s.dim, s.fcSub)}>{f.address ? f.name + ' · ' : ''}{si >= 0 && rs.length > 1 ? `${stageName(rs[si], si)}, stage ${si + 1} of ${rs.length}` : ''}</span></span>
    {f.steps.length > 1 && <StageDots f={f} max={200} />}{onOpenFlow && <Icon name="chev" px={16} />}</button>;
}

const Sec = ({ title, add, children }: { title: string; add?: () => void; children: ReactNode }) =>
  <div {...stylex.props(s.sec)}><div {...stylex.props(s.secHead)}><span {...stylex.props(u.lab)}>{title}</span>{add && <button {...stylex.props(u.groupAdd)} aria-label={`Add to ${title}`} onClick={add}><Icon name="plus" px={14} /></button>}</div>{children}</div>;

// who does it: pick from the team list, or type a name
function WhoPop({ at, names, cur, who, setWho, onPick, onClose }: { at: HTMLElement; names: string[]; cur?: string; who: string; setWho: (v: string) => void; onPick: (v: string) => void; onClose: () => void }) {
  const r = at.getBoundingClientRect();
  return <><div {...stylex.props(u.popShade)} onClick={onClose} /><div role="menu" {...stylex.props(u.pop)} style={{ top: r.bottom + 4, left: Math.min(r.left, innerWidth - 268), width: 260 }}>
    <div {...stylex.props(s.whoIn)}><input {...stylex.props(u.in)} autoFocus value={who} placeholder="Type a name" aria-label="Type a name" maxLength={40} onChange={e => setWho(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && who.trim()) { onPick(who.trim()); setWho(''); onClose(); } if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }} /></div>
    {[{ v: '', label: 'Anyone' }, ...names.filter(n => !who || n.toLowerCase().includes(who.toLowerCase())).map(n => ({ v: n, label: n }))].map(x => <button key={x.v || '_'} role="menuitem" {...stylex.props(u.popItem)} onClick={() => { onPick(x.v); onClose(); }}>
      <Avatar name={x.v || undefined} /><span {...stylex.props(u.popLab)}>{x.label}</span>{(cur || '') === x.v && <Icon name="check" px={14} />}</button>)}</div></>;
}

const s = stylex.create({
  focus: { width: '100%', maxWidth: '720px', marginInline: 'auto' },
  details: { borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, paddingTop: space.s2 },
  sum: { cursor: 'pointer', fontSize: size.sm, fontWeight: 600, color: color.text3, paddingBlock: space.s2 },
  detBody: { display: 'flex', flexDirection: 'column', gap: space.s3, paddingTop: space.s2 },
  fc: { display: 'flex', alignItems: 'center', gap: space.s4, padding: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', minWidth: 0 },
  fcWords: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexShrink: 1 }, fcName: { fontSize: size.md, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, fcSub: { fontSize: size.xs, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  inline: { display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%', minWidth: 0 },
  head: { display: 'flex', alignItems: 'center', gap: space.s2, minHeight: '40px', paddingInline: space.s5, paddingTop: space.s3, flexShrink: 0, minWidth: 0 },
  crumb: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontFamily: 'inherit', fontSize: size.sm, cursor: 'pointer', minWidth: 0 },
  crumbT: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: size.sm }, sep: { color: color.text4 },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: space.s4, paddingInline: space.s5, paddingBottom: space.s5, paddingTop: space.s2 },
  titleRow: { display: 'flex', alignItems: 'center', gap: space.s2 },
  title: { flexGrow: 1, minWidth: 0, borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.xl, fontWeight: 700, fontFamily: 'inherit', padding: 0 },
  chips: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: space.s3, position: 'relative' },
  hiddenDate: { position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none' },
  dueBox: { display: 'inline-flex', alignItems: 'center', gap: space.s2, fontSize: size.xs },
  days: { width: '36px', height: '24px', paddingInline: space.s1, borderWidth: 0, outline: 'none', backgroundColor: { default: color.raised, ':focus': color.raised2 }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', textAlign: 'center' },
  acts: { display: 'flex', gap: '2px' },
  act: { flexGrow: 1, flexBasis: 0, height: '40px', borderWidth: 0, fontSize: size.sm, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', color: color.onColour },
  actGo: { backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 } }, actDone: { backgroundColor: color.done, flexGrow: 2 },
  actGrey: { backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1 }, actBad: { color: color.badText },
  stuckBox: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface, boxShadow: `inset 4px 0 0 ${color.late}`, paddingLeft: space.s5, color: color.badText, fontSize: size.sm, fontWeight: 600 },
  row2: { display: 'flex', gap: space.s2 },
  banner: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface, color: color.text2, fontSize: size.sm },
  kv: { display: 'grid', gridTemplateColumns: '80px minmax(0, 1fr)', alignItems: 'center', rowGap: space.s2, columnGap: space.s3 },
  k: { fontSize: size.sm, color: color.text3 },
  vals: { display: 'flex', flexWrap: 'wrap', gap: space.s2, alignItems: 'center', minWidth: 0 },
  rel: { display: 'inline-flex', alignItems: 'center', gap: space.s1, minHeight: '26px', paddingInline: space.s2, backgroundColor: color.raised, fontSize: size.sm, maxWidth: '100%' },
  relX: { width: '20px', height: '20px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text3, cursor: 'pointer', flexShrink: 0 },
  addLink: { height: '26px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  tog: { display: 'inline-flex', alignItems: 'center', gap: space.s1, height: '28px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  togOn: { backgroundColor: { default: color.warn, ':hover': color.warn }, color: color.onColour },
  sec: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  secHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '26px' },
  chk: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '32px' },
  tick: { width: '18px', height: '18px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: '50%', padding: 0, backgroundColor: 'transparent', boxShadow: `inset 0 0 0 2px ${color.text4}`, color: color.onColour, cursor: 'pointer' },
  tickOn: { backgroundColor: color.done, boxShadow: 'none' },
  chkName: { flexGrow: 1, minWidth: 0, fontSize: size.sm },
  file: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '36px', borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, fontSize: size.sm },
  fileName: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontWeight: 600, fontSize: size.sm, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  none: { fontSize: size.sm, color: color.text3, paddingBlock: space.s2 },
  note: { borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.accent}`, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', paddingBlock: space.s3, paddingLeft: space.s4, paddingRight: space.s3, resize: 'none', lineHeight: 1.5 },
  del: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.badText, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer' },
  dim: { color: color.text3 },
  whoIn: { padding: space.s2 },
});
