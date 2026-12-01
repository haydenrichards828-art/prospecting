// Undo on every change (1 Dec). A change shows straight away and goes to the server 7 seconds later, so Undo just puts
// it back and the server never sees it: no dates half undone, no number left on the do not call list. Anything else sent
// to the server sends the waiting changes first, and leaving the app (or switching to the phone to dial) sends them too.
(function(){
  const WAIT = 7000, Q = [], QUIET = /^(ping|work_event|seen_matches)$/;
  const inner = window.api;
  function send(it, via){ const i = Q.indexOf(it); if (i < 0) return Promise.resolve(); Q.splice(i, 1); clearTimeout(it.t);
    return Promise.resolve().then(() => it.run(via || inner)).then(() => { if (!via && it.done) it.done(); },
      e => { if (via) return; try { it.undo(); } catch (_){} toast(e && e.message ? e.message : "That didn't save."); }); }
  // msg: what changed. run(call): sends it, using call(action, body). undo(): puts the screen back. done(): after it saves
  window.later36 = function(msg, run, undo, done){ const it = { run, undo, done }; Q.push(it); it.t = setTimeout(() => send(it), WAIT);
    toast(msg, () => { const i = Q.indexOf(it); if (i < 0) return toast('Too late to undo, that has saved');
      Q.splice(i, 1); clearTimeout(it.t); undo(); toast('Undone'); });
    return it; };
  window.flush36 = () => Promise.all(Q.slice().map(it => send(it)));
  window.api = async function(action, ...rest){ if (Q.length && !QUIET.test(String(action))) await flush36(); return inner.call(this, action, ...rest); };
  const out = () => { if (!Q.length || DEMO) return;
    const via = (action, body = {}) => fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action, ...body }) });
    Q.slice().forEach(it => send(it, via)); };
  addEventListener('pagehide', out);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') out(); });

  // ---- stage moves (menu, board drag, lead sheet): shown at once, Undo puts the card back ----
  const ASK = { sold: ['Mark as Sold?', 'Yes, sold'], lost: ['Mark as Lost?', 'Yes, lost'], withdrawn: ['Mark as Withdrawn?', 'Yes, withdrawn'], listed_other: ['Listed with another agency?', 'Yes, another agency'], listed: ['Listed with Dignam?', 'Yes, listed'] };
  window.setStage = async function(id, stage, notes){ const x = (S.pipe || []).find(r => r.property_id === id), prev = x && { ...x };
    const moving = !x || x.stage !== stage;
    if (moving && ASK[stage] && !(await uiAsk(`${ASK[stage][0]}${x ? ' ' + (x.street_address || '') + (x.suburb ? ', ' + x.suburb : '') : ''}`, { ok: ASK[stage][1] }))) return;
    const paint = () => { if (S.tab === 'pipeline') paintPipe(); };
    const name = stage === 'listed_other' ? 'Lost (another agency)' : (PST[stage] || [stage])[0];
    // a home not on the board yet gets its row from the server, so it is sent straight away as before
    if (!x){ try { await api('set_stage', { property_id: id, stage, notes }); toast('Moved to ' + name); if (S.leads) loadLeads().catch(() => {}); } catch (e){ toast("Couldn't move it. " + e.message); } return; }
    x.stage = stage; if (moving) x[(PST[stage] || [])[2]] = new Date().toISOString(); if (typeof notes === 'string') x.notes = notes; x.updated_at = new Date().toISOString(); paint();
    later36(moving ? 'Moved to ' + name : 'Note saved', call => call('set_stage', { property_id: id, stage, notes }),
      () => { for (const k of Object.keys(x)) if (!(k in prev)) delete x[k]; Object.assign(x, prev); paint(); },
      () => { if (S.leads) loadLeads().catch(() => {}); }); };

  // ---- mark a lead listed ----
  window.markLeadListed = async function(id){ const l = (S.leads || []).find(x => x.id === id); if (!l) return;
    if (!(await uiAsk('Mark ' + (l.name || l.address || 'this lead') + ' as listed?', { ok: 'Mark as listed' }))) return;
    const prev = { status: l.status, next_action: l.next_action }, x = l.property_id && (S.pipe || []).find(r => r.property_id === l.property_id), px = x && { ...x };
    const paint = () => { if (S.ol && S.ol.id === id && $('#ov').classList.contains('show')) openLead(id, { keepScroll: true }); if (S.tab === 'leads') drawLeads(); if (S.tab === 'pipeline') paintPipe(); };
    l.status = 'Listed'; l.next_action = null; if (x){ x.stage = 'listed'; x.listed_at = new Date().toISOString(); } paint();
    later36('Marked as listed', async call => { await call('lead_note', { id, body: 'Listed', status: 'Listed', next_action: null }); if (l.property_id) await call('set_stage', { property_id: l.property_id, stage: 'listed' }); },
      () => { Object.assign(l, prev); if (x){ delete x.listed_at; Object.assign(x, px); } paint(); },
      () => loadLeads().then(() => { if (S.tab === 'leads') drawLeads(); }).catch(() => {})); };

  // ---- Skip on the call list: Undo brings the person back to the top ----
  window.skipCard = function(pid){ const ms = S.tm && S.tm.pid === pid && S.tm.shown ? Date.now() - S.tm.shown : 0;
    S.tm = null; S.skipped.add(pid); drawList(); scrollTo(0, 0);
    const r = (typeof callQ === 'function' ? callQ() : S.rows || []).find(x => x.property_id === pid), who = r ? (people(r.owner_name)[0] || r.street_address || '') : '';
    later36(who ? `Skipped ${who}` : 'Skipped', call => call('work_event', { kind: 'skip', property_id: pid, ms }),
      () => { S.skipped.delete(pid); S.pick = pid; if (S.tab === 'calls'){ drawList(); scrollTo(0, 0); } }); };

  // ---- open home list outcomes (Do not call included): nothing reaches the server until the Undo time is up ----
  window.eSet = async function(id, outcome, note){ const c = (S.erows || []).find(x => x.id === id); if (!c) return; const prev = { ...c };
    c.outcome = outcome; if (outcome) c.attempts = (c.attempts || 0) + 1; if (typeof note === 'string') c.note = note; eCounts(); paintEnquiry();
    later36(outcome ? `${firstName(c.name)}: ${EOUT[outcome][0]}` : 'Cleared', call => call('econtact', { id, outcome, note }),
      () => { Object.assign(c, prev); eCounts(); paintEnquiry(); }); };

  // ---- remove a Dignam listing ----
  window.removeListing = async function(lid){ if (!(await uiAsk('Remove this listing? It stops matching leads.', { ok: 'Remove' }))) return;
    const i = (S.listings || []).findIndex(x => x.id === lid); if (i < 0) return; const [t] = S.listings.splice(i, 1);
    const draw = () => { if (S.tab === 'leads') drawLeads(); }; closeOv(); draw();
    later36('Listing removed', call => call('remove_listing', { id: lid }), () => { S.listings.splice(i, 0, t); draw(); }); };

  // ---- names and numbers: Undo saves the old ones back ----
  window.saveContact2 = (function(o){ return async function(id){
    const src = [...(S.rows || []), ...(S.callbacks || []), ...(S.pipe || [])].find(x => x.property_id === id);
    const prev = src && { owner_name: src.owner_name || '', phone: src.phone || src.owner_phone || '', owner2_name: src.owner2_name || '', phone2: src.phone2 || '' };
    const go = $('#ec_go'); await o(id); if (!prev || (go && go.isConnected && $('#ov').classList.contains('show'))) return;   // still open means it didn't save
    // a number added to someone with none moves them onto today's list, which saving the old details can't take back
    const now = [...(S.rows || []), ...(S.callbacks || []), ...(S.pipe || [])].find(x => x.property_id === id);
    if (!prev.phone && now && (now.phone || now.owner_phone)) return;
    const msg = $('#toast').classList.contains('show') ? $('#toast').childNodes[0].textContent.trim() : 'Saved';
    toast(msg, async () => { try { await api('save_contact', { property_id: id, ...prev });
      [...(S.rows || []), ...(S.callbacks || []), ...(S.pipe || [])].filter(x => x.property_id === id).forEach(x => { x.owner_name = prev.owner_name || null; x.phone = prev.phone || null; if ('owner_phone' in x) x.owner_phone = prev.phone || null; x.owner2_name = prev.owner2_name || null; x.phone2 = prev.phone2 || null; });
      if (typeof saveCallsCache === 'function') saveCallsCache(); if (S.tab === 'calls') drawList(); if (S.tab === 'pipeline') paintPipe(); toast('Undone'); }
      catch (e){ toast(e.message); } }); }; })(window.saveContact2);

  // ---- settings: Undo saves the old values back ----
  let sent = null;
  const api2 = window.api; window.api = function(action, body, ...rest){ if (action === 'settings' && body && body.values) sent = { ...body.values }; return api2.call(this, action, body, ...rest); };
  for (const [fn, msg] of [['saveSettings', 'Settings saved'], ['saveReturn', "Saved. Tomorrow's list uses these."]]){
    window[fn] = (function(o){ return async function(...a){ const before = { ...(S.setv || {}) }; sent = null; await o.apply(this, a); const v = sent; if (!v) return;
      const prev = Object.fromEntries(Object.keys(v).filter(k => k in before && before[k] !== v[k]).map(k => [k, before[k]])); if (!Object.keys(prev).length) return;
      if (S.setv) Object.assign(S.setv, v);
      toast(msg, async () => { try { await api('settings', { values: prev }); if (S.setv) Object.assign(S.setv, prev); toast('Undone'); if (S.tab === 'settings') render(); } catch (e){ toast(e.message); } }); }; })(window[fn]);
  }
})();

// Icon only buttons show their name on hover (1 Dec): the name they already give screen readers, so every icon explains itself
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest && e.target.closest('button[aria-label],a[aria-label]');
  if (b && !b.title && !b.textContent.trim()) b.title = b.getAttribute('aria-label'); }, { passive: true });
