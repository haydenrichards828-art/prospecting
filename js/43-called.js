// Called today (HAY-22, 5 Dec). Marlowe: "flag the leads that I have called. I just called Steve and need to remember."
// Tapping Call on a lead (in the list, the lead panel, anywhere a lead's number is rung) marks it called:
//   the server's lead_note with no note sets the lead's last spoke date to today, so every device sees it,
//   and this device keeps the time so the list can say "Called 2:14pm".
// In the Leads list a lead called today gets a green Called tag in place of the grey "Spoke ..." line.
(function(){
  const KEY = 'dp_called43';
  const syd = d => d.toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  const today = () => syd(new Date());
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
  const digits = p => String(p || '').replace(/\D/g, '').replace(/^61/, '0');
  function leadFor(num){ const n = digits(num); if (n.length < 8) return null;
    return [...(S.leads || []), ...(S.leadsMore || [])].find(l => (String(l.phone || '').match(/[\d+][\d +()]{6,}\d/g) || []).some(p => digits(p) === n)) || null; }
  function mark(num){ const l = leadFor(num); if (!l) return;
    const m = read(); m[l.id] = new Date().toISOString();
    for (const k of Object.keys(m)) if (syd(new Date(m[k])) !== today()) delete m[k];   // only today's are kept
    try { localStorage.setItem(KEY, JSON.stringify(m)); } catch {}
    [S.leads || [], S.leadsMore || []].forEach(a => a.forEach(x => { if (x.id === l.id) x.last_contact = today(); }));
    Promise.resolve().then(() => api('lead_note', { id: l.id })).catch(() => {});
    if (S.tab === 'leads' && S.lview !== 'listings') setTimeout(() => { try { drawLeads(); } catch {} }, 50); }
  // a tap on a tel: link (checked after the click, so a call the hours check stopped is not counted; the demo stops every dial)
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="tel:"]'); if (!a) return;
    setTimeout(() => { if (!e.defaultPrevented || window.DEMO_ON) mark(a.getAttribute('href').slice(4)); }, 0); }, true);
  // calls started from code (the lead panel's Call row, Call due one after another)
  // wrapped once every script has loaded, so the demo's own openUrl is wrapped too
  document.addEventListener('DOMContentLoaded', () => { const O = window.openUrl; window.openUrl = function(u, ...r){ if (/^tel:/i.test(String(u))) mark(String(u).slice(4)); return O.call(this, u, ...r); }; });
  function calledText(l){ if (!l || String(l.last_contact || '').slice(0, 10) !== today()) return null;
    const t = read()[l.id]; return t && syd(new Date(t)) === today() ? 'Called ' + new Date(t).toLocaleTimeString('en-AU', { timeZone: 'Australia/Sydney', hour: 'numeric', minute: '2-digit' }).replace(/\s/g, '').toLowerCase() : 'Called today'; }
  const tag = s => `<i class="cl43">${ic2('check', 13)}${esc(s)}</i>`;
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a); if (S.lview === 'listings') return r;
    const byId = id => (S.leads || []).find(x => x.id === id);
    document.querySelectorAll('#main .lt3[data-id]').forEach(row => { const s = calledText(byId(+row.dataset.id)); if (!s) return;
      const sp = row.querySelector('.sp42'); if (sp) sp.outerHTML = tag(s); });
    document.querySelectorAll('#main .lr42').forEach(row => { const m = (row.getAttribute('onclick') || '').match(/openLead\((\d+)\)/); const s = m && calledText(byId(+m[1])); if (!s) return;
      const sp = row.querySelector('.ab42 > i'); if (sp) sp.outerHTML = tag(s); });
    return r; }; })(window.drawLeads);
  // back from the phone app: show the tag straight away
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.tab === 'leads' && S.lview !== 'listings' && !document.querySelector('#main input:focus')) try { drawLeads(); } catch {} });
})();
