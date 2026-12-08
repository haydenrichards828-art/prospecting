// Card drop around a home (8 Dec, Hayden): plan a letterbox drop around a home Dignam just sold or a home with an
// open coming up, the way "Call sheet around here" makes a radius call list.
// Card drops, Drop around a home: pick Just sold or Open homes, pick the home, slide how far around it (100 m to 1 km),
// then Make drop list. The card drop map and list then show only the letterboxes in that circle, Plan a walk walks
// the nearest streets first, and a bar at the top says what the drop is for, with Change and Show all drops.
// Just sold comes straight from Dignam's own website (the sold list, newest first). Open homes come from the listings
// already in Prospect. The circle is kept on this device until it is cleared.
(function(){
  const KEY = 'dp_dfocus', SOLD_DAYS = 90, R_DEF = 400;
  const dist = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r,
    h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const money = v => !v ? '' : v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'm' : '$' + Math.round(v / 1e3) + 'k';
  const day = d => d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  const m2 = r => r >= 1000 ? '1 km' : r + ' m';
  try { S.dfocus = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { S.dfocus = null; }
  const save = () => { try { S.dfocus ? localStorage.setItem(KEY, JSON.stringify(S.dfocus)) : localStorage.removeItem(KEY); } catch {} };

  // ---- the homes to drop around ----
  async function soldHomes(){
    if (S._dsold && Date.now() - S._dsold.at < 30 * 6e4) return S._dsold.rows;
    if (typeof DEMO !== 'undefined' && DEMO){
      const t = Date.now(), rows = [['38 The Waves', 'Thirroul', -34.31285, 150.91812, 1900000, 4], ['1/6 Harbord Street', 'Thirroul', -34.31834, 150.92395, 1145000, 12], ['78 Cawley Street', 'Bellambi', -34.37083, 150.91557, 1600000, 19]]
        .map(([addr, suburb, lat, lng, price, ago]) => ({ addr, suburb, lat, lng, price, d: new Date(t - ago * 864e5) }));
      S._dsold = { at: t, rows }; return rows; }
    const rows = [];
    for (let page = 1; page <= 2; page++){
      const r = await fetch(`https://www.dignam.com.au/wp-json/api/listings/all?status=sold&type=property&paged=${page}&limit=50`, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`Dignam's sold list answered ${r.status}`);
      const j = await r.json(), list = Array.isArray(j.results) ? j.results : [];
      let old = false;
      for (const x of list){
        const p = x.price || {}, sd = String(p.soldDate || '').match(/^(\d{4})(\d{2})(\d{2})$/), c = (x.address || {}).coordinates || (typeof x.coordinates === 'string' ? (([lat, lng]) => ({ lat, lng }))(x.coordinates.split(',')) : x.coordinates) || {};
        const d = sd ? new Date(+sd[1], +sd[2] - 1, +sd[3]) : null, lat = Number(c.lat), lng = Number(c.lng);
        if (!d) continue; if (Date.now() - d > SOLD_DAYS * 864e5){ old = true; continue; }
        if (!lat || !lng) continue;
        const a = x.address || {}, price = Number(String(p.value || '').replace(/[^\d]/g, '')) || null;
        rows.push({ addr: [a.unit ? a.unit + '/' : '', a.streetAddress || x.title || ''].join('').trim(), suburb: a.suburb || '', lat, lng, price: price && price > 50000 ? price : null, d });
      }
      if (old || list.length < 50) break;
    }
    rows.sort((a, b) => b.d - a.d);
    S._dsold = { at: Date.now(), rows }; return rows; }
  async function openHomes(){
    if (!(S.listings || []).length){ try { await loadLeads(); } catch {} }
    const tm = x => { const m = String(x || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; };
    const rows = [];
    for (const t of S.listings || []){ const s = t.src || {}, lat = Number(s.lat), lng = Number(s.lng);
      if (!lat || !lng || (t.status && t.status !== 'for_sale')) continue;
      const next = (s.opens || []).map(o => tm(o.from)).filter(d => d && d > Date.now() - 3 * 36e5).sort((a, b) => a - b)[0];
      if (!next) continue;
      rows.push({ addr: t.address || '', suburb: t.suburb || '', lat, lng, d: next, price: t.price_text || '' }); }
    return rows.sort((a, b) => a.d - b.d); }

  // ---- step 1: pick the home ----
  window.dropAround62 = async function(kind){
    kind = kind || S.dk62 || 'sold'; S.dk62 = kind;
    const tabs = `<div class="seg dk62">${[['sold', 'Just sold'], ['open', 'Open homes']].map(([v, l]) => `<button class="${kind === v ? 'on' : ''}" onclick="dropAround62('${v}')">${l}</button>`).join('')}</div>`;
    openSheet2('Drop around a home', `${tabs}<div class="dl62" id="dl62"><div class="empty" style="padding:28px 0">Loading</div></div>`);
    let rows; try { rows = kind === 'sold' ? await soldHomes() : await openHomes(); }
    catch (e){ const el = $('#dl62'); if (el) el.innerHTML = `<div class="empty" style="padding:28px 0">${esc(e.message || 'Could not load the homes')}</div>`; return; }
    S._dl62 = rows; const el = $('#dl62'); if (!el || S.dk62 !== kind) return;
    if (!rows.length){ el.innerHTML = `<div class="empty" style="padding:28px 0">${kind === 'sold' ? `Dignam hasn't sold a home in the last ${SOLD_DAYS} days` : 'No open homes coming up'}</div>`; return; }
    el.innerHTML = rows.map((h, i) => { const when = kind === 'sold' ? `Sold ${day(h.d)}${h.price ? ' · ' + money(h.price) : ''}`
      : `Open ${day(h.d)}, ${h.d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase()}`;
      return `<button class="dh62" onclick="dropPick62(${i})"><b>${esc(h.addr)}</b><span>${esc(h.suburb)} · ${esc(when)}</span><i>${ic2('chev', 16)}</i></button>`; }).join('');
  };

  // ---- step 2: how far around it ----
  window.dropPick62 = async function(i, r){
    const h = (S._dl62 || [])[i]; if (!h) return;
    const kind = S.dk62, label = (kind === 'sold' ? 'Just sold ' : 'Open home ') + h.addr;
    openSheet2(label, `<div class="ar3"><div class="ar3h dp62"><span>${esc(h.addr)}, ${esc(h.suburb)}</span><button onclick="dropAround62()">${ic2('back', 14)}Pick another</button></div><div id="dm62" class="ar3m"></div>
      <div class="ar3c"><div class="ar3n"><b id="dn62">0</b><span>letterboxes to drop</span></div><div class="ar3d" id="dd62"></div></div>
      <input type="range" id="dr62" min="100" max="1000" step="50" value="${r || R_DEF}" aria-label="How far around" oninput="dropDraw62()" onchange="dropFit62()">
      <div class="ar3k"><span>100 m</span><span>1 km</span></div>
      <button class="b2 pri" id="dg62" onclick="dropMake62()">Make drop list</button></div>`);
    $('#sheet').classList.add('wide2');
    const c = [h.lat, h.lng], pts = (S.drops || []).filter(x => x.lat != null).map(x => ({ x, m: Math.round(dist(c, [x.lat, x.lng])) })).filter(o => o.m <= 1000);
    S.d62 = { h, kind, label, pts };
    if (!(S.drops || []).length) $('#dd62').innerHTML = '<span>Open Card drops once first so the addresses are on this device</span>';
    try { await loadLeaflet(); } catch {}
    if (window.L && $('#dm62')){
      const m = L.map('dm62', { zoomControl: false, attributionControl: true, preferCanvas: true }).setView(c, 16);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      S.d62.map = m;
      S.d62.dots = pts.map(o => L.circleMarker([o.x.lat, o.x.lng], { radius: 4, weight: 0, fillOpacity: .9 }).addTo(m));
      S.d62.circle = L.circle(c, { radius: +$('#dr62').value, color: '#5b9bff', weight: 2, fillColor: '#2563eb', fillOpacity: .1 }).addTo(m);
      L.marker(c, { icon: L.divIcon({ className: 'ar3pin', html: ic2('house', 16), iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(m);
      [60, 300].forEach(t => setTimeout(() => { try { m.invalidateSize(); dropFit62(); } catch {} }, t));
    } else if ($('#dm62')) $('#dm62').innerHTML = '<div class="empty" style="padding:40px 0">The map couldn\'t load. The count below still works.</div>';
    dropDraw62();
  };
  window.dropDraw62 = function(){ const A = S.d62; if (!A) return; const r = +$('#dr62').value;
    const inn = A.pts.filter(o => o.m <= r), left = inn.filter(o => !isDropped(o.x)).length;
    $('#dn62').textContent = left.toLocaleString('en-AU');
    $('#dd62').innerHTML = `<b>${m2(r)}</b><span>${inn.length - left ? `${(inn.length - left).toLocaleString('en-AU')} already dropped` : `about ${Math.max(1, Math.round(r / 80))} blocks each way`}</span>`;
    const b = $('#dg62'); b.textContent = left ? `Make drop list of ${left.toLocaleString('en-AU')}` : inn.length ? 'All dropped in that area' : 'No letterboxes in that area'; b.disabled = !left;
    if (A.circle){ A.circle.setRadius(r); A.dots.forEach((d, i) => { const o = A.pts[i], on = o.m <= r && !isDropped(o.x); d.setStyle({ fillColor: on ? '#ffc864' : '#636b79', fillOpacity: on ? .95 : .5, radius: on ? 4.5 : 3 }); }); } };
  window.dropFit62 = function(){ const A = S.d62; if (A && A.map && A.circle) A.map.fitBounds(A.circle.getBounds(), { padding: [16, 16] }); };
  window.dropMake62 = function(){ const A = S.d62; if (!A) return; const r = +$('#dr62').value;
    S.dfocus = { lat: A.h.lat, lng: A.h.lng, r, label: A.label, addr: A.h.addr, suburb: A.h.suburb, kind: A.kind, at: Date.now() };
    save(); try { A.map?.remove(); } catch {} S.d62 = null; closeOv();
    S.walkSub = focusSub(); if (S.tab !== 'drops') go('drops'); else drawDrops();
    focusMap(); toast(`${focusRows().filter(x => !isDropped(x)).length} letterboxes around ${A.h.addr}`); };
  window.dropClear62 = function(){ S.dfocus = null; save(); try { walkClear3(); } catch {} drawDrops(); };
  window.closeOv = (function(o){ return function(){ if (S.d62){ try { S.d62.map?.remove(); } catch {} S.d62 = null; } return o.apply(this, arguments); }; })(window.closeOv);

  // ---- the card drop screen follows the circle while one is set ----
  const focusSub = () => S.dfocus ? 'around ' + S.dfocus.addr : null;
  function focusRows(){ const f = S.dfocus; if (!f) return []; const c = [f.lat, f.lng];
    return (S.drops || []).filter(x => x.lat != null && dist(c, [x.lat, x.lng]) <= f.r); }
  const realRows = window.dropRows;
  window.dropRows = function(){ return S.dfocus ? focusRows() : realRows.apply(this, arguments); };
  // the walk planners take streets from here: inside the circle, nearest street first, every street with a letterbox left
  const realGroups = window.dropGroups;
  window.dropGroups = function(by){ if (!S.dfocus || by === 'suburb') return realGroups.apply(this, arguments);
    const f = S.dfocus, c = [f.lat, f.lng], sub = focusSub(), g = new Map();
    for (const x of focusRows()){ if (isDropped(x)) continue; const k = `${x.street || 'Unknown'}, ${sub}`, o = g.get(k) || { k, n: 0, total: 0, ids: [], pts: [], near: 1e9 };
      o.n++; o.total += Number(x.score) || 0; o.ids.push(x.id); o.pts.push([x.lat, x.lng]); o.near = Math.min(o.near, dist(c, [x.lat, x.lng])); g.set(k, o); }
    return [...g.values()].map(o => ({ ...o, avg: o.total / o.n })).sort((a, b) => a.near - b.near); };
  window.walkSubs3 = (function(o){ return function(){ return S.dfocus ? [{ sub: focusSub(), best: 1, n: 2 }] : o.apply(this, arguments); }; })(window.walkSubs3);
  window.walk3 = (function(o){ return async function(...a){ if (S.dfocus) S.walkSub = focusSub(); return o.apply(this, a); }; })(window.walk3);
  function focusMap(){ const f = S.dfocus; if (!f) return; const dLa = f.r / 111320, dLo = f.r / (111320 * Math.cos(f.lat * Math.PI / 180));
    const go = () => { try { if (S.gl) S.gl.fitBounds([[f.lng - dLo, f.lat - dLa], [f.lng + dLo, f.lat + dLa]], { padding: 30, duration: 600 });
      else if (S.map && window.L) S.map.fitBounds([[f.lat - dLa, f.lng - dLo], [f.lat + dLa, f.lng + dLo]], { padding: [20, 20] }); } catch {} };
    [400, 1200, 2500].forEach(t => setTimeout(go, t)); }

  // the bar at the top of Card drops, and the button that starts it
  window.drawDrops = (function(o){ return function(...a){ const r = o.apply(this, a); try { bar(); } catch (e){ console.warn('drop around', e); } return r; }; })(window.drawDrops);
  function bar(){ const m = $('#main'); if (!m || S.tab !== 'drops' || !(S.drops || []).length) return;
    m.querySelector('.db62')?.remove(); document.querySelectorAll('.dab62,.dabw62').forEach(e => e.remove());
    const f = S.dfocus;
    if (!f){ // in the page header beside Map and List (the old in page toolbar is hidden)
      // on a phone the Map and List switch is not in the header, so it goes above the street list instead
      const btn = `<button class="dab62" onclick="dropAround62()">${ic2('pin', 16)}Drop around a home</button>`;
      const vw = [...document.querySelectorAll('header .dvw5')].find(e => e.offsetParent), side = m.querySelector('.dside'), lst = m.querySelector('.dl16');
      if (vw) vw.insertAdjacentHTML('afterend', btn);
      else if (side) side.insertAdjacentHTML('afterbegin', `<div class="dabw62">${btn}</div>`);
      else if (lst) lst.insertAdjacentHTML('beforebegin', `<div class="dabw62">${btn}</div>`);
      return; }
    const rows = focusRows(), left = rows.filter(x => !isDropped(x)).length;
    m.insertAdjacentHTML('afterbegin', `<div class="db62"><i>${ic2(f.kind === 'sold' ? 'house' : 'clock', 18)}</i>
      <div><b>${esc(f.label)}</b><span>${esc(f.suburb)} · ${m2(f.r)} around · ${left ? `${left.toLocaleString('en-AU')} of ${rows.length.toLocaleString('en-AU')} to drop` : 'All dropped'}</span></div>
      <button onclick="walk3()">${ic2('pin', 16)}Plan the walk</button><button onclick="dropAround62('${f.kind}')">Change</button><button onclick="dropClear62()">Show all drops</button></div>`);
    m.querySelectorAll(':scope > .chips').forEach(c => c.style.display = 'none'); }
  // ticking letterboxes updates the count in the bar
  window.toggleDrop = (function(o){ return async function(...a){ const r = await o.apply(this, a); if (S.dfocus && S.tab === 'drops'){ try { const b = $('.db62 span'); if (b){ const rows = focusRows(), left = rows.filter(x => !isDropped(x)).length; b.textContent = `${S.dfocus.suburb} · ${m2(S.dfocus.r)} around · ${left ? `${left.toLocaleString('en-AU')} of ${rows.length.toLocaleString('en-AU')} to drop` : 'All dropped'}`; } } catch {} } return r; }; })(window.toggleDrop);
  if (S.dfocus) focusMap();
  // the header button only belongs on Card drops
  window.render = (function(o){ return function(...a){ document.querySelectorAll('.dab62').forEach(e => e.remove()); return o.apply(this, a); }; })(window.render);

  document.head.insertAdjacentHTML('beforeend', `<style>
  .dab62{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--line,#2a303a);background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer;margin-left:12px;white-space:nowrap}
  .dab62:hover{background:rgba(255,255,255,.04)}
  .dabw62{padding:12px 12px 0}.dabw62 .dab62{width:100%;justify-content:center;height:44px;margin:0}
  .db62{display:flex;align-items:center;gap:12px;padding:12px 14px;margin:0 0 12px;border-radius:12px;border:1px solid var(--line,#2a303a);background:var(--card,#1b1f26)}
  .db62>i{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:8px;background:rgba(91,155,255,.12);color:#5b9bff}
  .db62>div{flex:1;min-width:0}.db62 b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.db62 span{display:block;font-size:13px;color:var(--t2,#a3acb9)}
  .db62 button{flex:none;height:36px;padding:0 12px;border-radius:8px;border:1px solid var(--line,#2a303a);background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .db62 button:first-of-type{background:#2563eb;border-color:#2563eb;color:#fff}
  .dp62{display:flex;align-items:center;justify-content:space-between;gap:12px}.dp62 button{display:inline-flex;align-items:center;gap:4px;border:0;background:transparent;color:#5b9bff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:4px 0}
  .dk62{margin:0 0 12px}.dl62{display:flex;flex-direction:column;max-height:min(60vh,520px);overflow-y:auto;margin:0 -4px}
  .dh62{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;align-items:center;column-gap:8px;text-align:left;padding:12px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;cursor:pointer}
  .dh62:hover{background:rgba(255,255,255,.04)}.dh62 b{font-size:15px}.dh62 span{grid-row:2;font-size:13px;color:var(--t2,#a3acb9)}.dh62 i{grid-row:1/3;grid-column:2;color:var(--t2,#a3acb9)}
  @media (max-width:899px){.db62{flex-wrap:wrap}.db62>div{flex-basis:calc(100% - 48px)}.db62 button{flex:1}.dab62{margin-left:8px;padding:0 10px}}
  </style>`);
})();
