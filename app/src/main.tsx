import { framed } from './ui/framed';   // first: it has to run before anything reads what's remembered
import './base.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme, PRESETS } from './theme';
import { hydrate, checkSwitch } from './sync';
import { startTips } from './ui/tips';
import { startIconMotion, startMotion } from './ui/motion';
import { startPhone } from './ui/stack';
import { startTracking } from './track';
import { startUndo } from './undo';
import { startVisit } from './ui/visit';
applyTheme(PRESETS.cool);
// the device copy is read first (at most about a third of a second), so every screen opens with its data already there
hydrate().finally(() => { if (!framed) startTracking(); startTips(); startMotion(); startIconMotion(); startPhone(); startUndo(); startVisit(); createRoot(document.getElementById('root')!).render(<App />); checkSwitch(); });

// Updates (14 Dec, Hayden: an update meant a long white screen). sw.js downloads a new build in the background; once it
// is all there the app swaps to it the next time it's out of view (another tab, the phone locked), so nobody waits and
// nothing changes under someone mid task. A part of an older build that's gone from the server reloads to the new one.
if (!framed && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/demo=1/.test(location.search)) {
  navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
  // 25 Dec: a phone freezes the app when it's put away, so that swap could never happen and an old build stayed up all day.
  // Now it also swaps on coming back after 20 seconds away, or in the first ten seconds of opening if nothing's been tapped.
  // Never while something is typed or open.
  let ready = false, seen = Date.now(), left = 0, touched = false;
  const busy = () => !!document.querySelector('[role=dialog]:not(.toast),[data-sheet]') || [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea,input:not([type=checkbox],[type=radio],[type=range])')].some(e => !!e.value.trim());
  const swap = () => { if (ready && !busy()) location.reload(); };
  for (const k of ['pointerdown', 'keydown'] as const) addEventListener(k, () => { touched = true; }, { capture: true, passive: true });
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.type !== 'v2-ready') return; ready = true;
    if (!touched && document.visibilityState === 'visible' && Date.now() - seen < 10e3) swap(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { left = Date.now(); if (ready) setTimeout(() => { if (document.visibilityState === 'hidden') swap(); }, 20e3); return; }   // a moment for notes to finish saving
    const away = Date.now() - left > 20e3; if (away) { seen = Date.now(); touched = false; if (ready) return swap(); }
    navigator.serviceWorker.controller?.postMessage({ type: 'v2-check' }); });
}
addEventListener('vite:preloadError', () => { location.reload(); });
