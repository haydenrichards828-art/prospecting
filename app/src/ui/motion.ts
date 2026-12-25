// Prospect's motion, all of it (24 Dec, Hayden: "I want micro animations to be our strong point, use linear as a 100/100
// measure"). The springs and speeds here are Linear's own numbers, read from Linear itself, not guessed at: the list is
// in docs/design/motion-vs-linear.md, and `node tools/with_server.js node tools/motion_vs_linear.js` scores us against it.
//
//   The test for every one (Hayden, 24 Dec: "not for the sake of it"): it shows you something a hard cut wouldn't. Where
//   something went, that a press was felt, or which person was just deleted. If the still picture says as much, no motion.
//   Never animated: changing page, opening or stepping through people, logging a call, numbers going up, a new sort,
//   icons on hover, anything while you type.
//   Only opacity and movement animate, never width or height. Three exceptions, all Linear's too: the sidebar and the side
//   panel push the page as they move, and a menu changes height as you type in it.
//   Reduced motion keeps the fades and drops the movement (a fade is not motion under WCAG 2.3.3).
//
// How to use it (no part needs its own timings):
//   ref={out.pop}   on anything that comes and goes: it fades when React removes it (pop, shade, sheet, panel, page, item)
//   ref={flow}      on a list or a stack of sections: things added fade in, things removed fade out, the rest glide
//   mo.pop, mo.sheet, mo.ask, mo.shade, mo.panel, mo.row   the way in, as styles
//   Press and highlight are automatic on every button, link and row (base.css), nothing to add.
import * as stylex from '@stylexjs/stylex';
import { useCallback, useLayoutEffect, type CSSProperties, type RefObject } from 'react';
import { drawn } from './stack';

// Linear's springs as exact curves (tools/spring.js turns tension, friction and mass into these; don't edit by hand)
const POP = 'linear(0, .003 0.6%, .016 1.4%, .055 2.8%, .117 4.4%, .305 8.9%, .413 11.7%, .508 14.4%, .596 17.5%, .675 20.8%, .744 24.4%, .802 28.3%, .85 32.5%, .89 37.2%, .922 42.5%, .947 48.3%, .966 55%, .979 62.5%, .989 71.4%, 1)';   // 1500, 100: menus, pickers and tooltips
const POP_FADE = 'linear(0, .006 3.3%, .032 8.3%, .074 13.3%, .128 18.3%, .19 23.3%, .257 28.3%, .563 50%, .721 61.7%, .866 73.3%, .998 85%, 1)';   // the same spring heading for 200%, so it's solid halfway through
const PANEL = 'linear(0, .006 1.1%, .027 2.5%, .061 3.9%, .112 5.5%, .164 6.8%, .222 8.2%, .491 14.1%, .608 16.8%, .714 19.5%, .798 22%, .869 24.5%, .931 27.3%, .978 30%, 1.015 33%, 1.034 35.2%, 1.048 37.7%, 1.056 40.5%, 1.058 43.4%, 1.051 48.9%, 1.015 63.6%, 1.003 71.6%, .997 83.6%, 1)';   // 10000, 600, mass 20: a panel over the page
const FOLD = 'linear(0, .004 0.8%, .021 2%, .039 2.8%, .072 4%, .14 6%, .335 11.2%, .434 14%, .535 17.2%, .62 20.4%, .692 23.6%, .757 27.2%, .81 30.8%, .855 34.8%, .893 39.2%, .925 44.4%, .949 50%, .968 56.8%, .981 64%, .989 72.8%, 1)';   // 2000, 100: rows closing up or making room
const GROW = 'linear(0, .009 0.7%, .029 1.3%, .057 2%, .287 6.7%, .401 9.3%, .498 12%, .578 14.7%, .661 18%, .703 20%, .74 22%, .8 26%, .846 30%, .887 34.7%, .92 40%, .946 46%, .967 53.3%, .98 61.3%, .989 70.7%, 1)';   // 20000, 500: a menu changing height as you type
const PUSH = 'linear(0, .004 0.4%, .016 0.8%, .05 1.7%, .24 5.4%, .298 6.7%, .37 8.3%, .477 11.3%, .567 14.2%, .65 17.5%, .725 21.3%, .79 25.4%, .844 30%, .887 35%, .92 40.4%, .945 46.3%, .965 53.3%, .979 61.3%, .988 70.4%, 1)';   // 1000, 40, mass .1: a panel that moves the page over
const SIDE = 'linear(0, .005 1.6%, .022 3.4%, .049 5.3%, .09 7.5%, .174 11.3%, .377 19.4%, .467 23.1%, .556 27.2%, .63 30.9%, .689 34.4%, .741 37.8%, .79 41.6%, .831 45.3%, .872 50%, .907 55%, .935 60.3%, .957 66.3%, .973 72.5%, .985 79.7%, 1)';   // 420, 38: the sidebar, the same as its width in parts.tsx
const SETTLE = 'linear(0, .007 1.2%, .03 2.7%, .066 4.1%, .113 5.6%, .168 7.1%, .228 8.5%, .486 14.4%, .598 17.1%, .708 20%, .795 22.7%, .867 25.4%, .926 28%, .971 30.7%, 1.007 33.7%, 1.027 36.1%, 1.042 38.8%, 1.051 41.7%, 1.053 44.9%, 1.048 49.8%, 1.016 64.4%, 1.003 73.4%, .997 85.6%, 1)';   // 550, 32: the peek and the picked bar. They go a touch too far, then settle (filmed in Linear, 25 Dec)
export const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';        // small things of our own: quick, then settles
export const POP_OUT = 'cubic-bezier(0.34, 1.4, 0.64, 1)';   // a small round thing arriving: just past its size, then settles
const CLEAR = 'cubic-bezier(0.35, 0.2, 0.6, 1)';             // the fade that goes with SETTLE
const SOFT = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';         // pop ups in the middle, a card let go
const ROOM = 'cubic-bezier(0.28, 0.48, 0.04, 1)';            // a long list making room for a row that turned up by itself
const GLIDE = 'cubic-bezier(0.32, 0.72, 0, 1)';               // a page on a phone, the curve an iPhone uses (docs/design/phone.md)
export const MOVE = '@media (prefers-reduced-motion: no-preference)';
export const MS = { out: 150, soft: 200, fold: 250, grow: 150, push: 240, leave: 220, panel: 440, side: 320, room: 300, settle: 410, clear: 140 } as const;
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// browsers older than 2024 don't know linear(), and element.animate() would throw: they get the nearest plain curve
const exact = typeof CSS !== 'undefined' && !!CSS.supports?.('transition-timing-function', 'linear(0, 1)');
const ease = (spring: string) => exact ? spring : EASE;
// the same springs as numbers, for something that has to leave from wherever it had got to
const spring = (k: number, c: number) => { const a = c / 2, d = a * a - k; if (Math.abs(d) < 1e-6) return (ms: number) => 1 - Math.exp(-a * ms / 1000) * (1 + a * ms / 1000);
  const r = Math.sqrt(d), p = -a + r, q = -a - r; return (ms: number) => 1 - (q * Math.exp(p * ms / 1000) - p * Math.exp(q * ms / 1000)) / (q - p); };
