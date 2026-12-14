// The head start (14 Dec): a few seconds after the app opens, with nothing else going on, every other screen's data and
// code is read in the background and saved on the device, so even the first visit to a tab opens with no wait.
// One thing at a time, spaced out, and never while the phone says it is saving data or on a slow connection.
import { isDemo, send, type Raw } from './live';
import { cachedRead } from './reads';
import { loadBoards } from './tasks/store';
import { load as loadInbox, primeInbox } from './messages/store';
import { loadDrops } from './drops/data';
import { checkBook } from './search/core';
import { preloadStats } from './screens/Stats';

let done = false;
const idle = (f: () => void, ms: number) => window.setTimeout(() => { const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback; if (ric) ric(f, { timeout: 3000 }); else f(); }, ms);
const slow = () => { const c = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection; return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')); };

export function preloadAll(ctx: () => { leads: Raw[]; rows: Raw[] }) {
  if (done || isDemo()) return; done = true;
  const steps: (() => unknown)[] = [
    () => import('./screens/Tasks'), () => import('./screens/Drops'),   // the screen code itself (otherwise fetched on first open)
    () => loadBoards(),
    () => { primeInbox(); return loadInbox(ctx()).catch(() => {}); },
    () => cachedRead<Raw>('templates', () => send('templates', {})).catch(() => {}),
    () => cachedRead<Raw>('booked', () => send('upcoming_callbacks', {})).catch(() => {}),
    () => cachedRead<Raw>('overview', () => send('overview', {})).catch(() => {}),
    () => preloadStats(),
    () => checkBook(),
    () => slow() ? null : loadDrops(),
  ];
  let i = 0;
  const next = () => { if (i >= steps.length) return; const f = steps[i++]; Promise.resolve().then(f).catch(() => {}).finally(() => idle(next, 400)); };
  idle(next, 2500);
}
