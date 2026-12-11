// Lead panel header (11 Dec, Hayden picked it from the mockup): the name with a small status tag, the address under it,
// then one quiet line: Last spoke and Follow up. The status tag still opens the status picker; tags sit at the end of that line.
(function(){
  const day = k => new Date(k + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  // the follow up date is a button (Hayden, 11 Dec): tap to pick Tomorrow, 1 week, 1 month or a date
  // a past date is just the date, no Overdue word and no red (HAY-102)
  const tmTxt = t => { if (!t) return ''; const [h, m] = String(t).split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };
  function fuBtn(l){ const f = l.follow_up && String(l.follow_up).slice(0, 10), n = f ? dueIn(f) : null, tm = f && l.follow_up_time ? ', ' + tmTxt(l.follow_up_time) : '';
    const t = !f ? 'Set a date' : (n < 0 ? day(f) : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : day(f)) + tm;
    return `<button class="fu87 ${!f ? 'q87' : n === 0 ? 'td87' : ''}" onclick="fu87(this)" aria-haspopup="dialog" aria-label="Follow up ${esc(t)}">${ic2('cal', 14)}<i class="k87">Follow up</i><b>${esc(t)}</b>${ic2('down', 13)}</button>`; }
  // the follow up date saves as before; the time (or no time) saves through the integrations function
  async function setFu(key, time){ const o = S.ol; if (!o || !o.id) return; const l = (S.leads || []).find(x => x.id === o.id);
    o.follow_up = key; await fuSave6();
    try { if (!window.DEMO_ON) await int76('fu_time', { id: o.id, time: time || null }); if (l) l.follow_up_time = time || null; o.follow_up_time = time || null; } catch (e){ toast("Couldn't save the time. " + e.message); }
    const b = document.querySelector('#sheet .fu87'); if (b) b.outerHTML = fuBtn({ follow_up: key, follow_up_time: time || null }); }
  // the follow up button opens the same wheel as an appraisal: day, hour, minutes, AM or PM, and No time
  window.fu87 = function(btn){ const o = S.ol || {}, l = (S.leads || []).find(x => x.id === o.id) || o;
    const f = String(o.follow_up || l.follow_up || '').slice(0, 10), tm = o.follow_up_time || l.follow_up_time, ok = f && f >= addDaysKey(0);
    apptDrop74(btn, { title: 'Follow up', label: 'Follow up', auto: true, iso: ok && tm ? sydToISO(f + 'T' + String(tm).slice(0, 5)) : undefined, day: ok && !tm ? f : undefined,
      go: v => { const s = sydInput(new Date(v)); setFu(s.slice(0, 10), s.slice(11, 16)); }, skip: d => setFu(d, null) }); };
  // the appraisal sits by the follow up (Hayden, 11 Dec: it isn't something we know about them, it's something we book)
  function apBtn(l){ const a = window.appr40 ? appr40(l) : { t: 'Not yet', k: 0 }, done = !!a.k;
    const t = done ? String(a.t).replace(/^Booked:?\s*/, '') || 'Booked' : 'Book one';
    return `<button class="ap87 ${done ? '' : 'q87'}" onclick="ff40(${+l.id},'ap')">${ic2('house', 14)}<i class="k87">Appraisal</i><b>${esc(t.replace(/^set a time$/i, 'Set a time'))}</b></button>`; }
  window.apRefresh87 = () => { const l = (S.leads || []).find(x => x.id === (S.ol || {}).id), b = document.querySelector('#sheet .ap87'); if (l && b) b.outerHTML = apBtn(l); };
  setTimeout(() => { if (window.apptLeadGo40) window.apptLeadGo40 = (function(o){ return async function(...a){ const r = await o.apply(this, a); try { apRefresh87(); } catch {} return r; }; })(window.apptLeadGo40); }, 0);
  // Seller or buyer, shown beside the status (Hayden, 11 Dec: it didn't show anywhere). Tap to change.
  const TY = [['Potential Vendor', 'Seller', 'se87'], ['Buyer', 'Buyer', 'by87'], ['Buyer/Vendor', 'Buying and selling', 'bo87'], ['Investor', 'Investor', 'iv87'], ['Past Appraisal', 'Past appraisal', 'pa87'], ['Past Client', 'Past client', 'pa87'], ['Other', 'Other', 'pa87']];
  const tyOf = v => TY.find(t => t[0] === v);
  function tyBtn(l){ const t = tyOf(l.lead_type); return `<button class="ty87 ${t ? t[2] : 'q87'}" onclick="ty87(this)" aria-haspopup="menu" title="Seller or buyer">${esc(t ? t[1] : 'Seller or buyer?')}</button>`; }
  window.ty87 = function(btn){ const id = (S.ol || {}).id, l = (S.leads || []).find(x => x.id === id); if (!l) return;
    pick71(btn, { search: false, small: true, width: 220, sel: l.lead_type, sections: [{ items: TY.map(t => ({ v: t[0], label: t[1], dot: false })) }],
      onPick: async v => { close71(); const prev = l.lead_type; if (v === prev) return; l.lead_type = v;
        const sel = document.getElementById('d_lead_type'); if (sel) sel.value = v;
        try { const o = JSON.parse(S.olOrig.details); o.lead_type = v; S.olOrig.details = JSON.stringify(o); } catch {}
        btn.outerHTML = tyBtn(l);
        try { await api('save_lead', { id, lead: { lead_type: v } }); toast2('Saved', 'Undo', async () => { l.lead_type = prev; await api('save_lead', { id, lead: { lead_type: prev } }); const b = document.querySelector('#sheet .ty87'); if (b) b.outerHTML = tyBtn(l); }); }
        catch (e){ l.lead_type = prev; toast("Didn't save. " + e.message); const b = document.querySelector('#sheet .ty87'); if (b) b.outerHTML = tyBtn(l); } } }); };
  function head(){ const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('lsheet')) return;
    const hd = sh.querySelector('.lhead'), left = hd && hd.firstElementChild; if (!left || left.querySelector('.h87')) return;
    const o = S.ol || {}, l = (S.leads || []).find(x => x.id === o.id); if (!l) return;
    const h3 = left.querySelector('h3'), ed = left.querySelector('.ed70'), sub = hd.querySelector('.lsub');
    let ad = left.querySelector('.had29');   // a phone has no address in the header yet: make it from the address line
    if (!ad){ const la = sh.querySelector('.laddr'), t = la && la.textContent.trim(); if (t){ ad = document.createElement('span'); ad.className = 'had29'; ad.textContent = t; left.append(ad); sh.classList.add('ad87'); } }
    const st = sub && sub.querySelector('.st70'), tg = sub && sub.querySelector('.tg23'); if (!h3) return;
    const row = document.createElement('div'); row.className = 'h87'; row.append(h3); if (ed) row.append(ed); row.insertAdjacentHTML('beforeend', tyBtn(l)); if (st) row.append(st);
    left.prepend(row); if (ad) ad.classList.add('a87');
    const f = l.follow_up && String(l.follow_up).slice(0, 10), n = f ? dueIn(f) : null;
        const m = document.createElement('div'); m.className = 'm87';
    // 11 Dec (Hayden: tidy it up): when they last spoke sits by the address; follow up, appraisal and tags are one row of chips
    const sp = document.createElement('span'); sp.className = 'ls87'; sp.textContent = l.last_contact ? 'Spoke ' + ago14(l.last_contact).toLowerCase() : 'Not spoken to yet';
    const ar = document.createElement('div'); ar.className = 'ar87'; if (ad){ ad.before(ar); ar.append(ad); } else left.append(ar); ar.append(sp);
    m.innerHTML = fuBtn(l) + apBtn(l); if (tg) m.append(tg);
    m.insertAdjacentHTML('beforeend', `<button class="tga87" onclick="tag54(${+l.id})" aria-label="Add a tag">${ic2('plus', 12)}Tag</button>`);
    hd.append(m); setTimeout(fit, 0);   // the chip row gets the full width under the buttons
    // top right: Call, Text, Hand over, close. No ⋯ menu (Hayden, 11 Dec)
    const cta = sh.querySelector('.lcta'), call = cta && cta.querySelector('a.call'), txt = cta && cta.querySelector('a.txt'), ho = cta && cta.querySelector('.ho70'), dw = hd.querySelector('.ldw2');
    if (dw && !hd.querySelector('.ac87')){ const ac = document.createElement('div'); ac.className = 'ac87';
      ac.innerHTML = (call ? `<a class="cl87" href="${esc(call.getAttribute('href'))}">${ic2('phone', 15)}Call</a>` : '')
        + (txt ? `<a class="ib87 tx87" href="${esc(txt.getAttribute('href'))}" aria-label="Text" title="Text">${ic2('msg', 16)}</a>` : '')
        + (ho ? `<button class="ib87" onclick="pass87(this,${+l.id})" aria-label="Hand over or refer" title="Hand over or refer" aria-haspopup="menu">${ho.innerHTML}</button>` : '');
      dw.before(ac); dw.style.setProperty('display', 'none', 'important'); sh.classList.add('ac87s'); }
    // what used to be in the ⋯ menu and isn't anywhere else: quiet links at the very bottom
    sh.querySelector('.ft87')?.remove();   // 11 Dec: Tag is in the header, Refer is under Hand over, Delete is in the edit form
    if (sub) sub.style.setProperty('display', 'none', 'important'); sh.classList.add('hd87'); }
  // a narrow panel (Leads page side panel, phone) keeps the big call bar; a wide one has Call at the top
  const fit = () => { const sh = document.getElementById('sheet'); if (sh && sh.classList.contains('hd87')) sh.classList.toggle('nw87', sh.clientWidth < 700); };
  addEventListener('resize', fit); if (window.ResizeObserver){ const ro = new ResizeObserver(fit); const go = () => { const sh = document.getElementById('sheet'); sh ? ro.observe(sh) : setTimeout(go, 500); }; go(); }
  // Hand over and Refer both pass the lead on, so they share one button (Hayden, 11 Dec)
  window.pass87 = (btn, id) => pick71(btn, { search: false, small: true, width: 230, sections: [{ items: [{ v: 'hand', label: 'Hand over to another team', dot: false }, { v: 'refer', label: 'Refer to an agent', dot: false }] }],
    onPick: v => { close71(); v === 'hand' ? hand41(id) : lmenuGo('refer'); } });
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { head(); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { head(); } catch {} }, () => {}); return r; }; })(window.openLead);
})();
