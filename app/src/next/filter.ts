// Each list on the new screens remembers its own filter for the visit. Leads keeps the filter it always had (leadfilter.ts),
// because its order and the arrows already follow it.
import { useEffect, useState } from 'react';
import { yrsSince } from '../calls/logic';
import { LF, lfCount, clearLF, setLF, type FKind } from '../leadfilter';
import type { Lead } from '../data';
import { keepVisit, visitChanged } from '../ui/visit';
import type { Raw } from '../live';
type F = Record<string, string[]>;
const all: Record<string, F> = {}, subs = new Set<() => void>(), of = (k: string): F => k === 'leads' ? LF : all[k] ||= {};
export const have = (k: string, g: string) => of(k)[g] || [];
export function pickF(k: string, g: string, v: string[]) { if (k === 'leads') setLF(g as FKind, v); else of(k)[g] = v; subs.forEach(f => f()); visitChanged(); }
export function clearF(k: string) { if (k === 'leads') clearLF(); else all[k] = {}; subs.forEach(f => f()); visitChanged(); }
keepVisit('filters', { get: () => ({ all, leads: { ...LF } }), set: (v: { all: Record<string, F>; leads: F }) => { Object.assign(all, v.all); Object.assign(LF, v.leads); }, reset: () => { for (const k of Object.keys(all)) delete all[k]; clearLF(); subs.forEach(f => f()); } });
export const countF = (k: string) => k === 'leads' ? lfCount() : Object.values(of(k)).reduce((n, v) => n + v.length, 0);
export function useF() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []); }
const low = (s?: string) => String(s || '').trim().toLowerCase(), any = (v: string[], has: (x: string) => boolean) => !v.length || v.some(has);
// a call list row: its suburb and how long they've owned it
export const YEARS = ['Under 5 years', '5 to 10 years', 'Over 10 years'];
export const yearsOf = (r: Raw) => { const y = yrsSince(r.last_sale_date); return y == null ? '' : y < 5 ? YEARS[0] : y <= 10 ? YEARS[1] : YEARS[2]; };
export const callFits = (r: Raw) => any(have('calls', 'suburb'), x => low(x) === low(r.suburb)) && any(have('calls', 'owned'), x => x === yearsOf(r));
// someone in the pipeline: the kind of person, the suburb, their tags
export const pipeFits = (k: string, x: { role?: string; suburb?: string; tags?: string[] }) => any(have(k, 'role'), v => v === x.role) && any(have(k, 'suburb'), v => low(v) === low(x.suburb)) && any(have(k, 'tag'), v => (x.tags || []).some(t => low(t) === low(v)));
export const dealFits = (k: string, x: Raw, w?: Lead) => pipeFits(k, { role: w?.role || (x.demo ? 'Seller' : undefined), suburb: x.suburb || w?.suburb, tags: w?.tags });
export const uniq = (xs: (string | undefined)[]) => [...new Map(xs.filter(Boolean).map(x => [low(x), x!.trim()])).values()].sort((a, b) => a.localeCompare(b));
