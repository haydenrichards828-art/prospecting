// Lead panel size (HAY-73): on a computer the lead panel beside the Leads list can be dragged wider or narrower by its
// left edge. Dragged far enough that the list would be squashed, it snaps to fill everything right of the side bar.
// A button beside X does the same in one tap and puts it back. Double click the edge to go back to the normal 460px.
// The size is kept on this device. Phones are unchanged: there the panel already fills the screen.
(function(){
  const K = 'dp_lw73', MIN = 380, ROOM = 360, STD = 460;   // ROOM: the list needs this much, less and the panel goes full
  let w = +localStorage.getItem(K) || STD, full = localStorage.getItem(K + 'f') === '1';
  const B = document.body;
  // right edge of the side bar; the last good value is kept because the side bar is redrawn now and then
  let E = 0; const edge = () => { const s = document.querySelector('.side2'); if (s && s.offsetWidth) E = Math.round(s.getBoundingClientRect().right); return E; };
  const svg = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const GROW = svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), SHRINK = svg('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>');
  function apply(){
    const m = innerWidth - edge(), part = Math.max(MIN, Math.min(w, m - ROOM));
    B.style.setProperty('--lm73', part + 'px');               // room kept for the list
    B.style.setProperty('--lw73', (full ? m : part) + 'px');  // the panel itself
    B.classList.toggle('full73', full);
    const b = document.querySelector('#sheet .fs73');
    if (b){ b.innerHTML = full ? SHRINK : GROW; const t = full ? 'Make smaller' : 'Full screen'; b.setAttribute('aria-label', t); b.title = t; }
  }
  function save(){ try { localStorage.setItem(K, String(Math.round(w))); localStorage.setItem(K + 'f', full ? '1' : ''); } catch {} }
  window.full73 = () => { full = !full; if (!full && w > innerWidth - edge() - ROOM) w = STD; save(); apply(); };
  function drag(e){
    if (e.button) return; e.preventDefault();
    const now = Date.now(); if (now - (drag.t || 0) < 400){ drag.t = 0; w = STD; full = false; save(); apply(); return; } drag.t = now;
    const h = e.currentTarget; h.setPointerCapture?.(e.pointerId); B.classList.add('rzing', 'rz73');
    const mv = ev => { const x = innerWidth - ev.clientX, m = innerWidth - edge();
      if (x > m - ROOM) full = true; else { full = false; w = Math.max(MIN, Math.round(x)); } apply(); };
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      B.classList.remove('rzing', 'rz73'); save(); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  }
  function mount(){
    const ov = document.getElementById('ov'); if (!ov) return;
    if (!ov.querySelector('.rz73')){ const h = document.createElement('div'); h.className = 'rz73'; h.setAttribute('role', 'separator');
      h.setAttribute('aria-orientation', 'vertical'); h.setAttribute('aria-label', 'Resize lead panel'); h.title = 'Drag to resize, double click to reset';
      h.addEventListener('pointerdown', drag); ov.appendChild(h); }
    const sh = document.getElementById('sheet'), x = sh && sh.classList.contains('lsheet') && sh.querySelector('.lhead .lact');
    if (x && !sh.querySelector('.fs73')) x.insertAdjacentHTML('beforebegin', `<button class="lact ghost fs73" onclick="full73()"></button>`);
    apply();
  }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { mount(); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { mount(); } catch {} }, () => {}); return r; }; })(window.openLead);
  addEventListener('resize', apply); apply();
})();
