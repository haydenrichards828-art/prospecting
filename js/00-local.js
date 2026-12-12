// ================= Local first (12 Dec 2026, the way Linear does it) =================
// Sits under every other api wrapper (it loads first), so it sees each change as it leaves for the server.
// 1 Lead changes (details, notes, deleting a note, stage, booking, source) are laid on the phone's copy at once and
//   answered straight away; they go to the server in order a moment later. Reading leads or the pipeline while changes
//   are waiting answers from the phone's copy, then refreshes quietly once they have saved. No more half second
//   wait (save, then reload every lead) after each edit.
// 2 Nothing is lost without signal: a change that can't reach the server waits in a queue kept on the phone (it survives
//   closing the app) and goes when the signal is back. Call results and open home results join the same queue when
//   there is no signal, instead of being undone. A small tile shows how many changes are waiting.
// 3 Every queued change carries a key (op). The server runs each key once (api_ops), so a resend never saves twice.
// 4 If the server refuses a change, the phone's copy is put back from the server and a message says what didn't save.
(function(){
  const base = window.api, KEY = DEMO ? 'dp_q0_demo' : 'dp_q0';
  // answered on the phone straight away: the reply is known before the server sees it
  const LATER = {
    save_lead: b => !!b.id && !!b.lead && (!('phone' in b.lead) || samePhone(b.id, b.lead.phone)),   // a changed number is checked by the server first
    lead_note: b => !!b.id,
    delete_lead_note: b => !!b.id && !!b.lead_id,
    set_stage: b => !!b.property_id && (S.pipe || []).some(x => x.property_id === b.property_id),
    set_appt: b => !!b.property_id,
    set_source: b => !!b.property_id };
  // sent at once as before; only kept in the queue when there is no signal
  const NOW = {
    outcome: b => b.outcome !== 'lead',                                          // a new lead needs its id from the server
    undo_outcome: b => b.call_id != null,
    econtact: b => b.id != null,
    remove_listing: b => b.id != null,
    set_appraisal: b => !!b.property_id };
  const digits = v => String(v || '').replace(/\D/g, '').replace(/^61/, '0');
  function samePhone(id, ph){ const l = [...(S.leads || []), ...(S.leadsMore || [])].find(x => x.id === id); return !!l && digits(l.phone) === digits(ph); }
  const QUIET = /^(ping|work_event|seen_matches|login|logout|has_password)$/;
  const LEADS = new Set(['save_lead', 'lead_note', 'delete_lead_note', 'set_stage']), PIPE = new Set(['set_stage', 'set_appt', 'set_source', 'set_appraisal']);

  let items = [], recent = [], idMap = {}, sending = false, offline = false, wait = 1000, retryT = 0, settleT = 0, seq = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.items)){ items = s.items; idMap = s.map || {}; } } catch {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ items: items.map(({ resolve, reject, fail, ...it }) => it), map: idMap })); } catch {} };
  const newOp = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const isNet = e => !!e && (e.net || /^Can't reach the server/.test(e.message || ''));
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });

  // ---- one change laid on a set of leads and pipeline rows (the phone's copy, or a server answer) ----
  function lay(it, leadSets, pipe){
    const b = it.body, now = new Date(it.at).toISOString();
    const L = id => { for (const s of leadSets || []){ const l = (s || []).find(x => x.id === id); if (l) return l; } };
    const P = pid => (pipe || []).find(x => x.property_id === pid);
    switch (it.action){
      case 'save_lead': { const l = L(b.id); if (l) Object.assign(l, b.lead, { updated_at: now }); break; }
      case 'lead_note': { const l = L(b.id); if (!l) break;
        for (const k of ['follow_up', 'temperature', 'status', 'next_action', 'timeframe']) if (k in b) l[k] = b[k];
        l.last_contact = today();
        const t = typeof b.body === 'string' ? b.body.trim() : '';
        if (t){ const ns = l.notes || (l.notes = []);
          if (!ns.some(n => n.id === it.tmp || (n.body === t && Math.abs(new Date(n.at) - it.at) < 120e3))) ns.unshift({ id: it.tmp, body: t, at: now }); }
        break; }
      case 'delete_lead_note': { const l = L(b.lead_id); if (l && l.notes) l.notes = l.notes.filter(n => n.id !== b.id && !(it.nb && n.body === it.nb)); break; }
      case 'set_stage': { const x = P(b.property_id); if (x){ if (x.stage !== b.stage) x[b.stage + '_at'] = now; x.stage = b.stage; if (typeof b.notes === 'string') x.notes = b.notes; x.updated_at = now; }
        for (const s of leadSets || []) (s || []).forEach(l => { if (l.property_id === b.property_id) l.pipe_stage = b.stage; });
        break; }
      case 'set_appt': { const x = P(b.property_id); if (x) x.appt_at = b.appt_at || null; break; }
      case 'set_source': { const x = P(b.property_id); if (x) x.source = b.source; break; }
      case 'set_appraisal': { const x = P(b.property_id); if (x) for (const k of ['appr_low', 'appr_high', 'expect_price', 'decide_by', 'appraised_on', 'rivals']) if (k in b) x[k] = b[k]; break; }
    }
  }
  const local = it => lay(it, [S.leads, S.leadsMore], S.pipe);
  // a server answer gets every change it can't know about yet: still waiting, or saved after the read began
  function rebase(leadSets, pipe, t0){ for (const it of [...recent.filter(x => x.sentAt > t0), ...items]) lay(it, leadSets, pipe); }

  // ---- sending, in order ----
  async function send1(it){
    const body = { ...it.body, op: it.op };
    if (DEMO) return base('' + it.action, body);
    let r;
    try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action: it.action, ...body }) }); }
    catch { throw Object.assign(new Error("Can't reach the server. Check your signal."), { net: true }); }
    const j = await r.json().catch(() => ({ error: 'Server error' }));
    if (r.status === 401) throw Object.assign(new Error('Signed out'), { out: true });
    if (r.status >= 500 || r.status === 429) throw Object.assign(new Error(j.error || 'Server error'), { net: true, soft: true });
    if (!r.ok) throw new Error(j.error || 'Something went wrong');
    if (j && j.op_ok) try { localStorage.setItem('dp_opok', '1'); } catch {}
    return j; }

  // an undo or note delete that points at something still waiting, or at something saved since
  async function prep(it){
    if (it.action === 'undo_outcome' && /^q/.test(String(it.body.call_id))){ const real = idMap[it.body.call_id]; if (!real) return false; it.body.call_id = real; }
    if (it.action === 'delete_lead_note' && it.body.id < 0){   // a note added on this phone: find its id on the server
      if (!it.nb) return false;
      const r = await (DEMO ? base('leads') : fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action: 'leads' }) })
        .then(x => { if (!x.ok) throw new Error('Server error'); return x.json(); }).catch(() => { throw Object.assign(new Error("Can't reach the server."), { net: true }); }));
      const l = [...(r.leads || []), ...(r.more || [])].find(x => x.id === it.body.lead_id), n = l && (l.notes || []).find(x => x.body === it.nb);
      if (!n) return false; it.body.id = n.id; }
    return true; }

  async function flush(){
    if (sending || !items.length) return; sending = true; clearTimeout(retryT); retryT = 0;
    try {
      while (items.length){
        const it = items[0];
        try {
          if (!(await prep(it))){ items.shift(); persist(); continue; }
          it.inflight = 1; persist();
          const r = await send1(it);
          items.shift(); it.sentAt = Date.now(); recent.push(it);
          if (it.qid && r && r.id){ idMap[it.qid] = r.id; const ks = Object.keys(idMap); if (ks.length > 200) delete idMap[ks[0]]; }
          persist(); offline = false; wait = 1000;
          if (it.resolve) it.resolve(r);
        } catch (e){
          if (e.out) break;                                                      // signed out: keep them for after signing in
          if (isNet(e) && !(e.soft && ++it.tries > 5)){
            offline = !e.soft; persist();
            items.forEach(x => x.fail && x.fail());                              // callers waiting on a send carry on
            retryT = setTimeout(flush, wait); wait = Math.min(wait * 2, 30000); break; }
          items.shift(); persist();
          if (it.reject) it.reject(e); else refused(it, e); }
      }
    } finally { sending = false; tile(); if (!items.length) settle(); }
  }

  // the server said no to a change that was already shown: put the server's copy back and say so
  async function refused(it, e){
    toast("Didn't save. " + (e && e.message ? e.message : ''));
    try { if (LEADS.has(it.action) && S.leads) await loadLeads(); if (PIPE.has(it.action) && S.pipe){ const r = await window.api('pipeline'); S.pipe = r.rows || S.pipe; } } catch {}
    repaint(true); }

  // once everything has saved, read the server's copy again in the background
  function settle(){
    const cut = Date.now() - 30e3; recent = recent.filter(it => it.sentAt > cut);
    const ks = new Set(); recent.forEach(it => { if (LEADS.has(it.action)) ks.add('leads'); if (PIPE.has(it.action)) ks.add('pipe'); });
    if (!ks.size) return;
    clearTimeout(settleT);
    settleT = setTimeout(async () => { if (items.length) return;
      try { if (ks.has('leads') && S.leads) await loadLeads(); if (ks.has('pipe') && S.pipe){ const r = await window.api('pipeline'); S.pipe = r.rows || S.pipe; } } catch {}
      repaint(); }, 1600); }

  const busy = () => document.getElementById('ov')?.classList.contains('show') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || S.searching || document.body.classList.contains('dragging3');
  function repaint(force){
    try { if (force && S.ol && document.getElementById('ov')?.classList.contains('show') && typeof openLead === 'function') openLead(S.ol.id, { keepScroll: true }); } catch {}
    if (busy()) return;
    try { if (S.tab === 'leads' && typeof drawLeads === 'function') drawLeads(); else if (S.tab === 'pipeline' && typeof paintPipe === 'function') paintPipe(); } catch {} }

  // ---- the waiting tile: only while there is no signal ----
  function tile(){
    let t = document.getElementById('q0'); const n = items.length;
    if (!n || !offline){ if (t) t.remove(); return; }
    if (!t){ t = document.createElement('div'); t.id = 'q0'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.setAttribute('aria-label', n + (n === 1 ? ' change' : ' changes') + ' waiting for signal');
    t.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 2 20 20"/><path d="M5.8 8.2A6 6 0 0 0 7 20h10a5 5 0 0 0 2.3-.6"/><path d="M21.5 16.5A5 5 0 0 0 17 9h-1.3A8 8 0 0 0 9.6 4.3"/></svg><b>' + n + '</b>'; }
  const st = document.createElement('style');
  st.textContent = '#q0{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9000;display:flex;align-items:center;gap:6px;height:32px;padding:0 10px;background:#2a313c;color:#eef1f5;font:600 13px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none}@media (max-width:700px){#q0{bottom:calc(72px + env(safe-area-inset-bottom))}}';
  document.head.appendChild(st);

  // ---- the answer a caller gets for a change that is queued ----
  const answer = it => it.action === 'save_lead' ? { ok: true, id: it.body.id } : it.action === 'outcome' ? { ok: true, id: it.qid, queued: true } : it.action === 'delete_lead_note' ? { ok: true, deleted: 1 } : { ok: true, queued: true };

  function queue(action, body, mode){
    const it = { op: newOp(), action, body: JSON.parse(JSON.stringify(body)), mode, at: Date.now(), tries: 0 };
    if (action === 'undo_outcome' && /^q/.test(String(body.call_id))){
      const i = items.findIndex(x => x.qid === body.call_id);
      if (i >= 0 && !(i === 0 && sending)){ items.splice(i, 1); persist(); tile(); return Promise.resolve({ ok: true }); }   // the call never left the phone
      if (idMap[body.call_id]) it.body.call_id = idMap[body.call_id]; }
    if (action === 'delete_lead_note' && body.id < 0){
      const l = [...(S.leads || []), ...(S.leadsMore || [])].find(x => x.id === body.lead_id), n = l && (l.notes || []).find(x => x.id === body.id); it.nb = n && n.body;
      const src = items.find(x => x.tmp === body.id);
      if (src && !(items[0] === src && sending)){ src.body.body = ''; local(it); persist(); return Promise.resolve(answer(it)); } }   // the note never left the phone
    if (action === 'lead_note' && typeof body.body === 'string' && body.body.trim()) it.tmp = -(Date.now() * 100 + (++seq % 100));
    if (action === 'outcome') it.qid = 'q' + it.op;
    if (mode === 'later') local(it);
    items.push(it); persist();
    if (mode === 'later'){ flush(); return Promise.resolve(answer(it)); }
    return new Promise((resolve, reject) => {
      it.resolve = resolve; it.reject = reject;
      it.fail = () => { it.resolve = it.reject = it.fail = null; tile(); resolve(answer(it)); };
      if (offline && sending === false && retryT){ it.fail(); return; }       // known to be without signal: answer now, it waits in line
      flush(); }); }

  // reads while changes are waiting: answer from the phone's copy
  const waiting = kind => items.some(it => (kind === 'leads' ? LEADS : PIPE).has(it.action));
  function snapshot(action){
    if (action === 'leads') return { leads: S.leads.slice(), more: (S.leadsMore || []).slice(), listings: S.listings || [], closed: S.leadsClosed || 0 };
    return { rows: S.pipe.slice() }; }
  function drain(ms){ flush(); const t0 = Date.now();
    return new Promise(res => (function w(){ if (!items.length || offline || Date.now() - t0 > ms) return res(); setTimeout(w, 25); })()); }

  window.api = async function(action, body = {}, ...rest){
    body = body || {};
    const later = LATER[action] && LATER[action](body), now = !later && NOW[action] && NOW[action](body);
    if (later || now) return queue(action, body, later ? 'later' : 'now');
    if (QUIET.test(action)) return base.call(this, action, body, ...rest);
    if (action === 'leads' && S.leads && waiting('leads')) return snapshot('leads');
    if (action === 'pipeline' && S.pipe && waiting('pipe')) return snapshot('pipeline');
    if (items.length && !offline) await drain(3000);                           // anything else reads after the waiting changes
    const t0 = Date.now(), r = await base.call(this, action, body, ...rest);
    if (action === 'leads' && r && Array.isArray(r.leads)) rebase([r.leads, r.more], null, t0);
    if (action === 'pipeline' && r && Array.isArray(r.rows)) rebase(null, r.rows, t0);
    return r; };
  window.local0 = { count: () => items.length, flush, items: () => items.map(({ resolve, reject, fail, ...it }) => it) };

  // ---- when the signal comes back, and on opening ----
  addEventListener('online', () => { offline = false; wait = 1000; flush(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flush(); });
  if (items.length) setTimeout(() => { if (S.token || DEMO) flush(); tile(); }, 1500);
  // leaving: changes still in their Undo time (js/36-undo.js) join the queue first; their send is all microtasks,
  // so they are in the queue (and saved on the phone) before the next listener runs. Once the server is known to run
  // each change once, the queue is also sent with keepalive so it arrives even as the page closes.
  addEventListener('pagehide', () => { try { if (window.flush36) flush36(); } catch {} });
  addEventListener('pagehide', () => {
    if (DEMO || !items.length || !S.token) return;
    try { if (localStorage.getItem('dp_opok') !== '1') return; } catch { return; }
    items.slice(0, 8).forEach(it => { try { fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action: it.action, ...it.body, op: it.op }) }); } catch {} }); });
})();
