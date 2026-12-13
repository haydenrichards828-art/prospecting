// Shared pieces for the Tasks screens, in Prospect's look: solid blocks 2px apart, a coloured left edge for state,
// square action tiles on the right, joined tab bars with the current one filled blue.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { addFile, stepAct } from './store';
import { dueText, look, overdue, type Flow, type Look, type Step } from './logic';

export const LOOK: Record<Look, string> = { done: 'Done', skipped: 'Skipped', stuck: 'Stuck', ready: 'Ready', needsfile: 'Needs a file', waiting: 'Waiting' };

// joined tabs: the current one filled blue, counts beside the words
export function Tabs<T extends string>({ items, on, set, small }: { items: { v: T; label: string; n?: number; hot?: boolean }[]; on: T; set: (v: T) => void; small?: boolean }) {
  return <div role="tablist" {...stylex.props(u.tabs)}>{items.map(x => <button key={x.v} role="tab" aria-selected={x.v === on} {...stylex.props(u.tab, small && u.tabS, x.v === on && u.tabOn)} onClick={() => set(x.v)}>
    {x.label}{x.n != null && x.n > 0 && <span {...stylex.props(u.tabN, x.hot && u.tabHot, x.v === on && u.tabNOn)}>{x.n}</span>}</button>)}</div>;
}
// a solid coloured bar over a group of rows
export const Bar = ({ label, n, tone }: { label: string; n?: number; tone: 'win' | 'bad' | 'accent' | 'grey' | 'warn' }) =>
  <div {...stylex.props(u.bar, u[('bar_' + tone) as 'bar_win'])}><span>{label}</span>{n != null && <b>{n}</b>}</div>;

