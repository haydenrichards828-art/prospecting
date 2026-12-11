// Being organised (11 Dec 2026, Hayden picked these): everyone open has a follow up date, and duplicate people
// can be merged into one. Quiet deals are flagged in the deal section (js/91); the database side is
// supabase/migrations/20261211_organised.sql.
(function(){
  const person = id => (window.person91 ? person91(id) : (S.leads || []).find(x => x.id === id));
  // ---- 1. closing an open person with no follow up date asks for one first (once; closing again still closes) ----
  const asked = new Set();
  function needsDate(){ const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('lsheet') || !S.ol || !S.ol.id) return false;
    const l = person(S.ol.id); return !!l && ['Lead', 'Not Ready'].includes(l.status || 'Lead') && !l.follow_up && !S.ol.follow_up && !asked.has(l.id); }
  function ask(e){ asked.add(S.ol.id); e.preventDefault(); e.stopImmediatePropagation(); const b = document.querySelector('#sheet .fu87'); if (b) b.click(); toast('Pick when to follow up'); }
  document.addEventListener('click', e => { const t = e.target; if (!(t instanceof Element)) return;
    const shut = t.id === 'ov' || !!t.closest('#sheet .lact:not(.fs73)') && !!t.closest('#sheet .lact').querySelector('.ti-x');
    if (shut && needsDate()) ask(e); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('.pk71, .ad74, [class*="drop74"]') && needsDate()) ask(e); }, true);

  // ---- 4. possible duplicates show under the name, with Merge ----
  async function dupes(id){ if (window.DEMO_ON || !window.int76) return; let rows;
    try { rows = (await int76('dupes', { id })).rows || []; } catch { return; }
    const sh = document.getElementById('sheet'); if (!sh || !S.ol || S.ol.id !== id) return; sh.querySelector('.dp92')?.remove(); if (!rows.length) return;
    const html = `<div class="dp92">${rows.map(r => `<div>${ic2('users', 14)}<span><i>${esc(r.why)}</i> ${esc(r.name)}</span><button onclick="merge92(${id},${r.id},this)">Merge</button></div>`).join('')}</div>`;
    const hd = sh.querySelector('.lhead'); if (hd) hd.insertAdjacentHTML('afterend', html); }
  window.merge92 = async function(a, b, btn){ const o = person(b), nm = (o && (o.name || o.address)) || 'them';
    if (!(await uiAsk(`Merge ${nm} into this person?`, { ok: 'Merge' }))) return; if (btn) btn.disabled = true;
    try { const r = await int76('merge', { a, b }); S.leads = null; await loadLeads(); openLead(r.id); toast('Merged');
      if (S.tab === 'leads' && window.drawLeads) drawLeads(); else if (window.render) render(); }
    catch (e){ if (btn) btn.disabled = false; toast("Couldn't merge. " + e.message); } };
  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); if (id) setTimeout(() => dupes(id), 0); return r; }; })(window.openLead);
})();
