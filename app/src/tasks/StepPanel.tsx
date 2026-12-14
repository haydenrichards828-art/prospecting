// One step, open beside the line (Hayden's pick, 13 Dec: the step you pick stays open on the right; on a phone it
// opens over the line). Top to bottom: where it sits, its circle and name, the person and date, what to do next,
// what it waits for and what follows, its checklist, files, note and activity. Everything changes in place.
// In a template only the parts a template has are shown, and edits wait for Save.
import * as stylex from '@stylexjs/stylex';
import { useState, type ReactNode } from 'react';
import { color, size, space, motion } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { mo, place } from '../ui/motion';
import { toast } from '../live';
import { stepAct, B } from './store';
import { StepFiles } from './Files';
import { look, finished, overdue, people, rows, stageName, dateOf, type Flow, type Step, type Check } from './logic';
import { Side, Pop, Avatar, CircleButton, NameChip, CalTile, stepCal, tapStep, LOOK, WhenPick, StepWhen, u } from './ui';
import { ActLine } from './Line';
import { StageDots } from './FlowView';
import { useEd } from './ed';

export function StepPanel({ f, x, onClose, onOpenFlow, stuckNow, inline, focus, onFull }: { f: Flow; x: Step; onClose: () => void; onOpenFlow?: () => void; stuckNow?: boolean; inline?: boolean; focus?: boolean; onFull?: () => void }) {
  const ed = useEd(), lk = look(x, f.steps), late = overdue(x, f.steps);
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
    const was = f.steps; ed.save(f, f.steps.filter(y => y.id !== x.id).map(y => ({ ...y, waits: (y.waits || []).includes(x.id) ? [...new Set([...(y.waits || []).filter(w => w !== x.id), ...(x.waits || [])])] : y.waits }))); onClose();
    toast('Step deleted', { label: 'Undo', run: () => { const now = ed.tpl ? f : B.flows.find(y => y.id === f.id) || f; ed.save(now, was); } }); };
  const next = lk === 'done' || lk === 'skipped' ? 'Reopen' : lk === 'doing' ? 'Done' : lk === 'stuck' ? 'Carry on' : 'Start';
  const acts = (f.activity || []).filter(a => a.step === x.name).reverse().slice(0, 8);
  const head = <div {...stylex.props(s.head)}>
    {!inline && <><button {...stylex.props(s.crumb)} onClick={onOpenFlow} disabled={!onOpenFlow}><Icon name={f.icon} px={14} /><span {...stylex.props(s.crumbT)}>{f.address || f.name}</span></button><span {...stylex.props(s.sep)}>›</span></>}
    <span {...stylex.props(s.crumbT, s.dim)}>{si >= 0 ? (rs[si].some(y => y.stage) ? `${stageName(rs[si], si)} · Stage ${si + 1}` : `Stage ${si + 1}`) : ''}</span>
    <span {...stylex.props(u.grow)} />{onFull && <button {...stylex.props(u.x)} aria-label="Full screen" data-tip="Full screen" onClick={onFull}><Icon name="grow" px={15} /></button>}
    {/* HAY-115: the close sits beside full screen in the side column too, not only in the pop over */}
    <button {...stylex.props(u.x)} aria-label="Close" data-tip="Close" onClick={onClose}><Icon name="x" px={16} /></button></div>;
  const body = <div {...stylex.props(s.body)}>
    {focus && <FlowCard f={f} si={si} rs={rs} onOpenFlow={onOpenFlow} />}
    <div {...stylex.props(s.titleRow)}>{!ed.tpl && <CircleButton f={f} s={x} px={24} />}
      <textarea {...stylex.props(s.title)} rows={1} ref={el => { if (el) { el.style.height = "auto"; el.style.height = el.scrollHeight + "px"; } }} value={name} maxLength={120} aria-label="Step name" onChange={e => setName(e.target.value)} onBlur={() => { const n = name.trim(); if (n && n !== x.name) edit({ name: n }); else setName(x.name); }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur(); } }} onInput={e => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }} /></div>
    <div {...stylex.props(s.chips)}>
      <NameChip name={x.who} onClick={el => setMenu({ at: el, kind: 'who' })} />
      {!ed.tpl && <StepWhen f={f} s={x} onPick={v => edit({ date: v })} />}
    </div>
    {lk === 'stuck' && !ed.tpl && <div {...stylex.props(s.stuckBox)}><Icon name="warn" px={14} />{x.reason || 'Urgent'}</div>}
    {lk === 'waiting' && !ed.tpl && si > 0 && <div {...stylex.props(s.banner)}><Icon name="clock" px={14} />Starts when {stageName(rs[si - 1], si - 1)} is done</div>}

    {/* 14 Dec: the checklist as one tidy list: progress beside the title, square ticks that go green, done items
        crossed out, remove only shows strongly on hover, and the add row lines up with the items under a plus. */}
    <div {...stylex.props(s.sec)}>
      <div {...stylex.props(s.secHead)}><span {...stylex.props(u.lab)}>Checklist</span>
        {checks.length > 0 && <span {...stylex.props(s.prog)}><span {...stylex.props(s.progBar)}><i {...stylex.props(s.progFill)} style={{ width: `${Math.round(100 * checks.filter(c => c.done).length / checks.length)}%` }} /></span>
          <span {...stylex.props(s.progN, checks.every(c => c.done) && s.progAll)}>{checks.filter(c => c.done).length}/{checks.length}</span></span>}</div>
      <div {...stylex.props(s.chkList)}>
        {checks.map(c => <div key={c.id} {...stylex.props(s.chk)}>
          <button {...stylex.props(s.tick, c.done && s.tickOn)} aria-label={c.done ? `Untick ${c.name}` : `Tick ${c.name}`} disabled={ed.tpl} onClick={() => { const nc = checks.map(y => y.id === c.id ? { ...y, done: !y.done || undefined } : y); setChecks(nc);
            if (!ed.tpl && lk !== 'doing' && nc.some(y => y.done) && (lk === 'ready' || lk === 'needsfile')) stepAct(f, x.id, { state: 'doing' }); }}>{c.done && <Icon name="check" px={14} />}</button>
          <span {...stylex.props(s.chkName, c.done && s.chkDone)}>{c.name}</span>
          <button {...stylex.props(s.relX, s.chkX)} aria-label={`Remove ${c.name}`} onClick={() => setChecks(checks.filter(y => y.id !== c.id))}><Icon name="x" px={14} /></button></div>)}
        <label {...stylex.props(s.chk, s.addRow)}><span {...stylex.props(s.addPlus)}><Icon name="plus" px={14} /></span>
          <input {...stylex.props(s.addIn)} value={chk} maxLength={120} placeholder="Add an item" aria-label="Add a checklist item" onChange={e => setChk(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && chk.trim()) { setChecks([...checks, { id: 'c' + Date.now().toString(36), name: chk.trim() }]); setChk(''); } }} /></label>
      </div>
    </div>

    {!ed.tpl && <StepFiles f={f} x={x} />}

    <div {...stylex.props(s.sec)}><div {...stylex.props(s.secHead)}><span {...stylex.props(u.lab)}>Note</span></div>
    <textarea {...stylex.props(s.note)} value={note} rows={1} maxLength={500} placeholder="Add a note" aria-label="Note" onChange={e => setNote(e.target.value)} onBlur={() => { if (note.trim() !== (x.note || '')) ed.tpl ? edit({ note: note.trim() || undefined }) : stepAct(f, x.id, { note: note.trim() }); }} /></div>
    {!ed.tpl && acts.length > 0 && <Sec title="Activity"><ActLine acts={acts} step /></Sec>}
    <StepDetails x={x} tpl={ed.tpl} edit={edit} due={due} setDue={setDue} onDelete={del} />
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

