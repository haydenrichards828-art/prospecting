// Call screen fit (1 Dec). Audit of 20 people at 1280x720, 1440x900, 1920x1080 and phone: on a 1280x720 screen
// (a 1080p laptop at 150%) the right column ran past the bottom, cutting off the Dignam notes and the owned bar.
// Changes: the bottom bar of beds, baths, cars and years goes (years owned is already in the reasons and the sales
// history); beds, baths and cars move to a small line under the address, shown only when known; the photo shrinks on
// short screens; each sale's gain sits on its own short line instead of wrapping into three.
(function(){
  function fit(){
    const cr = document.querySelector('#main .cr2'); if (!cr) return;
    const f = cr.querySelector('.facts2');
    if (f){
      const v = k => { const a = [...f.querySelectorAll('.attr2')].find(x => (x.querySelector('span')?.textContent || '') === k); const b = a && a.querySelector('b')?.textContent.trim(); return b && b !== '?' ? b : null; };
      const bits = [['bed', v('Bedrooms'), 'bed'], ['bath', v('Bathrooms'), 'bath'], ['car', v('Car spaces'), 'car']].filter(x => x[1] != null);
      f.remove();
      const ad = document.querySelector('#main .cl2 .ad2');
      if (bits.length && ad && !document.querySelector('#main .cl2 .rm28'))
        ad.insertAdjacentHTML('afterend', `<div class="rm28">${bits.map(([i, n, l]) => `<span>${ic2(i, 16, 'var(--t2)')}${esc(n)} ${l}${n === '1' || n === 1 ? '' : 's'}</span>`).join('')}</div>`);
    }
  }
  window.drawCall2 = (function(o){ return function(...a){ const r = o.apply(this, a); try { fit(); } catch (e) { console.error(e); } return r; }; })(window.drawCall2);
})();
