// The lead panel follows its own width (11 Dec, Hayden: "since we have a slider, optimise the layout for each spacing").
// Dragging the panel edge (js/74) changes the layout live, not only when the panel opens:
//   under 560px   one column, the big call bar, icons only at the top (js/87 nw87)
//   560 to 899px  one column, a little more room; Call and Text move to the top from 700px
//   900px and up  two columns: who they are, notes and follow up on the left; what they want to buy and the matching
//                 homes on the right (the same split js/29 makes), when there is anything for the right column
(function(){
  const RIGHT = '#wview_box, .weditor, .lsec';
  const tier = w => w < 560 ? 's' : w < 900 ? 'm' : 'l';
  function split(sh){ if (sh.querySelector('.lrow29')) return;
    const right = [...sh.querySelectorAll(':scope > ' + RIGHT.split(', ').join(', :scope > '))].filter(e => e.textContent.trim() || e.classList.contains('weditor'));
    if (!right.some(e => e.offsetHeight > 0)) return;
    const head = sh.querySelector(':scope > .lhead'), L = document.createElement('div'), R = document.createElement('div'), row = document.createElement('div');
    L.className = 'lc29 l'; R.className = 'lc29 r'; row.className = 'lrow29';
    [...sh.children].forEach(c => { if (c === head || c.classList.contains('ft87')) return; (right.includes(c) || c.matches(RIGHT) ? R : L).appendChild(c); });
    row.append(L, R); head ? head.after(row) : sh.prepend(row); sh.classList.add('two29'); }
  function join(sh){ const row = sh.querySelector(':scope > .lrow29'); if (!row) return;
    const kids = [...row.querySelectorAll(':scope > .lc29.l > *'), ...row.querySelectorAll(':scope > .lc29.r > *')];
    kids.forEach(k => row.before(k)); row.remove(); sh.classList.remove('two29'); }
  function fit(){ const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('lsheet') || innerWidth < 600) return;
    const w = sh.clientWidth; if (!w) return; const t = tier(w);
    if (sh.dataset.t89 === t && (t !== 'l' || sh.querySelector('.lrow29'))) return; sh.dataset.t89 = t;
    sh.classList.remove('t89s', 't89m', 't89l'); sh.classList.add('t89' + t);
    t === 'l' ? split(sh) : join(sh); }
  let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { try { fit(); } catch (e){ console.error(e); } }); };
  if (window.ResizeObserver){ const ro = new ResizeObserver(soon); const go = () => { const sh = document.getElementById('sheet'); sh ? ro.observe(sh) : setTimeout(go, 500); }; go(); }
  addEventListener('resize', soon);
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); const sh = document.getElementById('sheet'); if (sh) delete sh.dataset.t89;
    soon(); setTimeout(soon, 350); if (r && typeof r.then === 'function') r.then(soon, () => {}); return r; }; })(window.openLead);
})();