// Details (HAY-117, Hayden 14 Dec: "make this more functional and higher quality"): flat rows like Files, each a dark
// tile with its icon, a name and its control on the right. Needs a file and Needs a date fill blue with a tick when on;
// Due is a joined minus, days, plus. Closed, the header still shows what is set. Open or shut is kept on this device.
const DKEY = 'p.stepDetails';
function StepDetails({ x, tpl, edit, due, setDue, onDelete }: { x: Step; tpl: boolean; edit: (p: Partial<Step>) => void; due: string; setDue: (v: string) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(() => tpl || localStorage.getItem(DKEY) === '1');
  const flip = () => { const o = !open; setOpen(o); try { localStorage.setItem(DKEY, o ? '1' : '0'); } catch { /* private mode */ } };
  const n = Number(due) || 0, put = (v: number) => { const d = Math.max(0, Math.min(365, v)) || undefined; setDue(d ? String(d) : ''); if (d !== x.due_days) edit({ due_days: d }); };
  const set = [x.needs_doc && 'File', x.needs_date && 'Date', x.due_days && `${x.due_days} ${x.due_days === 1 ? 'day' : 'days'}`].filter(Boolean).join('  ·  ');
  return <div {...stylex.props(s.sec)}>
    <button {...stylex.props(s.dHead)} aria-expanded={open} onClick={flip}><span {...stylex.props(u.lab)}>Details</span>
      {!open && set && <span {...stylex.props(s.dSum)}>{set}</span>}<span {...stylex.props(u.grow)} /><span {...stylex.props(s.chev, open && s.chevOpen)}><Icon name="down" px={14} /></span></button>
    {open && <>
      <Need on={!!x.needs_doc} icon="clip" name="Needs a file" tone={s.tFile} onClick={() => edit({ needs_doc: !x.needs_doc || undefined })} />
      <Need on={!!x.needs_date} icon="cal" name="Needs a date" tone={s.tDate} onClick={() => edit({ needs_date: !x.needs_date || undefined })} />
      <div {...stylex.props(s.dRow)}><span {...stylex.props(s.dTile, s.tDue)}><Icon name="clock" px={14} /></span><span {...stylex.props(s.dName)}>Due after ready</span>
        <span role="group" aria-label="Days to do it once ready" {...stylex.props(s.step)}>
          <button {...stylex.props(s.stepB)} aria-label="One day less" disabled={!n} onClick={() => put(n - 1)}><b {...stylex.props(s.minus)} /></button>
          <label {...stylex.props(s.stepV)}><input {...stylex.props(s.stepIn)} inputMode="numeric" value={due} placeholder="None" aria-label="Days to do it once ready" style={{ width: due ? `${Math.max(1, due.length)}ch` : '4.2ch' }}
            onChange={e => setDue(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={() => put(Number(due) || 0)} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'ArrowUp') { e.preventDefault(); put(n + 1); } if (e.key === 'ArrowDown') { e.preventDefault(); put(n - 1); } }} />
            {!!due && <span {...stylex.props(s.stepU)}>{n === 1 ? 'day' : 'days'}</span>}</label>
          <button {...stylex.props(s.stepB)} aria-label="One day more" disabled={n >= 365} onClick={() => put(n + 1)}><Icon name="plus" px={14} /></button></span></div>
      <button {...stylex.props(s.dRow, s.dBtn, s.dDel)} onClick={onDelete}><span {...stylex.props(s.dTile, s.tDel)}><Icon name="bin" px={14} /></span><span {...stylex.props(s.dName)}>Delete step</span></button>
    </>}</div>;
}
const Need = ({ on, icon, name, tone, onClick }: { on: boolean; icon: string; name: string; tone: stylex.StyleXStyles; onClick: () => void }) =>
  <button {...stylex.props(s.dRow, s.dBtn)} aria-pressed={on} onClick={onClick}><span {...stylex.props(s.dTile, tone)}><Icon name={icon} px={14} /></span>
    <span {...stylex.props(s.dName)}>{name}</span><span {...stylex.props(s.box, on && s.boxOn)}>{on && <Icon name="check" px={14} />}</span></button>;

