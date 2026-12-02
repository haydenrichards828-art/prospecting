// Weak spots from the tap data (1 Dec)
(function(){
  // Board cards: people click the address, the "39 days late" tag and the photo expecting the card to open (32 taps
  // that did nothing, 23 Nov to 1 Dec). The whole card now opens it, the same as the name. Buttons on the card keep their own job.
  document.addEventListener('click', e => { const cd = e.target.closest && e.target.closest('.cd3'); if (!cd) return;
    if (e.target.closest('button, a, input, select, textarea, [onclick]') || document.body.classList.contains('dragging3')) return;
    const n = cd.querySelector('.cn3'); if (n) n.click(); });
})();

// Counts update straight away, never needing a reload (2 Dec, Hayden: "the list and its counts need a reload").
(function(){
  // 1. A call logged a moment ago stays logged even if the list comes back from the server before the call has saved,
  //    which used to put the person back as not called (and every count back up) until the next reload.
  const recent = new Map();
  window.markLocal6 = (pid, v) => recent.set(pid, { v, at: Date.now() });
  const fresh = () => { const now = Date.now(); for (const [k, m] of recent) if (now - m.at > 120e3) recent.delete(k); return recent.size; };
  const inner = window.api;
  window.api = async function(action, ...rest){ const r = await inner.call(this, action, ...rest);
    if ((action === 'list' || action === 'callbacks') && r && Array.isArray(r.rows) && fresh())
      r.rows.forEach(x => { const m = recent.get(x.property_id); if (!m) return; x.today_outcome = m.v; if (action === 'callbacks') x.done = !!m.v; });
    return r; };
  // 2. A fresher list that arrived while a panel was open or a box was being typed in is shown as soon as that's done.
  const paint = () => { if (!S.callsDirty || S.tab !== 'calls') return;
    if ($('#ov').classList.contains('show') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    S.callsDirty = false; paintCalls(); };
  window.closeOv = (function(o){ return function(...a){ const r = o.apply(this, a); setTimeout(paint, 0); return r; }; })(window.closeOv);
  document.addEventListener('focusout', () => setTimeout(paint, 50), true);
})();
