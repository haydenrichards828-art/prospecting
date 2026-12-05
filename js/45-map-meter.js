// ---------- Map speed meter (5 Dec, HAY-13) ----------
// Lag on the card drop map depends on the device and the connection, so a test on another computer can't settle it.
// This measures every zoom and drag on the device in use, and the speed button on the map shows the numbers:
//   Smoothness      frames a second while the map moves (60 is perfect)
//   Longest freeze  the longest single frame while it moved (anything over about 50 ms is a visible stutter)
//   Sharp after     from letting go until every map square on screen is sharp
//   Squares load    how long one map square takes to download on this connection
//   Drawn by        graphics chip (fast) or processor (slower fallback)
// The last 30 moves are kept on the device, so the numbers carry over between visits. Reset starts again.
(function(){
  const KEY = 'dp_meter44', TILE = /tile\.openstreetmap|openfreemap|basemaps|arcgis|nsw\.gov/;
  let D = { g: [], t: [] };
  try { D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
  const med = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  const p90 = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * .9))]; };

  // map square downloads on this connection (ones from the browser's memory take no time and are left out)
  try { new PerformanceObserver(l => { let n = 0; l.getEntries().forEach(e => { if (TILE.test(e.name) && e.duration > 3){ D.t.push(Math.round(e.duration)); n++; } });
    if (n){ D.t = D.t.slice(-80); if (open()) paint(); } }).observe({ type: 'resource' }); } catch {}

  // one move = from the first touch, drag or scroll until the map stops and settles
  let g = null;
  const map = () => document.getElementById('dmap');
  const onMap = e => { const m = map(); return m && m.contains(e.target) && !e.target.closest('button, .mtp44, .dfp5, .wkp5, .maplibregl-popup, .leaflet-popup, .gpu20'); };
  const moving = () => { try { if (S.gl) return S.gl.isMoving(); if (S.map) return !!(S.map._animatingZoom || (S.map._panAnim && S.map._panAnim._inProgress) || S.map._container.classList.contains('sw14')); } catch {} return false; };
  const loading = () => { try { if (S.gl) return !S.gl.areTilesLoaded();
    if (S.map){ let l = false; S.map.eachLayer(x => { if (x instanceof L.GridLayer && x._loading) l = true; }); return l; } } catch {} return false; };
  function start(){ const t = performance.now(); g = { t0: t, last: t, prev: t, f: [], raf: 0 };
    const tick = now => { if (!g) return; g.f.push(now - g.prev); g.prev = now;
      if (now - g.last > 250 && !moving()) return end(now); g.raf = requestAnimationFrame(tick); };
    g.raf = requestAnimationFrame(tick); }
  function poke(e){ if (e.type === 'pointermove' && !(e.buttons || e.pointerType === 'touch')) return; if (!g){ if (e.type === 'pointermove' || !onMap(e)) return; start(); } g.last = performance.now(); }
  function end(now){ const x = g; g = null; const f = x.f.slice(1); if (f.length < 4) return;
    const secs = f.reduce((a, b) => a + b, 0) / 1000, rec = { f: Math.round(f.length / secs), w: Math.round(Math.max(...f)), s: null };
    D.g.push(rec); D.g = D.g.slice(-30);
    const t0 = now, check = () => { if (g) { rec.s = Math.round(performance.now() - t0); return done(); }   // a new move started: count until then
      if (!loading() || performance.now() - t0 > 15000){ rec.s = Math.round(performance.now() - t0); return done(); } setTimeout(check, 40); };
    const done = () => { save(); if (open()) paint(); };
    check(); }
  ['pointerdown', 'wheel', 'touchstart', 'touchmove', 'pointermove', 'keydown'].forEach(t => document.addEventListener(t, e => { if (t === 'keydown' && !(S.gl && document.activeElement && map()?.contains(document.activeElement))) return; poke(e); }, { capture: true, passive: true }));

  // ---- the speed button and its panel ----
  const ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-5"/><path d="M3.5 18a10 10 0 1 1 17 0"/></svg>';
  const open = () => !!document.querySelector('#dmap .mtp44');
  const dot = (v, ok, so) => v == null ? '' : `<i style="background:${v <= ok ? '#22c55e' : v <= so ? '#f59e0b' : '#ef4444'}"></i>`;
  const sec = ms => ms < 50 ? 'At once' : `${(ms / 1000).toFixed(1)} s`;
  function paint(){ const p = document.querySelector('#dmap .mtp44'); if (!p) return;
    const fps = med(D.g.map(x => x.f)), frz = p90(D.g.map(x => x.w)), sh = med(D.g.filter(x => x.s != null).map(x => x.s)), sq = med(D.t);
    const n = D.g.length;
    const row = (k, v, d) => `<div class="r"><span>${k}</span><b>${d}${v}</b></div>`;
    p.innerHTML = `<div class="h"><b>Map speed</b><span>${n ? `${n} move${n > 1 ? 's' : ''}` : `Zoom and drag to measure`}</span>${n ? '<button onclick="event.stopPropagation();meter44.reset()">Reset</button>' : ''}</div>` +
      row('Smoothness', fps == null ? '–' : `${fps} fps`, fps == null ? '' : dot(60 - fps, 10, 30)) +
      row('Longest freeze', frz == null ? '–' : `${frz} ms`, dot(frz, 50, 150)) +
      row('Sharp after', sh == null ? '–' : sec(sh), dot(sh, 1000, 2500)) +
      row('Squares load', sq == null ? '–' : `${sq} ms`, dot(sq, 300, 800)) +
      row('Drawn by', S.gl ? 'Graphics chip' : 'Processor', S.gl ? dot(0, 1, 2) : dot(2, 0, 1)); }
  window.meter44 = {
    toggle(){ const m = map(); if (!m) return; const p = m.querySelector('.mtp44'); m.querySelector('.mtr44')?.classList.toggle('on', !p);
      if (p) return p.remove(); m.insertAdjacentHTML('beforeend', '<div class="mtp44"></div>'); const q = m.querySelector('.mtp44');
      ['mousedown', 'dblclick', 'wheel', 'touchstart', 'pointerdown'].forEach(ev => q.addEventListener(ev, e => e.stopPropagation())); paint(); },
    reset(){ D = { g: [], t: [] }; save(); paint(); },
    data: () => D };

  // add the button next to full screen whenever the map is drawn
  const addBtn = () => { const m = map(); if (!m || m.querySelector('.mtr44') || !m.querySelector('.mfs5')) return false;
    m.insertAdjacentHTML('beforeend', `<button class="mtr44" aria-label="Map speed" title="Map speed" onclick="event.stopPropagation();meter44.toggle()">${ICON}</button>`);
    const b = m.querySelector('.mtr44'); ['mousedown', 'dblclick', 'wheel', 'touchstart', 'pointerdown'].forEach(ev => b.addEventListener(ev, e => e.stopPropagation())); return true; };
  if (window.drawDrops) window.drawDrops = (function(o){ return function(...a){ const r = o.apply(this, a); let k = 0;
    const t = setInterval(() => { addBtn(); if (++k > 80) clearInterval(t); }, 100); return r; }; })(window.drawDrops);   // keeps checking: the map redraws its controls once it has loaded
})();