const popShut = spring(2500, 100), popOpen = spring(1500, 100);

// ---- the way in ----
const fade = stylex.keyframes({ from: { opacity: 0 } });
const grow = stylex.keyframes({ from: { transform: 'scale(0.98)' } });
const boxIn = stylex.keyframes({ from: { opacity: 0, transform: 'scale(0.98)' } });
const riseIn = stylex.keyframes({ from: { transform: 'translateY(100%)' } });
const panelIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(20px)' } });
const rowIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(-6px)' }, to: { opacity: 1, transform: 'none' } });
const pushIn = stylex.keyframes({ from: { transform: 'translateX(100%)' } });   // a phone's page, from the side a finger pushes it back to
const peekIn = stylex.keyframes({ from: { transform: 'translateX(-10px)' } });
const lookIn = stylex.keyframes({ from: { transform: 'translateX(30px)' } });
const barIn = stylex.keyframes({ from: { transform: 'translateY(15px)' } });
const WIDE = '@media (min-width: 701px) and (prefers-reduced-motion: no-preference)', PHONE = '@media (max-width: 700px) and (prefers-reduced-motion: no-preference)';
export const mo = stylex.create({
  pop: { animationName: { default: fade, [MOVE]: `${fade}, ${grow}` }, animationDuration: { default: '60ms', [MOVE]: '60ms, 360ms' }, animationTimingFunction: { default: POP_FADE, [MOVE]: `${POP_FADE}, ${POP}` }, transformOrigin: 'var(--transform-origin, top left)' },   // Base UI sets --transform-origin to the side touching the button
  peek: { animationName: { default: fade, [MOVE]: `${fade}, ${peekIn}` }, animationDuration: { default: '60ms', [MOVE]: '60ms, 360ms' }, animationTimingFunction: { default: POP_FADE, [MOVE]: `${POP_FADE}, ${POP}` } },
  look: { animationName: { default: fade, [MOVE]: `${fade}, ${lookIn}` }, animationDuration: { default: '140ms', [MOVE]: '140ms, 410ms' }, animationTimingFunction: { default: CLEAR, [MOVE]: `${CLEAR}, ${SETTLE}` } },
  bar: { animationName: { default: fade, [MOVE]: `${fade}, ${barIn}` }, animationDuration: { default: '140ms', [MOVE]: '140ms, 410ms' }, animationTimingFunction: { default: CLEAR, [MOVE]: `${CLEAR}, ${SETTLE}` } },
  sheet: { animationName: { default: fade, [WIDE]: boxIn, [PHONE]: riseIn }, animationDuration: '200ms', animationTimingFunction: SOFT },   // on a phone it comes up from the bottom edge
  ask: { animationName: { default: fade, [MOVE]: boxIn }, animationDuration: '200ms', animationTimingFunction: SOFT },   // always in the middle, on a phone too
  shade: { animationName: fade, animationDuration: '200ms', animationTimingFunction: SOFT },
  panel: { animationName: { default: fade, [MOVE]: panelIn }, animationDuration: { default: '150ms', [MOVE]: '440ms' }, animationTimingFunction: { default: 'ease-out', [MOVE]: PANEL } },
  push: { animationName: { default: fade, [MOVE]: pushIn }, animationDuration: { default: '120ms', [MOVE]: '280ms' }, animationTimingFunction: GLIDE },   // phones only: a page over the list
  dim: { animationName: fade, animationDuration: '280ms', animationTimingFunction: 'ease-out' },
  row: { animationName: { default: fade, [MOVE]: rowIn }, animationDuration: '180ms', animationTimingFunction: EASE },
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
  return { ...v, left, transformOrigin: `${Math.round(ox)}px ${up ? '100%' : '0'}` } as CSSProperties;
}

// ---- the way out ----
// React takes a closed menu, sheet or row off the page in one go. The app is right to move on that fast, so nothing here
// makes it wait: the piece React just let go of is put in a layer over the page that can't be clicked, and fades there.
// It is the same element, not a copy, so there's nothing to draw twice.
type Gone = { r: DOMRect; from: number; size: number; origin?: string; css: string; clip: DOMRect | null; scroll: [Element, number, number][] };
type Leave = 'pop' | 'box' | 'ask' | 'panel' | 'push' | 'over' | 'settle';   // over: a phone's page, off to the right. The rest: a menu, a pop up in the middle (down off the screen on a phone), a question with its own shade, a panel over the page, a panel beside it
type Way = { how?: Leave; ms?: number; dx?: number; dy?: number; z?: number; edge?: { side: 'bottom' | 'right'; from: number; to: number }; side?: { from: number; to: number } };
function scrollerOf(el: Element | null): DOMRect | null { for (let e = el; e && e !== document.body; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowY)) return e.getBoundingClientRect(); return null; }
const scaleOf = (el: HTMLElement) => { const m = getComputedStyle(el).transform; return m && m !== 'none' ? new DOMMatrix(m).a : 1; };
function look(el: HTMLElement, clip = false): Gone | null {
  if (document.hidden) return null; let r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return null;
  const cs = getComputedStyle(el), up = el.parentElement ? getComputedStyle(el.parentElement) : null, scroll: Gone['scroll'] = [], size = scaleOf(el);
  if (Math.abs(size - 1) > 0.0005) { const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat); r = new DOMRect(r.left - ox * (1 - size), r.top - oy * (1 - size), el.offsetWidth, el.offsetHeight); }   // caught while still growing: where it would sit at full size
  for (const e of [el, ...el.querySelectorAll('*')]) if (e.scrollTop || e.scrollLeft) scroll.push([e, e.scrollTop, e.scrollLeft]);
  return { r, from: +cs.opacity || 0, size, origin: cs.transformOrigin, css: up ? `color:${up.color};font:${up.font};letter-spacing:${up.letterSpacing};line-height:${up.lineHeight}` : '', clip: clip ? scrollerOf(el.parentElement) : null, scroll };
}
const NAMES = ['id', 'role', 'aria-label', 'aria-labelledby', 'data-row', 'data-col', 'data-rail', 'data-tip', 'data-person', 'autofocus'];   // so nothing finds it by name while it fades
function fadeAway(el: HTMLElement, g: Gone, w: Way = {}) {
  const box = document.createElement('div'); box.setAttribute('data-ghost', ''); box.setAttribute('aria-hidden', 'true'); box.inert = true;
  const c = g.clip, px = (n: number) => Math.max(0, n) + 'px';
  const cut = (bottom = innerHeight, right = innerWidth) => `inset(${px(c?.top ?? 0)} ${px(innerWidth - Math.min(right, c?.right ?? innerWidth))} ${px(innerHeight - Math.min(bottom, c?.bottom ?? innerHeight))} ${px(c?.left ?? 0)})`, clip = c ? `clip-path:${cut()};` : '';
  const at = (k: 'from' | 'to') => cut(w.edge?.side === 'bottom' ? w.edge[k] : undefined, w.edge?.side === 'right' ? w.edge[k] : w.side?.[k]);
  box.style.cssText = `position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:${w.z ?? 20};${clip}${g.css}`;
  for (const e of [el, ...el.querySelectorAll('[id],[role],[data-row],[data-tip],[aria-label]')]) for (const n of NAMES) e.removeAttribute(n);
  el.getAnimations().forEach(a => a.cancel());
  Object.assign(el.style, { position: 'absolute', inset: 'auto', left: g.r.left + 'px', top: g.r.top + 'px', width: g.r.width + 'px', height: g.r.height + 'px', minWidth: '0', minHeight: '0', maxWidth: 'none', maxHeight: 'none', margin: '0', transform: 'none', translate: 'none', scale: 'none', animation: 'none', transition: 'none' });
  box.appendChild(el); document.body.appendChild(box); for (const [e, t, l] of g.scroll) { e.scrollTop = t; e.scrollLeft = l; }
  const done = () => box.remove(), still = calm(), o = g.from || 1, all = { fill: 'both' as const };
  let a: Animation;
  if (w.how === 'pop' && !still) {
    // a menu shrinks back towards its button while it's still solid, then dissolves. It leaves from however far it had
    // opened (its spring heads for 200%, so its size says how far past solid it was), and nothing jumps.
    if (g.origin) el.style.transformOrigin = g.origin; const raw = o < 0.995 ? o : Math.max(1, Math.min(2, (g.size - 0.98) / 0.01)), f: Keyframe[] = [];
    for (let t = 0; t <= 176; t += 8) { const y = popShut(t); f.push({ opacity: Math.min(1, raw * (1 - y)), scale: String(g.size + (0.98 - g.size) * y) }); } f.push({ opacity: 0, scale: '0.98' });
    a = el.animate(f, { duration: 184, ...all }); live.set(el, box);
  } else if (w.how === 'box' && !still) {
    if (innerWidth <= 700) a = el.animate([{ translate: '0 0' }, { translate: `0 ${Math.max(0, innerHeight - g.r.top)}px` }], { duration: MS.soft, easing: SOFT, ...all });   // down the way it came, from wherever a finger left it
    else a = el.animate([{ opacity: o, scale: String(g.size) }, { opacity: 0, scale: '0.98' }], { duration: MS.soft, easing: SOFT, ...all });
  } else if (w.how === 'panel' && !still) a = el.animate([{ opacity: o, translate: '0 0' }, { opacity: 0, translate: '20px 0' }], { duration: MS.panel, easing: ease(PANEL), ...all });
  else if (w.how === 'settle' && !still) { el.animate([{ translate: '0 0' }, { translate: `${w.dx ?? 0}px ${w.dy ?? 0}px` }], { duration: MS.settle, easing: ease(SETTLE), ...all }); a = el.animate([{ opacity: o }, { opacity: 0 }], { duration: MS.clear, easing: CLEAR, ...all }); }
  else if (w.how === 'over' && !still) a = el.animate([{ translate: '0 0' }, { translate: `${innerWidth - g.r.left}px 0` }], { duration: MS.leave, easing: GLIDE, ...all });
  else if (w.how === 'push' && !still) a = el.animate([{ left: g.r.left + 'px' }, { left: innerWidth + 'px' }], { duration: MS.push, easing: ease(PUSH), ...all });   // left, not translate, so it keeps step with the page beside it
  else a = el.animate([{ opacity: o, translate: '0 0' }, { opacity: 0, translate: still || !w.dy ? '0 0' : `0 ${w.dy}px` }], { duration: w.edge && !w.side ? MS.fold : w.ms ?? MS.out, easing: w.edge && !w.side ? ease(FOLD) : 'ease-out', ...all });
  if (w.how === 'ask' && !still) el.firstElementChild?.animate([{ scale: '1' }, { scale: '0.98' }], { duration: MS.soft, easing: SOFT, ...all });   // the shade fades, the box draws back as every other pop up does
  if (w.edge || w.side) box.animate([{ clipPath: at('from') }, { clipPath: at('to') }], { duration: w.side ? MS.side : MS.fold, easing: ease(w.side ? SIDE : FOLD), ...all });
  a.finished.then(done, done); return box;
}
// A sheet that steps to another sheet (Text them, then who to) is one box changing, not one leaving and one arriving: when
// a new one mounts in the same moment the old one went, neither end of it is animated.
type Kind = 'shade' | 'sheet';
const went = { at: -1, boxes: [] as HTMLElement[] };
const swapped = () => performance.now() - went.at < 34;
// a menu opened again before the last one has finished leaving: it turns round from where that one had got to
const live = new Map<HTMLElement, HTMLElement>(), sameMenu = (a: HTMLElement, b: HTMLElement) => a.className === b.className && a.textContent === b.textContent;
function turnBack(el: HTMLElement) {
  for (const [g, box] of live) { if (!box.isConnected) { live.delete(g); continue; } if (!sameMenu(g, el)) continue;
    const cs = getComputedStyle(g), o = +cs.opacity, s = parseFloat(cs.scale) || 1, f: Keyframe[] = []; live.delete(g); box.remove(); if (calm()) return;
    el.style.animation = 'none'; for (let t = 0; t <= 352; t += 8) { const y = popOpen(t); f.push({ opacity: Math.min(1, o + (2 - o) * y), transform: `scale(${s + (1 - s) * y})` }); }
    el.animate(f, { duration: 352 }); return; }
}
// A menu that gets shorter or longer as you type in it, or press something in it, glides to its new height. Its rows are
// already the new ones; only the box catches up. Opening upwards it's left alone: its bottom edge is what holds still.
function stretch(el: HTMLElement) {
  let h = el.offsetHeight, run: Animation | null = null;
  const seen = new MutationObserver(() => { const from = run ? el.offsetHeight : h; run?.cancel(); run = null; h = el.offsetHeight;
    if (Math.abs(h - from) < 2 || calm() || el.dataset.side === 'top' || performance.now() - Math.max(actedAt, typedAt) > 400) return;
    const a = run = el.animate([{ height: from + 'px', overflow: 'clip' }, { height: h + 'px', overflow: 'clip' }], { duration: MS.grow, easing: ease(GROW) }), end = () => { if (run === a) run = null; }; a.finished.then(end, end); });
  seen.observe(el, { childList: true, subtree: true, characterData: true }); requestAnimationFrame(() => { if (!run) h = el.offsetHeight; }); return () => seen.disconnect();
}
// Base UI takes a pop up's whole layer off the page before React lets go of the pop up, too late to ask where it was. So
// where each one sits is kept while it's open: when it settles, when it changes size, and just before each press or key.
const open = new Map<HTMLElement, Gone | null>();
const mark = () => { for (const el of open.keys()) if (el.isConnected) open.set(el, look(el)); };
const leaver = (w: Way, kind?: Kind) => (el: HTMLElement | null) => {
  if (!el) return;
  if (kind && swapped()) { el.getAnimations().forEach(a => a.finish()); went.boxes.forEach(b => b.remove()); went.boxes = []; }
  const pop = w.how === 'pop'; if (pop) turnBack(el); const unStretch = pop ? stretch(el) : undefined;
  open.set(el, null); const ro = new ResizeObserver(() => { if (el.isConnected) open.set(el, look(el)); }); ro.observe(el);
  return () => { const g = (el.isConnected && look(el)) || open.get(el); open.delete(el); ro.disconnect(); unStretch?.(); if (!g || drawn.on) return;   // drawn: a finger or the phone's own back already took it away
   
    if (kind) { if (!swapped()) went.boxes = []; went.at = performance.now(); }
    queueMicrotask(() => { if (el.isConnected) return;   // only a new ref, still on the page
      if (kind && document.querySelector(`[data-sheet="${kind}"]:not([data-ghost] *)`)) return;   // another sheet took its place
      const b = fadeAway(el, g, w); if (kind) went.boxes.push(b); }); };
};
export const out = {
  pop: leaver({ z: 90, how: 'pop' }),
  shade: leaver({ z: 64, ms: MS.soft }, 'shade'), sheet: leaver({ z: 66, how: 'box' }, 'sheet'), ask: leaver({ z: 72, how: 'ask', ms: MS.soft }),
  pill: leaver({ z: 60, dy: 6 }), bar: leaver({ z: 60, how: 'settle', dy: 15 }), look: leaver({ z: 70, how: 'settle', dx: 20 }), push: leaver({ z: 41, how: 'over' }), dim: leaver({ z: 40, ms: MS.leave }), panel: leaver({ z: 41, how: 'panel' }), page: leaver({ z: 41 }), item: leaver({ z: 20 }),
};

