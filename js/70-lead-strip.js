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
    const r = sh.querySelector('.ldr4[data-k="buy"] b'), set = r && !r.classList.contains('none'), v = set ? r.textContent : 'Add';
    const tile = `<button class="ft40 by70${set ? '' : ' un40'}" onclick="lmenuGo('buy')"><span class="fi54" style="color:#38bdf8">${ic2('house', 20)}</span><i>Wants to buy</i><b>${esc(v)}</b></button>`;
    const g = sh.querySelector('.fg40');
    if (g) g.insertAdjacentHTML('beforeend', tile);
    else sh.querySelector('.lcard')?.insertAdjacentHTML('beforebegin', `<div class="ff40 by70w"><div class="fg40">${tile}</div></div>`);
  }
  window.buy70 = buy;
  function build(id){
    const sh = document.getElementById('sheet'), l = lead(id);
    if (!sh || !l || !sh.classList.contains('lsheet') || sh.querySelector('.ac70')) return;
    sh.classList.add('s70');
    const h = sh.querySelector('.lhead h3');
    if (h && !sh.querySelector('.ed70')) h.insertAdjacentHTML('afterend', `<button class="ed70" onclick="lmenuGo('who')" aria-label="Edit their details" title="Edit their details"><i class="ti ti-pencil"></i></button>`);
    const st = (LST2.find(s => s[0] === (l.status || 'Lead')) || [0, l.status || 'Lead'])[1];
    const sub = sh.querySelector('.lhead .lsub');
    if (sub){
      sub.insertAdjacentHTML('beforeend', `<button class="st70" onclick="lmenuGo('status')" aria-label="Change status">${ic2('flag', 13)}<b>${esc(st)}</b>${ic2('down', 13)}</button>`);
      const tg = sh.querySelector('.tg23');
      if (tg){ tg.classList.remove('e54'); if (!tg.querySelector('.ta23')) tg.insertAdjacentHTML('beforeend', `<button class="ta23" onclick="tagAdd23(${+id})"></button>`); sub.append(tg); }
    }
    const b = (fn, ic, t) => `<button onclick="${fn}">${ic2(ic, 16)}<span>${t}</span></button>`;
    const acts = [b("lmenuGo('send')", 'msg', 'Send info'), b("lmenuGo('refer')", 'users', 'Refer')];
    if (typeof hand41 === 'function') acts.push(b(`hand41(${+id})`, 'send', 'Hand over'));
    const cta = sh.querySelector('.lcta:not(.snd2)'); if (!cta) return;
    cta.insertAdjacentHTML('afterend', `<div class="ac70">${acts.join('')}</div>`);
    // what the pencil, the status chip and the Wants to buy tile open goes straight under the buttons
    let at = sh.querySelector('.ac70');
    ['.ldrows4', '#weditor', '#deditor'].forEach(s => { const e = sh.querySelector(s); if (e){ at.after(e); at = e; } });
    buy(id);
  }
  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); try { build(id); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { build(id); } catch {} }, () => {}); return r; }; })(window.openLead);
  // saving what they want to buy updates the tile
  if (typeof window.editWants === 'function') window.editWants = (function(o){ return function(...a){ const r = o.apply(this, a);
    setTimeout(() => { const t = document.querySelector('#sheet .by70'); if (t){ t.remove(); buy(S.ol && S.ol.id); } }, 400); return r; }; })(window.editWants);
})();
