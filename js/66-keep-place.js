// 9 Dec (Hayden: "when you search someone and tap on them and close them they take you off the search"): closing a person
// opened from the search results redrew the page underneath, so the results went. While a search is still typed in, the
// results come back as soon as the person closes. Clearing the search, or tapping the side bar, leaves search as before.
(function(){
  const back = () => { if (!S.searching || !(S.sq || '').trim() || document.querySelector('#ov.show')) return;
    if (document.querySelector('#main .sres10')) return; document.body.classList.add('srch'); runSearch(S.sq); };
  window.closeOv = (function(o){ return function(...a){ const was = S.searching; const r = o.apply(this, a);
    if (was){ setTimeout(back, 0); setTimeout(back, 400); } return r; }; })(window.closeOv);
  // a change saved in the panel (When to move, a note) used to redraw the Leads page behind it, over the search results
  window.drawLeads = (function(o){ return function(...a){ if (S.searching && (S.sq || '').trim() && document.querySelector('#main .sres10')) return; return o.apply(this, a); }; })(window.drawLeads);
})();
