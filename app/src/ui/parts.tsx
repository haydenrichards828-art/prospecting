// The parts every screen is built from. Each part owns its look; screens pass data, never styles (Linear's lesson:
// styling from outside a part is how a design drifts). Colours, sizes and spacing come only from tokens.stylex.ts.
import { calm, mo, out, flow, push, pageChanged, useBoth, useLit } from './motion';
import { useKept } from './keep';
import { Count } from './count';
import { ageOf, onDay } from '../live';
import { Box } from './box';
import { LOGO } from '../theme';
import * as stylex from '@stylexjs/stylex';
import { InPop, isNext } from '../next/look';
import { cx } from './cx';
import { Fragment, createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent as RPointerEvent } from 'react';
import { color, size, space, radius, box } from '../tokens.stylex';
import { ICONS } from './icons';
import { fmtPh } from '../phone';
import { Menu as BMenu } from '@base-ui/react/menu';
import { useLayer, useNarrow } from './stack';
import { flushSync } from 'react-dom';
import { BottomSheet, BarButton, Dots, InBar, InFoot, PGroup, PhoneMenu, PhonePage, PRow, useNameInBar } from './phone';
export { useNarrow } from './stack';
// stylex reads these from this file (it can't follow plain constants imported from elsewhere); same values as ui/motion.ts
const WIDE = 160, THIN = 48;   // the menu open and folded to icons. 160 fits its longest name with room to spare; 216 was a third empty (Hayden, 26 Dec: thinner)
const MOVE = '@media (prefers-reduced-motion: no-preference)', EASE = 'cubic-bezier(0.23, 1, 0.32, 1)', FOLD_SIDE = 'linear(0, .005 1.6%, .022 3.4%, .049 5.3%, .09 7.5%, .174 11.3%, .377 19.4%, .467 23.1%, .556 27.2%, .63 30.9%, .689 34.4%, .741 37.8%, .79 41.6%, .831 45.3%, .872 50%, .907 55%, .935 60.3%, .957 66.3%, .973 72.5%, .985 79.7%, 1)';   // FOLD_SIDE is Linear's sidebar spring (420, 38)
const PEEK = 'linear(0, .004 1%, .019 2.4%, .044 3.8%, .084 5.5%, .163 8.3%, .359 14.5%, .452 17.6%, .546 21%, .628 24.5%, .698 27.9%, .757 31.4%, .81 35.2%, .852 39%, .891 43.4%, .924 48.6%, .949 54.1%, .967 60.3%, .98 67.2%, .989 75.2%, 1)';   // 900, 60: the folded menu at the left edge (node tools/spring.js 900 60)

// Copy is drawn in two parts so it can turn into a tick once it has copied (base.css). No other icon moves (24 Dec).
const PARTS: Record<string, [string, string][]> = {
  copy: [['M9 9h10v10H9zM5 15V5h10', 'cp'], ['M5 12l5 5 9-10', 'ok']],
};
// solid: the page you're on, filled in with the logo's own blue (Hayden, 29 Dec). Icons that are only lines have a drawing of their own
const SOLID: Record<string, string> = {
  mobile: 'M8 1.2h8A2.8 2.8 0 0 1 18.8 4v16a2.8 2.8 0 0 1-2.8 2.8H8A2.8 2.8 0 0 1 5.2 20V4A2.8 2.8 0 0 1 8 1.2zM10.5 18v1.8h3V18z',
  house: 'M12 2.9 2.1 10.6V20a1 1 0 0 0 1 1h6.4v-6h5v6h6.4a1 1 0 0 0 1-1v-9.4z', check: 'M12 1.8a10.2 10.2 0 1 0 0 20.4 10.2 10.2 0 0 0 0-20.4zM17.7 9.3l-6.6 6.9a1.1 1.1 0 0 1-1.6 0l-3.2-3.2 1.6-1.6 2.4 2.4 5.8-6z',
  chart: 'M2.5 10.5h5V21h-5zM9.5 3h5v18h-5zM16.5 13.5h5V21h-5z', letterbox: 'M7 2.1h5.6v2.2H9.2v1.9H17a4 4 0 0 1 4 4V21H3V10.6A4.4 4.4 0 0 1 7 6.2zM6 12.4v2.2h5.4v-2.2z',
  help: 'M12 1.8a10.2 10.2 0 1 0 0 20.4 10.2 10.2 0 0 0 0-20.4zM10.9 15.9h2.2v2.2h-2.2zM8.2 9.6a3.8 3.8 0 1 1 5.6 3.3c-.6.3-.8.6-.8 1.2v.3h-2v-.4c0-1.4.7-2.2 1.7-2.8a1.8 1.8 0 1 0-2.6-1.6z',
  warn: 'M12 2.2a1.2 1.2 0 0 0-1 .6L1.5 20.1a1.2 1.2 0 0 0 1 1.8h19a1.2 1.2 0 0 0 1-1.8L13 2.8a1.2 1.2 0 0 0-1-.6zM10.9 9.2h2.2v5.6h-2.2zM10.9 16.6h2.2v2.2h-2.2z' };
export function Icon({ name, px = 16, solid }: { name: string; px?: number; solid?: boolean }) {
  const parts = PARTS[name], own = solid && SOLID[name];
  if (own) return <svg width={px} height={px} viewBox="0 0 24 24" fill={LOGO.blue} fillRule="evenodd" aria-hidden="true" data-ic={name}><path d={own} /></svg>;
  return <svg width={px} height={px} viewBox="0 0 24 24" fill={solid ? LOGO.blue : 'none'} fillRule="evenodd" stroke={solid ? LOGO.blue : 'currentColor'} strokeWidth={solid && name === 'gear' ? 0.6 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-ic={name}>
    {parts ? parts.map(([d, k]) => <path key={k} d={d} className={'ic-' + k} pathLength={k === 'ok' ? 1 : undefined} />) : <path d={ICONS[name] || ''} />}</svg>;
}

// Back (HAY-108, Hayden 13 Dec): the arrow has no box and the title is part of the same button, so tapping the arrow
// or the title goes back. Every back arrow in the app uses this part.
const bk = stylex.create({
  b: { display: 'inline-flex', alignItems: 'center', gap: space.s2, minWidth: 0, height: '40px', marginLeft: '-6px', paddingInline: '6px', borderWidth: 0, borderRadius: radius.control,
    backgroundColor: 'transparent', color: { default: color.text1, ':hover': color.accentText, ':disabled': color.text4 }, font: 'inherit', fontWeight: 'inherit', fontSize: 'inherit', letterSpacing: 'inherit',
    cursor: { default: 'pointer', ':disabled': 'default' }, outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` }, flexShrink: 1, textAlign: 'left' },
  ic: { display: 'flex', flexShrink: 0 },
  t: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  rich: { display: 'flex', alignItems: 'center', gap: space.s4, minWidth: 0, overflow: 'hidden' },   // a tile and two lines (a task's header)
  tall: { height: 'auto', paddingBlock: space.s1 },
  sub: { flexShrink: 0, color: color.text2, fontSize: size.sm, fontWeight: 400, letterSpacing: 0, marginLeft: space.s2 },
});
export function Back({ onClick, label, children, sub, px = 18, rich }: { onClick: () => void; label?: string; children?: ReactNode; sub?: ReactNode; px?: number; rich?: boolean }) {
  return <button type="button" {...stylex.props(bk.b, rich && bk.tall)} onClick={onClick} aria-label={label}><span {...stylex.props(bk.ic)}><Icon name="back" px={px} /></span>{children != null && <span {...stylex.props(rich ? bk.rich : bk.t)}>{children}</span>}{sub != null && sub !== '' && <span {...stylex.props(bk.sub)}>{sub}</span>}</button>;
}

// Bin (HAY-108, Hayden 13 Dec "do the same thing with the bin icons"): a bin is just the icon, no box behind it, not even
// on hover. Grey at rest, red under the finger or pointer. Every bin in the app uses this part.
const bn = stylex.create({
  b: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, flexShrink: 0, height: '36px', minWidth: '36px', padding: 0, borderWidth: 0,
    backgroundColor: 'transparent', color: { default: color.text3, ':hover': color.badText }, font: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` } },
  small: { height: '24px', minWidth: '28px' },
  word: { color: { default: color.badText, ':hover': color.badText }, paddingInline: space.s1 },
});
export function Bin({ onClick, label, px = 16, small, children }: { onClick: (e: React.MouseEvent) => void; label: string; px?: number; small?: boolean; children?: ReactNode }) {
  return <button type="button" data-hit="" {...stylex.props(bn.b, small && bn.small, children != null && bn.word)} onClick={onClick} aria-label={children != null ? undefined : label} data-tip={label}><Icon name="bin" px={px} />{children}</button>;
}


