// Weak spots from the tap data (1 Dec)
(function(){
  // Board cards: people click the address, the "39 days late" tag and the photo expecting the card to open (32 taps
  // that did nothing, 23 Nov to 1 Dec). The whole card now opens it, the same as the name. Buttons on the card keep their own job.
  document.addEventListener('click', e => { const cd = e.target.closest && e.target.closest('.cd3'); if (!cd) return;
    if (e.target.closest('button, a, input, select, textarea, [onclick]') || document.body.classList.contains('dragging3')) return;
    const n = cd.querySelector('.cn3'); if (n) n.click(); });
})();