// ---- a panel beside the page: the page moves over with it, as one piece ----
// Not when the page itself just changed (that's at once), and not when one panel takes another's place (the next person).
let pageAt = -1e4, pushAt = -1e4; export const pageChanged = () => { pageAt = performance.now(); };
export function push(el: HTMLElement | null) {
  if (!el) return; const main = el.parentElement?.querySelector<HTMLElement>(':scope > main'), t = performance.now(), o = () => ({ duration: MS.push, easing: ease(PUSH) });
  if (main && !calm() && t - pageAt > 80 && t - pushAt > 34 && t - actedAt < ANSWER) el.animate([{ marginRight: -el.offsetWidth + 'px' }, { marginRight: '0px' }], o());
  return () => { const g = look(el), w = el.offsetWidth; pushAt = performance.now(); if (!g) return;
    queueMicrotask(() => { if (el.isConnected || !main?.isConnected || main.parentElement?.querySelector(':scope > aside') || performance.now() - pageAt < 80) return;
      fadeAway(el, g, { z: 19, how: 'push' }); if (calm()) return; const m = parseFloat(getComputedStyle(main).marginRight) || 0; main.animate([{ marginRight: m + w + 'px' }, { marginRight: m + 'px' }], o()); }); };
}

// one element that needs its own ref and a way out
export const useBoth = <T extends HTMLElement>(box: RefObject<T | null>, way: (el: HTMLElement | null) => void | (() => void)) => useCallback((el: T | null) => { box.current = el; const end = way(el); return () => { end?.(); box.current = null; }; }, [box, way]);

