// Reload keeps the exact spot (HAY-65): the page, its sub page, the person on the call screen, an open lead, the
// Messages chat and how far down you had scrolled all come back after a refresh. Kept per window (sessionStorage) and,
// for up to 2 hours, on the device (localStorage) so a phone that dropped the page in the background opens where it was.
// Replaces the tab only memory from 09-tracking-instant.js, which skipped Support, the call screen and demo mode.
(function(){
  const KEY = 'dp_spot65', FRESH = 2 * 3600e3;
  const TABS = ['calls', 'enquiry', 'leads', 'pipeline', 'drops', 'messages', 'insights', 'support', 'settings'];
  let booting = true, openId = null;

  // a short path from #main to a scrolled box inside it, so the same box can be found after the redraw
  const pathOf = el => { const p = []; while (el && el.id !== 'main' && el.parentElement) { p.unshift([...el.parentElement.children].indexOf(el)); el = el.parentElement; } return el && el.id === 'main' ? p : null; };
  const byPath = p => { let el = document.getElementById('main'); for (const i of p || []) { el = el && el.children[i]; } return el; };
  function scrolled(){ const out = []; const m = document.getElementById('main'); if (!m) return out;
    [m, ...m.querySelectorAll('*')].forEach(el => { if (el.scrollTop > 0 && out.length < 4) { const p = pathOf(el); if (p) out.push([p, el.scrollTop]); } });
    return out; }

  function snap(){
    if (booting || !S.token) return;
    const ov = document.getElementById('ov'), sh = document.getElementById('sheet');
    const lead = ov && ov.classList.contains('show') && sh && sh.classList.contains('lsheet') ? openId : null;
    const s = { at: Date.now(), tab: S.searching ? (S.prevTab || S.tab) : S.tab, pst: S.pst || null, type: S.type, view: S.view, lsub: S.lsub || null, pick: S.pick || null,
      lview: S.lview || null, lgrp: S.lgrp || null, sup: S.sup43 ? S.sup43.tab : null, ib: S.ib ? { view: S.ib.view, sel: S.ib.sel } : null,
      lead, y: scrollY, boxes: scrolled(), demo: S.token === 'demo' };
    const j = JSON.stringify(s); try { sessionStorage.setItem(KEY, j); } catch (e) {} try { localStorage.setItem(KEY, j); } catch (e) {}
  }
  function read(){ let s = null;
    try { s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!s) try { const l = JSON.parse(localStorage.getItem(KEY) || 'null'); if (l && Date.now() - l.at < FRESH) s = l; } catch (e) {}
    // demo and the real app never hand their spot to each other
    return s && !!s.demo === (S.token === 'demo') && TABS.includes(s.tab) ? s : null; }

  // remember on every move, and when the page goes away
  window.go = (function(o){ return function(...a){ const r = o.apply(this, a); setTimeout(snap, 0); return r; }; })(window.go);
  window.openLead = (function(o){ return function(id, ...a){ openId = id || null; const r = o.call(this, id, ...a); setTimeout(snap, 0); return r; }; })(window.openLead);
  window.closeOv = (function(o){ return function(...a){ const r = o.apply(this, a); setTimeout(snap, 0); return r; }; })(window.closeOv);
  window.render = (function(o){ return async function(...a){ const r = await o.apply(this, a); setTimeout(snap, 0); return r; }; })(window.render);
  addEventListener('pagehide', snap); addEventListener('beforeunload', snap);
  document.addEventListener('visibilitychange', () => { if (document.hidden) snap(); });
  let t; addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(snap, 250); }, true);
  addEventListener('click', () => setTimeout(snap, 50), true);

  // put the page back before the first draw
  const s = S.token ? read() : null;
  if (s) {
    S.tab = s.tab; if (s.pst) S.pst = s.pst; if (s.type) S.type = s.type;
    if (s.view === 'call' || s.view === 'list') { S.view = s.view; S.dialer = s.view !== 'list'; }
    if (s.lsub) S.lsub = s.lsub; if (s.pick) S.pick = s.pick; if (s.lview) S.lview = s.lview; if (s.lgrp) S.lgrp = s.lgrp;
    if (s.sup) S.sup43 = Object.assign(S.sup43 || { kind: 'problem', bad: 'annoying', screen: '', what: '', shot: null, q: '' }, { tab: s.sup });
    document.body.classList.toggle('dwide', s.tab === 'drops');
  }
  window.__boot = (function(o){ return function(...a){ const r = o.apply(this, a);
    if (!s) { booting = false; return r; }
    // then the parts that need the data loaded: the Messages chat, an open lead, the scroll
    const start = Date.now();
    (function wait(){
      const main = document.getElementById('main'), ready = main && main.children.length && !main.querySelector('.skel, .sk2, .ld2');
      const leadReady = !s.lead || (S.leads || []).some(x => x.id === s.lead);
      if ((!ready || !leadReady) && Date.now() - start < 6000) return setTimeout(wait, 100);
      try {
        if (s.ib && S.tab === 'messages' && S.ib && (S.ib.view !== s.ib.view || S.ib.sel !== s.ib.sel)) { S.ib.view = s.ib.view; S.ib.sel = s.ib.sel; render(); }
        if (s.lead && leadReady) openLead(s.lead, { keepScroll: true });
      } catch (e) { console.error(e); }
      // some pages keep growing after the first draw, so try again a few times until the spot is reached
      // (stops the moment she touches, scrolls or types herself)
      let tries = 0, moved = false; const stop = () => { moved = true; };
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(e => addEventListener(e, stop, { once: true, capture: true, passive: true }));
      (function put(){ let left = 0;
        try {
          if (s.y && Math.abs(scrollY - s.y) > 2) { scrollTo(0, s.y); if (Math.abs(scrollY - s.y) > 2) left++; }
          (s.boxes || []).forEach(([p, top]) => { const el = byPath(p); if (el && Math.abs(el.scrollTop - top) > 2) { el.scrollTop = top; if (Math.abs(el.scrollTop - top) > 2) left++; } });
        } catch (e) {}
        // pictures loading above can push the page, so keep holding the spot for up to 3 seconds
        if (!moved && ++tries < 20 && (left || [...document.images].some(i => !i.complete) || tries < 8)) return setTimeout(put, 150);
        booting = false; })();
    })();
    return r; }; })(window.__boot);
})();
