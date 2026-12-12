// ================= Lists that fit (12 Dec, Hayden: screens never scroll unless someone expands a group) =================
// Leads, Appraisals and Listings on a computer: each open group shows as many people as fit the screen, the most
// urgent group first (Overdue keeps the most), and a small arrow under a group shows the rest. Opening a group is the
// one time the list may scroll; the arrow turns up to close it again. Same arrow as the call screen (js/93-pipe-list.js).
// An open group shows only the arrow at the bottom (Hayden, 12 Dec: one dropdown, the bottom one); tapping its bar
// still folds it, and a folded group keeps its chevron so it shows it opens.
// Re-fits after every redraw, when a group bar is folded, and when the list changes size (a lead docked beside it).
(function(){
  S.fit94 = S.fit94 || {};
  const name = bar => ((bar.querySelector('b') || {}).textContent || bar.textContent || '').trim();
  const key = bar => (bar.classList.contains('gh44') ? S.pst || 'pipe' : 'leads') + ':' + name(bar);
  const isBar = el => el.classList.contains('lgb3') || el.classList.contains('gh44');
  const down = n => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${n ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6'}"/></svg>`;
  let busy = false;

  function fit(){
    if (busy) return; busy = true;
    try {
      const pg = document.querySelector('#main .pg2'), t = pg && pg.querySelector('.ltab3');
      if (!t || typeof desk2 !== 'function' || !desk2()) return;
      t.querySelectorAll(':scope > .mr94').forEach(x => x.remove());
      t.querySelectorAll(':scope > .cut94').forEach(x => x.classList.remove('cut94'));
      const groups = []; let g = null;
      for (const el of [...t.children]){
        if (isBar(el)){ g = { bar: el, rows: [], key: key(el) }; groups.push(g); continue; }
        if (g && el.classList.contains('lt3') && !el.classList.contains('hid45') && getComputedStyle(el).display !== 'none') g.rows.push(el); }
      if (!groups.length) return;
      const over = () => pg.scrollHeight > pg.clientHeight;
      const cutOf = x => x.rows.filter(r => r.classList.contains('cut94'));
      const sync = x => { const a = t.querySelector(`:scope > .mr94[data-k="${CSS.escape(x.key)}"]`); if (a) a.remove();
        if (S.fit94[x.key]){ if (x.rows.length > 1) arrow(x, 0, true); } else { const n = cutOf(x).length; if (n) arrow(x, n, false); } };
      groups.forEach(sync);
      if (!over()) return;
      const free = [...groups].filter(x => !S.fit94[x.key] && x.rows.length > 1);
      // 1 trim from the last group up (estimated from row heights), each keeps at least one row
      let need = pg.scrollHeight - pg.clientHeight;
      for (const x of [...free].reverse()){
        if (need <= 0) break;
        let k = x.rows.length;
        while (k > 1 && need > 0){ k--; need -= x.rows[k].offsetHeight; if (k === x.rows.length - 1) need += 22; }
        x.rows.slice(k).forEach(r => r.classList.add('cut94')); sync(x); }
      // 2 still over by a few pixels: hide one more row at a time, last group first
      for (let i = 0; i < 60 && over(); i++){
        const x = [...free].reverse().find(y => x_vis(y) > 1); if (!x) break;
        const vis = x.rows.filter(r => !r.classList.contains('cut94')); vis[vis.length - 1].classList.add('cut94'); sync(x); }
      // 3 room to spare: give rows back, first group first, while it still fits
      for (const x of free){
        for (let i = 0; i < 200; i++){ const c = cutOf(x); if (!c.length) break;
          c[0].classList.remove('cut94'); sync(x);
          if (over()){ c[0].classList.add('cut94'); sync(x); break; } } }
      function x_vis(y){ return y.rows.filter(r => !r.classList.contains('cut94')).length; }
    } finally { busy = false; } }

  function arrow(x, hidden, open){
    const last = x.rows[x.rows.length - 1]; if (!last) return;
    const b = document.createElement('button'); b.className = 'mr94'; b.dataset.k = x.key;
    b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.setAttribute('aria-label', open ? 'Show less' : `Show ${hidden} more`);
    b.innerHTML = down(open);
    b.onclick = e => { e.stopPropagation(); if (open) delete S.fit94[x.key]; else S.fit94[x.key] = true; fit(); };
    last.after(b); }

  // after the folded groups have closed (js/54-fold-groups.js runs after a redraw too), and once more a moment later
  const later = (() => { let t = 0, u = 0; return () => { cancelAnimationFrame(t); clearTimeout(u); t = requestAnimationFrame(fit); u = setTimeout(fit, 80); }; })();
  for (const f of ['drawLeads', 'viewPipeline', 'paintPipe']){
    if (typeof window[f] === 'function') window[f] = (function(o){ return function(...a){ const r = o.apply(this, a); later(); if (r && typeof r.then === 'function') r.then(later, () => {}); return r; }; })(window[f]); }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.ltab3 .lgb3, .ltab3 .gh44')) setTimeout(later, 0); }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('.ltab3 .lgb3, .ltab3 .gh44')) setTimeout(later, 0); }, true);
  // the list's own size: window, docked lead panel, side bar folding
  let ro = null, seen = null;
  new MutationObserver(() => { const pg = document.querySelector('#main .pg2'); if (pg === seen) return; seen = pg; if (ro) ro.disconnect(); if (!pg || !window.ResizeObserver) return;
    ro = new ResizeObserver(later); ro.observe(pg); }).observe(document.getElementById('main') || document.body, { childList: true });

  const st = document.createElement('style');
  st.textContent = `html body #main .ltab3>.cut94{display:none!important}
html body #main .ltab3 .lgb3:not(.shut45) .cv45,html body #main .ltab3 .gh44:not(.shut45) .cv45{display:none!important}
html body #main .ltab3>button.mr94{display:flex;align-items:center;justify-content:center;width:100%;height:20px;margin:2px 0 0;padding:0;border:0;border-radius:0;background:none;color:#8b95a3;cursor:pointer;min-height:0}
html body #main .ltab3>button.mr94:hover{color:#eef1f5}
html body #main .ltab3>button.mr94:focus-visible{outline:2px solid #93c0ff;outline-offset:-2px}`;
  document.head.appendChild(st);
})();