const Sec = ({ title, add, children }: { title: string; add?: () => void; children: ReactNode }) =>
  <div {...stylex.props(s.sec)}><div {...stylex.props(s.secHead)}><span {...stylex.props(u.lab)}>{title}</span>{add && <button {...stylex.props(u.groupAdd)} aria-label={`Add to ${title}`} onClick={add}><Icon name="plus" px={14} /></button>}</div>{children}</div>;

// who does it: pick from the team list, or type a name
function WhoPop({ at, names, cur, who, setWho, onPick, onClose }: { at: HTMLElement; names: string[]; cur?: string; who: string; setWho: (v: string) => void; onPick: (v: string) => void; onClose: () => void }) {
  const pos = place(at.getBoundingClientRect(), 260, Math.min((names.length + 1) * 34 + 60, 320));
  return <><div {...stylex.props(u.popShade)} onClick={onClose} /><div role="menu" {...stylex.props(u.pop, mo.pop)} style={{ ...pos, width: 260 }}>
    <div {...stylex.props(s.whoIn)}><input {...stylex.props(u.in)} autoFocus value={who} placeholder="Type a name" aria-label="Type a name" maxLength={40} onChange={e => setWho(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && who.trim()) { onPick(who.trim()); setWho(''); onClose(); } if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }} /></div>
    {[{ v: '', label: 'Anyone' }, ...names.filter(n => !who || n.toLowerCase().includes(who.toLowerCase())).map(n => ({ v: n, label: n }))].map(x => <button key={x.v || '_'} role="menuitem" {...stylex.props(u.popItem)} onClick={() => { onPick(x.v); onClose(); }}>
      <Avatar name={x.v || undefined} /><span {...stylex.props(u.popLab)}>{x.label}</span>{(cur || '') === x.v && <Icon name="check" px={14} />}</button>)}</div></>;
}

