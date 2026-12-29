// Coming back (Hayden, 25 Dec: picked from Linear's list). Three things that used to be lost when you left a screen:
//   useKept(key)     a list stays where you left it. Put it on the element that scrolls.
//   useStay(key, x)  which groups are folded, what was typed in a column's search. useState that outlives the screen.
//   draft(key)       words half typed: a chat, a note. Kept on this device for two weeks, gone once sent.
// The first lasts by the rules in visit.ts, the second as long as the app is open. A phone's lists stay under the page that slides over them, so they never moved.
import { useCallback, useEffect, useState } from 'react';
import { keepVisit } from './visit';

const at = new Map<string, number>(), up = new Set<HTMLElement>();   // up: the lists on screen now
keepVisit('scroll', { get: () => Object.fromEntries(at), set: (v: Record<string, number>) => { for (const [k, n] of Object.entries(v || {})) at.set(k, n); }, reset: () => { at.clear(); up.forEach(e => { e.scrollTop = 0; }); } });
export const toTop = () => up.forEach(e => { e.scrollTop = 0; });
export function holdScroll(el: HTMLElement, key: string) {
  up.add(el); const want = at.get(key) || 0, t0 = performance.now(); let wait = want > 0;
  // the rows can still be on their way (Tasks and Card drops load their code first): it goes there as soon as there's room
  const put = () => { if (!wait) return; el.scrollTop = want; if (Math.abs(el.scrollTop - want) < 2 || performance.now() - t0 > 1500) wait = false; }; put();
  const seen = wait ? new MutationObserver(put) : null; seen?.observe(el, { childList: true, subtree: true });
  const mine = () => { wait = false; };   // a wheel or a finger says otherwise
  const save = () => { if (!wait) at.set(key, el.scrollTop); };
  el.addEventListener('scroll', save, { passive: true }); el.addEventListener('wheel', mine, { passive: true }); el.addEventListener('touchstart', mine, { passive: true });
  return () => { up.delete(el); seen?.disconnect(); el.removeEventListener('scroll', save); el.removeEventListener('wheel', mine); el.removeEventListener('touchstart', mine); };
}
type Ref = (el: HTMLElement | null) => void | (() => void);
// also: anything else that needs the same element (flow)
export function useKept(key: string, also?: Ref) { return useCallback((el: HTMLElement | null) => { if (!el) return; const a = also?.(el), b = key ? holdScroll(el, key) : undefined; return () => { a?.(); b?.(); }; }, [key, also]); }

const kept = new Map<string, unknown>();
export function useStay<T>(key: string, first: T): [T, (v: T) => void] { const [v, set] = useState<T>(() => kept.has(key) ? kept.get(key) as T : first);
  return [v, useCallback((x: T) => { kept.set(key, x); set(x); }, [key])]; }

// ---- half typed words ----
const K = 'dp_drafts', DAYS = 14, who = () => (localStorage.getItem('dp_token') || '').slice(-16);
type D = { t: string; at: number };
let all: Record<string, D> = {}; const tell = new Set<() => void>(); let timer = 0;
try { const j = JSON.parse(localStorage.getItem(K) || '{}') as { who?: string; all?: Record<string, D> }; if (j.who === who()) for (const [k, d] of Object.entries(j.all || {})) if (Date.now() - d.at < DAYS * 864e5) all[k] = d; } catch { /* none, or a private window */ }
const save = () => { timer = 0; try { if (Object.keys(all).length) localStorage.setItem(K, JSON.stringify({ who: who(), all })); else localStorage.removeItem(K); } catch { /* full */ } };
if (typeof window !== 'undefined') addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); save(); } });
export const draft = (key: string) => all[key]?.t || '';
export function setDraft(key: string, t: string) { if (!key || (t || '') === draft(key)) return; if (t.trim()) all[key] = { t, at: Date.now() }; else delete all[key]; if (!timer) timer = window.setTimeout(save, 300); tell.forEach(f => f()); }
// the words in a box, kept as you type. A different key (another chat, another person) shows that one's own words
export function useDraft(key: string): [string, (t: string) => void] { const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); tell.add(f); return () => { tell.delete(f); }; }, []);
  return [draft(key), useCallback((t: string) => setDraft(key, t), [key])]; }
