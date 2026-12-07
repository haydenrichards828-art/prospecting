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

  function page(t){
    const by = buyersFor(t), near = by.filter(x => x.m.tier === 1), far = by.filter(x => x.m.tier !== 1), s = t.src || {}, d = days(t);
    const tab = S.lt58 && (S.lt58 === 'far' ? far.length : near.length) ? S.lt58 : near.length ? 'near' : 'far';
    const list = tab === 'far' ? far : near;
    const dom = d == null ? '' : d === 0 ? 'Listed today' : d + ' day' + (d === 1 ? '' : 's') + ' on market';
    const ds = String(t.description || '').trim(), ln = ds.split(/\n+/), head = ln.length > 1 && ln[0].length <= 90 ? ln[0] : '', body = head ? ln.slice(1).join('\n') : ds;
    const fact = (ic, v, l) => v == null || v === '' ? '' : `<span class="f58" title="${l}">${ic2(ic, 18)}<b>${esc(String(v))}</b></span>`;
    const ags = (Array.isArray(s.agents) && s.agents.length ? s.agents : [s.agent && { name: s.agent, role: 'Listing agent' }, s.associate && { name: s.associate, role: 'Associate' }]).filter(Boolean);
    const spec = [['Property type', ltype(t.ptype)], ['Land area', t.land ? Math.round(t.land) + ' m²' : ''], ['Bedrooms', t.beds], ['Bathrooms', t.baths], ['Parking', t.cars], ['Price guide', priceShown(t)], ['On the market', dom.replace(' on market', '')], ['First seen', t.first_seen ? new Date(t.first_seen).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }) : '']].filter(x => x[1] != null && x[1] !== '');

    const left = `<div class="h58">
      <div class="ph58">${t.photo ? `<img src="${esc(t.photo)}" alt="" decoding="async" onerror="this.remove()">` : ''}<span>${ic2('house', 36)}</span></div>
      <div class="pr58"><div class="pv58">${esc(priceShown(t))}</div>
        <div class="fr58">${fact('bed', t.beds, 'Bedrooms')}${fact('bath', t.baths, 'Bathrooms')}${fact('car', t.cars, 'Parking')}${fact('land', t.land ? Math.round(t.land) + ' m²' : null, 'Land')}</div>
        <div class="ty58">${[ltype(t.ptype), dom].filter(Boolean).map(esc).join(' · ')}</div></div>
      ${head || body ? `<div class="ab58">${head ? `<h3>${esc(head)}</h3>` : ''}${body ? `<p class="ds58${body.length > 420 ? ' cl' : ''}" id="ds58">${esc(body)}</p>${body.length > 420 ? `<button class="rm58" onclick="const p=document.getElementById('ds58');p.classList.toggle('cl');this.textContent=p.classList.contains('cl')?'Read more':'Show less'">Read more</button>` : ''}` : ''}</div>` : ''}
      ${spec.length ? `<div class="sc58"><h4>Specifications</h4><div class="sg58">${spec.map(([k, v]) => `<div><em>${esc(k)}</em><b>${esc(String(v))}</b></div>`).join('')}</div></div>` : ''}
      ${ags.length ? `<div class="sc58"><h4>Agents</h4><div class="ag58">${ags.map(a => `<div><span>${esc(ini(a.name))}</span><b>${esc(a.name)}</b><em>${esc(a.role || a.position || '')}</em></div>`).join('')}</div></div>` : ''}</div>`;

    const sw = `<div class="sw58">${[['near', 'In their area', near.length], ['far', 'Other areas', far.length]].map(([k, l, n]) => `<button class="${tab === k ? 'on' : ''}" onclick="S.lt58='${k}';openListingMatches(${t.id})"${n ? '' : ' disabled'}>${l}<em>${n}</em></button>`).join('')}</div>`;
    const ex = by[0] ? by[0].l : { name: '' };
    const right = `<div class="m58"><div class="mh58"><h2>People who match</h2><em>${by.length}</em></div>
      ${by.length ? sw + `<div class="ml58" id="ml58">${list.map(x => person(x, t)).join('')}</div>
      <details class="tx58"><summary>${ic2('msg', 14)}What the text says</summary><p>${esc(pitch(ex, t))}</p></details>` : `<p class="no58">Nobody matches this home yet. Leads show here when what they want to buy fits it.</p>`}</div>`;

    return `<div class="lp58"><div class="tb58"><button class="bk58" onclick="closeListing58()" aria-label="Back to properties">${ic2('back', 16)}<span>Properties</span></button>
      <div class="ti58"><h1>${esc(t.address)}</h1>${t.suburb ? `<span>${esc(t.suburb)}</span>` : ''}</div>
      <div class="hb58">${t.url ? `<a class="b58 pri" href="${esc(t.url)}" target="_blank" rel="noopener">Dignam listing</a>` : ''}<button class="b58" onclick="openListing(${t.id})">Edit</button><button class="b58 rmv" onclick="removeListing(${t.id})" title="Remove this home">Remove</button></div></div>
      <div class="bd58">${left}${right}</div></div>`;
  }

  window.openListingMatches = function(lid){
    const t = (S.listings || []).find(x => x.id === lid); if (!t) return;
    if (document.getElementById('sheet')?.offsetParent && typeof closeOv === 'function') try { closeOv(); } catch {}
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

  if (document.getElementById('css59')) return;
  const st = document.createElement('style'); st.id = 'css59'; st.textContent = `
#main .lp58{display:flex;flex-direction:column;min-height:100%;padding:14px 24px 0;box-sizing:border-box}
.lp58 .tb58{display:flex;align-items:center;gap:14px;padding-bottom:14px;border-bottom:1px solid var(--line2,#232831)}
.lp58 .bk58{flex:none;display:flex;align-items:center;gap:6px;height:36px;min-height:0!important;padding:0 12px 0 8px!important;border:0!important;border-radius:2px!important;background:var(--sub,#1e232b)!important;color:var(--t2)!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.lp58 .bk58:hover{color:#f2f4f7!important}
.lp58 .ti58{flex:1;min-width:0;display:flex;align-items:baseline;gap:10px}
#main .lp58 .ti58 h1{margin:0;font-size:21px;line-height:28px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp58 .ti58 span{flex:none;font-size:15px;color:var(--t2)}
.lp58 .hb58{flex:none;display:flex;gap:2px}
.lp58 .b58{display:flex;align-items:center;justify-content:center;gap:8px;height:36px;min-height:0!important;padding:0 14px!important;border:0!important;border-radius:0!important;background:var(--btn,#2c333e)!important;color:#f2f4f7!important;font:inherit;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer;white-space:nowrap}
.lp58 .b58.pri{background:#2563eb!important;color:#fff!important}.lp58 .b58.rmv{color:var(--t2)!important}.lp58 .b58.rmv:hover{color:#fca5a5!important}
.lp58 .hb58>:first-child{border-radius:2px 0 0 2px!important}.lp58 .hb58>:last-child{border-radius:0 2px 2px 0!important}
.lp58 .bd58{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(330px,1fr);gap:0 32px}
.lp58 .h58{display:flex;flex-direction:column;gap:22px;min-width:0;padding:18px 4px 32px 0}
.lp58 .ph58{position:relative;flex:none;aspect-ratio:16/9;max-height:440px;background:var(--sub,#1e232b);border-radius:2px;overflow:hidden;display:grid;place-items:center;color:var(--t3)}
.lp58 .ph58 img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1}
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
.lp58 .sg58{display:grid;grid-template-columns:1fr 1fr;column-gap:32px}
.lp58 .sg58 div{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line2,#232831);font-size:14px}
.lp58 .sg58 em{font-style:normal;color:var(--t3)}.lp58 .sg58 b{font-weight:600;color:#f2f4f7;text-align:right}
.lp58 .ag58{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 32px;margin-top:4px}
.lp58 .ag58 div{display:grid;grid-template-columns:40px 1fr;column-gap:12px;align-items:center}
.lp58 .ag58 span{grid-row:1/3;width:40px;height:40px;display:grid;place-items:center;background:var(--sub,#1e232b);color:#93c0ff;font-size:14px;font-weight:700;border-radius:2px}
.lp58 .ag58 b{font-size:14px;font-weight:600;color:#f2f4f7}.lp58 .ag58 em{font-style:normal;font-size:13px;color:var(--t3)}
.lp58 .m58{min-width:0;display:flex;flex-direction:column;border-left:1px solid var(--line2,#232831);padding:18px 0 16px 28px}
.lp58 .mh58{display:flex;align-items:baseline;gap:10px;margin-bottom:12px}
#main .lp58 .mh58 h2{margin:0;font-size:17px;font-weight:700}.lp58 .mh58 em{font-style:normal;font-size:14px;color:var(--t3)}
.lp58 .sw58{display:flex;gap:2px;margin-bottom:4px}
.lp58 .sw58 button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;height:34px;min-height:0!important;padding:0 10px!important;border:0!important;border-radius:0!important;background:var(--btn,#2c333e)!important;color:var(--t2)!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.lp58 .sw58 button:first-child{border-radius:2px 0 0 2px!important}.lp58 .sw58 button:last-child{border-radius:0 2px 2px 0!important}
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
 .lp58 .pr58{grid-template-columns:1fr}.lp58 .fr58{justify-self:start}.lp58 .sg58{grid-template-columns:1fr}}
`; document.head.appendChild(st);
})();
