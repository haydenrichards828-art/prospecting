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
const L = 'dp_nlist'; const st = { menu: false, side: false, page: 0 };   // page: someone is open; 2 when there is a list to show beside them
 try { st.side = localStorage.getItem(L) === '1'; } catch { /* private */ }
const s2 = new Set<() => void>(), ping = () => s2.forEach(f => f());
export const setMenu = (v: boolean) => { if (st.menu !== v) { st.menu = v; ping(); } };
export const setPage = (v: number) => { if (st.page !== v) { st.page = v; ping(); } };
// the menu and the list share one spot, never both (Hayden, 28 Dec): with the menu open, this shows the list in its place
export const flipSide = () => { st.side = st.menu || !st.side; st.menu = false; try { localStorage.setItem(L, st.side ? '1' : '0'); } catch { /* private */ } ping(); };
export function useBar() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(n => n + 1); s2.add(f); return () => { s2.delete(f); }; }, []); return st; }
