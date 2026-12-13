// A link that opens one lead (12 Dec): index.html?lead=ID opens them, &do=refer then opens Refer them.
// The new version uses it for the parts it hasn't rebuilt yet, so nothing it can't do is lost.
// 13 Dec, the board in the new version: ?add=lead|appraisal|listed opens the add form, ?home=ID opens a home's own sheet,
// and &do=move-appraisal or move-listed opens the move form for a lead whose address it can't read.
(function(){
  const q = new URLSearchParams(location.search), add = q.get('add'), home = +q.get('home'); if (!add && !home) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let n = 0; const t = setInterval(async () => { if (++n > 40) return clearInterval(t); if (!S.token || typeof openAddPipe !== 'function') return;
    clearInterval(t); try { if (add === 'lead') { go('leads'); openLead(null); } else if (add === 'call') { go('calls'); addPerson2(); } else if (add) { openAddPipe(add); }
      else { S.pst = 'board'; go('pipeline'); if (!S.pipe) S.pipe = (await api('pipeline')).rows || []; if (!S.leads) await loadLeads().catch(() => {}); pipeSheet(home); } } catch {} }, 250);
})();
(function(){
  const q = new URLSearchParams(location.search), id = +q.get('lead'), what = q.get('do'); if (!id) return;
  history.replaceState(null, '', location.pathname + location.hash);
  let n = 0; const t = setInterval(async () => { if (++n > 40) return clearInterval(t); if (!S.token || typeof openLead !== 'function') return;
    clearInterval(t); try { if (!S.leads) await loadLeads(); go('leads'); await openLead(id); if (what === 'refer' && typeof lmenuGo === 'function') setTimeout(() => lmenuGo('refer'), 300);
      if (/^move-(appraisal|listed)$/.test(what || '')) { closeOv(); leadMove6(id, what.slice(5)); } } catch {} }, 250);
})();

// 13 Dec, Calls in the new version: ?call=ID&do=text|solicitor|edit opens that person on the call screen and then the
// part not rebuilt yet; ?tab=settings (&do=integrations|import) or ?tab=calls&do=booked opens those screens.
(function(){
  const q = new URLSearchParams(location.search), call = +q.get('call'), tab = q.get('tab'), what = q.get('do'), el = +q.get('elist'); if (!call && !tab && !el && what !== 'newsheet') return;
  history.replaceState(null, '', location.pathname + location.hash);
  let n = 0; const t = setInterval(() => { if (++n > 60) return clearInterval(t); if (!S.token || typeof go !== 'function') return;
    if (call && !(typeof queue === 'function' && queue().some(x => x.property_id === call))) return;
    clearInterval(t); try {
      if (tab === 'settings'){ go('settings'); if (what === 'integrations') setTimeout(() => window.set76 && set76('int'), 300); else if (what === 'import') setTimeout(() => window.setImport && setImport(), 300); return; }
      if (what === 'newsheet'){ go('calls'); return setTimeout(() => window.newSheet5 && newSheet5(), 300); }
      if (el){ go('calls'); return setTimeout(() => window.openEList && openEList(el), 300); }
      if (tab === 'calls' && what === 'booked') { go('calls'); return setTimeout(() => window.upcomingCB && upcomingCB(), 300); }
      if (call){ go('calls'); open2(call); setTimeout(() => { if (what === 'text') textSheet2(call); else if (what === 'solicitor') addSolicitor(call); else if (what === 'edit') editContact2(call); }, 300); }
    } catch {} }, 250);
})();
