// The only values components may use. Colours point at the theme (theme.ts); sizes are the Prospect standard.
import * as stylex from '@stylexjs/stylex';

export const color = stylex.defineConsts({
  bg: 'var(--p-bg)',
  side: 'var(--p-side)',
  surface: 'var(--p-surface)',
  hover: 'var(--p-hover)',
  raised: 'var(--p-raised)',
  raised2: 'var(--p-raised2)',
  raised3: 'var(--p-raised3)',   // what a raised2 button turns to under the pointer: hover is always one step lighter (Hayden, 14 Dec)
  line: 'var(--p-line)',
  lineStrong: 'var(--p-lineStrong)',
  text1: 'var(--p-text1)',
  text2: 'var(--p-text2)',
  text3: 'var(--p-text3)',
  text4: 'var(--p-text4)',
  onColour: 'var(--p-onColour)',
  shade: 'var(--p-shade)',
  accent: 'var(--p-accent)',
  accentHover: 'var(--p-accentHover)',
  accentText: 'var(--p-accentText)',
  accentSoft: 'var(--p-accentSoft)',
  selected: 'var(--p-selected)',
  selectedText: 'var(--p-selectedText)',
  nothing: 'var(--p-nothing)',
  nothingText: 'var(--p-nothingText)',
  bad: 'var(--p-bad)',
  badText: 'var(--p-badText)',
  later: 'var(--p-later)',
  laterText: 'var(--p-laterText)',
  lead: 'var(--p-lead)',
  leadText: 'var(--p-leadText)',
  win: 'var(--p-win)',
  winText: 'var(--p-winText)',
  none: 'var(--p-none)',
  noneText: 'var(--p-noneText)',
  away: 'var(--p-away)',
  awayText: 'var(--p-awayText)',
  late: 'var(--p-late)',
  lateText: 'var(--p-lateText)',
  done: 'var(--p-done)',
  doneText: 'var(--p-doneText)',
  warn: 'var(--p-warn)',
  warnText: 'var(--p-warnText)',
});
// Type scale B (Hayden, 12 Dec): four sizes only. xl headings use weight 600 and -0.02em.
// 24 Dec: the numbers are in base.css, so a phone can have its own (names a step bigger, held at arm's length) without any
// screen knowing. Computer: 12 13 14 20. Phone: 12 13 15 20.
export const size = stylex.defineConsts({ xs: 'var(--t-xs)', sm: 'var(--t-sm)', md: 'var(--t-md)', xl: 'var(--t-xl)' });
export const space = stylex.defineConsts({ s1: '2px', s2: '4px', s3: '8px', s4: '12px', s5: '16px', s6: '24px', s7: '32px' });
// Sizes A Compact (Hayden, 12 Dec): rows 32, buttons and inputs 40, gaps between sections 12.
export const box = stylex.defineConsts({ row: '32px', button: '40px', gap: '12px' });
// Square corners (Hayden, 12 Dec). Motion: 0.3s for opening and closing.
export const radius = stylex.defineConsts({ control: '0px', box: '0px' })   // square edges (Hayden, 14 Dec: no rounded edges);
export const motion = stylex.defineConsts({ ease: 'cubic-bezier(0.23, 1, 0.32, 1)', quick: '120ms', base: '300ms' });
