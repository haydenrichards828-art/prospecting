// Notes as a timeline (11 Dec, Hayden: "crm notes need reference to then improve this").
// From Attio, Linear and HubSpot record feeds: a thin line down the left with a dot per note, so the history reads as one thread;
// the note buttons sit on the date line, so the text gets the full width; phone numbers in a note can be tapped to call.
(function(){
  const PH = /(\+?61\s?|0)(4\d{2}|[2378])[\s.]?\d{3,4}[\s.]?\d{3,4}\b/g;
  const tel = s => s.replace(/[^\d+]/g, '');
  function phones(p){ const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); const ts = [];
    while (w.nextNode()){ const n = w.currentNode; if (!n.parentElement.closest('a') && PH.test(n.nodeValue)) ts.push(n); PH.lastIndex = 0; }
    ts.forEach(n => { const s = document.createElement('span');
      s.innerHTML = esc(n.nodeValue).replace(PH, m => `<a class="tl85" href="tel:${tel(m)}" onclick="event.stopPropagation()">${m}</a>`);
      n.replaceWith(...s.childNodes); }); }
  window.notesBlock7 = (function(o){ return function(l){ const html = o(l);
    try { const t = document.createElement('template'); t.innerHTML = html;
      t.content.querySelectorAll('.nt7 > p').forEach(phones);
      return t.innerHTML; } catch (e){ return html; } }; })(window.notesBlock7);
  // One composer box (like Linear's comment box): the note area and the attach button inside one rounded box
  function wrap(){ const ta = document.querySelector('#sheet #ln_body'); if (!ta || ta.closest('.cm85')) return;
    ta.rows = 1; ta.style.height = ''; const c = document.createElement('div'); c.className = 'cm85'; ta.before(c); c.appendChild(ta);
    const bar = ta.parentNode.parentNode.querySelector(':scope > .nc73') || document.querySelector('#sheet .nc73'); if (bar) c.appendChild(bar);
    c.addEventListener('click', e => { if (e.target === c) ta.focus(); }); }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { wrap(); } catch {}
    if (r && typeof r.then === 'function') r.then(() => { try { wrap(); } catch {} }, () => {}); return r; }; })(window.openLead);
})();
