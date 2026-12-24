// Prospect's motion, all of it (24 Dec, Hayden: "the microanimations are subpar, I want it to feel like Linear").
// One rule from Linear's own stylesheet: things arrive fast and leave softly. A highlight lights with no wait and
// fades over 150ms; a menu builds in about 70ms and draws back into its button when you're done with it. What moves on screen glides to its
// new place instead of jumping, so you never lose track of it. The audit and the numbers are in docs/design/motion.md.
//
//   The test for every one (Hayden, 24 Dec: "not for the sake of it"): it shows you something a hard cut wouldn't. Where
//   something went, that a press was felt, or which person was just deleted. If the still picture says as much, no motion.
//   Never animated: changing page, opening or stepping through people, logging a call, numbers going up, a new sort,
//   icons on hover, anything while typing, and anything that arrives by itself.
//   Only opacity and movement (translate, scale) animate, never width or height, so nothing stutters on a phone.
//   Reduced motion keeps the fades and drops the movement (a fade is not motion under WCAG 2.3.3).
//
// How to use it (no part needs its own timings):
//   ref={out.pop}   on anything that comes and goes: it fades when React removes it (pop, shade, toast, panel, page, item)
//   ref={flow}      on a list or a stack of sections: things added fade in, things removed fade out, the rest glide
//   mo.pop, mo.sheet, mo.shade, mo.toast, mo.panel, mo.row   the way in, as styles
//   Press and highlight are automatic on every button, link and row (base.css), nothing to add.
import * as stylex from '@stylexjs/stylex';
import { useCallback, type CSSProperties, type RefObject } from 'react';

