// Messages, minimal (7 Dec, Hayden): no Needs you view and no All / Unread / Groups / Leads filters.
// The chat list is just the chats; on a computer the newest chat opens on the right instead of the Needs you list.
(function(){
  let busy = 0;
  // Focus sits as a small icon button at the end of the search box row instead of on a line of its own
  function tidy(){ const sr = document.querySelector('.wl15 .sr15b'), f = document.querySelector('.wl15 .lh15 button.sm');
    if (sr && f && !sr.parentElement.classList.contains('srw60')){ const w = document.createElement('div'); w.className = 'srw60'; sr.before(w); w.append(sr, f); f.title = 'Focus: keep messages quiet for a while'; } }
  new MutationObserver(() => { tidy(); if (busy || !document.querySelector('.ib15') || typeof S === 'undefined' || !S.ib || S.ib.view !== 'needs' || !desk2()) return;
    const first = document.querySelector('.wls15 .wr15'); if (!first) return;
    busy = 1; requestAnimationFrame(() => { try { first.click(); } finally { busy = 0; } });
  }).observe(document.body, { childList: true, subtree: true });
  const st = document.createElement('style'); st.textContent = `
.wl15 .ch15,.wl15 .lh15>h2{display:none!important}.wl15 .lh15{justify-content:flex-end}
html.nl .wl15 .two41 .rw.b:first-child{display:none!important}
.wl15 .lh15{display:none!important}
html .wl15 .srw60{display:flex;align-items:center;gap:6px}.wl15 .srw60 .sr15b{flex:1;min-width:0;margin:0!important}
html .wl15 .srw60 button.sm{flex:none;height:36px!important;min-height:0!important;padding:0 12px!important;border:0!important;border-radius:2px!important;background:var(--sub,#1e232b)!important;color:var(--t2)!important;font-size:13px!important}
/* Handovers row looks like a chat row: same height, 36px round icon, same text size */
html.nl .wl15 .two41{margin:0!important;padding:0!important;gap:0!important}
html.nl .wl15 .two41 .rw.b{display:flex!important;align-items:center!important;gap:12px!important;width:100%;min-height:60px!important;padding:8px 12px!important;border:0!important;border-bottom:1px solid var(--line2,#232831)!important;border-radius:0!important;background:none!important;text-align:left}
html.nl .wl15 .two41 .rw.b:hover{background:var(--sub,#1e232b)!important}
html.nl .wl15 .two41 .rw.b>svg{flex:none;width:36px!important;height:36px!important;padding:9px;box-sizing:border-box;border-radius:50%;background:#1e3a5f;color:#93c0ff}
html.nl .wl15 .two41 .rw.b .nm{flex:1;font-size:14px!important;font-weight:400!important;color:#f2f4f7}
`; document.head.appendChild(st);
})();
