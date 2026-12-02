// Lead sheet fit (1 Dec). On a computer the lead sheet was one narrow column: name, call, notes, follow up, then what
// they want to buy and every matching home underneath, so a buyer with a few matches meant scrolling.
// On screens at least 1000px wide it now opens wider with two columns: who they are, calling, notes and follow up on
// the left; what they want to buy and the matching homes on the right. Each column scrolls on its own if it must.
// Phones and sellers with nothing for the right column keep the single column.
(function(){
  const RIGHT = '#wview_box, .weditor, .lsec';
  function fit(){
    const sh = document.querySelector('#sheet.lsheet'); if (!sh || sh.querySelector('.lc29')) return;
    sh.classList.remove('two29');  // the sheet element is reused: a seller opened after a buyer must not stay wide
    // on the Leads list the sheet sits beside the list, 460px wide: too narrow to split, so it stays one column
    if (innerWidth < 1000 || document.querySelector('#main .ltab3')) return;
    const right = [...sh.querySelectorAll(':scope > ' + RIGHT.split(', ').join(', :scope > '))].filter(e => e.textContent.trim() || e.classList.contains('weditor'));
    if (!right.some(e => e.offsetHeight > 0)) return;
    const head = sh.querySelector(':scope > .lhead');
    const L = document.createElement('div'), R = document.createElement('div'), row = document.createElement('div');
    L.className = 'lc29 l'; R.className = 'lc29 r'; row.className = 'lrow29';
    [...sh.children].forEach(c => { if (c === head) return; (right.includes(c) || c.matches(RIGHT) ? R : L).appendChild(c); });
    row.append(L, R); sh.appendChild(row); sh.classList.add('two29'); }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { fit(); } catch (e) { console.error(e); }
    // parts of the sheet (matches, notes) can arrive a moment later
    setTimeout(() => { try { const sh = document.querySelector('#sheet.lsheet.two29'); if (sh){ const R = sh.querySelector('.lc29.r'); sh.querySelectorAll(':scope > ' + RIGHT.split(', ').join(', :scope > ')).forEach(e => R.appendChild(e)); sh.querySelectorAll(':scope > :not(.lhead):not(.lrow29)').forEach(e => sh.querySelector('.lc29.l').appendChild(e)); } else fit(); } catch {} }, 250);
    return r; }; })(window.openLead);
})();
// 2 Dec: on a computer the address sits beside the name in the header, not on its own line under it
(function(){
  function head(){ if (innerWidth < 1000) return; const sh = document.querySelector('#sheet.lsheet'); if (!sh) return;
    const h = sh.querySelector('.lhead h3'), a = sh.querySelector('.laddr'); if (!h || !a) return;
    const t = a.textContent.trim(); if (!t) return;
    let s = sh.querySelector('.lhead .had29'); if (!s){ s = document.createElement('span'); s.className = 'had29'; h.after(s); }
    s.textContent = t; a.classList.add('moved29'); }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { head(); } catch {} setTimeout(() => { try { head(); } catch {} }, 260); return r; }; })(window.openLead);
})();