// something that scrolls fades out at the edge where there's more (base.css .edge): {...edge(stylex.props(...))}. foot: only at the bottom, for a list whose heading sticks to the top
export const edge = <T extends { className?: string }>(p: T, foot?: 'foot'): T => ({ ...p, className: (p.className || '') + (foot ? ' edge edge-foot' : ' edge') });
// the top fade only exists once something has really been scrolled
addEventListener('scroll', e => { const t = e.target; if (t instanceof HTMLElement && t.classList.contains('edge')) t.toggleAttribute('data-up', t.scrollTop > 0); }, { capture: true, passive: true });

// ---- lists: what's added fades in, what's removed fades out, everything else glides to its new place ----
type P = { x: number; y: number; w: number; h: number };
type Box = { el: HTMLElement; pos: Map<HTMLElement, P>; at: number; scene?: string };
// A list glides as the answer to a press or a key since it came on screen. Details that load a moment after a page opens
// are simply there. The one thing that moves by itself (Linear's rule, 24 Dec): a record that turns up in a list you've been
// looking at. The rows part to let it in instead of jumping under your pointer, and only once your hands have been still.
let actedAt = -1e4; if (typeof document !== 'undefined') for (const e of ['pointerup', 'keydown', 'click']) document.addEventListener(e, () => { actedAt = performance.now(); }, true);
const ANSWER = 3000;   // the longest a change can take and still be the answer to that press
const BUSY = 300, MANY = 10, SETTLED = 1500;   // Linear's: hands off for 300ms, no more than 10 at once. Ours: the list has been there a second and a half
const boxes = new Map<HTMLElement, Box>();
let typedAt = -1e4;
const kidsOf = (el: HTMLElement) => [...el.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
const sceneOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-scene]')?.dataset.scene;
function read(b: Box) { const at = new Map<HTMLElement, P>(), { el } = b;
  for (const k of kidsOf(el)) { if (k.offsetWidth < 4 || k.offsetHeight < 4) continue;   // focus guards and hidden rows
    const own = k.offsetParent === el; at.set(k, { x: k.offsetLeft - (own ? 0 : el.offsetLeft), y: k.offsetTop - (own ? 0 : el.offsetTop), w: k.offsetWidth, h: k.offsetHeight }); }
  return at; }
