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
applyTheme(PRESETS.cool);
// the device copy is read first (at most about a third of a second), so every screen opens with its data already there
hydrate().finally(() => { startTracking(); startTips(); startMotion(); startIconMotion(); startPhone(); startUndo(); createRoot(document.getElementById('root')!).render(<App />); checkSwitch(); });

// Updates (14 Dec, Hayden: an update meant a long white screen). sw.js downloads a new build in the background; once it
// is all there the app swaps to it the next time it's out of view (another tab, the phone locked), so nobody waits and
// nothing changes under someone mid task. A part of an older build that's gone from the server reloads to the new one.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/demo=1/.test(location.search)) {
  navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
  let ready = false;
  navigator.serviceWorker.addEventListener('message', e => { if (e.data?.type === 'v2-ready') { ready = true; } });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (ready) setTimeout(() => { if (document.visibilityState === 'hidden') location.reload(); }, 20e3); }   // a moment for notes to finish saving
    else navigator.serviceWorker.controller?.postMessage({ type: 'v2-check' }); });
}
addEventListener('vite:preloadError', () => { location.reload(); });
