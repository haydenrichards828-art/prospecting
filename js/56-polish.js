// Polish (HAY-18, Dec 2026): moving to another page fades the new page in instead of snapping.
// Only when the page itself changes (tab, pipeline stage, list or calling view). Saving, logging a call
// and other redraws of the same page never fade, so the call loop stays instant.
(function(){
  let last = null;
  const key = () => [S.tab, S.tab === 'pipeline' ? S.pst : '', S.tab === 'calls' ? S.view : '', S.searching ? 's' : ''].join('|');
  window.render = (function(o){ return function(...a){
    const k = key(), x = o.apply(this, a);
    try { const m = document.getElementById('main'); if (m && last !== null && k !== last) m.classList.add('pg54'); } catch {}
    last = k; return x; }; })(window.render);
})();
