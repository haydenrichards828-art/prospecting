// ---------- Property page (7 Dec) ----------
// Tapping a home under Leads, Properties opens a full screen instead of a pop up.
// Left, the home, laid out the way Domain and Dignam do it: a wide photo, the price large, beds, baths, parking and land
// as an icon row, the type and days on market, then the headline and description (Read more for long ones),
// Specifications in two columns and the agents. Right, the work: who to call. A small switch (In their area, Other areas),
// each person with why they match (budget, beds, suburbs), call, text and remove, and the text message they will get.
// Back (or Escape) returns to the list.
(function(){
  const days = t => t.first_seen ? Math.max(0, Math.floor((Date.now() - new Date(t.first_seen)) / 864e5)) : null;
  const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  // why this person matches, in a few words: budget, beds, where
  function why(l){ const b = l.buy || {};
    const sub = (b.suburbs || []).slice(0, 2).join(', ') + ((b.suburbs || []).length > 2 ? ` +${b.suburbs.length - 2}` : '');
    return [b.max ? 'Up to ' + money(b.max) : b.min ? 'From ' + money(b.min) : '', b.beds ? b.beds + '+ bed' : '', sub].filter(Boolean).join(' · '); }

  function person(x, t){ const l = x.l, w = why(l), chk = x.m.unknown && x.m.unknown.length ? 'Check ' + x.m.unknown.join(', ') : '';
    return `<div class="p58"><button class="pn58" onclick="openLead(${l.id})"><b>${esc(leadTitle(l))}</b><span>${esc(w || (l.phone ? fmtPh2(l.phone) : 'No phone'))}</span>${chk ? `<i>${esc(chk)}</i>` : ''}</button>
      <div class="pa58">${l.phone ? `<a class="c58" href="tel:${esc(telOf(l.phone))}" onclick="return hoursOk(event)" aria-label="Call ${esc(leadTitle(l))}" title="Call">${ic2('phone', 16)}</a><a class="t58" href="${smsLink(l.phone, pitch(l, t))}" aria-label="Text ${esc(leadTitle(l))}" title="Text them this home">${ic2('msg', 16)}</a>` : ''}
      <button class="x58" onclick="rejectMatch(${l.id},${+t.id},'listing')" aria-label="Remove ${esc(leadTitle(l))} from this home" title="Not a match for them">${ic2('x', 16)}</button></div></div>`; }

  // every photo from the Dignam listing (links to Dignam's own image host, nothing copied)
  const photos = t => { const s = t.src || {}, a = Array.isArray(s.photos) ? s.photos.filter(Boolean) : []; return a.length ? a : t.photo ? [t.photo] : []; };
  function gallery(t){ const ps = photos(t), img = (u, i) => `<button class="gi58" onclick="viewer58(${t.id},${i})" aria-label="Photo ${i + 1} of ${ps.length}"><img src="${esc(u)}" alt="" decoding="async" ${i ? 'loading="lazy"' : ''} onerror="this.remove()"></button>`;
    if (!ps.length) return `<div class="ga58 one"><div class="gi58 none">${ic2('house', 36)}</div></div>`;
    return `<div class="ga58${ps.length < 3 ? ' one' : ''}">${img(ps[0], 0)}${ps.length >= 3 ? img(ps[1], 1) + img(ps[2], 2) : ''}${ps.length > 1 ? `<button class="all58" onclick="viewer58(${t.id},0)">${ic2('eye', 14)}All ${ps.length} photos</button>` : ''}</div>`; }
  // full screen photo viewer: arrows, keys, swipe, Escape to close
  window.viewer58 = function(id, i){ const t = (S.listings || []).find(x => x.id === id); if (!t) return; const ps = photos(t); if (!ps.length) return;
    let k = i; document.getElementById('vw58')?.remove();
    const v = document.createElement('div'); v.id = 'vw58'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Photos');
    const draw = () => { v.innerHTML = `<div class="vt58"><span>${k + 1} / ${ps.length}</span><button onclick="document.getElementById('vw58').remove()" aria-label="Close">${ic2('x', 20)}</button></div>
      <button class="vp58 l" aria-label="Previous photo">${ic2('back', 22)}</button><img src="${esc(ps[k])}" alt=""><button class="vp58 r" aria-label="Next photo">${ic2('chev', 22)}</button>
      <div class="vs58">${ps.map((u, j) => `<button class="${j === k ? 'on' : ''}" data-j="${j}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>`;
      v.querySelector('.l').onclick = () => go1(-1); v.querySelector('.r').onclick = () => go1(1);
      v.querySelectorAll('.vs58 button').forEach(b => b.onclick = () => { k = +b.dataset.j; draw(); });
      v.querySelector('.vs58 .on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); };
    const go1 = d => { k = (k + d + ps.length) % ps.length; draw(); };
    const key = e => { if (!document.body.contains(v)) return removeEventListener('keydown', key, true);
      if (e.key === 'Escape'){ e.stopPropagation(); v.remove(); } else if (e.key === 'ArrowLeft') go1(-1); else if (e.key === 'ArrowRight') go1(1); };
    addEventListener('keydown', key, true);
    let x0 = null; v.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    v.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go1(dx < 0 ? 1 : -1); x0 = null; });
    v.addEventListener('click', e => { if (e.target === v) v.remove(); });
    draw(); document.body.appendChild(v); };

  // open homes from the Dignam listing, "Tue 9 Dec, 5:15pm to 5:45pm"
  const tm = x => { const m = String(x || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); return { d, t: d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase() }; };
  const opens = t => ((t.src || {}).opens || []).map(o => { const a = tm(o.from), b = tm(o.to); if (!a) return null;
    return { past: a.d < new Date(Date.now() - 3 * 36e5), txt: a.d.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + a.t + (b ? ' to ' + b.t : '') }; }).filter(o => o && !o.past);

  function page(t){
    const by = buyersFor(t), near = by.filter(x => x.m.tier === 1), far = by.filter(x => x.m.tier !== 1), s = t.src || {}, d = days(t);
    const tab = S.lt58 && (S.lt58 === 'far' ? far.length : near.length) ? S.lt58 : near.length ? 'near' : 'far';
    const list = tab === 'far' ? far : near;
    const dom = d == null ? '' : d === 0 ? 'Listed today' : d + ' day' + (d === 1 ? '' : 's') + ' on market';
    const ds = String(t.description || '').trim(), ln = ds.split(/\n+/), fh = String((t.src || {}).heading || '').trim();
    const head = fh || (ln.length > 1 && ln[0].length <= 90 ? ln[0] : ''), body = !fh && head ? ln.slice(1).join('\n') : fh && ln[0].trim().toLowerCase() === fh.toLowerCase() ? ln.slice(1).join('\n') : ds;
    const op = opens(t);
    const fact = (ic, v, l) => v == null || v === '' ? '' : `<span class="f58" title="${l}">${ic2(ic, 18)}<b>${esc(String(v))}</b></span>`;
    const ags = (Array.isArray(s.agents) && s.agents.length ? s.agents : [s.agent && { name: s.agent, role: 'Listing agent' }, s.associate && { name: s.associate, role: 'Associate' }]).filter(Boolean);
    // Specifications: only what the price row above does not already say, each with its own icon tile
    const mid = t.price_min != null && t.price_max != null ? (t.price_min + t.price_max) / 2 : t.price_min ?? t.price_max;
    const spec = [['house', 'Property type', ltype(t.ptype)], ['land', 'Land area', t.land ? Math.round(t.land).toLocaleString('en-AU') + ' m²' : ''],
      ['chart', 'Price per m² of land', mid && t.land ? '$' + Math.round(mid / t.land).toLocaleString('en-AU') : ''],
      ['clock', 'On the market', dom.replace(' on market', '')],
      ['cal', 'First listed', t.first_seen ? new Date(t.first_seen).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }) : ''],
      ['users', 'Leads who match', String(by.length)]].filter(x => x[2] != null && x[2] !== '');

    const left = `<div class="h58">
      ${gallery(t)}
      <div class="pr58"><div class="pv58">${esc(priceShown(t))}</div>
        <div class="fr58">${fact('bed', t.beds, 'Bedrooms')}${fact('bath', t.baths, 'Bathrooms')}${fact('car', t.cars, 'Parking')}${fact('land', t.land ? Math.round(t.land) + ' m²' : null, 'Land')}</div>
        <div class="ty58">${[ltype(t.ptype), dom].filter(Boolean).map(esc).join(' · ')}</div>
        ${op.length ? `<div class="oh58">${ic2('cal', 16)}<b>Open home</b>${op.map(o => `<span>${esc(o.txt)}</span>`).join('')}</div>` : ''}</div>
      ${head || body ? `<div class="ab58">${head ? `<h3>${esc(head)}</h3>` : ''}${body ? `<p class="ds58${body.length > 420 ? ' cl' : ''}" id="ds58">${esc(body)}</p>${body.length > 420 ? `<button class="rm58" onclick="const p=document.getElementById('ds58');p.classList.toggle('cl');this.textContent=p.classList.contains('cl')?'Read more':'Show less'">Read more</button>` : ''}` : ''}</div>` : ''}
      ${spec.length ? `<div class="sc58"><h4>Specifications</h4><div class="sg58">${spec.map(([ic, k, v]) => `<div><span>${ic2(ic, 16)}</span><em>${esc(k)}</em><b>${esc(String(v))}</b></div>`).join('')}</div></div>` : ''}
      ${ags.length ? `<div class="sc58"><h4>Agents</h4><div class="ag58">${ags.map(a => `<div><span>${a.photo ? `<img src="${esc(a.photo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${esc(ini(a.name))}</span><b>${esc(a.name)}</b><em>${esc(a.role || a.position || '')}</em></div>`).join('')}</div></div>` : ''}</div>`;

    const sw = `<div class="sw58">${[['near', 'In their area', near.length], ['far', 'Other areas', far.length]].map(([k, l, n]) => `<button class="${tab === k ? 'on' : ''}" onclick="S.lt58='${k}';openListingMatches(${t.id})"${n ? '' : ' disabled'}>${l}<em>${n}</em></button>`).join('')}</div>`;
    const ex = by[0] ? by[0].l : { name: '' };
    const right = `<div class="m58"><div class="mh58"><h2>People who match</h2><em>${by.length}</em></div>
      ${by.length ? sw + `<div class="ml58" id="ml58">${list.map(x => person(x, t)).join('')}</div>
      <details class="tx58"><summary>${ic2('msg', 14)}What the text says</summary><p>${esc(pitch(ex, t))}</p></details>` : `<p class="no58">Nobody matches this home yet. Leads show here when what they want to buy fits it.</p>`}</div>`;

    return `<div class="lp58"><div class="tb58"><button class="bk58 bka" onclick="closeListing58()" aria-label="Back to properties">${ic2('back', 16)}</button>
      <div class="ti58"><h1>${esc(t.address)}</h1>${t.suburb ? `<span>${esc(t.suburb)}</span>` : ''}</div>
</div>
      <div class="bd58">${left}${right}</div></div>`;
  }

  window.openListingMatches = function(lid, keepSheet){
    const t = (S.listings || []).find(x => x.id === lid); if (!t) return;
    if (!keepSheet && document.getElementById('sheet')?.offsetParent && typeof closeOv === 'function') try { closeOv(); } catch {}
    const same = S.lp58 === lid, keepL = same ? document.querySelector('.lp58 .h58')?.scrollTop || 0 : 0, keepR = same ? document.getElementById('ml58')?.scrollTop || 0 : 0;
    if (!same) S.lt58 = null;
    S.lp58 = lid; $('#main').className = 'v2main'; $('#main').innerHTML = page(t);
    const h = document.querySelector('.lp58 .h58'); if (h) h.scrollTop = keepL; const ml = document.getElementById('ml58'); if (ml) ml.scrollTop = keepR;
    if (!same) $('#main').scrollTop = 0;
  };
  window.closeListing58 = function(){ S.lp58 = null; S.lview = 'listings'; drawLeads(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && S.lp58 && document.querySelector('.lp58') && !document.querySelector('#sheet:not([hidden]) .sheet-body, .ov.on')) closeListing58(); });
  window.saveListing = (function(orig){ return async function(lid){ const r = await orig(lid); if (lid && S.lp58 === lid && document.querySelector('.lp58')) openListingMatches(lid); return r; }; })(window.saveListing);
  window.removeListing = (function(orig){ return async function(lid){ const r = await orig(lid); if (!(S.listings || []).some(x => x.id === lid)) S.lp58 = null; return r; }; })(window.removeListing);

  // 9 Dec (Hayden: "it takes you off the house when you close the person"): opening a buyer from a house and closing them
  // redraws the Leads tab, which drew the Properties list over the house. While a house is open it stays open;
  // leaving with the back button, the side bar or the Leads and Properties switch closes it as before.
  let again = false;
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a);
    if (S.lp58 && S.tab === 'leads' && S.lview === 'listings' && !again && !document.querySelector('#main .lp58')){ again = true; try { openListingMatches(S.lp58, true); } finally { again = false; } }
    return r; }; })(window.drawLeads);
  window.go = (function(o){ return function(...a){ S.lp58 = null; return o.apply(this, a); }; })(window.go);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#main .seg2 button, #main .seg button'); if (b && S.tab === 'leads' && !b.closest('.lp58')) S.lp58 = null; }, true);
  if (document.getElementById('css59')) return;
  const st = document.createElement('style'); st.id = 'css59'; st.textContent = `
#main .lp58{display:flex;flex-direction:column;min-height:100%;padding:14px 24px 0;box-sizing:border-box}
.lp58 .tb58{display:flex;align-items:center;gap:14px;padding-bottom:14px;border-bottom:1px solid var(--line2,#232831)}
.lp58 .bk58{flex:none;display:flex;align-items:center;gap:6px;height:36px;min-height:0!important;width:36px;justify-content:center;padding:0!important;border:0!important;border-radius:2px!important;background:var(--sub,#1e232b)!important;color:var(--t2)!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.lp58 .bk58:hover{color:#f2f4f7!important}
.lp58 .ti58{flex:1;min-width:0;display:flex;align-items:baseline;gap:10px}
#main .lp58 .ti58 h1{margin:0;font-size:21px;line-height:28px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp58 .ti58 span{flex:none;font-size:15px;color:var(--t2)}
.lp58 .hb58{flex:none;display:flex;gap:2px}
.lp58 .b58{display:flex;align-items:center;justify-content:center;gap:8px;height:36px;min-height:0!important;padding:0 14px!important;border:0!important;border-radius:0!important;background:var(--btn,#2c333e)!important;color:#f2f4f7!important;font:inherit;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer;white-space:nowrap}
.lp58 .b58.pri{background:#2563eb!important;color:#fff!important}.lp58 .b58.rmv{color:var(--t2)!important}.lp58 .b58.rmv:hover{color:#fca5a5!important}
.lp58 .hb58>:first-child{border-radius:2px!important}.lp58 .hb58>:last-child{border-radius:2px!important}
.lp58 .bd58{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(330px,1fr);gap:0 32px}
.lp58 .h58{display:flex;flex-direction:column;gap:22px;min-width:0;padding:18px 4px 32px 0}
.lp58 .ga58{position:relative;flex:none;display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:4px;aspect-ratio:16/8;max-height:460px}
.lp58 .ga58.one{grid-template-columns:1fr;grid-template-rows:1fr;aspect-ratio:16/9}
.lp58 .gi58{position:relative;min-height:0!important;padding:0!important;border:0!important;border-radius:0!important;background:var(--sub,#1e232b)!important;overflow:hidden;cursor:zoom-in;display:grid;place-items:center;color:var(--t3)}
.lp58 .gi58:first-child{grid-row:1/3}.lp58 .ga58.one .gi58{grid-row:auto}.lp58 .gi58.none{cursor:default}
.lp58 .gi58 img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:filter .15s}.lp58 .gi58:hover img{filter:brightness(1.08)}
.lp58 .ga58>:first-child{border-radius:2px!important}.lp58 .ga58.one>:first-child{border-radius:2px!important}
.lp58 .all58{position:absolute;right:10px;bottom:10px;display:flex;align-items:center;gap:6px;height:32px;min-height:0!important;padding:0 12px!important;border:0!important;border-radius:2px!important;background:rgba(17,20,25,.88)!important;color:#f2f4f7!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.lp58 .oh58{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin-top:6px;padding:10px 12px;background:var(--sub,#1e232b);border-left:2px solid #16a34a;font-size:14px;color:#c3cad4}
.lp58 .oh58 svg{color:#7ee2a8}.lp58 .oh58 b{color:#f2f4f7}
#vw58{position:fixed!important;inset:0!important;z-index:2147483000!important;background:#0a0c10!important;opacity:1!important;display:grid;grid-template-columns:64px 1fr 64px;grid-template-rows:52px 1fr 84px;align-items:center}
#vw58>img{grid-column:2;grid-row:2;max-width:100%;max-height:100%;margin:auto;object-fit:contain;min-height:0}
#vw58 .vt58{grid-column:1/-1;grid-row:1;display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 20px;color:#c3cad4;font-size:14px}
#vw58 button{border:0;background:none;color:#f2f4f7;cursor:pointer;min-height:0;padding:0}
#vw58 .vt58 button{width:40px;height:40px;display:grid;place-items:center}
#vw58 .vp58{grid-row:2;width:48px;height:48px;display:grid;place-items:center;justify-self:center;background:rgba(255,255,255,.08);border-radius:2px}
#vw58 .vp58.l{grid-column:1}#vw58 .vp58.r{grid-column:3}#vw58 .vp58:hover{background:rgba(255,255,255,.16)}
#vw58 .vs58{grid-column:1/-1;grid-row:3;display:flex;gap:4px;overflow-x:auto;padding:8px 20px;scrollbar-width:thin}
#vw58 .vs58 button{flex:none;width:96px;height:64px;opacity:.5;outline-offset:-2px}#vw58 .vs58 button.on{opacity:1;outline:2px solid #2563eb}
#vw58 .vs58 img{width:100%;height:100%;object-fit:cover;display:block}
@media (max-width:899px){#vw58{grid-template-columns:0 1fr 0}#vw58 .vp58{display:none}}
.lp58 .pr58{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px 20px}
.lp58 .pv58{font-size:24px;line-height:30px;font-weight:700;color:#f2f4f7}
.lp58 .fr58{display:flex;gap:20px;justify-self:end}
.lp58 .f58{display:flex;align-items:center;gap:7px;color:var(--t2)}.lp58 .f58 b{font-size:16px;font-weight:600;color:#f2f4f7}
.lp58 .ty58{grid-column:1/-1;font-size:14px;color:var(--t3)}
.lp58 .ab58{display:flex;flex-direction:column;gap:10px;padding-top:20px;border-top:1px solid var(--line2,#232831)}
#main .lp58 .ab58 h3{margin:0;font-size:18px;line-height:25px;font-weight:700;color:#f2f4f7}
.lp58 .ds58{margin:0;font-size:15px;line-height:24px;color:#c3cad4;white-space:pre-line;max-width:75ch}
.lp58 .ds58.cl{display:-webkit-box;-webkit-line-clamp:7;-webkit-box-orient:vertical;overflow:hidden}
.lp58 .rm58{align-self:flex-start;min-height:0!important;padding:0!important;border:0!important;background:none!important;color:#93c0ff!important;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.lp58 .sc58{padding-top:20px;border-top:1px solid var(--line2,#232831)}
#main .lp58 .sc58 h4{margin:0 0 8px;font-size:15px;font-weight:700;color:#f2f4f7}
.lp58 .sg58{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 24px;margin-top:4px}
.lp58 .sg58>div{display:grid;grid-template-columns:32px minmax(0,1fr);grid-template-rows:auto auto;column-gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line2,#232831)}
.lp58 .sg58 span{grid-row:1/3;width:32px;height:32px;display:grid;place-items:center;background:var(--sub,#1e232b);color:#93c0ff;border-radius:2px}
.lp58 .sg58 em{align-self:end;font-style:normal;font-size:12px;line-height:16px;color:var(--t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lp58 .sg58 b{align-self:start;font-size:15px;line-height:20px;font-weight:600;color:#f2f4f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lp58 .ag58{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 32px;margin-top:4px}
.lp58 .ag58 div{display:grid;grid-template-columns:40px 1fr;column-gap:12px;align-items:center}
.lp58 .ag58 div{grid-template-columns:56px 1fr!important}
.lp58 .ag58 span{position:relative;grid-row:1/3;width:56px;height:56px;display:grid;place-items:center;overflow:hidden;background:var(--sub,#1e232b);color:#93c0ff;font-size:15px;font-weight:700;border-radius:2px}
.lp58 .ag58 span img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 15%}
.lp58 .ag58 b{align-self:end;font-size:14px;line-height:19px;font-weight:600;color:#f2f4f7}.lp58 .ag58 em{align-self:start;margin-top:2px;font-style:normal;font-size:13px;line-height:17px;color:var(--t3)}
.lp58 .m58{min-width:0;display:flex;flex-direction:column;border-left:1px solid var(--line2,#232831);padding:18px 0 16px 28px}
.lp58 .mh58{display:flex;align-items:baseline;gap:10px;margin-bottom:12px}
#main .lp58 .mh58 h2{margin:0;font-size:17px;font-weight:700}.lp58 .mh58 em{font-style:normal;font-size:14px;color:var(--t3)}
.lp58 .sw58{display:flex;gap:2px;margin-bottom:4px}
.lp58 .sw58 button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;height:34px;min-height:0!important;padding:0 10px!important;border:0!important;border-radius:0!important;background:var(--btn,#2c333e)!important;color:var(--t2)!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.lp58 .sw58 button:first-child{border-radius:2px!important}.lp58 .sw58 button:last-child{border-radius:2px!important}
.lp58 .sw58 button.on{background:#1e3a5f!important;color:#fff!important}.lp58 .sw58 button:disabled{opacity:.45;cursor:default}
.lp58 .sw58 em{font-style:normal;font-weight:700}
.lp58 .ml58{flex:1;min-height:0;overflow-y:auto}
.lp58 .p58{display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 0;border-bottom:1px solid var(--line2,#232831)}
.lp58 .pn58{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:0!important;padding:0!important;border:0!important;background:none!important;text-align:left;font:inherit;cursor:pointer;color:#f2f4f7!important}
.lp58 .pn58>*{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp58 .pn58 b{font-size:14px;font-weight:600}.lp58 .pn58 span{font-size:13px;color:var(--t2)}.lp58 .pn58 i{font-style:normal;font-size:12px;color:#fbbf77}
.lp58 .pn58:hover b{text-decoration:underline}
.lp58 .pa58{flex:none;display:flex;gap:2px}
.lp58 .pa58>*{width:36px;height:36px;min-height:0!important;padding:0!important;display:grid;place-items:center;border:0!important;border-radius:2px!important;cursor:pointer}
.lp58 .c58{background:#16a34a!important;color:#fff!important}.lp58 .c58 svg{stroke:#fff}
.lp58 .t58{background:var(--sub,#1e232b)!important;color:#93c0ff!important}
.lp58 .x58{background:var(--sub,#1e232b)!important;color:var(--t3)!important}.lp58 .x58:hover{color:#fca5a5!important}
.lp58 .tx58{margin-top:12px;font-size:13px;color:var(--t2)}
.lp58 .tx58 summary{display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600;list-style:none}.lp58 .tx58 summary::-webkit-details-marker{display:none}
.lp58 .tx58 p{margin:8px 0 0;padding:10px 12px;background:var(--sub,#1e232b);line-height:20px;color:#c3cad4;border-left:2px solid #2563eb}
.lp58 .no58{margin:4px 0;font-size:14px;line-height:21px;color:var(--t3)}
@media (min-width:900px){#main .lp58{height:100%}.lp58 .bd58{overflow:hidden}.lp58 .h58,.lp58 .m58{overflow-y:auto}}
@media (max-width:899px){#main .lp58{padding:8px 12px 24px}.lp58 .tb58{flex-wrap:wrap}.lp58 .ti58{flex-basis:calc(100% - 60px)}.lp58 .hb58{width:100%}.lp58 .hb58 .b58{flex:1}
 .lp58 .bd58{display:flex;flex-direction:column}.lp58 .m58{border-left:0;padding-left:0;border-top:1px solid var(--line2,#232831)}#main .lp58 .ti58 h1{font-size:18px}.lp58 .bk58 span{display:none}
 .lp58 .pr58{grid-template-columns:1fr}.lp58 .fr58{justify-self:start}.lp58 .sg58{grid-template-columns:1fr 1fr}}
`; document.head.appendChild(st);
})();
