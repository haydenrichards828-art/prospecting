// Errors in plain words (1 Dec). Every server request goes through here last. A failure comes back as a short sentence
// that says what happened and what to do, never the server's own text (table names, codes, "violates constraint").
// When the failure was the connection, the message carries a Try again button that sends the same request again and
// refreshes the screen. A small banner shows while the device is offline.
(function(){
  const READ = /^(list|callbacks|overview|today|work_stats|leads|search|list_health|upcoming_callbacks|removed_list|elists|elist|pipeline|recent_sales|area_preview|templates|referrals|settings|street_update|house|inbox|threads)/;
  // text a person can read stays; anything that looks like code or a database message is replaced
  const TECH = /[_{}\[\]<>]|violat|constraint|duplicate key|relation |column |syntax|null value|permission denied|jwt|token|timeout|timed out|econn|failed to fetch|networkerror|load failed|status \d|internal|exception|undefined|typeerror|referenceerror|pgrst|rpc|function |unexpected|json|\bsql\b|\bstack\b/i;
  const plain = (m, read) => {
    const s = String(m || '').trim();
    if (!navigator.onLine || /can't reach the server|failed to fetch|networkerror|load failed|network/i.test(s)) return { msg: 'No internet connection.', net: true };
    if (/^signed out$/i.test(s)) return { msg: 'Signed out. Sign in again to carry on.' };
    if (/timeout|timed out|status 5\d\d|internal|server error|something went wrong/i.test(s) || !s) return { msg: read ? "Prospect didn't answer in time." : "That didn't save, Prospect didn't answer in time.", net: true };
    if (TECH.test(s) || s.length > 140) return { msg: read ? "Couldn't load that." : "That didn't save." };
    return { msg: /[.!?]$/.test(s) ? s : s + '.' };
  };

  let last = null;   // the request that just failed, if trying it again could help
  const inner = window.api;
  window.api = async function(action, body = {}, ...rest){
    try { return await inner.call(this, action, body, ...rest); }
    catch (e){ const read = READ.test(action), p = plain(e && e.message, read);
      last = p.net ? { action, body, rest, at: Date.now(), read } : null;
      const err = new Error(p.msg); err.plain = true; err.net = !!p.net; err.cause = e; throw err; }
  };

  async function again(){ const f = last; last = null; if (!f) return;
    try { await window.api(f.action, f.body, ...f.rest); toast(f.read ? 'Loaded' : 'Saved');
      try { if (typeof reloadAll === 'function') await reloadAll(); } catch {}
      try { render(); } catch {} }
    catch (e){ toast(e.message); } }

  // anything shown in the bar at the bottom: no code or database text, ever, and a Try again on connection failures
  const clean = m => { const s = String(m == null ? '' : m); if (!TECH.test(s) && s.length <= 160) return s;
    const lead = s.match(/^([^.]{3,60}\.)\s/); return (lead && !TECH.test(lead[1]) ? lead[1] + ' ' : '') + 'Something went wrong. Try again.'; };
  for (const n of ['toast', 'toast2']){ const o = window[n]; if (typeof o !== 'function') continue;
    window[n] = function(msg, ...a){ msg = clean(msg);
      const fresh = last && Date.now() - last.at < 1500 && !a.some(x => typeof x === 'function') && /No internet|didn't answer/.test(msg);
      if (fresh && n === 'toast'){ const r = o(msg, again); const b = document.getElementById('undo'); if (b) b.textContent = 'Try again';
        clearTimeout(window.__tt34); window.__tt34 = setTimeout(() => document.getElementById('toast')?.classList.remove('show'), 9000); return r; }
      return o(msg, ...a); }; }

  // offline banner
  const bar = () => { let b = document.getElementById('off34');
    if (!navigator.onLine){ if (!b){ document.body.insertAdjacentHTML('beforeend', `<div id="off34" role="status">${ic2('warn', 14)}<span>Offline. Changes won't save until you're back online.</span></div>`); } }
    else if (b){ b.remove(); toast('Back online'); } };
  addEventListener('offline', bar); addEventListener('online', bar); if (!navigator.onLine) setTimeout(bar, 500);
})();
