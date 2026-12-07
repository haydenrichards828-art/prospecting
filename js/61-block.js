// ---------- The block (7 Dec) ----------
// Tapping the aerial photo on the call screen used to open the same photo bigger with Street View and Copy address.
// It now answers the questions worth having before you call: how big is the block, what is it zoned, could it be split,
// how tall can you build, and how long they have owned it. Lot lines are drawn over the photo with their block outlined,
// with three zoom levels. Everything comes from the NSW government's own public map services, looked up when you open it:
//   lot and its shape: NSW Spatial Services cadastre;  zoning, minimum lot size, height, floor space: NSW Planning.
// "Could split" is a rough guide only (land area against the minimum lot size), said as such on the screen.
(function(){
  const CAD = 'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Cadastre/MapServer';
  const EPI = 'https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer';
  const ZOOMS = [['Close', 0.00032], ['Street', 0.00055], ['Area', 0.0013]];
  const cache = {};
  const W = 1200, H = 800;

  const box = (r, vs) => { const la = +r.lat, lo = +r.lng, hs = vs * (W / H) / Math.cos(la * Math.PI / 180); return { x0: lo - hs, x1: lo + hs, y0: la - vs, y1: la + vs }; };
  const bb = b => `${b.x0.toFixed(6)},${b.y0.toFixed(6)},${b.x1.toFixed(6)},${b.y1.toFixed(6)}`;
  const img = b => `https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/export?bbox=${bb(b)}&bboxSR=4326&imageSR=3857&size=${W},${H}&format=jpg&f=image`;
  const lines = b => `${CAD}/export?bbox=${bb(b)}&bboxSR=4326&imageSR=3857&size=${W},${H}&layers=show:9&format=png32&transparent=true&f=image`;
  const merc = la => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360));
  const pt = (b, lo, la) => [((lo - b.x0) / (b.x1 - b.x0)) * W, ((merc(b.y1) - merc(la)) / (merc(b.y1) - merc(b.y0))) * H];

  // area of a lot in m², from its outline (small areas, so a flat projection around the lot is plenty)
  function area(rings){ let t = 0; for (const ring of rings){ const la0 = ring[0][1] * Math.PI / 180, kx = 111320 * Math.cos(la0), ky = 110574; let s = 0;
    for (let i = 0; i < ring.length - 1; i++){ s += ring[i][0] * kx * ring[i + 1][1] * ky - ring[i + 1][0] * kx * ring[i][1] * ky; } t += s / 2; } return Math.abs(t); }

  async function q(url){ const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); return r.json(); }
  async function look(r){ const k = r.property_id; if (cache[k]) return cache[k];
    const p = `geometry=${(+r.lng).toFixed(6)},${(+r.lat).toFixed(6)}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&f=json`;
    const lot = await q(`${CAD}/9/query?${p}&returnGeometry=true&outSR=4326&outFields=lotidstring,lotnumber,planlabel`).then(j => (j.features || [])[0] || null).catch(() => null)
      // if the pin sits on a boundary or the road, the smallest lot within 12 m
      .then(f => f || q(`${CAD}/9/query?${p}&distance=12&units=esriSRUnit_Meter&returnGeometry=true&outSR=4326&outFields=lotidstring,lotnumber,planlabel`)
        .then(j => (j.features || []).filter(x => x.geometry).sort((a, b) => area(a.geometry.rings) - area(b.geometry.rings))[0] || null).catch(() => null));
    // planning layers are read at the middle of the lot (the pin can sit on the road), each tried twice
    let c = [+r.lng, +r.lat]; if (lot && lot.geometry){ const ring = lot.geometry.rings[0]; c = [ring.reduce((s2, v) => s2 + v[0], 0) / ring.length, ring.reduce((s2, v) => s2 + v[1], 0) / ring.length]; }
    const pc = `geometry=${c[0].toFixed(6)},${c[1].toFixed(6)}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&f=json`;
    const one = async id => { for (let i = 0; i < 2; i++){ try { const j = await q(`${EPI}/${id}/query?${pc}&returnGeometry=false&outFields=LAY_CLASS,SYM_CODE`); if (j && !j.error) return (j.features || [])[0]?.attributes || null; } catch {} } return undefined; };
    const zone = await one(2), [minLot, height, fsr] = await Promise.all([one(4), one(5), one(1)]);
    const d = { lot, zone, minLot, height, fsr, m2: lot && lot.geometry ? Math.round(area(lot.geometry.rings)) : null };
    if (zone === undefined || !lot) return d;   // something did not answer: show what came back, ask again next time
    return (cache[k] = d); }

  const lotTxt = l => l && l.attributes ? `Lot ${l.attributes.lotnumber || '?'} ${l.attributes.planlabel || ''}`.trim() : '';
  // "400-449" is the class the council's minimum sits in; use the top of it so the guide errs on the safe side
  const num = s => { const m = String(s || '').match(/[\d.]+/g); return m ? +m[m.length - 1] : null; };
  function split(d){ const min = num(d.minLot && d.minLot.LAY_CLASS); if (!d.m2 || !min || min < 100 || min > 5000) return null;
    const n = Math.floor(d.m2 / min); return n >= 2 ? { ok: true, txt: `Big enough for ${n} lots of ${min} m²` } : { ok: false, txt: `Under ${min * 2} m², too small to split` }; }

  function facts(r, d){
    const y = r.last_sale_date ? new Date().getFullYear() - +String(r.last_sale_date).slice(0, 4) : null;
    const row = (ic, k, v, cls = '') => v ? `<div class="f61 ${cls}"><span>${ic2(ic, 16)}</span><div><b>${esc(String(v))}</b><em>${esc(k)}</em></div></div>` : '';
    if (!d) return `<div class="ld61">${[1, 2, 3, 4].map(() => '<div class="sk61"></div>').join('')}</div>`;
    const sp = split(d), z = d.zone ? `${d.zone.SYM_CODE || ''} ${d.zone.LAY_CLASS || ''}`.trim() : '';
    return `${row('land', 'Land size' + (lotTxt(d.lot) ? ' · ' + lotTxt(d.lot) : ''), d.m2 ? d.m2.toLocaleString('en-AU') + ' m²' : '')}
      ${row('house', 'Zoning', z)}
      ${sp ? row(sp.ok ? 'check' : 'x', 'Subdivision, rough guide only', sp.txt, sp.ok ? 'ok' : '') : row('land', 'Minimum lot size', d.minLot && d.minLot.LAY_CLASS ? d.minLot.LAY_CLASS + ' m²' : '')}
      ${row('chart', 'Height limit', d.height && d.height.LAY_CLASS ? String(d.height.LAY_CLASS).replace(/-[\d.]+$/, '') + ' m' : '')}
      ${row('chart', 'Floor space ratio', d.fsr && d.fsr.LAY_CLASS ? String(d.fsr.LAY_CLASS).replace(/-[\d.]+$/, '') + ':1' : '')}
      ${row('cal', 'Owned', r.last_sale_date ? `${y} year${y === 1 ? '' : 's'}, bought ${String(r.last_sale_date).slice(0, 4)}${r.last_sale_price ? ' for ' + price2(r.last_sale_price) : ''}` : '')}
      ${r.fire_zone ? row('fire', 'Bushfire', r.fire_zone === 'Vegetation Buffer' ? 'Bushfire prone, bush edge' : 'Bushfire prone, in bushland', 'wn') : ''}
      ${r.flood_zone ? row('drop', 'Flood', 'Flood planning area', 'wn') : ''}
      ${!d.lot && !d.zone ? `<p class="no61">The NSW map services did not answer. Try again in a minute.</p>` : ''}`; }

  function photo(r, d){ const z = S.z61 ?? 1, b = box(r, ZOOMS[z][1]);
    let outline = '';
    if (d && d.lot && d.lot.geometry) outline = d.lot.geometry.rings.map(ring => `<polygon points="${ring.map(([lo, la]) => pt(b, lo, la).map(v => v.toFixed(1)).join(',')).join(' ')}"/>`).join('');
    return `<div class="ph61"><img src="${img(b)}" alt="" onerror="this.remove()">${S.ln61 !== false ? `<img class="ln61" src="${lines(b)}" alt="" onerror="this.remove()">` : ''}
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${outline}</svg>${outline ? '' : '<span class="pinm"></span>'}
      <div class="zm61">${ZOOMS.map(([l], i) => `<button class="${i === z ? 'on' : ''}" onclick="S.z61=${i};paint61()">${l}</button>`).join('')}<button class="${S.ln61 !== false ? 'on' : ''}" onclick="S.ln61=${S.ln61 === false};paint61()" title="Show or hide the lot lines">Lot lines</button></div>
      <span class="credit">Imagery and lots © NSW Spatial Services · Planning © NSW DPHI</span></div>`; }

  let cur = null;
  window.paint61 = function(){ const r = cur; if (!r) return; const el = document.getElementById('bl61'); if (!el) return; const d = cache[r.property_id];
    el.innerHTML = `${photo(r, d)}<div class="fc61">${facts(r, d)}<a class="b2 pri sv61" href="${svUrl(r)}" target="_blank" rel="noopener">${ic2('eye', 18)}Street View</a></div>`; };

  window.bigPhoto = function(id){ const r = queue().find(x => x.property_id === id); if (!r) return; cur = r;
    if (r.lat == null || r.lng == null){ openSheet2(esc(r.street_address || 'House'), `<p class="note">No map position for this home yet.</p><a class="b2 pri" href="${svUrl(r)}" target="_blank" rel="noopener">${ic2('eye', 18)}Street View</a>`); return; }
    openSheet2(esc([r.street_address, r.suburb].filter(Boolean).join(', ') || 'House'), `<div class="bl61" id="bl61"></div>`);
    $('#sheet').classList.add('wide2', 'wide61'); paint61();
    look(r).then(() => { if (cur === r) paint61(); }).catch(() => {}); };

  if (document.getElementById('css61')) return;
  const st = document.createElement('style'); st.id = 'css61'; st.textContent = `
#sheet.wide61 .sheet-body,#sheet.wide61>div{max-width:min(1280px,96vw)!important}
.bl61{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:20px;align-items:start}
.ph61{position:relative;aspect-ratio:3/2;background:var(--sub,#1e232b);overflow:hidden;border-radius:2px}
.ph61>img,.ph61 svg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ph61 .ln61{opacity:.55;mix-blend-mode:screen}
.ph61 svg polygon{fill:rgba(37,99,235,.18);stroke:#93c0ff;stroke-width:4;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.ph61 .pinm{z-index:2}
.zm61{position:absolute;left:10px;top:10px;display:flex;gap:2px;z-index:3}
.zm61 button{height:30px;min-height:0!important;padding:0 10px!important;border:0!important;border-radius:0!important;background:rgba(17,20,25,.88)!important;color:#c3cad4!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.zm61 button:first-child{border-radius:2px 0 0 2px!important}.zm61 button:nth-child(3){border-radius:0 2px 2px 0!important;margin-right:8px}.zm61 button:last-child{border-radius:2px!important}
.zm61 button.on{background:#1e3a5f!important;color:#fff!important}
.ph61 .credit{position:absolute;right:6px;bottom:4px;z-index:3;font-size:10px;color:rgba(255,255,255,.75);text-shadow:0 1px 2px #000}
.fc61{display:flex;flex-direction:column}
.f61{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line2,#232831)}
.f61>span{flex:none;width:32px;height:32px;display:grid;place-items:center;background:var(--sub,#1e232b);color:#93c0ff;border-radius:2px}
.f61 div{display:flex;flex-direction:column;min-width:0}.f61 b{font-size:15px;line-height:20px;font-weight:600;color:#f2f4f7}.f61 em{font-style:normal;font-size:12px;line-height:16px;color:var(--t3)}
.f61.ok>span{color:#86efac}.f61.ok b{color:#86efac}.f61.wn>span{color:#fca5a5}
.sv61{margin-top:16px;justify-content:center}
.no61{margin:12px 0 0;font-size:13px;color:var(--t3)}
.ld61{display:flex;flex-direction:column;gap:8px}.sk61{height:46px;background:var(--sub,#1e232b);border-radius:2px;animation:sk61 1.2s ease-in-out infinite alternate}
@keyframes sk61{from{opacity:.5}to{opacity:1}}@media (prefers-reduced-motion:reduce){.sk61{animation:none}}
@media (max-width:899px){.bl61{grid-template-columns:1fr}.ph61{aspect-ratio:4/3}}
`; document.head.appendChild(st);
})();
