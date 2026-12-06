// ---------- Calls list (HAY-38) ----------
// On a computer the side bar and the list menu read as one panel: the list menu shares the side bar's colour and runs
// up behind the Calls title. A body class (set after each redraw) marks when the call list is showing (no page wide :has() rules, they slow Safari).
(function(){
const mark = () => { const on = !!document.querySelector('#main > .list2 > .rail22'); document.body.classList.toggle('cl38', on); };
['render', 'drawList', 'drawList2', 'go'].forEach(f => { const o = window[f]; if (typeof o !== 'function') return;
  window[f] = function(...a){ const r = o.apply(this, a); try { mark(); } catch {} if (r && typeof r.then === 'function') r.then(mark, mark); return r; }; });
})();
