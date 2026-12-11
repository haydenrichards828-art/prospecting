// The parts every screen is built from. Each part owns its look; screens pass data, never styles (Linear's lesson:
// styling from outside a part is how a design drifts). Colours, sizes and spacing come only from tokens.stylex.ts.
import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { color, size, space, radius, motion } from '../tokens.stylex';
import { ICONS } from './icons';

export function Icon({ name, px = 16 }: { name: string; px?: number }) {
  return <svg width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name] || ''} /></svg>;
}

const press = { transitionProperty: 'background-color, transform', transitionDuration: motion.quick, transitionTimingFunction: motion.ease, ':active': { transform: 'scale(0.97)' } } as const;

// ---- frame ----
const f = stylex.create({
  app: { display: 'grid', gridTemplateColumns: '216px minmax(0,1fr) auto', height: '100%', backgroundColor: color.bg, color: color.text1, fontSize: size.md },
  side: { backgroundColor: color.side, borderRightWidth: 1, borderRightStyle: 'solid', borderRightColor: color.line, display: 'flex', flexDirection: 'column', padding: space.s3, gap: space.s1, minHeight: 0 },
  brand: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s3, fontSize: size.lg, fontWeight: 700, marginBottom: space.s3 },
  logo: { width: '22px', height: '22px', borderRadius: radius.control, backgroundColor: color.accent, display: 'grid', placeItems: 'center', color: '#fff' },
  nav: { display: 'flex', alignItems: 'center', gap: space.s4, height: '32px', paddingInline: space.s3, borderRadius: radius.control, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontSize: size.md, fontWeight: 500, cursor: 'pointer', textAlign: 'left', width: '100%' },
  navSub: { paddingLeft: '34px' },
  navOn: { backgroundColor: { default: color.accentSoft, ':hover': color.accentSoft }, color: color.text1 },
  grow: { flexGrow: 1 },
  main: { display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 },
  head: { display: 'flex', alignItems: 'center', gap: space.s4, height: '52px', paddingInline: space.s6, borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: color.line, flexShrink: 0 },
  title: { fontSize: size.xl, fontWeight: 650, margin: 0, flexGrow: 1, letterSpacing: '-0.01em' },
  search: { display: 'flex', alignItems: 'center', gap: space.s3, height: '32px', width: '240px', paddingInline: space.s4, borderRadius: radius.control, backgroundColor: color.surface, color: color.text3, fontSize: size.sm },
  addBtn: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: radius.control, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: '#fff', cursor: 'pointer', ...press },
  body: { flexGrow: 1, overflow: 'auto', minHeight: 0 },
});

export function Frame({ side, title, children, panel }: { side: ReactNode; title: string; children: ReactNode; panel?: ReactNode }) {
  return <div {...stylex.props(f.app)}>
    <nav {...stylex.props(f.side)}>{side}</nav>
    <main {...stylex.props(f.main)}>
      <header {...stylex.props(f.head)}>
        <h1 {...stylex.props(f.title)}>{title}</h1>
        <div {...stylex.props(f.search)}><Icon name="search" px={14} />Search everything</div>
        <button {...stylex.props(f.addBtn)} aria-label="Add"><Icon name="plus" /></button>
      </header>
      <div {...stylex.props(f.body)}>{children}</div>
    </main>
    {panel}
  </div>;
}
export const Brand = () => <div {...stylex.props(f.brand)}><span {...stylex.props(f.logo)}><Icon name="house" px={14} /></span>Prospect</div>;
export const NavItem = ({ icon, label, on, sub, onClick }: { icon?: string; label: string; on?: boolean; sub?: boolean; onClick?: () => void }) =>
  <button {...stylex.props(f.nav, sub && f.navSub, on && f.navOn)} onClick={onClick} aria-current={on ? 'page' : undefined}>{icon && <Icon name={icon} />}{label}</button>;
export const Grow = () => <div {...stylex.props(f.grow)} />;

