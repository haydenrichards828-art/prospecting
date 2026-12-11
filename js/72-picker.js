// One picker for choosing and filtering people (Hayden, 9 Dec, from a stage filter he liked): a small panel under the
// button with a search box, coloured dots, and either a tick (pick one) or switches (pick several).
//  * the lead panel's status chip: pick one
//  (tags on the lead panel are typed with autofill instead, below)
//  * Leads: one Filter button for status, when they want to move and tags, instead of a row of tag buttons
(function(){
  const STC = { 'Lead': '#60a5fa', 'Appraisal Booked': '#f59e0b', 'Appraisal': '#a78bfa', 'Listed': '#22c55e', 'Sold': '#14b8a6',
    'Purchased': '#38bdf8', 'Listed Elsewhere': '#94a3b8', 'Not Ready': '#64748b', 'Do Not Contact': '#ef4444' };
  const TF = [['Now', 'Now'], ['0–1 month', '0–1 month'], ['1–3 months', '1–3 months'], ['3–6 months', '3–6 months'],
    ['6–12 months', '6–12 months'], ['12+ months', '12+ months'], ['Unknown', 'Unknown'], ['', 'Not asked yet']];
  const stLabel = v => (LST2.find(s => s[0] === v) || [0, v])[1];
  window.stDot71 = v => STC[v] || '#94a3b8';

  // ---- the picker ----
  let cur = null;
  function close(){ if (!cur) return; cur.el.remove(); document.removeEventListener('pointerdown', cur.out, true); removeEventListener('keydown', cur.key, true); cur = null; }
  window.close71 = close;
  // o: { sections: [{ label, items: [{ v, label, dot, n }] }], multi, sel: Set (multi) or value (single), search, create, onPick(v), onToggle(v, on), onClear }
  function open(anchor, o){
    // tapping the same button again closes it (HAY-103)
    if (cur && cur.anchor === anchor){ close(); return; }
    close(); const el = document.createElement('div'); el.className = 'pk71'; el.setAttribute('role', 'dialog');
    document.body.append(el); cur = { el, o, anchor, q: '' };
    draw(); place();
    cur.out = e => { if (!el.contains(e.target) && !anchor.contains(e.target)) close(); };
    cur.key = e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); close(); anchor.isConnected && anchor.focus?.(); return; }
      if (e.key === 'Enter' && e.target.classList?.contains('pq71')){ e.preventDefault(); el.querySelector('.pr71')?.click(); } };
    setTimeout(() => { document.addEventListener('pointerdown', cur.out, true); addEventListener('keydown', cur.key, true); }, 0);
    const q = el.querySelector('.pq71'); if (q && matchMedia('(pointer:fine)').matches) q.focus();
  }
  window.pick71 = open;
  function isOn(v){ const o = cur.o; return o.multi ? o.sel.has(v) : o.sel === v; }
  function draw(){
    const { el, o } = cur, q = cur.q.trim().toLowerCase();
    const secs = o.sections.map(s => ({ ...s, items: s.items.filter(i => !q || i.label.toLowerCase().includes(q)) })).filter(s => s.items.length);
    const exact = o.sections.some(s => s.items.some(i => i.label.toLowerCase() === q));
    const head = o.search === false ? '' : `<div class="ph71">${ic2('search', 16)}<input class="pq71" placeholder="${esc(o.placeholder || 'Search')}" value="${esc(cur.q)}" aria-label="Search">${o.multi && o.onClear ? `<button class="pc71" data-a="clear">Clear</button>` : ''}</div>`;
    const row = i => `<button class="pr71${isOn(i.v) ? ' on' : ''}" data-v="${esc(i.v)}" role="${o.multi ? 'switch' : 'option'}" aria-checked="${isOn(i.v)}">
      ${i.icon ? `<span class="pi71">${ic2(i.icon, 16)}</span>` : `${i.dot === false ? '' : `<i class="pd71" style="background:${i.dot || '#94a3b8'}"></i>`}`}<span>${esc(i.label)}</span>${i.n != null ? `<em>${i.n}</em>` : ''}
      ${o.multi ? '<b class="ps71"></b>' : (isOn(i.v) ? ic2('check', 16) : '')}</button>`;
    el.innerHTML = head + `<div class="pl71">${secs.map(s => (s.label ? `<div class="pt71">${esc(s.label)}</div>` : '') + s.items.map(row).join('')).join('')}
      ${o.create && q && !exact ? `<button class="pr71 pn71" data-a="create">${ic2('plus', 16)}<span>Add “${esc(cur.q.trim())}”</span></button>` : ''}
      ${!secs.length && !(o.create && q) ? `<p class="pe71">Nothing matches</p>` : ''}</div>`;
    const qi = el.querySelector('.pq71'); if (qi){ qi.oninput = () => { cur.q = qi.value; const at = qi.selectionStart; draw(); const n = cur.el.querySelector('.pq71'); n.focus(); n.setSelectionRange(at, at); }; }
    el.querySelectorAll('.pr71,.pc71').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'clear'){ o.onClear(); draw(); return; }
      if (a === 'create'){ const v = cur.q.trim(); cur.q = ''; o.create(v); draw(); return; }
      const v = b.dataset.v;
      if (o.multi){ const on = !o.sel.has(v); on ? o.sel.add(v) : o.sel.delete(v); o.onToggle(v, on); draw(); }
      else { close(); o.onPick(v); } });
  }
  function place(){
    const { el, anchor } = cur, r = anchor.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (W < 600){ el.classList.add('bs71'); return; }
    const w = Math.min(cur.o.width || 320, W - 16); el.style.width = w + 'px'; el.classList.toggle('sm71', !!cur.o.small);
    const below = H - r.bottom - 12, above = r.top - 12, up = below < 260 && above > below;
    el.style.left = Math.max(8, Math.min(r.left, W - w - 8)) + 'px';
    if (up){ el.style.bottom = (H - r.top + 6) + 'px'; el.style.maxHeight = above + 'px'; }
    else { el.style.top = (r.bottom + 6) + 'px'; el.style.maxHeight = below + 'px'; }
  }
  addEventListener('resize', close);

  // ---- lead panel: status ----
  window.lmenuGo = (function(o){ return function(k, ...a){
    const chip = document.querySelector('#sheet .st70');
    if (k !== 'status' || !chip || !S.ol) return o.call(this, k, ...a);
    const id = S.ol.id, l = (S.leads || []).find(x => x.id === id); if (!l) return;
    open(chip, { search: false, sel: l.status || 'Lead', sections: [{ items: LST2.map(([v, t]) => ({ v, label: t, dot: STC[v] })) }],
      onPick: v => { if (v === (l.status || 'Lead')) return; lrPick(id, 'status', v); paintChip(); } });
  }; })(window.lmenuGo);
  function paintChip(){ const c = document.querySelector('#sheet .st70'), l = S.ol && (S.leads || []).find(x => x.id === S.ol.id); if (!c || !l) return;
    const v = l.status || 'Lead'; c.querySelector('b').textContent = stLabel(v);
    let d = c.querySelector('.pd71'); if (!d){ c.querySelector('svg')?.remove(); c.insertAdjacentHTML('afterbegin', '<i class="pd71"></i>'); d = c.querySelector('.pd71'); }
    d.style.background = STC[v] || '#94a3b8'; }
  window.openLead = (function(o){ return function(...a){ const r = o.apply(this, a); try { paintChip(); } catch {}
    if (r && typeof r.then === 'function') r.then(() => { try { paintChip(); } catch {} }, () => {}); return r; }; })(window.openLead);

  // ---- lead panel: tags ----
  // + Tag turns into a small box in the row (Hayden, 9 Dec: "autofill instead of dropdown"). Typing fills in the rest of a
  // tag already used on other leads, shown selected so carrying on typing replaces it. Enter or Tab keeps it, Enter on
  // something new makes a new tag, and the box stays open for the next one. Escape or tapping away closes it.
  window.tagAdd23 = function(id){
    const l = (S.leads || []).find(x => x.id === id); if (!l) return;
    const btn = document.querySelector('#sheet .tg23 .ta23'); if (!btn) return;
    const have = () => new Set((l.tags || []).map(t => t.toLowerCase()));
    const known = () => allTags23().map(([t]) => t).filter(t => !have().has(t.toLowerCase()));
    btn.insertAdjacentHTML('afterend', `<input class="tq72" maxlength="30" placeholder="Tag" aria-label="Add a tag" autocomplete="off" autocapitalize="words" enterkeyhint="done">`);
    btn.hidden = true;
    const i = btn.nextElementSibling; i.focus();
    const fit = () => { i.style.width = Math.max(64, Math.min(220, (i.value.length || 3) * 8.5 + 26)) + 'px'; }; fit();
    i.addEventListener('input', e => {
      if (e.inputType && !/^insert/.test(e.inputType)){ fit(); return; }   // deleting never fills back in
      const v = i.value, m = v && known().find(t => t.toLowerCase().startsWith(v.toLowerCase()) && t.length > v.length);
      if (m){ i.value = m; i.setSelectionRange(v.length, m.length); }
      fit(); });
    let busy = false;
    const keep = async () => { const v = i.value.trim().replace(/\s+/g, ' '); if (!v || busy) return false; busy = true;
      const same = allTags23().map(([t]) => t).find(t => t.toLowerCase() === v.toLowerCase()) || v;
      if (!have().has(same.toLowerCase())) await tagSave23(id, [...(l.tags || []), same]);
      return true; };
    const shut = () => { if (!i.isConnected) return; i.remove(); btn.hidden = false; };
    i.addEventListener('keydown', async e => {
      if (e.key === 'Tab' && i.selectionStart !== i.selectionEnd){ e.preventDefault(); i.setSelectionRange(i.value.length, i.value.length); return; }
      if (e.key === 'Enter' || e.key === ','){ e.preventDefault(); if (await keep()) tagAdd23(id); else shut(); }
      if (e.key === 'Backspace' && !i.value && (l.tags || []).length){ e.preventDefault(); /* nothing typed: leave the last tag alone */ } });
    i._shut = shut;
    i.addEventListener('blur', () => setTimeout(async () => { if (!i.isConnected || i.dataset.x) return; await keep(); shut(); }, 150));
  };

  // Escape in the tag box drops what was typed and leaves the lead open (the app's own Escape would save it and close)
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !e.target.classList || !e.target.classList.contains('tq72')) return;
    e.preventDefault(); e.stopImmediatePropagation(); e.target.dataset.x = 1; e.target._shut(); }, true);

  // ---- Leads: one Filter button ----
  S.f71 = S.f71 || { st: new Set(), tf: new Set(), tg: new Set() };
  const F = () => S.f71, nOn = () => F().st.size + F().tf.size + F().tg.size;
  const pass = l => (!F().st.size || F().st.has(l.status || 'Lead')) && (!F().tf.size || F().tf.has(l.timeframe || ''))
    && (!F().tg.size || (l.tags || []).some(t => F().tg.has(t)));
  const leadsView = () => S.tab === 'leads' && S.lview !== 'listings';
  window.drawLeads = (function(o){ return function(...a){
    if (!leadsView()) return o.apply(this, a);
    S.tag23 = null; const all = S.leads || [];
    if (nOn()) S.leads = all.filter(l => l._more || pass(l));
    let r; try { r = o.apply(this, a); } finally { S.leads = all; }
    try { bar(all); } catch (e){ console.error(e); } return r; }; })(window.drawLeads);
  function bar(all){
    document.querySelector('#main .tb23')?.remove(); document.querySelector('#main .fb71')?.remove();
    const list = document.querySelector('#main .ltab3, #main .ltab2, #main .g2'); if (!list) return;
    const sum = [[F().st, stLabel], [F().tf, v => (TF.find(t => t[0] === v) || [0, v])[1]], [F().tg, v => v]]
      .map(([s, f]) => [...s].map(f).join(', ')).filter(Boolean).join(' · ');
    const shown = all.filter(l => !l._more && pass(l)).length;
    list.insertAdjacentHTML('beforebegin', `<div class="fb71"><button class="fp71${nOn() ? ' on' : ''}" onclick="filt71(this)"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filter${nOn() ? `<em>${nOn()}</em>` : ''}</button>
      ${nOn() ? `<span class="fs71">${esc(sum)}</span><span class="fn71">${shown} of ${all.filter(l => !l._more).length}</span><button class="fx71" onclick="S.f71={st:new Set(),tf:new Set(),tg:new Set()};drawLeads()">Clear</button>` : ''}</div>`);
  }
  window.filt71 = function(btn){
    const all = (S.leads || []).filter(l => !l._more), cnt = f => { const m = new Map(); all.forEach(l => [].concat(f(l)).forEach(k => m.set(k, (m.get(k) || 0) + 1))); return m; };
    const cs = cnt(l => l.status || 'Lead'), ct = cnt(l => l.timeframe || ''), cg = cnt(l => l.tags || []);
    const sel = new Set([...[...F().st].map(v => 's:' + v), ...[...F().tf].map(v => 't:' + v), ...[...F().tg].map(v => 'g:' + v)]);
    const sections = [
      { label: 'Status', items: LST2.filter(([v]) => cs.has(v)).map(([v, t]) => ({ v: 's:' + v, label: t, dot: STC[v], n: cs.get(v) })) },
      { label: 'Timeframe', items: TF.filter(([v]) => ct.has(v)).map(([v, t], i) => ({ v: 't:' + v, label: t, dot: ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#94a3b8', '#64748b'][TF.findIndex(x => x[0] === v)], n: ct.get(v) })) },
      { label: 'Tags', items: [...cg.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ v: 'g:' + t, label: t, dot: '#60a5fa', n })) }
    ].filter(s => s.items.length);
    const apply = () => { F().st = new Set([...sel].filter(v => v[0] === 's').map(v => v.slice(2))); F().tf = new Set([...sel].filter(v => v[0] === 't').map(v => v.slice(2)));
      F().tg = new Set([...sel].filter(v => v[0] === 'g').map(v => v.slice(2))); drawLeads();
      const nb = document.querySelector('#main .fp71'); if (cur && nb) cur.anchor = nb; };
    open(btn, { multi: true, sel, sections, placeholder: 'Search status, timing or tags', onToggle: apply, onClear: () => { sel.clear(); apply(); } });
  };
})();