const settle = (b: Box) => { b.pos = read(b); b.scene = sceneOf(b.el); };
const FAR = 240;   // further than this and it starts closer, so a big change reads as a short move and never a blur
// what changed in one list, in page coordinates: what stayed and moved (from o to z), what's new, what's gone
type Moved = { k: HTMLElement; dx: number; dy: number; o: DOMRect; z: DOMRect };
type Plan = { room: boolean; b: Box; moved: Moved[]; stay: HTMLElement[]; fresh: [HTMLElement, DOMRect][]; gone: [HTMLElement, DOMRect][]; seen: (r: DOMRect) => boolean; clip: DOMRect | null };
function plan(b: Box, kids: boolean, told = false, room = false): Plan | null {
  const { el, pos: had } = b, now = read(b), scene = sceneOf(el), t = performance.now(); if (scene !== b.scene) b.at = t;
  b.pos = now; b.scene = scene; if (document.hidden) return null;
  if (kids && !told && t - b.at > SETTLED && t - actedAt > BUSY) { const add = [...now.keys()].filter(k => !had.has(k)); room = add.length > 0 && add.length <= MANY && add.every(k => k.dataset.row) && ![...had.keys()].some(k => !now.has(k)); }
  if (!room && !told && (t - typedAt < 260 || actedAt <= b.at || t - actedAt > ANSWER)) return null;
  const v = el.getBoundingClientRect(), ox = v.left + el.clientLeft - el.scrollLeft, oy = v.top + el.clientTop - el.scrollTop, at = (p: P) => new DOMRect(ox + p.x, oy + p.y, p.w, p.h);
  const stay = [...now.keys()].filter(k => had.has(k)), fresh = kids ? [...now.keys()].filter(k => !had.has(k)) : [], gone = kids ? [...had.keys()].filter(k => !now.has(k)) : [];
  if (!stay.length || (gone.length && fresh.length && gone.length + fresh.length > stay.length + 2)) return null;   // a different list, not this one changing
  const clip = scrollerOf(el), top = clip?.top ?? 0, bot = clip?.bottom ?? innerHeight, seen = (r: DOMRect) => r.bottom > top && r.top < bot && r.width > 0 && r.height > 0, moved: Moved[] = [];
  for (const k of stay) { const o = at(had.get(k)!), z = at(now.get(k)!); if (!seen(o) && !seen(z)) continue;
    const run = k.getAnimations().filter(x => x.id === 'glide'), t = run.length ? getComputedStyle(k).translate.split(' ').map(parseFloat) : [0, 0];   // caught mid glide: carry on from where it is
    const dx = clamp(o.x - z.x + (t[0] || 0), -FAR, FAR), dy = clamp(o.y - z.y + (t[1] || 0), -FAR, FAR); if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) moved.push({ k, dx, dy, o, z }); }
  return { room, b, moved, stay, fresh: fresh.map(k => [k, at(now.get(k)!)]), gone: gone.map(k => [k, at(had.get(k)!)]), seen, clip };
}
// Where something is taken out or put in, its neighbour slides over it or off it like a drawer: the edge of what's
// showing is exactly the neighbour's edge, on every frame, so two rows of words are never on top of each other.
type Edge = { side: 'bottom' | 'right'; from: number; to: number };
const first = (xs: Moved[], by: (m: Moved) => number) => xs.sort((a, b) => by(a) - by(b))[0];
function edgeOut(r: DOMRect, ms: Moved[]): Edge | undefined {
  const d = first(ms.filter(m => m.dy > 0 && m.o.top >= r.bottom - 3), m => m.o.top); if (d) return { side: 'bottom', from: d.z.top + d.dy, to: d.z.top };
  const x = first(ms.filter(m => m.dx > 0 && m.o.left >= r.right - 3 && m.o.top < r.bottom && m.o.bottom > r.top), m => m.o.left); return x && { side: 'right', from: x.z.left + x.dx, to: x.z.left }; }
