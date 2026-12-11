// 11 Dec (Hayden): "make all of the columns scrollable". Every column now holds everyone in it, not just what fits,
// and scrolls on its own (styles in v2.css). Cards keep a fixed height instead of stretching to fill the column.
(function(){
  window.fit5 = () => 100000;
  window.boardFit5 = function(){ const bd = document.querySelector('.bd3'); if (bd) bd.style.setProperty('--cdh', '60px'); return false; };
})();

// 11 Dec (Hayden): a sort button on every column. The choice is kept per column on this device.
(function(){
  const OPTS = {
    ld: [['due', 'Follow up date'], ['ready', 'Ready soonest'], ['new', 'Newest'], ['name', 'Name'], ['sub', 'Suburb']],
    ap: [['due', 'Appointment'], ['price', 'Price'], ['name', 'Name'], ['sub', 'Suburb']],
    ls: [['dom', 'Days on market'], ['price', 'Price'], ['name', 'Name'], ['sub', 'Suburb']] };
  let ST = {}; try { ST = JSON.parse(localStorage.getItem('dp_sort83') || '{}'); } catch {}
  const READY = { 'Now': 0, '0–1 month': 1, '0-1 month': 1, '1–3 months': 2, '1-3 months': 2, '3–6 months': 3, '3-6 months': 3, '6–12 months': 4, '6-12 months': 4, '12+ months': 5 };
  const s = v => String(v || '').toLowerCase(), num = v => +v || 0;
  const rec = c => { const o = (c.getAttribute('onclick') || '') + ' ' + (c.querySelector('.cn3')?.getAttribute('onclick') || '');
    let m = o.match(/openLead\((\d+)\)/); if (m) return { lead: (S.leads || []).find(l => l.id === +m[1]) };
    m = o.match(/pipeSheet\((\d+)\)/); if (m) return { pipe: (S.pipe || []).find(x => +x.property_id === +m[1]) }; return {}; };
  const key = (k, how, r) => { const l = r.lead, x = r.pipe, nm = l ? leadTitle(l) : x ? (pName(x) || '') : '';
    if (how === 'name') return s(nm);
    if (how === 'sub') return s(l ? l.suburb : x && x.suburb);
    if (how === 'new') return -Date.parse((l && l.created_at) || 0) || 0;
    if (how === 'ready') return l ? (READY[l.timeframe] ?? 9) * 1e4 + (l.follow_up ? Date.parse(l.follow_up) / 864e5 % 1e4 : 9999) : 0;
    if (how === 'price') return -(x ? num(x.expect_price || x.appr_high || x.appr_low || x.price) : 0);
    if (how === 'dom') return x ? Date.parse(x.listed_at || x.updated_at || 0) || 0 : 0;
    if (how === 'due') return l ? (l.follow_up || '9999') : x ? (x.appt_at || '9999') : '9999';
    return 0; };
  function apply(){ document.querySelectorAll('#main .bd3>.bc3').forEach(col => { const k = ['ld', 'ap', 'ls'].find(c => col.classList.contains(c)); if (!k) return;
      const h = col.querySelector('.bh3'); if (h && !h.querySelector('.so83')){ const add = h.querySelector('.ad3');
        const b = document.createElement('button'); b.className = 'so83'; b.type = 'button';
        b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>';
        b.onclick = e => { e.stopPropagation(); const cur = ST[k] || OPTS[k][0][0];
          pick71(b, { search: false, sel: cur, sections: [{ items: OPTS[k].map(([v, label]) => ({ v, label })) }], onPick: v => { ST[k] = v; try { localStorage.setItem('dp_sort83', JSON.stringify(ST)); } catch {} apply(); } }); };
        add ? add.before(b) : h.append(b); }
      const how = ST[k] || OPTS[k][0][0], b2 = col.querySelector('.so83');
      if (b2){ const lab = OPTS[k].find(o => o[0] === how)[1]; b2.setAttribute('aria-label', 'Sort: ' + lab); b2.title = 'Sort: ' + lab; b2.classList.toggle('on', how !== OPTS[k][0][0]); }
      const cards = [...col.querySelectorAll(':scope>.cd3')]; if (cards.length < 2) return;
      const ks = new Map(cards.map(c => [c, key(k, how, rec(c))]));
      cards.sort((a, b) => { const x = ks.get(a), y = ks.get(b); return x < y ? -1 : x > y ? 1 : 0; });
      const anchor = col.querySelector(':scope>.bm3') || null; cards.forEach(c => col.insertBefore(c, anchor)); }); }
  window.board3 = (function(o){ return async function(...a){ const r = await o.apply(this, a); try { apply(); } catch (e) { console.error(e); } return r; }; })(window.board3);
})();
