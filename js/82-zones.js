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
    let box = document.getElementById('ar3z'); if (!box){ ($('.ar3k') || $('#ar3go'))?.insertAdjacentHTML('afterend', `<div class="zw82"><div class="zh82">Zoning</div><div id="ar3z" class="zr82"></div></div>`); box = document.getElementById('ar3z'); }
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

  // ---------- 1. Card drop map: zoning drawn on the map (11 Dec, Hayden: "showing the lines between properties, not
  // filtering out by zones"). NSW planning zones as coloured areas, and the lot boundaries once zoomed in. One switch.
  const EPI = 'https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer/export';
  const CAD = 'https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Land_Parcel_Property_Theme/FeatureServer/export';
  // tiles come through our server, which lets the map draw them (11 Dec: the NSW servers block the browser map)
  const ZTU = (typeof API !== 'undefined' ? API : '').replace(/\/api$/, '/integrations');
  const tileUrl = (base, layer, bbox) => `${ZTU}?zt=${layer === 2 ? 'epi' : 'cad'}&bbox=${bbox}`;
  try { S.zl82 = localStorage.getItem('dp_zl82') === '1'; } catch { S.zl82 = false; }
  const leafLayers = () => { if (!window.L) return null;
    const T = L.TileLayer.extend({ getTileUrl(c){ const n = 2 ** c.z, R = 20037508.342789244, w = 2 * R / n, x0 = -R + c.x * w, y1 = R - c.y * w; return tileUrl(this.options.base, this.options.layer, [x0, y1 - w, x0 + w, y1].map(v => v.toFixed(1)).join(',')); } });
    return [new T('', { base: EPI, layer: 2, opacity: .45, maxZoom: 20, zIndex: 250, attribution: 'Zoning © NSW Planning' }), new T('', { base: CAD, layer: 9, opacity: .9, minZoom: 16, maxZoom: 20, zIndex: 251 })]; };
  function zoneOverlay(){ const want = !!S.zl82;
    if (S.gl){ const m = S.gl; const ids = [['zl82z', EPI, 2, .45, 0], ['zl82l', CAD, 9, .9, 16]];
      const go = () => { for (const [id, base, layer, op, minz] of ids){ const has = !!m.getLayer(id);
          if (want && !has){ if (!m.getSource(id)) m.addSource(id, { type: 'raster', tileSize: 256, tiles: [tileUrl(base, layer, '{bbox-epsg-3857}')], attribution: 'Zoning and lots © NSW' });
            const before = (m.getStyle().layers || []).find(l => l.type !== 'raster' && l.type !== 'background' && !/^(land|water|park|road|building)/i.test(l.id) && /street|pin|drop|heat|sale|pipe/i.test(l.id));
            m.addLayer({ id, type: 'raster', source: id, minzoom: minz, paint: { 'raster-opacity': op } }, before && before.id); }
          if (!want && has) m.removeLayer(id); } };
      if (m.isStyleLoaded()) go(); else m.once('idle', go); return; }
    if (S.map && window.L){ if (!S.zl82L) S.zl82L = leafLayers(); (S.zl82L || []).forEach(l => { const on = S.map.hasLayer(l); if (want && !on) l.addTo(S.map); if (!want && on) S.map.removeLayer(l); }); } }
  if (typeof window.layReset5 === 'function') window.layReset5 = (function(o){ return function(...a){ S.zl82 = false; try { localStorage.setItem('dp_zl82', '0'); } catch {} const r = o.apply(this, a); try { zoneOverlay(); } catch {} return r; }; })(window.layReset5);
  // 11 Dec (Hayden): Clear all turns the extras off (heat, streets, appraisals and listings, sales, zoning).
  // 13 Dec (HAY-106): it leaves Pins on, the same as a first open: pins only.
  window.clear82 = function(){ S.mx = Object.fromEntries(Object.keys(MX5_DEF).map(k => [k, false])); try { mxSave5(); } catch {}
    S.dlays = new Set(['pins']); try { laySave5(); } catch {} S.stiers = new Set(STREET_KEYS); try { localStorage.removeItem('dp_stiers'); } catch {}
    S.zl82 = false; try { localStorage.setItem('dp_zl82', '0'); } catch {}
    try { drawDropLayer(); } catch {} try { mapExtras3(); } catch {} try { zoneOverlay(); } catch {} try { dfRefresh5(); } catch {} };
  window.zl82 = v => { S.zl82 = v; try { localStorage.setItem('dp_zl82', v ? '1' : '0'); } catch {} zoneOverlay(); try { dfRefresh5(); } catch {} };
  for (const f of ['drawDropLayer', 'mapExtras3']) if (typeof window[f] === 'function') window[f] = (function(o){ return function(...a){ const r = o.apply(this, a); try { zoneOverlay(); } catch {} return r; }; })(window[f]);
  if (typeof window.drawDrops === 'function') window.drawDrops = (function(o){ return function(...a){ S.zl82L = null; const r = o.apply(this, a); [400, 1500, 4000].forEach(t => setTimeout(() => { try { zoneOverlay(); } catch {} }, t)); return r; }; })(window.drawDrops);
  if (typeof window.dfHTML5 === 'function') window.dfHTML5 = (function(o){ return function(){ let h = o.apply(this, arguments);
    const row = `<label class="dfr5"><input type="checkbox" ${S.zl82 ? 'checked' : ''} onchange="zl82(this.checked)"><span>Zoning and lot lines</span></label>`;
    h = h.replace(/onclick="S\.mx=\{\.\.\.MX5_DEF\};mxSave5\(\);layReset5\(\)"/, 'onclick="clear82()"');
    return h.includes('class="dfb5x">') ? h.replace(/(<div class="dfb5x">[\s\S]*?)(<\/div><\/div>\s*$)/, `$1${row}$2`) : h.replace(/<\/div>\s*$/, row + '</div>'); }; })(window.dfHTML5);
  if (typeof window.dfActive5 === 'function') window.dfActive5 = (function(o){ return function(){ return o.apply(this, arguments) || !!S.zl82; }; })(window.dfActive5);
})();
