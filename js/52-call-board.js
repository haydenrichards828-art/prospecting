// Call screen board (6 Dec, HAY-34). Hayden sent a new layout for the call screen on a computer:
// left: name and address, the big number with a square Find in iD4me button beside it, the reasons as tiles in one
// row with strength dots, the notes box filling every bit of space down to the result buttons (no gap), solid colour
// result buttons, Skip and More. Right: the photo across the full width, one strip of facts (Value, Bought, Land value,
// Block, Rent guide), then calls and Dignam history, sales history and what sold on their street.
// Phones keep their own layout. Only the look and order change here; every button still calls the same thing.
(function(){
  const DOTS = { strong: 3, some: 2, weak: 1 };
  function board(){
    const c = document.querySelector('#main .call2'); if (!c || !desk2()) return;
    c.classList.add('cb52');
    const cl = c.querySelector('.cl2'), cr = c.querySelector('.cr2'); if (!cl || !cr) return;

    // the number and a square Find in iD4me button side by side
    const num = cl.querySelector('.num2');
    if (num && !num.closest('.nr52')){
      const row = document.createElement('div'); row.className = 'nr52'; num.before(row); row.append(num);
      const id = cl.querySelector('.wn38 .id38');
      if (id){ id.classList.add('id52'); id.innerHTML = `${ic2('search', 20)}<span>Find in iD4me</span>`; row.append(id); }
    }

    // reasons: tiles with strength dots (a Note keeps its word)
    cl.querySelectorAll('.wc2').forEach(w => {
      if (w.querySelector('.dt52')) return;
      const em = w.querySelector('em'); if (!em) return;
      const word = em.textContent.trim(), n = DOTS[em.dataset.s15 || ''] || 1;
      const top = /^note$/i.test(word) ? `<span class="dt52 nt52">Note</span>`
        : `<span class="dt52" title="${esc(word)}" aria-label="${esc(word)}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
      w.insertAdjacentHTML('afterbegin', top);
    });

    // no sales on record: no heading or empty line, just what sold on their street (or nothing)
    const sl = cr.querySelector('.sales2');
    if (sl){ const none = !sl.querySelector('.sls28'); sl.classList.toggle('ns52', none); sl.classList.toggle('e52', none && !sl.querySelector('.st28')); }

    // facts strip: add Bought beside Value when there is a sale on record
    const r = typeof curCall === 'function' && curCall();
    if (r && !cr.querySelector('.b52')){
      const s = (r.sales || [])[0], d = s ? s.d : r.last_sale_date, p = s ? (s.bulk ? '' : s.price) : r.last_sale_price;
      if (d){
        let xg = cr.querySelector('.xg2');
        if (!xg){ const pc = cr.querySelector('.pcol2'); if (pc){ pc.insertAdjacentHTML('beforeend', '<div class="xg2"></div>'); xg = pc.querySelector('.xg2'); } }
        if (xg){
          const cell = `<div class="xr2 b52"><span>Bought</span><b>${p ? price2(p) : 'Undisclosed'}</b><em>${esc(String(d).slice(0, 4))}</em></div>`;
          const v = xg.querySelector('.v23t'); v ? v.insertAdjacentHTML('afterend', cell) : xg.insertAdjacentHTML('afterbegin', cell);
        }
      }
    }
  }
  window.drawCall2 = (function(o){ return function(...a){ const res = o.apply(this, a); try { board(); } catch (e) { console.error(e); } return res; }; })(window.drawCall2);
  // moving from a phone sized window to a computer one redraws nothing, so tidy then too
  addEventListener('resize', () => { try { board(); } catch {} });
})();
