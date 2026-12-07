// ---------- Property page (7 Dec) ----------
// Tapping a home under Leads, Properties used to open a pop up with the buyer list. It now opens a full screen:
// the home on the left (photo, price, facts, who lists it, description) and the people who match on the right,
// grouped into "In their area" and "Other areas", each with call, text and remove. Back (or Escape) returns to the list.
(function(){
  const days = t => t.first_seen ? Math.max(0, Math.floor((Date.now() - new Date(t.first_seen)) / 864e5)) : null;
  const fact = (ic, v, l) => v == null || v === '' ? '' : `<div class="f58"><span class="ti58">${ic2(ic, 16)}</span><b>${esc(String(v))}</b><em>${esc(l)}</em></div>`;

  function person(x, t){ const l = x.l, sub = [l.buy && l.buy.max ? 'Budget ' + money(l.buy.max) : '', x.m.unknown && x.m.unknown.length ? 'Check ' + x.m.unknown.join(', ') : '', l.phone ? fmtPh2(l.phone) : 'No phone'].filter(Boolean).join(' · ');
    return `<div class="p58"><button class="pn58" onclick="openLead(${l.id})"><b>${esc(leadTitle(l))}</b><span>${esc(sub)}</span></button>
      <div class="pa58">${l.phone ? `<a class="c58" href="tel:${esc(telOf(l.phone))}" onclick="return hoursOk(event)" aria-label="Call ${esc(leadTitle(l))}">${ic2('phone', 16)}</a><a class="t58" href="${smsLink(l.phone, pitch(l, t))}" aria-label="Text ${esc(leadTitle(l))}">${ic2('msg', 16)}</a>` : ''}
      <button class="x58" onclick="rejectMatch(${l.id},${+t.id},'listing')" aria-label="Remove ${esc(leadTitle(l))} from this home" title="Not a match for them">${ic2('x', 16)}</button></div></div>`; }

  function page(t){
    const by = buyersFor(t), near = by.filter(x => x.m.tier === 1), far = by.filter(x => x.m.tier !== 1), s = t.src || {}, d = days(t);
    const addr = esc(t.address) + (t.suburb ? `, ${esc(t.suburb)}` : '');
    // laid out like a Dignam listing page: price guide and bed/bath/car lines, the big photo, the headline and
    // description, then Specifications and Agents assigned
    const ds = String(t.description || '').trim(), ln = ds.split(/\n+/), head = ln.length > 1 && ln[0].length <= 90 ? ln[0] : '', body = head ? ln.slice(1).join('\n') : ds;
    const bbc = [t.beds != null ? t.beds + ' bed' : '', t.baths != null ? t.baths + ' bath' : '', t.cars != null ? t.cars + ' car' : ''].filter(Boolean).join(', ');
    const spec = [['Property type', ltype(t.ptype)], ['Land area', t.land ? Math.round(t.land) + 'm²' : ''], ['Price guide', priceShown(t)], ['On the market', d == null ? '' : d === 0 ? 'Listed today' : d + ' day' + (d === 1 ? '' : 's')]].filter(x => x[1]);
    const ags = (Array.isArray(s.agents) && s.agents.length ? s.agents : [s.agent && { name: s.agent, position: 'Listing agent' }, s.associate && { name: s.associate, position: 'Associate' }]).filter(Boolean);
    const left = `<div class="h58">
      <div class="pg58"><span>Price guide ${esc(priceShown(t))}</span>${bbc ? `<span>${esc(bbc)}</span>` : ''}</div>
      <div class="ph58">${t.photo ? `<img src="${esc(t.photo)}" alt="" decoding="async" onerror="this.remove()">` : ''}<span>${ic2('house', 32)}</span></div>
      <div class="ac58">${t.url ? `<a class="b58 pri" href="${esc(t.url)}" target="_blank" rel="noopener">Open on dignam.com.au</a>` : ''}<button class="b58" onclick="openListing(${t.id})">Edit</button><button class="b58" onclick="removeListing(${t.id})">Remove</button></div>
      ${head ? `<h3 class="hl58">${esc(head)}</h3>` : ''}${body ? `<p class="ds58">${esc(body)}</p>` : ''}
      ${spec.length ? `<div class="sc58"><h4>Specifications</h4>${spec.map(([k, v]) => `<div><em>${esc(k)}</em><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${ags.length ? `<div class="sc58"><h4>Agents assigned</h4>${ags.map(a => `<div><b>${esc(a.name)}</b><em>${esc(a.position || a.role || '')}</em></div>`).join('')}</div>` : ''}</div>`;
    const grp = (title, xs) => xs.length ? `<div class="g58"><span>${title}</span><em>${xs.length}</em></div>${xs.map(x => person(x, t)).join('')}` : '';
    const right = `<div class="m58"><div class="mh58"><h2>People who match</h2><em>${by.length}</em></div>
      <div class="ml58" id="ml58">${by.length ? grp('In their area', near) + grp('Other areas', far) : `<p class="no58">Nobody matches this home yet.</p>`}</div></div>`;
    return `<div class="lp58"><div class="tb58"><button class="bk58" onclick="closeListing58()" aria-label="Back to properties">${ic2('back', 16)}<span>Properties</span></button><h1>${addr}</h1></div>
      <div class="bd58">${left}${right}</div></div>`;
  }

  window.openListingMatches = function(lid){
    const t = (S.listings || []).find(x => x.id === lid); if (!t) return;
    if (document.getElementById('sheet')?.offsetParent && typeof closeOv === 'function') try { closeOv(); } catch {}
    const keep = S.lp58 === lid ? document.getElementById('ml58')?.scrollTop || 0 : 0;
    S.lp58 = lid; $('#main').className = 'v2main'; $('#main').innerHTML = page(t);
    const ml = document.getElementById('ml58'); if (ml) ml.scrollTop = keep; if (!keep) $('#main').scrollTop = 0;
  };
  window.closeListing58 = function(){ S.lp58 = null; S.lview = 'listings'; drawLeads(); };
  addEventListener('keydown', e => { if (e.key === 'Escape' && S.lp58 && document.querySelector('.lp58') && !document.querySelector('#sheet:not([hidden]) .sheet-body, .ov.on')) closeListing58(); });
  // after editing a home, come back to its page rather than the old pop up
  window.saveListing = (function(orig){ return async function(lid){ const r = await orig(lid); if (lid && S.lp58 === lid && document.querySelector('.lp58')) openListingMatches(lid); return r; }; })(window.saveListing);

  window.removeListing = (function(orig){ return async function(lid){ const r = await orig(lid); if (!(S.listings || []).some(x => x.id === lid)) S.lp58 = null; return r; }; })(window.removeListing);
  if (document.getElementById('css59')) return;
  const st = document.createElement('style'); st.id = 'css59'; st.textContent = `
#main .lp58{display:flex;flex-direction:column;min-height:100%;padding:12px 24px 24px;box-sizing:border-box}
.lp58 .tb58{display:flex;align-items:center;gap:14px;min-height:48px;margin-bottom:12px}
.lp58 .bk58{display:flex;align-items:center;gap:8px;height:34px;min-height:0!important;padding:0 12px 0 8px!important;border:0!important;border-radius:2px!important;background:var(--sub,#1e232b)!important;color:var(--t2)!important;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.lp58 .bk58:hover{color:#f2f4f7!important}
#main .lp58 h1{margin:0;font-size:20px;line-height:26px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp58 .bd58{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(340px,1fr);gap:0 32px}
.lp58 .h58{display:flex;flex-direction:column;gap:16px;min-width:0;padding-right:4px}
.lp58 .pg58{display:flex;flex-wrap:wrap;gap:4px 24px;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#f2f4f7}
.lp58 .ph58{position:relative;flex:none;aspect-ratio:16/9;background:var(--sub,#1e232b);border-radius:2px;overflow:hidden;display:grid;place-items:center;color:var(--t3)}
.lp58 .ph58 img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1}
#main .lp58 .hl58{margin:6px 0 0;font-size:18px;line-height:25px;font-weight:700;color:#f2f4f7}
.lp58 .ds58{margin:0;font-size:14px;line-height:22px;color:var(--t2);white-space:pre-line;max-width:72ch}
.lp58 .sc58{display:flex;flex-direction:column}
#main .lp58 .sc58 h4{margin:8px 0 6px;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--t2)}
.lp58 .sc58 div{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--line2,#232831);font-size:14px}
.lp58 .sc58 div:first-of-type{border-top:1px solid var(--line2,#232831)}
.lp58 .sc58 em{font-style:normal;color:var(--t3)}.lp58 .sc58 b{font-weight:600;color:#f2f4f7}
.lp58 .ac58{display:flex;gap:2px;margin-top:2px}
.lp58 .b58{flex:1;display:flex;align-items:center;justify-content:center;height:38px;min-height:0!important;padding:0 12px!important;border:0!important;border-radius:0!important;background:var(--btn,#2c333e)!important;color:#f2f4f7!important;font:inherit;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer}
.lp58 .b58.pri{background:#2563eb!important;color:#fff!important}
.lp58 .ac58>:first-child{border-radius:2px 0 0 2px!important}.lp58 .ac58>:last-child{border-radius:0 2px 2px 0!important}
.lp58 .m58{min-width:0;display:flex;flex-direction:column;border-left:1px solid var(--line2,#232831);padding-left:28px}
.lp58 .mh58{display:flex;align-items:baseline;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--line2,#232831)}
#main .lp58 .mh58 h2{margin:0;font-size:17px;font-weight:700}.lp58 .mh58 em{font-style:normal;font-size:13px;color:var(--t3)}
.lp58 .ml58{min-height:0;overflow-y:auto}
.lp58 .g58{display:flex;align-items:center;gap:8px;padding:16px 0 6px;font-size:13px;font-weight:600;color:var(--t2)}.lp58 .g58 em{font-style:normal;color:var(--t3)}
.lp58 .p58{display:flex;align-items:center;gap:12px;min-height:56px;padding:6px 0;border-bottom:1px solid var(--line2,#232831)}
.lp58 .pn58{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:0!important;padding:4px 0!important;border:0!important;background:none!important;text-align:left;font:inherit;cursor:pointer;color:#f2f4f7!important}
.lp58 .pn58 b{font-size:14px;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp58 .pn58 span{font-size:13px;color:var(--t3);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp58 .pn58:hover b{text-decoration:underline}
.lp58 .pa58{flex:none;display:flex;gap:2px}
.lp58 .pa58>*{width:36px;height:36px;min-height:0!important;padding:0!important;display:grid;place-items:center;border:0!important;border-radius:2px!important;cursor:pointer}
.lp58 .c58{background:#16a34a!important;color:#fff!important}.lp58 .c58 svg{stroke:#fff}
.lp58 .t58{background:var(--sub,#1e232b)!important;color:#93c0ff!important}
.lp58 .x58{background:var(--sub,#1e232b)!important;color:var(--t3)!important}.lp58 .x58:hover{color:#fca5a5!important}
.lp58 .no58{margin:16px 0;font-size:14px;color:var(--t3)}
@media (min-width:900px){#main .lp58{height:100%}.lp58 .bd58{overflow:hidden}.lp58 .h58{overflow-y:auto;padding-bottom:12px}}
@media (max-width:899px){#main .lp58{padding:8px 12px 24px}.lp58 .bd58{display:flex;flex-direction:column;gap:20px}.lp58 .m58{border-left:0;padding-left:0}#main .lp58 h1{font-size:17px}.lp58 .bk58 span{display:none}.lp58 .ph58{aspect-ratio:16/9}}
`; document.head.appendChild(st);
})();