// ---- frame ----
const f = stylex.create({
  app: { display: 'grid', gridTemplateColumns: 'auto minmax(0,1fr) auto', height: '100%', overflow: 'clip', backgroundColor: color.side, color: color.text1, fontSize: size.md },
  // 24 Dec (Hayden's recording: "this could be improved"): folding slides. The icons don't move at all, their words fade and
  // the board's left edge glides over while its right edge stays put. This is the one place a width animates: it has to,
  // or what's on the right of the board would jump. Computers only, a phone has tabs along the bottom instead.
  side: { width: `${WIDE}px`, overflow: 'visible', backgroundColor: color.side, display: 'flex', flexDirection: 'column', padding: space.s3, gap: space.s1, minHeight: 0, transition: { default: 'none', [MOVE]: `width 320ms ${FOLD_SIDE}` } },
  sideMini: { width: `${THIN}px` },
  // folded, and the pointer is at the left edge: the whole menu slides out over the icons and the page, one solid piece, laid
  // out in full before it moves. Measured in Linear (25 Dec, Hayden's recording: "the animation is not good enough, a bit slow"):
  // theirs is a separate panel that only ever slides. Ours used to widen the icons strip, so its words faded in over each other
  // and, on the way out, its background went first and left them lying on the list. Its spring is 900, 60, a third quicker than Linear's.
  peek: { position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 70, borderRightWidth: '1px', borderRightStyle: 'solid', borderRightColor: color.line, boxShadow: `4px 0 16px ${color.shade}`, boxSizing: 'border-box', visibility: 'hidden', willChange: 'transform',
    opacity: { default: 0, [MOVE]: 1 }, transform: { default: 'none', [MOVE]: 'translateX(calc(-100% - 20px))' }, transition: { default: 'opacity 100ms ease-out, visibility 0s 100ms', [MOVE]: `transform 290ms ${PEEK}, visibility 0s 290ms` } },
  peekOn: { visibility: 'visible', opacity: 1, transform: { default: 'none', [MOVE]: 'translateX(0)' }, transition: { default: 'opacity 100ms ease-out', [MOVE]: `transform 290ms ${PEEK}` } },
  brand: { display: 'flex', alignItems: 'center', gap: '9px', height: '40px', paddingLeft: '5px', fontSize: size.md, fontWeight: 600, marginBottom: space.s3 },   // the logo's middle sits over the icons' middle, the name over their words
  logo: { width: '20px', height: '20px', borderRadius: radius.control, backgroundColor: color.accent, display: 'grid', placeItems: 'center', color: color.onColour },
  nav: { display: 'flex', alignItems: 'center', gap: space.s4, height: '32px', paddingInline: space.s3, borderRadius: radius.control, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, fontSize: size.md, fontWeight: 500, cursor: 'pointer', textAlign: 'left', width: '100%', position: 'relative' },
  navSub: { paddingLeft: '36px' }, navIc: { display: 'flex', flexShrink: 0, marginInline: '-1px' },
  flyWrap: { position: 'relative' },
  // 24 Dec (HAY-146): square and flush against the sidebar's edge, its name level with the button it came from, so it reads
  // as that button opening out. Each page has its icon (the same as the phone's More), the open page is soft blue.
  fly: { position: 'absolute', left: `calc(100% + ${space.s3})`, top: 0, zIndex: 60, minWidth: '184px', paddingBottom: space.s2, flexDirection: 'column', backgroundColor: color.raised },
  flyHead: { display: 'flex', alignItems: 'center', height: box.row, paddingInline: space.s4, fontSize: size.sm, fontWeight: 600, color: color.text2 },
  flyItem: { display: 'flex', alignItems: 'center', gap: space.s4, height: box.row, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, fontWeight: 500, cursor: 'pointer', textAlign: 'left', outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` }, outlineOffset: '-2px' },
  flyIc: { display: 'flex', flexShrink: 0, color: color.text3 },
  flyOn: { color: color.text1, fontWeight: 600 },
  flyIcOn: { color: color.accentText },
  navCount: { position: 'absolute', top: '8px', right: '8px', transition: { default: 'none', [MOVE]: `top 320ms ${FOLD_SIDE}, right 320ms ${FOLD_SIDE}` }, minWidth: '16px', height: '16px', paddingInline: '4px', borderRadius: '8px', boxSizing: 'border-box', display: 'grid', placeItems: 'center', backgroundColor: color.bad, color: color.onColour, fontSize: '10px', fontWeight: 600, lineHeight: 1, flexShrink: 0 },
  navCountMini: { top: '2px', right: '-3px', minWidth: '14px', height: '14px', fontSize: '9px', paddingInline: '3px', borderRadius: '7px' },   // sub item words line up with their parent's words (icon 16 + gap 12 + padding 8)
  navOn: { color: color.text1, fontWeight: 600 },   /* the page you're on: its icon filled in blue, no box, the same as the phone's tabs (Hayden, 29 Dec) */
  grow: { flexGrow: 1, minWidth: 0 },
  navLab: { flexGrow: 1, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', transition: 'opacity 160ms ease-out 40ms, visibility 0s' },
  labOff: { opacity: 0, visibility: 'hidden', pointerEvents: 'none', transition: 'opacity 90ms ease-out, visibility 0s 90ms' },   // still there, so it can fade; hidden from a screen reader and the keyboard
  chevBtn: { position: 'absolute', right: '4px', top: '5px', display: 'grid', placeItems: 'center', width: '22px', height: '22px', borderRadius: radius.control, color: color.text3, backgroundColor: { default: 'transparent', ':hover': color.raised }, transition: { default: 'background-color 150ms ease-out, opacity 160ms ease-out 40ms', [MOVE]: `background-color 150ms ease-out, opacity 160ms ease-out 40ms, transform 160ms ${EASE}` } },
  chevShut: { transform: 'rotate(-90deg)' },
  miniArrow: { display: 'grid', placeItems: 'center', flexShrink: 0, transition: { default: 'none', [MOVE]: `transform 320ms ${FOLD_SIDE}` } },
  miniArrowOn: { transform: 'rotate(180deg)' },
  miniBtn: { marginLeft: 'auto', display: 'grid', placeItems: 'center', width: '26px', height: '26px', borderWidth: 0, borderRadius: radius.control, color: color.text3, cursor: 'pointer', backgroundColor: { default: 'transparent', ':hover': color.hover } },
  brandMini: { flexDirection: 'column', height: 'auto', gap: space.s2, paddingInline: 0 },
  main: { display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, overflow: 'hidden', backgroundColor: color.bg, margin: { default: '4px 4px 4px 0', '@media (max-width: 700px)': 0 }, borderWidth: { default: '1px', '@media (max-width: 700px)': 0 }, borderStyle: 'solid', borderColor: color.line },   /* the board sits in a thin frame so where it ends is clear (Hayden, 14 Dec, back after trying without) */   // the board runs to the edges; one line keeps the sidebar apart (Hayden, 14 Dec: no border round the screen)
  head: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingInline: space.s5, backgroundColor: color.bg, color: color.text1, flexShrink: 0, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },   // a line under the top bar (Hayden, 14 Dec)   // same as the page (Hayden, 12 Dec: the blue bar didn't look nice)
  title: { fontSize: size.xl, fontWeight: 600, margin: 0, flexGrow: 1, letterSpacing: '-0.02em' },
  search: { display: 'flex', alignItems: 'center', gap: space.s3, height: '32px', width: '220px', paddingInline: space.s4, borderRadius: radius.control, backgroundColor: color.surface, color: color.text3, fontSize: size.sm },
  addBtn: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderRadius: radius.control, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, cursor: 'pointer' },
  body: { flexGrow: 1, overflow: 'auto', minHeight: 0 },
  // phones: a 52px bar (title 16px in, its buttons as plain icons), the screen, then the tabs. docs/design/phone.md
  appN: { display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: color.bg, color: color.text1, fontSize: size.md },
  mainN: { flexGrow: 1 },
  headN: { display: 'flex', alignItems: 'center', flexShrink: 0, height: '52px', boxSizing: 'content-box', paddingTop: 'env(safe-area-inset-top)', paddingLeft: space.s5, paddingRight: '6px', backgroundColor: color.bg },
  headBack: { paddingLeft: '4px' },
  headLine: { borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  titleN: { flexGrow: 1, margin: 0, fontSize: size.xl, fontWeight: 600, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  backN: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', flexShrink: 0, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, cursor: 'pointer' },
  subN: { flexShrink: 0, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  findN: { flexGrow: 1, minWidth: 0, display: 'flex' },
  cancel: { height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: 'transparent', color: color.accentText, fontFamily: 'inherit', fontSize: size.md, fontWeight: 600, cursor: 'pointer', flexShrink: 0 },
  tabs: { display: 'flex', flexShrink: 0, backgroundColor: color.side, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.line, paddingBottom: 'env(safe-area-inset-bottom)', paddingInline: space.s2 },
  tab: { flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', height: '54px', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text3, fontFamily: 'inherit', fontSize: size.xs, fontWeight: 500, cursor: 'pointer' },
  tabOn: { color: color.text1, fontWeight: 600 },
  tabIc: { position: 'relative', width: '48px', height: '26px', display: 'grid', placeItems: 'center' },
  tabIcOn: { color: color.accentText },
  tabN: { position: 'absolute', top: '-3px', left: 'calc(50% + 6px)', minWidth: '17px', height: '17px', paddingInline: '4px', boxSizing: 'border-box', borderRadius: '8px', display: 'grid', placeItems: 'center', backgroundColor: color.late, color: color.onColour, fontSize: '11px', fontWeight: 600, lineHeight: 1 },
  more2: { gridTemplateColumns: 'repeat(2, minmax(0,1fr))' },
  more: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: '2px' },
  mrow: { display: 'flex', alignItems: 'center', gap: space.s4, height: '48px', flexShrink: 0, paddingInline: space.s5, borderWidth: 0, backgroundColor: 'transparent', color: color.text2, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, textAlign: 'left', cursor: 'pointer' },
  mtOn: { backgroundColor: color.selected, color: color.selectedText },
  mtIc: { display: 'flex', color: color.accentText }, mtIcOn: { color: color.selectedText },
  mt: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space.s3, height: '88px', borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', textAlign: 'center' },
});

export function Frame({ side, title, children, panel, actions, sub, onBack, onAdd, addLabel = 'Add a person', search, bottom, searching, lead, scene = '', bar }: { bar?: (search: ReactNode) => ReactNode; scene?: string; side: ReactNode; title: string; children: ReactNode; panel?: ReactNode; actions?: ReactNode; sub?: ReactNode; lead?: ReactNode; onBack?: () => void; onAdd?: () => void; addLabel?: string; search?: ReactNode; bottom?: ReactNode; searching?: boolean }) {
  const narrow = useNarrow(), [find, setFind] = useState(false), open = find || !!searching, was = useRef(title);
  if (was.current !== title) { was.current = title; pageChanged(); }   // a panel that comes or goes with the page doesn't slide
  const [mini, setMiniS] = useState(() => { try { return localStorage.getItem('dp_mini') === '1'; } catch { return false; } });
  // which screen is showing, so its list is where you left it when you come back ('' starts at the top)
  const kept = useKept(scene);
  const [over, setOver] = useState(false), [keep, setKeep] = useState(false), wait = useRef(0), gone = useRef(0);
  useEffect(() => { if (!mini || narrow) { setOver(false); return; } setKeep(false);
    // resting at the very edge, not passing over it on the way out of the window
    const mv = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.buttons) return; if (e.clientX <= 3) { clearTimeout(gone.current); if (!wait.current) wait.current = window.setTimeout(() => setOver(true), 50); } else if (wait.current) { clearTimeout(wait.current); wait.current = 0; }
      if (e.clientX > WIDE + 24) { clearTimeout(gone.current); setOver(false); } };   // clearly gone back to the page: it leaves at once, like Linear's
    const off = () => { clearTimeout(wait.current); wait.current = 0; }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOver(false); };
    document.addEventListener('pointermove', mv, { passive: true }); document.documentElement.addEventListener('pointerleave', off); document.addEventListener('keydown', key);
    return () => { off(); document.removeEventListener('pointermove', mv); document.documentElement.removeEventListener('pointerleave', off); document.removeEventListener('keydown', key); }; }, [mini, narrow]);
  const leave = () => { clearTimeout(gone.current); gone.current = window.setTimeout(() => setOver(false), 100); }, stay = () => clearTimeout(gone.current);   // just slipped off its edge: a moment to come back
  // Keep it open: the menu stays exactly where it is while the page moves over beside it, then the sidebar underneath takes over
  useEffect(() => { if (!keep) return; const t = window.setTimeout(() => setKeep(false), 340); return () => clearTimeout(t); }, [keep]);
  const setMini = (v: boolean) => { if (!v && over) setKeep(true); dispatchEvent(new CustomEvent('v2fold', { detail: v ? WIDE - THIN : 0 })); setMiniS(v); try { localStorage.setItem('dp_mini', v ? '1' : ''); } catch { /* */ } };
  const shut = () => { setFind(false); (document.activeElement as HTMLElement)?.blur(); dispatchEvent(new Event('v2clearsearch')); };
  useLayer(narrow && open, shut);   // the phone's back leaves the search
  // focused in the same tap (flushSync), or an iPhone won't bring the keyboard up
  const openFind = () => { flushSync(() => setFind(true)); (document.querySelector('input[aria-label="Search everything"]') as HTMLInputElement | null)?.focus(); };
  if (narrow) { return <div {...stylex.props(f.appN)}>
      <main {...stylex.props(f.main, f.mainN)}>
        {bar && !open ? <header>{bar(<BarButton icon="search" label="Search everything" onClick={openFind} />)}</header> : <header {...stylex.props(f.headN, !!onBack && !open && f.headBack, (!sub || open) && f.headLine)}>
          {open ? <><div {...stylex.props(f.findN)}>{search}</div><button {...stylex.props(f.cancel)} onClick={shut}>Cancel</button></>
            : <>{onBack && <button {...stylex.props(f.backN)} aria-label={'Back: ' + title} onClick={onBack}><Icon name="back" px={22} /></button>}<h1 {...stylex.props(f.titleN)}>{title}</h1>{actions}
              <BarButton icon="search" label="Search everything" onClick={() => { flushSync(() => setFind(true)); (document.querySelector('input[aria-label="Search everything"]') as HTMLInputElement | null)?.focus(); }} />
              {onAdd && <BarButton icon="plus" px={22} label={addLabel} onClick={onAdd} />}</>}
        </header>}
        {sub && !open && !bar && <div {...stylex.props(f.subN)}>{sub}</div>}
        <div ref={kept} {...stylex.props(f.body)}>{children}</div></main>
      {bottom}{panel}</div>; }
  const head = bar ? <header>{bar(search)}</header> : <header {...stylex.props(f.head)}>{lead}{onBack ? <h1 {...stylex.props(f.title)}><Back onClick={onBack} label={'Back: ' + title}>{title}</Back></h1> : <h1 {...stylex.props(f.title)}>{title}</h1>}
      {actions}{search || <div {...stylex.props(f.search)}><Icon name="search" px={14} />Search everything</div>}
      <button {...stylex.props(f.addBtn)} aria-label={addLabel} data-tip={addLabel} onClick={onAdd}><Icon name="plus" /></button></header>;
  return <div {...stylex.props(f.app)}>
    <nav ref={flow} data-to={mini ? THIN : WIDE} {...stylex.props(f.side, mini && f.sideMini)}><Mini.Provider value={{ mini, real: mini, setMini }}>{side}</Mini.Provider></nav>
    {(mini || keep) && <div ref={flow} data-peek={over || keep ? 'on' : 'off'} role="navigation" aria-label="Menu" onPointerLeave={leave} onPointerEnter={stay} {...stylex.props(f.side, f.peek, (over || keep) && f.peekOn)}><Mini.Provider value={{ mini: false, real: true, setMini }}>{side}</Mini.Provider></div>}
    <main {...stylex.props(f.main)}>{head}<div ref={kept} {...stylex.props(f.body)}>{children}</div></main>
    {panel}
  </div>;
}
// the tabs along the bottom on a phone, and More with everything else as a grid of tiles
export const BottomTabs = ({ items }: { items: { icon: string; label: string; on?: boolean; count?: number; onClick: () => void }[] }) =>
  <nav {...stylex.props(f.tabs)} data-kb-hide="" aria-label="Pages">{items.map(x => <button key={x.label} {...stylex.props(f.tab, x.on && f.tabOn)} aria-current={x.on ? 'page' : undefined} onClick={x.onClick}><span {...stylex.props(f.tabIc, x.on && f.tabIcOn)}><Icon name={x.icon} px={22} solid={x.on} />{x.count != null && <Count still n={x.count} xs={f.tabN} label={`${x.count} need you`} />}</span><span>{x.label}</span></button>)}</nav>;
export function MoreSheet({ items, onClose }: { items: { icon: string; label: string; on?: boolean; onClick: () => void }[]; onClose: () => void }) {
  const big = items.slice(0, 6), rest = items.slice(6);
  return <Sheet title="More" onClose={onClose}><div {...stylex.props(f.more, big.length < 5 && f.more2)}>{big.map(x => <button key={x.label} {...stylex.props(f.mt, x.on && f.mtOn)} onClick={() => { onClose(); x.onClick(); }}><span {...stylex.props(f.mtIc, x.on && f.mtIcOn)}><Icon name={x.icon} px={22} /></span><span>{x.label}</span></button>)}</div>
    {rest.map(x => <button key={x.label} {...stylex.props(f.mrow)} onClick={() => { onClose(); x.onClick(); }}><Icon name={x.icon} px={18} />{x.label}</button>)}</Sheet>; }
// the sidebar can fold to icons only (Hayden, 13 Dec); the button by the name folds and unfolds it
// mini: showing icons only right now. real: folded, even while it's out over the page (then the button at the bottom keeps it open)
const Mini = createContext<{ mini: boolean; real: boolean; setMini: (v: boolean) => void }>({ mini: false, real: false, setMini: () => {} });
export const Brand = () => { const { mini } = useContext(Mini);
  return <div {...stylex.props(f.brand)}><Logo /><span {...stylex.props(f.navLab, mini && f.labOff)}>Prospect</span></div>; };
// the Prospect logo, the same drawing as the current app (js/05 LOGO2): a house in a speech bubble
export const Logo = ({ px = 22 }: { px?: number }) => <svg width={px} height={px} viewBox="0 0 24 24" aria-hidden="true" style={{ flex: 'none' }}>
  <rect x="2" y="2.2" width="20" height="15.6" rx="4.2" fill={LOGO.blue} /><path d="M5.2 16.8 4.4 22.4 10.6 17.4z" fill={LOGO.blue} stroke={LOGO.blue} strokeWidth="1" strokeLinejoin="round" />
  <rect x="15.3" y="5.3" width="1.7" height="3.4" rx=".4" fill={LOGO.white} /><path d="M5.8 9.9 12 5l6.2 4.9" fill="none" stroke={LOGO.white} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  <path d="M6.9 9.4 12 5.4l5.1 4v6.3H6.9z" fill={LOGO.white} /><path d="M10.5 15.7v-4a.4.4 0 0 1 .4-.4h2.2a.4.4 0 0 1 .4.4v4z" fill={LOGO.blue} /></svg>;
// at the bottom of the sidebar (Hayden, 13 Dec): fold to icons only, or open again
export const MiniToggle = () => { const { mini, real, setMini } = useContext(Mini);
  return <button {...stylex.props(f.nav)} onClick={() => setMini(!real)} aria-label={real ? 'Show the sidebar' : 'Icons only'} data-tip={real ? 'Show the sidebar' : 'Icons only'} data-tip-side="right">
    <span {...stylex.props(f.miniArrow, real && f.miniArrowOn)}><Icon name="left" /></span><span {...stylex.props(f.navLab, mini && f.labOff)}>{real && !mini ? 'Keep it open' : 'Icons only'}</span></button>; };
// shut / onToggle: a parent with sub pages (Pipeline) gets an arrow that folds them away
// fly: with the sidebar on icons only, hovering this shows its sub pages beside it (Hayden, 14 Dec: Leads, Appraisals and
// Listings must still be one move away)
export const NavItem = ({ icon, label, on, sub, onClick, shut, onToggle, count, fly, kidOn, onMini }: { icon?: string; kidOn?: boolean; onMini?: () => void; label: string; on?: boolean; sub?: boolean; onClick?: () => void; shut?: boolean; onToggle?: () => void; count?: number; fly?: { icon?: string; label: string; on?: boolean; onClick: () => void }[] }) => {
  const { mini } = useContext(Mini); if (mini && sub) return null;
  const btn = <NavBtn icon={icon} label={label} on={on || kidOn || (mini && (kidOn || !!fly?.some(x => x.on)))} sub={sub} onClick={mini && onMini ? onMini : onClick} shut={shut} onToggle={onToggle} count={count} mini={mini} tip={!(mini && fly)} />;
  if (!fly) return btn;
  // the safe triangle (base.css .fly::before) runs from the pointer to the sub pages, so it follows the pointer over the parent
  const aim = (e: RPointerEvent<HTMLDivElement>) => { const fl = e.currentTarget.lastElementChild as HTMLElement | null; if (!fl || fl.contains(e.target as Node)) return;
    const r = fl.getBoundingClientRect(); fl.style.setProperty('--tx', Math.round(80 + e.clientX - r.left) + 'px'); fl.style.setProperty('--ty', Math.round(e.clientY - r.top) + 'px'); };
  // Tab went past the pages to Stock (24 Dec): Chrome picks where Tab goes before it draws the pages that focus revealed, and
  // in the moment focus is between the parent and a page neither is focused, so the page counts as hidden. Tab or the right
  // arrow on the parent holds the pages open (data-kb) and steps into them; it lets go once focus leaves the group.
  const into = (e: React.KeyboardEvent<HTMLDivElement>) => { if (!mini || e.target !== e.currentTarget.firstElementChild || !((e.key === 'Tab' && !e.shiftKey) || e.key === 'ArrowRight')) return;
    const first = e.currentTarget.querySelector<HTMLElement>('[role="menuitem"]'); if (first) { e.preventDefault(); e.currentTarget.setAttribute('data-kb', ''); first.focus(); } };
  const left = (e: React.FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) e.currentTarget.removeAttribute('data-kb'); };
  return <div {...withClass(stylex.props(f.flyWrap), "flyp")} onPointerMove={aim} onKeyDown={into} onBlur={left} onPointerLeave={e => e.currentTarget.removeAttribute('data-shut')}>{btn}{mini && <div role="menu" aria-label={label} {...withClass(stylex.props(f.fly), "fly")}>
    <div {...stylex.props(f.flyHead)}>{label}</div>
    {fly.map(x => <button key={x.label} role="menuitem" aria-current={x.on ? 'page' : undefined} {...stylex.props(f.flyItem, x.on && f.flyOn)} onClick={e => { e.currentTarget.blur(); e.currentTarget.closest('.flyp')?.setAttribute('data-shut', ''); x.onClick(); }}>{x.icon && <i {...stylex.props(f.flyIc, x.on && f.flyIcOn)}><Icon name={x.icon} solid={x.on} /></i>}<span {...stylex.props(f.navLab)}>{x.label}</span></button>)}</div>}</div>; };
const withClass = (p: { className?: string }, c: string) => ({ ...p, className: ((p.className || '') + ' ' + c).trim() });   // stylex's className would replace a plain one
const NavBtn = ({ icon, label, on, sub, onClick, shut, onToggle, count, mini, tip = true }: { icon?: string; label: string; on?: boolean; sub?: boolean; onClick?: () => void; shut?: boolean; onToggle?: () => void; count?: number; mini: boolean; tip?: boolean }) => {
  return <button {...stylex.props(f.nav, sub && f.navSub, on && f.navOn)} onClick={onClick} aria-current={on ? 'page' : undefined} aria-label={mini ? label : undefined} data-tip={mini && tip ? label : undefined} data-tip-side="right" data-tip-slow="">
    {icon && <i {...stylex.props(f.navIc)}><Icon name={icon} px={18} solid={on} /></i>}<span {...stylex.props(f.navLab, mini && f.labOff)}>{label}</span>
    {count != null && <Count still n={count} xs={[f.navCount, mini && f.navCountMini]} label={`${count} need you`} />}
    {onToggle && <span role="button" tabIndex={mini ? -1 : 0} aria-label={shut ? `Show ${label} pages` : `Hide ${label} pages`} aria-expanded={!shut} {...stylex.props(f.chevBtn, shut && f.chevShut, mini && f.labOff)}
      onClick={e => { e.stopPropagation(); onToggle(); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onToggle(); } }}><Icon name="down" px={14} /></span>}</button>; };
export const Grow = () => <div {...stylex.props(f.grow)} />;

// ---- lists: group bar and one line rows ----
const l = stylex.create({
  cols: { display: 'grid', gridTemplateColumns: 'minmax(180px,1.1fr) minmax(160px,1fr) 220px', alignItems: 'center', columnGap: space.s5, paddingInline: space.s5 },
  colHead: { height: '28px', fontSize: size.xs, color: color.text3, fontWeight: 500 },
  group: { display: 'flex', alignItems: 'center', gap: space.s3, width: '100%', height: '32px', flexShrink: 0, marginTop: '2px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', textAlign: 'left' },
  chev: { marginLeft: 'auto', display: 'flex', color: color.text3, transition: { default: 'none', [MOVE]: `transform 160ms ${EASE}` } },
  chevShut: { transform: 'rotate(-90deg)' },
  edge: (c: string) => ({ boxShadow: `inset 3px 0 0 ${c}` }),
  count: { minWidth: '20px', height: '18px', paddingInline: space.s2, borderRadius: radius.control, backgroundColor: color.raised, color: color.text2, fontSize: size.xs, fontWeight: 600, display: 'grid', placeItems: 'center' },
  countHot: { backgroundColor: color.late, color: color.onColour },
  row: { height: '44px', marginTop: '2px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, width: '100%', textAlign: 'left', cursor: 'pointer', fontSize: size.md },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, boxShadow: 'inset 2px 0 0 var(--p-selectedText)' },
  name: { fontWeight: 600, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  next: { display: 'flex', gap: space.s3, alignItems: 'baseline', whiteSpace: 'nowrap', overflow: 'hidden' },
  nextWhen: { color: color.text3, fontSize: size.sm },
  late: { color: color.lateText },
});
export const ColHead = ({ cols }: { cols: string[] }) => <div {...stylex.props(l.cols, l.colHead)}>{cols.map(c => <span key={c}>{c}</span>)}</div>;
export const GroupBar = ({ name, n, edge, hot, shut, onToggle }: { name: string; n?: number; edge?: string; hot?: boolean; shut?: boolean; onToggle?: () => void }) => useNarrow() ? <PGroup name={name} n={n} edge={edge} shut={shut} onToggle={onToggle} /> :
  <button {...stylex.props(l.group, edge ? l.edge(edge) : null)} onClick={onToggle} aria-expanded={!shut}>{name}{n != null && <span {...stylex.props(l.count, hot && l.countHot)}>{n}</span>}
    {onToggle && <span {...stylex.props(l.chev, shut && l.chevShut)}><Icon name="down" /></span>}</button>;
export const Row = ({ name, place, next, when, late, on, onClick }: { name: string; place: string; next: string; when?: string; late?: boolean; on?: boolean; onClick: () => void }) =>
  <button {...stylex.props(l.cols, l.row, on && l.rowOn)} onClick={onClick}>
    <span {...stylex.props(l.name)}>{name}</span><span {...stylex.props(l.dim)}>{place}</span>
    <span {...stylex.props(l.next)}><b {...stylex.props(late && l.late)}>{next}</b>{when && <span {...stylex.props(l.nextWhen, late && l.late)}>{when}</span>}</span>
  </button>;

// ---- the person panel ----
const p = stylex.create({
  panel: { position: 'relative', width: '460px', backgroundColor: color.bg, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' },
  popShade: { position: 'fixed', inset: 0, zIndex: 38, backgroundColor: color.shade },
  popBox: { position: 'fixed', zIndex: 39, top: 'var(--pop-t, 8vh)', left: 'var(--pop-l, 30vw)', right: 'var(--pop-r, 8vw)', bottom: 'var(--pop-b, 8vh)', width: 'auto', maxHeight: 'none', borderLeftWidth: 0 },
  edge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '6px', cursor: 'col-resize', zIndex: 5, backgroundColor: { default: 'transparent', ':hover': color.accent } },
  top: { paddingBlock: space.s5, paddingInline: space.s5, display: 'flex', flexDirection: 'column', gap: space.s2, backgroundColor: color.bg },
  nameRow: { display: 'flex', alignItems: 'center', gap: space.s3 },
  name: { fontSize: size.xl, fontWeight: 600, letterSpacing: '-0.02em', margin: 0, flexGrow: 1 },
  tags: { display: 'flex', gap: space.s2, marginBlock: space.s2 },
  tag: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '22px', paddingInline: space.s3, borderRadius: radius.control, backgroundColor: color.raised2, fontSize: size.xs, fontWeight: 600, color: color.text2 },
  dot: (c: string) => ({ width: '6px', height: '6px', borderRadius: '3px', backgroundColor: c }),
  role: { color: color.warnText },
  sub: { color: color.text2, fontSize: size.md },
  faint: { color: color.text3, fontSize: size.sm },
  tagAdd: { color: color.text3, gap: '4px' },
  stBtn: { borderWidth: 0, cursor: 'pointer', color: color.text1, fontFamily: 'inherit', backgroundColor: { default: color.raised2, ':hover': color.raised3 } },
  toolOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  tool: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: 'transparent', color: color.text2, cursor: 'pointer', ':hover': { color: color.text1, backgroundColor: color.hover } },
  close: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text2, cursor: 'pointer' },
  chips: { display: 'flex', flexWrap: 'wrap', gap: space.s1, marginTop: space.s3 },
  bare: { padding: 0, borderWidth: 0, backgroundColor: 'transparent', cursor: 'pointer', display: 'inline-flex', '--tag': { default: null, ':hover': color.raised3 } },   // the tag inside lights (24 Dec: these didn't answer the pointer, so they didn't look like buttons)
  tagChip: { cursor: 'default', color: color.text1, paddingRight: 0, gap: space.s1 },
  tagX: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: { default: color.text3, ':hover': color.text1 }, cursor: 'pointer', padding: 0 },
  chip: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '28px', paddingInline: space.s4, borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text2, fontSize: size.sm, cursor: 'pointer' },
  chipVal: { color: color.text1, fontWeight: 500 },
  callRow: { display: 'grid', gridTemplateColumns: '1fr 44px', gap: space.s1, marginTop: space.s4 },
  topN: { display: 'flex', flexDirection: 'column', paddingInline: space.s5, paddingTop: '2px', paddingBottom: space.s3, flexShrink: 0 },
  headP: { display: 'flex', alignItems: 'flex-start', gap: space.s4 }, whoP: { flexGrow: 1, minWidth: 0 },
  nameN: { margin: 0, fontSize: '24px', fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.2, overflowWrap: 'anywhere' },
  whereN: { display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '6px', color: color.text2, fontSize: size.md },
  tagsN: { display: 'flex', flexWrap: 'wrap', columnGap: '6px', rowGap: '12px', marginTop: space.s5 },
  tagN: { display: 'inline-flex', alignItems: 'center', gap: '7px', height: '30px', paddingInline: '10px', borderWidth: 0, backgroundColor: color.raised, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 500, whiteSpace: 'nowrap', cursor: 'pointer' },
  tagAddN: { width: '30px', paddingInline: 0, justifyContent: 'center', color: color.text2 }, dotN: { width: '6px', height: '6px' },
  midN: { marginInline: '-16px', marginTop: space.s5, marginBottom: '-12px' },
  chipsN: { display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0,1fr)', gap: '1px', marginTop: space.s4, backgroundColor: color.line },
  chipN: { display: 'flex', alignItems: 'center', gap: space.s4, minWidth: 0, height: '52px', paddingInline: space.s4, borderWidth: 0, backgroundColor: color.surface, color: color.text1, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer' },
  chipIc: { display: 'flex', flexShrink: 0, color: color.text3 }, chipW: { minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1px' }, chipL: { fontSize: size.xs, color: color.text3 }, chipV: { fontSize: size.sm, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  footN: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 56px', gap: '2px', paddingInline: space.s5, paddingBlock: space.s3 },
  callN: { height: '48px', fontSize: '16px' },
  call: { height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', gap: space.s3, borderWidth: 0, borderRadius: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.md, fontWeight: 650, fontVariantNumeric: 'tabular-nums', cursor: 'pointer' },
  msg: { height: '44px', display: 'grid', placeItems: 'center', textDecoration: 'none', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, cursor: 'pointer' },
  secTitleOn: { display: 'inline-flex', alignItems: 'center', gap: space.s3, color: color.text1, fontWeight: 600 },
  secTile: { width: { default: '24px', '@media (max-width: 700px)': '16px' }, height: '24px', display: 'grid', placeItems: 'center', color: { default: color.onColour, '@media (max-width: 700px)': 'var(--sc)' }, flexShrink: 0 },
  st_lead: { backgroundColor: { default: color.lead, '@media (max-width: 700px)': 'transparent' }, '--sc': color.leadText }, st_win: { backgroundColor: { default: color.win, '@media (max-width: 700px)': 'transparent' }, '--sc': color.winText }, st_later: { backgroundColor: { default: color.later, '@media (max-width: 700px)': 'transparent' }, '--sc': color.laterText }, st_accent: { backgroundColor: { default: color.accent, '@media (max-width: 700px)': 'transparent' }, '--sc': color.accentText }, st_nothing: { backgroundColor: { default: color.nothing, '@media (max-width: 700px)': 'transparent' }, '--sc': color.nothingText },
  section: { flexShrink: 0, paddingInline: space.s5, paddingBlock: { default: space.s5, '@media (max-width: 700px)': '10px' }, backgroundColor: color.bg, display: 'flex', flexDirection: 'column', gap: space.s3 },
  secHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: { default: '20px', '@media (max-width: 700px)': '24px' } },
  secTitle: { fontSize: size.sm, fontWeight: 600, color: color.text2 },
  secAside: { fontSize: size.xs, color: color.text3, display: 'flex', alignItems: 'center', gap: space.s2 },
  pips: { display: 'flex', gap: '2px' },
  pip: { width: '10px', height: '6px', backgroundColor: color.raised2 },
  pipOn: { backgroundColor: color.winText },
  secBtn: { height: '24px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});
// on a phone the person's top bar steps through the list they were opened from; the app says where they are in it
export const StepCtx = createContext<{ i: number; n: number; name?: string; onGo: (k: number) => void } | null>(null);
// a chip in the panel's top row (Follow up, Appraisal): label then value
export const TopChip = ({ icon, label, value, onClick }: { icon: string; label: string; value: string; onClick: (el: HTMLElement) => void }) => useNarrow() ? <button {...stylex.props(p.chipN)} onClick={e => onClick(e.currentTarget)} aria-haspopup="dialog" aria-label={`${label}: ${value}`}><span {...stylex.props(p.chipIc)}><Icon name={icon} px={18} /></span><span {...stylex.props(p.chipW)}><span {...stylex.props(p.chipL)}>{label}</span><span {...stylex.props(p.chipV)}>{value}</span></span></button> :
  <button {...stylex.props(p.chip)} onClick={e => onClick(e.currentTarget)} aria-haspopup="dialog" aria-label={`${label}: ${value}`}>{label} <span {...stylex.props(p.chipVal)}>{value}</span></button>;
export type TopActs = { onStatus?: (el: HTMLElement) => void; onRole?: (el: HTMLElement) => void; onFollowUp?: (el: HTMLElement) => void; onTag?: (el: HTMLElement) => void; onRemoveTag?: (t: string) => void; extra?: ReactNode };
export function PanelTop({ name, role, status, statusColor, address, spoke, spokeAt, phone, followUp, tags, onClose, tools, acts = {}, noClose, mid, shot, facts = true }: { mid?: ReactNode; shot?: ReactNode; facts?: boolean; name: string; role: string; status: string; statusColor: string; address: string; spoke: string; spokeAt?: string; phone: string; followUp?: string; tags?: string[]; onClose: () => void; tools?: ReactNode; acts?: TopActs; noClose?: boolean }) {
  const tel = phone.split(/\s*[,/;]\s*/)[0].replace(/[^\d+]/g, ''), narrow = useNarrow(), step = useContext(StepCtx), topRef = useRef<HTMLDivElement>(null), nameRef = useNameInBar(name);
  useEffect(() => { topRef.current?.closest('[data-page-body]')?.scrollTo(0, 0); }, [step?.i]);
  if (narrow) { const kind = role === 'Seller' ? 'seller' : role === 'Buyer' ? 'buyer' : role === 'Buying and selling' ? 'both' : 'plain';
    return <div ref={topRef} {...stylex.props(p.topN)}>
      <InBar>{step && step.n > 1 && step.i >= 0 && <><BarButton icon="upc" label="Previous person" disabled={step.i <= 0} onClick={() => step.onGo(step.i - 1)} /><BarButton icon="down" label="Next person" disabled={step.i >= step.n - 1} onClick={() => step.onGo(step.i + 1)} /></>}{tools}</InBar>
      <div {...stylex.props(p.headP)}><div {...stylex.props(p.whoP)}><h2 ref={nameRef} {...stylex.props(p.nameN)}>{name}</h2>
      <div {...stylex.props(p.whereN)}>{address && <span>{address}</span>}{spoke && <span {...stylex.props(p.faint)}><Spoke txt={spoke} at={spokeAt} /></span>}</div></div>{shot}</div>
      <div ref={flow} {...stylex.props(p.tagsN)}>
        <button data-hit="" {...stylex.props(p.tagN)} onClick={e => acts.onStatus?.(e.currentTarget)} aria-haspopup="menu" aria-label={`Stage: ${status}. Change`}><i {...stylex.props(p.dot(statusColor))} />{status}</button>
        <button data-hit="" {...stylex.props(p.tagN)} onClick={e => acts.onRole?.(e.currentTarget)} aria-haspopup="menu" aria-label={`Role: ${role}. Change`}><i {...stylex.props(g.dot, g[kind], p.dotN)} />{role}</button>
        {(tags || []).map(t => <button key={t} data-hit="" {...stylex.props(p.tagN)} aria-label={`Tag ${t}. Change tags`} onClick={e => acts.onTag?.(e.currentTarget)}><i {...stylex.props(g.dot, g.own, p.dotN)} />{t}</button>)}
        {acts.onTag && <button data-hit="" {...stylex.props(p.tagN, p.tagAddN)} onClick={e => acts.onTag?.(e.currentTarget)} aria-haspopup="dialog" aria-label="Add a tag"><Icon name="plus" px={14} /></button>}</div>
      {mid && <div {...stylex.props(p.midN)}>{mid}</div>}
      {facts && (acts.onFollowUp || acts.extra) && <div {...stylex.props(p.chipsN)}>{acts.onFollowUp && <TopChip icon="clock" label="Follow up" value={followUp || 'Set a date'} onClick={acts.onFollowUp} />}{acts.extra}</div>}
      <InFoot><div data-kb-hide="" {...stylex.props(p.footN)}><a {...stylex.props(p.call, p.callN)} href={tel ? `tel:${tel}` : undefined}><Icon name="phone" px={18} />{fmtPh(phone) || phone || 'No number'}</a><a {...stylex.props(p.msg, p.callN)} href={tel ? `sms:${tel}` : undefined} aria-label="Text them"><Icon name="msg" px={20} /></a></div></InFoot>
    </div>; }
  return <div {...stylex.props(p.top)}>
    <div {...stylex.props(p.nameRow)}><h2 {...stylex.props(p.name)}>{name}</h2>{tools}{!noClose && <button {...stylex.props(p.close)} aria-label="Close" onClick={onClose}><Icon name="x" /></button>}</div>
    <div ref={flow} {...stylex.props(p.tags)}>
      <button {...stylex.props(p.tag, p.stBtn)} onClick={e => acts.onStatus?.(e.currentTarget)} aria-haspopup="menu" aria-label={`Stage: ${status}. Change`}><i {...stylex.props(p.dot(statusColor))} />{status}</button>
      <button {...stylex.props(p.bare)} onClick={e => acts.onRole?.(e.currentTarget)} aria-haspopup="menu" aria-label={`Role: ${role}. Change`}><Tag kind={role === 'Seller' ? 'seller' : role === 'Buyer' ? 'buyer' : role === 'Buying and selling' ? 'both' : 'plain'}>{role}</Tag></button>
      {/* stage first, then the tags (role and their own), then + to add one (Hayden, 14 Dec) */}
      {(tags || []).map(t => <button key={t} {...stylex.props(p.bare)} aria-label={`Tag ${t}. Change tags`} onClick={e => acts.onTag?.(e.currentTarget)}><Tag kind="own">{t}</Tag></button>)}
      <button {...stylex.props(p.tag, p.stBtn, p.tagAdd)} onClick={e => acts.onTag?.(e.currentTarget)} aria-haspopup="dialog" aria-label="Add a tag"><Icon name="plus" px={12} />Tag</button></div>
    <span {...stylex.props(p.sub)}>{address}</span><span {...stylex.props(p.faint)}><Spoke txt={spoke} at={spokeAt} /></span>
    <div {...stylex.props(p.chips)}>
      <button {...stylex.props(p.chip)} onClick={e => acts.onFollowUp?.(e.currentTarget)} aria-haspopup="dialog">Follow up <span {...stylex.props(p.chipVal)}>{followUp || 'Set a date'}</span></button>
      {acts.extra}
</div>
    <div {...stylex.props(p.callRow)}><a {...stylex.props(p.call)} href={tel ? `tel:${tel}` : undefined}><Icon name="phone" px={16} />{fmtPh(phone) || phone || 'No number'}</a><a {...stylex.props(p.msg)} href={tel ? `sms:${tel}` : undefined} aria-label="Text them"><Icon name="msg" /></a></div>
  </div>;
}
// section headings like the dial screen's: a small solid colour tile with an icon, then a bold white title (Hayden, 14 Dec)
const SEC_ICON: Record<string, [string, 'lead' | 'win' | 'later' | 'accent' | 'nothing']> = { Appraisal: ['house', 'win'], Listing: ['star', 'later'], Sale: ['tag', 'win'], 'What we know': ['user', 'lead'], Selling: ['tag', 'later'], Buying: ['house', 'win'],
  House: ['house', 'lead'], Tasks: ['check', 'accent'], Notes: ['msg', 'nothing'], History: ['phone', 'accent'], 'Matching Dignam homes': ['house', 'later'], 'Their details': ['pencil', 'accent'] };
export const Section = ({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) => { const ic = SEC_ICON[title];
  return <section ref={flow} {...stylex.props(p.section)}><div {...stylex.props(p.secHead)}><span {...stylex.props(p.secTitle, !!ic && p.secTitleOn)}>{ic && <i {...stylex.props(p.secTile, p['st_' + ic[1] as 'st_lead'])}><Icon name={ic[0]} px={14} /></i>}{title}</span>{aside && <span {...stylex.props(p.secAside)}>{aside}</span>}</div>{children}</section>; };
// how many of the four facts are known: a row of small blocks filling in, then the count (Hayden's taste: progress as blocks)
export const Known = ({ n, of }: { n: number; of: number }) => <><span {...stylex.props(p.pips)} aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} {...stylex.props(p.pip, i < n && p.pipOn)} />)}</span>{n} of {of}</>;
export const SectionButton = ({ label, onClick }: { label: string; onClick: () => void }) => <button {...stylex.props(p.secBtn)} onClick={onClick}>{label}</button>;
// The lead panel's size (the current app's js/74-lead-size.js): drag the left edge wider or narrower; dragged far enough
// that the list would be squashed, it fills everything right of the side bar. Double click the edge for the normal 460px.
// Full screen (the button beside X) does the same in one tap. Kept on this device.
const K = 'dp_lw73', MIN = 380, ROOM = 360, STD = 460;
let psz = { w: +(localStorage.getItem(K) || STD) || STD, full: localStorage.getItem(K + 'f') === '1' };
const subs = new Set<() => void>();
const setSize = (n: typeof psz) => { psz = n; try { localStorage.setItem(K, String(Math.round(n.w))); localStorage.setItem(K + 'f', n.full ? '1' : ''); } catch { /* private mode */ } subs.forEach(f => f()); };
export function usePanelSize() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(t => t + 1); subs.add(f); addEventListener('resize', f); return () => { subs.delete(f); removeEventListener('resize', f); }; }, []); return psz; }
export const toggleFull = () => { const m = innerWidth - WIDE; setSize({ full: !psz.full, w: !psz.full || psz.w <= m - ROOM ? psz.w : STD }); };
// On the Pipeline board a person opens in a centred box over the board, not a side panel (Hayden, 14 Dec: the side
// panel takes too much room there). The board sets this; tapping outside or Escape closes it.
export const PanelPop = createContext<null | (() => void)>(null);
// onClose, label: on a phone it is a page of its own (ui/phone.tsx), with back on the left
export function Panel(q: { children: ReactNode; onClose: () => void; label: string }) { return useNarrow() ? <PhonePage label={q.label} onBack={q.onClose} line={false}>{q.children}</PhonePage> : <SidePanel>{q.children}</SidePanel>; }
function SidePanel({ children }: { children: ReactNode }) {
  const pop = useContext(PanelPop);
  useEffect(() => { if (!pop) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as HTMLElement).closest?.('input,textarea,[role=dialog]')) pop(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [pop]);
  const sz = usePanelSize(), m = innerWidth - WIDE, part = Math.max(MIN, Math.min(sz.w, m - ROOM)), last = useRef(0);
  function drag(e: RPointerEvent<HTMLDivElement>) { if (e.button) return; e.preventDefault();
    const now = Date.now(); if (now - last.current < 400) { last.current = 0; setSize({ w: STD, full: false }); return; } last.current = now;
    const h = e.currentTarget; h.setPointerCapture(e.pointerId);
    const mv = (ev: PointerEvent) => { const x = innerWidth - ev.clientX; setSize(x > m - ROOM ? { ...psz, full: true } : { w: Math.max(MIN, Math.round(x)), full: false }); };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); }
  if (pop) return <aside ref={out.panel} {...stylex.props(p.panel, p.popBox, mo.panel)}>{children}</aside>;   // board: fills the room beside the tapped column (Hayden, 14 Dec, option C)
  return <aside ref={push} {...stylex.props(p.panel)} style={{ width: sz.full ? m : part }}>
    <div {...stylex.props(p.edge)} role="separator" aria-orientation="vertical" aria-label="Resize lead panel" onPointerDown={drag} />{children}</aside>;
}

// ---- facts: boxed tiles (Hayden kept the boxes), icon, label, value ----
const t = stylex.create({
  grid: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '2px', borderRadius: radius.box, overflow: 'hidden' },
  three: { gridTemplateColumns: 'repeat(3, minmax(0,1fr))' },
  joined: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  tile: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr)', alignItems: 'center', minHeight: '52px', paddingBlock: space.s3, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, textAlign: 'left', cursor: 'pointer', color: color.text3 },
  wide: { gridColumn: '1 / -1' },
  still: { cursor: 'default', backgroundColor: { default: color.surface, ':hover': color.surface } },
  tileOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.selectedText },
  label: { display: 'block', fontSize: size.xs, color: color.text3 },
  value: { display: 'block', fontSize: size.md, fontWeight: 500, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  add: { color: color.accentText },
  bad: { color: color.lateText },
  today: { color: color.accentText },
});
export type Fact = { icon: string; label: string; value?: string; tone?: 'add' | 'bad' | 'today'; wide?: boolean; on?: boolean; onClick?: (el: HTMLElement) => void };
export const Facts = ({ items, joined }: { items: Fact[]; joined?: boolean }) =>
  <div {...stylex.props(t.grid, items.length === 3 && t.three, joined && t.joined)}>{items.map(x =>
    x.onClick ? <button key={x.label} {...stylex.props(t.tile, (x.wide || items.length === 1) && t.wide, x.on && t.tileOn)} onClick={e => x.onClick!(e.currentTarget)} aria-expanded={!!x.on}>
      <span><span {...stylex.props(t.label)}>{x.label}</span><span {...stylex.props(t.value, x.tone === 'add' && t.add, x.tone === 'bad' && t.bad, x.tone === 'today' && t.today, !x.value && t.add)}>{x.value || 'Add'}</span></span></button>
    // a fact you can't change is plain text, not a button that does nothing (Hayden, 14 Dec: buttons that didn't work)
    : <div key={x.label} {...stylex.props(t.tile, t.still, (x.wide || items.length === 1) && t.wide)}><span><span {...stylex.props(t.label)}>{x.label}</span><span {...stylex.props(t.value, x.tone === 'bad' && t.bad, x.tone === 'today' && t.today)}>{x.value || ''}</span></span></div>)}</div>;

// ---- results: one joined bar, negatives left and positives right (hard rule) ----
// Every result has one meaning, and each meaning one tint everywhere in the app (Hayden, 11 Dec: "tinting like this
// is good", then W3 on the colour compass: warmer, two steps more saturated): white bold words, the icon in a light shade of the same colour.
//   nothing (No answer, No decision) violet, bad (Not selling, Lost) red, later (Call back) amber,
//   lead (Lead) blue, win (Appraisal, Listed with us, Sold) green, none (Other agency, Withdrawn) grey.
export type Meaning = 'nothing' | 'bad' | 'later' | 'lead' | 'win' | 'none';
const r = stylex.create({
  bar: { display: 'flex', flexWrap: 'wrap', containerType: 'inline-size', gap: '2px', marginTop: '2px', borderBottomLeftRadius: radius.box, borderBottomRightRadius: radius.box, overflow: 'hidden' },
  alone: { marginTop: 0, borderRadius: radius.box },
  btn: { flex: { default: '1 1 auto', '@container (max-width: 420px)': '1 1 calc(50% - 1px)' }, minWidth: 0, height: '40px', paddingInline: space.s2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', filter: { default: null, ':hover': 'brightness(1.15)' } },
  tall: { flex: '1 1 0', height: '64px', flexDirection: 'column', gap: space.s2, fontSize: { default: size.md, '@media (max-width: 700px)': 'clamp(12px, 3.35vw, 13px)' }, whiteSpace: 'normal', textAlign: 'center', lineHeight: 1.15, paddingInline: space.s2 },
  nothing: { backgroundColor: { default: color.nothing, '@media (max-width: 700px)': color.surface }, '--ic': color.nothingText }, bad: { backgroundColor: { default: color.bad, '@media (max-width: 700px)': color.surface }, '--ic': color.badText }, later: { backgroundColor: { default: color.later, '@media (max-width: 700px)': color.surface }, '--ic': color.laterText },
  lead: { backgroundColor: { default: color.lead, '@media (max-width: 700px)': color.surface }, '--ic': color.leadText }, win: { backgroundColor: { default: color.win, '@media (max-width: 700px)': color.surface }, '--ic': color.winText }, none: { backgroundColor: { default: color.none, '@media (max-width: 700px)': color.surface }, '--ic': color.noneText },
  ic: { color: 'var(--ic)', display: 'flex' },
});
export type Result = { label: string; kind: Meaning; icon?: string; on?: () => void };
export const Results = ({ items, alone, tall }: { items: Result[]; alone?: boolean; tall?: boolean }) =>
  <div {...stylex.props(r.bar, alone && r.alone)}>{items.map(x =>
    <button key={x.label} {...stylex.props(r.btn, tall && r.tall, r[x.kind])} onClick={x.on}>{x.icon && <span {...stylex.props(r.ic)}><Icon name={x.icon} px={tall ? 20 : 15} /></span>}{x.label}</button>)}</div>;

// ---- notes ----
const n = stylex.create({
  item: { display: 'flex', flexDirection: 'column', gap: space.s1, paddingBlock: space.s3, paddingInline: space.s4, backgroundColor: color.surface },   // a block, like the lead panel's notes
  meta: { display: 'flex', alignItems: 'center', gap: space.s3 },
  dot: { width: '6px', height: '6px', borderRadius: '3px', backgroundColor: color.accentText },
  when: { fontSize: size.xs, color: color.text3 },
  body: { fontSize: size.md, color: color.text1, lineHeight: 1.45 },
  box: { display: 'flex', alignItems: 'center', height: '40px', paddingInline: space.s4, borderRadius: radius.box, backgroundColor: color.surface, color: color.text3, fontSize: size.md, marginTop: space.s2 },
});
// newest first; every note the lead has (the current app shows them all)
export const Notes = ({ at, body, list }: { at?: string; body?: string; list?: { at: string; body: string }[] }) => <>
  {(list || (body ? [{ at: at || '', body }] : [])).map((x, i) => <div key={i} {...stylex.props(n.item)}><span {...stylex.props(n.meta)}><i {...stylex.props(n.dot)} /><span {...stylex.props(n.when)}>{x.at}</span></span><span {...stylex.props(n.body)}>{x.body}</span></div>)}
  <div {...stylex.props(n.box)}>Add a note</div></>;

// ---- tags: solid colour blocks with white words (Hayden's pick A, 12 Dec) ----
export type TagKind = 'seller' | 'buyer' | 'both' | 'plain';
// Tags (Hayden, 13 Dec, pick D1, then the Linear way): a grey pill with a coloured dot and the name, in a row under the
// address. Two show in full; more than that fold into one pill with their dots overlapping and "+3 tags".
const g = stylex.create({
  tag: { display: 'inline-flex', alignItems: 'center', gap: '6px', height: '22px', paddingLeft: '8px', paddingRight: '9px', borderRadius: 0, backgroundColor: `var(--tag, ${color.raised2})`,
    color: color.text1, fontSize: size.xs, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 },
  dot: { width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0 },
  stackDot: { boxShadow: `0 0 0 1.5px ${color.raised2}`, marginLeft: '-3px' },
  dots: { display: 'inline-flex', alignItems: 'center', paddingLeft: '3px' },
  seller: { backgroundColor: color.laterText }, buyer: { backgroundColor: color.leadText }, both: { backgroundColor: color.nothingText }, plain: { backgroundColor: color.text3 }, own: { backgroundColor: color.winText },
  row: { display: 'flex', alignItems: 'center', gap: space.s1, minWidth: 0, overflow: 'hidden', marginTop: '2px' },
  // flat (HAY-147, the board): no grey block, just the dot and the word in grey, so a row reads as one quiet line
  flatRow: { gap: space.s3, marginTop: 0, maxWidth: '100%' },
  flat: { backgroundColor: 'transparent', paddingLeft: 0, paddingRight: 0, height: '18px', color: color.text2, fontWeight: 500, minWidth: 0 },
  flatFirst: { flexShrink: 1 },
  lab: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' },
  // wrap (HAY-147, round two: "see everything, nothing squashed or half showing"): every tag shown whole, onto a new line if needed
  wrapRow: { flexWrap: 'wrap', overflow: 'visible', rowGap: 0 },
  whole: { flexShrink: 0, whiteSpace: 'nowrap' },
});
export type TagDot = TagKind | 'own';
export const Tag = ({ kind, children, flat, whole }: { kind: TagDot; children: ReactNode; flat?: boolean; whole?: boolean }) => <span {...stylex.props(g.tag, flat && g.flat, flat && !whole && g.flatFirst, whole && g.whole)}><i {...stylex.props(g.dot, g[kind])} />{flat ? <span {...stylex.props(g.lab)}>{children}</span> : children}</span>;
export function TagRow({ items, show = 2, flat, wrap }: { items: { kind: TagDot; label: string }[]; show?: number; flat?: boolean; wrap?: boolean }) { if (!items.length) return null;
  const full = wrap || items.length <= show + (flat ? 0 : 1) ? items : items.slice(0, show), rest = items.slice(full.length);
  return <span {...stylex.props(g.row, flat && g.flatRow, wrap && g.wrapRow)}>{full.map((x, i) => <Tag key={x.label + i} kind={x.kind} flat={flat} whole={wrap}>{x.label}</Tag>)}
    {rest.length > 0 && <span {...stylex.props(g.tag, flat && g.flat)} data-tip={rest.map(x => x.label).join(', ')}><span {...stylex.props(g.dots)}>{rest.slice(0, 4).map((x, i) => <i key={i} {...stylex.props(g.dot, g[x.kind], g.stackDot)} style={{ zIndex: 10 - i }} />)}</span>+{rest.length}{flat ? '' : ' tags'}</span>}</span>; }

// ---- buttons in the top bar: solid grey, the main one blue; Filter shows how many are on ----
const hb = stylex.create({
  btn: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '32px', paddingInline: space.s4, borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontVariantNumeric: 'tabular-nums' },
  main: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  n: { minWidth: '18px', height: '18px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour, fontSize: size.xs, fontWeight: 600 },
  wrap: { position: 'relative', display: 'flex' }, on: { position: 'absolute', top: '10px', right: '9px', width: '7px', height: '7px', borderRadius: '50%', backgroundColor: color.accentText },
});
export const HeadButton = ({ icon, label, main, count, onClick }: { icon: string; label: string; main?: boolean; count?: number; onClick?: (el: HTMLElement) => void }) => useNarrow() ? <span {...stylex.props(hb.wrap)}><BarButton icon={icon} label={count ? `${label}, ${count} on` : label} on={!!count} onClick={el => onClick?.(el)} />{count ? <i {...stylex.props(hb.on)} /> : null}</span> :
  <button {...stylex.props(hb.btn, main && hb.main)} onClick={onClick ? e => onClick(e.currentTarget) : undefined}><Icon name={icon} px={14} />{label}{count ? <span data-n="" {...stylex.props(hb.n)}>{count}</span> : null}</button>;

// ---- a lead row: everything the current app shows (Hayden, 12 Dec: one line rows dropped the notes, tags and photo) ----
const lr = stylex.create({
  cols: { display: 'grid', alignItems: 'center', columnGap: { default: space.s5, '@media (max-width: 700px)': space.s3 }, paddingInline: { default: space.s5, '@media (max-width: 700px)': space.s3 } },
  four: { gridTemplateColumns: { default: 'minmax(230px,1.2fr) minmax(180px,1.1fr) minmax(150px,0.7fr) minmax(220px,1.5fr)', '@media (max-width: 700px)': 'minmax(0,1fr) auto' } },
  three: { gridTemplateColumns: { default: 'minmax(200px,1fr) minmax(130px,0.6fr) minmax(180px,1fr)', '@media (max-width: 700px)': 'minmax(0,1fr) auto' } },
  hideN: { display: { default: null, '@media (max-width: 700px)': 'none' } },
  row: { minHeight: '64px', paddingBlock: space.s4, marginTop: '2px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, width: '100%', textAlign: 'left', cursor: 'pointer', fontSize: size.md, color: color.text1 },
  on: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  who: { display: 'flex', alignItems: 'center', gap: space.s4, minWidth: 0 },
  photo: { width: '48px', height: '48px', flexShrink: 0, objectFit: 'cover', backgroundColor: color.raised },
  stack: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0 },
  line: { display: 'flex', alignItems: 'center', gap: space.s3, flexWrap: 'wrap', minWidth: 0 },
  name: { fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text2, fontSize: size.sm, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  two: { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 },
  meta: { color: color.text3, fontSize: size.xs, fontVariantNumeric: 'tabular-nums' },
  when: { color: color.text3, fontSize: size.xs, fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', marginRight: space.s3 },
  late: { color: color.lateText }, today: { color: color.accentText }, do: { color: color.text1 }, warm: { color: color.warnText }, old: { color: color.lateText },
});
export type LeadRowData = { name: string; tag: TagKind; tagLabel: string; tags?: string[]; status?: string; send?: number; place: string; photo?: string; about?: string; meta?: string; spoke?: string; spokeAt?: string; noteIso?: string;
  next: string; when?: string; tone?: 'late' | 'today'; noteAt?: string; note?: string };
const leadDots = (d: LeadRowData): { kind: TagDot; label: string }[] => [{ kind: d.tag, label: d.tagLabel }, ...(d.status ? [{ kind: 'plain' as const, label: d.status }] : []), ...(d.send ? [{ kind: 'buyer' as const, label: d.send === 1 ? '1 home to send' : `${d.send} homes to send` }] : []), ...(d.tags || []).map(t => ({ kind: 'own' as const, label: t }))];
export const LeadHead = ({ wide }: { wide: boolean }) => useNarrow() ? null :
  <div {...stylex.props(lr.cols, wide ? lr.four : lr.three, l.colHead)}><span>Lead</span>{wide && <span {...stylex.props(lr.hideN)}>About them</span>}<span>Next</span><span {...stylex.props(lr.hideN)}>Last note</span></div>;
// how long since you spoke, with the day it was when you point at it; the words warm up the longer it's been (Hayden, 25 Dec, from Linear's list)
export const Spoke = ({ txt, at }: { txt?: string; at?: string }) => { if (!txt) return null; const a = ageOf(at); return <span data-tip={onDay(at) || undefined} data-age={a} {...stylex.props(a === 'warm' && lr.warm, a === 'old' && lr.old)}>{txt}</span>; };
export const LeadRow = ({ d, edge, on, wide, onClick, row }: { d: LeadRowData; edge?: string; on?: boolean; wide: boolean; onClick: (e?: React.MouseEvent) => void; row?: string }) => useNarrow()
  ? <PRow whole row={row} name={d.name} on={on} photo={d.photo} onClick={onClick} right={<>{d.when && <>{d.when} </>}<span {...stylex.props(lr.do)}>{d.next}</span></>} tone={d.tone === 'today' ? 'today' : undefined} sub={d.place}
      end={<Dots items={leadDots(d).filter(x => x.label !== 'Seller')} />} /> :
  <button data-row={row} {...stylex.props(lr.cols, wide ? lr.four : lr.three, lr.row, edge ? l.edge(edge) : null, on && lr.on)} onClick={onClick}>
    <span {...stylex.props(lr.who)}>{d.photo && <img {...stylex.props(lr.photo)} src={d.photo} alt="" />}
      <span {...stylex.props(lr.stack)}><span {...stylex.props(lr.name)}>{d.name}</span>
        <span {...stylex.props(lr.dim)}>{d.place}</span>
        <TagRow items={leadDots(d)} /></span></span>
    {wide && <span {...stylex.props(lr.stack, lr.hideN)}>{d.about && <span {...stylex.props(lr.two)}>{d.about}</span>}<span {...stylex.props(lr.meta)}>{d.meta}{d.meta && d.spoke ? ' · ' : ''}<Spoke txt={d.spoke} at={d.spokeAt} /></span></span>}
    <span {...stylex.props(lr.stack)}><b>{d.next}</b>{d.when && <span {...stylex.props(lr.meta, d.tone === 'late' && lr.late, d.tone === 'today' && lr.today)}>{d.when}</span>}</span>
    <span {...stylex.props(lr.two, lr.hideN)}>{d.noteAt && <span data-tip={onDay(d.noteIso) || undefined} {...stylex.props(lr.when)}>{d.noteAt}</span>}{d.note || ''}</span>
  </button>;

// ---- loading and empty (Hayden's pick A: grey blocks in the shape of the content; one bold line and one blue button) ----
const le = stylex.create({
  skel: { height: '32px', marginTop: '2px', backgroundColor: color.surface },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s4, padding: space.s5 },
  emptyLine: { fontSize: size.md, fontWeight: 600, color: color.text1 },
  emptyBtn: { height: '40px', paddingInline: space.s5, borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },
});
export const Skeleton = ({ rows }: { rows: number }) => <div aria-busy="true">{Array.from({ length: rows }, (_, i) => <div key={i} {...sweep(stylex.props(le.skel), i)} />)}</div>;
export const sweep = (p: { className?: string }, i = 0) => ({ ...p, className: ((p.className || '') + ' sweep').trim(), style: { '--i': i } as React.CSSProperties });   // base.css: anything still loading
export const Empty = ({ line, action, onClick }: { line: string; action: string; onClick?: () => void }) =>
  <div {...stylex.props(le.empty)}><span {...stylex.props(le.emptyLine)}>{line}</span><button {...stylex.props(le.emptyBtn)} onClick={onClick}>{action}</button></div>;

// ---- Looking to buy: the budget, then one joined strip of icon and number, then suburbs and must haves as rows
//      with a coloured edge (Hayden's pick A, 12 Dec; no pills). Only what's filled in shows. ----
const lb = stylex.create({
  price: { fontSize: size.xl, fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' },
  strip: { display: 'flex', gap: '2px', flexWrap: { default: null, '@media (max-width: 700px)': 'wrap' } },
  cellWide: { flexGrow: { default: 0, '@media (max-width: 700px)': 1 }, flexShrink: 0, flexBasis: { default: 'auto', '@media (max-width: 700px)': '100%' }, paddingInline: space.s4 }, cellMid: { flexGrow: { default: 0, '@media (max-width: 700px)': 1 }, flexShrink: 0, flexBasis: 'auto', paddingInline: space.s4 }, ic: { flexShrink: 0, display: 'flex', color: color.text2 },
  cell: { flexGrow: 1, flexBasis: 0, minWidth: 0, height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, paddingInline: space.s3, backgroundColor: color.surface, color: color.text1, fontSize: size.sm },   // icon beside the value, like Selling's boxes (Hayden, 14 Dec: cohesive)
  val: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', color: color.text1, fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' },
  row: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '44px', paddingInline: space.s4, marginTop: '2px', backgroundColor: color.surface, fontSize: size.sm },
  where: { boxShadow: `inset 3px 0 0 ${color.lead}`, color: color.text1 },
  must: { boxShadow: `inset 3px 0 0 ${color.win}`, color: color.text1 },
  wi: { color: color.leadText, display: 'flex' }, mi: { color: color.winText, display: 'flex' },
});
export type Buy = { price?: string; beds?: number; baths?: number; cars?: number; type?: string; land?: number; suburbs?: string[]; near?: boolean; musts?: string[] };
export function BuyStrip({ b, noPrice }: { b: Buy; noPrice?: boolean }) {
  // the budget sits in the strip with the rooms, not as a big heading; land size dropped (Hayden, 14 Dec)
  const cells = [b.price && !noPrice && ['tag', b.price.replace(/^\$?([\d.]+)([mk]) to \$([\d.]+)\2$/, '$$$1 to $3$2')], b.beds && ['bed', `${b.beds}+`], b.baths && ['bath', `${b.baths}+`], b.cars && ['car', `${b.cars}+`], b.type && ['house', b.type]].filter(Boolean) as [string, string][];
  return <>
    {cells.length > 0 && <div {...stylex.props(lb.strip)}>{cells.map(([i, v]) => <div key={i} {...stylex.props(lb.cell, i === 'tag' && lb.cellWide, i === 'house' && lb.cellMid)}><span {...stylex.props(lb.ic)}><Icon name={i} px={16} /></span><span {...stylex.props(lb.val)}>{v}</span></div>)}</div>}
    {b.suburbs && b.suburbs.length > 0 && <div {...stylex.props(lb.row, lb.where)}><span {...stylex.props(lb.wi)}><Icon name="pin" /></span>{b.suburbs.join(', ')}</div>}
    {(b.musts || []).map(m => <div key={m} {...stylex.props(lb.row, lb.must)}><span {...stylex.props(lb.mi)}><Icon name="check" /></span>{m}</div>)}
  </>;
}

// ---- a small menu under a button (stage picker, hand over) ----
const mn = stylex.create({
  at: { zIndex: 80 },   // LAYER in ui/float.tsx (StyleX can't read an imported constant)
  menu: { minWidth: '220px', paddingBlock: space.s2, backgroundColor: color.raised, display: 'flex', flexDirection: 'column', outline: 'none' },
  item: { display: 'flex', alignItems: 'center', gap: space.s4, height: '36px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, fontSize: size.md, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' },
  on: { fontWeight: 600 },
  dot: (c: string) => ({ width: '8px', height: '8px', borderRadius: '4px', backgroundColor: c, flexShrink: 0 }),
  toastT: { overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  toast: { maxWidth: 'calc(100vw - 32px)', whiteSpace: 'nowrap', position: 'fixed', left: '50%', bottom: { default: '24px', '@media (max-width: 700px)': 'calc(env(safe-area-inset-bottom) + 68px)' }, transform: 'translateX(-50%)', zIndex: 60, paddingInline: space.s5, height: '40px', display: 'flex', alignItems: 'center', backgroundColor: color.raised2, color: color.text1, fontSize: size.sm, fontWeight: 600 },
});
export type MenuItem = { v: string; label: string; dot?: string; on?: boolean; icon?: string; line?: boolean; sub?: MenuItem[] };   // line: a line above it. sub: a list that slides in, in the same menu (new screens)
const bads = /^(delete|remove|do not call|do not contact|take off|cancel call back|turn (this|it) off|disconnect|sign out)/i;
// 16 Dec: built on Base UI's Menu (arrow keys, typing a letter to jump, Escape, focus back to the button, flipping above
// when there's no room below, never cut off at the screen edge), in Prospect's own look
// 1 to 9 picks that one down (Hayden, 25 Dec, from Linear's list). Nothing on screen says so; a list with a number at the start of
// its own words keeps typing to jump. The row lights as it goes, so you see which one you got.
export const byNumber = (labels: string[], pick: (i: number) => void) => (e: React.KeyboardEvent<HTMLElement>) => { if (!/^[1-9]$/.test(e.key) || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input,textarea') || labels.some(l => l.startsWith(e.key))) return;
  const i = +e.key - 1; if (i >= labels.length) return; e.preventDefault(); e.stopPropagation(); e.currentTarget.querySelectorAll('[role^="menuitem"]')[i]?.setAttribute('data-press', 'lit'); pick(i); };
export function Menu({ at, items, onPick, onClose }: { at: HTMLElement; items: MenuItem[]; onPick: (v: string) => void; onClose: () => void }) {
  useLit(at); const next = isNext();
  if (next) return <NextMenu at={at} items={items} onPick={onPick} onClose={onClose} />;
  if (useNarrow()) return <PhoneMenu items={items} onPick={onPick} onClose={onClose} label={at.getAttribute('aria-label')?.replace(/[:.].*$/, '') || undefined} />;
  return <BMenu.Root open onOpenChange={o => { if (!o) onClose(); }}>
    <BMenu.Portal><BMenu.Positioner anchor={at} side="bottom" align="start" sideOffset={4} collisionPadding={8} {...stylex.props(mn.at)}>
      <BMenu.Popup ref={out.pop} onKeyDownCapture={byNumber(items.map(x => x.label), i => onPick(items[i].v))} {...stylex.props(mn.menu, mo.pop)}>
        {items.map(x => <BMenu.Item key={x.v} closeOnClick={false} {...stylex.props(mn.item, x.on && mn.on)} onClick={() => onPick(x.v)}>{x.dot && <i {...stylex.props(mn.dot(x.dot))} />}{x.label}</BMenu.Item>)}
      </BMenu.Popup></BMenu.Positioner></BMenu.Portal></BMenu.Root>;
}
// the new screens' menu (28 Dec): as wide as what opened it, touching it; a list inside slides in from the right and Back slides out
function NextMenu({ at, items, onPick, onClose }: { at: HTMLElement; items: MenuItem[]; onPick: (v: string) => void; onClose: () => void }) {
  const [sub, setSub] = useState<MenuItem | null>(null), [way, setWay] = useState(''), box = useRef<HTMLDivElement>(null), tall = useRef(0), w = at.offsetWidth, narrow = useNarrow(), both = useBoth(box, out.pop);
  const go = (x: MenuItem) => { if (x.sub) { tall.current = box.current?.offsetHeight || 0; setWay('np-fw'); setSub(x); } else onPick(x.v); }, back = () => { tall.current = box.current?.offsetHeight || 0; setWay('np-bw'); setSub(null); }, list = sub?.sub || items;
  useLayoutEffect(() => { const e = box.current; if (!e || !tall.current || calm()) return; e.animate([{ height: tall.current + 'px' }, { height: e.offsetHeight + 'px' }], { duration: 220, easing: 'cubic-bezier(.25,.46,.45,.94)' }); }, [sub]);
  const label = at.getAttribute('aria-label')?.replace(/[:.].*$/, '') || undefined, ticks = list.some(x => x.on);
  const inside = (x: MenuItem) => <>{x.dot && <i style={{ background: x.dot }} />}{x.icon && <Icon name={x.icon} px={16} />}<span>{x.label}</span>{x.sub ? <Icon name="chev" px={16} /> : x.on && <Icon name="check" px={16} />}</>;
  if (narrow) return <BottomSheet label={label} role="menu" onClose={onClose} onBack={sub ? back : undefined} above pad={false}><div className={'np-menu np-phone ' + way} key={sub?.v || ''}>{sub && <button className="np-i" onClick={back}><Icon name="back" px={16} /><span>{sub.label}</span></button>}
    {list.map(x => <Fragment key={x.v}>{x.line && <hr />}<button role={ticks ? 'menuitemradio' : 'menuitem'} aria-checked={ticks ? !!x.on : undefined} className="np-i" data-on={x.on || undefined} data-bad={bads.test(x.label) || undefined} onClick={() => go(x)}>{inside(x)}</button></Fragment>)}</div></BottomSheet>;
  return <BMenu.Root open onOpenChange={(o, d) => { if (!o) { if (sub && d.reason === 'escape-key') back(); else onClose(); } }}>
    <BMenu.Portal><BMenu.Positioner anchor={at} side="bottom" align="start" sideOffset={0} collisionPadding={8} {...stylex.props(mn.at)}>
      <BMenu.Popup ref={both} onKeyDownCapture={e => { if (sub && e.key === 'ArrowLeft') { e.preventDefault(); return back(); } byNumber(list.map(x => x.label), i => go(list[i]))(e); }} {...cx(stylex.props(mo.pop), 'np-menu')} style={{ minWidth: Math.max(w, w < 160 ? 204 : 0), width: w >= 200 ? w : undefined }}>
        <div key={sub?.v || ''} className={way}>{sub && <BMenu.Item closeOnClick={false} className="np-i" onClick={back}><Icon name="back" px={16} /><span>{sub.label}</span></BMenu.Item>}
          {list.map(x => <Fragment key={x.v}>{x.line && <hr />}<BMenu.Item closeOnClick={false} className="np-i" data-on={x.on || undefined} data-bad={bads.test(x.label) || undefined} onClick={() => go(x)}>{inside(x)}</BMenu.Item></Fragment>)}</div>
      </BMenu.Popup></BMenu.Positioner></BMenu.Portal></BMenu.Root>;
}
export const ToolButton = ({ icon, label, onClick, on, menu = true }: { icon: string; label: string; onClick: (el: HTMLElement) => void; on?: boolean; menu?: boolean }) => useNarrow() ? <BarButton icon={icon} label={label} on={on} onClick={onClick} /> :
  <button {...stylex.props(p.tool, on && p.toolOn)} aria-label={label} data-tip={label} aria-haspopup={menu ? 'menu' : undefined} aria-expanded={menu ? undefined : !!on} onClick={e => onClick(e.currentTarget)}><Icon name={icon} /></button>;

// ---- a question before a change that matters (Hayden: pop ups are a centred box; negative on the left, positive on the right) ----
const ak = stylex.create({
  shade: { position: 'fixed', inset: 0, zIndex: 70, backgroundColor: color.shade, display: 'grid', placeItems: 'center' },
  box: { width: 'min(360px, calc(100vw - 32px))', backgroundColor: color.raised, display: 'flex', flexDirection: 'column' },
  q: { padding: space.s5, fontSize: size.md, fontWeight: 600, color: color.text1, lineHeight: 1.4 },
  row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space.s1 },
  btn: { height: { default: '40px', '@media (max-width: 700px)': '48px' }, borderWidth: 0, borderRadius: radius.control, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  no: { backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1 },
  yes: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
// who: a second line saying who or what it's about (new screens). Undoing words come up red, everything else blue.
export function useAsk(): [ReactNode, (q: string, ok: string, who?: string) => Promise<boolean>] {
  const [a, set] = useState<{ q: string; ok: string; who?: string; done: (v: boolean) => void } | null>(null);
  const ask = (q: string, ok: string, who?: string) => new Promise<boolean>(done => set({ q, ok, who, done }));
  const end = (v: boolean) => { a?.done(v); set(null); };
  const cut = a ? a.q.indexOf('?') + 1 || a.q.length : 0, more = a ? [a.who, a.q.slice(cut).trim()].filter(Boolean).join('. ') : '';
  const node = a && isNext() ? <div ref={out.ask} {...cx(stylex.props(ak.shade, mo.shade), 'np-shade')} onClick={() => end(false)} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } }}>
    <div role="alertdialog" aria-modal="true" aria-label={a.q} {...cx(stylex.props(mo.ask), 'np np-ask')} onClick={e => e.stopPropagation()}>
      <p><b>{a.q.slice(0, cut)}</b>{more && <span>{more}</span>}</p>
      <div className="np-f"><button className="np-b np-no" onClick={() => end(false)}>Cancel</button><button autoFocus className={'np-b ' + (bads.test(a.ok) ? 'np-bad' : 'np-go')} onClick={() => end(true)}>{a.ok}</button></div>
    </div></div> : a && <div ref={out.ask} {...stylex.props(ak.shade, mo.shade)} onClick={() => end(false)} onKeyDown={e => { if (e.key === 'Escape') end(false); }}>
    <div role="alertdialog" aria-modal="true" aria-label={a.q} {...stylex.props(ak.box, mo.ask)} onClick={e => e.stopPropagation()}>
      <div {...stylex.props(ak.q)}>{a.q}</div>
      <div {...stylex.props(ak.row)}><button {...stylex.props(ak.btn, ak.no)} onClick={() => end(false)}>Cancel</button><button autoFocus {...stylex.props(ak.btn, ak.yes)} onClick={() => end(true)}>{a.ok}</button></div>
    </div></div>;
  return [node, ask];
}

// ---- a sheet: a centred box with a title, for choices that need more than a menu (call back times, More) ----
const sh = stylex.create({
  head: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingLeft: space.s5, paddingRight: space.s1, backgroundColor: color.raised, flexShrink: 0 },
  title: { flexGrow: 1, fontSize: size.md, fontWeight: 600, margin: 0, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  x: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text2, cursor: 'pointer', flexShrink: 0 },
  body: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  // in a sheet on a phone a row is flat on the sheet and runs edge to edge
  row: { flexShrink: 0, display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '56px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': { default: 'transparent', ':hover': color.hover } }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit',
    width: { default: '100%', '@media (max-width: 700px)': 'calc(100% + 2 * var(--sheet-pad, 0px))' }, marginInline: { default: 0, '@media (max-width: 700px)': 'calc(-1 * var(--sheet-pad, 0px))' } },
  tile: { width: { default: '28px', '@media (max-width: 700px)': '20px' }, height: '28px', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.onColour },
  words: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0, flexGrow: 1 },
  t: { fontSize: size.md, fontWeight: { default: 600, '@media (max-width: 700px)': 500 } },
  sub: { fontSize: size.sm, color: color.text2 },
  chev: { color: color.text3, display: 'flex' },
  // phones: the icon keeps its colour and loses its solid tile (25 Dec)
  nothing: { backgroundColor: { default: color.nothing, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.nothingText } }, bad: { backgroundColor: { default: color.bad, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.badText } }, later: { backgroundColor: { default: color.later, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.laterText } }, lead: { backgroundColor: { default: color.lead, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.leadText } }, win: { backgroundColor: { default: color.win, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.winText } }, none: { backgroundColor: { default: color.none, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.noneText } }, plain: { backgroundColor: { default: color.raised2, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.text2 } }, accent: { backgroundColor: { default: color.accent, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.accentText } },
});
// 16 Dec: built on Base UI's Dialog (focus stays inside, Tab can't wander behind it, Escape goes back a step when there
// is one, focus returns to whatever opened it, a menu or picker inside closes first on Escape), in Prospect's own look
export function Sheet(q: { title: string; onClose: () => void; onBack?: () => void; list?: boolean; w?: number; children: ReactNode }) { const next = isNext(); return useNarrow() ? <BottomSheet {...q} next={next} /> : <Middle {...q} />; }
function Middle({ title, onClose, onBack, list, w, children }: { list?: boolean; w?: number; title: string; onClose: () => void; onBack?: () => void; children: ReactNode }) {
  if (isNext()) return <Box next w={w || (list ? 360 : undefined)} label={title} onClose={onClose} onEsc={onBack} head={<div className="np-h">{onBack && <button className="np-bk" aria-label={'Back: ' + title} onClick={onBack}><Icon name="back" px={16} /></button>}<h2>{title}</h2><button aria-label="Close" onClick={onClose}><Icon name="x" px={16} /></button></div>}>{children}</Box>;
  return <Box label={title} onClose={onClose} onEsc={onBack} head={
    <div {...stylex.props(sh.head)}><h2 {...stylex.props(sh.title)}>{onBack ? <Back onClick={onBack} label={'Back: ' + title} px={16}>{title}</Back> : title}</h2><button {...stylex.props(sh.x)} aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>}>{children}</Box>;
}
export type Tone = Meaning | 'plain' | 'accent';
export const SheetRow = ({ icon, tone = 'plain', title, sub, chev, onClick }: { icon: string; tone?: Tone; title: string; sub?: string; chev?: boolean; onClick: () => void }) => useContext(InPop) ?
  <button className="np-r" data-bad={tone === 'bad' && bads.test(title) || undefined} data-under={sub && title.length + sub.length > 44 || undefined} onClick={onClick}><span>{title}{sub && title.length + sub.length > 44 && <em>{sub}</em>}</span>{sub && title.length + sub.length <= 44 && <em>{sub}</em>}{chev && <Icon name="chev" px={16} />}</button> :
  <button {...stylex.props(sh.row)} onClick={onClick}><span {...stylex.props(sh.tile, sh[tone])}><Icon name={icon} /></span>
    <span {...stylex.props(sh.words)}><span {...stylex.props(sh.t)}>{title}</span>{sub && <span {...stylex.props(sh.sub)}>{sub}</span>}</span>{chev && <span {...stylex.props(sh.chev)}><Icon name="chev" /></span>}</button>;
