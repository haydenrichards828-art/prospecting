// The organisation standard (11 Dec 2026, claude/organisation-standard.md in the Prospect project). Every screen that
// shows a person shows the same role tag and stage tag, edited in one place (the person panel) with one picker, and
// every deal (appraisal, listing, sale) opens the person panel with the deal at the top, not a separate sheet.
(function(){
  const ROLES = [['Potential Vendor', 'Seller', 'se'], ['Buyer', 'Buyer', 'by'], ['Buyer/Vendor', 'Buying and selling', 'bo'],
    ['Investor', 'Investor', 'iv'], ['Past Client', 'Past client', 'ot'], ['Other', 'Other', 'ot']];
  const STC = { 'Lead': '#60a5fa', 'Appraisal Booked': '#f59e0b', 'Appraisal': '#a78bfa', 'Listed': '#22c55e', 'Sold': '#14b8a6',
    'Purchased': '#38bdf8', 'Listed Elsewhere': '#94a3b8', 'Not Ready': '#64748b', 'Do Not Contact': '#ef4444' };
  const ON_DEAL = ['Appraisal Booked', 'Appraisal', 'Listed', 'Sold', 'Listed Elsewhere'];
  const roleOf = v => ROLES.find(r => r[0] === v);
  const everyone = () => [...(S.leads || []), ...(S.leadsMore || [])];
  const person = id => id ? everyone().find(x => x.id === id) || null : null;
  const byHome = pid => pid ? everyone().find(l => l.property_id === pid) || null : null;
  const deal = pid => pid ? (S.pipe || []).find(x => x.property_id === pid) || null : null;
  const stName = s => (LST2.find(x => x[0] === (s || 'Lead')) || [0, s || 'Lead'])[1];
  Object.assign(window, { person91: person, home91: byHome });

  // ---- the two tags ----
  window.role91 = l => { const r = l && roleOf(l.lead_type); return r ? `<em class="r91 ${r[2]}">${esc(r[1])}</em>` : ''; };
  window.stage91 = l => { const s = (l && l.status) || 'Lead'; return `<em class="s91" style="--c:${STC[s] || '#94a3b8'}"><i></i>${esc(stName(s))}</em>`; };
  window.tags91 = l => l ? role91(l) + stage91(l) : '';

  // ---- one role picker (the panel's role tag) ----
  window.rolePick91 = function(btn, id){ const l = person(id); if (!l) return;
    pick71(btn, { search: false, small: true, width: 220, sel: l.lead_type, sections: [{ items: ROLES.map(r => ({ v: r[0], label: r[1], dot: false })) }],
      onPick: v => { close71(); setRole(l, v, true); } }); };
  window.ty87 = btn => rolePick91(btn, (S.ol || {}).id);
  const C87 = { se: 'se87', by: 'by87', bo: 'bo87', iv: 'iv87', ot: 'pa87' };
  async function setRole(l, v, undo){ const prev = l.lead_type; if (v === prev) return; setLocal(l.id, { lead_type: v }); paintRole(l.id);
    try { await api('save_lead', { id: l.id, lead: { lead_type: v } }); if (undo) toast2('Saved', 'Undo', () => setRole(person(l.id), prev, false)); }
    catch (e){ setLocal(l.id, { lead_type: prev }); paintRole(l.id); toast("Didn't save. " + e.message); } }
  const setLocal = (id, f) => [S.leads, S.leadsMore].forEach(a => (a || []).forEach(x => { if (x.id === id) Object.assign(x, f); }));
  function paintRole(id){ const l = person(id), r = l && roleOf(l.lead_type);
    if (S.ol && S.ol.id === id){ const b = document.querySelector('#sheet .ty87'); if (b){ b.className = 'ty87 ' + (r ? C87[r[2]] : 'q87'); b.textContent = r ? r[1] : 'Seller or buyer?'; }
      const sel = document.getElementById('d_lead_type'); if (sel && l) sel.value = l.lead_type || '';
      try { const o = JSON.parse(S.olOrig.details); o.lead_type = l.lead_type; S.olOrig.details = JSON.stringify(o); } catch {} }
    try { if (S.tab === 'leads' && window.drawLeads) drawLeads(); else if (S.tab === 'pipeline' && window.paintPipe) paintPipe(); } catch {} }

  // ---- the panel's stage tag takes the stage's colour, the same as everywhere else ----
  function paintStage(){ const c = document.querySelector('#sheet .st70'), l = S.ol && person(S.ol.id); if (!c || !l) return;
    c.style.setProperty('--c', STC[l.status || 'Lead'] || '#94a3b8'); const b = c.querySelector('b'); if (b) b.textContent = stName(l.status); }
  window.lrPick = (function(o){ return function(id, field, ...a){ const r = o.call(this, id, field, ...a); if (field === 'status') setTimeout(paintStage, 0); return r; }; })(window.lrPick);

  // ---- Leads list: role tag after the name; About by role; timeframe and when we last spoke under it ----
  function aboutText(l){ const r = (roleOf(l.lead_type) || [])[2], wants = hasCriteria(l.buy) ? about14(l).x : '', mot = String(l.motivation || '').replace(/\s+/g, ' ').trim();
    return r === 'by' ? wants : r === 'bo' ? [wants, mot].filter(Boolean).join(' · ') : (mot || (r ? '' : wants)); }
  const spoke = l => l.last_contact ? 'Spoke ' + ago14(l.last_contact).toLowerCase() : 'Not spoken to yet';
  const tfOf = l => window.tfLabel40 ? tfLabel40(l.timeframe) : '';
  window.leadsTable3 = (function(o){ return function(ls, ...a){ const h = o.call(this, ls, ...a), d = document.createElement('div'); d.innerHTML = h;
    d.querySelectorAll('.lt3[data-id]').forEach(row => { const l = person(+row.dataset.id) || (ls || []).find(x => x.id === +row.dataset.id); if (!l) return;
      const b = row.querySelector('.nn14 > b'); if (b && !row.querySelector('.r91')) b.insertAdjacentHTML('afterend', role91(l) + (l.status === 'Not Ready' ? stage91(l) : ''));
      const ab = row.querySelector('.ab15'); if (!ab) return;
      const txt = aboutText(l);
      let m = ab.querySelector('.sp42'); if (!m){ m = document.createElement('i'); m.className = 'sp42'; ab.appendChild(m); }
      m.textContent = [tfOf(l), spoke(l)].filter(Boolean).join(' · ');
      let x = ab.querySelector(':scope > span'); if (txt){ if (!x){ x = document.createElement('span'); ab.appendChild(x); } x.textContent = txt; x.title = txt; x.className = ''; } else if (x) x.remove(); });
    return d.innerHTML; }; })(window.leadsTable3);

  // the phone list is cards: the same tags, the same About, and the last note when there is nothing about them yet
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a); if (desk2() || S.lview === 'listings') return r;
    try { document.querySelectorAll('#main .lr42').forEach(row => { if (row.querySelector('.nm91')) return; const m = /openLead\((\d+)\)/.exec(row.getAttribute('onclick') || ''), l = m && person(+m[1]); if (!l) return;
      const b = row.querySelector('.rt2 > b'); if (b){ const w = document.createElement('span'); w.className = 'nm91'; b.before(w); w.appendChild(b); w.insertAdjacentHTML('beforeend', role91(l) + (l.status === 'Not Ready' ? stage91(l) : '')); }
      const ab = row.querySelector('.ab42'), em = ab && ab.querySelector('em'), i = ab && ab.querySelector('i'), tf = tfOf(l);
      if (em){ if (tf){ em.textContent = tf; em.classList.remove('by'); } else em.remove(); } if (i) i.textContent = spoke(l);
      const nt = (l.notes || [])[0], body = nt ? String(nt.body || '').replace(/\s+/g, ' ').trim() : '', txt = aboutText(l), rt = row.querySelector('.rt2');
      let x = row.querySelector('.nt42b'); if (!x && rt && (txt || body)){ x = document.createElement('span'); x.className = 'nt42b'; rt.appendChild(x); }
      if (x){ if (txt) x.textContent = txt; else if (body) x.innerHTML = `<time>${esc(dayMon(nt.at || nt.created_at || ''))}</time> ${esc(body)}`; else x.remove(); } }); } catch (e){ console.error(e); }
    return r; }; })(window.drawLeads);

  // ---- Pipeline board: every card about a person shows their role tag ----
  window.card3 = (function(o){ return function(c, ...a){ const h = o.call(this, c, ...a); try {
      const m = /openLead\((\d+)\)/.exec(c.open || ''), p = /pipeSheet\((\d+)\)/.exec(c.open || '');
      const l = m ? person(+m[1]) : p ? (person((deal(+p[1]) || {}).lead_id) || byHome(+p[1])) : null; if (!l || !roleOf(l.lead_type)) return h;
      const d = document.createElement('div'); d.innerHTML = h; const cd = d.firstElementChild; if (!cd) return h;
      let cs = cd.querySelector('.cs59'); if (!cs){ cs = document.createElement('div'); cs.className = 'cs59'; cd.appendChild(cs); }
      if ('buyer' in c) cs.innerHTML = ''; cs.insertAdjacentHTML('beforeend', role91(l)); cd.classList.add('r91c');
      return d.innerHTML; } catch { return h; } }; })(window.card3);

  // ---- one panel: an appraisal, listing or sale opens the person, with the deal at the top ----
  const PLAB = { appraisal: 'Appraisal', listed: 'Listing', sold: 'Sold', withdrawn: 'Withdrawn', listed_other: 'Listed elsewhere', lost: 'Lost', no_decision: 'No decision' };
  const day = k => k ? dayK3(k).replace(/^\w+ /, '') : '';
  const dayOf = iso => iso ? day(sydInput(new Date(iso)).slice(0, 10)) : '';
  const price = x => x.appr_low ? money(+x.appr_low) + (x.appr_high && +x.appr_high !== +x.appr_low ? ' to ' + money(+x.appr_high) : '') : '';
  const tile = (ic, k, v, on, add) => `<button class="t91" onclick="${on}">${ic2(ic, 16)}<span><i>${esc(k)}</i><b class="${add === 'od' || add === 'td' ? add : add ? 'add' : ''}">${esc(v)}</b></span></button>`;
  // 11 Dec (Hayden: "make sure there's context, because things like booking and appraisals are needed if you are in appraisals"):
  // the deal block says what matters at that stage. Booked: when, how far away, our estimate. Appraised: our price, their hope,
  // who else, deciding by. Listed: days on market and when we last spoke. Sold: when and how long it took. Results are one joined bar.
  const rel = iso => { const n = dueIn(sydInput(new Date(iso)).slice(0, 10)); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 1 ? `In ${n} days` : `${-n} days ago`; };
  const days = n => n === 1 ? '1 day' : n + ' days';
  const RES = { listed: 'go', sold: 'go', appraisal: 'go', listed_other: 'mid', withdrawn: 'mid', no_decision: 'mid', lost: 'bad' };   // PNEXT puts negatives left, positives right (a hard rule)
  function section(l, x){ const pid = x.property_id, s = x.stage, src = SOURCES[x.source || 'calls'] || 'Other', t = [], ap = `apprEdit39(${pid})`;
    if (s === 'appraisal' && !x.appraised_on){
      // done (their stage says so, or the time has passed) but no result yet: the result is what's needed, not the estimate
      const at = x.appt_at, late = (window.apprNoResult39 && apprNoResult39(x)) || l.status === 'Appraisal';
      if (at || !late) t.push((at ? tile('cal', late ? 'Booked' : 'Booked, ' + rel(at).toLowerCase(), apptTxt2(at), `ff40(${l.id},'ap')`, rel(at) === 'Today' && !late ? 'td' : '') : tile('cal', 'Booked', 'Add time', `ff40(${l.id},'ap')`, 1)).replace('class="t91"', 'class="t91 bk"'));
      if (late) t.push(tile('chart', 'Result', 'Add the result', ap, 'od'));
      else t.push(tile('trend', 'Our estimate', x.value_est ? price2(+x.value_est) : 'Add', `valueSet23(${pid},'pipe')`, !x.value_est));
    } else if (s === 'appraisal'){
      const hope = +(l.expect_price || x.expect_price) || 0, top = +(x.appr_high || x.appr_low) || 0, over = hope && top && hope > top ? Math.round((hope - top) / top * 100) : 0;
      t.push(tile('chart', 'Our price', price(x) || 'Add', ap, !price(x)));
      // their price is already in What we know, so here it is the gap between it and ours (the usual reason an appraisal doesn't list)
      t.push(tile('trend', 'Gap', !hope ? 'Add their price' : !top ? 'Add our price' : over ? `+${price2(hope - top)} (${over}%)` : 'Within our price', !hope ? `ff40(${l.id},'pr')` : ap, !hope || !top ? 1 : over > 10 ? 'od' : ''));
      t.push(tile('users', 'Up against', x.rivals ? x.rivals.split(',').map(r => r.trim()).filter(Boolean).join(', ') : 'No one', ap));
      t.push(tile('flag', 'Deciding by', x.decide_by ? day(x.decide_by) : 'Add', ap, !x.decide_by ? 1 : x.decide_by < todayKey() ? 'od' : ''));
    } else if (s === 'listed'){ const n = x.listed_at ? Math.max(0, Math.round((Date.now() - Date.parse(x.listed_at)) / 864e5)) : null;
      // a listing nobody has spoken to in a week is flagged, the same rule that makes it Overdue on Listings
      const last = [l.last_contact, x.last_call && sydInput(new Date(x.last_call)).slice(0, 10)].filter(Boolean).sort().pop(), q = last ? Math.round((Date.now() - Date.parse(last + 'T12:00:00')) / 864e5) : null;
      t.push(tile('star', 'On market', n == null ? 'Not known' : days(n), ''));
      t.push(tile('phone', 'Last spoke', last ? ago14(last) : 'Not yet', '', q == null || q >= 7 ? 'od' : ''));
      if (price(x)) t.push(tile('chart', 'Our price', price(x), ap));
    } else { const at = x[{ sold: 'sold_at', withdrawn: 'withdrawn_at', listed_other: 'listed_other_at', lost: 'lost_at', no_decision: 'no_decision_at' }[s]];
      t.push(tile(s === 'sold' ? 'tag' : 'x', PLAB[s], dayOf(at) || 'Date not set', ''));
      if (s === 'sold' && x.listed_at) t.push(tile('star', 'On market', at ? days(Math.max(0, Math.round((Date.parse(at) - Date.parse(x.listed_at)) / 864e5))) : dayOf(x.listed_at), ''));
      else if (price(x)) t.push(tile('chart', 'Our price', price(x), '')); }
    const acts = (PNEXT[s] || []).map(([s2, lb]) => `<button class="a91 ${RES[s2] || 'go'}" onclick="setStage(${pid},'${s2}')">${esc(lb)}</button>`).join('');
    return `<div class="dl91${acts ? ' ha91' : ''}" data-pid="${pid}"><div class="dh91"><b>${esc(PLAB[s] || 'Deal')}</b><button class="sr91" onclick="src91(this,${pid})" title="Came from">From ${esc(src.toLowerCase())}${ic2('down', 12)}</button></div><div class="dg91 n${Math.min(t.length, 4)}">${t.join('')}</div>${acts ? `<div class="da91">${acts}</div>` : ''}</div>`; }
  function deal91(){ const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('lsheet') || !S.ol) return;
    const l = person(S.ol.id), x = l && deal(l.property_id), old = sh.querySelector('.dl91');
    if (!S.pipe && l && l.property_id && ON_DEAL.includes(l.status)){ S.pipe = []; api('pipeline').then(p => { S.pipe = p.rows || []; S.pipeAt = Date.now(); deal91(); }).catch(() => { S.pipe = null; }); }
    const show = !!(x && (S.olCtx91 === x.property_id || ON_DEAL.includes(l.status)));
    sh.classList.toggle('dl91on', show); paintStage();
    if (!show){ if (old) old.remove(); return; }
    const html = section(l, x); if (old){ old.outerHTML = html; return; }
    const ff = sh.querySelector('#ff40'), hd = sh.querySelector(':scope > .lhead');
    if (ff) ff.insertAdjacentHTML('beforebegin', html); else if (hd) hd.insertAdjacentHTML('afterend', html); }
  window.deal91 = deal91;
  window.src91 = function(btn, pid){ const x = deal(pid); if (!x) return;
    pick71(btn, { search: false, small: true, width: 220, sel: x.source || 'calls', sections: [{ items: Object.entries(SOURCES).map(([v, label]) => ({ v, label, dot: false })) }],
      onPick: async v => { close71(); const prev = x.source; if (v === prev) return; x.source = v; deal91();
        try { await api('set_source', { property_id: pid, source: v }); toast2('Saved', 'Undo', async () => { x.source = prev; deal91(); await api('set_source', { property_id: pid, source: prev }); }); }
        catch (e){ x.source = prev; deal91(); toast("Didn't save. " + e.message); } } }); };
  window.pipeSheet = (function(o){ return function(id, ...a){ const x = deal(id), lid = x && (x.lead_id || (byHome(id) || {}).id);
    if (!lid) return o.call(this, id, ...a);   // a deal with nobody attached keeps its own sheet (it offers Make a lead)
    S.ctx91 = id; return openLead(lid); }; })(window.pipeSheet);
  window.openLead = (function(o){ return function(...a){ S.olCtx91 = S.ctx91 || null; S.ctx91 = null; const r = o.apply(this, a);
    try { deal91(); } catch (e){ console.error(e); }
    // the edit form's Type list uses the same names as the role tag
    try { document.querySelectorAll('#d_lead_type option').forEach(op => { const v = op.value, x = roleOf(v); if (x){ op.setAttribute('value', v); op.textContent = x[1]; } }); } catch {}
    return r; }; })(window.openLead);
  // the person follows their deal straight away on screen (the database does the same, js/90)
  function follow(l, x){ let s = l.status || 'Lead'; if (s === 'Do Not Contact') return;
    if (x.stage === 'appraisal'){ const done = !!(x.appraised_on || x.appr_low); if (!['Appraisal Booked', 'Appraisal'].includes(s) || (done && s === 'Appraisal Booked')) s = done ? 'Appraisal' : 'Appraisal Booked'; }
    else if (x.stage === 'listed') s = 'Listed'; else if (x.stage === 'sold') s = 'Sold'; else if (x.stage === 'listed_other') s = 'Listed Elsewhere';
    else if (ON_DEAL.includes(s)) s = 'Not Ready';
    setLocal(l.id, { status: s }); if (S.ol && S.ol.id === l.id) S.ol.status = s; }
  window.setStage = (function(o){ return async function(id, ...a){ const r = await o.call(this, id, ...a);
    try { const x = deal(id), l = S.ol && person(S.ol.id); if (x && l && l.property_id === id){ follow(l, x); deal91(); } } catch (e){ console.error(e); } return r; }; })(window.setStage);

  // ---- Stock: Dignam's homes for sale are their own page, not part of the pipeline ----
  const pipe = SIDE.find(x => x[0] === 'pipe');
  if (pipe && pipe[3]) pipe[3] = pipe[3].filter(k => k[0] !== 'props');
  if (!SIDE.some(x => x[0] === 'props')) SIDE.splice(SIDE.indexOf(pipe) + 1, 0, ['props', 'Stock', 'house']);
  const onStock = () => !S.searching && S.tab === 'leads' && S.lview === 'listings';
  window.tabName = (function(o){ return function(){ const t = o(); return t === 'Properties' ? 'Stock' : t; }; })(window.tabName);
  window.sideHTML = (function(o){ return function(...a){ let h = o.apply(this, a);
    if (onStock()) h = h.replace('<div class="grp2 open">', '<div class="grp2">').replace(/<button class="si2 on"( onclick="if\(S\.tab==='pipeline')/, '<button class="si2"$1');
    return h; }; })(window.sideHTML);
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a);
    try { if (onStock()){ const hh = document.querySelector('#main .ph2 h1'); if (hh && hh.textContent === 'Properties') hh.textContent = 'Stock'; document.title = 'Stock'; } } catch {}
    return r; }; })(window.drawLeads);
  window.tbMore2 = (function(o){ return function(...a){ const r = o.apply(this, a);
    const row = document.querySelector('#sheet .pr68'); if (row){ const b = row.querySelector('.rt2 b'); if (b) b.textContent = 'Stock'; const sb = row.querySelector('.rt2 > span'); if (sb) sb.remove(); }
    return r; }; })(window.tbMore2);

  // ---- the call screen: when the owner is already one of our people, their tags sit beside the name ----
  window.drawCall2 = (function(o){ return function(...a){ const r = o.apply(this, a);
    try { const c = typeof curCall === 'function' && curCall(), l = c && byHome(c.property_id);
      document.querySelectorAll('#main h1.edn2').forEach(h => { const n = h.nextElementSibling; if (n && n.classList.contains('pt91')) n.remove();
        if (l && h.offsetParent) h.insertAdjacentHTML('afterend', `<span class="pt91">${tags91(l)}</span>`); }); } catch {}
    return r; }; })(window.drawCall2);
})();
