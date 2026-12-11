// Lead panel header (11 Dec, Hayden picked it from the mockup): the name with a small status tag, the address under it,
// then one quiet line: Last spoke and Follow up. The status tag still opens the status picker; tags sit at the end of that line.
(function(){
  const day = k => new Date(k + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  function head(){ const sh = document.getElementById('sheet'); if (!sh || !sh.classList.contains('lsheet')) return;
    const hd = sh.querySelector('.lhead'), left = hd && hd.firstElementChild; if (!left || left.querySelector('.h87')) return;
    const o = S.ol || {}, l = (S.leads || []).find(x => x.id === o.id); if (!l) return;
    const h3 = left.querySelector('h3'), ed = left.querySelector('.ed70'), ad = left.querySelector('.had29'), sub = hd.querySelector('.lsub');
    const st = sub && sub.querySelector('.st70'), tg = sub && sub.querySelector('.tg23'); if (!h3) return;
    const row = document.createElement('div'); row.className = 'h87'; row.append(h3); if (st) row.append(st); if (ed) row.append(ed);
    left.prepend(row); if (ad) ad.classList.add('a87');
    const f = l.follow_up && String(l.follow_up).slice(0, 10), n = f ? dueIn(f) : null;
    const fu = !f ? 'Not set' : n < 0 ? 'Overdue, ' + day(f) : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : day(f);
    const m = document.createElement('div'); m.className = 'm87';
    m.innerHTML = `<span>Last spoke <b>${esc(l.last_contact ? ago14(l.last_contact) : 'Not yet')}</b></span><span>Follow up <b class="${!f ? 'q87' : n < 0 ? 'od87' : 'bl87'}">${esc(fu)}</b></span>`;
    if (tg) m.append(tg);
    left.append(m); setTimeout(fit, 0);
    // top right: Call, Text, Hand over, close. No ⋯ menu (Hayden, 11 Dec)
    const cta = sh.querySelector('.lcta'), call = cta && cta.querySelector('a.call'), txt = cta && cta.querySelector('a.txt'), ho = cta && cta.querySelector('.ho70'), dw = hd.querySelector('.ldw2');
    if (dw && !hd.querySelector('.ac87')){ const ac = document.createElement('div'); ac.className = 'ac87';
      ac.innerHTML = (call ? `<a class="cl87" href="${esc(call.getAttribute('href'))}">${ic2('phone', 15)}Call</a>` : '')
        + (txt ? `<a class="ib87 tx87" href="${esc(txt.getAttribute('href'))}" aria-label="Text" title="Text">${ic2('msg', 16)}</a>` : '')
        + (ho ? `<button class="ib87" onclick="hand41(${+l.id})" aria-label="Hand over" title="Hand over">${ho.innerHTML}</button>` : '');
      dw.before(ac); dw.style.setProperty('display', 'none', 'important'); sh.classList.add('ac87s'); }
    // what used to be in the ⋯ menu and isn't anywhere else: quiet links at the very bottom
    if (!sh.querySelector('.ft87')) sh.insertAdjacentHTML('beforeend', `<div class="ft87"><button onclick="tag54(${+l.id})">Add a tag</button><button onclick="lmenuGo('refer')">Refer</button><button class="dl87" onclick="delLead23(${+l.id})">Delete lead</button></div>`);
    if (sub) sub.style.setProperty('display', 'none', 'important'); sh.classList.add('hd87'); }
  // a narrow panel (Leads page side panel, phone) keeps the big call bar; a wide one has Call at the top
  const fit = () => { const sh = document.getElementById('sheet'); if (sh && sh.classList.contains('hd87')) sh.classList.toggle('nw87', sh.clientWidth < 700); };
  addEventListener('resize', fit); if (window.ResizeObserver){ const ro = new ResizeObserver(fit); const go = () => { const sh = document.getElementById('sheet'); sh ? ro.observe(sh) : setTimeout(go, 500); }; go(); }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { head(); } catch (e){ console.error(e); }
    if (r && typeof r.then === 'function') r.then(() => { try { head(); } catch {} }, () => {}); return r; }; })(window.openLead);
})();