// ---- lists: group bar and one line rows ----
const l = stylex.create({
  cols: { display: 'grid', gridTemplateColumns: 'minmax(180px,1.1fr) minmax(160px,1fr) 220px', alignItems: 'center', columnGap: space.s5, paddingInline: space.s6 },
  colHead: { height: '32px', fontSize: size.xs, color: color.text3, fontWeight: 500, borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: color.line },
  group: { display: 'flex', alignItems: 'center', gap: space.s3, height: '32px', paddingInline: space.s6, backgroundColor: color.surface, fontSize: size.sm, fontWeight: 600, borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: color.line },
  edge: (c: string) => ({ boxShadow: `inset 3px 0 0 ${c}` }),
  count: { minWidth: '20px', height: '18px', paddingInline: space.s2, borderRadius: '9px', backgroundColor: color.raised, color: color.text2, fontSize: size.xs, fontWeight: 600, display: 'grid', placeItems: 'center' },
  countHot: { backgroundColor: color.red, color: '#fff' },
  row: { height: '44px', borderWidth: 0, borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: 'transparent', ':hover': color.hover }, width: '100%', textAlign: 'left', cursor: 'pointer', fontSize: size.md },
  rowOn: { backgroundColor: { default: color.accentSoft, ':hover': color.accentSoft }, boxShadow: 'inset 2px 0 0 var(--p-accent)' },
  name: { fontWeight: 600, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  next: { display: 'flex', gap: space.s3, alignItems: 'baseline', whiteSpace: 'nowrap', overflow: 'hidden' },
  nextWhen: { color: color.text3, fontSize: size.sm },
  late: { color: color.redText },
});
export const ColHead = ({ cols }: { cols: string[] }) => <div {...stylex.props(l.cols, l.colHead)}>{cols.map(c => <span key={c}>{c}</span>)}</div>;
export const GroupBar = ({ name, n, edge, hot }: { name: string; n: number; edge?: string; hot?: boolean }) =>
  <div {...stylex.props(l.group, edge ? l.edge(edge) : null)}>{name}<span {...stylex.props(l.count, hot && l.countHot)}>{n}</span></div>;
export const Row = ({ name, place, next, when, late, on, onClick }: { name: string; place: string; next: string; when?: string; late?: boolean; on?: boolean; onClick: () => void }) =>
  <button {...stylex.props(l.cols, l.row, on && l.rowOn)} onClick={onClick}>
    <span {...stylex.props(l.name)}>{name}</span><span {...stylex.props(l.dim)}>{place}</span>
    <span {...stylex.props(l.next)}><b {...stylex.props(late && l.late)}>{next}</b>{when && <span {...stylex.props(l.nextWhen, late && l.late)}>{when}</span>}</span>
  </button>;

