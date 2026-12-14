// Small reads with a device copy (14 Dec): text templates, Settings' list numbers, Stats, open home lists...
// readNow gives the saved copy at once; cachedRead reads the server (one read at a time per key), saves the answer and
// tells every screen showing it; useRead does both for a screen.
import { useEffect, useState } from 'react';
import { isDemo } from './live';
import { age, keep, snap, stamp } from './sync';

const inflight = new Map<string, Promise<unknown>>();
const subs = new Map<string, Set<(v: unknown) => void>>();
const mem = new Map<string, unknown>();   // this open's answers (also when the device copy is switched off)

export function readNow<T>(key: string): T | undefined { return (mem.get(key) as T | undefined) ?? snap<T>(key); }
export function cachedRead<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const was = inflight.get(key) as Promise<T> | undefined; if (was) return was;
  const p = fetcher().then(v => { mem.set(key, v); keep(key, v); stamp(key); subs.get(key)?.forEach(f => f(v)); return v; }).finally(() => { inflight.delete(key); });
  inflight.set(key, p); return p;
}
// a screen's read: the saved copy now, the server behind it when the copy is older than maxAge
export function useRead<T>(key: string | null, fetcher: () => Promise<T>, opt: { maxAge?: number; demo?: T } = {}): { data: T | undefined; error: string } {
  const [v, setV] = useState<T | undefined>(() => !key ? undefined : isDemo() ? opt.demo : readNow<T>(key));
  const [error, setError] = useState('');
  useEffect(() => {
    if (!key) return; if (isDemo()) { setV(opt.demo); return; }
    setV(readNow<T>(key));
    const s = subs.get(key) || new Set(); subs.set(key, s); const f = (x: unknown) => { setV(x as T); setError(''); }; s.add(f);
    if (age(key) > (opt.maxAge ?? 30e3)) cachedRead(key, fetcher).catch(e => { if (readNow(key) === undefined) setError((e as Error).message || 'Could not load'); });
    return () => { s.delete(f); }; }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { data: v, error };
}
