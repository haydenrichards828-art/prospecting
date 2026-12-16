// 14 Dec: small, quiet entrances for the things that appear often: menus and pickers, toasts, the person panel,
// and a new note. Fast (120 to 220ms), ease out, only opacity and transform, nothing on exit (exits are instant so
// nothing waits). Logging a call is never animated.
// 15 Dec (Linear, Behind the Product): a menu grows out of the control that opened it, from the corner that touches
// it, downwards when it opens below and upwards when it opens above. Reduced motion keeps a plain fade and drops the
// movement (a fade is not motion under WCAG 2.3.3), rather than squashing everything to 1ms.
import * as stylex from '@stylexjs/stylex';
import type { CSSProperties } from 'react';

const fade = stylex.keyframes({ from: { opacity: 0 } });
const popIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(var(--pop-dy, -4px)) scale(0.97)' }, to: { opacity: 1, transform: 'none' } });
const toastIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(-50%) translateY(8px)' }, to: { opacity: 1, transform: 'translateX(-50%)' } });
const panelIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } });
const rowIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(-6px)' }, to: { opacity: 1, transform: 'none' } });
export const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const MOVE = '@media (prefers-reduced-motion: no-preference)';

export const mo = stylex.create({
  pop: { animationName: { default: fade, [MOVE]: popIn }, animationDuration: { default: '120ms', [MOVE]: '150ms' }, animationTimingFunction: EASE, transformOrigin: 'var(--transform-origin, top left)' },   // Base UI sets --transform-origin to the side touching the button
  toast: { animationName: { default: fade, [MOVE]: toastIn }, animationDuration: '180ms', animationTimingFunction: EASE },
  panel: { animationName: { default: fade, [MOVE]: panelIn }, animationDuration: '220ms', animationTimingFunction: EASE },
  row: { animationName: { default: fade, [MOVE]: rowIn }, animationDuration: '220ms', animationTimingFunction: EASE },
});

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));

// Where a pop up of width w and height h goes against the control r: under it, or over it when there is no room
// below (pinned by its bottom edge then, so it touches the control whatever its real height). Left edges line up, or
// right edges with `right`, or centres with `centre`. The returned style also sets the corner it grows from.
export function place(r: DOMRect, w: number, h: number, o: { right?: boolean; centre?: boolean; gap?: number } = {}): CSSProperties {
  const gap = o.gap ?? 4, below = innerHeight - r.bottom - gap - 8, above = r.top - gap - 8, up = h > below && above > below;
  const want = o.centre ? r.left + r.width / 2 - w / 2 : o.right ? r.right - w : r.left, left = clamp(want, 8, Math.max(8, innerWidth - w - 8));
  const ox = o.centre ? clamp(r.left + r.width / 2 - left, 0, w) : clamp((o.right ? r.right : r.left) - left, 0, w);
  const v = up ? { bottom: innerHeight - r.top + gap, top: 'auto' } : { top: r.bottom + gap };
  return { ...v, left, transformOrigin: `${Math.round(ox)}px ${up ? '100%' : '0'}`, ['--pop-dy' as string]: up ? '4px' : '-4px' } as CSSProperties;
}

// Copy turns into a tick for a moment after a copy button is pressed (base.css .ic-done). A copy button is one with
// the copy icon whose name or tooltip says Copy, so "Save as a template" (same icon) is left alone.
export function startIconMotion() {
  document.addEventListener('click', e => {
    const b = (e.target as Element | null)?.closest?.('button, [role="button"]'), ic = b?.querySelector('svg[data-ic="copy"]');
    if (!b || !ic || !/copy/i.test(`${b.getAttribute('aria-label') || ''} ${b.getAttribute('data-tip') || ''} ${b.textContent || ''} ${ic.parentElement?.getAttribute('aria-label') || ''}`)) return;
    ic.classList.remove('ic-done'); void (ic as SVGElement).getBoundingClientRect(); ic.classList.add('ic-done');
    window.setTimeout(() => ic.classList.remove('ic-done'), 1400);
  });
}
