// ---------- Open home calls (9 Dec, Hayden: "standardise the buyers list with all the other lists" and "we need to make
// a dial mode specifically for getting people to open houses") ----------
// The list of enquiries for an open home now looks like every other call sheet: a blue Start calling bar, then one row a
// person (name and number, what they asked, their last result), and no buttons on the rows. Start calling, or tapping a
// person, opens the open home dial mode: the call screen, made for asking people through an open home.
//   Left:  their name, the big number, notes, and the five results (Coming, Maybe, No answer, Can't make it, Not looking,
//          keys 1 to 5). A result saves and brings up the next person. Skip (S) and More (M), Escape back to the list.
//   Right: the open home (when it is, with Set the time if there isn't one, and how many are coming), the invite text with
//          Text it and Copy, and what they asked about when they enquired.
// People with no phone stay on the list but are left out of the dial.
(function(){
  const L = () => (S.el || []).find(x => x.id === S.elid) || {};
  const rows = () => S.erows || [];
  const open = c => !c.dnc && !!c.phone && (!c.outcome || c.outcome === 'no_answer');
  // who to call, in order: not tried yet first, then the ones who didn't answer
  const queue = () => rows().filter(c => open(c) && !c.outcome).concat(rows().filter(c => open(c) && c.outcome === 'no_answer'));
  const RES = [['coming', 'Coming', 'var(--ap)', 'check'], ['maybe', 'Maybe', 'var(--cb)', 'clock'], ['no_answer', 'No answer', 'var(--na)', 'na'], ['not_coming', 'Can\'t make it', '#4b5565', 'cal'], ['not_looking', 'Not looking', 'var(--ns)', 'x']].reverse();   // 11 Dec (Hayden): Coming on the far right, Not looking on the left; keys 1 to 5 follow left to right
  const enq = c => c.enquired_on ? 'Enquired ' + new Date(c.enquired_on + 'T00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '';
  const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

  // ---- the list: the same rows as the other call sheets ----
  window.eRow = function(c){ const nm = eName(c), o = EOUT[c.outcome], ask = c.crm_note || c.note || '';
    const sub = [c.phone ? fmtPh2(c.phone) : 'No phone', nm.extra].filter(Boolean).join(' · ');
    const last = c.dnc ? ['Do not call', 'var(--nsT)'] : o ? [o[0], o[2]] : null;
    return `<div class="lg3 oh65r${c.outcome && c.outcome !== 'no_answer' ? ' dn' : ''}" onclick="ohDial65(${c.id})" title="${esc(c.name || '')}">
      <div class="st3 ti65" aria-hidden="true">${esc(ini(nm.name))}</div>
      <div class="nm3"><b>${esc(nm.name)}${c.lead_id ? ' ' + (window.person91 && person91(c.lead_id) ? tags91(person91(c.lead_id)) : '<span class="stag">Lead</span>') : ''}</b><span class="${c.phone ? '' : 'q65'}">${esc(sub)}</span></div>
      <div class="why3"><b class="wy4">${esc(ask || 'Enquired on this home')}</b><span class="wb4">${esc([enq(c), c.attempts > 1 ? c.attempts + ' tries' : ''].filter(Boolean).join(' · '))}</span></div>
      <div class="lc3">${last ? `<b style="color:${last[1]}">${esc(last[0])}</b><span>${c.attempts ? c.attempts + (c.attempts === 1 ? ' call' : ' calls') : ''}</span>` : ''}</div>
      <div class="ac3"><span class="ch3">${ic2('chev', 16)}</span></div></div>`; };

  // the header (address, counts, Open time and more) goes: Start calling is the one thing at the top, like the other lists
  function tidyList(){ const lm = document.querySelector('#main .lm2'); if (!lm) return; const h = lm.querySelector('.oh2h'); if (!h) return;
    const n = queue().length;
    h.outerHTML = `<button class="go38" onclick="ohDial65()" ${n ? '' : 'disabled'}>${ic2('phone', 20)}<b>${n ? 'Start calling' : 'Everyone has been called'}</b><span>${n} left</span></button>`; }

  // ---- the dial mode ----
  window.ohDial65 = function(id){ const q = queue(); S.ohd = id || (q[0] && q[0].id) || null; if (!S.ohd) return toast('Everyone has been called'); draw(); };
  window.ohExit65 = function(){ S.ohd = null; drawList(); };
  const cur = () => rows().find(c => c.id === S.ohd);
  function nextAfter(id){ const q = queue().filter(c => c.id !== id); const all = rows(), i = all.findIndex(c => c.id === id);
    return (q.find(c => all.indexOf(c) > i && !c.outcome) || q.find(c => !c.outcome) || q[0] || {}).id || null; }
  window.ohAct65 = function(outcome){ const c = cur(); if (!c) return; const note = document.getElementById('note65')?.value;
    const nx = nextAfter(c.id); S.ohd = nx; eSet(c.id, outcome, typeof note === 'string' ? note : undefined);
    if (!nx) setTimeout(() => toast('That was the last one on the list'), 1600); };
  window.ohSkip65 = function(){ const c = cur(); if (!c) return; S.ohd = nextAfter(c.id) || c.id; draw(); };
  window.ohNote65 = function(v){ const c = cur(); if (!c) return; c.note = v; api('econtact', { id: c.id, outcome: c.outcome || null, note: v }).catch(() => {}); };
  window.ohCopy65 = function(){ const c = cur(); if (!c) return; navigator.clipboard?.writeText(ohText(c)).then(() => toast('Invite copied'), () => toast('Couldn\'t copy')); };
  function draw(){ const m = document.getElementById('main'), c = cur(); if (!m) return; if (!c){ S.ohd = null; return drawList(); }
    const l = L(), nm = eName(c), q = queue(), left = q.length, pos = q.findIndex(x => x.id === c.id);
    const addr = l.address ? `${l.address}${l.suburb ? ', ' + l.suburb : ''}` : (l.title || 'Open home');
    const tel = c.phone ? String(c.phone).replace(/[^\d+]/g, '') : '';
    const num = c.phone && !c.dnc ? `<a class="num2" href="tel:${esc(tel)}" onclick="return hoursOk(event)">${ic2('phone', 26)}<span style="flex:1">${esc(fmtPh2(c.phone))}</span><span class="key2">C</span></a>`
      : `<div class="num2 sol" aria-disabled="true">${ic2('phone', 26)}<span style="flex:1">${c.dnc ? 'Do not call' : 'No phone'}</span></div>`;
    const o = EOUT[c.outcome];
    m.className = 'v2main';
    m.innerHTML = `<div class="oh65">
      <section class="l65">
        <div class="t65"><button class="bk65 bka" onclick="ohExit65()" aria-label="Back to the list">${ic2('back', 20)}</button><span>${pos >= 0 ? `${pos + 1} of ${left}` : `${left} left`}</span></div>
        <div><h1 class="nm65" title="${esc(c.name || '')}">${esc(nm.name)}</h1><p class="sb65">${esc([nm.extra, enq(c), c.attempts ? c.attempts + (c.attempts === 1 ? ' call so far' : ' calls so far') : '', o ? 'Last: ' + o[0] : ''].filter(Boolean).join(' · '))}</p></div>
        ${num}
        <textarea class="note2" id="note65" placeholder="Notes" aria-label="Notes" onchange="ohNote65(this.value)">${esc(c.note || '')}</textarea>
        <div class="bar2x">${RES.map(([k, t, col, ic], i) => `<button style="--c:${col}" onclick="ohAct65('${k}')"${c.outcome === k ? ' aria-pressed="true"' : ''}>${ic2(ic, 22)}<span>${t}</span><span class="k">${i + 1}</span></button>`).join('')}</div>
        <p class="ph65">${l.open_at ? 'Open ' + esc(ohWhen(l.open_at)) : '<b>No open home time set</b>'} · ${l.coming || 0} coming</p>
        <div class="ends2"><button class="i92" onclick="ohSkip65()" aria-label="Skip" title="Skip">${ic2('skip', 22)}<span class="k kb2">S</span></button>${c.phone && !c.dnc ? `<button class="tx65b" onclick="openUrl(smsLink('${esc(c.phone)}',ohText((S.erows||[]).find(x=>x.id===${c.id}))))">${ic2('msg', 18)}Invite</button>` : ''}<button class="i92" onclick="eMore(${c.id})" aria-label="More" title="More">${ic2('more', 22)}<span class="k kb2">M</span></button></div>
      </section>
      <section class="r65">
        <div class="cd65"><span class="lab2 h52"><i style="background:#0d9488">${ic2('house', 14)}</i>The open home</span>
          <b class="ad65">${esc(addr)}</b>
          ${l.open_at ? `<p class="wh65">Open ${esc(ohWhen(l.open_at))}</p>` : `<p class="wh65 no">No time set yet, so the invite can't say when</p>`}
          <div class="ct65"><span style="--c:#7ee2a8"><b>${l.coming || 0}</b>Coming</span><span style="--c:var(--cbT)"><b>${l.maybe || 0}</b>Maybe</span><span><b>${left}</b>Left to call</span></div>
          <div class="g2 bt65">${row2('#0d9488', 'cal', l.open_at ? 'Change the time' : 'Set the time', '', chev2(), `elSettings(${l.id})`)}</div></div>
        <div class="cd65"><span class="lab2 h52"><i style="background:#2563eb">${ic2('msg', 14)}</i>Invite text</span>
          <p class="tx65">${esc(ohText(c))}</p>
          <div class="ib65">${c.phone && !c.dnc ? `<button class="b2 pri" onclick="openUrl(smsLink('${esc(c.phone)}',ohText((S.erows||[]).find(x=>x.id===${c.id}))))">${ic2('send', 16)}Text it</button>` : ''}<button class="b2" onclick="ohCopy65()">Copy</button></div></div>
        ${c.crm_note ? `<div class="cd65"><span class="lab2 h52"><i style="background:#d97706">${ic2('search', 14)}</i>Notes</span><p class="tx65 nt65">${esc(c.crm_note)}</p></div>` : ''}
      </section></div>`;
    const n = document.getElementById('note65'); if (n) n.addEventListener('input', () => { const x = cur(); if (x) x.note = n.value; });
  }

  // redraws (a result saved, the counts refreshed) keep the dial mode up while it is open
  window.drawList2 = (function(o){ return function(...a){ if (S.ohd && S.ohSel && S.tab === 'calls'){ const r = o.apply(this, a); draw(); return r; }
    const r = o.apply(this, a); try { if (S.ohSel) tidyList(); } catch (e){ console.error(e); } return r; }; })(window.drawList2);
  // leaving the list, or opening another one, ends the dial mode
  window.go = (function(o){ return function(...a){ S.ohd = null; return o.apply(this, a); }; })(window.go);
  window.openEList = (function(o){ return function(...a){ S.ohd = null; return o.apply(this, a); }; })(window.openEList);
  // Enter on the list starts calling, as it does on the other lists
  window.startSub = (function(o){ return function(...a){ if (S.ohSel && !S.ohd && S.tab === 'calls') return ohDial65(); return o.apply(this, a); }; })(window.startSub);
  document.addEventListener('keydown', e => { if (!S.ohd || S.tab !== 'calls' || !document.querySelector('#main .oh65')) return;
    if (document.querySelector('#ov.show')) return; const t = e.target; if (t && /^(TEXTAREA|INPUT|SELECT)$/.test(t.tagName)){ if (e.key === 'Escape') t.blur(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), i = '12345'.indexOf(k);
    if (i >= 0 || ['s', 'm', 'c', 'escape'].includes(k)) e.stopImmediatePropagation();   // the main call screen's keys must not fire too
    if (i >= 0){ e.preventDefault(); return ohAct65(RES[i][0]); }
    if (k === 's'){ e.preventDefault(); return ohSkip65(); }
    if (k === 'm'){ e.preventDefault(); const c = cur(); return c && eMore(c.id); }
    if (k === 'c'){ const a = document.querySelector('#main .oh65 a.num2'); if (a){ e.preventDefault(); a.click(); } return; }
    if (k === 'escape'){ e.preventDefault(); return ohExit65(); } }, true);

  const st = document.createElement('style'); st.textContent = `
.oh65r .ti65{display:grid;place-items:center;font-weight:700;font-size:14px;color:#c3cad4;background:#232933}
.oh65r .q65{color:#858e9c}.oh65r.dn .nm3 b{color:#c3cad4}
.go38:disabled{background:#232933!important;color:#a3acb9!important;cursor:default}
#main .oh65{flex:1;min-height:0;height:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);overflow:hidden}
.oh65 .l65{display:flex;flex-direction:column;gap:12px;min-height:0;padding:16px 24px 20px;border-right:1px solid var(--line2,#232831)}
.oh65 .t65{display:flex;align-items:center;justify-content:space-between;color:#858e9c;font-size:13px}
.oh65 .bk65{display:inline-flex;align-items:center;gap:6px;height:32px;min-height:0!important;padding:0 12px!important;border:0!important;border-radius:2px!important;background:var(--btn,#232933)!important;color:#f2f4f7!important;font-size:13px;font-weight:600}
.oh65 .nm65{margin:0;font-size:clamp(24px,3.2vw,34px);line-height:1.15;font-weight:700;color:#f2f4f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.oh65 .sb65{margin:4px 0 0;font-size:14px;color:#a3acb9}
.oh65 textarea.note2{flex:1;min-height:80px!important}
.oh65 .r65{min-height:0;overflow:auto;padding:16px 24px 20px;display:flex;flex-direction:column;gap:20px}
.oh65 .cd65{display:flex;flex-direction:column;gap:8px}
.oh65 .cd65>.lab2{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:#a3acb9}
.oh65 .cd65>.lab2 i{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:2px;color:#fff}
.oh65 .ad65{font-size:20px;color:#f2f4f7}.oh65 .wh65{margin:0;font-size:15px;color:#c3cad4}.oh65 .wh65.no{color:var(--cbT,#ffc864)}
.oh65 .ct65{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;margin-top:4px}
.oh65 .ct65 span{display:flex;flex-direction:column;gap:2px;padding:10px 12px;background:var(--sub,#1e232b);font-size:12px;color:#a3acb9}
.oh65 .ct65 b{font-size:22px;line-height:1.1;color:var(--c,#f2f4f7)}
.oh65 .bt65{margin:4px 0 0}
.oh65 .tx65{margin:0;font-size:15px;line-height:1.5;color:#c3cad4}
.oh65 .ph65,.oh65 .tx65b{display:none!important}.oh65 .ph65 b{color:var(--cbT,#ffc864);font-weight:600}
.oh65 .ib65{display:flex;gap:8px}.oh65 .ib65 .b2{height:40px;min-height:0!important;display:inline-flex;align-items:center;gap:8px}
@media(max-width:899px){
 #main .oh65{display:flex;flex-direction:column;overflow:auto}
 .oh65 .l65{border-right:0;padding:12px 16px 16px;min-height:auto}
 .oh65 textarea.note2{min-height:64px!important;flex:none}
 .oh65 .bar2x button{font-size:12px!important}
 .oh65 .r65{display:none}
 .oh65 .ph65{display:block!important;margin:0;font-size:14px;color:#a3acb9}
 .oh65 .tx65b{display:flex!important}.oh65 .ends2{grid-template-columns:repeat(3,minmax(0,1fr))}
 #main .oh65{overflow:hidden}.oh65 .l65{flex:1;min-height:0}.oh65 textarea.note2{flex:1;min-height:56px!important}
}`;
  document.head.appendChild(st);
})();
