// Card drop list suburb finder (1 Dec). A long list meant scrolling a long way to reach a suburb.
// Now every suburb is one tap away: on a computer a list of suburbs sits beside the drops and stays put while you
// scroll; on a phone a search box and a row of suburbs stay at the top. Type a few letters to narrow it, tap to jump.
// The suburb you are looking at is highlighted.
(function(){
  const subs = () => { const m = new Map();
    for (const x of dropRows()){ const s = x.suburb || 'Unknown', o = m.get(s) || { name: s, tot: 0, left: 0 }; o.tot++; if (!isDropped(x)) o.left++; m.set(s, o); }
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name)); };
  const nice = s => String(s).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

  window.dropListHTML = (function(o){ return function(...a){
    const html = o.apply(this, a), list = subs();
    if (list.length < 2) return html;
    let i = 0; const body = html.replace(/class="dsub16"/g, () => `class="dsub16" id="sf16_${i++}"`);
    const q = (S.sf16 || '').toLowerCase();
    const chips = list.map((s, k) => `<button class="sfc16${s.left ? '' : ' done'}" data-k="${k}" data-n="${esc(s.name.toLowerCase())}"${q && !s.name.toLowerCase().includes(q) ? ' hidden' : ''} onclick="goSub16(${k})"><b>${esc(nice(s.name))}</b><span>${s.left || 'Done'}</span></button>`).join('');
    return `<div class="dlw16"><nav class="sf16 noprint${q ? ' open' : ''}" aria-label="Suburbs"><label class="sfi16">${ic2('search', 16)}<input type="search" placeholder="Find a suburb" value="${esc(S.sf16 || '')}" oninput="findSub16(this.value)" onkeydown="if(event.key==='Enter'){const b=document.querySelector('.sfc16:not([hidden])');b&&b.click();this.blur()}else if(event.key==='Escape'){this.value='';findSub16('');this.blur()}" autocomplete="off" aria-label="Find a suburb"></label><div class="sfl16">${chips}</div></nav>${body}</div>`; }; })(window.dropListHTML);

  // (7 Dec) the suburb list only shows as a dropdown while you type
  window.findSub16 = function(v){ S.sf16 = v; const q = v.trim().toLowerCase();
    document.querySelector('.sf16')?.classList.toggle('open', !!q);
    document.querySelectorAll('.sfc16').forEach(b => { b.hidden = !!q && !b.dataset.n.includes(q); }); };

  window.goSub16 = function(k){ const el = document.getElementById('sf16_' + k); if (!el) return;
    const inp = document.querySelector('.sfi16 input'); if (inp){ inp.value = ''; inp.blur(); } findSub16('');
    if (el.tagName === 'DETAILS') el.open = true;
    // land just below the finder bar when it sits above the list (phones and small laptops)
    const nav = document.querySelector('.sf16'), r = nav && nav.getBoundingClientRect();
    el.style.scrollMarginTop = (r && r.width > innerWidth * 0.6 ? Math.max(0, r.bottom - (el.closest('#main')?.getBoundingClientRect().top || 0)) + 8 : 12) + 'px';
    lock = performance.now() + 1200;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    mark(k); };

  // highlight the suburb at the top of the screen
  function mark(k){ document.querySelectorAll('.sfc16.on').forEach(b => b.classList.remove('on'));
    const b = document.querySelector(`.sfc16[data-k="${k}"]`); if (!b) return; b.classList.add('on');
    const l = b.parentElement; if (l.scrollWidth > l.clientWidth + 4) l.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' });
    else if (l.scrollHeight > l.clientHeight + 4 && (b.offsetTop < l.scrollTop || b.offsetTop + b.offsetHeight > l.scrollTop + l.clientHeight)) l.scrollTo({ top: b.offsetTop - 40, behavior: 'smooth' }); }
  let t = 0, lock = 0;
  addEventListener('scroll', () => { if (t) return; t = requestAnimationFrame(() => { t = 0;
    const nav = document.querySelector('.sf16'), now = performance.now(); if (!nav) return;
    if (now < lock){ lock = now + 250; return; }  // a jump keeps the suburb you tapped highlighted until the scroll settles
    const nr = nav.getBoundingClientRect(), top = (nr.width > innerWidth * 0.6 ? nr.bottom : 90) + 30;
    let cur = null; document.querySelectorAll('.dsub16[id^="sf16_"]').forEach(s => { if (s.getBoundingClientRect().top <= top) cur = s; });
    const k = cur ? cur.id.slice(5) : 0; if (!document.querySelector(`.sfc16.on[data-k="${k}"]`)) mark(k); }); }, { passive: true, capture: true });

  // HAY-48: the list view uses the whole width (streets flow into columns), so the page is not capped like the map view
  window.drawDrops = (function(o){ return function(...a){ const r = o.apply(this, a); document.getElementById('main')?.classList.toggle('dlist48', S.dview === 'list'); return r; }; })(window.drawDrops);
})();