export const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';        // things arriving: quick, then settles
export const GLIDE = 'cubic-bezier(0.32, 0.72, 0, 1)';       // things already on screen moving to a new place
export const MOVE = '@media (prefers-reduced-motion: no-preference)';
export const MS = { out: 150, pop: 160, sheet: 180, panel: 220, glide: 220 } as const;
export const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- the way in ----
const fade = stylex.keyframes({ from: { opacity: 0 } });
// Linear's own pop up, measured frame by frame from Hayden's recording (24 Dec, 9:19pm): it builds to solid over about
// 70ms, evenly, while it grows from 98% out of its button. The first try here was solid in one frame, which read as a snap.
const popIn = stylex.keyframes({ '0%': { opacity: 0, transform: 'scale(0.975)', animationTimingFunction: 'linear' }, '45%': { opacity: 1, transform: 'scale(0.992)', animationTimingFunction: 'ease-out' }, '100%': { opacity: 1, transform: 'none' } });
const sheetIn = stylex.keyframes({ '0%': { opacity: 0, transform: 'scale(0.975)', animationTimingFunction: 'linear' }, '50%': { opacity: 1, transform: 'scale(0.992)', animationTimingFunction: 'ease-out' }, '100%': { opacity: 1, transform: 'none' } });
const toastIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(-50%) translateY(8px)' }, to: { opacity: 1, transform: 'translateX(-50%)' } });
const panelIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateX(16px)' }, to: { opacity: 1, transform: 'none' } });
const rowIn = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(-6px)' }, to: { opacity: 1, transform: 'none' } });
const peekIn = stylex.keyframes({ '0%': { opacity: 0, transform: 'translateX(-10px)', animationTimingFunction: 'linear' }, '45%': { opacity: 1, transform: 'translateX(-3px)', animationTimingFunction: 'ease-out' }, '100%': { opacity: 1, transform: 'none' } });
export const mo = stylex.create({
  pop: { animationName: { default: fade, [MOVE]: popIn }, animationDuration: { default: '120ms', [MOVE]: '160ms' }, animationTimingFunction: EASE, transformOrigin: 'var(--transform-origin, top left)' },   // Base UI sets --transform-origin to the side touching the button
  sheet: { animationName: { default: fade, [MOVE]: sheetIn }, animationDuration: { default: '120ms', [MOVE]: '180ms' }, animationTimingFunction: EASE },
  shade: { animationName: fade, animationDuration: '150ms', animationTimingFunction: 'ease-out' },
  toast: { animationName: { default: fade, [MOVE]: toastIn }, animationDuration: '180ms', animationTimingFunction: EASE },
  panel: { animationName: { default: fade, [MOVE]: panelIn }, animationDuration: '220ms', animationTimingFunction: EASE },
  row: { animationName: { default: fade, [MOVE]: rowIn }, animationDuration: '180ms', animationTimingFunction: EASE },
  peek: { animationName: { default: fade, [MOVE]: peekIn }, animationDuration: '160ms', animationTimingFunction: EASE },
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
type Gone = { r: DOMRect; from: number; origin?: string; css: string; clip: DOMRect | null; scroll: [Element, number, number][] };
type Way = { ms?: number; dx?: number; dy?: number; z?: number; back?: boolean; edge?: { side: 'bottom' | 'right'; from: number; to: number }; side?: { from: number; to: number } };
function scrollerOf(el: Element | null): DOMRect | null { for (let e = el; e && e !== document.body; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowY)) return e.getBoundingClientRect(); return null; }
function look(el: HTMLElement, clip = false): Gone | null {
  if (document.hidden) return null; const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return null;
  const up = el.parentElement ? getComputedStyle(el.parentElement) : null, scroll: Gone['scroll'] = [];
  for (const e of [el, ...el.querySelectorAll('*')]) if (e.scrollTop || e.scrollLeft) scroll.push([e, e.scrollTop, e.scrollLeft]);
  return { r, from: Math.max(0.6, +getComputedStyle(el).opacity || 0), origin: getComputedStyle(el).transformOrigin, css: up ? `color:${up.color};font:${up.font};letter-spacing:${up.letterSpacing};line-height:${up.lineHeight}` : '', clip: clip ? scrollerOf(el.parentElement) : null, scroll };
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
  const go = !calm() && (w.dx || w.dy), done = () => box.remove();
  // back: a pop up draws back towards its button first, then dissolves (Linear's way out, from the same recording)
  if (w.back && !calm()) { if (g.origin) el.style.transformOrigin = g.origin; el.animate([{ scale: '1' }, { scale: '0.98' }], { duration: 80, easing: 'ease-out', fill: 'both' }); }
  const a = w.back ? el.animate([{ opacity: g.from || 1 }, { opacity: (g.from || 1) * 0.94, offset: 0.24, easing: 'ease-out' }, { opacity: 0 }], { duration: 170, fill: 'both' })
    : el.animate([{ opacity: g.from || 1, translate: '0 0' }, { opacity: 0, translate: go ? `${w.dx || 0}px ${w.dy || 0}px` : '0 0' }], { duration: w.edge ? MS.glide : w.ms ?? MS.out, easing: 'ease-out', fill: 'both' });
  if (w.edge || w.side) box.animate([{ clipPath: at('from') }, { clipPath: at('to') }], { duration: MS.glide, easing: GLIDE, fill: 'both' });
  a.finished.then(done, done); return box;
}
// A sheet that steps to another sheet (Text them, then who to) is one box changing, not one leaving and one arriving: when
// a new one mounts in the same moment the old one went, neither end of it is animated. The same for one message taking the
// last one's place, or logging calls one after another would slide a box in and out all day.
type Kind = 'shade' | 'sheet' | 'toast';
const went = { sheet: { at: -1, boxes: [] as HTMLElement[] }, toast: { at: -1, boxes: [] as HTMLElement[] } }, of = (k: Kind) => went[k === 'toast' ? 'toast' : 'sheet'];
const swapped = (k: Kind) => performance.now() - of(k).at < 34;
// Base UI takes a pop up's whole layer off the page before React lets go of the pop up, too late to ask where it was. So
// where each one sits is kept while it's open: when it settles, when it changes size, and just before each press or key.
const open = new Map<HTMLElement, Gone | null>();
const mark = () => { for (const el of open.keys()) if (el.isConnected) open.set(el, look(el)); };
const leaver = (w: Way, kind?: Kind) => (el: HTMLElement | null) => {
  if (!el) return;
  if (kind && swapped(kind)) { el.getAnimations().forEach(a => a.finish()); of(kind).boxes.forEach(b => b.remove()); of(kind).boxes = []; }
  open.set(el, null); const ro = new ResizeObserver(() => { if (el.isConnected) open.set(el, look(el)); }); ro.observe(el);
  return () => { const g = (el.isConnected && look(el)) || open.get(el); open.delete(el); ro.disconnect(); if (!g) return;
    if (kind) { if (!swapped(kind)) of(kind).boxes = []; of(kind).at = performance.now(); }
    queueMicrotask(() => { if (el.isConnected) return;   // only a new ref, still on the page
      if (kind && document.querySelector(`[data-sheet="${kind}"]:not([data-ghost] *)`)) return;   // another sheet took its place
      const b = fadeAway(el, g, w); if (kind) of(kind).boxes.push(b); }); };
};
export const out = {
  pop: leaver({ z: 90, back: true }),
  shade: leaver({ z: 64 }, 'shade'), sheet: leaver({ z: 66, back: true }, 'sheet'), ask: leaver({ z: 72 }),
  toast: leaver({ z: 60, dy: 6 }, 'toast'), pill: leaver({ z: 60, dy: 6 }), panel: leaver({ z: 41, dx: 12 }), page: leaver({ z: 41 }), item: leaver({ z: 20 }),
};

// one element that needs its own ref and a way out
export const useBoth = <T extends HTMLElement>(box: RefObject<T | null>, way: (el: HTMLElement | null) => void | (() => void)) => useCallback((el: T | null) => { box.current = el; const end = way(el); return () => { end?.(); box.current = null; }; }, [box, way]);

// ---- lists: what's added fades in, what's removed fades out, everything else glides to its new place ----
type P = { x: number; y: number; w: number; h: number };
type Box = { el: HTMLElement; pos: Map<HTMLElement, P>; at: number; scene?: string };
// Nothing moves on its own (Hayden, 12 Dec): a list only glides as the answer to a press or a key since it came on screen.
// Details that load a moment after a page opens, and changes from someone else's device, are simply there.
let actedAt = -1e4; if (typeof document !== 'undefined') for (const e of ['pointerup', 'keydown', 'click']) document.addEventListener(e, () => { actedAt = performance.now(); }, true);
const ANSWER = 3000;   // the longest a change can take and still be the answer to that press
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
type Plan = { b: Box; moved: Moved[]; stay: HTMLElement[]; fresh: [HTMLElement, DOMRect][]; gone: [HTMLElement, DOMRect][]; seen: (r: DOMRect) => boolean; clip: DOMRect | null };
function plan(b: Box, kids: boolean, told = false): Plan | null {
  const { el, pos: had } = b, now = read(b), scene = sceneOf(el), t = performance.now(); if (scene !== b.scene) b.at = t;
  b.pos = now; b.scene = scene; if (document.hidden || (!told && (t - typedAt < 260 || actedAt <= b.at || t - actedAt > ANSWER))) return null;
  const v = el.getBoundingClientRect(), ox = v.left + el.clientLeft - el.scrollLeft, oy = v.top + el.clientTop - el.scrollTop, at = (p: P) => new DOMRect(ox + p.x, oy + p.y, p.w, p.h);
  const stay = [...now.keys()].filter(k => had.has(k)), fresh = kids ? [...now.keys()].filter(k => !had.has(k)) : [], gone = kids ? [...had.keys()].filter(k => !now.has(k)) : [];
  if (!stay.length || (gone.length && fresh.length && gone.length + fresh.length > stay.length + 2)) return null;   // a different list, not this one changing
  const clip = scrollerOf(el), top = clip?.top ?? 0, bot = clip?.bottom ?? innerHeight, seen = (r: DOMRect) => r.bottom > top && r.top < bot && r.width > 0 && r.height > 0, moved: Moved[] = [];
  for (const k of stay) { const o = at(had.get(k)!), z = at(now.get(k)!); if (!seen(o) && !seen(z)) continue;
    const run = k.getAnimations().filter(x => x.id === 'glide'), t = run.length ? getComputedStyle(k).translate.split(' ').map(parseFloat) : [0, 0];   // caught mid glide: carry on from where it is
    const dx = clamp(o.x - z.x + (t[0] || 0), -FAR, FAR), dy = clamp(o.y - z.y + (t[1] || 0), -FAR, FAR); if (Math.abs(dx) >= 1 || Math.abs(dy) >= 1) moved.push({ k, dx, dy, o, z }); }
  return { b, moved, stay, fresh: fresh.map(k => [k, at(now.get(k)!)]), gone: gone.map(k => [k, at(had.get(k)!)]), seen, clip };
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
  for (const { b, moved, stay, fresh, gone, seen, clip } of ps) {
    // the sidebar folding: what leaves is cut off by its moving edge, so it never lies over the board (data-to: the width it's going to)
    const f = b.el.dataset.to, v = f && !still ? b.el.getBoundingClientRect() : null, side = v && Math.abs(v.width - +f!) > 1 ? { from: v.right, to: v.left + +f! } : undefined;
    if (gone.length <= 6) { const cs = gone.length ? getComputedStyle(b.el) : null;
      for (const [k, r] of gone) if (cs && !k.isConnected && k.dataset.left == null && seen(r)) fadeAway(k, { r, from: 1, css: `color:${cs.color};font:${cs.font};letter-spacing:${cs.letterSpacing};line-height:${cs.lineHeight}`, clip, scroll: [] }, { z: 20, ms: 120, edge: still ? undefined : edgeOut(r, all), side }); }
    for (const [k, r] of fresh) { if (!seen(r) || k.getAnimations().length) continue; const e = still ? undefined : edgeIn(r, all), below = b.el.dataset.from === 'below';
      if (side) { k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 40, easing: 'ease-out', fill: 'backwards' }); continue; }   // with the other words
      if (fresh.length <= 4) k.animate(still || e ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: below ? '0 12px' : '0 -6px' }, { opacity: 1, translate: '0 0' }], { duration: e ? 120 : 180, easing: EASE });   // a whole group opening is just there, uncovered by the group under it
      if (e) { const cut = (at: number) => e.side === 'bottom' ? `inset(0 0 ${r.bottom - at}px 0)` : `inset(0 ${r.right - at}px 0 0)`; k.animate([{ clipPath: cut(e.from) }, { clipPath: cut(e.to) }], { duration: MS.glide, easing: GLIDE }); } }
    if (still) continue;
    if (!fresh.length && !gone.length && moved.length > 5 && moved.some(m => m.dy > 2) && moved.some(m => m.dy < -2)) continue;   // a new sort order: there at once, not twenty rows crossing
    for (const { k, dx, dy } of moved) { k.getAnimations().forEach(x => { if (x.id === 'glide') x.cancel(); }); k.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: MS.glide, easing: GLIDE, id: 'glide' }); }
  }
}
const parentBox = (el: HTMLElement) => { for (let e = el.parentElement; e; e = e.parentElement) if (boxes.has(e)) return boxes.get(e); return undefined; };
const ripple = (b: Box, told = false) => { const ps = [plan(b, true, told)]; for (let p = parentBox(b.el); p; p = parentBox(p.el)) ps.push(plan(p, false, told)); play(ps.filter(p => p !== null)); };   // the list, then everything around it that shifts as it changes size
export function flow(el: HTMLElement | null) {
  if (!el || typeof MutationObserver === 'undefined') return; const b: Box = { el, pos: new Map(), at: performance.now() }; boxes.set(el, b); settle(b);
  const mo = new MutationObserver(() => { if (boxes.has(el)) ripple(b); }); mo.observe(el, { childList: true });
  const ro = new ResizeObserver(() => { if (!el.getAnimations({ subtree: false }).length) settle(b); }); ro.observe(el);
  return () => { mo.disconnect(); ro.disconnect(); boxes.delete(el); };
}
// for a change the list can't see for itself (a row hidden while the server is asked)
export const flowNow = (el: HTMLElement | null) => { const b = el && (boxes.get(el) || parentBox(el)); if (b) ripple(b, true); };

