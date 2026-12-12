// A link that opens one lead (12 Dec): index.html?lead=ID opens them, &do=refer then opens Refer them.
// The new version uses it for the parts it hasn't rebuilt yet, so nothing it can't do is lost.
(function(){
  const q = new URLSearchParams(location.search), id = +q.get('lead'), what = q.get('do'); if (!id) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let n = 0; const t = setInterval(async () => { if (++n > 40) return clearInterval(t); if (!S.token || typeof openLead !== 'function') return;
    clearInterval(t); try { if (!S.leads) await loadLeads(); go('leads'); await openLead(id); if (what === 'refer' && typeof lmenuGo === 'function') setTimeout(() => lmenuGo('refer'), 300); } catch {} }, 250);
})();
