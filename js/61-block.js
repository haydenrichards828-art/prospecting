// ---------- The block (7 Dec) ----------
// Tapping the aerial photo on the call screen used to open the same photo bigger with Street View and Copy address.
// It now answers the questions worth having before you call: how big is the block, what is it zoned, could it be split,
// how tall can you build, and how long they have owned it. Lot lines are drawn over the photo with their block outlined,
// with three zoom levels. Everything comes from the NSW government's own public map services, looked up when you open it:
//   lot and its shape: NSW Spatial Services cadastre;  zoning, minimum lot size, height, floor space: NSW Planning.
// "Could split" is a rough guide only (land area against the minimum lot size), said as such on the screen.
(function(){
  // lots come from the NSW land parcel service (answers in about a tenth of a second; the older cadastre server was timing out)
  const CAD = 'https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Land_Parcel_Property_Theme/FeatureServer';
  const LOT = CAD + '/8';
  const EPI = 'https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer';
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

  // each lookup is tried twice: the government servers sometimes drop a request
  async function q(url){ for (let i = 0; ; i++){ try { const r = await fetch(url, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); const j = await r.json(); if (j && j.error) throw new Error('service'); return j; } catch (e) { if (i) throw e; } } }
  async function look(r, early){ const k = r.property_id; if (cache[k]) return cache[k];
    const at = (lo, la) => `geometry=${lo.toFixed(6)},${la.toFixed(6)}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&f=json`;
    const p = at(+r.lng, +r.lat), LF = '&returnGeometry=true&outSR=4326&outFields=lotidstring,lotnumber,planlabel';
    const one = (id, pc) => q(`${EPI}/${id}/query?${pc}&returnGeometry=false&outFields=LAY_CLASS,SYM_CODE`).then(j => (j.features || [])[0]?.attributes || null).catch(() => undefined);
    // the lot and the planning rules are asked for at the same time
    const lotP = q(`${LOT}/query?${p}&distance=0.5&units=esriSRUnit_Meter${LF}`).then(j => (j.features || []).filter(x => x.geometry).sort((a, b) => area(a.geometry.rings) - area(b.geometry.rings))[0] || null).catch(() => null)
      // the pin can sit on a boundary or the road: then the smallest lot within 12 m (given 6 seconds at most)
      .then(f => f || Promise.race([q(`${LOT}/query?${p}&distance=12&units=esriSRUnit_Meter${LF}`)
          .then(j => (j.features || []).filter(x => x.geometry).sort((a, b) => area(a.geometry.rings) - area(b.geometry.rings))[0] || null).catch(() => null),
        new Promise(ok => setTimeout(() => ok(null), 6000))]))
    // whatever arrives first is shown first: the NSW lot server can be slow, the planning one usually is not
    const part = { lot: null, m2: null, lotWait: 1, pending: 1 }, show = () => { if (early) try { early({ ...part }); } catch {} };
    lotP.then(lot => { part.lot = lot; part.m2 = lot && lot.geometry ? Math.round(area(lot.geometry.rings)) : null; part.lotWait = 0; show(); });
    const planAt = pc => Promise.all([one(2, pc), one(4, pc), one(5, pc), one(1, pc)]);
    const planP = planAt(p).then(pl => { [part.zone, part.minLot, part.height, part.fsr] = pl; part.pending = 0; show(); return pl; });
    let [lot, plan] = await Promise.all([lotP, planP]);
    // nothing at the pin (it sat on the road): read the rules at the middle of the lot instead
    if (lot && lot.geometry && !plan[0]){ const ring = lot.geometry.rings[0]; plan = await planAt(at(ring.reduce((s2, v) => s2 + v[0], 0) / ring.length, ring.reduce((s2, v) => s2 + v[1], 0) / ring.length)); }
    const [zone, minLot, height, fsr] = plan;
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
    return `${d.lotWait ? row('land', 'Land size', 'Finding the block…') : row('land', 'Land size' + (lotTxt(d.lot) ? ' · ' + lotTxt(d.lot) : ''), d.m2 ? d.m2.toLocaleString('en-AU') + ' m²' : '')}
      ${row('house', 'Zoning', z)}
      ${sp ? row(sp.ok ? 'check' : 'x', 'Subdivision, rough guide only', sp.txt, sp.ok ? 'ok' : '') : row('land', 'Minimum lot size', d.minLot && d.minLot.LAY_CLASS ? d.minLot.LAY_CLASS + ' m²' : '')}
      ${row('chart', 'Height limit', d.height && d.height.LAY_CLASS ? String(d.height.LAY_CLASS).replace(/-[\d.]+$/, '') + ' m' : '')}
      ${row('chart', 'Floor space ratio', d.fsr && d.fsr.LAY_CLASS ? String(d.fsr.LAY_CLASS).replace(/-[\d.]+$/, '') + ':1' : '')}
      ${row('cal', 'Owned', r.last_sale_date ? `${y} year${y === 1 ? '' : 's'}, bought ${String(r.last_sale_date).slice(0, 4)}${r.last_sale_price ? ' for ' + price2(r.last_sale_price) : ''}` : '')}
      ${r.fire_zone ? row('fire', 'Bushfire', r.fire_zone === 'Vegetation Buffer' ? 'Bushfire prone, bush edge' : 'Bushfire prone, in bushland', 'wn') : ''}
      ${r.flood_zone ? row('drop', 'Flood', 'Flood planning area', 'wn') : ''}
      ${d.pending ? '<div class="sk61"></div><div class="sk61"></div><div class="sk61"></div>' : ''}
      ${!d.pending && !d.lotWait && !d.lot && !d.zone ? `<p class="no61">The NSW map services did not answer. Try again in a minute.</p>` : ''}`; }

  // ---- the map: scroll or pinch to zoom, drag to move, double click to zoom in. Lot lines always on. ----
  // Built from plain images (the NSW photo and lot lines for exactly what is on screen) moved with CSS while you zoom,
  // then fetched sharp for the new view when you stop, so it stays smooth on computers without a graphics chip.
  const R = 20037508.342789244, mx = lo => lo * R / 180, my = la => Math.log(Math.tan((90 + la) * Math.PI / 360)) * R / Math.PI;
  const ux = x => x / R * 180, uy = y => Math.atan(Math.exp(y / R * Math.PI)) * 360 / Math.PI - 90;
  let mp = null;   // { el, w, h, v:{x,y,res}, shown:{x,y,res}, timer }
  // the photo comes from the NSW photo tiles (fast, cached), the lot lines from one image of the view (not cached there)
  const TL = 'https://maps.six.nsw.gov.au/arcgis/rest/services/public/NSW_Imagery/MapServer/tile/', ESRI61 = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/', Z0 = 156543.03392804097;
  // a blurry quarter-size set goes down first (a few tiles, there in a blink), the sharp set loads over it
  function tiles(v, w, h, back){ const d = Math.min(2, devicePixelRatio || 1), zs = Math.max(10, Math.min(20, Math.ceil(Math.log2(Z0 / (v.res / d))))), z = back ? Math.max(10, zs - 2) : zs, rz = Z0 / 2 ** z, sz = 256 * rz;
    const x0 = v.x - v.res * w / 2, x1 = v.x + v.res * w / 2, y0 = v.y - v.res * h / 2, y1 = v.y + v.res * h / 2, out = [];
    for (let tx = Math.floor((x0 + R) / sz); tx <= Math.floor((x1 + R) / sz); tx++) for (let ty = Math.floor((R - y1) / sz); ty <= Math.floor((R - y0) / sz); ty++){
      const left = ((-R + tx * sz) - v.x) / v.res + w / 2, top = (v.y - (R - ty * sz)) / v.res + h / 2, s2 = sz / v.res;
      out.push(`<img class="${back ? 'b61' : 't61'}" src="${TL}${z}/${ty}/${tx}" alt="" style="left:${left.toFixed(1)}px;top:${top.toFixed(1)}px;width:${(s2 + 0.6).toFixed(1)}px;height:${(s2 + 0.6).toFixed(1)}px" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${ESRI61}${z}/${ty}/${tx}'}else this.style.visibility='hidden'">`); }
    return out.join(''); }
  const lotUrl = (v, w, h) => `${CAD}/export?bbox=${(v.x - v.res * w / 2).toFixed(1)},${(v.y - v.res * h / 2).toFixed(1)},${(v.x + v.res * w / 2).toFixed(1)},${(v.y + v.res * h / 2).toFixed(1)}&bboxSR=3857&imageSR=3857&size=${w},${h}&layers=show:9&format=png32&transparent=true&f=image`;
  // every lot line in view, drawn from the parcel service (kept per area so moving back is instant)
  const near = {};
  function lotLines(v, w, h){ if (v.res > 1.6) return ''; const k = `${Math.round(v.x / 400)}:${Math.round(v.y / 400)}`, got = near[k];
    if (!got){ near[k] = 'wait'; const x0 = v.x - 600, x1 = v.x + 600, y0 = v.y - 600, y1 = v.y + 600;
      q(`${LOT}/query?geometry=${x0.toFixed(0)},${y0.toFixed(0)},${x1.toFixed(0)},${y1.toFixed(0)}&geometryType=esriGeometryEnvelope&inSR=3857&spatialRel=esriSpatialRelIntersects&returnGeometry=true&outSR=3857&outFields=objectid&geometryPrecision=1&maxAllowableOffset=0.3&resultRecordCount=2000&f=json`)
        .then(j => { near[k] = (j.features || []).map(f => f.geometry && f.geometry.rings).filter(Boolean); if (mp) refresh(); }).catch(() => { delete near[k]; });
      return ''; }
    if (got === 'wait') return '';
    const px = x => (x - v.x) / v.res + w / 2, py = y => (v.y - y) / v.res + h / 2;
    // 11 Dec: every lot shows its land size once zoomed in enough to read it
    const k2 = Math.cos(uy(v.y) * Math.PI / 180) ** 2, labels = v.res > 0.45 ? '' : got.map(rings => { const r0 = rings[0]; let a = 0, cx = 0, cy = 0;
        for (let i = 0, n = r0.length - 1; i < n; i++){ const [x1, y1] = r0[i], [x2, y2] = r0[i + 1], c = x1 * y2 - x2 * y1; a += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c; }
        if (!a) return ''; cx /= 3 * a; cy /= 3 * a; const m2 = Math.round(Math.abs(a / 2) * k2), X = px(cx), Y = py(cy);
        if (m2 < 60 || X < 0 || Y < 0 || X > w || Y > h) return '';
        return `<text x="${X.toFixed(1)}" y="${Y.toFixed(1)}">${m2.toLocaleString()} m²</text>`; }).join('');
    return `<path d="${got.map(rings => rings.map(ring => 'M' + ring.map(([x, y]) => px(x).toFixed(1) + ' ' + py(y).toFixed(1)).join('L') + 'Z').join('')).join('')}"/>${labels}`; }
  function outline(v, w, h){ const d = cur && (cache[cur.property_id] || cur._d61); if (!d || !d.lot || !d.lot.geometry) return '';
    return d.lot.geometry.rings.map(ring => `<polygon points="${ring.map(([lo, la]) => ((mx(lo) - v.x) / v.res + w / 2).toFixed(1) + ',' + ((v.y - my(la)) / v.res + h / 2).toFixed(1)).join(' ')}"/>`).join(''); }
  function layer(v){ const { w, h } = mp, L = document.createElement('div'); L.className = 'ly61';
    L.innerHTML = `${tiles(v, w, h, 1)}${tiles(v, w, h)}<svg class="ln61" viewBox="0 0 ${w} ${h}" aria-hidden="true">${lotLines(v, w, h)}</svg><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${outline(v, w, h)}</svg>`;
    L._v = { ...v }; return L; }
  function place(){ if (!mp) return; const v = mp.v; mp.el.querySelectorAll('.ly61').forEach(L => { const s2 = L._v.res / v.res, tx = (L._v.x - v.x) / v.res, ty = (v.y - L._v.y) / v.res;
    L.style.transform = `translate(${tx}px,${ty}px) scale(${s2})`; }); }
  // after you stop moving: draw the new view on top; the old one stays underneath until the new photo tiles are in
  function refresh(){ if (!mp) return; clearTimeout(mp.timer); mp.timer = setTimeout(() => { const L = layer(mp.v), st = mp.el.querySelector('.st61'); st.append(L); place();
    const ims = [...L.querySelectorAll('img.t61')]; let left = ims.length;
    const tidy = () => { [...st.querySelectorAll('.ly61')].forEach(x => { if (x !== L && x.parentNode) x.remove(); }); };
    if (!left) return tidy(); ims.forEach(im => { const one = () => { if (--left === 0) tidy(); }; if (im.complete) one(); else { im.addEventListener('load', one); im.addEventListener('error', one); } });
    setTimeout(tidy, 6000); }, 160); }
  function zoomAt(px, py, f){ const v = mp.v, nr = Math.min(6, Math.max(0.04, v.res / f)), ox = px - mp.w / 2, oy = py - mp.h / 2;
    const gx = v.x + ox * v.res, gy = v.y - oy * v.res; v.res = nr; v.x = gx - ox * nr; v.y = gy + oy * nr; place(); refresh(); }
  function fitLot(){ const d = cur && (cache[cur.property_id] || cur._d61); if (!mp || !d || !d.lot || !d.lot.geometry) return false;
    const pts = d.lot.geometry.rings.flat(), xs = pts.map(p2 => mx(p2[0])), ys = pts.map(p2 => my(p2[1]));
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    mp.v = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, res: Math.min(6, Math.max(0.06, Math.max((x1 - x0) / (mp.w * 0.42), (y1 - y0) / (mp.h * 0.42)))) };
    mp.el.querySelectorAll('.ly61').forEach(x => x.remove()); const L = layer(mp.v); mp.el.querySelector('.st61').append(L); place(); return true; }
  function mapInit(r){ const el = document.getElementById('mp61'); if (!el) return; const bx = el.getBoundingClientRect();
    mp = { el, w: Math.round(bx.width), h: Math.round(bx.height), v: { x: mx(+r.lng), y: my(+r.lat), res: 90 / Math.max(300, bx.width) } };
    el.querySelector('.st61').append(layer(mp.v)); place();
    el.addEventListener('wheel', e => { if (el.classList.contains('svm61')) return; e.preventDefault(); const b2 = el.getBoundingClientRect(); zoomAt(e.clientX - b2.left, e.clientY - b2.top, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0022))); }, { passive: false });
    el.addEventListener('dblclick', e => { if (el.classList.contains('svm61')) return; const b2 = el.getBoundingClientRect(); zoomAt(e.clientX - b2.left, e.clientY - b2.top, 2); });
    const pts = new Map(); let pinch = 0;
    el.addEventListener('pointerdown', e => { if (el.classList.contains('svm61')) return; el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); el.classList.add('drag'); });
    el.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const [px, py] = pts.get(e.pointerId), b2 = el.getBoundingClientRect();
      if (pts.size === 1){ mp.v.x -= (e.clientX - px) * mp.v.res; mp.v.y += (e.clientY - py) * mp.v.res; pts.set(e.pointerId, [e.clientX, e.clientY]); place(); refresh(); return; }
      pts.set(e.pointerId, [e.clientX, e.clientY]); const [a3, b3] = [...pts.values()], dd = Math.hypot(a3[0] - b3[0], a3[1] - b3[1]);
      if (pinch) zoomAt((a3[0] + b3[0]) / 2 - b2.left, (a3[1] + b3[1]) / 2 - b2.top, dd / pinch); pinch = dd; });
    const up = e => { pts.delete(e.pointerId); pinch = 0; if (!pts.size) el.classList.remove('drag'); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    if ((cache[r.property_id] || r._d61) && fitLot()) r._fit61 = 1; }

  let cur = null;
  window.paint61 = function(){ const r = cur; if (!r) return; const fc = document.getElementById('fc61'); if (!fc) return; const d = cache[r.property_id] || (r._d61);
    fc.innerHTML = `${facts(r, d)}<a class="b2 sv61" href="${svUrl(r)}" target="_blank" rel="noopener" aria-label="Open in Google Maps" title="Google Maps">${ic2('ext', 18)}</a>`; };
  // HAY-58: the street photo shows first when Google has one; Street | Block switches in place, Google Maps is the only way out
  window.mode61 = function(st){ const ph = document.getElementById('mp61'); if (!ph) return; ph.classList.toggle('svm61', !!st);
    ph.querySelectorAll('.sw61 button').forEach((b, i) => { const on = (i === 0) === !!st; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  const street61 = r => { if (typeof svGet !== 'function') return; Promise.resolve(svGet(r.property_id, 'big')).then(p => { const ph = document.getElementById('mp61'); if (!p || cur !== r || !ph) return;
    ph.insertAdjacentHTML('beforeend', `<img class="si61" src="${p.url}" alt="Street photo of ${esc(r.street_address || 'the house')}"><span class="credit sc61">Google${p.date ? ' · ' + esc(p.date.replace(/^(\d{4})-(\d{2})$/, (m, y, mo) => MONS[+mo - 1] + ' ' + y)) : ''}</span><div class="sw61" role="group" aria-label="Photo"><button onclick="mode61(1)">Street</button><button onclick="mode61(0)">Block</button></div>`);
    ph.querySelector('.sw61').addEventListener('pointerdown', e => e.stopPropagation()); mode61(1); }).catch(() => {}); };

  window.bigPhoto = function(id){ const r = queue().find(x => x.property_id === id); if (!r) return; cur = r; mp = null;
    if (r.lat == null || r.lng == null){ openSheet2(esc(r.street_address || 'House'), `<p class="note">No map position for this home yet.</p><a class="b2 pri" href="${svUrl(r)}" target="_blank" rel="noopener">${ic2('ext', 16)}Google Maps</a>`); return; }
    openSheet2(esc([r.street_address, r.suburb].filter(Boolean).join(', ') || 'House'), `<div class="bl61" id="bl61"><div class="ph61" id="mp61" role="img" aria-label="Aerial photo with lot lines. Scroll or pinch to zoom, drag to move."><div class="st61"></div><span class="credit">Imagery and lots © NSW Spatial Services · Planning © NSW DPHI</span></div><div class="fc61" id="fc61"></div></div>`);
    $('#sheet').classList.add('wide2', 'wide61'); paint61(); setTimeout(() => mapInit(r), 0); street61(r);
    const early = d => { if (cur !== r) return; r._d61 = d; paint61(); if (d.lot && !r._fit61 && fitLot()) r._fit61 = 1; else if (d.lot) refresh(); };
    look(r, early).then(d => { if (cur !== r) return; r._d61 = d; paint61(); if (d.lot && !r._fit61 && fitLot()) r._fit61 = 1; }).catch(() => {}); };

  if (document.getElementById('css61')) return;
  const st = document.createElement('style'); st.id = 'css61'; st.textContent = `
#sheet.wide61{width:min(1440px,96vw)!important;max-width:none!important;max-height:94vh!important}
#sheet.wide61 .sb2{max-height:none!important}
.bl61{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:20px;align-items:stretch}
.ph61{position:relative;min-height:460px;height:calc(94vh - 120px);background:var(--sub,#1e232b);overflow:hidden;border-radius:2px;touch-action:none;cursor:grab;user-select:none}
.ph61.drag{cursor:grabbing}.st61{position:absolute;inset:0}
.ly61{position:absolute;inset:0;transform-origin:50% 50%}
.ly61 img,.ly61 svg{position:absolute;pointer-events:none;-webkit-user-drag:none}.ly61 .ln61,.ly61 svg{inset:0;width:100%;height:100%}.ly61 .t61,.ly61 .b61{max-width:none}
.ly61 .ln61 path{fill:none;stroke:#facc15;stroke-opacity:.75;stroke-width:1;vector-effect:non-scaling-stroke}
.ly61 .ln61 text{fill:#fff;font:600 11px/1 system-ui,sans-serif;text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:rgba(0,0,0,.75);stroke-width:3px}
.ly61 svg polygon{fill:rgba(37,99,235,.18);stroke:#93c0ff;stroke-width:4;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.ph61 .credit{position:absolute;right:6px;bottom:4px;z-index:3;font-size:12px;color:#fff;opacity:.8;text-shadow:0 1px 2px #000}
.fc61{display:flex;flex-direction:column}
.f61{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line2,#232831)}
.f61>span{flex:none;width:32px;height:32px;display:grid;place-items:center;background:var(--sub,#1e232b);color:#93c0ff;border-radius:2px}
.f61 div{display:flex;flex-direction:column;min-width:0}.f61 b{font-size:15px;line-height:20px;font-weight:600;color:#f2f4f7}.f61 em{font-style:normal;font-size:12px;line-height:16px;color:var(--t3)}
.f61.ok>span{color:#7ee2a8}.f61.ok b{color:#7ee2a8}.f61.wn>span{color:#fca5a5}
.sv61{margin-top:16px;justify-content:center}
.si61{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:2;display:none;pointer-events:none}
.ph61.svm61 .si61{display:block}.ph61.svm61{cursor:default}.ph61 .sc61{display:none}.ph61.svm61 .sc61{display:block}.ph61.svm61 .credit:not(.sc61){display:none}
.sw61{position:absolute;left:8px;top:8px;z-index:4;display:flex;gap:2px}
.sw61 button{height:36px;min-width:72px;padding:0 12px;border:0;border-radius:0;background:color-mix(in srgb,var(--base,#171b21) 92%,transparent);color:#c9d1db;font-family:inherit;font-size:12px;font-weight:700;line-height:1;cursor:pointer}
.sw61 button:first-child{border-radius:2px}.sw61 button:last-child{border-radius:2px}.sw61 button.on{background:#1e3a5f;color:#93c0ff}
.no61{margin:12px 0 0;font-size:13px;color:var(--t3)}
.ld61{display:flex;flex-direction:column;gap:8px}.sk61{height:46px;margin-top:8px;background:var(--sub,#1e232b);border-radius:2px;animation:sk61 1.2s ease-in-out infinite alternate}
@media (prefers-reduced-motion:reduce){.ly61{transition:none}}
@keyframes sk61{from{opacity:.5}to{opacity:1}}@media (prefers-reduced-motion:reduce){.sk61{animation:none}}
@media (max-width:899px){.bl61{grid-template-columns:1fr}.ph61{height:auto;min-height:0;aspect-ratio:4/3}}
`; document.head.appendChild(st);
})();