function edgeIn(r: DOMRect, ms: Moved[]): Edge | undefined {
  const d = first(ms.filter(m => m.dy < 0 && m.z.top >= r.bottom - 3), m => m.z.top); if (d) return { side: 'bottom', from: d.z.top + d.dy, to: d.z.top };
  const x = first(ms.filter(m => m.dx < 0 && m.z.left >= r.right - 3 && m.z.top < r.bottom && m.z.bottom > r.top), m => m.z.left); return x && { side: 'right', from: x.z.left + x.dx, to: x.z.left }; }
function play(ps: Plan[]) {
  const all = ps.flatMap(p => p.moved), still = calm();
  for (const { room, b, moved, stay, fresh, gone, seen, clip } of ps) {
    if (room) {   // the rows part, then the new one is uncovered in the gap
      for (const [k, r] of fresh) if (seen(r)) k.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0)' }], { duration: 250, delay: 75, easing: 'ease-out', fill: 'backwards' });
      if (!still) for (const { k, dx, dy } of moved) { k.getAnimations().forEach(x => { if (x.id === 'glide') x.cancel(); }); k.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: MS.room, easing: ROOM, id: 'glide' }); }
      continue; }
    // the sidebar folding: what leaves is cut off by its moving edge, so it never lies over the board (data-to: the width it's going to)
    const f = b.el.dataset.to, v = f && !still ? b.el.getBoundingClientRect() : null, side = v && Math.abs(v.width - +f!) > 1 ? { from: v.right, to: v.left + +f! } : undefined, step = side ? { duration: MS.side, easing: ease(SIDE) } : { duration: MS.fold, easing: ease(FOLD) };   // everything in the sidebar moves on the sidebar's own spring, or the rows run into the words they're covering
    if (gone.length <= 6) { const cs = gone.length ? getComputedStyle(b.el) : null;
      for (const [k, r] of gone) if (cs && !k.isConnected && k.dataset.left == null && seen(r)) fadeAway(k, { r, from: 1, size: 1, css: `color:${cs.color};font:${cs.font};letter-spacing:${cs.letterSpacing};line-height:${cs.lineHeight}`, clip, scroll: [] }, { z: 20, ms: side ? 90 : 120, edge: still ? undefined : edgeOut(r, all), side }); }
    for (const [k, r] of fresh) { if (!seen(r) || k.getAnimations().length) continue; const e = still ? undefined : edgeIn(r, all), below = b.el.dataset.from === 'below';
      if (side) { k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 40, easing: 'ease-out', fill: 'backwards' }); continue; }   // with the other words
      if (fresh.length <= 4) k.animate(still || e ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: below ? '0 12px' : '0 -6px' }, { opacity: 1, translate: '0 0' }], { duration: e ? 120 : 180, easing: EASE });   // a whole group opening is just there, uncovered by the group under it
      if (e) { const cut = (at: number) => e.side === 'bottom' ? `inset(0 0 ${r.bottom - at}px 0)` : `inset(0 ${r.right - at}px 0 0)`; k.animate([{ clipPath: cut(e.from) }, { clipPath: cut(e.to) }], step); } }
    if (still) continue;
    if (!fresh.length && !gone.length && moved.length > 5 && moved.some(m => m.dy > 2) && moved.some(m => m.dy < -2)) continue;   // a new sort order: there at once, not twenty rows crossing
    for (const { k, dx, dy } of moved) { k.getAnimations().forEach(x => { if (x.id === 'glide') x.cancel(); }); k.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { ...step, id: 'glide' }); }
  }
}
const parentBox = (el: HTMLElement) => { for (let e = el.parentElement; e; e = e.parentElement) if (boxes.has(e)) return boxes.get(e); return undefined; };
const ripple = (b: Box, told = false) => { const own = plan(b, true, told), ps = [own]; for (let p = parentBox(b.el); p; p = parentBox(p.el)) ps.push(plan(p, false, told, !!own?.room)); play(ps.filter(p => p !== null)); };   // the list, then everything around it that shifts as it changes size
export function flow(el: HTMLElement | null) {
  if (!el || typeof MutationObserver === 'undefined') return; const b: Box = { el, pos: new Map(), at: performance.now() }; boxes.set(el, b); settle(b);
  const mo = new MutationObserver(() => { if (boxes.has(el)) ripple(b); }); mo.observe(el, { childList: true });
  const ro = new ResizeObserver(() => { if (!el.getAnimations({ subtree: false }).length) settle(b); }); ro.observe(el);
  return () => { mo.disconnect(); ro.disconnect(); boxes.delete(el); };
}
// for a change the list can't see for itself (a row hidden while the server is asked)
export const flowNow = (el: HTMLElement | null) => { const b = el && (boxes.get(el) || parentBox(el)); if (b) ripple(b, true); };

