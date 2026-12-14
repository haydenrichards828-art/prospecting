// 11 Dec, Hayden's picks for the pipeline lists (DESIGN.md, Design engagement):
//  - group labels (Overdue, Today, Next 7 days...) on every list are quiet bars with a coloured left edge and the count, not solid colour
//  - Appraisals, Listings and Sold rows are one line, lined up in columns (rows drawn in js/07-crm-callsheets.js, pipeTable3)
//  - on a computer with room to dock (1200 wide and up), the first person opens beside the list when you arrive, so the page is never empty
(function(){
  const st = document.createElement('style'); st.id = 'css93'; st.textContent = `
html.nl .ltab3 .lgb3,html .ltab3 .lgb3{background:var(--k-row)!important;box-shadow:inset 3px 0 0 var(--k-edge,transparent);border-bottom:1px solid var(--k-line)!important}
html.nl .ltab3 .lgb3.od,html .ltab3 .lgb3.od{--k-edge:#ef4444;background:var(--k-row)!important}
html.nl .ltab3 .lgb3.td,html .ltab3 .lgb3.td{--k-edge:#60a5fa;background:var(--k-row)!important}
html .ltab3 .lgb3 i{display:none!important}
html .ltab3 .lgb3 b{font-size:13px!important;font-weight:600!important;color:var(--k-t1)!important}
html .ltab3 .lgb3>span{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:var(--k-sec);color:var(--k-t1)!important;font-size:12px!important;font-weight:700}
html .ltab3 .lgb3.od>span{background:#dc2626;color:#fff!important}
/* one line rows */
html .ltab3.pt64 .lt3.r93,html .ltab3.l15.l54.pt64 .lt3.r93:not(.h){display:grid!important;grid-template-columns:minmax(200px,1.15fr) minmax(170px,1fr) minmax(0,1.4fr) 250px!important;align-items:center;height:48px!important;min-height:48px!important;padding:0!important;cursor:pointer}
html .ltab3.pt64 .lt3.r93.h{height:36px!important;min-height:36px!important;cursor:default}
html .ltab3.pt64 .lt3.r93.h>span{font-size:13px;color:var(--k-t3);line-height:36px}
html body .ltab3.l15.l54.pt64 .lt3.r93.r93.hid45,html body .ltab3.pt64 .lt3.r93.r93.r93.hid45{display:none!important}
html .ltab3.l15.l54.pt64 .lt3.r93.sel{background:#162544!important;box-shadow:inset 3px 0 0 #2563eb!important}
html .ltab3.pt64 .lt3.r93>span{display:flex!important;align-items:center;gap:10px;min-width:0;padding:0 16px!important;white-space:nowrap;overflow:hidden}
html .ltab3.pt64 .lt3.r93>span>b,html .ltab3.pt64 .lt3.r93>span>i{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html .ltab3.pt64 .lt3.r93 .n93 b{font-size:15px;font-weight:600;color:var(--k-t1)}
html .ltab3.pt64 .lt3.r93:not(.h) .a93,html .ltab3.pt64 .lt3.r93:not(.h) .t93{font-size:14px;color:var(--k-t2);text-overflow:ellipsis;display:block!important;line-height:48px}
html .ltab3.pt64 .lt3.r93 .nx54{flex-direction:row!important;align-items:baseline!important;justify-content:flex-start!important;gap:8px!important;text-align:left!important}
html .ltab3.pt64 .lt3.r93 .nx54 b{font-size:14px;font-weight:600}html .ltab3.pt64 .lt3.r93 .nx54 i{font-style:normal;font-size:13px;color:var(--k-t2)}
html .ltab3.pt64 .lt3.r93:not(.h):hover{background:var(--k-row)}
html .ltab3.pt64 .lt3.r93:focus-visible{outline:2px solid var(--k-accT);outline-offset:-2px}
/* the person panel open beside: the note column makes way */
@media(min-width:1200px){
 html body.h-ltab:is(.h-lsheet,.h-dk64) .ltab3.pt64 .lt3.r93.r93{grid-template-columns:minmax(170px,1.1fr) minmax(140px,1fr) 250px!important}
 html body.h-ltab:is(.h-lsheet,.h-dk64) .ltab3.pt64 .lt3.r93.r93>.t93{display:none!important}
 html body.h-ltab:is(.h-lsheet,.h-dk64) .ltab3.pt64 .lt3.r93.r93>.n93,html body.h-ltab:is(.h-lsheet,.h-dk64) .ltab3.pt64 .lt3.r93.r93>.nx54{display:flex!important}
 html body.h-ltab:is(.h-lsheet,.h-dk64) .ltab3.pt64 .lt3.r93.r93>.a93{display:block!important}
}`;
  document.head.appendChild(st);
  // the open person's row is highlighted, whichever way it was opened
  const mark = id => document.querySelectorAll('.ltab3.pt64 .lt3[data-pid]').forEach(x => x.classList.toggle('sel', +x.dataset.pid === id));
  // the people on deals arrive with the leads; until they have loaded, a deal would open its old sheet instead of the person panel
  window.pipeSheet = (function(o){ return function(id, ...a){ const x = (S.pipe || []).find(p => p.property_id === id);
    if (x && !x.lead_id && S.leadsMore === undefined && !window.home91(id)){ mark(id); return loadLeads().catch(() => {}).then(() => { const r = o.call(this, id, ...a); mark(id); return r; }); }
    const r = o.call(this, id, ...a); mark(id); return r; }; })(window.pipeSheet);
  // open the first person once per visit to a list; closing the panel keeps it closed until she comes back to the list
  S.auto93 = S.auto93 || {};
  window.sideGo = (function(o){ return function(k, ...a){ if (k === 'appraisal' || k === 'listed' || k === 'sold') S.auto93[k] = 0; return o.call(this, k, ...a); }; })(window.sideGo);
  window.viewPipeline = (function(o){ return async function(...a){ const r = await o.apply(this, a);
    try { if (desk2() && innerWidth >= 1200 && S.pst !== 'board' && PST[S.pst] && !S.auto93[S.pst] && !document.querySelector('#ov.show')){
        const first = document.querySelector('#main .ltab3.pt64 .lt3[data-pid]'); if (first){ S.auto93[S.pst] = 1; pipeSheet(+first.dataset.pid); } } } catch (e){ console.error(e); }
    return r; }; })(window.viewPipeline);

  // No decision (11 Dec, Hayden: "she got appraised and did nothing"): not Lost, not Another agency. The person goes back to
  // Not ready with a follow up in 3 months (unless one is already booked) and the database moves the deal to no_decision
  // (supabase/migrations/20261211_appraisal_no_decision.sql). Undo puts the appraisal back.
  window.setStage = (function(o){ return async function(id, stage, ...a){
    if (stage !== 'no_decision') return o.call(this, id, stage, ...a);
    const x = (S.pipe || []).find(r => r.property_id === id), l = (x && x.lead_id && window.person91(x.lead_id)) || window.home91(id);
    if (!x || !l) return toast("Couldn't find who this is");
    const px = { stage: x.stage, at: x.no_decision_at }, pl = { status: l.status, follow_up: l.follow_up };
    const fu = l.follow_up && l.follow_up > todayKey() ? l.follow_up : addDaysKey(91);
    const local = (st, f, xs, at) => { [S.leads, S.leadsMore].forEach(arr => (arr || []).forEach(p => { if (p.id === l.id) Object.assign(p, { status: st, follow_up: f }); }));
      if (S.ol && S.ol.id === l.id) Object.assign(S.ol, { status: st, follow_up: f }); x.stage = xs; x.no_decision_at = at; };
    const paint = () => { try { if (S.tab === 'pipeline') paintPipe(); if (S.ol && S.ol.id === l.id) pipeSheet(id); } catch (e){ console.error(e); } };
    local('Not Ready', fu, 'no_decision', new Date().toISOString()); paint();
    try { await api('save_lead', { id: l.id, lead: { status: 'Not Ready', follow_up: fu } }); if (DEMO) await api('set_stage', { property_id: id, stage: 'no_decision' }); }
    catch (e){ local(pl.status, pl.follow_up, px.stage, px.at); paint(); return toast("Didn't save. " + e.message); }
    toast2('No decision. Follow up ' + dayK3(fu).replace(/^\w+ /, ''), 'Undo', async () => { local(pl.status, pl.follow_up, px.stage, px.at); paint();
      try { await api('set_stage', { property_id: id, stage: px.stage }); await api('save_lead', { id: l.id, lead: { follow_up: pl.follow_up || null } }); } catch (e){ toast("Couldn't undo. " + e.message); } }); };
  })(window.setStage);

  // 11 Dec (Hayden: "could we have old and new version on a toggle"): the rebuild (v2/) one tap away, and back from it
  window.sideHTML = (function(o){ return function(...a){ const h = o.apply(this, a);
    const b = `<button class="si2 nv93" onclick="try{localStorage.removeItem('dp_main')}catch(e){}location.href='v2/index.html'+(DEMO?'?demo=1':'')" title="New version">${ic2('star', 20)}<span>New version</span></button>`;
    const i = h.lastIndexOf('<button class="si2'); const j = h.indexOf('Support'), k = j > 0 ? h.lastIndexOf('<button', j) : -1; return k > 0 ? h.slice(0, k) + b + h.slice(k) : h; }; })(window.sideHTML);   // only ever inside the sidebar, beside Support

  // colours Hayden changes in the new version's Colours panel (kept on this device) show here too
  try { const o = JSON.parse(localStorage.getItem('p_colours') || '{}'), r = document.documentElement.style;
    ['tna', 'tns', 'tcb', 'tld', 'tap', 'tgr'].forEach(k => { if (o[k]) r.setProperty('--' + k, o[k]); }); if (o.accent) r.setProperty('--acc', o.accent); } catch {}

  // 11 Dec (Hayden: push the new version's call screen top and facts to the current app): a grey copy tile beside the
  // address, the photo slot without a house drawing, and one joined fact strip with Value in it as the last cell
  const cs = document.createElement('style'); cs.id = 'css93c'; cs.textContent = `
html body #main .cl2 .cp2 .cpl{background:none!important;color:inherit!important;border-radius:0!important;width:20px!important}
html body #main .cr2 .photo2>span>svg{display:none!important}
html body #main .cr2 .rm28.rm52{display:grid!important;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:1px!important;background:#232831!important;height:44px!important;border-top:0!important;border-bottom:1px solid #232831!important;padding:0!important}
html body #main .cr2 .rm28.rm52>span{display:flex!important;align-items:center;justify-content:center;gap:8px;height:44px!important;background:#111419!important;font-size:15px!important;font-weight:600!important;color:#eef1f5!important;white-space:nowrap;border:0!important}
html body #main .cr2 .rm28.rm52>span svg{color:#858e9c}
html body #main .cr2 .rm28.rm52>span.v93{cursor:pointer}html body #main .cr2 .rm28.rm52>span.v93:hover{background:#1a1f27!important}
html body #main .cr2 .xg2.xg2.xg2.xg2.h93{display:none!important}
/* reasons: one full line each (icon, words, strength blocks at the end), never cut off */
html body #main .cl2 .whyl2 .wl2.wl2{display:flex!important;flex-direction:column!important;gap:2px!important;border-radius:8px;overflow:hidden}
html body #main .cl2 .whyl2 .wl2.wl2>.wc2{display:flex!important;flex-direction:row!important;align-items:center!important;gap:12px!important;min-height:44px!important;height:auto!important;padding:6px 12px!important;background:#1a1f26!important;border:0!important;width:auto!important}
html body #main .cl2 .whyl2 .wl2.wl2>.wc2>.ti2{order:0;flex:none}
html body #main .cl2 .whyl2 .wl2.wl2>.wc2>span:not(.ti2):not(.dt52){order:1;flex:1;min-width:0}
html body #main .cl2 .whyl2 .wl2.wl2>.wc2 b{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;font-size:14px!important}
html body #main .cl2 .whyl2 .wl2.wl2>.wc2>.dt52{order:2;flex:none;position:static!important}
/* notes: three lines to start, grows as she types */
html body #main .cl2 label.nw2.nw2.nw2{flex:none!important;height:auto!important;min-height:0!important}
html body #main .cl2 .bar2x.bar2x{margin-top:auto!important}
html body #main .cl2 label.nw2 textarea.note2.note2.note2{height:auto!important;min-height:84px!important;max-height:240px!important;field-sizing:content;flex:none!important;resize:none}
/* their street: stacked rows, the full address */
html body #main .call2 .cr2 .st28 .str28.str28.str28{display:flex!important;flex-direction:column!important;gap:2px!important;grid-template-columns:none!important}
html body #main .call2 .cr2 .st28 .str28.str28.str28>div{width:auto!important}html body #main .call2 .cr2 .st28 .str28.str28.str28>div>b{white-space:nowrap}
html body #main .cr2 .rm28.rm52>span .k93{font-style:normal;font-weight:500;color:#858e9c;margin-right:6px}
html body #main .cr2 .rm28.rm52>div.bb93{display:flex;align-items:center;justify-content:center;gap:18px;height:44px;background:#111419;padding:0 10px;white-space:nowrap}html body #main .cr2 .rm28.rm52 .bbi93{display:inline-flex;align-items:center;gap:6px;font-style:normal;font-size:15px;color:#eef1f5}html body #main .cr2 .rm28.rm52 .bbi93 svg{color:#858e9c;width:16px;height:16px}
html body #main .cr2 button.mr93.mr93{min-height:0!important;padding:0 8px!important;display:flex;align-items:center;justify-content:center;width:100%;height:20px;margin-top:2px;border:0;border-radius:4px;background:none;color:#8b95a3;font-size:12px;font-weight:500;cursor:pointer}
html body #main .cr2 .mr93:hover{color:#eef1f5}html body #main .cr2 .mr93 svg{transition:transform .18s cubic-bezier(.23,1,.32,1)}
html body #main .cr2 .open93>.mr93 svg{transform:rotate(180deg)}
html body #main .cr2 .lab2.h52{display:flex!important;align-items:center}
html body #main .cr2 .shut93>.lab2.h52+*>div:nth-of-type(n+2){display:none!important}
/* 12 Dec: the facts as boxes in a card, label above the value and a small line under (Hayden's photo) */
html body #main .cr2 .rm28.rm52.rm52{margin:0!important;border-radius:0!important;overflow:hidden;height:auto!important;border:0!important}
html body #main .cr2 .rm28.rm52.rm52>span,html body #main .cr2 .rm28.rm52.rm52>div.bb93{height:auto!important;min-height:72px;background:#1a1f26!important;padding:10px 16px!important}
html body #main .cr2 .rm28.rm52.rm52>span.v93{flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;gap:2px!important;white-space:normal;min-width:0}
html body #main .cr2 .rm28.rm52.rm52>span.v93 .k93{font-size:13px;margin:0}
html body #main .cr2 .rm28.rm52.rm52>span.v93 b{font-size:18px;font-weight:700;color:#eef1f5}html body #main .cr2 .rm28.rm52.rm52>span.v93 b.add93{color:#93c0ff}
html body #main .cr2 .rm28.rm52.rm52>span.v93 small{font-size:13px;color:#a3acb9;font-weight:400}
html body #main .cr2 .rm28.rm52.rm52>span.v93:hover{background:#20262e!important}
html body #main .cr2 .rm28.rm52.rm52>div.bb93 .bbi93{font-size:17px;font-weight:700}
html body #main .cr2 .xg2.xg2.xg2{height:auto!important;max-height:none!important;flex:none!important;display:grid!important;grid-template-columns:repeat(auto-fit,minmax(130px,1fr))!important;gap:1px!important;background:#232831!important;border-radius:8px!important;overflow:hidden;margin:12px 24px!important;padding:0!important;border:0!important}
html body #main .cr2 .xg2.xg2.xg2>.xr2{display:flex!important;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:56px;padding:8px 12px!important;background:#1a1f26!important;border:0!important;border-radius:0!important;text-align:left;width:auto!important}
html body #main .cr2 .xg2.xg2.xg2>.xr2:hover{background:#20262e!important}
html body #main .cr2 .xg2.xg2.xg2>.xr2>span{font-size:12px!important;color:#858e9c!important}html body #main .cr2 .xg2.xg2.xg2>.xr2>b{font-size:15px!important;font-weight:600!important}
html body #main .cl2 a.num2{background:var(--acc)!important;border-radius:8px!important}
html body #main .cl2 .bar2x.bar2x{gap:2px!important;border-radius:8px!important;overflow:hidden;flex:none}
html body #main .cl2 .bar2x.bar2x>button{height:64px!important;display:flex!important;flex-direction:column!important;align-items:center;justify-content:center;gap:4px!important;font-size:14px!important;font-weight:700!important;border-radius:0!important}
html body #main .cl2 .bar2x.bar2x>button svg{stroke:color-mix(in srgb,var(--t,var(--c)) 35%,#fff)!important}
html body #main .cl2 .bar2x.bar2x>button .k{display:none!important}
html body #main .cl2 .ends2{display:grid!important;grid-template-columns:1fr 56px!important;gap:2px!important}
html body #main .cl2 .ends2>button{height:44px!important;width:auto!important;border:0!important;background:#232933!important;color:#eef1f5!important;display:flex!important;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:600}
html body #main .cl2 .ends2>button:first-child{border-radius:8px 0 0 8px!important}html body #main .cl2 .ends2>button:last-child{border-radius:0 8px 8px 0!important}
html body #main .cl2 .ends2>button:hover{background:#2a313c!important}
html body #main .cl2 .ends2 .sk93{margin-left:8px}
html body #main .cl2 .nr52{display:flex!important;gap:2px!important}
html body #main .cl2 .nr52 a.num2{border-radius:8px 0 0 8px!important}html body #main .cl2 .nr52 a.num2:last-child{border-radius:8px!important}
html body #main .cl2 .nr52 .id52.id52{border:0!important;border-radius:0 8px 8px 0!important;background:#232933!important;color:#eef1f5!important;align-self:stretch;height:auto!important;min-height:0!important}
html body #main .cl2 .nr52 .id52.id52:hover{background:#2a313c!important}`;
  document.head.appendChild(cs);
  function facts93(){
    // 12 Dec (Hayden): every group on the right (History, Sales, Their street...) shows its first line and an arrow, so
    // the right side never scrolls unless she opens a group; an open group stays open for the next person
    S.grp93 = S.grp93 || {};
    document.querySelectorAll('#main .cr2 .lab2.h52').forEach(h => { if (h.dataset.g93) return; const list = h.nextElementSibling; if (!list) return;
      const n = list.querySelectorAll(':scope>div').length, key = h.textContent.trim(); if (n < 3) return; h.dataset.g93 = 1;
      list.insertAdjacentHTML('afterend', `<button class="mr93" aria-expanded="false"><span></span>${ic2('down', 16)}</button>`);
      const box = h.parentElement, btn = list.nextElementSibling, set = o => { box.classList.toggle('open93', o); box.classList.toggle('shut93', !o); btn.setAttribute('aria-expanded', o); btn.setAttribute('aria-label', o ? 'Show less' : `Show ${n - 1} more`); };
      set(!!S.grp93[key]); btn.onclick = e => { e.stopPropagation(); S.grp93[key] = !S.grp93[key]; set(S.grp93[key]); }; });
    // Hayden, 11 Dec: Block goes, Bought is already in Sales, Value joins beds, baths and cars, and the rest sit in a
    // second joined strip under it (short words, one line each)
    document.querySelectorAll('#main .cr2').forEach(cr => { const g = cr.querySelector('.xg2'), top = cr.querySelector('.rm28.rm52'); if (!g || !top || g.classList.contains('h93')) return;
      const SHORT = { 'Land value': 'Land value', 'Rent guide': 'Rent guide', 'Rental': 'Rental' }, rest = [];
      g.querySelectorAll('.xr2').forEach(x => { const k = ((x.querySelector('span') || {}).textContent || '').trim(), v = ((x.querySelector('b') || {}).textContent || '').trim(), sub = ((x.querySelector('em') || {}).textContent || '').trim();
        if (k === 'Block' || k === 'Bought') return;
        if (!['Value', 'Land value', 'Rent guide', 'Rental', 'Heritage'].includes(k)) return;   // building work (pool and the like) removed, Hayden 11 Dec
        const c = document.createElement('span'); c.className = 'v93'; c.title = [k, v, sub].filter(Boolean).join(' ');
        // Value and Land value are one cell (Hayden: they're too alike): her value when set, otherwise the land value
        if (k === 'Value'){ c.setAttribute('role', 'button'); c.tabIndex = 0; c.dataset.v93 = /^add$/i.test(v) ? '' : v; c.onclick = () => x.click(); c.onkeydown = e => { if (e.key === 'Enter') x.click(); }; top.appendChild(c); return; }
        if (k === 'Land value'){ top.dataset.land = v; top.dataset.landSub = sub; return; }
        if (SHORT[k] || k === 'Heritage'){ const extra = k === 'Land value' && /%/.test(sub) ? ' ' + sub.split(' ')[0] : '';
          c.innerHTML = `<i class="k93">${esc(SHORT[k] || k)}</i><b>${esc(v)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`; }
        else { const w = k.split(' ').pop(); c.innerHTML = `<i class="k93">${esc(w[0].toUpperCase() + w.slice(1))}</i>${esc(sub || v)}`; }   // building work: "Pool approved"
        rest.push(c); });
      const vc = top.querySelector('[data-v93]'); if (vc){ const own = vc.dataset.v93, land = top.dataset.land;
        vc.innerHTML = own ? `<i class="k93">Value</i><b>${esc(own)}</b>` : land ? `<i class="k93">Land value</i><b>${esc(land)}</b>${top.dataset.landSub ? `<small>${esc(top.dataset.landSub)}</small>` : ''}` : `<i class="k93">Value</i><b class="add93">Add</b>`; if (!own && land) vc.title = 'Land value ' + land + '. Tap to add your value'; }
      rest.forEach(c => top.appendChild(c));   // one row only (Hayden)
      // beds, baths and cars: one cell, icons and numbers only (Hayden)
      const room = [...top.children].filter(x => !x.classList.contains('v93') && /\b(bed|bath|car)s?\b/i.test(x.textContent));
      if (room.length > 1){ const one = document.createElement('div'); one.className = 'bb93'; one.title = room.map(x => x.textContent.trim()).join(', ');
        one.innerHTML = room.map(x => `<i class="bbi93">${(x.querySelector('svg') || {}).outerHTML || ''}<b>${esc((x.textContent.match(/\d+/) || ['0'])[0])}</b></i>`).join('');
        room[0].before(one); room.forEach(x => x.remove()); }
      g.classList.add('h93'); });
    document.querySelectorAll('#main .cl2 .ends2>button:first-child').forEach(b => { if (!b.querySelector('.sk93')) b.insertAdjacentHTML('beforeend', '<span class="sk93">Skip</span>'); }); }
  window.drawCall2 = (function(o){ return function(...a){ const r = o.apply(this, a); try { facts93(); } catch (e){ console.error(e); } return r; }; })(window.drawCall2);
  new MutationObserver(() => { try { facts93(); } catch {} }).observe(document.getElementById('main') || document.body, { childList: true, subtree: true });
})();
