// The Leads filter (Hayden, 13 Dec: the Filter button did nothing). Pick types, suburbs and tags; a lead shows when it
// matches every kind picked (any of the picks within a kind). Kept for the visit only.
import { useEffect, useState } from 'react';
import type { Lead } from './data';
export type FKind = 'role' | 'suburb' | 'tag';
export const LF: Record<FKind, string[]> = { role: [], suburb: [], tag: [] };
const subs = new Set<() => void>();
export const setLF = (k: FKind, v: string[]) => { LF[k] = v; subs.forEach(f => f()); };
export const clearLF = () => { LF.role = []; LF.suburb = []; LF.tag = []; subs.forEach(f => f()); };
export const lfCount = () => LF.role.length + LF.suburb.length + LF.tag.length;
export function useLF() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return LF; }
const low = (s: string) => s.trim().toLowerCase();
export const lfMatch = (l: Lead) => (!LF.role.length || LF.role.includes(l.role))
  && (!LF.suburb.length || LF.suburb.some(s => low(s) === low(l.suburb || '')))
  && (!LF.tag.length || LF.tag.some(t => (l.tags || []).some(x => low(x) === low(t))));
