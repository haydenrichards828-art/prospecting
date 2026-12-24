// The pop up every form and question sheet uses (24 Dec): a box in the middle on a computer; on a phone it comes up from
// the bottom edge, where your thumb is, follows your finger, and closes when you pull it down (the old app did this, and so
// does Linear; the first rebuild had lost it). Base UI does the behaviour: focus stays inside and goes back to what opened
// it, Escape, the pull itself, and keeping the field you're typing in above the phone's keyboard.
import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { Drawer } from '@base-ui/react/drawer';
import { color, space } from '../tokens.stylex';
import { edge, mo, out, useBoth } from './motion';

const s = stylex.create({
  shade: { position: 'fixed', inset: 0, zIndex: 65, backgroundColor: color.shade },
  shadeN: { opacity: 'calc(1 - var(--drawer-swipe-progress, 0))' },   // the page comes back into view as you pull
  view: { position: 'fixed', inset: 0, zIndex: 65, display: 'grid', placeItems: 'center' },
  viewN: { placeItems: 'end stretch' },
  box: { outline: 'none', width: 'min(440px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 32px)', overflow: 'hidden', backgroundColor: color.bg, display: 'flex', flexDirection: 'column' },
  boxN: { width: '100%', maxWidth: '100%', maxHeight: 'calc(100dvh - 48px)', borderWidth: 0, transform: 'translateY(var(--drawer-swipe-movement-y, 0px))', transition: 'transform 200ms cubic-bezier(0.25, 0.46, 0.45, 0.94)' },   // let go too early and it slides back up
  head: { position: 'relative', flexShrink: 0, touchAction: 'none' },
  grab: { position: 'absolute', left: '50%', top: '5px', marginLeft: '-18px', width: '36px', height: '4px', borderRadius: '2px', backgroundColor: color.text4, zIndex: 1, pointerEvents: 'none' },
  body: { '--eg': space.s1, flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', gap: space.s1 },
  bodyN: { paddingBottom: 'env(safe-area-inset-bottom)' },
});
const PHONE = '(max-width: 700px)';
export function Box({ label, onClose, onEsc, head, foot, xs, body, layer, children }: { label: string; onClose: () => void; onEsc?: () => void; head: ReactNode; foot?: ReactNode; xs?: StyleXStyles; body?: StyleXStyles; layer?: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), ref = useBoth(box, out.sheet), [n, setN] = useState(() => matchMedia(PHONE).matches);
  useEffect(() => { const m = matchMedia(PHONE), f = () => setN(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const change = (o: boolean, d: { reason: string }) => { if (!o) (d.reason === 'escape-key' && onEsc ? onEsc : onClose)(); }, focus = () => box.current?.contains(document.activeElement) ? false : box.current, z = layer ? { zIndex: layer } : undefined;
  const inside = <><div {...stylex.props(s.head)}>{n && <i {...stylex.props(s.grab)} />}{head}</div><div {...edge(stylex.props(s.body, body, n && s.bodyN))}>{children}</div>{foot}</>;
  if (!n) return <Dialog.Root open modal onOpenChange={change}><Dialog.Portal><Dialog.Backdrop ref={out.shade} data-sheet="shade" style={z} {...stylex.props(s.shade, mo.shade)} /><Dialog.Viewport style={z} {...stylex.props(s.view)}>
    <Dialog.Popup ref={ref} data-sheet="sheet" aria-label={label} initialFocus={focus} {...stylex.props(s.box, xs, mo.sheet)}>{inside}</Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root>;
  return <Drawer.Root open modal onOpenChange={change} swipeDirection="down"><Drawer.VirtualKeyboardProvider><Drawer.Portal><Drawer.Backdrop ref={out.shade} data-sheet="shade" style={z} {...stylex.props(s.shade, s.shadeN, mo.shade)} /><Drawer.Viewport style={z} {...stylex.props(s.view, s.viewN)}>
    <Drawer.Popup ref={ref} data-sheet="sheet" aria-label={label} initialFocus={focus} {...stylex.props(s.box, xs, s.boxN, mo.sheet)}>{inside}</Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.VirtualKeyboardProvider></Drawer.Root>;
}
