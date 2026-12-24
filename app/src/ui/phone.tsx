// The parts the phone version is built from (24 Dec). A screen never sizes or places these itself.
//   PhonePage   a page over the one you were on (a person, a chat, a listing): back on the left, its own buttons on the
//               right, the main action pinned at the bottom. Swipe it right, or use the phone's back, to leave.
//   BottomSheet everything that was a pop up in the middle of the screen: comes up from the bottom, by your thumb. Pull it
//               down, tap outside or go back to close it. Built on Base UI's Drawer, which was already in the app.
//   PhoneMenu   a small menu, as a sheet with full width rows.
//   Tabs        the one switch between views of a screen.
//   Detail      one fact about someone, as a plain line: what it is, then what's known.
// 25 Dec (Hayden: "too messy, too many components and not enough space"): words sit straight on the page. A filled block is
// something you press or type in, nothing else; no line under every row; what isn't known isn't shown.
// Measurements everything shares: 16px in from the edge, 52px bars, 44px or more for anything you tap. docs/design/phone.md
import * as stylex from '@stylexjs/stylex';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Drawer } from '@base-ui/react/drawer';
import { color, size, space } from '../tokens.stylex';
import { Icon, type MenuItem } from './parts';
import { mo, out, useBoth } from './motion';
import { swipeAway, useLayer } from './stack';