// ---- press: every control gives by the same couple of pixels, so a small button and a wide one feel alike ----
const PRESS = 'button,a[href],[role="button"],[role="menuitem"],[role="option"],[role="tab"],[role="radio"],[role="switch"],[role="menuitemradio"],[role="menuitemcheckbox"]';
const ROW = 360;   // wider than this it's a row: it lights but doesn't shrink, or its edges would come away from its neighbours
let held: { c: HTMLElement; at: number; t: number } | null = null;
const letGo = () => { const h = held; if (!h) return; held = null; if (h.t) { clearTimeout(h.t); light(h); } setTimeout(() => h.c.removeAttribute('data-press'), Math.max(0, 90 - (performance.now() - h.at))); };   // a quick tap still shows
const bare = (c: HTMLElement) => c.offsetWidth <= ROW && /^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(c).backgroundColor);   // a bin, a back arrow, a round tick: no box of its own, so it gives but never flashes a square
// joined to the next button (result bars, tabs, the call and message pair): it lights but keeps its size, or it would come away from the bar
const joined = (c: HTMLElement) => { const r = c.getBoundingClientRect(); return [c.previousElementSibling, c.nextElementSibling].some(n => { if (!n?.matches(PRESS)) return false; const q = n.getBoundingClientRect(); return Math.max(q.left - r.right, r.left - q.right, q.top - r.bottom, r.top - q.bottom) <= 4; }); };
const light = (h: { c: HTMLElement; at: number; t: number }) => { h.t = 0; h.at = performance.now(); h.c.setAttribute('data-press', bare(h.c) ? 'bare' : 'lit'); };
export function startMotion() {
  document.addEventListener('pointerdown', e => {
    mark(); for (const b of boxes.values()) settle(b);   // where everything is, just before anything changes
    const c = (e.target as Element | null)?.closest?.<HTMLElement>(PRESS); if (!c || e.button || c.matches(':disabled,[aria-disabled="true"]') || (e.target as Element).closest('input,textarea,select')) return;
    const w = c.offsetWidth, row = w > ROW || !!c.closest('nav,[role="menu"],[role="listbox"]') || (!bare(c) && joined(c)); c.style.setProperty('--press', row ? '1' : String(Math.max(0.92, 1 - 4 / Math.max(w, 1))));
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
    const ms = calm() ? 0 : clamp(140 + Math.hypot(dx, dy) * 0.25, 160, 260), end = () => { t.style.transition = 'none'; t.style.opacity = ''; void t.offsetWidth; t.style.transition = ''; box.remove(); };   // the real card takes over in the same frame, no fade
    (box.firstElementChild as HTMLElement | null)?.animate([{ transform: 'scale(1.02)' }, { transform: 'scale(1)', boxShadow: 'none' }], { duration: ms, easing: GLIDE, fill: 'forwards' });
    box.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], { duration: ms, easing: GLIDE, fill: 'forwards' }).finished.then(end, end); };
  return { home: () => to(home),
    // find: its new place, if it turns up there within a moment (one that waits on the server goes home instead)
    into: (find: () => HTMLElement | null | undefined, ok?: () => void, no?: () => void) => { let t0 = performance.now(), wait = 180; const look2 = () => { const t = find(); if (t) { to(t); ok?.(); return; }
      if (document.querySelector('[role="alertdialog"],[data-sheet="sheet"]:not([data-ghost] *)')) { t0 = performance.now(); wait = 400; }   // it's asking something first: the card waits where you dropped it, then lands or goes home
      if (performance.now() - t0 > wait) { to(home); no?.(); } else requestAnimationFrame(look2); }; look2(); } };
}
export type Carry = ReturnType<typeof carry>;