// ---- press: every control lights the moment you press it, and nothing changes size (24 Dec: Linear's buttons don't either) ----
const PRESS = 'button,a[href],[role="button"],[role="menuitem"],[role="option"],[role="tab"],[role="radio"],[role="switch"],[role="menuitemradio"],[role="menuitemcheckbox"]';
let held: { c: HTMLElement; at: number; t: number } | null = null;
const letGo = () => { const h = held; if (!h) return; held = null; if (h.t) { clearTimeout(h.t); light(h); } setTimeout(() => h.c.removeAttribute('data-press'), Math.max(0, 90 - (performance.now() - h.at))); };   // a quick tap still shows
const bare = (c: HTMLElement) => c.offsetWidth <= 360 && /^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(c).backgroundColor);   // a bin, a back arrow, a round tick: no box of its own, so it dims instead of flashing a square
const light = (h: { c: HTMLElement; at: number; t: number }) => { h.t = 0; h.at = performance.now(); h.c.setAttribute('data-press', bare(h.c) ? 'bare' : 'lit'); };
export function startMotion() {
  document.addEventListener('pointerdown', e => {
    mark(); for (const b of boxes.values()) settle(b);   // where everything is, just before anything changes
    const c = (e.target as Element | null)?.closest?.<HTMLElement>(PRESS); if (!c || e.button || c.matches(':disabled,[aria-disabled="true"]') || (e.target as Element).closest('input,textarea,select')) return;
    letGo(); held = { c, at: 0, t: 0 };
    if (e.pointerType === 'touch') { const h = held; h.t = window.setTimeout(() => light(h), 60); } else light(held);   // a finger may be starting to scroll, so wait a moment
  }, true);
  document.addEventListener('pointerup', letGo, true);
  const drop = () => { if (held) { clearTimeout(held.t); held.c.removeAttribute('data-press'); held = null; } };   // it became a scroll or a drag
  document.addEventListener('pointercancel', drop, true); document.addEventListener('dragstart', drop, true); addEventListener('blur', drop);
  document.addEventListener('keydown', e => { mark(); if (e.key === 'Enter') typedAt = -1e4; if (e.key.length > 1 || e.metaKey || e.ctrlKey || !(e.target as Element)?.closest?.('input,textarea')) for (const b of boxes.values()) settle(b); }, true);
  document.addEventListener('input', e => { if ((e.target as Element)?.matches?.('input:not([type=checkbox]):not([type=radio]),textarea')) typedAt = performance.now(); }, true);
  document.addEventListener('touchstart', () => {}, { passive: true });   // iPhones only show a press state when something listens for touches
}

