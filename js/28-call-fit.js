// Call screen fit (1 Dec). Audit of 20 people at 1280x720, 1440x900, 1920x1080 and phone: on a 1280x720 screen
// (a 1080p laptop at 150%) the right column ran past the bottom, cutting off the Dignam notes and the owned bar.
// Changes: the bottom bar of beds, baths, cars and years goes (years owned is already in the reasons and the sales
// history); beds, baths and cars move to a small line under the address, shown only when known; the photo shrinks on
// short screens; each sale's gain sits on its own short line instead of wrapping into three.
//
// Second pass (1 Dec), sized for the extremes in the real data: up to 13 sales on one home and up to 38 dated
// Dignam notes. Busy homes: the sales history shows every sale, newest first, and scrolls inside its own space with a
// count; each note shows in full (HAY-68), with a count. Quiet homes: when there is little sales history the
// recent sales on their street fill the space (something to talk about); with no notes at all they fill the space under
// the map instead, and a short line says this is the first contact. The map is the same size on every home.
(function(){
  const SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const mon = d => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); return isNaN(x) ? '' : SHORT[x.getUTCMonth()] + ' ' + x.getUTCFullYear(); };

  // every sale and withdrawal, newest first, with the rise from the sale before
  function events(r){
    const sales = salesFix(r), ev = [];
    const ag = r.last_agency && sales[0] && r.agency_sale_date && Math.abs(new Date(r.agency_sale_date) - new Date(sales[0].d)) <= 120 * 864e5;
    sales.forEach((s, i) => { const pv = sales[i + 1]; let gain = '';
      if (pv && s.price && pv.price && !s.bulk && !pv.bulk){ const yrs = (new Date(s.d) - new Date(pv.d)) / 31557600000, df = s.price - pv.price, pc = Math.round(df / pv.price * 100);
        const span = yrs < 1 ? Math.max(1, Math.round(yrs * 12)) + ' months' : (Math.round(yrs * 10) / 10) + ' yrs';
        gain = df === 0 ? `Same price, ${span} later` : `${df > 0 ? '+' : '−'}${price2(Math.abs(df))} (${df > 0 ? '+' : ''}${pc}%) in ${span}`; }
      ev.push({ d: s.d, lab: i === 0 ? 'Bought' : 'Sold', val: s.bulk ? 'Sold with other homes' : price2(s.price), col: '#a3acb9', when: String(s.d).slice(0, 4), gain,
        agency: i === 0 && ag ? [r.last_agency, r.last_agent].filter(Boolean).join(', ') : '' }); });
    if (!sales.length && r.last_sale_date) ev.push({ d: r.last_sale_date, lab: 'Bought', val: price2(r.last_sale_price), col: '#a3acb9', when: String(r.last_sale_date).slice(0, 4) });
    (r.withdrawn || []).filter(w => w.kind !== 'rental_withdrawn').forEach(w => ev.push({ d: w.d, lab: /expir/.test(w.kind) ? 'Expired' : 'Withdrawn', val: 'Not sold', col: '#f0a92b', when: mon(w.d) }));
    return ev.sort((a, b) => String(b.d).localeCompare(String(a.d))); }

  const tl = (h, last) => `<div class="tl2"><div class="d"><i style="background:${h.col}"></i>${last ? '' : '<u></u>'}</div><div><div class="tlh2"><b>${h.lab}</b>${h.val ? `<em style="color:${h.col === '#a3acb9' ? 'var(--t1)' : h.col}">${esc(h.val)}</em>` : ''}</div><small>${esc(h.when)}${h.gain ? ` <span class="gain2 ${h.gain[0] === '+' ? 'up' : h.gain[0] === '−' ? 'dn' : ''}">${esc(h.gain)}</span>` : ''}</small>${h.agency ? `<small class="agy2">Sold through ${esc(h.agency)}</small>` : ''}</div></div>`;

  function sales(r, cr, quiet){
    const box = cr.querySelector('.sales2'); if (!box) return;
    const ev = events(r);
    box.classList.add('sl28');
    box.innerHTML = `<span class="lab2">Sales history${ev.length > 3 ? ` <span class="n28">${ev.length}</span>` : ''}</span>` +
      (ev.length ? `<div class="sls28">${ev.map((h, j) => tl(h, j === ev.length - 1)).join('')}</div>` : '') +
      (ev.length ? '' : `<p class="hint28">No sales on record</p>`) +
      (ev.length <= 2 && !quiet ? `<div class="st28" data-id="${r.property_id}"><span class="lab2">Sold on their street</span><p class="hint28">Looking up…</p></div>` : '');
    if (ev.length <= 2 && !quiet) street(r.property_id, box, 3);
    if (/\//.test(r.street_address || '') || r.unit) units(r.property_id, box);
    // no notes yet: the space under the map lists what has sold on their street instead (the map never changes size)
    if (quiet){ const c = cr.querySelector('.calls2'); if (c && !c.querySelector('.st28')){ c.insertAdjacentHTML('beforeend', `<div class="st28 wide28" data-id="${r.property_id}"><span class="lab2">Sold on their street</span><p class="hint28">Looking up…</p></div>`); street(r.property_id, c, 6); } }
    // a soft fade at the bottom while there are more sales below
    const l = box.querySelector('.sls28');
    if (l){ const upd = () => l.classList.toggle('ov28', l.scrollHeight - l.scrollTop - l.clientHeight > 4); requestAnimationFrame(upd); l.addEventListener('scroll', upd, { passive: true }); } }

  // recent sales on their street: something to talk about when the home itself has little history
  const cache = {};
  // 12 Dec (Hayden): sales at the same address show as one line ("2 sales", lowest to highest price)
  function merge(rows){ const m = new Map(); rows.forEach(s => { const a = String(s.addr || '').replace(/,.*$/, ''), k = a.toLowerCase().replace(/\s+/g, ' ').trim(); if (!m.has(k)){ const g = []; g.a = a; m.set(k, g); } m.get(k).push(s); }); return [...m.values()]; }
  async function street(id, box, n){
    try {
      const rows = cache[id] || (cache[id] = ((await api2('street_update', { property_id: id })).rows || []));
      const el = box.querySelector(`.st28[data-id="${id}"]`); if (!el || !el.isConnected) return;
      el.querySelector('.hint28').outerHTML = rows.length
        ? `<div class="str28">${merge(rows).slice(0, n || 4).map(g => { const ps = g.map(s => s.price).filter(Boolean), lo = Math.min(...ps), hi = Math.max(...ps);
            return `<div><b>${esc(g.a)}</b><em>${!ps.length ? 'Undisclosed' : lo === hi ? price2(lo) : price2(lo) + ' to ' + price2(hi)}</em><small>${g.length > 1 ? g.length + ' sales · ' : ''}${esc(mon(g[0].d))}</small></div>`; }).join('')}</div>`
        : `<p class="hint28">No sales on their street lately.</p>`;
    } catch { const el = box.querySelector(`.st28[data-id="${id}"]`); if (el) el.remove(); } }

  // 11 Dec (Hayden): a unit shows what the other units in the building last sold for
  const ucache = {};
  async function units(id, box){
    try { const rows = ucache[id] || (ucache[id] = window.DEMO_ON ? [{ unit: '5', d: '2025-10-10', price: 445000 }, { unit: '4', d: '2024-10-01', price: 449000 }, { unit: '2', d: '2021-02-05', price: 335000 }] : ((await int76('building_sales', { id })).rows || []));
      if (!box.isConnected) box = document.querySelector('.sales2'); if (!rows.length || !box || box.querySelector('.un28')) return;
      box.insertAdjacentHTML('beforeend', `<div class="st28 un28"><span class="lab2 h52"><i style="background:#7c3aed">${ic2('house', 14, '#fff')}</i>Other units</span><div class="str28">${rows.slice(0, 6).map(s => `<div><b>Unit ${esc(s.unit)}</b><em>${price2(s.price)}</em><small>${esc(mon(s.d))}</small></div>`).join('')}</div></div>`);
    } catch {} }

  window.units28 = units;
  function notes(cr){
    const c = cr.querySelector('.calls2'); if (!c) return;
    const cards = c.querySelectorAll('.cc2');
    cr.classList.toggle('quiet28', !cards.length);
    if (!cards.length){ const e = c.querySelector('.emptyline'); if (e) e.textContent = 'No calls or Dignam notes yet. This is the first contact.'; return; }
    const lab = c.querySelector(':scope > .lab2'); if (lab && cards.length > 3 && !lab.querySelector('.n28')) lab.insertAdjacentHTML('beforeend', ` <span class="n28">${cards.length}</span>`);
    // HAY-68: every note shows in full, never cut to two lines with a More toggle
  }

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
    const r = typeof curCall === 'function' && curCall(); if (!r) return;
    notes(cr); sales(r, cr, cr.classList.contains('quiet28'));
  }
  window.drawCall2 = (function(o){ return function(...a){ const r = o.apply(this, a); try { fit(); } catch (e) { console.error(e); } return r; }; })(window.drawCall2);
})();
