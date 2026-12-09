// Lead panel (Hayden, 9 Dec: "people are finding it hard to find this information"). Everything that used to hide
// behind ⋯ is now in plain sight, the way HubSpot, Follow Up Boss and Pipedrive lay out a contact:
//  * the status sits beside the overdue line as a chip, tap it to change it (HubSpot and FUB show the stage up top)
//  * one row of labelled actions under Call and Text (HubSpot's row of activity icons under the name)
//  * the editors those actions open sit right under that row, not below the notes
// ⋯ keeps only Delete lead, the one thing that should take two taps.
(function(){
  const lead = id => (S.leads || []).find(x => x.id === id);
  function strip(id){
    const sh = document.getElementById('sheet'), l = lead(id);
    if (!sh || !l || !sh.classList.contains('lsheet') || sh.querySelector('.ac70')) return;
    sh.classList.add('s70');
    const st = (LST2.find(s => s[0] === (l.status || 'Lead')) || [0, l.status || 'Lead'])[1];
    const sub = sh.querySelector('.lhead .lsub');
    if (sub && !sub.querySelector('.st70'))
      sub.insertAdjacentHTML('beforeend', `<button class="st70" onclick="lmenuGo('status')" aria-label="Change status">${ic2('flag', 13)}<b>${esc(st)}</b>${ic2('down', 13)}</button>`);
    const b = (fn, ic, t) => `<button onclick="${fn}">${ic2(ic, 18)}<span>${t}</span></button>`;
    const acts = [b("lmenuGo('who')", 'user', 'Edit'), b("lmenuGo('buy')", 'search', 'Buying'), b("lmenuGo('send')", 'msg', 'Message'),
      b("lmenuGo('refer')", 'users', 'Refer')];
    if (typeof hand41 === 'function') acts.push(b(`hand41(${+id})`, 'send', 'Hand over'));
    if (typeof tag54 === 'function') acts.push(b(`tag54(${+id})`, 'tag', 'Tag'));
    const cta = sh.querySelector('.lcta:not(.snd2)'); if (!cta) return;
    cta.insertAdjacentHTML('afterend', `<div class="ac70" style="--n:${acts.length}">${acts.join('')}</div>`);
    // what those buttons open goes straight under them
    let at = sh.querySelector('.ac70');
    ['.ldrows4', '#weditor', '#deditor'].forEach(s => { const e = sh.querySelector(s); if (e){ at.after(e); at = e; } });
  }
  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); try { strip(id); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { strip(id); } catch {} }, () => {}); return r; }; })(window.openLead);
})();
