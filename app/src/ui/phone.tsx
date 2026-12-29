// The parts the phone version is built from (24 Dec). A screen never sizes or places these itself.
//   PhonePage   a page over the one you were on (a person, a chat, a listing): back on the left, its own buttons on the
//               right, the main action pinned at the bottom. Swipe it right, or use the phone's back, to leave.
//   BottomSheet everything that was a pop up in the middle of the screen: comes up from the bottom, by your thumb. Pull it
//               down, tap outside or go back to close it. Built on Base UI's Drawer, which was already in the app.
//   PhoneMenu   a small menu, as a sheet with full width rows.
//   Tabs        the one switch between views of a screen.
// Measurements everything shares: 16px in from the edge, 52px bars, 44px or more for anything you tap. docs/design/phone.md
import * as stylex from '@stylexjs/stylex';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Drawer } from '@base-ui/react/drawer';
import { color, size, space } from '../tokens.stylex';
import { Icon, type MenuItem } from './parts';
import { mo, out, useBoth } from './motion';
import { swipeAway, useLayer } from './stack';
import { InPop } from '../next/look';
import { cx } from './cx';

const s = stylex.create({
  dim: { position: 'fixed', inset: 0, zIndex: 39, backgroundColor: color.shade },
  page: { position: 'fixed', top: 0, left: 0, right: 0, height: 'var(--app, 100dvh)', zIndex: 40, display: 'flex', flexDirection: 'column', backgroundColor: color.bg, color: color.text1, fontSize: size.md, touchAction: 'pan-y', boxShadow: `-1px 0 0 ${color.line}`, outline: 'none' },
  bar: { display: 'flex', alignItems: 'center', height: '52px', flexShrink: 0, boxSizing: 'content-box', paddingTop: 'env(safe-area-inset-top)', paddingLeft: '4px', paddingRight: '6px' },
  // over a photo: only the arrow and the dots show, on the photo itself. Once the name has scrolled past, the bar fades in with it
  barOver: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 6, pointerEvents: 'none', color: color.text1, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: 'transparent', backgroundColor: 'transparent', transitionProperty: 'background-color, border-color', transitionDuration: '.12s' },
  barFull: { backgroundColor: color.bg, borderBottomColor: color.line },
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
  head: { display: 'flex', alignItems: 'center', height: '40px', flexShrink: 0, paddingLeft: space.s5, paddingRight: '6px', touchAction: 'none' },
  headBack: { paddingLeft: '4px' },
  sheetT: { flexGrow: 1, margin: 0, fontSize: size.md, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sheetB: { minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column', gap: '2px', paddingTop: space.s2, paddingBottom: 'max(8px, env(safe-area-inset-bottom))' },
  // --sheet-pad: a row that should run edge to edge (SheetRow) takes it back
  pad: { '--sheet-pad': '16px', paddingInline: '16px', paddingTop: 0 },
  withFoot: { paddingBottom: space.s4 },
  sheetF: { display: 'flex', gap: '2px', flexShrink: 0, paddingInline: '16px', paddingTop: space.s3, paddingBottom: 'max(12px, env(safe-area-inset-bottom))' },
  // menu rows
  mi: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '48px', flexShrink: 0, paddingInline: space.s5, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  miL: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  miOn: { fontWeight: 600 }, miI: { width: '24px', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.text2 },
  dot: (c: string) => ({ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: c, flexShrink: 0 }),
  tick: { display: 'flex', color: color.accentText },
  // rows: two lines, always the same height, so a list reads as columns and more of it fits
  row: { position: 'relative', display: 'flex', alignItems: 'center', gap: space.s4, width: '100%', minHeight: '64px', flexShrink: 0, paddingInline: space.s5, paddingBlock: space.s4, borderWidth: 0, backgroundColor: { default: color.bg, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md,
    '::after': { content: '""', position: 'absolute', left: space.s5, right: 0, bottom: 0, height: '1px', backgroundColor: color.line } },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  rowDone: { opacity: 0.55 },
  edge: (c: string) => ({ '::before': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px', backgroundColor: c } }),
  words: { flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' },
  l1: { display: 'flex', alignItems: 'baseline', gap: space.s4, minWidth: 0 },
  l2: { display: 'flex', alignItems: 'center', gap: space.s4, minWidth: 0, fontSize: size.sm, color: color.text2 },
  l2W: { flexWrap: 'wrap', rowGap: '3px' }, subW: { minWidth: 0, maxWidth: '100%' },   // the address always shows in full: tags that don't fit beside it go under it
  name: { flexGrow: 1, flexShrink: 1, minWidth: '35%', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  sub: { flexGrow: 1, flexShrink: 1, minWidth: '35%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  right: { flexShrink: 1, minWidth: 0, fontSize: size.sm, color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontVariantNumeric: 'tabular-nums' },
  hot: { color: color.lateText }, now: { color: color.accentText },
  chev: { flexShrink: 0, display: 'flex', color: color.text4, marginRight: '-4px' },
  thumb: { width: '44px', height: '44px', flexShrink: 0, objectFit: 'cover', backgroundColor: color.raised },
  dots: { display: 'inline-flex', alignItems: 'center', gap: space.s3, flexShrink: 0, maxWidth: '64%', overflow: 'hidden', fontSize: size.xs, color: color.text2 },
  dotS: (c: string) => ({ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: c, flexShrink: 0 }),
  dotL: { display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' },
  grp: { position: 'sticky', top: 0, zIndex: 3, display: 'flex', alignItems: 'center', gap: space.s3, width: '100%', height: '44px', paddingTop: '8px', boxSizing: 'border-box', flexShrink: 0, paddingInline: space.s5, borderWidth: 0, backgroundColor: color.bg, color: color.text2, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  grpDot: (c: string) => ({ width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0, backgroundColor: c }),
  grpSub: { fontWeight: 400, color: color.text3 },
  grpEnd: { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: space.s3, color: color.text3, fontWeight: 500, fontVariantNumeric: 'tabular-nums' },
  turn: { display: 'flex', transition: { default: 'none', '@media (prefers-reduced-motion: no-preference)': 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)' } }, shut: { transform: 'rotate(-90deg)' },
  // tabs
  iconLast: { order: 9 },
  tabs: { display: 'flex', gap: '2px', flexShrink: 0, paddingInline: space.s5, paddingTop: '6px', marginTop: '-6px', paddingBottom: space.s4, overflowX: 'auto' },
  tab: { flex: '0 0 auto', height: '32px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, paddingInline: '11px', borderWidth: 0, backgroundColor: 'transparent', color: color.text3, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 500, whiteSpace: 'nowrap', cursor: 'pointer' },
  tabOn: { backgroundColor: color.raised, color: color.text1 },
  // a dial screen: who they are at the top (it scrolls if there's a lot), everything you press at the bottom under a thumb
  dial: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
  dialTop: { flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column' },
  dock: { flexShrink: 0, display: 'flex', flexDirection: 'column', gap: space.s3, paddingInline: space.s5, paddingTop: space.s3, paddingBottom: space.s4, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line },
  note: { display: 'block', width: '100%', minHeight: '44px', maxHeight: '132px', paddingInline: space.s4, paddingBlock: '10px', borderWidth: 0, borderRadius: 0, outline: 'none', resize: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontFamily: 'inherit', lineHeight: '24px' },
});

// a page's top bar and pinned bar can be filled from deep inside it (the person's name block fills both)
type Slots = { bar: HTMLElement | null; foot: HTMLElement | null; name: (v: string) => void; over: (v: boolean) => void };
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
export function PhonePage({ title, label, onBack, actions, foot, children, line = true, still, quiet }: { title?: ReactNode; label: string; onBack: () => void; actions?: ReactNode; foot?: ReactNode; children: ReactNode; line?: boolean; still?: boolean; quiet?: boolean }) {
  const [up, setUp] = useState(''), [over, setOver] = useState(false), [slow] = useState(!quiet);
  const box = useRef<HTMLElement>(null), dim = useRef<HTMLDivElement>(null), both = useBoth(box, out.push), both2 = useBoth(dim, out.dim), back = useRef(onBack); back.current = onBack;
  const [bar, setBar] = useState<HTMLElement | null>(null), [ft, setFt] = useState<HTMLElement | null>(null);
  const slots = useMemo(() => ({ bar, foot: ft, name: setUp, over: setOver }), [bar, ft]);
  useLayer(true, onBack);
  useEffect(() => box.current ? swipeAway(box.current, () => dim.current, () => back.current()) : undefined, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as HTMLElement).closest?.('input,textarea,[role=dialog]')) back.current(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return createPortal(<><div ref={both2} {...stylex.props(s.dim, slow && mo.dim)} />
    <section ref={both} role="region" aria-label={label} data-page="" data-over={over ? (up ? 'name' : 'photo') : undefined} {...stylex.props(s.page, slow && mo.push)}>
      <header {...stylex.props(s.bar, over ? s.barOver : (line || !!up) && s.barLine, over && !!up && s.barFull)}><button {...stylex.props(s.back)} aria-label="Back" onClick={onBack}><Icon name="back" px={22} /></button>
        <div {...stylex.props(s.title)}>{up || over ? null : typeof title === 'string' ? <h1 {...stylex.props(s.h)}>{title}</h1> : title}{up && <span aria-hidden="true" {...stylex.props(s.h, mo.shade)}>{up}</span>}</div>
        <div {...stylex.props(s.acts)}>{!over && actions}<span ref={setBar} style={{ display: 'contents' }} /></div></header>
      <Slot.Provider value={slots}><div {...stylex.props(s.body, still && s.still)} data-page-body="">{children}</div></Slot.Provider>
      <div {...stylex.props(s.foot)} ref={setFt}>{foot}</div>
    </section></>, document.body);
}
// a button in a top bar: just the icon, in a full size space to tap
export const BarButton = ({ icon, label, onClick, on, disabled, px = 20, last }: { last?: boolean; icon: string; label: string; onClick: (el: HTMLElement) => void; on?: boolean; disabled?: boolean; px?: number }) =>
  <button {...stylex.props(s.icon, on && s.iconOn, last && s.iconLast)} aria-label={label} disabled={disabled} onClick={e => onClick(e.currentTarget)}><Icon name={icon} px={px} /></button>;

export function BottomSheet({ title, label, onClose, onBack, onOutside, above, pad = true, role, foot, children, next }: { next?: boolean; foot?: ReactNode; title?: string; label?: string; onClose: () => void; onBack?: () => void; onOutside?: () => void; above?: boolean; pad?: boolean; role?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), both = useBoth(box, out.sheet);
  useLayer(true, onBack || onClose);
  // the box asked for by autoFocus gets the keyboard; otherwise nothing is focused, so the keyboard doesn't jump up
  const first = useCallback(() => box.current?.contains(document.activeElement) ? false : box.current, []);
  const n = (p: object, c: string) => next ? cx(p, c) : p;
  return <InPop.Provider value={!!next}><Drawer.Root open modal onOpenChange={(o, d) => { if (!o) (d.reason === 'escape-key' && onBack ? onBack : d.reason !== 'escape-key' && onOutside ? onOutside : onClose)(); }}>
    <Drawer.VirtualKeyboardProvider><Drawer.Portal><Drawer.Backdrop ref={out.shade} data-sheet="shade" {...stylex.props(s.shade, above && s.above, mo.shade)} /><Drawer.Viewport {...stylex.props(s.view, above && s.above)}>
      <Drawer.Popup ref={both} data-sheet="sheet" {...(role ? { role } : {})} aria-label={label || title} {...n(stylex.props(s.sheet, mo.sheet), 'np')} initialFocus={first}>
        <div {...stylex.props(s.grip)}><i {...stylex.props(s.gripBar)} /></div>
        {title && <div {...stylex.props(s.head, !!onBack && s.headBack)}>{onBack && <button {...stylex.props(s.back)} aria-label={'Back: ' + title} onClick={onBack}><Icon name="back" px={20} /></button>}<h2 {...stylex.props(s.sheetT)}>{title}</h2><button {...stylex.props(s.icon)} aria-label="Close" onClick={onClose}><Icon name="x" px={18} /></button></div>}
        <Drawer.Content data-sheet-body="" {...n(stylex.props(s.sheetB, pad && !next && s.pad, !!foot && !next && s.withFoot), 'np-in')}>{children}</Drawer.Content>{foot && (next ? <div data-sheet-body="" className="np-f">{foot}</div> : <div data-sheet-body="" {...stylex.props(s.sheetF)}>{foot}</div>)}
      </Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.VirtualKeyboardProvider></Drawer.Root></InPop.Provider>;
}
export const PhoneMenu = ({ items, onPick, onClose, label = 'Choose' }: { items: (Omit<MenuItem, 'icon'> & { icon?: ReactNode })[]; onPick: (v: string) => void; onClose: () => void; label?: string }) =>
  <BottomSheet label={label} role="menu" onClose={onClose} above pad={false}>{items.map(x => <button key={x.v} role={items.some(y => y.on) ? 'menuitemradio' : 'menuitem'} aria-checked={items.some(y => y.on) ? !!x.on : undefined} {...stylex.props(s.mi, x.on && s.miOn)} onClick={() => onPick(x.v)}>
    {x.dot && <i {...stylex.props(s.dot(x.dot))} />}{x.icon && <span {...stylex.props(s.miI)}>{x.icon}</span>}<span {...stylex.props(s.miL)}>{x.label}</span>{x.on && <span {...stylex.props(s.tick)}><Icon name="check" px={18} /></span>}</button>)}</BottomSheet>;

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
export const PRow = ({ name, right, tone, sub, end, edge, on, done, photo, chev, row, label, whole, onClick }: { whole?: boolean; name: ReactNode; right?: ReactNode; tone?: 'late' | 'today'; sub?: ReactNode; end?: ReactNode; edge?: string; on?: boolean; done?: boolean; photo?: string; chev?: boolean; row?: string; label?: string; onClick: () => void }) =>
  <button data-row={row} aria-label={label} {...stylex.props(s.row, !!edge && s.edge(edge), on && s.rowOn, done && s.rowDone)} onClick={onClick}>
    {photo && <img src={photo} alt="" loading="lazy" {...stylex.props(s.thumb)} />}
    <span {...stylex.props(s.words)}><span {...stylex.props(s.l1)}><b {...stylex.props(s.name)}>{name}</b>{right && <span {...stylex.props(s.right, tone === 'late' && s.hot, tone === 'today' && s.now)}>{right}</span>}</span>
      {(sub || end) && <span {...stylex.props(s.l2, whole && s.l2W)}><span {...stylex.props(s.sub, whole && s.subW)}>{sub}</span>{end}</span>}</span>
    {chev && <span {...stylex.props(s.chev)}><Icon name="chev" px={16} /></span>}</button>;
// a group's name stays at the top while its people scroll under it. Its number only shows when it's folded, when you can't
// see what's in it (Hayden: never a number beside a title)
export const PGroup = ({ name, sub, n, edge, shut, onToggle }: { name: string; sub?: string; n?: number; edge?: string; shut?: boolean; onToggle?: () => void }) => { const body = <>{edge && <i {...stylex.props(s.grpDot(edge))} />}{name}{sub && <span {...stylex.props(s.grpSub)}>{sub}</span>}{onToggle && <span {...stylex.props(s.grpEnd)}>{shut && n}<span {...stylex.props(s.turn, shut && s.shut)}><Icon name="down" px={16} /></span></span>}</>;
  return onToggle ? <button {...stylex.props(s.grp)} data-hit="" aria-expanded={!shut} onClick={onToggle}>{body}</button> : <div {...stylex.props(s.grp)}>{body}</div>; };

export const Dial = ({ children, dock, k }: { children: ReactNode; dock: ReactNode; k?: string | number }) => <div {...stylex.props(s.dial)}><div key={k} {...stylex.props(s.dialTop)}>{children}</div><div {...stylex.props(s.dock)}>{dock}</div></div>;
// a notes box one line tall that grows with what's typed, up to five lines
export function GrowNote({ value, onChange, onBlur, label = 'Notes', boxRef }: { value: string; onChange: (v: string) => void; onBlur?: (v: string) => void; label?: string; boxRef?: React.RefObject<HTMLTextAreaElement | null> }) {
  const own = useRef<HTMLTextAreaElement>(null), ref = boxRef || own;
  useLayoutEffect(() => { const e = ref.current; if (!e) return; e.style.height = '44px'; e.style.height = Math.min(132, e.scrollHeight) + 'px'; }, [value, ref]);
  return <textarea ref={ref} rows={1} {...stylex.props(s.note)} placeholder={label} aria-label={label} value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur ? e => onBlur(e.target.value) : undefined} />; }
