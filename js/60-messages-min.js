// Messages, minimal (7 Dec, Hayden): no Needs you view and no All / Unread / Groups / Leads filters.
// The chat list is just the chats; on a computer the newest chat opens on the right instead of the Needs you list.
(function(){
  let busy = 0;
  // Focus sits as a small icon button at the end of the search box row instead of on a line of its own
  function tidy(){ const sr = document.querySelector('.wl15 .sr15b'), f = document.querySelector('.wl15 .lh15 button.sm');
    if (sr && f && !sr.parentElement.classList.contains('srw60')){ const w = document.createElement('div'); w.className = 'srw60'; sr.before(w); w.append(sr, f); f.title = 'Focus: keep messages quiet for a while'; } }
  // tapping the name opens the contact info panel (instead of jumping to the lead); X closes it
  const setOpen = on => { S.ip60 = on; document.querySelector('.ib15')?.classList.toggle('ip60', on); };
  document.addEventListener('click', e => { const h = e.target.closest && e.target.closest('.ib15 .hw15'); if (!h) return;
    e.preventDefault(); e.stopImmediatePropagation(); setOpen(!S.ip60); }, true);
  window.ipClose60 = () => setOpen(false);

  // Contact info, laid out like WhatsApp's: photo, name and number in the middle, round Call / Lead / Copy buttons,
  // then the lead's details as icon rows and the few actions that matter here
  function info(){ const a = document.querySelector('.ib15 aside.ip[aria-label="Lead details"]'); if (!a || a.dataset.b60 === S.ib.sel) return;
    const t = (S.ib.th || []).find(x => x.id === S.ib.sel); if (!t || !t.lead) return; const l = t.lead, ph = l.phone;
    const row = (ic, k, v) => v ? `<div class="r60"><span>${ic}</span><div><b>${esc(v)}</b><em>${k}</em></div></div>` : '';
    const btn = (ic, l2, act) => `<button class="rb60" onclick="${act}"><span>${ic}</span>${l2}</button>`;
    a.dataset.b60 = S.ib.sel;
    a.innerHTML = `<div class="tp60"><button onclick="ipClose60()" aria-label="Close contact info" title="Close">${ic2('x', 16)}</button><b>Contact info</b></div>
      <div class="hc60">${av15(t, 'xl60')}<h3>${esc(l.name || t.name)}</h3>${ph ? `<p>${esc(fmtPh2(ph))}</p>` : ''}${l.stage ? `<i>${esc(l.stage)}</i>` : ''}</div>
      <div class="ab60">${ph ? `<a class="rb60" href="tel:${esc(digits15(ph))}"><span>${i15('call', 20)}</span>Call</a>` : ''}${l.id ? btn(ic2('user', 20), 'Lead', `openLead(${+l.id})`) : ''}${ph ? btn(ic2('check', 20), 'Copy', `navigator.clipboard.writeText('${esc(digits15(ph))}');toast('Number copied')`) : ''}</div>
      <div class="sx60">${row(ic2('pin', 16), 'Address', l.address)}${row(ic2('cal', 16), 'Next step', l.next)}${row(ic2('msg', 16), 'OK to message', l.ok)}</div>
      ${t.via ? `<div class="sx60">${row(ic2('send', 16), 'Messages go by', t.via)}</div>` : ''}`; }

  new MutationObserver(() => { tidy(); try { info(); } catch {} const ib = document.querySelector('.ib15'); if (ib && typeof S !== 'undefined' && S.ip60 && !ib.classList.contains('ip60')) ib.classList.add('ip60'); if (busy || !document.querySelector('.ib15') || typeof S === 'undefined' || !S.ib || S.ib.view !== 'needs' || !desk2()) return;
    const first = document.querySelector('.wls15 .wr15'); if (!first) return;
    busy = 1; requestAnimationFrame(() => { try { if (S.ib.view === 'needs' && first.isConnected) first.click(); } finally { busy = 0; } });   // check again: Handovers draws through a moment of 'needs' (9 Dec)
  }).observe(document.body, { childList: true, subtree: true });
  const st = document.createElement('style'); st.textContent = `
.wl15 .ch15,.wl15 .lh15>h2{display:none!important}.wl15 .lh15{justify-content:flex-end}
html.nl .wl15 .two41 .rw.b:first-child{display:none!important}
.wl15 .lh15{display:none!important}
html .wl15 .srw60{display:flex;align-items:center;gap:6px;margin:12px 17px 8px 16px}.wl15 .srw60 .sr15b{flex:1;min-width:0;margin:0!important}
html .wl15 .srw60 button.sm{flex:none;height:36px!important;min-height:0!important;padding:0 12px!important;border:0!important;border-radius:2px!important;background:var(--sub,#1e232b)!important;color:var(--t2)!important;font-size:13px!important}
/* message box: the + button and the text stay part of the one rounded bar on hover and focus (no square boxes) */
html .cp15 button,html .cp15 button:hover,html .cp15 button:focus{background:none!important;border:0!important;box-shadow:none!important;outline:none!important}
html .cp15 button:focus-visible{outline:2px solid #93c0ff!important;outline-offset:-2px;border-radius:50%!important}
html .cp15 textarea,html .cp15 textarea:hover,html .cp15 textarea:focus{background:none!important;border:0!important;box-shadow:none!important;outline:none!important;border-radius:0!important}
/* the contact details panel on the right is hidden; tapping the name at the top of a chat opens and closes it */
html .ib15.chat:not(.ip60) aside.ip{display:none!important}
html .ib15 .hw15{cursor:pointer}html .ib15 .hw15:hover h2{text-decoration:underline}
/* contact info panel */
html .ib15 aside.ip[data-b60]{padding:0!important;overflow-y:auto}
.tp60{display:flex;align-items:center;gap:12px;height:56px;padding:0 12px;border-bottom:1px solid var(--line2,#232831)}
.tp60 button{width:36px;height:36px;min-height:0!important;padding:0!important;display:grid;place-items:center;border:0!important;border-radius:50%!important;background:none!important;color:var(--t2)!important;cursor:pointer}
.tp60 button:hover{background:var(--sub,#1e232b)!important;color:#f2f4f7!important}.tp60 b{font-size:15px;font-weight:600}
.hc60{display:flex;flex-direction:column;align-items:center;gap:4px;padding:28px 16px 18px;text-align:center}
.hc60 .wa15.xl60{width:96px!important;height:96px!important;font-size:32px!important;margin-bottom:10px}
#main .hc60 h3{margin:0;font-size:20px;font-weight:600}.hc60 p{margin:0;font-size:15px;color:var(--t2)}.hc60 i{font-style:normal;font-size:13px;color:var(--t3)}
.ab60{display:flex;justify-content:center;gap:12px;padding:0 16px 22px;border-bottom:1px solid var(--line2,#232831)}
.rb60{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:0!important;padding:0!important;border:0!important;background:none!important;color:#f2f4f7!important;font:inherit;font-size:13px;text-decoration:none;cursor:pointer}
.rb60 span{width:52px;height:52px;display:grid;place-items:center;border-radius:50%;background:var(--sub,#1e232b);color:#f2f4f7}.rb60:hover span{background:var(--btn,#2c333e)}
.sx60{padding:6px 0;border-bottom:1px solid var(--line2,#232831)}
.r60{display:flex;align-items:center;gap:16px;padding:10px 20px}.r60>span{flex:none;color:var(--t3);display:grid}
.r60 div{display:flex;flex-direction:column;min-width:0}.r60 b{font-size:14px;font-weight:500;color:#f2f4f7}.r60 em{font-style:normal;font-size:12px;color:var(--t3)}
/* Handovers row looks like a chat row: same height, 36px round icon, same text size */
html.nl .wl15 .two41{margin:0 17px 0 0!important;padding:0!important;gap:0!important}
html.nl .wl15 .two41 .rw.b{display:flex!important;align-items:center!important;gap:12px!important;width:100%;min-height:60px!important;padding:8px 12px!important;border:0!important;border-bottom:1px solid var(--line2,#232831)!important;border-radius:0!important;background:none!important;text-align:left}
html.nl .wl15 .two41 .rw.b:hover{background:var(--sub,#1e232b)!important}
html.nl .wl15 .two41 .rw.b>svg{flex:none;width:36px!important;height:36px!important;padding:8px;box-sizing:border-box;border-radius:50%;background:#1e3a5f;color:#93c0ff}
html.nl .wl15 .two41 .rw.b .nm{flex:1;font-size:14px!important;font-weight:400!important;color:#f2f4f7}
`; document.head.appendChild(st);
})();
