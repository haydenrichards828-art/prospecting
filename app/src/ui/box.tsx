// The pop up every form and question sheet uses on a computer: a box in the middle. On a phone the same forms come up from the
// bottom (ui/phone.tsx BottomSheet). Base UI does the behaviour: focus stays inside and goes back to what opened it, and Escape.
import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';
import { useRef, type ReactNode } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { color, space } from '../tokens.stylex';
import { edge, mo, out, useBoth } from './motion';

const s = stylex.create({
  shade: { position: 'fixed', inset: 0, zIndex: 65, backgroundColor: color.shade },
  view: { position: 'fixed', inset: 0, zIndex: 65, display: 'grid', placeItems: 'center' },
  box: { outline: 'none', width: 'min(440px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 32px)', overflow: 'hidden', backgroundColor: color.bg, display: 'flex', flexDirection: 'column' },
  head: { position: 'relative', flexShrink: 0, touchAction: 'none' },
  body: { '--eg': space.s1, flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', gap: space.s1 },
});
export function Box({ label, onClose, onEsc, head, foot, xs, body, layer, children }: { label: string; onClose: () => void; onEsc?: () => void; head: ReactNode; foot?: ReactNode; xs?: StyleXStyles; body?: StyleXStyles; layer?: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), ref = useBoth(box, out.sheet);
  const change = (o: boolean, d: { reason: string }) => { if (!o) (d.reason === 'escape-key' && onEsc ? onEsc : onClose)(); }, focus = () => box.current?.contains(document.activeElement) ? false : box.current, z = layer ? { zIndex: layer } : undefined;
  const inside = <><div {...stylex.props(s.head)}>{head}</div><div {...edge(stylex.props(s.body, body))}>{children}</div>{foot}</>;
  return <Dialog.Root open modal onOpenChange={change}><Dialog.Portal><Dialog.Backdrop ref={out.shade} data-sheet="shade" style={z} {...stylex.props(s.shade, mo.shade)} /><Dialog.Viewport style={z} {...stylex.props(s.view)}>
    <Dialog.Popup ref={ref} data-sheet="sheet" aria-label={label} initialFocus={focus} {...stylex.props(s.box, xs, mo.sheet)}>{inside}</Dialog.Popup></Dialog.Viewport></Dialog.Portal></Dialog.Root>;
}
