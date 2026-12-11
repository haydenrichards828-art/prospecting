// Editing their details (11 Dec, Hayden: "we need to make the editing process better").
// The pencil opens a small form: each box has its label (Name, Phone, Address, Suburb, Type, Source), and Save and Cancel
// buttons, so it is clear when it is saved. Timeframe and motivation are left out here: What we know already has them.
(function(){
  const LAB = { d_name: 'Name', d_phone: 'Phone', d_address: 'Address', d_suburb: 'Suburb', d_lead_type: 'Type', d_source: 'Source' };
  function form(){ const d = document.getElementById('deditor'); if (!d || d.dataset.f88) return; d.dataset.f88 = 1; d.classList.add('f88');
    const g = document.createElement('div'); g.className = 'g88';
    Object.entries(LAB).forEach(([id, lab]) => { const el = d.querySelector('#' + id); if (!el) return;
      const w = document.createElement('label'); w.className = 'l88'; w.innerHTML = `<span>${lab}</span>`; w.append(el); el.removeAttribute('placeholder'); if (el.tagName === 'SELECT'){ const e0 = el.querySelector('option[value=""]'); if (e0) e0.textContent = 'Not set'; }
      if (id === 'd_suburb'){ const sg = d.querySelector('.sugg2'); if (sg) w.append(sg); }
      g.append(w); });
    const rest = document.createElement('div'); rest.hidden = true;   // timeframe and motivation stay in the form data, just not shown
    ['#d_timeframe', '#d_motivation'].forEach(s => { const e = d.querySelector(s); if (e) rest.append(e); });
    d.querySelectorAll(':scope > .lrow2, :scope > .lrow3').forEach(r => { if (!r.querySelector('input:not([type=hidden]), select, textarea')) r.remove(); });
    d.prepend(g); d.append(rest);
    d.insertAdjacentHTML('beforeend', `<div class="b88"><button type="button" class="dl88" onclick="delLead23(S.ol.id)">Delete lead</button><span class="sp88"></span><button type="button" class="cn88" onclick="edit88.cancel()">Cancel</button><button type="button" class="sv88" onclick="edit88.save()">Save</button></div>`);
    split();
    d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); edit88.save(); } if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); edit88.cancel(); } }); }
  // a second owner and a second number (Hayden, 11 Dec): they share the name and phone boxes as "A & B" and "0412…, 0413…"
  const splitName = v => { const p = String(v || '').split(/\s*(?:&|\band\b)\s*/i).map(x => x.trim()).filter(Boolean); return p.length === 2 ? p : [String(v || '').trim()]; };
  const splitPh = v => { const l = typeof phList === 'function' ? phList(v) : []; return l.length > 1 ? l.slice(0, 2).map(x => fmtPh2(x)) : [String(v || '').trim()]; };
  function extra(id, add, val){ const main = document.getElementById(id); if (!main) return; const lab = main.closest('.l88'); if (!lab || lab.querySelector('.x88, .ad88')) return;
    const box = document.createElement('div'); box.className = 'x88w'; lab.append(box);
    const show = v => { box.innerHTML = `<div class="x88r"><input class="x88" data-for="${id}" ${id === 'd_phone' ? 'inputmode="tel"' : ''} autocomplete="off"><button type="button" class="rm88" aria-label="Remove" title="Remove">${ic2('x', 14)}</button></div>`;
      const i = box.querySelector('input'); i.value = v || ''; box.querySelector('.rm88').onclick = () => { box.innerHTML = ''; link(); main.dispatchEvent(new Event('input', { bubbles: true })); }; return i; };
    const link = () => { box.innerHTML = `<button type="button" class="ad88">${ic2('plus', 13)}${add}</button>`; box.querySelector('.ad88').onclick = () => show('').focus(); };
    val ? show(val) : link(); }
  function split(){ const n = document.getElementById('d_name'), p = document.getElementById('d_phone'); if (!n || !p || n.dataset.s88) return; n.dataset.s88 = 1;
    const [n1, n2] = splitName(n.value), [p1, p2] = splitPh(p.value); n.value = n1; p.value = p1;
    extra('d_name', 'Add owner', n2); extra('d_phone', 'Add number', p2); }
  window.readDetails = (function(o){ return function(){ const r = o(); const x = id => (document.querySelector(`#deditor .x88[data-for="${id}"]`) || {}).value?.trim();
    const n2 = x('d_name'), p2 = x('d_phone'); if (n2) r.name = [r.name, n2].filter(Boolean).join(' & '); if (p2) r.phone = [r.phone, p2].filter(Boolean).join(', '); return r; }; })(window.readDetails);
  const shut = () => { const d = document.getElementById('deditor'); if (d) d.hidden = true; const b = document.querySelector('#sheet .ed70'); if (b){ b.classList.remove('on'); b.setAttribute('aria-expanded', 'false'); } };
  window.edit88 = {
    cancel(){ try { const o = JSON.parse(S.olOrig.details); Object.entries(o).forEach(([k, v]) => { const e = document.getElementById('d_' + k); if (e) e.value = v || ''; });
      document.querySelectorAll('#deditor .x88w').forEach(b => b.remove()); const n = document.getElementById('d_name'); if (n) delete n.dataset.s88; split(); } catch {} shut(); },
    async save(){ const id = S.ol && S.ol.id, b = document.querySelector('#deditor .sv88'); if (!id || !b) return;
      const p = document.getElementById('d_phone'), det = readDetails(), bad = p && window.phoneProblem && phoneProblem(det.phone || ''); if (bad){ toast(bad); p.focus(); return; } if (JSON.stringify(det) === S.olOrig.details){ shut(); return; }
      b.disabled = true; b.textContent = 'Saving…';
      try { await api('save_lead', { id, lead: det }); S.olOrig.details = JSON.stringify(det);
        const l = (S.leads || []).find(x => x.id === id); if (l) Object.assign(l, det);
        shut(); toast('Saved'); try { await loadLeads(); } catch {} openLead(id, { keepScroll: true }); if (S.tab === 'leads') drawLeads(); }
      catch (e){ b.disabled = false; b.textContent = 'Save'; toast("Didn't save. " + e.message); } } };
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { form(); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { form(); } catch {} }, () => {}); return r; }; })(window.openLead);
  // the pencil focuses Name when it opens
  if (window.edit70) window.edit70 = (function(o){ return function(btn){ const r = o(btn); form(); const d = document.getElementById('deditor'); if (d && !d.hidden) setTimeout(() => d.querySelector('#d_name')?.focus(), 30); return r; }; })(window.edit70);
})();
