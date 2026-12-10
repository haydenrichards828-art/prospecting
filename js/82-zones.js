// Zoning filters (11 Dec, Hayden): on the card drop map, and when making a call sheet around an address.
// Zones come from the NSW planning data already saved on every home (R2, R3, MU1 and so on).
(function(){
  const NAMES = { R1: 'General residential', R2: 'Low density', R3: 'Medium density', R4: 'High density', R5: 'Large lot', MU1: 'Mixed use',
    E1: 'Local centre', E2: 'Commercial centre', E3: 'Productivity', E4: 'Industrial', RU1: 'Primary production', RU2: 'Rural landscape',
    RU5: 'Village', C2: 'Environmental', C3: 'Environmental', C4: 'Environmental living', SP1: 'Special use', SP2: 'Infrastructure', A: 'Residential', P: 'Protection', IN2: 'Light industrial', E5: 'Heavy industrial', RE1: 'Public recreation', RE2: 'Private recreation', '?': 'Not known' };
  const ORDER = ['R1', 'R2', 'R3', 'R4', 'R5', 'A', 'MU1', 'E1', 'E2', 'E3', 'E4', 'C4', 'RU5', 'RU2', 'RU1'];
  const nm = z => NAMES[z] || (z === '?' ? 'Not known' : 'Zone ' + z);
  const sortZ = zs => zs.sort((a, b) => ((ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99)) || a.localeCompare(b));
  const chip = (z, on, n, fn) => `<button type="button" class="zc82 ${on ? 'on' : ''}" aria-pressed="${on}" onclick="${fn}" title="${esc(nm(z))}"><b>${esc(z === '?' ? 'Unknown' : z)}</b><span>${esc(nm(z))}</span>${n != null ? `<em>${n.toLocaleString()}</em>` : ''}</button>`;

  // ---------- 2. Call sheet around an address ----------
  S.az82 = new Set();
  const inZ = p => !S.az82.size || S.az82.has(p[3] || '?');
  window.areaDraw3 = (function(o){ return function(){ const A = S.area3; if (!A) return o.apply(this, arguments);
    o.apply(this, arguments); const r = +$('#ar3r').value;
    const cnt = {}; A.d.pts.forEach(p => { if (p[2] <= r){ const z = p[3] || '?'; cnt[z] = (cnt[z] || 0) + 1; } });
    let box = document.getElementById('ar3z'); if (!box){ ($('.ar3k') || $('#ar3go'))?.insertAdjacentHTML('afterend', `<div class="zw82"><div class="zh82">Zoning<span>Tap to only call these</span></div><div id="ar3z" class="zr82"></div></div>`); box = document.getElementById('ar3z'); }
    const zs = sortZ(Object.keys(cnt).concat([...S.az82].filter(z => !cnt[z])));
    box.innerHTML = zs.map(z => chip(z, S.az82.has(z), cnt[z] || 0, `az82('${z}')`)).join('') + (S.az82.size ? `<button type="button" class="zx82" onclick="az82()">All zones</button>` : '');
    const n = A.d.pts.filter(p => p[2] <= r && inZ(p)).length;
    $('#ar3n').textContent = n.toLocaleString();
    $('#ar3go').textContent = n ? `Make call sheet of ${n.toLocaleString()}` : 'Nobody to call in that area'; $('#ar3go').disabled = !n;
    if (A.circle) A.dots.forEach((m, i) => { const p = A.d.pts[i], inn = p[2] <= r && inZ(p); m.setStyle({ fillColor: inn ? '#ffc864' : '#636b79', fillOpacity: inn ? .95 : .35, radius: inn ? 4.5 : 3 }); }); }; })(window.areaDraw3);
  window.az82 = z => { if (!z) S.az82.clear(); else S.az82.has(z) ? S.az82.delete(z) : S.az82.add(z); areaDraw3(); };
  window.areaMake3 = (function(o){ return async function(pid){ if (!S.az82.size) return o(pid);
    const r = +$('#ar3r').value, b = $('#ar3go'); b.disabled = true; b.textContent = 'Making it';
    try { const x = window.DEMO_ON || window.DEMO ? { ok: true, name: 'Around 6/12 Waterloo St (' + [...S.az82].join(', ') + ')', n: S.area3.d.pts.filter(p => p[2] <= r && inZ(p)).length }
        : await int76('area_zoned', { id: pid, radius: r, zones: [...S.az82].filter(z => z !== '?') });
      if (x.error) throw new Error(x.error);
      try { S.area3?.map?.remove(); } catch {} S.area3 = null; S.az82.clear(); closeOv();
      toast(`${x.n} people added to ${campName(x.name)}`);
      S.type = 'seller'; go('calls'); await refreshCalls(true); S.lsub = x.name; paintCalls();
    } catch (e){ b.disabled = false; areaDraw3(); toast(e.message); } }; })(window.areaMake3);
  // demo: give the made up homes zones
  window.demoApi = (function(o){ return function(action, body){ const r = o(action, body);
    if (action === 'area_preview' && r && r.pts) r.pts.forEach((p, i) => { p[3] = ['R2', 'R2', 'R2', 'R3', 'R1', 'R2', 'MU1', 'R3'][i % 8]; }); return r; }; })(window.demoApi);

  // ---------- 1. Card drop map ----------
  let ZM = null, loading = null;   // property id -> zone code
  try { S.dz82 = new Set(JSON.parse(localStorage.getItem('dp_dz82') || '[]')); } catch { S.dz82 = new Set(); }
  const zoneOf = id => (ZM && ZM.get(id)) || '?';
  async function loadZ(){ if (ZM) return ZM; if (loading) return loading;
    loading = (async () => { const m = new Map();
      if (window.DEMO_ON || window.DEMO){ (S.drops || []).forEach((d, i) => m.set(d.id, ['R2', 'R2', 'R3', 'R1', 'R2', 'MU1'][i % 6])); (S.streets || []).forEach((s, i) => (s.ids || []).forEach(id => { if (!m.has(id)) m.set(id, ['R2', 'R3'][i % 2]); })); }
      else { const j = await int76('drop_zones'); for (const [z, packed] of Object.entries(j.zones || {})){ let n = 0; for (const d of packed.split(',')){ n += +d; m.set(n, z); } } }
      ZM = m; return m; })().catch(e => { loading = null; throw e; });
    return loading; }
  const on = () => S.dz82 && S.dz82.size > 0;
  const withZones = fn => function(...a){ if (!on() || !ZM) return fn.apply(this, a);
    const d0 = S.drops, s0 = S.streets;
    S.drops = (d0 || []).filter(d => S.dz82.has(zoneOf(d.id)));
    S.streets = (s0 || []).map(st => { const ids = (st.ids || []).filter(id => S.dz82.has(zoneOf(id))); return ids.length ? { ...st, ids, n: ids.length } : null; }).filter(Boolean);
    try { return fn.apply(this, a); } finally { S.drops = d0; S.streets = s0; } };
  if (typeof window.drawDropLayer === 'function') window.drawDropLayer = withZones(window.drawDropLayer);
  if (typeof window.drawBest === 'function') window.drawBest = withZones(window.drawBest);
  const redraw = () => { try { drawDropLayer(); } catch {} try { drawBest(); } catch {} try { dfRefresh5(); } catch {} };
  window.dz82 = async z => { if (!z) S.dz82.clear(); else S.dz82.has(z) ? S.dz82.delete(z) : S.dz82.add(z);
    try { localStorage.setItem('dp_dz82', JSON.stringify([...S.dz82])); } catch {}
    try { await loadZ(); } catch (e){ return toast("Couldn't load zoning. " + e.message); } redraw(); };
  if (on()) setTimeout(() => loadZ().then(redraw).catch(() => {}), 1500);
  if (typeof window.dfHTML5 === 'function') window.dfHTML5 = (function(o){ return function(){ const h = o.apply(this, arguments);
    let cnt = null; if (ZM){ cnt = {}; (S.drops || []).forEach(d => { const z = zoneOf(d.id); cnt[z] = (cnt[z] || 0) + 1; }); }
    const zs = sortZ(cnt ? Object.keys(cnt).filter(z => cnt[z] >= 20 || S.dz82.has(z)) : ['R1', 'R2', 'R3', 'R4', 'MU1']);
    if (!ZM) setTimeout(() => loadZ().then(() => { if (document.querySelector('.dfc14')) dfRefresh5(); }).catch(() => {}), 0);
    const row = `<div class="zw82 df82"><div class="zh82">Zoning${S.dz82.size ? `<button type="button" class="zx82" onclick="dz82()">All zones</button>` : ''}</div><div class="zr82">${zs.map(z => chip(z, S.dz82.has(z), cnt ? cnt[z] || 0 : null, `dz82('${z}')`)).join('')}</div></div>`;
    return h.replace(/<\/div>\s*$/, row + '</div>'); }; })(window.dfHTML5);
  if (typeof window.dfActive5 === 'function') window.dfActive5 = (function(o){ return function(){ return o.apply(this, arguments) || on(); }; })(window.dfActive5);
})();
