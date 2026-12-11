// Call screen board (6 Dec, HAY-34). Hayden sent a new layout for the call screen on a computer:
// left: name and address, the big number with a square Find in iD4me button beside it, the reasons as tiles in one
// row with strength dots, the notes box filling every bit of space down to the result buttons (no gap), solid colour
// result buttons, Skip and More. Right: the photo across the full width, one strip of facts (Value, Bought, Land value,
// Block, Rent guide), then calls and Dignam history, sales history and what sold on their street.
// Phones keep their own layout. Only the look and order change here; every button still calls the same thing.
// 6 Dec, Hayden: result buttons use the phone colours (tinted, not solid), beds, baths and cars sit right under the photo
// (left is the person, right is the home), and the phone looks more like the computer: photo with beds, baths and cars
// on the right of the name, a square Find in iD4me beside the number, and the rows as one row of tiles.
// 7 Dec, Hayden, round 3: the first call tip (1 call, 2 notes, 3 what happened) is gone; Skip has no Undo message; on a
// computer the home side is tidier: short headings with a coloured icon tile, sales and street sales as one row each in
// dark blocks; on a phone the name and address have room between them and beds, baths and cars are one joined strip
// under the photo.
// 7 Dec, Hayden: on a phone the copy button sits right of the address, and the address stays on one line (the text
// shrinks a little to fit a long address; one that still will not fit goes onto two lines, copy button still on the right).
(function(){
  // no first call tip
  window.hint6 = function(){};
  // Skip: straight to the next person, no Undo message
  window.skipCard = function(pid){ const ms = S.tm && S.tm.pid === pid && S.tm.shown ? Date.now() - S.tm.shown : 0;
    api('work_event', { kind: 'skip', property_id: pid, ms }).catch(() => {});
    S.tm = null; S.skipped.add(pid); drawList(); scrollTo(0, 0); };
  // home side headings: a coloured icon tile and a short title, no count (HAY-57)
  const HEAD = [['.calls2', 'History', 'phone', '#2563eb'], ['.sales2', 'Sales', 'trend', '#16a34a'], ['.st28:not(.un28)', 'Their street', 'house', '#d97706'], ['.un28', 'Other units', 'house', '#7c3aed']];
  function heads(cr){
    for (const [box, t, i, c] of HEAD) cr.querySelectorAll(`${box} > .lab2`).forEach(l => { if (l.classList.contains('h52')) return;
      l.classList.add('h52'); l.innerHTML = `<i style="background:${c}">${ic2(i, 14, '#fff')}</i>${t}`; });
  }
  // each sale on one row: Bought 2020 +$158k ... $350k
  function saleRows(cr){
    cr.querySelectorAll('.sales2 .tl2').forEach(t => {
      const lab = t.querySelector('.tlh2 b'), val = t.querySelector('.tlh2 em'), sm = t.querySelector('small:not(.agy2)'), g = sm && sm.querySelector('.gain2');
      const when = sm ? sm.firstChild && sm.firstChild.nodeType === 3 ? sm.firstChild.textContent.trim() : '' : '';
      const gain = g ? g.textContent.replace(/\s+in\s.*$/, '') : '', agy = t.querySelector('.agy2');
      const row = document.createElement('div'); row.className = 'sr52';
      row.innerHTML = `<b>${esc(lab ? lab.textContent : '')}</b><span>${esc(when)}</span>${gain ? `<em class="${g.className}">${esc(gain)}</em>` : '<em></em>'}<strong style="${val && val.style.color && !/t1/.test(val.style.color) ? 'color:' + val.style.color : ''}">${esc(val ? val.textContent : '')}</strong>${agy ? `<small>${esc(agy.textContent)}</small>` : ''}`;
      t.replaceWith(row);
    });
  }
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
      if (id){ id.classList.add('id52'); id.innerHTML = `${ic2('search', 20)}<span>iD4me</span>`; row.append(id); }
    }

    // reasons: tiles with strength dots (a Note keeps its word)
    cl.querySelectorAll('.wc2').forEach(w => {
      if (w.querySelector('.dt52')) return;
      const em = w.querySelector('em'); if (!em) return;
      const word = em.textContent.trim(), n = DOTS[em.dataset.s15 || ''] || 1;
      // a Note (bushfire, flood) is a fact, not a sign of selling: no strength dots and no word, the tile just says what it is
      const top = /^note$/i.test(word) ? `<span class="dt52 nt52" hidden></span>`
        : `<span class="dt52" role="img" title="${esc(word)}" aria-label="${esc(word)}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
      w.insertAdjacentHTML('afterbegin', top); const lb = [...w.querySelectorAll('b,span:not(.dt52)')].map(x => x.textContent.trim()).find(Boolean); if (lb && !w.title) w.title = lb;
    });

    // no sales on record: no heading or empty line, just what sold on their street (or nothing)
    const sl = cr.querySelector('.sales2');
    if (sl){ const none = !sl.querySelector('.sls28'); sl.classList.toggle('ns52', none); sl.classList.toggle('e52', none && !sl.querySelector('.st28')); }

    // beds, baths and cars: right under the photo, on the home's side
    const rm = cl.querySelector('.rm28'), pc = cr.querySelector('.pcol2');
    if (rm && pc){ rm.classList.add('rm52'); const ph = pc.querySelector('.photo2'); ph ? ph.after(rm) : pc.prepend(rm); }

    heads(cr); saleRows(cr);
    const q = cr.querySelector('.v23t .q23'); if (q && /estimate/i.test(q.textContent)) q.textContent = 'Add';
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
  function phone(){
    const c = document.querySelector('#main .pcall2'); if (!c || desk2()) return;
    c.classList.add('cb52p');
    // photo with beds, baths and cars under it, on the right of the name
    const row = c.querySelector('.pidr2'), ph = row && row.querySelector(':scope > .photo2'), ic = c.querySelector('.pid2 > .icons2');
    if (row && ph && !row.querySelector('.ph52')){
      const box = document.createElement('div'); box.className = 'ph52'; row.append(box); box.append(ph); if (ic) box.append(ic);
    }
    // a square Find in iD4me beside the number
    const num = c.querySelector('a.pnum2'), r = typeof curCall === 'function' && curCall();
    if (num && r && !num.closest('.nr52p')){
      const w = document.createElement('div'); w.className = 'nr52p'; num.before(w); w.append(num);
      w.insertAdjacentHTML('beforeend', `<button class="id52p" onclick="id4me38(${r.property_id})" title="Copy the address, open iD4me, then paste the new number">${ic2('search', 20)}<span>iD4me</span></button>`);
    }
    // the rows (last call, sales, value) as one row of tiles
    const g = c.querySelector('.pgl2'); if (g) g.classList.add('tl52');
    // the address on one line with the copy button right of it
    const a = c.querySelector('.pidr2 .cp2');
    if (a){
      let t = a.querySelector('.at52');
      if (!t){ t = document.createElement('span'); t.className = 'at52';
        [...a.childNodes].filter(n => n.nodeType === 3).forEach(n => t.append(n)); a.prepend(t); }
      a.classList.remove('w52'); t.style.fontSize = '';
      for (let f = 15; f > 13 && t.scrollWidth > t.clientWidth; f--) t.style.fontSize = (f - 1) + 'px';
      if (t.scrollWidth > t.clientWidth){ t.style.fontSize = ''; a.classList.add('w52'); }
    }
  }
  const both = () => { board(); phone(); };
  window.drawCall2 = (function(o){ return function(...a){ const res = o.apply(this, a); try { both(); } catch (e) { console.error(e); } return res; }; })(window.drawCall2);
  // moving from a phone sized window to a computer one redraws nothing, so tidy then too
  addEventListener('resize', () => { try { both(); } catch {} });
})();
