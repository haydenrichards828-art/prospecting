// Properties is its own page (9 Dec, Hayden: "make properties be a different tab instead of being a sub tab in leads").
// On a computer it sits in the side bar under Pipeline, after Leads; on a phone it is in More. The Leads and Properties
// switch at the top of Leads goes, and each page has its own title. Going to Leads from anywhere opens Leads, not
// whichever of the two was open last.
(function(){
  const pipe = SIDE.find(x => x[0] === 'pipe'); if (pipe && !pipe[3].some(k => k[0] === 'props')) pipe[3].splice(1, 0, ['props', 'Properties', 'house']);
  let toProps = false;
  window.go = (function(o){ return function(t, ...a){ if (t === 'leads'){ S.lview = toProps ? 'listings' : 'leads'; toProps = false; } return o.call(this, t, ...a); }; })(window.go);
  window.goProps68 = function(){ try { closePop2(); } catch {} closeOv(); S.lp58 = null; toProps = true; go('leads'); };
  window.tabName = (function(o){ return function(){ return !S.searching && S.tab === 'leads' && S.lview === 'listings' ? 'Properties' : o(); }; })(window.tabName);
  window.sideGo = (function(o){ return function(k){ if (k === 'props') return goProps68(); return o(k); }; })(window.sideGo);
  window.sideOn = (function(o){ return function(k){ if (S.searching) return false;
    if (k === 'props') return S.tab === 'leads' && S.lview === 'listings';
    if (k === 'leads') return S.tab === 'leads' && S.lview !== 'listings'; return o(k); }; })(window.sideOn);
  // the page: no switch, its own title, and the side bar marks the right one
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a);
    try { const m = document.getElementById('main');
      m?.querySelectorAll('.seg2, .seg').forEach(s => { if ([...s.querySelectorAll('button')].some(b => /^Properties\b/.test(b.textContent.trim()))) s.remove(); });
      const h = m?.querySelector('.ph2 h1'); if (h && !m.querySelector('.lp58')) h.textContent = S.lview === 'listings' ? 'Properties' : 'Leads';
      document.querySelectorAll('.tabbtn').forEach(t => t.textContent = tabName());
      const sd = document.querySelector('.side2'); if (sd) sd.outerHTML = sideHTML(); } catch (e){ console.error(e); }
    return r; }; })(window.drawLeads);
  // phone: Properties in More
  window.tbMore2 = (function(o){ return function(...a){ const r = o.apply(this, a);
    const g = document.querySelector('#sheet .g2'); if (g && !g.querySelector('.pr68')) g.insertAdjacentHTML('afterbegin', row2('#ca8a04', 'house', 'Properties', 'Homes for sale and the buyers who fit', chev2(), 'goProps68()').replace('class="r2', 'class="r2 pr68'));
    return r; }; })(window.tbMore2);
})();
