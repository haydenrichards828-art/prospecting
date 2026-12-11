// Filter as one funnel tile (HAY-91, Hayden: "the filter needs a spot where it doesn't take so much space ... change the
// filter symbol to something easily recognised then get rid of the text. Do that for all filter buttons").
// Leads and Properties: the Filter button leaves its own row above the list and sits in the page's header row, next to
// Add, as a square funnel tile with no words. Blue with a count when filters are on. The summary row under it goes too:
// the tile's number says filters are on, and Clear lives inside the filter box. The card drop map button is a funnel too.
(function(){
  const tile = (cls, on, n, click) => `<button class="ft82 ${cls}${on ? ' on' : ''}" onclick="${click}" aria-label="Filter${n ? ', ' + n + ' on' : ''}" title="Filter">${ic2('filter', 20)}${n ? `<i>${n}</i>` : ''}</button>`;
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a);
    try { const m = document.getElementById('main'), ph = m?.querySelector('.ph2'); if (!ph) return r;
      ph.querySelector('.ft82')?.remove();
      const lead = m.querySelector('.fb71 .fp71'), prop = m.querySelector('.lf44 .lf44f'); let h = '';
      if (lead){ const n = +(lead.querySelector('em')?.textContent || 0); h = tile('fp71', n, n, 'filt71(this)'); m.querySelector('.fb71').remove(); }
      else if (prop){ const n = +(prop.querySelector('i')?.textContent || 0); h = tile('lf44f', n, n, 'lf44open()'); m.querySelector('.lf44').remove(); }
      if (!h) return r;
      const add = ph.querySelector(':scope > .b2.pri');
      add ? add.insertAdjacentHTML('beforebegin', h) : ph.insertAdjacentHTML('beforeend', h);
    } catch (e){ console.error(e); }
    return r; }; })(window.drawLeads);
  // card drop map: funnel, no word
  window.dfBtn5 = (function(o){ return function(...a){ const r = o.apply(this, a);
    const b = document.querySelector('#dmap .dfb5'); if (b){ b.innerHTML = ic2('filter', 18) + (dfActive5() ? '<i></i>' : ''); b.setAttribute('aria-label', 'Filter'); b.title = 'Filter'; b.classList.add('ic82'); }
    return r; }; })(window.dfBtn5);
})();
