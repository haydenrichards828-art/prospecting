// Appraisal time: a dropdown calendar instead of a pop up (HAY-77, Hayden 9 Dec: "make this a dropdown calendar but we
// also need the time of day"). It opens under the button that asked for it (Appraisal on the call screen, the Appraisal
// tile in a lead, Set a time in Appraisals) and keeps the screen behind it. On a phone it sits along the bottom.
//  * a month: Monday first, past days off, today in blue, the chosen day filled blue
//  * the hour: 7am to 8pm in one block the same width as the month, and :00 :15 :30 :45 under it
//  * one blue button that says what it will book, and No time yet beside it (books it, time added later)
// Starts on the next calling day at 10am, so booking is still two taps: Appraisal, then Book.
// Keys on a computer: arrows move the day, Enter books, Escape closes.
(function(){
  const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], MINS = [0, 15, 30, 45];
  const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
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
    close();
    let k, h = 10, mi = 0;
    if (o.iso){ const s = sydInput(new Date(o.iso)); k = s.slice(0, 10); h = +s.slice(11, 13); mi = +s.slice(14, 16); if (!MINS.includes(mi)) mi = 0; }
    else { const d = nextCallDay(1); k = d.key || addDays(todayKey(), d.k); }
    if (!HOURS.includes(h)) h = 10;
    const el = document.createElement('div'); el.className = 'ad74' + (innerWidth < 600 ? ' bs74' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', o.title || 'Appraisal time');
    document.body.append(el);
    cur = { el, o, anchor, k, h, mi, view: k.slice(0, 7) };
    draw(); place();
    cur.out = e => { if (!el.contains(e.target) && !(anchor && anchor.contains(e.target))) close(); };
    cur.keys = e => { if (!cur) return; const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.key === 'Enter'){ e.preventDefault(); e.stopImmediatePropagation(); book(); return; }
      if (n){ e.preventDefault(); e.stopImmediatePropagation(); const t = addDays(cur.k, n); if (t >= todayKey()){ cur.k = t; cur.view = t.slice(0, 7); draw(); } return; }
      if (e.key !== 'Tab') e.stopImmediatePropagation(); };   // number keys must not log a call result behind it
    setTimeout(() => { if (!cur || cur.el !== el) return; document.addEventListener('pointerdown', cur.out, true); addEventListener('keydown', cur.keys, true); }, 0);
  }
  window.apptDrop74 = open;

  function iso(){ return sydToISO(`${cur.k}T${pad(cur.h)}:${pad(cur.mi)}`); }
  function book(){ if (!cur) return; const o = cur.o, v = iso(); close(); o.go(v); }

  function draw(){
    const { el, o, k, h, mi, view } = cur, [vy, vm] = view.split('-').map(Number), t = todayKey();
    const first = new Date(Date.UTC(vy, vm - 1, 1)), lead = (first.getUTCDay() + 6) % 7, days = new Date(Date.UTC(vy, vm, 0)).getUTCDate();
    const canBack = view > t.slice(0, 7);
    let cells = ''; for (let i = 0; i < lead; i++) cells += '<i></i>';
    for (let d = 1; d <= days; d++){ const dk = key(vy, vm - 1, d), past = dk < t;
      cells += `<button class="${dk === k ? 'on' : ''}${dk === t ? ' td74' : ''}" data-d="${dk}"${past ? ' disabled' : ''} aria-label="${dayTxt(dk)}"${dk === k ? ' aria-pressed="true"' : ''}>${d}</button>`; }
    const month = first.toLocaleDateString('en-AU', { timeZone: 'UTC', month: 'long', year: 'numeric' });
    el.innerHTML = `<div class="ah74"><button data-m="-1" aria-label="Last month"${canBack ? '' : ' disabled'}>${ic2('back', 18)}</button><b>${month}</b><button data-m="1" aria-label="Next month">${ic2('chev', 18)}</button></div>
      <div class="aw74">${DOW.map(x => `<span>${x}</span>`).join('')}</div>
      <div class="ag74">${cells}</div>
      <div class="at74" role="group" aria-label="Time">${HOURS.map(x => `<button class="${x === h ? 'on' : ''}" data-h="${x}">${hl(x, 0)}</button>`).join('')}</div>
      <div class="am74" role="group" aria-label="Minutes">${MINS.map(x => `<button class="${x === mi ? 'on' : ''}" data-mi="${x}">:${pad(x)}</button>`).join('')}</div>
      <div class="ab74">${o.skip ? `<button class="sk74" data-a="skip" aria-label="Book it, no time yet" title="Book it, add the time later">${ic2('skip', 16)}<span>No time</span></button>` : ''}
        <button class="go74" data-a="go">${ic2('check', 18)}<span>${esc(o.label || 'Book')} ${esc(dayTxt(k))}, ${hl(h, mi)}</span></button></div>`;
    el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.d){ cur.k = b.dataset.d; return draw(); }
      if (b.dataset.m){ const [y, m] = cur.view.split('-').map(Number), n = new Date(Date.UTC(y, m - 1 + +b.dataset.m, 1)); cur.view = `${n.getUTCFullYear()}-${pad(n.getUTCMonth() + 1)}`; return draw(); }
      if (b.dataset.h){ cur.h = +b.dataset.h; return draw(); }
      if (b.dataset.mi){ cur.mi = +b.dataset.mi; return draw(); }
      if (b.dataset.a === 'go') return book();
      if (b.dataset.a === 'skip'){ const f = cur.o.skip; close(); return f(); } };
  }

  function place(){
    const { el, anchor } = cur, W = innerWidth, H = innerHeight;
    if (W < 600) return;
    const w = 336; el.style.width = w + 'px';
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
