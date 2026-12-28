// The old and new switch (28 Dec): the new Calls, lists, person page and board that Hayden shaped on the test page. On for
// everyone since he asked for it; Settings, New screens goes back to the old ones. ?look=new or ?look=old sets it too.
// (the key was dp_look until 28 Dec, when the new screens became the default: a saved "old" from before that no longer counts)
import { createContext, useEffect, useState } from 'react';
const K = 'dp_look2'; let on = true; const subs = new Set<() => void>();
try { const q = new URLSearchParams(location.search).get('look'); if (q === 'new' || q === 'old') localStorage.setItem(K, q); on = localStorage.getItem(K) !== 'old'; } catch { /* a private window: the new look */ }
export const isNext = () => on;
export const InPop = createContext(false);   // true inside a pop up on the new screens (next/pop.tsx)
export function setNext(v: boolean) { on = v; try { localStorage.setItem(K, v ? 'new' : 'old'); } catch { /* private */ } subs.forEach(f => f()); }
export function useNext() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return on; }

// what the top bar's two buttons open: the list menu behind the title, and the list beside the person
const L = 'dp_nlist'; const st = { menu: false, side: false, page: 0, peek: false };   // page: someone is open; 2 when there is a list to show beside them
 try { st.side = localStorage.getItem(L) === '1'; } catch { /* private */ }
const s2 = new Set<() => void>(), ping = () => s2.forEach(f => f());
export const setMenu = (v: boolean) => { if (st.menu !== v) { st.menu = v; if (v) st.peek = false; ping(); } };
export const setPage = (v: number) => { if (st.page !== v) { st.page = v; ping(); } };
// the menu and the list share one spot, never both (Hayden, 28 Dec): with the menu open, this shows the list in its place
// resting on the list button shows the list over the page, and pressing it keeps it there (Hayden, 29 Dec: as the test page did)
let pt = 0, stay = false; export const setPeek = (v: boolean) => { clearTimeout(pt); pt = 0; if (st.peek !== v) { st.peek = v; ping(); } };
export function usePeek(on: boolean) { useEffect(() => { if (!on) return;
    const mv = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.buttons || st.side || st.menu) return; const t = e.target as Element; if (stay) { if (!t.closest?.('.n-tgl')) stay = false; return; }   // just hidden by a press: wait until the pointer has left the button
        const in0 = !!t.closest?.(st.peek ? '.n-tgl,.n-side,.toast,[role=menu]' : '.n-tgl'); if (st.peek === in0) { clearTimeout(pt); pt = 0; } else if (!pt) { const v = !st.peek; pt = window.setTimeout(() => { if (!st.side && !st.menu) setPeek(v); else pt = 0; }, v ? 160 : 220); } };
    const out = () => { clearTimeout(pt); pt = 0; if (st.peek && !st.side) pt = window.setTimeout(() => setPeek(false), 220); };
    document.addEventListener('pointermove', mv, { passive: true }); document.documentElement.addEventListener('pointerleave', out);
    return () => { document.removeEventListener('pointermove', mv); document.documentElement.removeEventListener('pointerleave', out); setPeek(false); }; }, [on]); }
export const flipSide = () => { clearTimeout(pt); pt = 0; const open = st.menu || !st.side; stay = !open; if (st.peek) { if (open) pt = window.setTimeout(() => setPeek(false), 240); else st.peek = false; }   // pressed while it's showing: it stays exactly put while the page makes room
  st.side = open; st.menu = false; try { localStorage.setItem(L, st.side ? '1' : '0'); } catch { /* private */ } ping(); };
export function useBar() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(n => n + 1); s2.add(f); return () => { s2.delete(f); }; }, []); return st; }
