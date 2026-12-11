// Pipeline board, cleaner (HAY-59, 9 Dec). Each card is two even lines, like the Leads table:
//   left: the name, the address under it in grey;  right: when or what is next (red when late, blue today), the type under it.
// A thin coloured left edge carries the status, so the eye finds late ones without reading.
// No empty grey house box (a real house photo still shows), no drag dots (press and move still drags),
// no "Open Leads" line at the bottom: the column name with its count opens the full page.
window.card3 = function(o){
  const short = t => String(t || '').replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun),\s*/g, '').replace(/ overdue\b/, ' late').replace(/^Appraisal /, '');
  // 11 Dec (Hayden): no status words on the cards: Overdue, Today, Book a time, Needs a result, days on market. Real dates and times stay.
  const quiet = /^(overdue|today|book a time|set a time|needs a result|listed( today)?|\d+ days? on market|follow up (overdue|late|today))$/i;
  // 11 Dec (Hayden): lead cards show no date or Seller/Buyer on the right
  if ('buyer' in o){ o = { ...o, key: '', sub: '' }; }
  const key = quiet.test(short(o.key).trim()) ? '' : short(o.key), sub = short(o.sub).replace(/^(Booked [^,]+),\s*from .*$/, '$1');
  const ph = o.photo ? `<span class="ph3">${ic2('house', 20)}<img src="${o.photo}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></span>` : '';
  const edge = o.cls === 'od' ? ' e59od' : o.cls === 'td' ? ' e59td' : '';
  return `<div class="cd3 c16 c59${edge}${ph ? ' p59' : ''}" onclick="if(!event.target.closest('.cb3,.cn3'))${esc(o.open)}">${ph}`
    + `<div class="cx3"><button class="cn3" onclick="${o.open}">${esc(o.name)}</button><span class="ca3">${esc(o.addr)}</span></div>`
    + ((key || sub) ? `<div class="cs59">${key ? `<b class="${o.cls || ''}">${esc(key)}</b>` : ''}${sub ? `<span>${esc(sub)}</span>` : ''}</div>` : '') + '</div>'; };

// Two line cards are shorter, so more of them fit a column (was 68px a card at least). The phone fills its column too.
window.boardFit5 = function(){ try { const col = document.querySelector('.bd3 .bc3.ld'); if (!col) return false;
  const first = col.querySelector('.cd3'); if (!first) return false;
  const bd = document.querySelector('.bd3'), bot = Math.min(innerHeight, bd.getBoundingClientRect().bottom), avail = bot - first.getBoundingClientRect().top, n = Math.max(3, Math.floor(avail / 60));
  bd.style.setProperty('--cdh', Math.floor(avail / n) + 'px');
  if (n !== S.bfit5){ S.bfit5 = n; return true; } return false; } catch { return false; } };

// Column header: the name and its count read as one button with a chevron, so it is clear it opens the full list
window.board3 = (function(o){ return async function(...a){ const r = await o.apply(this, a);
  document.querySelectorAll('#main .bd3 .bh3').forEach(h => { const b = h.querySelector('button:not(.ad3):not(.bx5)'), n = h.querySelector(':scope>span');
    if (!b || b.dataset.h59) return; b.dataset.h59 = 1; b.classList.add('t59');
    b.innerHTML = `${b.innerHTML}<em>${n ? esc(n.textContent.trim()) : ''}</em>${ic2('chev', 14)}`; if (n) n.remove(); });
  return r; }; })(window.board3);
