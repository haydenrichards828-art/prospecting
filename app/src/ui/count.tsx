// A number that says something is waiting for you: messages, late tasks, how many people you've picked (Hayden, 25 Dec: picked from
// Linear's list). It rolls when it changes, up for more and down for fewer, so you notice without looking for it. The
// first one pops in and the words beside it slide over to make room; the last one shrinks away.
// Not for numbers you read (calls made, prices, Stats): those are simply right.
// Always render it, with 0 when there's nothing, or it can't know it has just arrived.
import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';
import { useLayoutEffect, useRef, useState } from 'react';
import { calm, EASE, POP_OUT } from './motion';

const s = stylex.create({ box: { overflow: 'hidden' }, n: { gridArea: '1 / 1', display: 'block' }, rel: { position: 'relative' } });
// still: it's pinned to a corner (the sidebar, the tabs), so nothing beside it has to move
export function Count({ n, xs, label, still }: { n: number; xs: StyleXStyles; label?: string; still?: boolean }) {
  const box = useRef<HTMLSpanElement>(null), num = useRef<HTMLSpanElement>(null), was = useRef(n), born = useRef(0), [last, setLast] = useState(n);
  if (!born.current) born.current = performance.now();
  const show = n || last;
  useLayoutEffect(() => { const from = was.current; if (from === n) return; was.current = n; const b = box.current, a = num.current;
    // what loads just after a page opens is simply there
    if (!b || !a || document.hidden || performance.now() - born.current < 1500) { setLast(n); return; }
    if (!n) { const w = b.offsetWidth, run = b.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [{ scale: '1', opacity: 1 }, { scale: '0.3', opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' });
      if (!calm() && !still) b.animate([{ width: w + 'px' }, { width: 0, minWidth: 0, paddingInline: 0 }], { duration: 180, easing: EASE, fill: 'forwards' });
      const end = () => { if (!was.current) setLast(0); else run.cancel(); }; run.finished.then(end, end); return; }
    setLast(n);
    if (!from) { const w = b.offsetWidth; b.getAnimations().forEach(x => x.cancel()); if (calm()) { b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); return; }
      b.animate([{ scale: '0' }, { scale: '1' }], { duration: 320, easing: POP_OUT }); if (!still) b.animate([{ width: 0, minWidth: 0, paddingInline: 0 }, { width: w + 'px' }], { duration: 220, easing: EASE }); return; }
    if (calm()) return; const old = a.cloneNode(true) as HTMLElement, up = n > from ? 1 : -1; old.textContent = String(from); old.setAttribute('aria-hidden', 'true'); b.appendChild(old);
    const o = { duration: 240, easing: EASE }; a.animate([{ translate: `0 ${90 * up}%`, opacity: 0 }, { translate: '0 0', opacity: 1 }], o);
    const g = old.animate([{ translate: '0 0', opacity: 1 }, { translate: `0 ${-90 * up}%`, opacity: 0 }], { ...o, fill: 'forwards' }), gone = () => old.remove(); g.finished.then(gone, gone); }, [n, still]);
  return show ? <span ref={box} data-count={n} aria-label={label} {...stylex.props(!still && s.rel, xs, s.box)}><span ref={num} {...stylex.props(s.n)}>{show}</span></span> : null;
}
