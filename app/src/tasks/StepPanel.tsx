// One step, as Linear's issue panel: the name and a note at the top, then its properties (status, who, due, needs a
// file), what it waits for and what it unlocks, its files, and what has happened to it. Everything changes in place.
import * as stylex from '@stylexjs/stylex';
import { useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { toast } from '../live';
import { stepAct, setSteps, addFile, removeFile, openFile, B } from './store';
import { look, finished, overdue, dueText, people, when, ACT, type Flow, type Step } from './logic';
import { Side, Pop, StatusIcon, Avatar, LOOK, u } from './ui';

export function StepPanel({ f, x, onClose, onOpenFlow, stuckNow }: { f: Flow; x: Step; onClose: () => void; onOpenFlow?: () => void; stuckNow?: boolean }) {
  const lk = look(x, f.steps), late = overdue(x, f.steps), pick = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<{ at: HTMLElement; kind: 'status' | 'who' | 'waits' } | null>(null), [stuck, setStuck] = useState(!!stuckNow), [reason, setReason] = useState('');
  const [name, setName] = useState(x.name), [note, setNote] = useState(x.note || ''), [who, setWho] = useState(''), [due, setDue] = useState(x.due_days ? String(x.due_days) : '');
  const edit = (p: Partial<Step>) => setSteps(f, f.steps.map(y => y.id === x.id ? { ...y, ...p } : y));
  const waits = (x.waits || []).map(w => f.steps.find(y => y.id === w)).filter(Boolean) as Step[], unlocks = f.steps.filter(y => (y.waits || []).includes(x.id));
  // steps this one could wait for: any step that doesn't already wait on it (no loops)
  const after = new Set<string>(); const walk = (id: string) => { for (const y of f.steps) if ((y.waits || []).includes(id) && !after.has(y.id)) { after.add(y.id); walk(y.id); } }; walk(x.id);
  const can = f.steps.filter(y => y.id !== x.id && !after.has(y.id));
  const names = [...new Set([...people(B.flows).map(p => p.who), 'Agent', 'Associate'])];
  const statuses = lk === 'waiting' ? [] : lk === 'done' || lk === 'skipped' ? [{ v: 'open', label: 'Reopen', icon: <StatusIcon k="ready" /> }]
    : [{ v: 'done', label: x.needs_doc && !(x.files || []).length ? 'Done (attach the file first)' : 'Done', icon: <StatusIcon k="done" /> }, { v: 'skipped', label: 'Skip', icon: <StatusIcon k="skipped" /> },
      ...(lk === 'stuck' ? [{ v: 'open', label: 'Not stuck', icon: <StatusIcon k="ready" /> }] : [{ v: 'stuck', label: 'Stuck', icon: <StatusIcon k="stuck" /> }])];
  const setStatus = (v: string) => { if (v === 'stuck') { setStuck(true); return; } stepAct(f, x.id, { state: v }); };
  const del = () => { if (f.steps.length < 2) return toast('A workflow needs at least one step');
    setSteps(f, f.steps.filter(y => y.id !== x.id).map(y => ({ ...y, waits: (y.waits || []).includes(x.id) ? [...new Set([...(y.waits || []).filter(w => w !== x.id), ...(x.waits || [])])] : y.waits }))); onClose(); toast('Step deleted'); };
  const acts = (f.activity || []).filter(a => a.step === x.name).reverse().slice(0, 8);
  return <Side label={x.name} onClose={onClose}>
    <div {...stylex.props(s.head)}>
      <button {...stylex.props(s.crumb)} onClick={onOpenFlow} disabled={!onOpenFlow}><Icon name={f.icon} px={14} /><span {...stylex.props(s.crumbT)}>{f.address || f.name}</span></button>
      <span {...stylex.props(s.crumbSep)}>›</span><span {...stylex.props(s.crumbT, s.crumbStep)}>{f.name}</span>
      <span {...stylex.props(u.grow)} /><button {...stylex.props(u.x)} aria-label="Close" onClick={onClose}><Icon name="x" px={16} /></button></div>
    <div {...stylex.props(s.body)}>
      <input {...stylex.props(s.title)} value={name} maxLength={120} aria-label="Step name" onChange={e => setName(e.target.value)} onBlur={() => { const n = name.trim(); if (n && n !== x.name) edit({ name: n }); else setName(x.name); }} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      {lk === 'waiting' && <div {...stylex.props(s.banner)}><Icon name="clock" px={14} />Waiting on {waits.filter(w => !finished(w)).map(w => w.name + (w.who ? ' from ' + w.who : '')).join(', ')}</div>}
      <textarea {...stylex.props(s.note)} value={note} rows={2} maxLength={500} placeholder="Add a note" aria-label="Note" onChange={e => setNote(e.target.value)} onBlur={() => { if (note.trim() !== (x.note || '')) stepAct(f, x.id, { note: note.trim() }); }} />

      <div {...stylex.props(s.props)}>
        <span {...stylex.props(s.k)}>Status</span>
        <button {...stylex.props(s.v)} disabled={!statuses.length} onClick={e => setMenu({ at: e.currentTarget, kind: 'status' })}><StatusIcon k={lk} late={late} /><span {...stylex.props(late && s.bad)}>{late ? 'Overdue' : LOOK[lk]}</span>{lk === 'stuck' && <span {...stylex.props(s.dim)}>{x.reason}</span>}</button>
        <span {...stylex.props(s.k)}>Who</span>
        <button {...stylex.props(s.v)} onClick={e => setMenu({ at: e.currentTarget, kind: 'who' })}><Avatar name={x.who} /><span {...stylex.props(!x.who && s.dim)}>{x.who || 'Anyone'}</span></button>
        <span {...stylex.props(s.k)}>Due</span>
        <span {...stylex.props(s.v, s.vStill)}><input {...stylex.props(s.days)} inputMode="numeric" value={due} placeholder="—" aria-label="Days to do it once ready" onChange={e => setDue(e.target.value.replace(/\D/g, '').slice(0, 3))} onBlur={() => { const d = Number(due) || undefined; if (d !== x.due_days) edit({ due_days: d }); }} />
          <span {...stylex.props(s.dim)}>days once ready</span>{lk !== 'done' && dueText(x) && <span {...stylex.props(late ? s.bad : s.dim)}>· {late ? 'Overdue' : dueText(x)}</span>}</span>
        <span {...stylex.props(s.k)}>File</span>
        <button {...stylex.props(s.v)} role="switch" aria-checked={!!x.needs_doc} onClick={() => edit({ needs_doc: !x.needs_doc || undefined })}><span {...stylex.props(s.sw, x.needs_doc && s.swOn)}><i {...stylex.props(s.knob, x.needs_doc && s.knobOn)} /></span><span {...stylex.props(!x.needs_doc && s.dim)}>{x.needs_doc ? 'Needed to finish' : 'Not needed'}</span></button>
      </div>
      {stuck && <div {...stylex.props(s.stuck)}><input {...stylex.props(u.in)} autoFocus value={reason} maxLength={200} placeholder="What's holding it up" onChange={e => setReason(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { stepAct(f, x.id, { state: 'stuck', reason: reason.trim() }); setStuck(false); } if (e.key === 'Escape') { e.stopPropagation(); setStuck(false); } }} />
        <button {...stylex.props(u.btn)} onClick={() => setStuck(false)}>Cancel</button><button {...stylex.props(u.btn, u.btnAcc)} onClick={() => { stepAct(f, x.id, { state: 'stuck', reason: reason.trim() }); setStuck(false); }}>Mark stuck</button></div>}

      <Sec title="Blocked by" add={can.length ? (el => setMenu({ at: el, kind: 'waits' })) : undefined}>
        {waits.map(w => <Rel key={w.id} f={f} s={w} onRemove={() => edit({ waits: (x.waits || []).filter(i => i !== w.id) })} />)}
        {!waits.length && <span {...stylex.props(s.none)}>Can start straight away</span>}</Sec>
      {unlocks.length > 0 && <Sec title="Blocks">{unlocks.map(w => <Rel key={w.id} f={f} s={w} />)}</Sec>}
      <Sec title="Files" add={el => { void el; pick.current?.click(); }}>
        {(x.files || []).map(fl => <div key={fl.path} {...stylex.props(s.rel)}><Icon name="clip" px={14} /><button {...stylex.props(s.relName)} onClick={() => openFile(fl)}>{fl.name}</button><span {...stylex.props(s.dim)}>{when(fl.at)}</span>
          <button {...stylex.props(s.relX)} aria-label={`Remove ${fl.name}`} onClick={() => removeFile(f, x.id, fl)}><Icon name="x" px={12} /></button></div>)}
        {!(x.files || []).length && <span {...stylex.props(s.none)}>{x.needs_doc ? 'Attach the file to finish this step' : 'No files'}</span>}</Sec>
      <input ref={pick} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={e => { const fl = e.target.files?.[0]; e.target.value = ''; if (fl) addFile(f, x.id, fl); }} />
      {acts.length > 0 && <Sec title="Activity">{acts.map((a, i) => <div key={i} {...stylex.props(s.act)}><span>{ACT[a.what] || a.what}{a.detail ? ' · ' + a.detail : ''}</span><span {...stylex.props(s.dim)}>{when(a.at)}</span></div>)}</Sec>}
    </div>
    <div {...stylex.props(s.foot)}><button {...stylex.props(s.del)} onClick={del}><Icon name="bin" px={14} />Delete step</button></div>
    {menu?.kind === 'status' && <Pop at={menu.at} items={statuses} onPick={setStatus} onClose={() => setMenu(null)} />}
    {menu?.kind === 'who' && <WhoPop at={menu.at} names={names} cur={x.who} who={who} setWho={setWho} onPick={v => stepAct(f, x.id, { who: v })} onClose={() => setMenu(null)} />}
    {menu?.kind === 'waits' && <Pop keep at={menu.at} items={can.map(y => ({ v: y.id, label: y.name, icon: <StatusIcon k={look(y, f.steps)} />, on: (x.waits || []).includes(y.id) }))}
      onPick={v => { const on = (x.waits || []).includes(v); edit({ waits: on ? (x.waits || []).filter(i => i !== v) : [...(x.waits || []), v] }); }} onClose={() => setMenu(null)} />}
  </Side>;
}

const Sec = ({ title, add, children }: { title: string; add?: (el: HTMLElement) => void; children: React.ReactNode }) =>
  <div {...stylex.props(s.sec)}><div {...stylex.props(s.secHead)}><span {...stylex.props(u.lab)}>{title}</span>{add && <button {...stylex.props(u.groupAdd)} aria-label={`Add to ${title}`} onClick={e => add(e.currentTarget)}><Icon name="plus" px={14} /></button>}</div>{children}</div>;
const Rel = ({ f, s: y, onRemove }: { f: Flow; s: Step; onRemove?: () => void }) =>
  <div {...stylex.props(s.rel)}><StatusIcon k={look(y, f.steps)} /><span {...stylex.props(s.relName, finished(y) && s.dim)}>{y.name}</span><Avatar name={y.who} px={16} />
    {onRemove && <button {...stylex.props(s.relX)} aria-label={`Stop waiting for ${y.name}`} onClick={onRemove}><Icon name="x" px={12} /></button>}</div>;

// who does it: the people already used, Agent and Associate, or type a name
function WhoPop({ at, names, cur, who, setWho, onPick, onClose }: { at: HTMLElement; names: string[]; cur?: string; who: string; setWho: (v: string) => void; onPick: (v: string) => void; onClose: () => void }) {
  const r = at.getBoundingClientRect();
  return <><div {...stylex.props(u.popShade)} onClick={onClose} /><div role="menu" {...stylex.props(u.pop)} style={{ top: r.bottom + 4, left: Math.min(r.left, innerWidth - 268), width: 260 }}>
    <div {...stylex.props(s.whoIn)}><input {...stylex.props(u.in)} autoFocus value={who} placeholder="Type a name" maxLength={40} onChange={e => setWho(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && who.trim()) { onPick(who.trim()); setWho(''); onClose(); } if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }} /></div>
    {[{ v: '', label: 'Anyone' }, ...names.filter(n => !who || n.toLowerCase().includes(who.toLowerCase())).map(n => ({ v: n, label: n }))].map(x => <button key={x.v || '_'} role="menuitem" {...stylex.props(u.popItem)} onClick={() => { onPick(x.v); onClose(); }}>
      <Avatar name={x.v || undefined} /><span {...stylex.props(u.popLab)}>{x.label}</span>{(cur || '') === x.v && <Icon name="check" px={14} />}</button>)}</div></>;
}

