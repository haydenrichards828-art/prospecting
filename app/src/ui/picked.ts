// The people picked in the Leads list (Hayden, 25 Dec: picked from Linear's list). Shift or Ctrl and click picks; Shift picks
// everyone from the last one to this one. While anyone is picked a plain click adds or takes one out, so a stray click
// can't open somebody and lose the lot. Computers only.
import { useEffect, useState } from 'react';
let ids: ReadonlySet<number> = new Set<number>(), from: number | null = null;
const subs = new Set<() => void>(), set = (s: ReadonlySet<number>) => { ids = s; subs.forEach(f => f()); };
export const pickedNow = () => ids;
export function usePicked() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return ids; }
export const unpick = () => { from = null; if (ids.size) set(new Set()); };
// order: the rows as they show, top to bottom
export function pickRow(id: number, order: number[], range: boolean) { const n = new Set(ids), a = from == null ? -1 : order.indexOf(from), b = order.indexOf(id);
  if (range && a >= 0 && b >= 0) for (const x of order.slice(Math.min(a, b), Math.max(a, b) + 1)) n.add(x); else if (n.has(id)) n.delete(id); else n.add(id);
  from = id; if (!n.size) from = null; set(n); }
