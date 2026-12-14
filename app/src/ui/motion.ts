// 14 Dec: small, quiet entrances for the things that appear often: menus and pickers, toasts, the person panel,
// and a new note. Fast (140 to 220ms), ease out, only opacity and transform, nothing on exit (exits are instant so
// nothing waits). Logging a call is never animated. Reduced motion: these collapse to a 1ms fade.
import * as stylex from '@stylexjs/stylex';

const popIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(-4px) scale(0.97)' }, to: { opacity: 1, transform: 'none' } });
const toastIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(-50%) translateY(8px)' }, to: { opacity: 1, transform: 'translateX(-50%)' } });
const panelIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } });
const rowIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(-6px)' }, to: { opacity: 1, transform: 'none' } });
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)', RM = '@media (prefers-reduced-motion: reduce)';

export const mo = stylex.create({
  pop: { animationName: popIn, animationDuration: { default: '140ms', [RM]: '1ms' }, animationTimingFunction: EASE, transformOrigin: 'top left' },
  toast: { animationName: toastIn, animationDuration: { default: '180ms', [RM]: '1ms' }, animationTimingFunction: EASE },
  panel: { animationName: panelIn, animationDuration: { default: '220ms', [RM]: '1ms' }, animationTimingFunction: EASE },
  row: { animationName: rowIn, animationDuration: { default: '220ms', [RM]: '1ms' }, animationTimingFunction: EASE },
});
