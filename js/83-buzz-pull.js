// ================= Buzz, page switch and pull to refresh (HAY-62, 10 Dec) =================
// 1 Phone buzz: a light tick for an everyday result, a double tap for a Lead, a longer pattern for an Appraisal or a home Listed or Sold.
//   Android only (iPhones don't allow it from a web page). Every pattern is under 300ms.
// 2 Page switch: the new page fades and rises 6px (was a plain fade, js/56-polish.js adds the class); in v2.css.
// 3 Pull down to refresh the call list on a phone: a refresh tile follows the finger, turns blue when letting go will refresh,
//   spins while the list loads, then shows a green tick. Reduce motion: no spin, still works.
(function(){
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!P2.refresh) P2.refresh = 'M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4';

// ---- 1. Buzz ----
const PAT = { tick: 10, good: [12, 60, 18], deal: [15, 50, 15, 50, 40], arm: 8 };
const KIND = { lead: 'good', appraisal: 'deal', listed: 'deal', sold: 'deal' };
let lastBuzz = 0;
window.buzz62 = function(kind){ try { if (!navigator.vibrate) return; const now = Date.now();
  if (kind !== 'arm' && now - lastBuzz < 400) return;   // one buzz per action, even when two paths report it
  lastBuzz = now; navigator.vibrate(PAT[KIND[kind] || kind] || PAT.tick); } catch (e) {} };
// record() in index.html calls buzz62(outcome); a home moved to Listed or Sold on the board buzzes once the move sticks
if (typeof window.setStage === 'function') window.setStage = (function(o){ return async function(id, stage, ...a){
  const was = ((S.pipe || []).find(r => r.property_id === id) || {}).stage, r = await o.call(this, id, stage, ...a);
  try { const now = ((S.pipe || []).find(r => r.property_id === id) || {}).stage; if (KIND[stage] === 'deal' && was !== stage && now === stage) buzz62(stage); } catch (e) {}
  return r; }; })(window.setStage);

// ---- 3. Pull to refresh (phone, Calls list) ----
const ARM = 64, MAX = 96;
let pl = null, tile = null, busy = false, top0 = 0;
const can = () => innerWidth < 900 && S.tab === 'calls' && S.view === 'list' && !S.searching && !busy && !document.getElementById('ov')?.classList.contains('show');
function show(){ if (tile && tile.isConnected) return tile; tile = document.createElement('div'); tile.className = 'ptr62'; tile.setAttribute('aria-hidden', 'true');
  tile.innerHTML = ic2('refresh', 20); document.body.appendChild(tile); return tile; }
// the list slides down with the finger and the tile sits in the gap it opens
function place(y, turn){ const m = document.getElementById('main'), top = top0;
  if (m) m.style.translate = y ? `0 ${y}px` : '';
  tile.style.top = top + 'px'; tile.style.transform = `translate(-50%, ${y / 2 - 20}px)`; tile.style.setProperty('--r', (RM() ? 0 : turn) + 'deg'); tile.style.opacity = Math.min(1, y / 40); }
function hide(){ const t = tile, m = document.getElementById('main'); if (!t) return; t.classList.add('go62'); if (m) m.classList.add('ptrb62'); place(0, 0);
  setTimeout(() => { if (m) m.classList.remove('ptrb62'); if (t === tile && !busy && !pl){ t.remove(); tile = null; } }, 220); }
document.addEventListener('touchstart', e => { const m = document.getElementById('main');
  if (!can() || !m || !m.contains(e.target) || e.touches.length > 1 || m.scrollTop > 0 || (document.scrollingElement || {}).scrollTop > 0) return;
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  top0 = m.getBoundingClientRect().top; pl = { y0: e.touches[0].clientY, x0: e.touches[0].clientX, d: 0, on: false, arm: false }; }, { passive: true, capture: true });
document.addEventListener('touchmove', e => { if (!pl) return; const t = e.touches[0], dy = t.clientY - pl.y0, dx = t.clientX - pl.x0;
  if (!pl.on){ if (dy < 0 || Math.abs(dx) > Math.abs(dy)){ if (dy < -4 || Math.abs(dx) > 8) pl = null; return; } if (dy < 8) return;
    pl.on = true; show().classList.remove('go62', 'arm62', 'ok62', 'spin62'); document.getElementById('main')?.classList.remove('ptrb62'); }
  if (e.cancelable) e.preventDefault();
  const d = Math.min(MAX, Math.max(0, dy - 8) * .55); pl.d = d; place(d, d * 3.5);
  const arm = d >= ARM; if (arm !== pl.arm){ pl.arm = arm; tile.classList.toggle('arm62', arm); if (arm) buzz62('arm'); } }, { passive: false, capture: true });
const end = async () => { if (!pl) return; const g = pl; pl = null; if (!g.on) return;
  if (!g.arm) return hide();
  busy = true; tile.classList.add('spin62'); document.getElementById('main')?.classList.add('ptrb62'); place(ARM, 0); const t0 = Date.now();
  let ok = true; try { await refreshCalls(); } catch (e) { ok = false; }
  await new Promise(r => setTimeout(r, Math.max(0, 350 - (Date.now() - t0))));
  if (tile){ tile.classList.remove('spin62', 'arm62'); if (ok){ tile.classList.add('ok62'); tile.innerHTML = ic2('check', 20); } else toast("Couldn't refresh. Check your signal."); }
  setTimeout(() => { busy = false; hide(); }, ok ? 450 : 0); };
document.addEventListener('touchend', end, true); document.addEventListener('touchcancel', end, true);
})();
