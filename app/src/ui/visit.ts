// How long Prospect remembers where you were (Hayden, 29 Dec; the rules and why are in docs/memory-rules.md).
//   away under an hour   everything as you left it, a reload included
//   away over an hour    same screen and call list; the open person, search, filters and place in a list are cleared
//   a new day            Calls, with the day's first list; the rest back to normal
// Away is time since anyone last pressed, typed or moved the mouse here, not since the app was hidden. Nothing is cleared
// while something is typed or open, or a call has no result yet. It happens while nobody is looking, never under a press.
// A part that has something to forget says so with keepVisit, or uses useVisit in place of useState.
import { useCallback, useEffect, useState } from 'react';

export type Gap = 0 | 1 | 2;   // 0 the same sitting, 1 over an hour, 2 a new day
type Part = { get: () => unknown; set: (v: never) => void; reset: (g: Gap) => void; hold?: () => boolean };
export const HOUR = 36e5;
const K = 'dp_visit', KA = 'dp_visit_at', me = () => { try { return (localStorage.getItem('dp_token') || 'demo').slice(-16); } catch { return ''; } };
const day = (t: number) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
export const gapOf = (at: number, now = Date.now()): Gap => !at || now - at < HOUR ? 0 : day(at) !== day(now) ? 2 : 1;
const last = () => { try { return +(localStorage.getItem(KA) || 0) || 0; } catch { return 0; } }, touch = () => { try { localStorage.setItem(KA, String(Date.now())); } catch { /* private */ } };

const parts = new Map<string, Part>();
let saved: Record<string, unknown> = {};
try { const j = JSON.parse(localStorage.getItem(K) || 'null'); if (j && j.who === me()) saved = j.parts || {}; } catch { /* first time */ }
export const bootGap: Gap = gapOf(last());
touch();

export function keepVisit(key: string, p: Part) { parts.set(key, p); if (!(key in saved)) { if (bootGap) p.reset(bootGap); return; }
  try { p.set(saved[key] as never); } catch { /* from an older build */ } if (bootGap && !p.hold?.()) p.reset(bootGap); }
let timer = 0;
const save = () => { clearTimeout(timer); timer = 0; const out: Record<string, unknown> = { ...saved }; for (const [k, p] of parts) out[k] = p.get(); try { localStorage.setItem(K, JSON.stringify({ who: me(), parts: out })); } catch { /* full */ } };
export const visitChanged = () => { if (!timer) timer = window.setTimeout(save, 400); };

// useState that outlives the screen, comes back after a reload, and is cleared by the rules above
const vals = new Map<string, unknown>(), firsts = new Map<string, unknown>(), subs = new Map<string, Set<() => void>>();
const tell = (k: string) => subs.get(k)?.forEach(f => f());
keepVisit('vals', { get: () => Object.fromEntries(vals), set: (v: Record<string, unknown>) => { for (const [k, x] of Object.entries(v || {})) vals.set(k, x); }, reset: () => { const ks = [...vals.keys()]; vals.clear(); ks.forEach(tell); } });
export function useVisit<T>(key: string, first: T, over?: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => { firsts.set(key, first); if (over != null) vals.set(key, over); return vals.has(key) ? vals.get(key) as T : first; });
  useEffect(() => { const f = () => set(vals.has(key) ? vals.get(key) as T : first), s = subs.get(key) || new Set(); subs.set(key, s); s.add(f); f(); return () => { s.delete(f); }; }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [v, useCallback((x: T) => { vals.set(key, x); set(x); visitChanged(); }, [key])]; }
// back to its start: everything kept under a name ("stock" is stock and stock/open)
export const forget = (name: string) => { for (const k of [...vals.keys()]) if (k === name || k.startsWith(name + '/')) { vals.delete(k); tell(k); } visitChanged(); };

const typing = () => [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea,input:not([type=checkbox],[type=radio],[type=range],[type=search],[type=file])')].some(e => !e.readOnly && e.value.trim() && e.value !== e.defaultValue && !/^(search|find)/i.test(e.getAttribute('aria-label') || e.placeholder || ''));
const busy = () => !!document.querySelector('[role=dialog]:not(.toast),[data-sheet]:not(.toast)') || typing() || [...parts.values()].some(p => p.hold?.());
export function checkVisit() { const g = gapOf(last()); if (!g || busy()) return; for (const p of parts.values()) p.reset(g); touch(); save(); }

export function startVisit() { let was = Date.now();
  const act = () => { const now = Date.now(); if (now - was < 15e3) return; checkVisit(); was = now; touch(); };
  for (const k of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'] as const) addEventListener(k, act, { capture: true, passive: true });
  addEventListener('pointerdown', visitChanged, { capture: true, passive: true }); addEventListener('keydown', visitChanged, { capture: true, passive: true });
  setInterval(checkVisit, 30e3); addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); else checkVisit(); }); }