const s = stylex.create({
  head: { display: 'flex', alignItems: 'center', gap: space.s2, height: '48px', paddingInline: space.s4, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, flexShrink: 0, minWidth: 0 },
  crumb: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s2, borderWidth: 0, borderRadius: '6px', backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontFamily: 'inherit', fontSize: size.sm, cursor: 'pointer', minWidth: 0 },
  crumbT: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: size.sm }, crumbStep: { color: color.text3 }, crumbSep: { color: color.text4 },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: space.s4, padding: space.s5 },
  title: { borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.xl, fontWeight: 700, fontFamily: 'inherit', padding: 0, width: '100%' },
  banner: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, borderRadius: '6px', backgroundColor: color.raised2, color: color.warnText, fontSize: size.sm, fontWeight: 600 },
  note: { borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text2, fontSize: size.sm, fontFamily: 'inherit', padding: 0, resize: 'none', lineHeight: 1.5 },
  props: { display: 'grid', gridTemplateColumns: '88px minmax(0, 1fr)', alignItems: 'center', rowGap: space.s1, paddingBlock: space.s3, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  k: { fontSize: size.sm, color: color.text3 },
  v: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '32px', paddingInline: space.s2, borderWidth: 0, borderRadius: '6px', backgroundColor: { default: 'transparent', ':hover': color.hover, ':disabled': 'transparent' }, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer', textAlign: 'left', minWidth: 0 },
  vStill: { cursor: 'default', backgroundColor: 'transparent' },
  days: { width: '40px', height: '26px', paddingInline: space.s2, borderWidth: '1px', borderStyle: 'solid', borderColor: { default: color.line, ':focus': color.accent }, borderRadius: '5px', outline: 'none', backgroundColor: color.surface, color: color.text1, fontSize: size.sm, fontFamily: 'inherit', textAlign: 'center' },
  dim: { color: color.text3 }, bad: { color: color.badText, fontWeight: 600 },
  sw: { width: '28px', height: '16px', borderRadius: '8px', backgroundColor: color.raised2, position: 'relative', flexShrink: 0 }, swOn: { backgroundColor: color.warn },
  knob: { position: 'absolute', top: '2px', left: '2px', width: '12px', height: '12px', borderRadius: '50%', backgroundColor: color.text2 }, knobOn: { left: '14px', backgroundColor: color.onColour },
  stuck: { display: 'flex', gap: space.s2 },
  sec: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  secHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '28px' },
  rel: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '34px', paddingInline: space.s2, borderRadius: '6px', backgroundColor: { default: 'transparent', ':hover': color.hover }, fontSize: size.sm },
  relName: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: 'inherit', fontSize: size.sm, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  relX: { width: '22px', height: '22px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: '5px', backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text3, cursor: 'pointer' },
  none: { fontSize: size.sm, color: color.text3, paddingInline: space.s2, paddingBlock: space.s2 },
  act: { display: 'flex', justifyContent: 'space-between', gap: space.s3, fontSize: size.sm, color: color.text2, paddingInline: space.s2, paddingBlock: '5px' },
  foot: { display: 'flex', paddingInline: space.s4, paddingBlock: space.s3, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, flexShrink: 0 },
  del: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '28px', paddingInline: space.s3, borderWidth: 0, borderRadius: '6px', backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.badText, fontSize: size.sm, fontFamily: 'inherit', cursor: 'pointer' },
  whoIn: { padding: space.s2 },
});
