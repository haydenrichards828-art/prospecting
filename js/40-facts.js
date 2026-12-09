// The four facts (2 Dec, Hayden: replace Hot, Warm and Cold). "How ready are they" was recorded twice in different
// words (a temperature and a timeframe) and half the leads had neither. Four plain facts say more and tell Marlowe what
// to ask on the next call: when they want to move, why, what price they hope for, and whether they've had an appraisal.
// The lead shows "2 of 4 known" and each unknown one is a tap to fill in; it saves the moment it's picked.
// Leads are ordered by when they want to move instead of by temperature, and the list shows that timeframe.
(function(){
  const TF = ['Now', '0–1 month', '1–3 months', '3–6 months', '6–12 months', '12+ months'];
  const TFL = { 'Now': 'Now', '0–1 month': '0–1 month', '1–3 months': '1–3 months', '3–6 months': '3–6 months', '6–12 months': '6–12 months', '12+ months': '12+ months' };
  const TFS = { 'Now': 'Now', '0–1 month': '0–1 mth', '1–3 months': '1–3 mths', '3–6 months': '3–6 mths', '6–12 months': '6–12 mths', '12+ months': '12+ months' };
  window.tfLabel40 = t => TFS[t] || '';
  const tfKnown = l => !!TFL[l.timeframe];
  const pipeOf = l => l.property_id ? (S.pipe || []).find(p => p.property_id === l.property_id) : null;
  function appr(l){ const p = pipeOf(l);
    if (p && p.appraised_on) return { t: 'Done ' + dayK3(p.appraised_on).replace(/^\w+ /, ''), k: 1, p };
    if (p && ['listed', 'sold'].includes(p.stage)) return { t: 'Done', k: 1, p };
    if (p && p.stage === 'appraisal') return { t: p.appt_at ? 'Booked ' + new Date(p.appt_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(/:00/, '') : 'Booked: set a time', k: 1, p };
    if (l.status === 'Appraisal Booked') return { t: 'Booked', k: 1 };
    if (l.lead_type === 'Past Appraisal' || l.status === 'Appraisal') return { t: 'Done', k: 1 };
    return { t: 'Not yet', k: 0 }; }
  const seller = l => l && l.id && l.lead_type !== 'Buyer';
  window.factsKnown40 = l => [tfKnown(l), !!(l.motivation || '').trim(), !!+l.expect_price, !!appr(l).k].filter(Boolean).length;

  function block(l){ const a = appr(l), n = factsKnown40(l), op = S.ff40 === l.id ? S.ff40k : null;
    const tile = (k, lab, val, known, empty) => `<button class="ft40${known ? '' : ' un40'}${op === k ? ' on' : ''}" onclick="ff40(${l.id},'${k}')"><i>${lab}</i><b>${known ? esc(val) : empty || 'Add'}</b></button>`;
    let ed = '';
    if (op === 'tf') ed = `<div class="fe40 ch16 wrap">${TF.map(t => `<button class="${l.timeframe === t ? 'on' : ''}" onclick="fs40(${l.id},{timeframe:'${t}'})">${TFL[t]}</button>`).join('')}<button class="${l.timeframe === 'Unknown' ? 'on' : ''}" onclick="fs40(${l.id},{timeframe:'Unknown'})">Unknown</button></div>`;
    if (op === 'mo') ed = `<div class="fe40"><textarea id="ff_mo" rows="2" data-grow placeholder="Downsizing, moving for work, kids left home…">${esc(l.motivation || '')}</textarea><button class="primary" onclick="fs40(${l.id},{motivation:$('#ff_mo').value.trim()})">Save</button></div>`;
    if (op === 'pr') ed = `<div class="fe40"><input id="ff_price" inputmode="decimal" autocomplete="off" placeholder="$1.4m" value="${l.expect_price ? esc(showMoney35(+l.expect_price)) : ''}" onkeydown="if(event.key==='Enter')ffPrice40(${l.id})"><button class="primary" onclick="ffPrice40(${l.id})">Save</button></div>`;
    return `<div class="ff40" id="ff40"><div class="fh40"><b>What we know</b><span class="${n === 4 ? 'all40' : ''}">${n} of 4</span></div><div class="fg40">
      ${tile('tf', 'When they want to move', TFL[l.timeframe] || 'Unknown', tfKnown(l) || l.timeframe === 'Unknown')}${tile('mo', 'Why they would sell', (l.motivation || '').trim(), !!(l.motivation || '').trim())}
      ${tile('pr', 'Price they hope for', l.expect_price ? money(+l.expect_price) : '', !!+l.expect_price)}${tile('ap', 'Appraisal', a.t, !!a.k, l.property_id ? 'Not yet: book one' : 'Not yet')}</div>${ed}</div>`; }
  function paint(id){ const l = (S.leads || []).find(x => x.id === id), b = $('#ff40'); if (l && b){ b.outerHTML = block(l); window.facts54 && window.facts54(); window.buy70 && window.buy70(id); } const f = $('#ff_mo') || $('#ff_price'); if (f && matchMedia('(pointer:fine)').matches) f.focus(); }

  window.ff40 = function(id, k){ const l = (S.leads || []).find(x => x.id === id); if (!l) return;
    // 9 Dec (Hayden: "the appraisal button doesn't let you book an appraisal, it just says moving to an appraisal"): it now
    // asks when, like the Appraisal button on the call screen, books it with that time, and the tile shows it straight away
    if (k === 'ap'){ const a = appr(l);
      if (a.p && a.p.stage === 'appraisal' && !a.p.appt_at && !a.p.appraised_on) return apptLead40(id);
      if (a.p){ closeOv(); return pipeSheet(a.p.property_id); }
      if (a.k) return;
      if (!l.property_id) return toast('Link a house to this lead first: add it under Appraisals with +');
      return apptLead40(id); }
    S.ff40 = S.ff40 === id && S.ff40k === k ? null : id; S.ff40k = k; paint(id); };
  window.apptLead40 = function(id){ const l = (S.leads || []).find(x => x.id === id); if (!l) return; const nm = firstName(l.name || '') || 'them', picks = apptPicks2();
    const sub = (d, h) => new Date(apptISO2(d, h)).toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + hl2(h);
    openSheet2(`Appraisal with ${esc(nm)}: when?`, `<div class="g2">${picks.map(([d, h, lb], i) => row2('var(--ap)', 'appr', esc(lb), sub(d, h), `<span class="kb2 hide-phone">${i + 1}</span>`, `apptLeadGo40(${id},'${apptISO2(d, h)}')`)).join('')}</div>
      <div class="g2">${row2('#4b5565', 'cal', 'Pick a day and time', '', chev2(), `apptLeadPick40(${id})`)}</div>
      <div class="g2">${row2('#4b5565', 'skip', 'Time not set yet', 'Book it, add the time later', chev2(), `apptLeadGo40(${id},'')`)}</div>`, `openLead(${id})`);
    S.sheetKeys = Object.fromEntries(picks.map(([d, h], i) => [String(i + 1), () => apptLeadGo40(id, apptISO2(d, h))])); };
  window.apptLeadPick40 = function(id){ openSheet2('Pick a day and time', `<input type="datetime-local" id="apt40" value="${sydInput(new Date(Date.now() + 864e5)).slice(0, 11)}10:00" step="900" style="height:44px;border-radius:8px;padding:0 14px">
    <button class="b2 pri" onclick="const v=$('#apt40').value;if(!v)return toast('Pick a date and time');apptLeadGo40(${id},sydToISO(v))">Book appraisal</button>`, `apptLead40(${id})`); };
  window.apptLeadGo40 = async function(id, iso){ const l = (S.leads || []).find(x => x.id === id); if (!l || !l.property_id) return; const pid = l.property_id;
    closeOv(); try {
      const x = (S.pipe || []).find(p => p.property_id === pid);
      if (!x || x.stage !== 'appraisal') await api('set_stage', { property_id: pid, stage: 'appraisal' });
      if (iso) await api('set_appt', { property_id: pid, appt_at: iso });
      try { S.pipe = (await api('pipeline')).rows || S.pipe; S.pipeAt = Date.now(); } catch {}
      const y = (S.pipe || []).find(p => p.property_id === pid); if (y && iso) y.appt_at = iso;
      // the lead follows the booking (Hayden, 9 Dec): status Appraisal booked, next step Confirm appraisal, follow up on the
      // day of the appraisal (tomorrow when there's no time yet, to set one), and a note saying when, so it leaves Overdue
      const when = iso ? apptTxt2(iso) : '', fu = iso ? sydInput(new Date(iso)).slice(0, 10) : addDaysKey(1);
      const body = iso ? `Appraisal booked for ${when}` : 'Appraisal booked, time not set yet';
      Object.assign(l, { status: 'Appraisal Booked', next_action: 'Confirm Appraisal', follow_up: fu });
      if (S.ol && S.ol.id === id) Object.assign(S.ol, { status: 'Appraisal Booked', next_action: 'Confirm Appraisal', follow_up: fu });
      try { await api('lead_note', { id, body: '', status: 'Appraisal Booked', next_action: 'Confirm Appraisal', follow_up: fu });
        const j = DEMO ? { id: -Date.now(), at: new Date().toISOString() } : await noteApi73('add_note', { lead_id: id, body });
        (l.notes = l.notes || []).push({ id: j.id, at: j.at, body }); }
      catch (e){ toast('Booked, but the lead didn\'t update. ' + e.message); }
      toast(iso ? 'Appraisal booked ' + when : 'Appraisal booked. Add the time from Appraisals');
      if (S.tab === 'leads' && window.drawLeads) try { drawLeads(); } catch {}
      openLead(id);
    } catch (e){ toast("Couldn't book it. " + e.message); openLead(id); } };
  window.ffPrice40 = function(id){ const i = $('#ff_price'), raw = i.value.trim(), n = raw ? money35(raw) : null;
    if (raw && (n == null || isNaN(n))){ i.classList.add('bad2'); return toast('Type the price like 1.4m or 950k'); }
    fs40(id, { expect_price: n || null }); };
  // saves straight away, like notes do, and puts it back if the server says no
  window.fs40 = async function(id, f){ const l = (S.leads || []).find(x => x.id === id); if (!l) return;
    const prev = {}; Object.keys(f).forEach(k => { prev[k] = l[k]; l[k] = f[k] === '' ? null : f[k]; });
    S.ff40 = null; paint(id); if (S.tab === 'leads') drawLeads();
    try { await api('save_lead', { id, lead: f }); }
    catch (e){ Object.assign(l, prev); paint(id); toast("Couldn't save that. " + e.message); } };

  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); try {
    if (S.ff40 && S.ff40 !== id) S.ff40 = null;
    const l = (S.leads || []).find(x => x.id === id), at = document.querySelector('#sheet .lcard');
    if (seller(l) && at && !$('#ff40')) at.insertAdjacentHTML('beforebegin', block(l));
    if (seller(l) && l.property_id && !S.pipe) api('pipeline').then(x => { S.pipe = x.rows || []; S.pipeAt = Date.now(); paint(id); window.facts54 && window.facts54(); window.buy70 && window.buy70(id); }).catch(() => {}); } catch (e){ console.error(e); } return r; }; })(window.openLead);

  // the Leads table: ordered by when they want to move (soonest first), and the tag says it instead of Seller
  const RANK = { 'Now': 0, '0–1 month': 1, '1–3 months': 2, '3–6 months': 3, '6–12 months': 4, '12+ months': 5 };
  // the table sorts each group by TORD14[temperature] then follow up date, so the timeframe takes the temperature's place
  Object.assign(TORD14, RANK, { Unknown: 6 });
  window.leadsTable3 = (function(o){ return function(ls, ...a){
    const s = (ls || []).map(l => ({ ...l, temperature: RANK[l.timeframe] != null ? l.timeframe : 'Unknown' }));
    const h = o.call(this, s, ...a), div = document.createElement('div'); div.innerHTML = h;
    div.querySelectorAll('.lt3[data-id]').forEach(row => { const l = s.find(x => x.id === +row.dataset.id), t = row.querySelector('.tg14'), n = row.querySelector('.n3');
      // a photo of the house beside the name, like the board and Appraisals (2 Dec)
      if (l && n){ const u = aerialUrl(l, PH_SMALL[0], PH_SMALL[1]); n.innerHTML = `<span class="th42">${ic2('house', 20)}${u ? `<img src="${u}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span><span class="nt42">${n.innerHTML}</span>`; }
      // the follow up column is one line: just when (2 Dec, simpler again)
      row.querySelectorAll('.b3 a:not(.call)').forEach(a => a.remove());
      row.querySelectorAll('.due3.od').forEach(d => d.title = d.textContent);
      // About them: the tag and when they were last spoken to on one line, the full note underneath (2 Dec)
      const ab = row.querySelector('.ab15'), ls15 = row.querySelector('.ls15');
      if (l && ab && ab.children[0] && !ab.querySelector('.sp42')) ab.children[0].insertAdjacentHTML('afterend', `<i class="sp42">${l.last_contact ? 'Spoke ' + esc(ago14(l.last_contact).toLowerCase()) : 'Not spoken to yet'}</i>`);
      void ls15;   // overdue shows as a red dot; hover says how late
      if (!l || !t || t.classList.contains('by')) return;
      if (TFS[l.timeframe]){ t.textContent = TFS[l.timeframe]; t.classList.add('tf40'); if (RANK[l.timeframe] <= 1) t.classList.add('sn40'); } });
    const hh = div.querySelector('.lt3.h'); if (hh && hh.children[2]) hh.children[2].textContent = '';
    return div.innerHTML; }; })(window.leadsTable3);
  // Phone leads list (2 Dec): same facts as the computer list. The tag and when they last spoke on one line, the full note under
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a); if (desk2() || S.lview === 'listings') return r;
    document.querySelectorAll('#main .lr42').forEach(row => { const m = (row.getAttribute('onclick') || '').match(/openLead\((\d+)\)/); if (!m || row.querySelector('.ab42')) return;
      const l = (S.leads || []).find(x => x.id === +m[1]); if (!l) return; const ab = about14(l), by = ab.t === 'Buyer';
      const tg = by ? 'Buyer' : (TFS[l.timeframe] || 'Seller'), sp = l.last_contact ? 'Spoke ' + ago14(l.last_contact).toLowerCase() : 'Not spoken to yet';
      const rt = row.querySelector('.rt2'); if (!rt) return;
      rt.insertAdjacentHTML('beforeend', `<span class="ab42"><em class="${by ? 'by' : RANK[l.timeframe] <= 1 ? 'sn' : ''}">${esc(tg)}</em><i>${esc(sp)}</i></span>${ab.none ? '' : `<span class="nt42b">${esc(ab.x)}</span>`}`); });
    return r; }; })(window.drawLeads);
  S.tag23 = null;
})();
