// Plan a walk (8 Dec, Hayden): one button, two kinds of walk.
//   A suburb: the walk there was before, the best streets in a loop.
//   Around a home: a radius walk around one address. Pick a home Dignam just sold, a home with an open coming up,
//   or type any address, slide how far around it (100 m to 1 km), then Plan the walk. The card drop map and list
//   follow that circle, the walk takes the nearest streets first (up to 12), and a bar at the top says what the drop
//   is for, with Change and Done. Just sold comes from Dignam's own website (the sold list, newest first); open homes
//   come from the listings already in Prospect. The circle is kept on this device until Done.
(function(){
  const KEY = 'dp_dfocus', SOLD_DAYS = 90, R_DEF = 400, SHOW = 6;
  const dist = (a, b) => { const R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r,
    h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const money = v => !v ? '' : v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'm' : '$' + Math.round(v / 1e3) + 'k';
  const day = d => d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  const hm = d => d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase();
  const m2 = r => r >= 1000 ? '1 km' : r + ' m';
  try { S.dfocus = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { S.dfocus = null; }
  const save = () => { try { S.dfocus ? localStorage.setItem(KEY, JSON.stringify(S.dfocus)) : localStorage.removeItem(KEY); } catch {} };

  // ---- homes to walk around ----
  async function soldHomes(){
    if (S._dsold && Date.now() - S._dsold.at < 30 * 6e4) return S._dsold.rows;
    if (typeof DEMO !== 'undefined' && DEMO){
      const t = Date.now(), xs = (S.drops || []).filter(x => x.lat != null), c = xs.length ? xs[Math.floor(xs.length / 2)] : { lat: -34.3439, lng: 150.9124 };
      // demo: made up recent sales placed on the demo's own drop points (9 Dec, so screenshots look like a working week)
      const pick = i => xs.length ? xs[Math.floor(i * xs.length / 7)] : c;
      const rows = [['12 Ocean Street', 'Woonona', 1250000, 3], ['7 Moore Street', 'Austinmer', 1680000, 5], ['2/41 Station Street', 'Thirroul', 865000, 8],
        ['19 Park Road', 'Bulli', 1420000, 11], ['5 Raymond Road', 'Thirroul', 1395000, 16], ['33 Railway Street', 'Corrimal', null, 22]]
        .map(([addr, suburb, price, ago], i) => { const p = pick(i); return { addr, suburb, lat: p.lat, lng: p.lng, price, d: new Date(t - ago * 864e5) }; });
      S._dsold = { at: t, rows }; return rows; }
    const rows = [];
    for (let page = 1; page <= 2; page++){
      const r = await fetch(`https://www.dignam.com.au/wp-json/api/listings/all?status=sold&type=property&paged=${page}&limit=50`, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`Dignam's sold list answered ${r.status}`);
      const j = await r.json(), list = Array.isArray(j.results) ? j.results : [];
      let old = false;
      for (const x of list){
        const p = x.price || {}, sd = String(p.soldDate || '').match(/^(\d{4})(\d{2})(\d{2})$/);
        const c = (x.address || {}).coordinates || (typeof x.coordinates === 'string' ? (([lat, lng]) => ({ lat, lng }))(x.coordinates.split(',')) : x.coordinates) || {};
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
    if (typeof DEMO !== 'undefined' && DEMO){ // demo: made up open homes this week
      const xs = (S.drops || []).filter(x => x.lat != null), t = new Date(); t.setMinutes(0, 0, 0);
      return [['10 William Street', 'Towradgi', 1, 11], ['12 Arunta Drive', 'Thirroul', 1, 17], ['16b Robertson Road', 'Woonona', 3, 10], ['42 Aldridge Avenue', 'East Corrimal', 4, 13]]
        .map(([addr, suburb, days, hr], i) => { const p = xs[Math.floor((i + 0.5) * xs.length / 4)] || { lat: -34.3439, lng: 150.9124 }, d = new Date(t); d.setDate(d.getDate() + days); d.setHours(hr, i % 2 ? 30 : 0);
          return { addr, suburb, lat: p.lat, lng: p.lng, d }; }); }
    if (!(S.listings || []).length){ try { await loadLeads(); } catch {} }
    const tm = x => { const m = String(x || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; };
    const rows = [];
    for (const t of S.listings || []){ const s = t.src || {}, lat = Number(s.lat), lng = Number(s.lng);
      if (!lat || !lng || (t.status && t.status !== 'for_sale')) continue;
      const next = (s.opens || []).map(o => tm(o.from)).filter(d => d && d > Date.now() - 3 * 36e5).sort((a, b) => a - b)[0];
      if (next) rows.push({ addr: t.address || '', suburb: t.suburb || '', lat, lng, d: next }); }
    return rows.sort((a, b) => a.d - b.d); }

  // ---- Plan a walk: the choice ----
  const H = () => (S._h62 = S._h62 || []);
  const homeRow = (h, why) => { const i = H().push(h) - 1;
    return `<button class="wkr14 wh62" onclick="dropPick62(${i})"><span><b>${esc(h.addr)}</b><small>${esc(h.suburb)}${why ? ' · ' + esc(why) : ''}</small></span>${ic2('chev', 14)}</button>`; };
  window.walkTap14 = function(){ if (S.walk || S.gl16walk){ walkClear3(); walkBtn14(); return; } const box = document.getElementById('best'); if (!box) return;
    if (document.querySelector('.wkl14')){ drawBest(); return; }
    walkPanel62(S.wm62 || 'home'); };
  window.walkPanel62 = function(mode){ S.wm62 = mode; const box = document.getElementById('best'); if (!box) return;
    const seg = `<div class="seg wm62">${[['home', 'Around a home'], ['suburb', 'A suburb']].map(([v, l]) => `<button class="${mode === v ? 'on' : ''}" onclick="walkPanel62('${v}')">${l}</button>`).join('')}</div>`;
    const head = `<div class="wkh14"><b>Plan a walk</b><button onclick="drawBest()">Cancel</button></div>${seg}`;
    if (mode === 'suburb'){ const subs = walkSubs3().slice(0, 12);
      const gs = dropGroups('street'), lb = sub => gs.filter(g => g.k.split(', ').pop() === sub && g.pts && g.pts.length).slice(0, 8).reduce((t, g) => t + g.pts.length, 0);
      box.innerHTML = `<div class="wkl14">${head}
        ${subs.map(o => { const n = Math.min(8, o.n), l = lb(o.sub); return `<button class="wkr14 wh62" data-s="${esc(o.sub)}" onclick="walkGo5(this.dataset.s);drawBest()"><span><b>${esc(o.sub)}</b><small>${n} streets${l ? `, ${l} letterboxes` : ''}</small></span>${ic2('chev', 14)}</button>`; }).join('') || '<p>No streets to walk yet</p>'}</div>`;
      walkBtn14(); return; }
    S._h62 = [];
    box.innerHTML = `<div class="wkl14">${head}
      <label class="tsearch wq62">${ic2('search', 16)}<input type="search" placeholder="Type any address" autocomplete="off" oninput="walkFind62(this.value)" aria-label="Type any address"></label>
      <div id="wf62"></div><h4 class="wt62">Just sold</h4><div id="ws62"><p>Loading</p></div><h4 class="wt62">Open homes</h4><div id="wo62"><p>Loading</p></div></div>`;
    walkBtn14();
    soldHomes().then(rows => { const el = document.getElementById('ws62'); if (!el) return;
      el.innerHTML = rows.length ? rows.slice(0, S.wsAll62 ? 40 : SHOW).map(h => homeRow({ ...h, kind: 'sold' }, '')).join('') + (rows.length > SHOW && !S.wsAll62 ? `<button class="wm62more" onclick="S.wsAll62=1;walkPanel62('home')">Show ${rows.length - SHOW} more</button>` : '')
        : `<p>Nothing sold in the last ${SOLD_DAYS} days</p>`; })
      .catch(e => { const el = document.getElementById('ws62'); if (el) el.innerHTML = `<p>${esc(e.message || 'Could not load Dignam\'s sales')}</p>`; });
    openHomes().then(rows => { const el = document.getElementById('wo62'); if (!el) return;
      el.innerHTML = rows.length ? rows.slice(0, S.woAll62 ? 40 : SHOW).map(h => homeRow({ ...h, kind: 'open' }, '')).join('') + (rows.length > SHOW && !S.woAll62 ? `<button class="wm62more" onclick="S.woAll62=1;walkPanel62('home')">Show ${rows.length - SHOW} more</button>` : '')
        : '<p>No open homes coming up</p>'; }); };
  let ft;
  window.walkFind62 = function(q){ clearTimeout(ft); ft = setTimeout(async () => { const el = document.getElementById('wf62'); if (!el) return;
    if (q.trim().length < 3){ el.innerHTML = ''; return; }
    try { const r = await api('search', { q }); if (document.querySelector('.wq62 input')?.value !== q) return;
      const ps = (r.props || []).filter(p => p.id).slice(0, 6);
      el.innerHTML = ps.length ? ps.map(p => homeRow({ id: p.id, addr: p.street_address || '', suburb: p.suburb || '', kind: 'address' }, '')).join('') : '<p>No address found</p>'; }
    catch (e){ el.innerHTML = `<p>${esc(e.message)}</p>`; } }, 250); };

  // ---- how far around it ----
  window.dropPick62 = async function(i){
    const h = H()[i]; if (!h) return;
    if (h.lat == null && h.id){ try { const d = await api('area_preview', { id: h.id }); if (d.error) throw new Error(d.error); h.lat = d.lat; h.lng = d.lng; } catch (e){ return toast(e.message || 'That home has no map position yet'); } }
    const label = (h.kind === 'sold' ? 'Just sold ' : h.kind === 'open' ? 'Open home ' : 'Around ') + h.addr;
    openSheet2(label, `<div class="ar3"><div class="ar3h">${esc(h.addr)}, ${esc(h.suburb)}</div><div id="dm62" class="ar3m"></div>
      <div class="ar3c"><div class="ar3n"><b id="dn62">0</b><span>letterboxes to drop</span></div><div class="ar3d" id="dd62"></div></div>
      <input type="range" id="dr62" min="100" max="1000" step="50" value="${R_DEF}" aria-label="How far around" oninput="dropDraw62()" onchange="dropFit62()">
      <div class="ar3k"><span>100 m</span><span>1 km</span></div>
      <button class="b2 pri" id="dg62" onclick="dropMake62()">Plan the walk</button></div>`);
    $('#sheet').classList.add('wide2');
    const c = [h.lat, h.lng], pts = (S.drops || []).filter(x => x.lat != null).map(x => ({ x, m: Math.round(dist(c, [x.lat, x.lng])) })).filter(o => o.m <= 1000);
    S.d62 = { h, label, pts };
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
    const b = $('#dg62'); b.textContent = left ? `Plan the walk, ${left.toLocaleString('en-AU')} letterboxes` : inn.length ? 'All dropped in that area' : 'No letterboxes in that area'; b.disabled = !left;
    if (A.circle){ A.circle.setRadius(r); A.dots.forEach((d, i) => { const o = A.pts[i], on = o.m <= r && !isDropped(o.x); d.setStyle({ fillColor: on ? '#ffc864' : '#636b79', fillOpacity: on ? .95 : .5, radius: on ? 4.5 : 3 }); }); } };
  window.dropFit62 = function(){ const A = S.d62; if (A && A.map && A.circle) A.map.fitBounds(A.circle.getBounds(), { padding: [16, 16] }); };
  window.dropMake62 = function(){ const A = S.d62; if (!A) return; const r = +$('#dr62').value;
    S.dfocus = { lat: A.h.lat, lng: A.h.lng, r, label: A.label, addr: A.h.addr, suburb: A.h.suburb, kind: A.h.kind, at: Date.now() };
    save(); try { A.map?.remove(); } catch {} S.d62 = null; closeOv();
    try { walkClear3(); } catch {}
    S.walkSub = focusSub(); if (S.tab !== 'drops') go('drops'); else drawDrops();
    // the map needs a moment to mount before the walk is drawn on it
    let n = 0; const tryWalk = () => { if (S.gl || S.map) walk3(); else if (n++ < 20) setTimeout(tryWalk, 300); }; setTimeout(tryWalk, 600); };
  window.dropDone62 = function(){ S.dfocus = null; save(); try { walkClear3(); } catch {} drawDrops(); };
  window.dropChange62 = function(){ try { walkClear3(); } catch {} setTimeout(() => walkPanel62('home'), 0); };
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
  // picking a suburb walk leaves the circle
  window.walkGo5 = (function(o){ return function(...a){ if (S.dfocus){ S.dfocus = null; save(); drawDrops(); } return o.apply(this, a); }; })(window.walkGo5);

  // the bar at the top of Card drops while a circle is set
  window.drawDrops = (function(o){ return function(...a){ const r = o.apply(this, a); try { bar(); } catch (e){ console.warn('walk around', e); } return r; }; })(window.drawDrops);
  const barText = () => { const f = S.dfocus, rows = focusRows(), left = rows.filter(x => !isDropped(x)).length;
    return `${f.suburb} · ${m2(f.r)} around · ${left ? `${left.toLocaleString('en-AU')} of ${rows.length.toLocaleString('en-AU')} to drop` : 'All dropped'}`; };
  function bar(){ const m = $('#main'); if (!m) return; m.querySelector('.db62')?.remove();
    const f = S.dfocus; if (!f || S.tab !== 'drops' || !(S.drops || []).length) return;
    m.insertAdjacentHTML('afterbegin', `<div class="db62"><i>${ic2(f.kind === 'open' ? 'clock' : f.kind === 'sold' ? 'house' : 'pin', 18)}</i>
      <div><b>${esc(f.label)}</b><span>${esc(barText())}</span></div>
      <button onclick="dropChange62()">Change</button><button onclick="dropDone62()">Done</button></div>`);
    m.querySelectorAll(':scope > .chips').forEach(c => c.style.display = 'none'); }
  window.toggleDrop = (function(o){ return async function(...a){ const r = await o.apply(this, a); if (S.dfocus && S.tab === 'drops'){ const b = $('.db62 span'); if (b) b.textContent = barText(); } return r; }; })(window.toggleDrop);

  document.head.insertAdjacentHTML('beforeend', `<style>
  .db62{display:flex;align-items:center;gap:12px;padding:12px 14px;margin:0 0 12px;border-radius:12px;border:1px solid var(--line,#2a303a);background:var(--card,#1b1f26)}
  .db62>i{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:8px;background:rgba(91,155,255,.12);color:#5b9bff}
  .db62>div{flex:1;min-width:0}.db62 b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.db62 span{display:block;font-size:13px;color:var(--t2,#a3acb9)}
  .db62 button{flex:none;height:36px;padding:0 14px;border-radius:8px;border:1px solid var(--line,#2a303a);background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
  .wkl14 .wm62{margin:6px 4px 8px;display:flex!important;width:auto!important}.wkl14 .wm62 button{flex:1 1 0!important;white-space:nowrap;min-width:0}
  .wkl14 .wq62{display:flex!important;width:auto!important;margin:10px 4px 6px}.wkl14 .wq62 input{flex:1;min-width:0}.wt62{margin:14px 6px 2px;font-size:12px;font-weight:600;color:#858e9c}
  .wh62 span{display:flex;flex-direction:column;gap:2px;padding:8px 0;min-width:0}.wh62 b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wh62 small{font-size:13px;font-weight:400;color:#858e9c}
  .wm62more{width:100%;height:40px;border:0;background:none;color:#93c0ff;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
  #wf62 p,#ws62 p,#wo62 p{margin:6px;font-size:13px;color:#858e9c}
  @media (max-width:899px){.db62{flex-wrap:wrap}.db62>div{flex-basis:calc(100% - 48px)}.db62 button{flex:1}}
  </style>`);
})();