// ---- the button a menu belongs to stays lit until the menu closes (base.css [data-open]; Hayden, 25 Dec) ----
// A button with words on it goes blue, like any button that's on. One that is only an icon lights a step, because a blue icon already means something is set.
export function useLit(at: HTMLElement | null | undefined) { useLayoutEffect(() => { if (!at?.matches?.('button,[role="button"]')) return;
  at.setAttribute('data-open', (at.textContent || '').trim() ? 'full' : 'lit'); return () => at.removeAttribute('data-open'); }, [at]); }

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

// ---- a card let go after a drag: it flies from the hand to its slot, or home if it didn't move ----
export function carry(el: HTMLElement | null, home: HTMLElement | null) {
  if (!el) return null; const r = el.getBoundingClientRect(), box = el.cloneNode(true) as HTMLElement; box.setAttribute('data-ghost', '');
  for (const e of [box, ...box.querySelectorAll('*')]) for (const n of NAMES) e.removeAttribute(n);
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', transform: 'none', zIndex: '60' }); document.body.appendChild(box); if (home) home.style.opacity = '0.35';
  const to = (t: HTMLElement | null) => { if (home && t !== home) home.style.opacity = ''; if (!t || !t.isConnected) { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MS.out }).finished.finally(() => box.remove()); if (home) home.style.opacity = ''; return; }
    const z = t.getBoundingClientRect(), dx = z.left - r.left, dy = z.top - r.top; t.getAnimations().forEach(a => a.cancel()); t.style.opacity = '0';
    const ms = calm() ? 0 : MS.soft, end = () => { t.style.transition = 'none'; t.style.opacity = ''; void t.offsetWidth; t.style.transition = ''; box.remove(); };   // the real card takes over in the same frame, no fade
    (box.firstElementChild as HTMLElement | null)?.animate([{ transform: 'scale(1.02)' }, { transform: 'scale(1)', boxShadow: 'none' }], { duration: ms, easing: SOFT, fill: 'forwards' });
    const fly = box.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], { duration: ms, easing: SOFT, fill: 'forwards' }); fly.finished.then(end, end);
    let at = z; const aim = () => { if (fly.playState !== 'running' || !t.isConnected) return; const q = t.getBoundingClientRect(); if (q.top !== at.top || q.left !== at.left) { at = q; (fly.effect as KeyframeEffect).setKeyframes([{ translate: '0 0' }, { translate: `${q.left - r.left}px ${q.top - r.top}px` }]); } requestAnimationFrame(aim); }; requestAnimationFrame(aim); };   // the column can still be settling as it flies (its heading grows a line): it lands where the slot ends up
  return { home: () => to(home),
    // find: its new place, if it turns up there within a moment (one that waits on the server goes home instead)
    into: (find: () => HTMLElement | null | undefined, ok?: () => void, no?: () => void) => { let t0 = performance.now(), wait = 180; const look2 = () => { const t = find(); if (t) { to(t); ok?.(); return; }
      if (document.querySelector('[role="alertdialog"],[data-sheet="sheet"]:not([data-ghost] *)')) { t0 = performance.now(); wait = 400; }   // it's asking something first: the card waits where you dropped it, then lands or goes home
      if (performance.now() - t0 > wait) { to(home); no?.(); } else requestAnimationFrame(look2); }; look2(); } };
}
export type Carry = ReturnType<typeof carry>;
