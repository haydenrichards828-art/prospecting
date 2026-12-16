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
import { aerialUrl } from './calls/logic';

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
    () => slow() ? null : import('./drops/map').then(m => m.baseStyle()),   // the street map's style, so the first map opens at once
    () => slow() ? null : photos(ctx().rows),
  ];
  let i = 0;
  const next = () => { if (i >= steps.length) return; const f = steps[i++]; Promise.resolve().then(f).catch(() => {}).finally(() => idle(next, 400)); };
  idle(next, 2500);
}

// 16 Dec (Hayden: map tiles and aerial photos): once a day, the aerial photos for today's call list are fetched quietly in
// the background and kept on the device (sw.js keeps every NSW aerial photo it sees), so the call screen never waits for one.
// The list's small photos for everyone, the big call screen photo for the first 200. Two at a time, never on a slow connection.
async function photos(rows: Raw[]) {
  const day = new Date().toDateString(), key = 'dp_photos_day';
  if (!rows.length || localStorage.getItem(key) === day || !navigator.serviceWorker?.controller) return;
  const urls = [...rows.slice(0, 200).map(r => aerialUrl(r, 640, 440)), ...rows.map(r => aerialUrl(r, 240, 240))].filter((u): u is string => !!u);
  let i = 0; const one = async (): Promise<void> => { while (i < urls.length) { if (slow() || document.visibilityState === 'hidden') await new Promise(r => setTimeout(r, 5000));
    const u = urls[i++]; try { await fetch(u, { mode: 'cors', credentials: 'omit' }); } catch { /* next time */ } await new Promise(r => setTimeout(r, 150)); } };
  await Promise.all([one(), one()]); try { localStorage.setItem(key, day); } catch { /* full */ }
}
