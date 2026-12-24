// The phone version's plumbing (24 Dec, Hayden: "the mobile version looks horrible, I want it to feel like Linear").
// Three things a real phone app does that a web page doesn't, each in one place so no screen has to think about it:
//   1 Back. Anything opened over a screen (a person, a chat, a sheet) is a step, so the phone's own back (the swipe from
//     the edge on an iPhone, the back gesture or button on Android) closes it instead of leaving the app. useLayer.
//   2 Swipe. A page slides away under your finger from anywhere on it, not only the edge. swipeAway.
//   3 The keyboard. The app is as tall as what you can see, so the box you type in sits on the keyboard and is never
//     behind it, and the tabs get out of the way while you type. startPhone.
// Why each is done this way: docs/design/phone.md.
import { useEffect, useRef, useState } from 'react';

export const NARROW = '(max-width: 700px)';
export const isPhone = () => typeof matchMedia === 'function' && matchMedia(NARROW).matches;
export function useNarrow() { const [n, set] = useState(isPhone);
  useEffect(() => { const m = matchMedia(NARROW), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return n; }

// ---- back ----
type Layer = { close: () => void };
const layers: Layer[] = [];
let depth = 0, busy = false, timer = 0;
// true for a moment when the phone has already drawn something leaving (its own swipe back, or a finger that dragged a
// page away), so it isn't animated a second time (ui/motion.ts reads this)
export const drawn = { on: false };
export const alreadyDrawn = () => { drawn.on = true; setTimeout(() => { drawn.on = false; }, 80); };
const soon = (ms = 0) => { if (!timer) timer = window.setTimeout(sync, ms); };
// the history is brought level with what is open once things settle, so one sheet stepping to another adds nothing
function sync() { timer = 0; if (busy) return; const want = layers.length;
  try { if (want > depth) while (depth < want) history.pushState({ ...history.state, layer: ++depth }, ''); else if (want < depth) { busy = true; history.go(want - depth); } }
  catch { depth = want; busy = false; } }   // Safari allows 100 history changes in 30 seconds; past that, back is just less clever
if (typeof window !== 'undefined') {
  if (history.state?.layer) history.replaceState({ ...history.state, layer: 0 }, '');   // reloaded with something open: it starts closed
  addEventListener('popstate', e => { const d = +(e.state?.layer || 0);
    if (busy) { busy = false; depth = d; soon(); return; }
    if (d < depth) { const gone = layers.slice(d).reverse(); depth = d; if ((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition) alreadyDrawn(); for (const l of gone) l.close(); }
    else depth = d;
    soon(60); });   // one that stayed open (it asked something first) gets its step back
}
export function useLayer(on: boolean, close: () => void) { const r = useRef(close); r.current = close;
  useEffect(() => { if (!on || !isPhone()) return; const l: Layer = { close: () => r.current() }; layers.push(l); soon(); return () => { layers.splice(layers.indexOf(l), 1); soon(); }; }, [on]); }

// ---- swipe a page away ----
// Only once a finger is clearly going sideways, never from inside something that itself moves sideways (a map, the board, a
// row of tabs, a slider) or from a box being typed in. Past a third of the way, or a flick, it goes; otherwise it springs back.
const GLIDE = 'cubic-bezier(0.32, 0.72, 0, 1)';
function sideways(t: EventTarget | null, stop: HTMLElement) { for (let e = t as HTMLElement | null; e && e !== stop; e = e.parentElement) {
    if (e.matches?.('input,textarea,select,[role="slider"],[data-noswipe],.maplibregl-map')) return true;
    if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true; } return false; }
export function swipeAway(el: HTMLElement, dim: () => HTMLElement | null, onGone: () => void) {
  let x0 = 0, y0 = 0, t0 = 0, dx = 0, on = false, off = true;
  const shade = (p: number) => { const d = dim(); if (d) d.style.opacity = String(p); };
  const start = (e: TouchEvent) => { off = e.touches.length > 1 || sideways(e.target, el); if (off) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; on = false; dx = 0; };
  const move = (e: TouchEvent) => { if (off) return; const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!on) { if (Math.abs(x) < 10 && Math.abs(y) < 10) return; if (x < 0 || x < Math.abs(y) * 1.4) { off = true; return; }
      on = true; t0 = performance.now(); x0 += x; el.getAnimations().forEach(a => a.finish()); dim()?.getAnimations().forEach(a => a.finish()); el.style.transition = 'none'; const d = dim(); if (d) d.style.transition = 'none'; return; }
    dx = Math.max(0, x); el.style.transform = `translateX(${dx}px)`; shade(1 - dx / el.offsetWidth); };
  const end = () => { if (off || !on) return; on = false; off = true; const w = el.offsetWidth, v = dx / Math.max(1, performance.now() - t0), go = dx > w / 3 || (v > 0.4 && dx > 24), ms = go ? Math.max(90, Math.min(220, (w - dx) / Math.max(v, 1.4))) : 260;
    for (const x of [el, dim()]) if (x) x.style.transition = `transform ${ms}ms ${GLIDE}, opacity ${ms}ms ease-out`;
    el.style.transform = go ? `translateX(${w}px)` : 'translateX(0)'; shade(go ? 0 : 1);
    setTimeout(() => { if (go) { alreadyDrawn(); onGone(); }
      // still here (it asked something first), or sprung back: put it straight
      setTimeout(() => { if (!el.isConnected) return; el.style.transition = go ? `transform 220ms ${GLIDE}` : ''; el.style.transform = ''; const d = dim(); if (d) { d.style.transition = ''; d.style.opacity = ''; } }, go ? 40 : 0); }, ms); };
  el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: true }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
}

// ---- swipe between the lists of one screen (Leads, Appraisals, Listings, Sold) ----
// The list follows your finger; past a quarter of the way, or a flick, the next one comes in behind it. At either end it gives
// a little and comes back.
export function swipeSides(el: HTMLElement, can: (d: 1 | -1) => boolean, go: (d: 1 | -1) => void) {
  let x0 = 0, y0 = 0, t0 = 0, dx = 0, on = false, off = true; const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const start = (e: TouchEvent) => { off = e.touches.length > 1 || sideways(e.target, el); x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; on = false; dx = 0; };
  const move = (e: TouchEvent) => { if (off) return; const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!on) { if (Math.abs(x) < 10 && Math.abs(y) < 10) return; if (Math.abs(x) < Math.abs(y) * 1.6) { off = true; return; } on = true; t0 = performance.now(); x0 += x; return; }
    dx = can(x < 0 ? 1 : -1) ? x : x * 0.2; el.style.transform = `translateX(${dx}px)`; };
  const end = () => { if (off || !on) return; on = false; off = true; const w = el.offsetWidth, d = dx < 0 ? 1 : -1 as 1 | -1, v = Math.abs(dx) / Math.max(1, performance.now() - t0), pass = can(d) && (Math.abs(dx) > w / 4 || (v > 0.4 && Math.abs(dx) > 24)), from = dx;
    const run = (a: Keyframe[], ms: number) => el.animate(a, { duration: calm() ? 1 : ms, easing: GLIDE });
    el.style.transform = ''; if (!pass) { run([{ transform: `translateX(${from}px)` }, { transform: 'none' }], 240); return; }
    const a = run([{ transform: `translateX(${from}px)` }, { transform: `translateX(${-d * w}px)` }], 130); el.style.visibility = ''; a.onfinish = () => { go(d); el.scrollTop = 0; run([{ transform: `translateX(${d * 60}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 200); }; };
  el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchmove', move, { passive: true }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); };
}

// ---- the keyboard ----
// --app is the height you can see. An iPhone doesn't shrink the page for its keyboard, it slides the page up behind it, so
// the page is made that height instead and put back at the top. data-kb is on while the keyboard is up.
export function startPhone() {
  const vv = window.visualViewport, root = document.documentElement; if (!vv) return;
  let full = innerHeight, f = 0;
  const fit = () => { f = 0; if (!isPhone() || vv.scale > 1.05) { root.style.removeProperty('--app'); delete root.dataset.kb; return; }
    const typing = !!document.activeElement?.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]),textarea,[contenteditable=true]');
    if (!typing) full = Math.max(innerHeight, vv.height); const up = typing && Math.max(full, innerHeight) - vv.height > 120;
    if (up) { root.style.setProperty('--app', Math.round(vv.height) + 'px'); root.dataset.kb = ''; if (scrollY) scrollTo(0, 0); }
    else { root.style.removeProperty('--app'); delete root.dataset.kb; } };
  const go = () => { if (!f) f = requestAnimationFrame(fit); };
  vv.addEventListener('resize', go); vv.addEventListener('scroll', go); addEventListener('focusin', go); addEventListener('focusout', () => setTimeout(go, 50));
  addEventListener('orientationchange', () => { full = 0; setTimeout(go, 300); });
}
