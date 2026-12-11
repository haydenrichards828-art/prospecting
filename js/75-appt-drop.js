// Appraisal time: a time wheel that drops down under the button (HAY-77, Hayden 9 Dec: "make this a dropdown calendar but
// we also need the time of day"; 11 Dec he picked the iPhone style wheel instead of the calendar, and it works on a computer too).
// It opens under the button that asked for it (Appraisal on the call screen, the Appraisal tile in a lead, Set a time in
// Appraisals) and keeps the screen behind it. On a phone it sits along the bottom.
//  * four wheels: day (Today, Tomorrow, then Sat 12 Dec for 4 months), hour, :00 :15 :30 :45, AM/PM (follows the hour)
//  * spin with a finger, a mouse wheel or a trackpad; click a row to jump to it
//  * one blue button that says what it will book, and No time beside it (books it, time added later)
// Starts on the next calling day at 10am, so booking is still two taps: Appraisal, then Book.
// Keys on a computer: up and down move the day, Enter books, Escape closes.
(function(){
  const ROW = 36, DAYS = 120, MINS = [0, 15, 30, 45];
  const pad = n => String(n).padStart(2, '0');
  const key = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const todayKey = () => sydInput(new Date()).slice(0, 10);
  const addDays = (k, n) => { const [y, m, d] = k.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return key(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); };
  const hl = (h, mi) => (h % 12 || 12) + (mi ? ':' + pad(mi) : '') + (h < 12 ? 'am' : 'pm');
  const dayTxt = k => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }); };

  let cur = null;
  function close(){ if (!cur) return; cur.el.remove(); document.removeEventListener('pointerdown', cur.out, true); removeEventListener('keydown', cur.keys, true); cur = null; }
  window.close74 = close;

  // o: { title, iso (start time, optional), go(iso), skip() (optional: No time yet), label ('Book' or 'Save') }
  function open(anchor, o){
    // tapping the same button again closes it (HAY-103); a wheel that saves on its own saves first
    if (cur && anchor && cur.anchor === anchor){ cur.o.auto ? book() : close(); return; }
    close();
    let k, h = 10, mi = 0;
    if (o.day) k = o.day;
    else if (o.iso){ const s = sydInput(new Date(o.iso)); k = s.slice(0, 10); h = +s.slice(11, 13); mi = +s.slice(14, 16); mi = MINS.includes(mi) ? mi : Math.min(45, Math.round(mi / 15) * 15); }
    if (!k){ const d = nextCallDay(1); k = d.key || addDays(todayKey(), d.k); }
    const t = todayKey(), days = []; for (let i = 0; i < DAYS; i++) days.push(addDays(t, i));
    if (k < t) k = t; if (!days.includes(k)) days.push(k);
    const el = document.createElement('div'); el.className = 'ad74' + (innerWidth < 600 ? ' bs74' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', o.title || 'Appraisal time');
    document.body.append(el);
    cur = { el, o, anchor, days };
    const dayLab = x => x === t ? 'Today' : x === days[1] ? 'Tomorrow' : dayTxt(x).replace(',', '');
    cur.cols = [
      { name: 'Day', items: days.map(x => [x, dayLab(x)]), v: k },
      { name: 'Hour', items: [...Array(24).keys()].map(x => [x, String(x % 12 || 12)]), v: h },   // the whole day in order, so 11 then 12 then 1 turns AM into PM
      { name: 'Minutes', items: MINS.map(x => [x, pad(x)]), v: mi },
      { name: 'AM or PM', items: [['am', 'AM'], ['pm', 'PM']], v: h < 12 ? 'am' : 'pm' }];
    if (o.dateOnly){ cur.cols = cur.cols.slice(0, 1); el.classList.add('do74'); }   // a day only (follow ups)
    draw(); cur.start = o.dateOnly ? cur.cols[0].v : iso(); if (o.auto) el.classList.add('au74'); place();
    cur.out = e => { if (!el.contains(e.target) && !(anchor && anchor.contains(e.target))) o.auto ? book() : close(); };   // auto: no buttons, it saves when you click away
    cur.keys = e => { if (!cur) return; const n = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.key === 'Enter'){ e.preventDefault(); e.stopImmediatePropagation(); book(); return; }
      if (n){ e.preventDefault(); e.stopImmediatePropagation(); const w = e.target.closest && e.target.closest('.wc74'); step(w ? [...el.querySelectorAll('.wc74')].indexOf(w) : 0, n); return; }
      if (e.key !== 'Tab') e.stopImmediatePropagation(); };   // number keys must not log a call result behind it
    setTimeout(() => { if (!cur || cur.el !== el) return; document.addEventListener('pointerdown', cur.out, true); addEventListener('keydown', cur.keys, true); }, 0);
  }
  window.apptDrop74 = open;

  function hour24(){ return cur.cols[1].v; }
  function iso(){ return sydToISO(`${cur.cols[0].v}T${pad(hour24())}:${pad(cur.cols[2].v)}`); }
  function book(){ if (!cur) return; const o = cur.o, v = o.dateOnly ? cur.cols[0].v : iso(), same = o.auto && v === cur.start; close(); if (!same) o.go(v); }
  function label(){ const b = cur.el.querySelector('.go74 span'); if (b) b.textContent = cur.o.dateOnly ? `${cur.o.label || 'Set'} ${dayTxt(cur.cols[0].v)}` : `${cur.o.label || 'Book'} ${dayTxt(cur.cols[0].v)}, ${hl(hour24(), cur.cols[2].v)}`; }

  // move one wheel to row i (smooth when the person asked for it)
  function to(c, i, smooth){ const col = cur.cols[c]; i = Math.max(0, Math.min(col.items.length - 1, i));
    col.el.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'auto' }); pick(c, i); }
  function step(c, n){ const col = cur.cols[c]; to(c, col.items.findIndex(x => x[0] === col.v) + n, true); }
  function pick(c, i){ const col = cur.cols[c], it = col.items[i]; if (!it) return;
    if (col.v !== it[0] || !col.el.querySelector('.on')){ col.el.querySelectorAll('.on').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-selected'); });
      const r = col.el.children[i + 1]; if (r){ r.classList.add('on'); r.setAttribute('aria-selected', 'true'); }
      col.v = it[0];
      const hc = cur.cols[1], ap = cur.cols[3];   // AM or PM follows the hour, and changing it moves the hour 12 either way
      if (c === 1 && ap && ap.el && ap.v !== (hc.v < 12 ? 'am' : 'pm')) to(3, hc.v < 12 ? 0 : 1, false);
      if (c === 3 && hc && hc.el && (hc.v < 12) !== (ap.v === 'am')) to(1, hc.v % 12 + (ap.v === 'pm' ? 12 : 0), false);
      label(); } }

  function draw(){
    const { el, o, cols } = cur;
    el.innerHTML = `<div class="wh74">${cols.map((c, ci) => `<div class="wc74 w${ci}74" role="listbox" aria-label="${c.name}" tabindex="0"><i></i>${c.items.map((x, i) => `<div class="wi74" role="option" data-i="${i}">${esc(x[1])}</div>`).join('')}<i></i></div>`).join('')}</div>
      <div class="ab74">${o.skip ? `<button class="sk74" data-a="skip" aria-label="Book it, no time yet" title="Book it, add the time later">${ic2('skip', 16)}<span>No time</span></button>` : ''}
        <button class="go74" data-a="go">${ic2('check', 18)}<span></span></button></div>`;
    el.querySelectorAll('.wc74').forEach((w, ci) => { const col = cols[ci]; col.el = w;
      to(ci, col.items.findIndex(x => x[0] === col.v), false);
      let tm; w.addEventListener('scroll', () => { pick(ci, Math.round(w.scrollTop / ROW)); clearTimeout(tm); tm = setTimeout(() => pick(ci, Math.round(w.scrollTop / ROW)), 120); }, { passive: true });
      // a mouse wheel notch moves one row; a trackpad moves a row every 40px of swipe
      let acc = 0, lastAt = 0; w.addEventListener('wheel', e => { e.preventDefault(); const now = Date.now();
        if (now - lastAt > 250) acc = 0; lastAt = now;
        if (Math.abs(e.deltaY) >= 50 && e.deltaMode === 0 || e.deltaMode){ step(ci, Math.sign(e.deltaY)); acc = 0; return; }
        acc += e.deltaY; while (Math.abs(acc) >= 40){ step(ci, Math.sign(acc)); acc -= 40 * Math.sign(acc); } }, { passive: false }); });
    label();
    el.onclick = e => { const r = e.target.closest('.wi74'); if (r){ const ci = [...el.querySelectorAll('.wc74')].indexOf(r.parentNode); return to(ci, +r.dataset.i, true); }
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'go') return book();
      if (b.dataset.a === 'skip'){ const f = cur.o.skip, d = cur.cols[0].v; close(); return f(d); } };   // the day picked goes with it (follow ups)
  }

  function place(){
    const { el, anchor } = cur, W = innerWidth, H = innerHeight;
    if (W < 600) return;
    const w = cur.o.dateOnly ? 260 : 336; el.style.width = w + 'px';
    const r = anchor && anchor.isConnected ? anchor.getBoundingClientRect() : null;
    if (!r || !r.width){ el.style.left = Math.round((W - w) / 2) + 'px'; el.style.top = '12vh'; return; }
    const ht = el.offsetHeight, below = H - r.bottom - 8, above = r.top - 8, up = below < ht && above > below;
    el.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, W - w - 8)) + 'px';
    if (up) el.style.top = Math.max(8, r.top - 6 - ht) + 'px';
    else el.style.top = Math.max(8, Math.min(r.bottom + 6, H - ht - 8)) + 'px';
  }
  addEventListener('resize', close);

  const from = sel => { const b = window.event && window.event.target && window.event.target.closest && window.event.target.closest('button,[onclick]');
    if (b && b.isConnected && !b.closest('.ad74')) return b;
    return [...document.querySelectorAll(sel)].find(x => x.offsetParent) || null; };
  const firstOf = s => (s || '').split(/\s*(?:&| and |,)\s*/)[0].split(' ')[0];

  // call screen: Appraisal (5)
  window.apptSheet2 = function(id){ const r = queue().find(x => x.property_id === id) || (S.rows || []).find(x => x.property_id === id) || {};
    const nm = people(r.owner_name)[0] || 'them';
    open(from(`.bar2x button[onclick*="'appraisal'"]`), { title: `Appraisal with ${firstOf(nm) || nm}`, go: v => apptGo2(id, v), skip: () => apptGo2(id, '') }); };
  // lead panel: the Appraisal tile in What we know
  window.apptLead40 = function(id){ const l = (S.leads || []).find(x => x.id === id); if (!l) return;
    open(from(`#ff40 .ft40[onclick*="'ap'"]`), { title: `Appraisal with ${firstName(l.name || '') || 'them'}`, go: v => apptLeadGo40(id, v), skip: () => apptLeadGo40(id, '') }); };
  // Appraisals list: Set a time, or change it
  window.apptEdit2 = function(id){ const x = (S.pipe || []).find(p => p.property_id === id) || {};
    open(from(`.apt4[onclick*="apptEdit2(${id})"]`), { title: 'Appraisal time', iso: x.appt_at, label: 'Save', go: async v => {
      const prev = x.appt_at; x.appt_at = v; viewPipeline(true);
      try { await api('set_appt', { property_id: id, appt_at: v }); toast('Appraisal time saved'); }
      catch (e){ x.appt_at = prev; viewPipeline(true); toast("Couldn't save that. " + e.message); } } }); };
})();
