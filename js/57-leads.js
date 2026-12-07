// ---------- Leads list and the lead panel (HAY-39, 7 Dec) ----------
// Leads list (computer): no empty grey house box (a real photo still shows), a coloured left edge for when they are due,
//   the right half shows what to do next and when ("Call, 2 days late") and the last note with its date, and the
//   call button is a solid green square at the end of the row. "1 new match" now reads "1 home to send".
// Leads list (phone): no empty box, the red dot says "2 days late" in words, the next step sits under the date.
// Properties: no empty house box; the left edge is green when a buyer fits.
// Lead panel: What we know is one joined block with an icon for each fact, Call stays the one blue button, Text is solid
//   grey beside it, and Add a tag and Edit (what they want to buy) move into the three dot More menu.
(function(){
  const lead = id => (S.leads || []).find(x => x.id === id);
  const dueCls = l => { const n = dueIn(l.follow_up); return n === null ? 'q' : n < 0 ? 'od' : n === 0 ? 'td' : ''; };
  const dueTxt = l => { const n = dueIn(l.follow_up); return n === null ? 'No date' : n < 0 ? `${-n} day${n === -1 ? '' : 's'} late` : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : dayK3(l.follow_up); };
  const nextTxt = l => { const a = String(l.next_action || '').trim(); return a ? a.charAt(0).toUpperCase() + a.slice(1).toLowerCase() : 'Follow up'; };
  const newTxt = n => `${ic2('house', 14)}${n} home${n > 1 ? 's' : ''} to send`;
  const newTip = 'Homes for sale that fit what they want, not sent to them yet';
  // a house photo stays; the empty grey box goes, and a photo that fails to load takes its box with it
  function dropEmpty(box, row){ if (!box) return; const img = box.querySelector('img'); if (!img) return box.remove();
    img.setAttribute('onerror', "const r=this.closest('.ph54');if(r)r.classList.remove('ph54');this.parentNode.remove()"); if (row) row.classList.add('ph54'); }

  // ---- computer: the Leads table ----
  window.leadsTable3 = (function(o){ return function(ls, ...a){
    const h = o.call(this, ls, ...a), div = document.createElement('div'); div.innerHTML = h;
    const t = div.querySelector('.ltab3'); if (!t) return h; t.classList.add('l54');
    const hd = t.querySelector('.lt3.h'); if (hd) hd.innerHTML = '<span>Lead</span><span>About them</span><span>Next</span><span>Last note</span><span></span>';
    t.querySelectorAll('.lt3[data-id]').forEach(row => { const l = lead(+row.dataset.id) || (ls || []).find(x => x.id === +row.dataset.id); if (!l) return;
      const n3 = row.querySelector('.n3'), ab = row.querySelector('.ab15'), call = row.querySelector('.b3 a.call'); if (!n3 || !ab) return;
      dropEmpty(n3.querySelector('.th42'), row);
      const nw = n3.querySelector('.nwm3'); if (nw){ nw.innerHTML = newTxt(newMatches(l).length); nw.title = newTip; }
      // About them: a buyer's wants; a seller's reason to sell (their latest note now has its own column)
      const x = ab.querySelector(':scope > span');
      if (x && !ab.querySelector('.tg14.by')){ const m = String(l.motivation || '').trim(); if (m){ x.textContent = m; x.title = m; x.className = ''; } else x.remove(); }
      const c = dueCls(l), nt = (l.notes || [])[0], body = nt ? String(nt.body || '').replace(/\s+/g, ' ').trim() : '';
      const nx = `<span class="nx54 ${c}"><b>${esc(dueTxt(l))}</b><i>${esc(nextTxt(l))}</i></span>`;
      const ln = body ? `<span class="ln54"><span title="${esc(body)}"><time>${esc(dayMon(nt.at || nt.created_at || ''))}</time>${esc(body)}</span></span>` : '<span class="ln54 q"><span>No notes yet</span></span>';
      const cl = call ? `<span class="cl54">${call.outerHTML}</span>` : '<span class="cl54 no"><i aria-label="No number">' + ic2('phone', 18) + '</i></span>';
      row.innerHTML = n3.outerHTML + ab.outerHTML + nx + ln + cl;
      row.classList.add('e54' + (c || 'n')); });
    return div.innerHTML; }; })(window.leadsTable3);

  // ---- phone list and Properties (both drawn by drawLeads) ----
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a); try {
    if (S.lview === 'listings'){
      document.querySelectorAll('#main .lr31').forEach(row => { dropEmpty(row.querySelector('.thumb'), row);
        row.classList.add('n54', row.querySelector('.mt.no') ? 'e54n' : 'e54ok');
        const mt = row.querySelector('.mt'); if (mt){ const t = mt.textContent.trim(), k = +(t.match(/^(\d+) to call$/) || [])[1];
          if (t === 'None yet') mt.textContent = 'No buyers'; else if (k) mt.textContent = `${k} buyer${k > 1 ? 's' : ''} to call`; } });
      return r; }
    document.querySelectorAll('#main .lr42').forEach(row => { const m = (row.getAttribute('onclick') || '').match(/openLead\((\d+)\)/), l = m && lead(+m[1]); if (!l || row.classList.contains('n54')) return;
      dropEmpty(row.querySelector('.th42'), row); row.classList.add('n54', 'e54' + (dueCls(l) || 'n'));
      const n = newMatches(l).length, b = row.querySelector('.rt2 > b'); if (n && b) b.insertAdjacentHTML('afterend', `<em class="nwm3" title="${newTip}">${newTxt(n)}</em>`);
      const side = row.querySelector(':scope > span:last-child'); if (!side) return;
      side.className = 'nx54 ' + dueCls(l); side.removeAttribute('style');
      side.innerHTML = `<b>${esc(dueTxt(l))}</b><i>${esc(nextTxt(l))}</i>`; });
  } catch (e){ console.error(e); } return r; }; })(window.drawLeads);

  // ---- the lead panel ----
  const ICO = { tf: ['clock', '#f59e0b'], mo: ['flag', '#a78bfa'], pr: ['trend', '#22c55e'], ap: ['cal', '#60a5fa'] };
  const SHORT = { 'When they want to move': 'When to move', 'Why they would sell': 'Why sell', 'Price they hope for': 'Their price' };
  function facts(){ const g = document.querySelector('#sheet .fg40'); if (!g || g.dataset.n54) return; g.dataset.n54 = 1;
    g.querySelectorAll('.ft40').forEach(b => { const k = ((b.getAttribute('onclick') || '').match(/'(\w+)'\)/) || [])[1], ic = ICO[k]; if (!ic) return;
      const lab = b.querySelector('i'); if (lab && SHORT[lab.textContent]) lab.textContent = SHORT[lab.textContent];
      b.insertAdjacentHTML('afterbegin', `<span class="fi54" style="color:${ic[1]}">${ic2(ic[0], 18)}</span>`); });
    const n = document.querySelector('#sheet .fh40 span'); if (n){ const k = +(n.textContent.match(/\d/) || [0])[0];
      n.innerHTML = `<span class="pb54" role="img" aria-label="${k} of 4 known">${[0, 1, 2, 3].map(i => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>`; } }
  function panel(id){ const sh = document.getElementById('sheet'), l = lead(id); if (!sh || !l || !sh.classList.contains('lsheet')) return;
    sh.classList.add('p54'); facts();
    const tg = sh.querySelector('.tg23'); if (tg) tg.classList.toggle('e54', !tg.querySelector('.tc23, .ti23'));
    const menu = sh.querySelector('#lmenu2');
    if (menu && !menu.querySelector('.lm54')){ const del = menu.querySelector('.lm23d'), at = del ? del.previousElementSibling : null;
      const btn = `<button class="lm54" onclick="document.getElementById('lmenu2').hidden=true;tag54(${id})">${ic2('plus', 16)}<span>Add a tag</span></button>`;
      if (at && at.tagName === 'HR') at.insertAdjacentHTML('beforebegin', btn); else menu.insertAdjacentHTML('beforeend', btn); } }
  window.tag54 = function(id){ const tg = document.querySelector('#sheet .tg23'); if (!tg) return; tg.classList.remove('e54');
    if (!tg.querySelector('.ta23')) tg.insertAdjacentHTML('beforeend', `<button class="ta23" onclick="tagAdd23(${id})"></button>`);
    tagAdd23(id); };
  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a); try { panel(id); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { panel(id); } catch {} }, () => {}); return r; }; })(window.openLead);
  // the facts block redraws itself when one is picked; give it its icons again
  ['ff40', 'fs40', 'ffPrice40'].forEach(f => { const o = window[f]; if (typeof o !== 'function') return;
    window[f] = function(...a){ const r = o.apply(this, a); const go = () => { try { facts(); } catch {} }; go(); if (r && typeof r.then === 'function') r.then(go, go); return r; }; });
  // a tag removed or saved redraws the tags; with none left the row hides again
  ['tagDel23'].forEach(f => { const o = window[f]; if (typeof o !== 'function') return;
    window[f] = function(...a){ const r = o.apply(this, a); setTimeout(() => { const tg = document.querySelector('#sheet .tg23'); if (tg) tg.classList.toggle('e54', !tg.querySelector('.tc23, .ti23')); }, 0); return r; }; });
})();
