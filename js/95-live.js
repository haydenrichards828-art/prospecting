// ================= Live updates between devices (12 Dec 2026, the other half of Linear's sync) =================
// A change to leads, notes or the pipeline on any device makes the database send a signal on a channel only signed in
// copies of the app know the name of. The signal carries no data at all, just which part changed ("leads" or "pipe").
// Each open copy then reads that part again through the normal signed in api, and the screen updates within about a
// second, with no reload. Nothing is redrawn while someone is typing or has a picker open; an open lead updates only
// when its own details changed. The call list is left alone (calling never moves Marlowe off her list).
// Plain WebSocket (Supabase Realtime, Phoenix protocol): no library. Reconnects by itself; after any gap it reads
// everything once, so a change missed while the phone was asleep still shows.
(function(){
  if (DEMO) return;
  const HOST = 'wss://hywtghpfhhvbygunokca.supabase.co/realtime/v1/websocket';
  let ws = null, cfg = null, ref = 0, beat = 0, wait = 1000, retry = 0, joined = false, gap = false;
  const timers = {};

  async function config(){
    if (cfg) return cfg;
    try { const c = JSON.parse(localStorage.getItem('dp_live') || 'null'); if (c && c.topic && c.key) return cfg = c; } catch {}
    const r = await api('live'); if (!r || !r.topic || !r.key) throw new Error('no live');
    cfg = { topic: r.topic, key: r.key }; try { localStorage.setItem('dp_live', JSON.stringify(cfg)); } catch {}
    return cfg; }

  const send = m => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); } catch {} };
  async function connect(){
    if (!S.token || (ws && ws.readyState <= 1) || document.visibilityState === 'hidden') return;
    let c; try { c = await config(); } catch { return later(); }
    try { ws = new WebSocket(`${HOST}?apikey=${encodeURIComponent(c.key)}&vsn=1.0.0`); } catch { return later(); }
    ws.onopen = () => { const r = String(++ref);
      send({ topic: 'realtime:' + c.topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }, ref: r, join_ref: r });
      clearInterval(beat); beat = setInterval(() => send({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.event === 'phx_reply' && m.topic === 'realtime:' + c.topic){
        if (m.payload && m.payload.status === 'ok'){ wait = 1000; if (!joined && gap){ pull('leads'); pull('pipe'); } joined = true; gap = false; }
        else { cfg = null; try { localStorage.removeItem('dp_live'); } catch {} try { ws.close(); } catch {} }   // stale topic or key: ask again
        return; }
      if (m.event === 'broadcast' && m.payload && m.payload.event === 'change'){ const t = m.payload.payload && m.payload.payload.t; if (t === 'leads' || t === 'pipe') pull(t); } };
    ws.onclose = () => { clearInterval(beat); if (joined) gap = true; joined = false; ws = null; later(); };
    ws.onerror = () => { try { ws.close(); } catch {} }; }
  function later(){ clearTimeout(retry); retry = setTimeout(connect, wait); wait = Math.min(wait * 2, 60000); }

  // ---- reading the changed part again ----
  const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || !!document.querySelector('.pk71') || S.searching || document.body.classList.contains('dragging3');
  const panelOpen = () => document.getElementById('ov')?.classList.contains('show');
  function pull(t){
    clearTimeout(timers[t]);
    timers[t] = setTimeout(async () => {
      // this phone's own changes still going out: the queue reads everything once they land (js/00-local.js)
      if (window.local0 && local0.count()) return;
      if (typing()){ timers[t] = setTimeout(() => pull(t), 1500); return; }
      try {
        if (window.stale6) stale6();
        if (t === 'leads' && S.leads){
          const id = S.ol && S.ol.id, find = () => [...(S.leads || []), ...(S.leadsMore || [])].find(x => x.id === id), before = id && JSON.stringify(find() || null);
          await loadLeads();
          if (typing()) return;
          if (panelOpen() && id && JSON.stringify(find() || null) !== before && typeof openLead === 'function') openLead(id, { keepScroll: true });
          if (!panelOpen() || document.body.classList.contains('h-lsheet')){ if (S.tab === 'leads' && typeof drawLeads === 'function') drawLeads(); else if (S.tab === 'pipeline' && typeof paintPipe === 'function') paintPipe(); } }
        if (t === 'pipe' && S.pipe){
          const r = await api('pipeline'); if (r && Array.isArray(r.rows)) S.pipe = r.rows;
          if (!typing() && S.tab === 'pipeline' && typeof paintPipe === 'function') paintPipe(); }
      } catch {} }, 350); }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible'){ if (!ws){ gap = true; wait = 1000; connect(); } }
    else if (ws){ try { ws.close(); } catch {} } });
  addEventListener('online', () => { wait = 1000; if (!ws) connect(); });
  // sign out: forget the channel
  window.logout = (function(o){ return function(...a){ try { localStorage.removeItem('dp_live'); } catch {} cfg = null; try { ws && ws.close(); } catch {} return o.apply(this, a); }; })(window.logout);
  setTimeout(connect, 2500);
  window.live95 = { state: () => ({ open: !!ws && ws.readyState === 1, joined }) };
})();