const s = stylex.create({
  dim: { position: 'fixed', inset: 0, zIndex: 39, backgroundColor: color.shade },
  page: { position: 'fixed', top: 0, left: 0, right: 0, height: 'var(--app, 100dvh)', zIndex: 40, display: 'flex', flexDirection: 'column', backgroundColor: color.bg, color: color.text1, fontSize: size.md, touchAction: 'pan-y', boxShadow: `-1px 0 0 ${color.line}`, outline: 'none' },
  bar: { display: 'flex', alignItems: 'center', height: '52px', flexShrink: 0, boxSizing: 'content-box', paddingTop: 'env(safe-area-inset-top)', paddingLeft: '4px', paddingRight: '6px' },
  barLine: { borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  back: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', flexShrink: 0, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, cursor: 'pointer' },
  title: { flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s4 },
  h: { margin: 0, fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  acts: { display: 'flex', alignItems: 'center', flexShrink: 0 },
  body: { flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column' },
  still: { overflowY: 'hidden' },
  foot: { flexShrink: 0, backgroundColor: color.bg, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, paddingBottom: 'env(safe-area-inset-bottom)', ':empty': { display: 'none' } },
  icon: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', flexShrink: 0, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: { default: color.text1, ':disabled': color.text4 }, cursor: 'pointer' },
  iconOn: { color: color.accentText },
  // sheets
  shade: { position: 'fixed', inset: 0, zIndex: 65, backgroundColor: color.shade, opacity: 'calc(1 - var(--drawer-swipe-progress, 0))' },
  view: { position: 'fixed', top: 0, left: 0, right: 0, height: 'var(--app, 100dvh)', zIndex: 65, display: 'flex', alignItems: 'flex-end' },
  above: { zIndex: 80 },
  sheet: { position: 'relative', width: '100%', maxHeight: 'calc(100% - env(safe-area-inset-top) - 12px)', display: 'flex', flexDirection: 'column', backgroundColor: color.surface, color: color.text1, fontSize: size.md, outline: 'none', boxShadow: `0 -1px 0 ${color.lineStrong}`,
    transform: 'translateY(var(--drawer-swipe-movement-y, 0px))', transition: { default: 'transform 200ms cubic-bezier(0.25, 0.46, 0.45, 0.94)', ':is([data-swiping])': 'none' },
    '::after': { content: '""', position: 'absolute', left: 0, right: 0, top: '100%', height: '60px', backgroundColor: color.surface } },   // pulled up past its height, there's more sheet and not a gap
  grip: { height: '16px', display: 'grid', placeItems: 'center', flexShrink: 0, touchAction: 'none' },
  gripBar: { width: '36px', height: '4px', backgroundColor: color.lineStrong },
  head: { display: 'flex', alignItems: 'center', height: '48px', flexShrink: 0, paddingLeft: space.s5, paddingRight: '6px', touchAction: 'none' },
  headBack: { paddingLeft: '4px' },
  sheetT: { flexGrow: 1, margin: 0, fontSize: '17px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sheetB: { minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column', gap: '2px', paddingTop: space.s2, paddingBottom: 'max(8px, env(safe-area-inset-bottom))' },
  // --sheet-pad: a row that should run edge to edge (SheetRow) takes it back
  pad: { '--sheet-pad': '16px', paddingInline: '16px', paddingTop: '6px' },
  withFoot: { paddingBottom: space.s4 },
  sheetF: { display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0, paddingInline: '16px', paddingTop: space.s3, paddingBottom: 'max(12px, env(safe-area-inset-bottom))' },
  // menu rows
  mi: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '52px', flexShrink: 0, paddingInline: space.s5, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  miL: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  miOn: { fontWeight: 600 }, miBad: { color: color.badText }, miI: { width: '24px', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.text2 },
  dot: (c: string) => ({ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: c, flexShrink: 0 }),
  tick: { display: 'flex', color: color.accentText },
  // rows: two lines, always the same height, so a list reads as columns and more of it fits
  row: { position: 'relative', display: 'flex', alignItems: 'center', gap: space.s4, width: '100%', minHeight: '68px', flexShrink: 0, paddingInline: space.s5, paddingBlock: space.s3, borderWidth: 0, backgroundColor: { default: color.bg, ':hover': color.bg, ':active': color.surface }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  rowDone: { opacity: 0.55 },
  edge: (c: string) => ({ '::before': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', backgroundColor: c } }),
  words: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' },
  l1: { display: 'flex', alignItems: 'baseline', gap: space.s4, minWidth: 0 },
  l2: { display: 'flex', alignItems: 'center', gap: space.s4, minWidth: 0, fontSize: size.sm, color: color.text2 },
  name: { flexGrow: 1, flexShrink: 1, minWidth: '35%', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sub: { flexGrow: 1, flexShrink: 1, minWidth: '35%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  right: { flexShrink: 1, minWidth: 0, fontSize: size.sm, color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontVariantNumeric: 'tabular-nums' },
  hot: { color: color.lateText }, now: { color: color.accentText },
  chev: { flexShrink: 0, display: 'flex', color: color.text4, marginRight: '-4px' },
  thumb: { width: '44px', height: '44px', flexShrink: 0, objectFit: 'cover', backgroundColor: color.raised },
  dots: { display: 'inline-flex', alignItems: 'center', gap: space.s3, flexShrink: 0, maxWidth: '64%', overflow: 'hidden', fontSize: size.xs, color: color.text2 },
  dotS: (c: string) => ({ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: c, flexShrink: 0 }),
  dotL: { display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' },
  grp: { position: 'sticky', top: 0, zIndex: 3, display: 'flex', alignItems: 'center', gap: space.s3, width: '100%', height: '48px', flexShrink: 0, paddingInline: space.s5, paddingTop: space.s4, paddingBottom: 0, borderWidth: 0, backgroundColor: color.bg, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  grpHot: { color: color.lateText },
  grpSub: { fontWeight: 400, color: color.text3 },
  grpEnd: { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: space.s3, color: color.text3, fontWeight: 500, fontVariantNumeric: 'tabular-nums' },
  // tabs
  tabs: { display: 'flex', gap: '22px', flexShrink: 0, paddingInline: space.s5, paddingBottom: space.s3, overflowX: 'auto' },
  tab: { flex: '0 0 auto', height: '44px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text3, fontFamily: 'inherit', fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer' },
  // the word itself starts at the margin, so the row lines up with the title above and the names below whichever is chosen
  tabOn: { color: color.text1, boxShadow: `inset 0 -2px 0 ${color.accentText}` },
  // a dial screen: who they are at the top (it scrolls if there's a lot), everything you press at the bottom under a thumb
  dial: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
  dialTop: { flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column' },
  dock: { flexShrink: 0, display: 'flex', flexDirection: 'column', gap: space.s3, paddingInline: space.s5, paddingTop: space.s4, paddingBottom: space.s5 },
  // facts as plain lines, all starting at the same two edges
  dets: { display: 'flex', flexDirection: 'column', flexShrink: 0, paddingBlock: space.s2 },
  det: { display: 'flex', alignItems: 'flex-start', gap: space.s4, width: '100%', minHeight: '44px', flexShrink: 0, boxSizing: 'border-box', paddingInline: space.s5, paddingBlock: '11px', borderWidth: 0, backgroundColor: { default: 'transparent', ':active': color.surface }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, lineHeight: '22px', textAlign: 'left', cursor: 'pointer' },
  detStill: { cursor: 'default', backgroundColor: 'transparent' },
  detL: { width: '92px', flexShrink: 0, color: color.text3 },
  detV: { flexGrow: 1, minWidth: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden', overflowWrap: 'anywhere', fontVariantNumeric: 'tabular-nums' },
  detAdd: { color: color.accentText }, detHot: { color: color.lateText },
  detS: { display: 'block', color: color.text2, fontSize: size.sm, lineHeight: '20px', marginTop: '2px' },
  detE: { flexShrink: 0, color: color.text4, display: 'flex', alignItems: 'center', height: '22px', fontSize: size.sm },
  detEW: { color: color.accentText, fontWeight: 600 },
  chs: { display: 'flex', flexDirection: 'column', gap: space.s3, paddingBottom: space.s5 }, chsL: { color: color.text2, fontSize: size.sm, fontWeight: 600 }, chsB: { display: 'flex', flexWrap: 'wrap', gap: space.s3 },
  ch: { height: '40px', paddingInline: '14px', borderWidth: 0, backgroundColor: color.surface, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer' }, chOn: { backgroundColor: color.accent, color: color.onColour },
  // the two kinds of button: the one thing to do next, and everything else
  big: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', width: '100%', height: '56px', flexShrink: 0, boxSizing: 'border-box', paddingInline: space.s4, borderWidth: 0, backgroundColor: color.accent, color: color.onColour, fontFamily: 'inherit', fontSize: '18px', fontWeight: 600, fontVariantNumeric: 'tabular-nums', textDecoration: 'none', whiteSpace: 'nowrap', cursor: 'pointer' },
  quiet: { height: '48px', backgroundColor: color.raised, color: color.text1, fontSize: size.md },
  side: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0, 1fr)', gap: '2px' },
  // results after a call: two across, big enough to hit without looking
  res: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '2px' },
  resB: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', height: '56px', borderWidth: 0, color: color.onColour, fontFamily: 'inherit', fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer' },
  resW: { gridColumn: '1 / -1' }, resI: { display: 'flex', color: 'var(--ic)' },
  r_nothing: { backgroundColor: color.nothing, '--ic': color.nothingText }, r_bad: { backgroundColor: color.bad, '--ic': color.badText }, r_later: { backgroundColor: color.later, '--ic': color.laterText }, r_lead: { backgroundColor: color.lead, '--ic': color.leadText }, r_win: { backgroundColor: color.win, '--ic': color.winText }, r_none: { backgroundColor: color.none, '--ic': color.noneText },
  note: { display: 'block', width: '100%', minHeight: '48px', maxHeight: '132px', paddingInline: space.s4, paddingBlock: '12px', borderWidth: 0, borderRadius: 0, outline: 'none', resize: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontFamily: 'inherit', lineHeight: '24px' },
});

// a page's top bar and pinned bar can be filled from deep inside it (the person's name block fills both)
type Slots = { bar: HTMLElement | null; foot: HTMLElement | null; name: (v: string) => void };
const Slot = createContext<Slots | null>(null);
export const useSlots = () => useContext(Slot);
export const InBar = ({ children }: { children: ReactNode }) => { const x = useSlots(); return x?.bar ? createPortal(children, x.bar) : null; };
export const InFoot = ({ children }: { children: ReactNode }) => { const x = useSlots(); return x?.foot ? createPortal(children, x.foot) : null; };

// a big name at the top of a page moves up into the bar once it has scrolled out of sight, as on an iPhone
export function useNameInBar(name: string) { const x = useSlots(), ref = useRef<HTMLHeadingElement>(null), set = x?.name;
  useEffect(() => { const e = ref.current, root = e?.closest('[data-page-body]'); if (!e || !root || !set) return;
    const o = new IntersectionObserver(([v]) => set(v.isIntersecting || v.boundingClientRect.top > (v.rootBounds?.top ?? 0) ? '' : name), { root, threshold: 0 }); o.observe(e); return () => { o.disconnect(); set(''); }; }, [name, set]);
  return ref; }
// quiet: it was already the page you were on (coming back to it), so it doesn't slide in again
export function PhonePage({ title, label, onBack, actions, foot, children, line = false, still, quiet }: { title?: ReactNode; label: string; onBack: () => void; actions?: ReactNode; foot?: ReactNode; children: ReactNode; line?: boolean; still?: boolean; quiet?: boolean }) {
  const [up, setUp] = useState(''), [slow] = useState(!quiet);
  const box = useRef<HTMLElement>(null), dim = useRef<HTMLDivElement>(null), both = useBoth(box, out.push), both2 = useBoth(dim, out.dim), back = useRef(onBack); back.current = onBack;
  const [bar, setBar] = useState<HTMLElement | null>(null), [ft, setFt] = useState<HTMLElement | null>(null);
  const slots = useMemo(() => ({ bar, foot: ft, name: setUp }), [bar, ft]);
  useLayer(true, onBack);
  useEffect(() => box.current ? swipeAway(box.current, () => dim.current, () => back.current()) : undefined, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as HTMLElement).closest?.('input,textarea,[role=dialog]')) back.current(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return createPortal(<><div ref={both2} {...stylex.props(s.dim, slow && mo.dim)} />
    <section ref={both} role="region" aria-label={label} data-page="" {...stylex.props(s.page, slow && mo.push)}>
      <header {...stylex.props(s.bar, (line || !!up) && s.barLine)}><button {...stylex.props(s.back)} aria-label="Back" onClick={onBack}><Icon name="back" px={22} /></button>
        <div {...stylex.props(s.title)}>{typeof title === 'string' ? <h1 {...stylex.props(s.h)}>{title}</h1> : title}{up && <span aria-hidden="true" {...stylex.props(s.h, mo.shade)}>{up}</span>}</div>
        <div {...stylex.props(s.acts)}>{actions}<span ref={setBar} style={{ display: 'contents' }} /></div></header>
      <Slot.Provider value={slots}><div {...stylex.props(s.body, still && s.still)} data-page-body="">{children}</div></Slot.Provider>
      <div {...stylex.props(s.foot)} ref={setFt}>{foot}</div>
    </section></>, document.body);
}
// a button in a top bar: just the icon, in a full size space to tap
export const BarButton = ({ icon, label, onClick, on, disabled, px = 20 }: { icon: string; label: string; onClick: (el: HTMLElement) => void; on?: boolean; disabled?: boolean; px?: number }) =>
  <button {...stylex.props(s.icon, on && s.iconOn)} aria-label={label} disabled={disabled} onClick={e => onClick(e.currentTarget)}><Icon name={icon} px={px} /></button>;

export function BottomSheet({ title, label, onClose, onBack, onOutside, above, pad = true, role, foot, children }: { foot?: ReactNode; title?: string; label?: string; onClose: () => void; onBack?: () => void; onOutside?: () => void; above?: boolean; pad?: boolean; role?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), both = useBoth(box, out.sheet);
  useLayer(true, onBack || onClose);
  // the box asked for by autoFocus gets the keyboard; otherwise nothing is focused, so the keyboard doesn't jump up
  const first = useCallback(() => box.current?.contains(document.activeElement) ? false : box.current, []);
  return <Drawer.Root open modal onOpenChange={(o, d) => { if (!o) (d.reason === 'escape-key' && onBack ? onBack : d.reason !== 'escape-key' && onOutside ? onOutside : onClose)(); }}>
    <Drawer.VirtualKeyboardProvider><Drawer.Portal><Drawer.Backdrop ref={out.shade} data-sheet="shade" {...stylex.props(s.shade, above && s.above, mo.shade)} /><Drawer.Viewport {...stylex.props(s.view, above && s.above)}>
      <Drawer.Popup ref={both} data-sheet="sheet" {...(role ? { role } : {})} aria-label={label || title} {...stylex.props(s.sheet, mo.sheet)} initialFocus={first}>
        <div {...stylex.props(s.grip)}><i {...stylex.props(s.gripBar)} /></div>
        {title && <div {...stylex.props(s.head, !!onBack && s.headBack)}>{onBack && <button {...stylex.props(s.back)} aria-label={'Back: ' + title} onClick={onBack}><Icon name="back" px={20} /></button>}<h2 {...stylex.props(s.sheetT)}>{title}</h2><button {...stylex.props(s.icon)} aria-label="Close" onClick={onClose}><Icon name="x" px={18} /></button></div>}
        <Drawer.Content data-sheet-body="" {...stylex.props(s.sheetB, pad && s.pad, !!foot && s.withFoot)}>{children}</Drawer.Content>{foot && <div data-sheet-body="" {...stylex.props(s.sheetF)}>{foot}</div>}
      </Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.VirtualKeyboardProvider></Drawer.Root>;
}
export const PhoneMenu = ({ items, onPick, onClose, label = 'Choose' }: { items: (MenuItem & { icon?: ReactNode; bad?: boolean })[]; onPick: (v: string) => void; onClose: () => void; label?: string }) =>
  <BottomSheet label={label} role="menu" onClose={onClose} above pad={false}>{items.map(x => <button key={x.v} role={items.some(y => y.on) ? 'menuitemradio' : 'menuitem'} aria-checked={items.some(y => y.on) ? !!x.on : undefined} {...stylex.props(s.mi, x.on && s.miOn, x.bad && s.miBad)} onClick={() => onPick(x.v)}>
    {x.dot && <i {...stylex.props(s.dot(x.dot))} />}{x.icon && <span {...stylex.props(s.miI, x.bad && s.miBad)}>{typeof x.icon === 'string' ? <Icon name={x.icon} px={20} /> : x.icon}</span>}<span {...stylex.props(s.miL)}>{x.label}</span>{x.on && <span {...stylex.props(s.tick)}><Icon name="check" px={18} /></span>}</button>)}</BottomSheet>;

export function Tabs<T extends string>({ items, at, onPick, label }: { items: readonly { v: T; label: string; icon?: string }[]; at: T; onPick: (v: T) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = box.current?.querySelector<HTMLElement>('[aria-selected="true"]'), b = box.current; if (e && b && b.scrollWidth > b.clientWidth) b.scrollTo({ left: e.offsetLeft - (b.clientWidth - e.offsetWidth) / 2 }); }, [at]);
  return <div ref={box} {...stylex.props(s.tabs)} role="tablist" aria-label={label}>{items.map(x => <button key={x.v} role="tab" data-hit="" aria-selected={x.v === at} {...stylex.props(s.tab, x.v === at && s.tabOn)} onClick={() => onPick(x.v)}>{x.icon && <Icon name={x.icon} px={16} />}{x.label}</button>)}</div>;
}

// one person, home or task in a list. The name and what's next on the first line, where and what kind on the second.
export type DotKind = 'seller' | 'buyer' | 'both' | 'plain' | 'own';
const DOT: Record<DotKind, string> = { seller: 'var(--p-laterText)', buyer: 'var(--p-leadText)', both: 'var(--p-nothingText)', plain: 'var(--p-text3)', own: 'var(--p-winText)' };
export function Dots({ items, show = 2 }: { items: { kind: DotKind; label: string }[]; show?: number }) { if (!items.length) return null; const full = items.slice(0, items.length <= show ? show : show - 1), more = items.length - full.length;
  return <span {...stylex.props(s.dots)}>{full.map((x, i) => <span key={x.label + i} {...stylex.props(s.dotL)}><i {...stylex.props(s.dotS(DOT[x.kind]))} />{x.label}</span>)}{more > 0 && <span>+{more}</span>}</span>; }
export const PRow = ({ name, right, tone, sub, end, edge, on, done, photo, chev, row, label, onClick }: { name: ReactNode; right?: ReactNode; tone?: 'late' | 'today'; sub?: ReactNode; end?: ReactNode; edge?: string; on?: boolean; done?: boolean; photo?: string; chev?: boolean; row?: string; label?: string; onClick: () => void }) =>
  <button data-row={row} aria-label={label} {...stylex.props(s.row, !!edge && s.edge(edge), on && s.rowOn, done && s.rowDone)} onClick={onClick}>
    {photo && <img src={photo} alt="" loading="lazy" {...stylex.props(s.thumb)} />}
    <span {...stylex.props(s.words)}><span {...stylex.props(s.l1)}><b {...stylex.props(s.name)}>{name}</b>{right && <span {...stylex.props(s.right, tone === 'late' && s.hot, tone === 'today' && s.now)}>{right}</span>}</span>
      {(sub || end) && <span {...stylex.props(s.l2)}><span {...stylex.props(s.sub)}>{sub}</span>{end}</span>}</span>
    {chev && <span {...stylex.props(s.chev)}><Icon name="chev" px={16} /></span>}</button>;
// a group's name stays at the top while its people scroll under it. Its number only shows when it's folded, when you can't
// see what's in it (Hayden: never a number beside a title)
export const PGroup = ({ name, sub, n, edge, shut, onToggle }: { name: string; sub?: string; n?: number; edge?: string; shut?: boolean; onToggle?: () => void }) => { const body = <>{name}{sub && <span {...stylex.props(s.grpSub)}>{sub}</span>}{onToggle && <span {...stylex.props(s.grpEnd)}>{shut && n}{shut && <Icon name="chev" px={16} />}</span>}</>, hot = edge === 'var(--p-late)';
  return onToggle ? <button {...stylex.props(s.grp, hot && s.grpHot)} data-hit="" aria-expanded={!shut} onClick={onToggle}>{body}</button> : <div {...stylex.props(s.grp, hot && s.grpHot)}>{body}</div>; };

// one fact: what it is, what's known. add: nothing there yet, so the value says what to do in the link colour
export const Details = ({ children }: { children: ReactNode }) => <div {...stylex.props(s.dets)}>{children}</div>;
export const Detail = ({ label, value, sub, tone, end, chev, aria, onClick }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'add' | 'late'; end?: string; chev?: boolean; aria?: string; onClick?: (el: HTMLElement) => void }) => {
  const body = <><span {...stylex.props(s.detL)}>{label}</span><span {...stylex.props(s.detV, tone === 'add' && s.detAdd, tone === 'late' && s.detHot)}>{value}{sub && <span {...stylex.props(s.detS)}>{sub}</span>}</span>{(end || chev) && <span {...stylex.props(s.detE, !!end && s.detEW)}>{end || <Icon name="chev" px={16} />}</span>}</>;
  return onClick ? <button type="button" {...stylex.props(s.det)} aria-label={aria} onClick={e => onClick(e.currentTarget)}>{body}</button> : <div {...stylex.props(s.det, s.detStill)}>{body}</div>; };
// the one thing to do next (blue, full width), and the quieter ones beside each other under it
export const Big = ({ icon, quiet, href, onClick, children, label }: { icon?: string; quiet?: boolean; href?: string; onClick?: (e: React.MouseEvent) => void; children: ReactNode; label?: string }) => { const p = { ...stylex.props(s.big, quiet && s.quiet), 'aria-label': label, onClick }, body = <>{icon && <Icon name={icon} px={quiet ? 18 : 20} />}{children}</>;
  return href ? <a {...p} href={href}>{body}</a> : <button type="button" {...p}>{body}</button>; };
export const Beside = ({ children }: { children: ReactNode }) => <div data-kb-hide="" {...stylex.props(s.side)}>{children}</div>;
// how a call went. Negative on the left, positive on the right (hard rule), the best one across the bottom
export type PResult = { label: string; kind: 'nothing' | 'bad' | 'later' | 'lead' | 'win' | 'none'; icon?: string; on: () => void };
export const ResultGrid = ({ items }: { items: PResult[] }) => <div {...stylex.props(s.res)}>{items.map((x, i) => <button key={x.label} type="button" {...stylex.props(s.resB, s[('r_' + x.kind) as 'r_win'], i === items.length - 1 && items.length % 2 === 1 && s.resW)} onClick={x.on}>{x.icon && <span {...stylex.props(s.resI)}><Icon name={x.icon} px={20} /></span>}{x.label}</button>)}</div>;

// choices in a sheet: a word for what they're about, then the choices as chips that wrap, blue when they're on
export const Choices = ({ label, children }: { label: string; children: ReactNode }) => <div role="group" aria-label={label} {...stylex.props(s.chs)}><span {...stylex.props(s.chsL)}>{label}</span><div {...stylex.props(s.chsB)}>{children}</div></div>;
export const Choice = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => <button type="button" aria-pressed={on} {...stylex.props(s.ch, on && s.chOn)} onClick={onClick}>{children}</button>;

export const Dial = ({ children, dock, k }: { children: ReactNode; dock: ReactNode; k?: string | number }) => <div {...stylex.props(s.dial)}><div key={k} {...stylex.props(s.dialTop)}>{children}</div><div {...stylex.props(s.dock)}>{dock}</div></div>;
// a notes box one line tall that grows with what's typed, up to five lines
export function GrowNote({ value, onChange, onBlur, label = 'Notes', boxRef }: { value: string; onChange: (v: string) => void; onBlur?: (v: string) => void; label?: string; boxRef?: React.RefObject<HTMLTextAreaElement | null> }) {
  const own = useRef<HTMLTextAreaElement>(null), ref = boxRef || own;
  useLayoutEffect(() => { const e = ref.current; if (!e) return; e.style.height = '48px'; e.style.height = Math.min(132, e.scrollHeight) + 'px'; }, [value, ref]);
  return <textarea ref={ref} rows={1} {...stylex.props(s.note)} placeholder={label} aria-label={label} value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur ? e => onBlur(e.target.value) : undefined} />; }
