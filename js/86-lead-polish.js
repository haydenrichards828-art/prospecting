// Lead panel polish (11 Dec, Hayden: "how can we improve this to make it more polished").
// Follow up is one light control and shows which date is set. What they want: budget, then chips for rooms and type,
// the suburbs as a quiet line, the must haves as chips. Matching homes: "check price, 1 bathroom" gets its own amber
// line instead of trailing the details, and the three buttons look the same.
(function(){
  const cap = s => String(s || '').replace(/^\w/, c => c.toUpperCase());
  window.wantsView = (function(o){ return function(b){ b = b || {}; if (!hasCriteria(b)) return o(b);
    const bud = b.min && b.max ? `${money(b.min)} to ${money(b.max)}` : b.max ? `Up to ${money(b.max)}` : b.min ? `From ${money(b.min)}` : '';
    const chips = [b.beds ? b.beds + '+ bed' : '', b.baths ? b.baths + '+ bath' : '', b.cars ? b.cars + '+ car' : '', ...(b.types || []), b.flat ? 'Flat block' : '', b.land ? b.land + 'm²+' : ''].filter(Boolean);
    const subs = b.suburbs || [], musts = b.musts || [];
    return `<div class="wcard w2 w86" id="wview">
      <div class="whead"><div style="flex:1;min-width:0"><div class="wl2">Looking to buy</div><div class="wbudget${bud ? '' : ' none'}">${bud || 'Budget not set yet'}</div></div><button class="wedit" onclick="editWants(true)"><i class="ti ti-pencil"></i>Edit</button></div>
      ${chips.length ? `<div class="ch86">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
      <div class="sb86">${subs.length ? esc(subs.join(', ')) : 'Any area'}</div>
      ${musts.length ? `<div class="ch86 mu86">${musts.map(m => `<span>${ic2('check', 13)}${esc(cap(m))}</span>`).join('')}</div>` : ''}</div>`; }; })(window.wantsView);

  function polish(){ const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('lsheet')) return;
    // follow up: mark the set date
    const fu = sh.querySelector('#ln_fu'), o = S.ol || {}, ld = (S.leads || []).find(x => x.id === o.id) || {}, l = { follow_up: o.follow_up || ld.follow_up };
    if (fu && !fu.dataset.p86){ fu.dataset.p86 = 1; fu.classList.add('sg86');
      const bs = [...fu.querySelectorAll('button')], f = l.follow_up && String(l.follow_up).slice(0, 10);
      if (f && !bs.some(b => b.classList.contains('on'))){ const k = { 1: 0, 7: 1, 30: 2 }; let hit = null;
        for (const [n, i] of Object.entries(k)) if (addDaysKey(+n) === f) hit = bs[i];
        if (!hit && f >= addDaysKey(0)){ hit = bs[bs.length - 1]; hit.textContent = new Date(f + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); }
        if (hit) hit.classList.add('on'); } }
    // matching homes: split out "check ..." and tidy
    sh.querySelectorAll('.mcard').forEach(c => { if (c.dataset.p86) return; c.dataset.p86 = 1;
      const m = c.querySelector('.muted'); if (m){ const t = m.textContent, i = t.indexOf(' · check ');
        if (i >= 0){ m.textContent = t.slice(0, i); m.insertAdjacentHTML('afterend', `<div class="ck86">Check ${esc(t.slice(i + 9).replace(/, ([^,]*)$/, ' and $1'))}</div>`); } } }); }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { polish(); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { polish(); } catch {} }, () => {}); return r; }; })(window.openLead);
  window.editWants = (function(o){ return function(...a){ const r = o.apply(this, a); try { polish(); } catch {} return r; }; })(window.editWants);
})();