// ---- the person panel ----
const p = stylex.create({
  panel: { width: '440px', borderLeftWidth: 1, borderLeftStyle: 'solid', borderLeftColor: color.line, backgroundColor: color.bg, overflow: 'auto', display: 'flex', flexDirection: 'column' },
  top: { padding: space.s6, paddingBottom: space.s5, display: 'flex', flexDirection: 'column', gap: space.s2 },
  nameRow: { display: 'flex', alignItems: 'center', gap: space.s3 },
  name: { fontSize: size.xl, fontWeight: 700, letterSpacing: '-0.01em', margin: 0, flexGrow: 1 },
  tags: { display: 'flex', gap: space.s2, marginBlock: space.s2 },
  tag: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '22px', paddingInline: space.s3, borderRadius: radius.control, backgroundColor: color.surface, fontSize: size.xs, fontWeight: 600, color: color.text2 },
  dot: (c: string) => ({ width: '6px', height: '6px', borderRadius: '3px', backgroundColor: c }),
  role: { color: color.amberText },
  sub: { color: color.text2, fontSize: size.md },
  faint: { color: color.text3, fontSize: size.sm },
  close: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, cursor: 'pointer' },
  chips: { display: 'flex', gap: space.s3, marginTop: space.s3 },
  chip: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '28px', paddingInline: space.s4, borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.sm, cursor: 'pointer' },
  chipVal: { color: color.text1, fontWeight: 500 },
  callRow: { display: 'grid', gridTemplateColumns: '1fr 44px', gap: space.s1, marginTop: space.s4 },
  call: { height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, borderWidth: 0, borderRadius: '8px 0 0 8px', backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: '#fff', fontSize: size.lg, fontWeight: 650, fontVariantNumeric: 'tabular-nums', cursor: 'pointer', ...press },
  msg: { height: '44px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: '0 8px 8px 0', backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer', ...press },
  section: { paddingInline: space.s6, paddingBlock: space.s5, borderTopWidth: 1, borderTopStyle: 'solid', borderTopColor: color.line, display: 'flex', flexDirection: 'column', gap: space.s3 },
  secHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '20px' },
  secTitle: { fontSize: size.sm, fontWeight: 600, color: color.text2 },
  secAside: { fontSize: size.xs, color: color.text3 },
});
export function PanelTop({ name, role, status, statusColor, address, spoke, phone, followUp, onClose }: { name: string; role: string; status: string; statusColor: string; address: string; spoke: string; phone: string; followUp?: string; onClose: () => void }) {
  return <div {...stylex.props(p.top)}>
    <div {...stylex.props(p.nameRow)}><h2 {...stylex.props(p.name)}>{name}</h2><button {...stylex.props(p.close)} aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>
    <div {...stylex.props(p.tags)}><span {...stylex.props(p.tag, p.role)}>{role}</span><span {...stylex.props(p.tag)}><i {...stylex.props(p.dot(statusColor))} />{status}</span></div>
    <span {...stylex.props(p.sub)}>{address}</span><span {...stylex.props(p.faint)}>{spoke}</span>
    <div {...stylex.props(p.chips)}><button {...stylex.props(p.chip)}><Icon name="cal" px={14} />Follow up <span {...stylex.props(p.chipVal)}>{followUp || 'Set a date'}</span></button><button {...stylex.props(p.chip)}><Icon name="plus" px={14} />Tag</button></div>
    <div {...stylex.props(p.callRow)}><button {...stylex.props(p.call)}><Icon name="phone" px={18} />{phone}</button><button {...stylex.props(p.msg)} aria-label="Text them"><Icon name="msg" /></button></div>
  </div>;
}
export const Section = ({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) =>
  <section {...stylex.props(p.section)}><div {...stylex.props(p.secHead)}><span {...stylex.props(p.secTitle)}>{title}</span>{aside && <span {...stylex.props(p.secAside)}>{aside}</span>}</div>{children}</section>;
export const Panel = ({ children }: { children: ReactNode }) => <aside {...stylex.props(p.panel)}>{children}</aside>;

// ---- facts: boxed tiles (Hayden kept the boxes), icon, label, value ----
const t = stylex.create({
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '1px', backgroundColor: color.line, borderRadius: radius.box, overflow: 'hidden' },
  three: { gridTemplateColumns: 'repeat(3, minmax(0,1fr))' },
  joined: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  tile: { display: 'grid', gridTemplateColumns: '16px minmax(0,1fr)', columnGap: space.s4, alignItems: 'center', minHeight: '52px', paddingBlock: space.s3, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, textAlign: 'left', cursor: 'pointer', color: color.text3 },
  wide: { gridColumn: '1 / -1' },
  label: { display: 'block', fontSize: size.xs, color: color.text3 },
  value: { display: 'block', fontSize: size.md, fontWeight: 500, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  add: { color: color.accentText },
  bad: { color: color.redText },
  today: { color: color.accentText },
});
export type Fact = { icon: string; label: string; value?: string; tone?: 'add' | 'bad' | 'today'; wide?: boolean };
export const Facts = ({ items, joined }: { items: Fact[]; joined?: boolean }) =>
  <div {...stylex.props(t.grid, items.length === 3 && t.three, joined && t.joined)}>{items.map(x =>
    <button key={x.label} {...stylex.props(t.tile, x.wide && t.wide)}><Icon name={x.icon} />
      <span><span {...stylex.props(t.label)}>{x.label}</span><span {...stylex.props(t.value, x.tone === 'add' && t.add, x.tone === 'bad' && t.bad, x.tone === 'today' && t.today, !x.value && t.add)}>{x.value || 'Add'}</span></span></button>)}</div>;

// ---- results: one joined bar, negatives left and positives right (hard rule) ----
// Every result has one meaning, and each meaning has one colour everywhere in the app:
//   bad (Not selling, Lost) red, none (No answer, Other agency, No decision, Withdrawn) grey,
//   later (Call back) amber, lead (Lead) violet, win (Appraisal, Listed with us, Sold) green.
// How strong that colour shows is the scheme, one for the whole app (Hayden picks): full, tint or quiet.
export type Meaning = 'bad' | 'none' | 'later' | 'lead' | 'win';
export type Scheme = 'full' | 'tint' | 'quiet';
const r = stylex.create({
  bar: { display: 'flex', gap: '2px', marginTop: '2px', borderBottomLeftRadius: radius.box, borderBottomRightRadius: radius.box, overflow: 'hidden' },
  alone: { marginTop: 0, borderRadius: radius.box },
  tall: { height: '52px' },
  btn: { flex: '1 1 0', minWidth: 0, height: '36px', borderWidth: 0, backgroundColor: color.raised, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', transitionProperty: 'filter, transform', transitionDuration: motion.quick, transitionTimingFunction: motion.ease, ':hover': { filter: 'brightness(1.12)' }, ':active': { transform: 'scale(0.97)' } },
  // full: the meaning colour fills the button
  fullBad: { backgroundColor: '#b91c1c', color: '#fff' }, fullLater: { backgroundColor: '#b45309', color: '#fff' }, fullLead: { backgroundColor: '#6d28d9', color: '#fff' }, fullWin: { backgroundColor: '#15803d', color: '#fff' },
  // tint: a dark tint of the meaning colour with the colour in the words
  tintBad: { backgroundColor: '#3a1d22', color: '#fca5a5' }, tintLater: { backgroundColor: '#3a2a16', color: '#fcd34d' }, tintLead: { backgroundColor: '#2c2145', color: '#c4b5fd' }, tintWin: { backgroundColor: '#163322', color: '#86efac' },
  // quiet: grey; the colour only in the words, and the win filled
  quietBad: { color: '#f87171' }, quietLater: { color: '#fbbf24' }, quietLead: { color: '#c4b5fd' }, quietWin: { backgroundColor: '#15803d', color: '#fff' },
});
const PICK: Record<Scheme, Record<Exclude<Meaning, 'none'>, keyof typeof r>> = {
  full: { bad: 'fullBad', later: 'fullLater', lead: 'fullLead', win: 'fullWin' },
  tint: { bad: 'tintBad', later: 'tintLater', lead: 'tintLead', win: 'tintWin' },
  quiet: { bad: 'quietBad', later: 'quietLater', lead: 'quietLead', win: 'quietWin' },
};
export type Result = { label: string; kind: Meaning };
export const Results = ({ items, scheme = 'quiet', alone, tall }: { items: Result[]; scheme?: Scheme; alone?: boolean; tall?: boolean }) =>
  <div {...stylex.props(r.bar, alone && r.alone)}>{items.map(x =>
    <button key={x.label} {...stylex.props(r.btn, tall && r.tall, x.kind !== 'none' && r[PICK[scheme][x.kind]])}>{x.label}</button>)}</div>;

// ---- notes ----
const n = stylex.create({
  item: { display: 'grid', gridTemplateColumns: '12px 1fr', columnGap: space.s3, rowGap: space.s1, alignItems: 'center' },
  dot: { width: '6px', height: '6px', borderRadius: '3px', backgroundColor: color.accentText },
  when: { fontSize: size.xs, color: color.text3 },
  body: { gridColumn: 2, fontSize: size.md, color: color.text1, lineHeight: 1.45 },
  box: { display: 'flex', alignItems: 'center', height: '40px', paddingInline: space.s4, borderRadius: radius.box, backgroundColor: color.surface, color: color.text3, fontSize: size.md, marginTop: space.s2 },
});
export const Notes = ({ at, body }: { at?: string; body?: string }) => <>
  {body && <div {...stylex.props(n.item)}><i {...stylex.props(n.dot)} /><span {...stylex.props(n.when)}>{at}</span><span {...stylex.props(n.body)}>{body}</span></div>}
  <div {...stylex.props(n.box)}>Add a note</div></>;
