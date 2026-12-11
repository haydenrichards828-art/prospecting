// 11 Dec (Hayden): "make all of the columns scrollable". Every column now holds everyone in it, not just what fits,
// and scrolls on its own (styles in v2.css). Cards keep a fixed height instead of stretching to fill the column.
(function(){
  window.fit5 = () => 100000;
  window.boardFit5 = function(){ const bd = document.querySelector('.bd3'); if (bd) bd.style.setProperty('--cdh', '60px'); return false; };
})();

// 11 Dec (Hayden): a sort button on every column. The choice is kept per column on this device.
(function(){
  // Linear style: each order with its icon, both ways for anything alphabetical or a price (11 Dec)
  const OPTS = {
    ld: [['due', 'Follow up date', 'cal'], ['ready', 'Ready soonest', 'clock'], ['new', 'Newest first', 'plus'], ['name', 'Name A to Z', 'user'], ['name-d', 'Name Z to A', 'user'], ['sub', 'Suburb A to Z', 'pin'], ['sub-d', 'Suburb Z to A', 'pin']],
    ap: [['due', 'Appointment', 'cal'], ['price', 'Price high to low', 'trend'], ['price-d', 'Price low to high', 'trend'], ['name', 'Name A to Z', 'user'], ['name-d', 'Name Z to A', 'user'], ['sub', 'Suburb A to Z', 'pin'], ['sub-d', 'Suburb Z to A', 'pin']],
    ls: [['dom', 'Days on market', 'clock'], ['price', 'Price high to low', 'trend'], ['price-d', 'Price low to high', 'trend'], ['name', 'Name A to Z', 'user'], ['name-d', 'Name Z to A', 'user'], ['sub', 'Suburb A to Z', 'pin'], ['sub-d', 'Suburb Z to A', 'pin']] };
  let ST = {}; try { ST = JSON.parse(localStorage.getItem('dp_sort83') || '{}'); } catch {}
  const READY = { 'Now': 0, '0–1 month': 1, '0-1 month': 1, '1–3 months': 2, '1-3 months': 2, '3–6 months': 3, '3-6 months': 3, '6–12 months': 4, '6-12 months': 4, '12+ months': 5 };
  const s = v => String(v || '').toLowerCase(), num = v => +v || 0;
  const rec = c => { const o = (c.getAttribute('onclick') || '') + ' ' + (c.querySelector('.cn3')?.getAttribute('onclick') || '');
    let m = o.match(/openLead\((\d+)\)/); if (m) return { lead: (S.leads || []).find(l => l.id === +m[1]) };
    m = o.match(/pipeSheet\((\d+)\)/); if (m) return { pipe: (S.pipe || []).find(x => +x.property_id === +m[1]) }; return {}; };
  // anything that can't be put in order (no name, no suburb, no date, no price) gives null and goes to the bottom (11 Dec)
  const key = (k, how, r) => { const l = r.lead, x = r.pipe, t = v => { v = String(v || '').trim(); return v ? v.toLowerCase() : null; };
    if (how === 'name'){ const real = String(l ? l.name : x ? pName(x) : '' || '').trim(); return real && !/^\d/.test(real) ? real.toLowerCase() : null; }
    if (how === 'sub') return t(l ? l.suburb : x && x.suburb);
    if (how === 'new'){ const d = Date.parse((l && l.created_at) || ''); return isNaN(d) ? null : -d; }
    if (how === 'ready') return l && READY[l.timeframe] != null ? READY[l.timeframe] * 1e5 + (l.follow_up ? Date.parse(l.follow_up) / 864e5 % 1e5 : 99999) : null;
    if (how === 'price'){ const v = x ? num(x.expect_price || x.appr_high || x.appr_low || x.price) : 0; return v ? -v : null; }
    if (how === 'dom'){ const d = x ? Date.parse(x.listed_at || x.updated_at || '') : NaN; return isNaN(d) ? null : d; }
    if (how === 'due') return (l ? l.follow_up : x ? x.appt_at : null) || null;
    return null; };
  function apply(){ document.querySelectorAll('#main .bd3 .bh3 .bq5').forEach(q => { const i = q.querySelector('input'); if (!i) return; const up = () => q.classList.toggle('has83', !!i.value); up(); if (!i.dataset.h83){ i.dataset.h83 = 1; i.addEventListener('input', up); } q.title = i.placeholder; });
    document.querySelectorAll('#main .bd3>.bc3').forEach(col => { const k = ['ld', 'ap', 'ls'].find(c => col.classList.contains(c)); if (!k) return;
      const h = col.querySelector('.bh3'); if (h && !h.querySelector('.so83')){ const add = h.querySelector('.ad3');
        const b = document.createElement('button'); b.className = 'so83'; b.type = 'button';
        b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>';
        b.onclick = e => { e.stopPropagation(); const cur = ST[k] || OPTS[k][0][0];
          pick71(b, { search: false, width: 196, small: true, sel: cur, sections: [{ items: OPTS[k].map(([v, label, icon]) => ({ v, label, icon })) }], onPick: v => { ST[k] = v; try { localStorage.setItem('dp_sort83', JSON.stringify(ST)); } catch {} apply(); } }); };
        add ? add.before(b) : h.append(b); }
      const q5 = h && h.querySelector('.bq5'), so = h && h.querySelector('.so83'); if (q5 && so && q5.nextElementSibling !== so) so.before(q5);
      const how = ST[k] || OPTS[k][0][0], b2 = col.querySelector('.so83');
      if (b2){ const lab = (OPTS[k].find(o => o[0] === how) || OPTS[k][0])[1]; b2.setAttribute('aria-label', 'Sort: ' + lab); b2.title = 'Sort: ' + lab; b2.classList.toggle('on', how !== OPTS[k][0][0]); }
      const cards = [...col.querySelectorAll(':scope>.cd3')]; if (cards.length < 2) return;
      const desc = how.endsWith('-d'), base = how.replace(/-d$/, ''), ks = new Map(cards.map(c => [c, key(k, base, rec(c))]));
      cards.sort((a, b) => { const x = ks.get(a), y = ks.get(b); if (x == null || y == null) return x == y ? 0 : x == null ? 1 : -1; const r = x < y ? -1 : x > y ? 1 : 0; return desc ? -r : r; });
      const anchor = col.querySelector(':scope>.bm3') || null; cards.forEach(c => col.insertBefore(c, anchor)); }); }
  window.board3 = (function(o){ return async function(...a){ const r = await o.apply(this, a); try { apply(); } catch (e) { console.error(e); } return r; }; })(window.board3);
})();
