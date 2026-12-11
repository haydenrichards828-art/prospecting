// Lead panel (Hayden, 9 Dec): first "people can't find what's behind ⋯", then "too many buttons". Laid out the way the
// big CRMs do it, so each thing sits where it belongs instead of in one row of six equal boxes:
//  * Edit is a pencil beside the name (HubSpot edits the name and details from the record's header)
//  * status and tags sit on one line under the name, both tappable (Follow Up Boss and Pipedrive keep stage and
//    labels in the summary at the top)
//  * Call and Text stay the two big buttons; the three ways to pass the lead on (Send info, Refer, Hand over) are
//    one slim row under them (HubSpot's small action row)
//  * What they want to buy is a fact like the others, so it is a tile in What we know
// ⋯ keeps only Delete lead.
(function(){
  const lead = id => (S.leads || []).find(x => x.id === id);
  function buy(id){
    const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('s70')) return;
    if (sh.querySelector('.by70')) return;
    // 11 Dec (Hayden: it said Add while Looking to buy below was filled in): read what they want from the lead itself,
    // show the budget, and when it is set go to Looking to buy instead of opening the form
    const l = lead(id) || {}, b = l.buy || {}, set = typeof hasCriteria === 'function' && hasCriteria(b);
    const bud = b.min && b.max ? `${money(b.min)} to ${money(b.max)}` : b.max ? `Up to ${money(b.max)}` : b.min ? `From ${money(b.min)}` : '';
    const v = !set ? 'Add' : bud || [b.beds ? b.beds + '+ bed' : '', (b.types || [])[0] || ''].filter(Boolean).join(', ') || 'Set';
    const tile = `<button class="ft40 by70${set ? '' : ' un40'}" onclick="${set ? 'buyGo70()' : "lmenuGo('buy')"}"><span class="fi54" style="color:#38bdf8">${ic2('house', 20)}</span><i>Wants to buy</i><b>${esc(v)}</b></button>`;
    const g = sh.querySelector('.fg40');
    if (g) g.insertAdjacentHTML('beforeend', tile);
    else sh.querySelector('.lcard')?.insertAdjacentHTML('beforebegin', `<div class="ff40 by70w"><div class="fg40">${tile}</div></div>`);
  }
  window.buy70 = buy;
  window.buyGo70 = () => { const w = document.querySelector('#sheet #wview') || document.querySelector('#sheet #wview_box'); if (!w) return lmenuGo('buy');
    w.scrollIntoView({ behavior: 'smooth', block: 'center' }); w.classList.remove('fl70'); void w.offsetWidth; w.classList.add('fl70'); };
  // a long answer (why they would sell, what they want) gets the full width instead of a tall narrow tile
  function wide(){ document.querySelectorAll('#sheet .fg40 .ft40').forEach(t => { const b = t.querySelector('b'); t.classList.toggle('lg70', !!b && b.textContent.trim().length > 26); }); }
  const f54 = window.facts54; window.facts54 = () => { f54 && f54(); wide(); };
  // the pencil opens their details, and tapping it again closes them (Hayden, 9 Dec); what was typed stays
  window.edit70 = function(btn){ const d = document.getElementById('deditor'); if (!d) return;
    if (!d.hidden){ d.hidden = true; btn.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); return; }
    lmenuGo('who'); btn.classList.add('on'); btn.setAttribute('aria-expanded', 'true'); };
  function build(id){
    const sh = document.getElementById('sheet'), l = lead(id);
    if (!sh || !l || !sh.classList.contains('lsheet') || sh.querySelector('.ac70')) return;
    sh.classList.add('s70');
    const h = sh.querySelector('.lhead h3');
    if (h && !sh.querySelector('.ed70')) h.insertAdjacentHTML('afterend', `<button class="ed70" onclick="edit70(this)" aria-label="Edit their details" title="Edit their details"><i class="ti ti-pencil"></i></button>`);
    const st = (LST2.find(s => s[0] === (l.status || 'Lead')) || [0, l.status || 'Lead'])[1];
    const sub = sh.querySelector('.lhead .lsub');
    if (sub){
      // status and tags on the left, how late on the right (Hayden, 9 Dec)
      sub.insertAdjacentHTML('afterbegin', `<div class="l70"><button class="st70" onclick="lmenuGo('status')" title="Change status">${ic2('flag', 13)}<b>${esc(st)}</b>${ic2('down', 13)}</button></div>`);
      const left = sub.querySelector('.l70'), tg = sh.querySelector('.tg23');
      sh.querySelector('.lhead').append(sub); // full width under the name, not squeezed beside ⋯ and close
      if (tg){ tg.classList.remove('e54'); if (!tg.querySelector('.ta23')) tg.insertAdjacentHTML('beforeend', `<button class="ta23" onclick="tagAdd23(${+id})" aria-label="Add a tag" title="Tag"></button>`); left.append(tg); }
    }
    const b = (fn, ic, t) => `<button onclick="${fn}">${ic2(ic, 16)}<span>${t}</span></button>`;
    // Send info and Refer were taken off (Hayden, 9 Dec); Hand over is the one way left to pass the lead on
    const acts = typeof hand41 === 'function' ? [b(`hand41(${+id})`, 'send', 'Hand over')] : [];
    const cta = sh.querySelector('.lcta:not(.snd2)'); if (!cta) return;
    // Hand over sits to the right of Text (Hayden, 9 Dec); the empty row stays as the spot the editors open under
    cta.insertAdjacentHTML('afterend', `<div class="ac70"></div>`);
    if (typeof hand41 === 'function' && !cta.querySelector('.ho70')) cta.insertAdjacentHTML('beforeend', `<button class="ho70" onclick="hand41(${+id})" title="Hand over" aria-label="Hand over">${ic2('send', 18)}</button>`);
    // a computer with nothing set up to make calls does nothing with a phone link, so say so and copy the number
    const call = cta.querySelector('a.call');
    // the phone icon already says call, so the button is just the number (Hayden, 9 Dec)
    if (call){ [...call.childNodes].forEach(n => { if (n.nodeType === 3 && /^\s*Call\s+/.test(n.textContent)){ call.setAttribute('aria-label', n.textContent.trim()); n.textContent = n.textContent.replace(/^\s*Call\s+/, ''); } }); }
    if (call && !matchMedia('(pointer:coarse)').matches) call.addEventListener('click', () => {
      const num = (call.getAttribute('href') || '').replace(/^tel:/, '');
      setTimeout(() => { if (!document.hasFocus()) return;
        try { navigator.clipboard.writeText(num); } catch {}
        toast(`This computer can't make calls. ${fmtPh2(num)} is copied, call it from your phone.`); }, 1500); });
    // what the pencil, the status chip and the Wants to buy tile open goes straight under the buttons
    let at = sh.querySelector('.ac70');
    ['.ldrows4', '#weditor', '#deditor'].forEach(s => { const e = sh.querySelector(s); if (e){ at.after(e); at = e; } });
    buy(id); wide();
  }
  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); try { build(id); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { build(id); } catch {} }, () => {}); return r; }; })(window.openLead);
  // saving what they want to buy updates the tile
  if (typeof window.editWants === 'function') window.editWants = (function(o){ return function(...a){ const r = o.apply(this, a);
    setTimeout(() => { const t = document.querySelector('#sheet .by70'); if (t){ t.remove(); buy(S.ol && S.ol.id); } }, 400); return r; }; })(window.editWants);
})();
