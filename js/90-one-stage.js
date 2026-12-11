// One stage (11 Dec 2026). The database keeps a person's stage and the deal on their home the same
// (supabase/migrations/20261211_one_stage.sql). This is the app side of that rule.
(function(){
  const DEAL = { 'Appraisal Booked': 'appraisal', 'Appraisal': 'appraisal', 'Listed': 'listed', 'Sold': 'sold', 'Listed Elsewhere': 'listed_other' };
  window.DEAL90 = DEAL;
  // Appraisal booked is on the board now, like Appraisal done always was
  if (typeof MOVE6 === 'object') MOVE6['Appraisal Booked'] = ['appraisal', 'Moved to Appraisals'];

  // a deal stage needs a home, so with no home the add form opens instead of saving a stage the board can't show
  const homeless = (id, v) => { const l = (S.leads || []).find(x => x.id === id); return !!(l && !l.property_id && DEAL[v]); };
  async function needHome(id, v){ await leadMove6(id, DEAL[v]);
    // the move marks them Appraisal done; a booking says booked (refused by the database while the add form is still open)
    if (v === 'Appraisal Booked') try { await api('lead_note', { id, body: '', status: v }); } catch {} }
  window.lrPick = (function(o){ return function(id, field, val, ...a){
    if (field === 'status' && homeless(id, val)) return needHome(id, val);
    return o.call(this, id, field, val, ...a); }; })(window.lrPick);
  window.leadStatus6 = (function(o){ return function(id, val, ...a){
    if (homeless(id, val)){ closeOv(); return needHome(id, val); }
    return o.call(this, id, val, ...a); }; })(window.leadStatus6);

  // a stage change on a person can open, move or close their deal, so the board reloads after one
  const onBoard = l => l && l.property_id && (S.pipe || []).some(p => p.property_id === l.property_id);
  window.api = (function(o){ return async function(action, body, ...a){ const r = await o.call(this, action, body, ...a);
    if (action === 'lead_note' && body && body.status){ const l = (S.leads || []).find(x => x.id === body.id);
      if (DEAL[body.status] || onBoard(l)) setTimeout(async () => { try { const p = await o('pipeline'); S.pipe = p.rows || S.pipe; S.pipeAt = Date.now();
        if (S.tab === 'pipeline' && window.paintPipe) paintPipe(); } catch {} }, 0); }
    return r; }; })(window.api);
})();