// the square tile on the right of a step: tick it, attach its file, or see that it's locked or done
export function StepTile({ f, s, big, inNode }: { f: Flow; s: Step; big?: boolean; inNode?: boolean }) {
  const lk = look(s, f.steps), [flash, setFlash] = useState(false), pick = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(false), 1400); return () => clearTimeout(t); }, [flash]);
  if (flash) return <span {...stylex.props(u.tile, big && u.tileBig, u.t_done)} role="status"><Icon name="check" px={18} /><span {...stylex.props(u.tileWord)}>Done</span></span>;
  if (lk === 'needsfile') return <>
    <button {...stylex.props(u.tile, big && u.tileBig, u.t_warn, inNode && u.t_in)} aria-label={`Attach the file for ${s.name}`} title="Attach the file" onClick={() => pick.current?.click()}><Icon name="clip" px={18} /></button>
    <input ref={pick} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,image/*" onChange={e => { const x = e.target.files?.[0]; e.target.value = ''; if (x) addFile(f, s.id, x); }} /></>;
  if (lk === 'ready') return <button {...stylex.props(u.tile, big && u.tileBig, u.t_ready, inNode && u.t_in)} aria-label={`Done: ${s.name}`} title="Done" onClick={() => { setFlash(true); stepAct(f, s.id, { state: 'done' }); }}><Icon name="check" px={18} /></button>;
  return <span {...stylex.props(u.tile, big && u.tileBig, u[('t_' + lk) as 't_done'], inNode && u.t_inQuiet)} aria-hidden="true"><Icon name={lk === 'done' ? 'check' : lk === 'stuck' ? 'warn' : lk === 'skipped' ? 'skip' : 'lock'} px={16} /></span>;
}

// one step as a row: edge colour for state (red when overdue), name, where it is and when it's due, then its tile
export function StepRow({ f, s, place, onOpen }: { f: Flow; s: Step; place?: boolean; onOpen: () => void }) {
  const lk = look(s, f.steps), late = overdue(s, f.steps), waits = (s.waits || []).map(w => f.steps.find(x => x.id === w)).filter(x => x && !(x.state === 'done' || x.state === 'skipped')) as Step[];
  const sub = lk === 'stuck' ? s.reason : lk === 'waiting' ? 'Waits for ' + (waits.length > 1 ? waits.length + ' steps' : waits[0]?.name.toLowerCase() || 'another step')
    : lk === 'done' ? 'Done' : [lk === 'needsfile' ? 'needs a file' : '', dueText(s)].filter(Boolean).join(' · ');
  return <div {...stylex.props(u.row, u[('e_' + (late ? 'late' : lk)) as 'e_done'])}>
    <button {...stylex.props(u.rowBody)} onClick={onOpen}>
      <b {...stylex.props(u.rowName, lk === 'waiting' && u.faint, lk === 'skipped' && u.struck)}>{s.name}</b>
      <span {...stylex.props(u.rowSub, lk === 'stuck' && u.badT, late && u.badT)}>{[place ? f.address || f.name : '', sub, s.who].filter(Boolean).join(' · ')}</span>
    </button>
    <StepTile f={f} s={s} big />
  </div>;
}

export const Avatar = ({ name }: { name: string }) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 5;
  return <span {...stylex.props(u.av, u[('av' + h) as 'av0'])}>{name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('') || '?'}</span>; };

// a wide sheet for editing templates and steps (the app's Sheet is 440px)
export function Wide({ title, onClose, children, foot }: { title: string; onClose: () => void; children: ReactNode; foot?: ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [onClose]);
  return <div {...stylex.props(u.shade)} onClick={onClose}><div role="dialog" aria-modal="true" aria-label={title} {...stylex.props(u.wide)} onClick={e => e.stopPropagation()}>
    <div {...stylex.props(u.wHead)}><h2 {...stylex.props(u.wTitle)}>{title}</h2><button {...stylex.props(u.x)} aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
    <div {...stylex.props(u.wBody)}>{children}</div>{foot && <div {...stylex.props(u.wFoot)}>{foot}</div>}</div></div>;
}

export const u = stylex.create({
  tabs: { display: 'flex', gap: '2px', flexShrink: 0 },
  tab: { flex: '1 1 0', minWidth: 0, overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, height: '44px', paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s2 }, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: { default: size.md, '@media (max-width: 700px)': size.sm }, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  tabS: { height: '36px', fontSize: size.sm },
  tabOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  tabN: { minWidth: '20px', height: '20px', paddingInline: '5px', display: 'inline-grid', placeItems: 'center', boxSizing: 'border-box', backgroundColor: color.raised2, color: color.text1, fontSize: size.xs, fontWeight: 700 },
  tabHot: { backgroundColor: color.bad, color: color.onColour },
  tabNOn: { backgroundColor: color.shade, color: color.onColour },
  bar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '36px', paddingInline: space.s4, marginTop: '2px', fontSize: size.sm, fontWeight: 700, color: color.onColour },
  bar_win: { backgroundColor: color.win }, bar_bad: { backgroundColor: color.bad }, bar_accent: { backgroundColor: color.accent }, bar_grey: { backgroundColor: color.raised2, color: color.text1 }, bar_warn: { backgroundColor: color.warn },
  row: { display: 'flex', alignItems: 'stretch', minHeight: '60px', marginTop: '2px', backgroundColor: color.surface },
  e_done: { boxShadow: `inset 4px 0 0 ${color.win}` }, e_skipped: { boxShadow: `inset 4px 0 0 ${color.text4}` }, e_stuck: { boxShadow: `inset 4px 0 0 ${color.bad}` }, e_late: { boxShadow: `inset 4px 0 0 ${color.bad}` },
  e_ready: { boxShadow: `inset 4px 0 0 ${color.accent}` }, e_needsfile: { boxShadow: `inset 4px 0 0 ${color.warn}` }, e_waiting: { boxShadow: `inset 4px 0 0 ${color.raised2}` },
  rowBody: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '3px', paddingInline: space.s5, paddingBlock: space.s3, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text1, textAlign: 'left', fontFamily: 'inherit', cursor: 'pointer' },
  rowName: { fontSize: size.md, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  rowSub: { fontSize: size.sm, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  faint: { color: color.text3 }, struck: { textDecoration: 'line-through', color: color.text3 }, badT: { color: color.badText },
  tile: { width: '52px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, color: color.onColour, cursor: 'pointer', fontFamily: 'inherit' },
  tileBig: { width: '64px' },
  tileWord: { fontSize: size.sm, fontWeight: 700 },
  t_ready: { backgroundColor: { default: color.accent, ':hover': color.win } }, t_warn: { backgroundColor: { default: color.warn, ':hover': color.warnText } },
  t_done: { backgroundColor: color.win, cursor: 'default', width: 'auto', paddingInline: space.s4, minWidth: '64px' }, t_skipped: { backgroundColor: color.raised, color: color.text3, cursor: 'default' },
  t_stuck: { backgroundColor: color.bad, cursor: 'default' }, t_waiting: { backgroundColor: color.raised, color: color.text3, cursor: 'default' }, t_needsfile: {},
  t_in: { backgroundColor: { default: color.shade, ':hover': color.win } }, t_inQuiet: { backgroundColor: 'transparent', color: 'inherit' },
  av: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.onColour, fontSize: size.sm, fontWeight: 700 },
  av0: { backgroundColor: color.accent }, av1: { backgroundColor: color.win }, av2: { backgroundColor: color.later }, av3: { backgroundColor: color.lead }, av4: { backgroundColor: color.done },
  shade: { position: 'fixed', inset: 0, zIndex: 60, backgroundColor: color.shade, display: 'grid', placeItems: 'center' },
  wide: { width: 'min(820px, calc(100vw - 24px))', maxHeight: 'calc(100vh - 24px)', display: 'flex', flexDirection: 'column', backgroundColor: color.bg },
  wHead: { display: 'flex', alignItems: 'center', gap: space.s4, height: '56px', paddingInline: space.s5, backgroundColor: color.surface, flexShrink: 0 },
  wTitle: { margin: 0, fontSize: size.md, fontWeight: 700, flexGrow: 1 },
  x: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, cursor: 'pointer' },
  wBody: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px', paddingTop: '2px' },
  wFoot: { display: 'flex', gap: '2px', marginTop: '2px', flexShrink: 0 },
  // buttons and boxes
  btn: { flex: '1 1 0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, height: '48px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 700, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  btnBad: { color: color.badText }, btnWin: { backgroundColor: { default: color.win, ':hover': color.win }, color: color.onColour },
  btnAcc: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour }, btnWarn: { backgroundColor: { default: color.warn, ':hover': color.warn }, color: color.onColour },
  btnGrow: { flexGrow: 2 },
  in: { height: '44px', minWidth: 0, width: '100%', boxSizing: 'border-box', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: { default: color.surface, ':hover': color.raised, ':focus': color.raised }, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  field: { display: 'flex', flexDirection: 'column', minWidth: 0, backgroundColor: color.surface },
  lab: { fontSize: size.sm, color: color.text3, paddingInline: space.s4, paddingTop: space.s3 },
});