const s = stylex.create({
  focus: { width: '100%', maxWidth: '720px', marginInline: 'auto' },
  dHead: { display: 'flex', alignItems: 'center', gap: space.s3, height: '28px', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text3, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` } },
  dSum: { fontSize: size.xs, color: color.text3, whiteSpace: 'pre', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  chev: { display: 'grid', placeItems: 'center', width: '28px', height: '28px', color: { default: color.text3, ':hover': color.text1 }, transform: 'rotate(-90deg)', transitionProperty: 'transform', transitionDuration: motion.quick },
  chevOpen: { transform: 'none' },
  dRow: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', minWidth: 0, borderWidth: 0, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, padding: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', textAlign: 'left' },
  dBtn: { cursor: 'pointer', backgroundColor: { default: 'transparent', ':hover': color.hover, ':active': color.raised2 }, outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` }, outlineOffset: '-2px' },
  dDel: { color: { default: color.badText, ':hover': color.badText }, borderBottomWidth: 0 },
  dTile: { width: '28px', height: '28px', flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.raised },
  tFile: { color: color.warnText }, tDate: { color: color.accentText }, tDue: { color: color.text2 }, tDel: { color: color.badText },
  dName: { flexGrow: 1, minWidth: 0, fontSize: size.sm, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  box: { width: '22px', height: '22px', marginRight: space.s2, flexShrink: 0, display: 'grid', placeItems: 'center', backgroundColor: color.raised2, color: color.onColour, transitionProperty: 'background-color', transitionDuration: motion.quick },
  boxOn: { backgroundColor: color.accent },
  step: { display: 'inline-flex', gap: '2px', flexShrink: 0, marginRight: space.s2 },
  stepB: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', padding: 0, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2, ':active': color.hover, ':disabled': color.raised }, color: { default: color.text1, ':disabled': color.text4 },
    cursor: { default: 'pointer', ':disabled': 'default' }, outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` } },
  minus: { width: '11px', height: '2px', backgroundColor: 'currentColor', display: 'block' },
  stepV: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px', minWidth: '72px', height: '28px', paddingInline: space.s2, backgroundColor: color.raised, cursor: 'text', fontSize: size.sm },
  stepIn: { padding: 0, borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', textAlign: 'center', fontVariantNumeric: 'tabular-nums' },
  stepU: { color: color.text2, fontSize: size.sm },
  fc: { display: 'flex', alignItems: 'center', gap: space.s4, padding: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', minWidth: 0 },
  fcWords: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexShrink: 1 }, fcName: { fontSize: size.md, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, fcSub: { fontSize: size.xs, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  inline: { display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%', minWidth: 0 },
  head: { display: 'flex', alignItems: 'center', gap: space.s2, minHeight: '40px', paddingInline: space.s5, paddingTop: space.s3, flexShrink: 0, minWidth: 0 },
  crumb: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontFamily: 'inherit', fontSize: size.sm, cursor: 'pointer', minWidth: 0 },
  crumbT: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: size.sm }, sep: { color: color.text4 },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'grid', alignContent: 'start', gridTemplateColumns: 'minmax(0, 1fr)', gap: space.s4, paddingInline: space.s5, paddingBottom: space.s5, paddingTop: space.s2 },
  titleRow: { display: 'flex', alignItems: 'flex-start', gap: space.s2 },
  title: { flexGrow: 1, minWidth: 0, borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.xl, fontWeight: 600, fontFamily: 'inherit', padding: 0, lineHeight: 1.25, resize: 'none', overflow: 'hidden', marginTop: '-1px' },
  chips: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: space.s3, position: 'relative' },
  dateWrap: { position: 'relative', display: 'inline-flex', cursor: 'pointer' },
  dateOver: { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', borderWidth: 0, padding: 0 },
  hiddenDate: { position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none' },
  acts: { display: 'flex', gap: '2px' },
  act: { flexGrow: 1, flexBasis: 0, height: '40px', borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', color: color.onColour },
  actGo: { backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 } }, actDone: { backgroundColor: color.done, flexGrow: 2 },
  actGrey: { backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1 }, actBad: { color: color.text2 },
  stuckBox: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface, paddingLeft: space.s3, color: color.text2, fontSize: size.sm, fontWeight: 600 },
  row2: { display: 'flex', gap: space.s2 },
  banner: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface, color: color.text2, fontSize: size.sm },
  rel: { display: 'inline-flex', alignItems: 'center', gap: space.s1, minHeight: '26px', paddingInline: space.s2, backgroundColor: color.raised, fontSize: size.sm, maxWidth: '100%' },
  relX: { width: '20px', height: '20px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text3, cursor: 'pointer', flexShrink: 0 },
  addLink: { height: '26px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  chkList: { display: 'flex', flexDirection: 'column', borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line },
  chk: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '36px', paddingInline: space.s2, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line,
    backgroundColor: { default: 'transparent', ':hover': color.hover }, transitionProperty: 'background-color', transitionDuration: '120ms' },
  tick: { width: '18px', height: '18px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: 0, padding: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 },
    boxShadow: `inset 0 0 0 1.5px ${color.text3}`, color: color.onColour, cursor: 'pointer', transitionProperty: 'background-color, box-shadow, transform', transitionDuration: '150ms', transform: { default: 'scale(1)', ':active': 'scale(0.88)' } },
  tickOn: { backgroundColor: { default: color.done, ':hover': color.done }, boxShadow: `inset 0 0 0 1.5px ${color.done}` },
  chkName: { flexGrow: 1, minWidth: 0, fontSize: size.sm, color: color.text1, overflowWrap: 'anywhere', transitionProperty: 'color', transitionDuration: '150ms' },
  chkDone: { color: color.text3, textDecorationLine: 'line-through', textDecorationColor: color.text4 },
  chkX: { opacity: { default: 0.35, ':hover': 1, ':focus-visible': 1 } },
  addRow: { cursor: 'text', borderBottomWidth: 0 },
  addPlus: { width: '18px', height: '18px', flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 0, boxShadow: `inset 0 0 0 1.5px ${color.line}`, color: color.text3 },
  addIn: { flexGrow: 1, minWidth: 0, height: '34px', padding: 0, borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.sm, fontFamily: 'inherit', '::placeholder': { color: color.text3 } },
  prog: { display: 'inline-flex', alignItems: 'center', gap: space.s2 },
  progBar: { width: '56px', height: '4px', borderRadius: '2px', backgroundColor: color.raised2, overflow: 'hidden' },
  progFill: { display: 'block', height: '100%', backgroundColor: color.done, transitionProperty: 'width', transitionDuration: '300ms', transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  progN: { fontSize: size.xs, fontWeight: 600, color: color.text3, fontVariantNumeric: 'tabular-nums' },
  progAll: { color: color.winText },
  sec: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  secHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '26px' },
  note: { minHeight: '36px', borderWidth: 0, borderTopWidth: '1px', borderBottomWidth: '1px', borderStyle: 'solid', borderColor: color.line, outline: 'none', backgroundColor: { default: 'transparent', ':hover': color.hover, ':focus': color.hover }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', paddingBlock: '9px', paddingInline: space.s2, resize: 'none', lineHeight: 1.5, '::placeholder': { color: color.text3 } },
  del: { alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.badText, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer' },
  dim: { color: color.text3 },
  whoIn: { padding: space.s2 },
});
