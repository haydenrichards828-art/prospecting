// 16 Dec: everything that opens under a button sits on Base UI (Hayden said yes to it after the BaseUI post). Base UI does
// the behaviour: focus kept inside and back on the button after, Escape and a click outside close it, it flips above when
// there is no room below and never runs off the screen, and screen readers are told what it is. The look stays ours.
// Anchored: a pop up holding anything (pickers, a typed name, the status list). The menus are ui/parts.tsx Menu.
import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { Popover } from '@base-ui/react/popover';
import { mo, out, useLit } from './motion';
import { useNarrow } from './stack';
import { BottomSheet } from './phone';
import { InPop, isNext } from '../next/look';
import { cx } from './cx';

export const LAYER = 80;   // above sheets (65), confirm boxes (70) and the Tasks side panel, so one opened inside them shows

const f = stylex.create({
  at: { zIndex: 80 },   // export LAYER below; StyleX needs the number written here
  pop: { position: 'relative', top: 'auto', left: 'auto', outline: 'none' },   // the Positioner places it; our old fixed position is undone
});

// stop: clicks and keys inside go no further up the page (for one opened from inside a clickable row).
// onOutside: what a click outside does, when that isn't simply closing (the time wheel saves).
type Q = { title?: string; at: HTMLElement; onClose: () => void; onOutside?: () => void; label: string; width: number; xs?: StyleXStyles; align?: 'start' | 'end' | 'center'; gap?: number; role?: string; stop?: boolean; plain?: boolean; children: ReactNode };   // plain: one of the new screens' pop ups, which bring their own look
// on a phone the same thing comes up from the bottom, full width (24 Dec)
export function Anchored(q: Q) { useLit(q.at); const next = isNext(); return useNarrow() ? <BottomSheet pad={!q.plain} above title={q.title} label={q.label} role={q.role} onClose={q.onClose} onOutside={q.onOutside}>{q.children}</BottomSheet> : <InPop.Provider value={!!q.plain && next}><Under {...q} /></InPop.Provider>; }
function Under({ at, onClose, onOutside, label, width, xs, align = 'start', gap = 4, role, stop, plain, children }: Q) { const n = isNext(), g = n ? 0 : gap;
  return <Popover.Root open modal onOpenChange={(o, d) => { if (!o) (d.reason === 'outside-press' && onOutside ? onOutside : onClose)(); }}>
    <Popover.Portal><Popover.Positioner anchor={at} side="bottom" collisionAvoidance={{ side: "flip", align: "shift", fallbackAxisSide: "none" }} align={align} sideOffset={g} collisionPadding={8} {...stylex.props(f.at)}>
      <Popover.Popup ref={out.pop} aria-label={label} {...(role ? { role } : {})} {...cx(stylex.props(!plain && xs, mo.pop, f.pop), plain ? 'np-plain' : n ? 'np-lift' : '')} style={{ width: Math.min(width, innerWidth - 16) }}
        onClick={stop ? e => e.stopPropagation() : undefined} onKeyDown={e => { if (stop || e.key === 'Escape') e.stopPropagation(); }}>{children}</Popover.Popup>
    </Popover.Positioner></Popover.Portal></Popover.Root>;
}
