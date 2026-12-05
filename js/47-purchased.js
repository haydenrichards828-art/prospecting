// ---------- Purchased (5 Dec, HAY-24) ----------
// Purchased is a lead status for someone who has bought. The database already keeps them out of the Leads list,
// buyer matches and the call list. Here they get their own Purchased tab next to Leads and Properties, shown once
// anyone is marked purchased. The tab lists them newest first; tap one to open it (set the status back to Lead to return them).
(function(){
const bought = () => (S.leadsMore || []).filter(l => l.status === 'Purchased')
  .sort((a, b) => String(b.last_contact || '').localeCompare(String(a.last_contact || '')));

function list(ls){
  if (!ls.length) return `<div class="empty2"><b>No one purchased</b>Set a lead's status to Purchased and they move here.</div>`;
  const tile = l => { const u = aerialUrl(l, PH_SMALL[0], PH_SMALL[1]); return `<span class="th42">${ic2('house', 18)}${u ? `<img src="${u}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`; };
  const sub = l => [l.address, l.suburb].filter(Boolean).join(', ');
  return `<div class="g2 pu46">${ls.map(l => `<button class="r2 lr42" onclick="openLead(${l.id})">${tile(l)}<span class="rt2"><b>${esc(leadTitle(l))}</b><span>${esc(sub(l))}</span></span><span class="pd46">${l.last_contact ? esc(dayMon(l.last_contact)) : ''}${chev2()}</span></button>`).join('')}</div>`;
}

function tab(on){
  if (S.tab !== 'leads') return;
  const seg = document.querySelector('#main .ph2 .seg2'); if (!seg) return;
  const ls = bought(); if (!ls.length && !on) return;
  const pg = seg.closest('.pg2'), head = seg.closest('.ph2');
  // on a phone there is no room for a third tab beside Call and Add, so Purchased is the last row of the Leads list
  if (!on && !desk2()){
    if (S.lview === 'leads') pg.insertAdjacentHTML('beforeend', `<div class="g2 pe46"><button class="r2" onclick="S.lview='purchased';drawLeads()"><span class="pi46">${ic2('check', 17)}</span><span class="rt2"><b>Purchased</b></span><span class="pd46">${ls.length}${chev2()}</span></button></div>`);
    return; }
  seg.insertAdjacentHTML('beforeend', `<button class="${on ? 'on' : ''}" onclick="S.lview='purchased';drawLeads()">Purchased ${ls.length}</button>`);
  if (!on) return;
  seg.querySelectorAll('button').forEach(b => { if (!/^Purchased/.test(b.textContent)) b.classList.remove('on'); });
  pg.classList.remove('oldin'); pg.classList.add('pu46p');
  head.querySelector('.b2.pri')?.remove();   // Add makes a lead or a property, never a purchased one
  head.querySelector('.flag2')?.remove();
  while (head.nextSibling) head.nextSibling.remove();
  pg.insertAdjacentHTML('beforeend', list(ls));
}

// the Purchased tab is drawn on top of the Properties page, which every other part of the Leads page leaves alone
window.drawLeads = (function(o){ return function(...a){
  const on = S.lview === 'purchased'; if (on) S.lview = 'listings';
  let r; try { r = o.apply(this, a); } finally { if (on) S.lview = 'purchased'; }
  try { tab(on); } catch (e) { console.error(e); }
  return r; }; })(window.drawLeads);

// after a purchased lead is opened and closed (perhaps set back to Lead), the tab reloads so it is up to date
window.closeOv = (function(o){ return function(...a){ const was = S.lview === 'purchased' && (S.leads || []).some(l => l._more);
  const r = o.apply(this, a);
  if (was && S.tab === 'leads') loadLeads().then(() => { if (S.tab === 'leads') drawLeads(); }).catch(() => {});
  return r; }; })(window.closeOv);

// demo: the leads call also returns the closed leads, as the server does
window.demoApi = (function(o){ return function(action, body){ const r = o(action, body);
  if (action === 'leads' && r && window.__demo){ const open = new Set((r.leads || []).map(l => l.id)); r.more = (window.__demo.leads || []).filter(l => !open.has(l.id)); }
  return r; }; })(window.demoApi);
})();
