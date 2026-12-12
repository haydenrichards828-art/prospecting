// A link that opens one lead (12 Dec): index.html?lead=ID opens them, &do=refer then opens Refer them.
// The new version uses it for the parts it hasn't rebuilt yet, so nothing it can't do is lost.
// 13 Dec, the board in the new version: ?add=lead|appraisal|listed opens the add form, ?home=ID opens a home's own sheet,
// and &do=move-appraisal or move-listed opens the move form for a lead whose address it can't read.
(function(){
  const q = new URLSearchParams(location.search), add = q.get('add'), home = +q.get('home'); if (!add && !home) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let n = 0; const t = setInterval(async () => { if (++n > 40) return clearInterval(t); if (!S.token || typeof openAddPipe !== 'function') return;
    clearInterval(t); try { if (add === 'lead') { go('leads'); openLead(null); } else if (add) { openAddPipe(add); }
      else { S.pst = 'board'; go('pipeline'); if (!S.pipe) S.pipe = (await api('pipeline')).rows || []; if (!S.leads) await loadLeads().catch(() => {}); pipeSheet(home); } } catch {} }, 250);
})();
(function(){
  const q = new URLSearchParams(location.search), id = +q.get('lead'), what = q.get('do'); if (!id) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let n = 0; const t = setInterval(async () => { if (++n > 40) return clearInterval(t); if (!S.token || typeof openLead !== 'function') return;
    clearInterval(t); try { if (!S.leads) await loadLeads(); go('leads'); await openLead(id); if (what === 'refer' && typeof lmenuGo === 'function') setTimeout(() => lmenuGo('refer'), 300);
      if (/^move-(appraisal|listed)$/.test(what || '')) { closeOv(); leadMove6(id, what.slice(5)); } } catch {} }, 250);
})();
