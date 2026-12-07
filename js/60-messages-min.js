// Messages, minimal (7 Dec, Hayden): no Needs you view and no All / Unread / Groups / Leads filters.
// The chat list is just the chats; on a computer the newest chat opens on the right instead of the Needs you list.
(function(){
  let busy = 0;
  new MutationObserver(() => { if (busy || !document.querySelector('.ib15') || typeof S === 'undefined' || !S.ib || S.ib.view !== 'needs' || !desk2()) return;
    const first = document.querySelector('.wls15 .wr15'); if (!first) return;
    busy = 1; requestAnimationFrame(() => { try { first.click(); } finally { busy = 0; } });
  }).observe(document.body, { childList: true, subtree: true });
  const st = document.createElement('style'); st.textContent = `
.wl15 .ch15,.wl15 .lh15>h2{display:none!important}.wl15 .lh15{justify-content:flex-end}
.wl15 .two41 .rw.b:first-child{display:none!important}
`; document.head.appendChild(st);
})();
