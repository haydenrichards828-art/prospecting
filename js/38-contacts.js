// Wrong numbers and old details (2 Dec, Hayden: "names and numbers are wrong half the time, because of the CRM").
// 1. Two taps under the number on the call screen: Wrong number (no such number, disconnected) and Wrong person (someone
//    else answers). Either takes the number off the home for good (a second number moves up if there is one) and logs it,
//    so we can see how often each happens and how it tracks the age of the details. Undo for 7 seconds, like every change.
// 2. The card says how old the details are when they are over 2 years old.
// 3. In each list, people whose details are over 3 years old are called after everyone else on it.
(function(){
  const yr = r => r && r.contact_as_of ? +String(r.contact_as_of).slice(0, 4) : null;
  const age = r => r && r.contact_as_of ? (Date.now() - new Date(r.contact_as_of).getTime()) / (365.25 * 864e5) : 0;
  const stale = r => age(r) > 3;

  window.bySuburb = (function(o){ return function(rows){ const s = o(rows), pos = new Map(s.map((r, i) => [r, i]));
    return s.slice().sort((a, b) => (grp(a) === grp(b) ? (stale(a) - stale(b)) : 0) || pos.get(a) - pos.get(b)); }; })(window.bySuburb);

  window.numBtn = (function(o){ return function(r, cls){ const h = o(r, cls);
    if (cls !== 'num2' || !r || !r.phone || r.callback || (r.signals || []).includes('probate')) return h;
    // what the CRM report says about them, on one quiet line: details age, prospective vendor, past appraisal (2 Dec)
    const bits = [age(r) > 2 ? `Details from ${yr(r)}` : '', r.crm_vendor ? 'CRM vendor' : '',
      r.crm_appraisal_price ? `appraised ${money(+r.crm_appraisal_price)}${r.crm_appraisal_date ? ' in ' + String(r.crm_appraisal_date).slice(0, 4) : ''}` : '',
      r.owner_address && /Owner Absentee/i.test(r.crm_classes || '') ? 'lives elsewhere' : ''].filter(Boolean);
    const old = bits.length ? `<em class="ag38${age(r) > 2 ? ' st38' : ''}" title="${esc(bits.join(', ').replace('CRM vendor', 'prospective vendor in the CRM'))}">${esc(bits.join(', ').replace(/^./, c => c.toUpperCase()))}</em>` : '';
    return h + `<div class="wn38">${old}<button class="id38" onclick="id4me38(${r.property_id})" title="Copy the address, open iD4me, then paste the new number">iD4me</button><button onclick="wrong38(${r.property_id},'wrong_number')">Wrong number</button><button onclick="wrong38(${r.property_id},'wrong_person')">Wrong person</button></div>`; }; })(window.numBtn);

  window.wrong38 = function(pid, kind){
    const lists = [S.rows, S.rows22s, S.rows22l].filter((a, i, all) => a && all.indexOf(a) === i);
    const before = lists.map(a => a.slice()), rowsBefore = lists.map(a => a.map(x => ({ x, phone: x.phone, owner_phone: x.owner_phone, phone2: x.phone2 })));
    const any = lists.flat().find(x => x.property_id === pid); if (!any) return;
    const moveUp = !!any.phone2;
    lists.forEach(a => { for (let i = a.length - 1; i >= 0; i--){ const x = a[i]; if (x.property_id !== pid) continue;
      if (moveUp){ x.phone = x.owner_phone = x.phone2; x.phone2 = null; } else a.splice(i, 1); } });
    S.pick = moveUp ? pid : null; S.tm = null; drawList();
    later36(`${kind === 'wrong_number' ? 'Wrong number' : 'Wrong person'}: number taken off${moveUp ? ', trying their second number' : ''}`,
      call => call('report_issue', { property_id: pid, kind }),
      () => { lists.forEach((a, i) => { a.length = 0; a.push(...before[i]); rowsBefore[i].forEach(s => { s.x.phone = s.phone; s.x.owner_phone = s.owner_phone; s.x.phone2 = s.phone2; }); });
        S.pick = pid; drawList(); }); };
})();
// 4 Dec: Wrong number and Wrong person live only under the number on the call screen (no copies in More)
// iD4me on the call card (5 Dec, HAY-7, Hayden: "where the id4me"): for an old number. Copies the address, opens iD4me
// in a new tab and opens the number box with the number selected, so pasting replaces it. One home at a time by hand.
window.id4me38 = async function(pid){ window.open(ID4ME8, 'id4me2', 'noopener'); await copyAddr(pid);
  S.ecFrom = null; S.ecFromSearch = false; editContact2(pid);
  setTimeout(() => { const f = $('#ec_phone'); if (f){ f.focus(); f.select(); } }, 80);
  toast('Address copied. Search it on iD4me, then paste the number here'); };
// On the phone the call screen has no Wrong number row, so iD4me sits in More, next to Something is wrong
window.moreSheet2 = (function(o){ return function(id){ o(id); try{ const r = queue().find(x => x.property_id === id);
  const g = [...document.querySelectorAll('#sheet .g2')].find(x => /Something is wrong/.test(x.textContent));
  if (g && r && r.street_address) g.insertAdjacentHTML('afterbegin', row2('#4b5565', 'search', 'Find a new number on iD4me', 'Copies the address, opens iD4me, then paste the number', '', `id4me38(${id})`));
} catch (e){} }; })(window.moreSheet2);
