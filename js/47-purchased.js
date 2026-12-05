// ---------- Purchased (5 Dec, HAY-24) ----------
// Purchased is a lead status for someone who has bought. The database keeps them out of the Leads list,
// buyer matches and the call list. There is no Purchased tab (Hayden: "very little use for that").
// The rule: when a purchased person comes back into the CRM (added again as a lead with the same phone or address),
// the old lead is reused and set back to Lead, so they show in Leads again with all their history and no duplicate.
(function(){
const digits = p => String(p || '').replace(/\D/g, '').replace(/^61/, '0');
const low = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function boughtMatch(lead){ if (!lead) return null;
  const ph = digits(lead.phone), ad = low(lead.address), sb = low(lead.suburb);
  return (S.leadsMore || []).find(l => l.status === 'Purchased' && (
    (ph.length >= 8 && (String(l.phone || '').match(/[\d+][\d +()]{6,}\d/g) || []).some(p => digits(p) === ph)) ||
    (ad && low(l.address) === ad && (!sb || !l.suburb || low(l.suburb) === sb)))) || null; }

let back = null;   // name of the person who just came back, for the message
window.api = (function(o){ return async function(action, body, ...a){
  if (action !== 'save_lead' || !body || body.id || !body.lead) return o(action, body, ...a);
  const m = boughtMatch(body.lead); if (!m) return o(action, body, ...a);
  const lead = { ...body.lead };
  for (const k of Object.keys(lead)) if (lead[k] == null) delete lead[k];   // keep what we already know about them
  if (m.buy && lead.buy) lead.buy = { ...m.buy, ...lead.buy };
  const r = await o(action, { ...body, id: m.id, lead }, ...a);
  await o('lead_note', { id: m.id, body: 'Came back after buying', status: 'Lead' });   // status is set the same way the lead panel sets it
  m.status = 'Lead'; back = leadTitle(m);
  return { ...(r || {}), id: (r && r.id) || m.id, existing: true }; }; })(window.api);

// the add forms say "Already a lead, updated"; for someone who had bought, say they are back
window.toast2 = (function(o){ return function(msg, ...a){
  if (back && /^Already a lead/.test(String(msg))){ msg = `${back} bought before. Back in Leads`; back = null; }
  return o.call(this, msg, ...a); }; })(window.toast2);

// demo: the leads call also returns the closed leads, as the server does
window.demoApi = (function(o){ return function(action, body){ const r = o(action, body);
  if (action === 'leads' && r && window.__demo){ const open = new Set((r.leads || []).map(l => l.id)); r.more = (window.__demo.leads || []).filter(l => !open.has(l.id)); }
  return r; }; })(window.demoApi);
})();
