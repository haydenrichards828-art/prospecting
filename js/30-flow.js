// Pipeline Flow (preview, 1 Dec). A second way to look at the Pipeline: Board for working on people, Flow for the
// bigger picture. Left to right: where people come from, how many move from Leads to Appraisals to Listings to Sold,
// and where they leave on the way. Each stage bar is the colour of its Board column. Point at anything to trace its
// path; click a stage to see who came in and where they went; click a source to see only its funnel.
// PREVIEW: the numbers are an example. The real version counts Marlowe's leads and pipeline, once "Where from" is
// required and a reason is kept whenever someone leaves.
(function(){
  const SRC = [['cold', 'Cold calls'], ['drop', 'Card drops'], ['db', 'Database'], ['oh', 'Open homes'], ['ref', 'Referrals']];
  const M = { cold: { leads: 220, l2a: 22, dir: 0, cold2: 120, still: 55, else1: 23, a2l: 10, notr: 7, else2: 5, sold: 7, wd: 2, onm: 1 },
    drop: { leads: 60, l2a: 9, dir: 0, cold2: 28, still: 15, else1: 8, a2l: 5, notr: 2, else2: 2, sold: 4, wd: 0, onm: 1 },
    db: { leads: 70, l2a: 14, dir: 0, cold2: 30, still: 20, else1: 6, a2l: 8, notr: 4, else2: 2, sold: 7, wd: 1, onm: 0 },
    oh: { leads: 35, l2a: 9, dir: 6, cold2: 15, still: 8, else1: 3, a2l: 7, notr: 4, else2: 4, sold: 5, wd: 1, onm: 1 },
    ref: { leads: 15, l2a: 6, dir: 4, cold2: 7, still: 2, else1: 0, a2l: 5, notr: 3, else2: 2, sold: 5, wd: 0, onm: 0 } };
  const KIND = { leads: 'stage', appr: 'stage', list: 'stage', sold: 'stage', cold2: 'exit', else1: 'exit', notr: 'exit', else2: 'exit', wd: 'exit', still: 'keep', onm: 'keep' };
  const LAB = { leads: 'Leads', appr: 'Appraisals', list: 'Listings', sold: 'Sold', cold2: 'Went cold', still: 'Still a lead', else1: 'Listed elsewhere', notr: 'Not ready yet', else2: 'Listed elsewhere', wd: 'Withdrawn', onm: 'On market' };
  const COL = { leads: '#2563eb', appr: '#15803d', list: '#0d9488', sold: '#b45309' };
  const LOST = '#e0566b';
  const st = () => (S.fl30 = S.fl30 || { F: 1, SF: 'all', sel: null });
  const r = v => Math.round(v * st().F);

  function model(){ const { SF } = st(), use = SF === 'all' ? SRC.map(s => s[0]) : [SF], E = [];
    const add = (a, b, v) => { if (v > 0){ const x = E.find(e => e.a === a && e.b === b); x ? x.v += v : E.push({ a, b, v }); } };
    SRC.forEach(([s]) => { if (!use.includes(s)) return; const m = M[s];
      add(s, 'leads', r(m.leads)); add(s, 'appr', r(m.dir)); add('leads', 'appr', r(m.l2a)); add('leads', 'cold2', r(m.cold2)); add('leads', 'still', r(m.still)); add('leads', 'else1', r(m.else1));
      add('appr', 'list', r(m.a2l)); add('appr', 'notr', r(m.notr)); add('appr', 'else2', r(m.else2)); add('list', 'sold', r(m.sold)); add('list', 'wd', r(m.wd)); add('list', 'onm', r(m.onm)); });
    const N = {}; SRC.forEach(([s, l]) => N[s] = { id: s, label: l, kind: 'src', n: r(M[s].leads + M[s].dir), off: !use.includes(s) });
    Object.keys(KIND).forEach(id => N[id] = { id, label: LAB[id], kind: KIND[id], n: 0 });
    E.forEach((e, i) => { e.i = i; if (N[e.b].kind !== 'src') N[e.b].n += e.v; });
    const VW = st().vw || 680, sx = (VW - 80) / 600, CY = 124, k = 200 / Math.max(1, N.leads.n), X = { leads: 200 * sx, appr: 334 * sx, list: 468 * sx, sold: VW - 80 }, BW = { leads: 76, appr: 76, list: 76, sold: 80 };
    Object.keys(X).forEach(id => { const n = N[id]; n.w = BW[id]; n.h = Math.max(46, n.n * k); n.x = X[id]; n.y = CY - n.h / 2; });
    const rates = SRC.map(([s]) => { const m = M[s]; return m.sold / Math.max(1, m.leads + m.dir); }), rmax = Math.max(...rates);
    SRC.forEach(([s], i) => { const n = N[s]; n.x = 0; n.w = 156; n.h = 34; n.y = CY - 108 + i * 44; n.rate = rates[i]; n.rmax = rmax; });
    const ex = (VW - 104 - 150) / 426;
    [['cold2', 150, 300], ['still', 150, 344], ['else1', 150 + 142 * ex, 300], ['notr', 150 + 142 * ex, 344], ['else2', 150 + 284 * ex, 300], ['wd', VW - 104, 300], ['onm', VW - 104, 344]].forEach(([id, x, y]) => { const n = N[id]; n.x = x; n.y = y; n.w = id === 'wd' || id === 'onm' ? 104 : 136; n.h = 32; });
    return { N, E }; }

  function svg(G){ const { N, E } = G, sel = st().sel, outs = {}, ins = {};
    E.forEach(e => { (outs[e.a] = outs[e.a] || []).push(e); (ins[e.b] = ins[e.b] || []).push(e); });
    const leak = E.filter(e => N[e.b].kind === 'exit').sort((a, b) => b.v - a.v)[0];
    let s = `<svg viewBox="0 0 ${st().vw || 680} 384" class="fg30" role="img" aria-label="Pipeline flow"><g class="ln30">`;
    E.forEach(e => { const a = N[e.a], b = N[e.b];
      if (b.kind !== 'stage'){ const o = outs[e.a].filter(x => N[x.b].kind !== 'stage'), j = o.indexOf(e), x1 = a.x + a.w / 2 + (j - (o.length - 1) / 2) * 12, y1 = a.y + a.h, x2 = b.x + b.w / 2, y2 = b.y;
        e.d = `M${x1} ${y1} C${x1} ${y1 + 44},${x2} ${y2 - 44},${x2} ${y2}`; e.dash = 1; e.col = b.kind === 'keep' ? '#4b5462' : LOST; }
      else { const fo = outs[e.a].filter(x => N[x.b].kind === 'stage'), fi = ins[e.b], y1 = a.kind === 'stage' ? a.y + a.h * ((fo.indexOf(e) + 1) / (fo.length + 1)) : a.y + a.h / 2, y2 = b.y + b.h * ((fi.indexOf(e) + 1) / (fi.length + 1)), x1 = a.x + a.w, x2 = b.x, dx = Math.max(26, (x2 - x1) / 2);
        e.d = `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; e.col = a.kind === 'src' ? '#4b5462' : '#8b94a1'; e.mx = (x1 + x2) / 2; e.my = (y1 + y2) / 2; }
      s += `<path data-e="${e.i}" d="${e.d}" fill="none" stroke="${e.col}" stroke-width="${e === leak ? 3.5 : 2}" ${e.dash ? 'stroke-dasharray="5 5"' : ''} stroke-linecap="round"/><path data-h="${e.i}" d="${e.d}" fill="none" stroke="transparent" stroke-width="12"/>`; });
    s += '</g><g class="pc30">';
    E.filter(e => N[e.a].kind === 'stage' && N[e.b].kind === 'stage').forEach(e => { const pc = N[e.a].n ? Math.round(e.v / N[e.a].n * 100) : 0;
      s += `<g data-p="${e.i}"><rect x="${e.mx - 17}" y="${e.my - 10}" width="34" height="20" rx="10" fill="#171b21" stroke="#363e4b"/><text x="${e.mx}" y="${e.my + 4}" text-anchor="middle" class="pt30">${pc}%</text></g>`; });
    s += '</g>';
    Object.values(N).forEach(n => { const isSt = n.kind === 'stage', on = sel === n.id, isLeak = leak && n.id === leak.b;
      const fill = isSt ? COL[n.id] : isLeak ? LOST : '#171b21', stroke = on ? '#f2f4f7' : isSt ? COL[n.id] : n.kind === 'exit' ? LOST : '#363e4b';
      s += `<g data-n="${n.id}" tabindex="0" role="button" aria-label="${n.label}, ${n.n} people" class="${n.off ? 'off30' : ''}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${on ? 2 : 1}"/>`;
      if (n.kind === 'src') s += `<text x="${n.x + 10}" y="${n.y + n.h / 2 + 2}" class="bl30">${n.label} <tspan class="bm30">${n.n}</tspan></text><text x="${n.x + n.w - 10}" y="${n.y + n.h / 2 + 2}" text-anchor="end" class="rt30">${Math.round(n.rate * 100)}%</text><rect x="${n.x + 1}" y="${n.y + n.h - 4}" width="${Math.max(2, (n.w - 2) * n.rate / n.rmax)}" height="3" rx="1.5" class="rb30"/>`;
      else s += isSt ? `<text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 - 5}" text-anchor="middle" class="sl30">${n.label}</text><text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + 13}" text-anchor="middle" class="sn30">${n.n}</text>`
        : `<text x="${n.x + 10}" y="${n.y + n.h / 2 + 4}" class="bl30${isLeak ? ' w' : ''}">${n.label}</text><text x="${n.x + n.w - 10}" y="${n.y + n.h / 2 + 4}" text-anchor="end" class="bn30${isLeak ? ' w' : ''}">${n.n}</text>`;
      s += '</g>'; });
    s += `<text x="0" y="${N.cold.y - 10}" class="hd30">Where they came from</text><text x="156" y="${N.cold.y - 10}" text-anchor="end" class="hd30">sold</text>`;
    if (leak){ const b = N[leak.b]; s += `<text x="${b.x}" y="${b.y - 8}" class="lk30">Biggest leak</text>`; }
    return s + '</svg>'; }

  function stats(s){ const m = M[s], ld = r(m.leads + m.dir), sd = r(m.sold); return { ld, ap: r(m.l2a + m.dir), sd, rate: ld ? sd / ld : 0, lost: r(m.else1 + m.else2) }; }

  function page(){ const G = model(), { N, E } = G, o = st(); window.__fl30 = G;
    const all = SRC.map(([s, l]) => ({ s, l, ...stats(s) })), tot = all.reduce((a, x) => ({ ld: a.ld + x.ld, sd: a.sd + x.sd, lost: a.lost + x.lost }), { ld: 0, sd: 0, lost: 0 });
    const best = [...all].sort((a, b) => b.rate - a.rate)[0], most = [...all].sort((a, b) => b.sd - a.sd)[0], leak = E.filter(e => N[e.b].kind === 'exit').sort((a, b) => b.v - a.v)[0];
    const card = (l, v, s, act, tone) => `<button class="ic30 ${tone || ''}" onclick="${act}"><span>${l}</span><b>${v}</b><em>${s}</em></button>`;
    const chips = (items, cur, fn) => `<div class="sg30">${items.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" onclick="${fn}('${v}')">${l}</button>`).join('')}</div>`;
    const rows = [...all].sort((a, b) => b.rate - a.rate), mx = Math.max(...rows.map(x => x.rate), .01);
    const sel = o.sel && N[o.sel], from = sel ? E.filter(e => e.b === o.sel).sort((a, b) => b.v - a.v) : [], to = sel ? E.filter(e => e.a === o.sel).sort((a, b) => b.v - a.v) : [];
    const pc = (v, t) => t ? Math.round(v / t * 100) + '%' : '';
    $('#main').className = 'v2main';
    $('#main').innerHTML = `<div class="fl30">
      ${vsw('fvp30')}<div class="tb30">${chips([[0.09, 'This month'], [1, 'This year'], [2.6, 'All time']], o.F, 'FL30.time')}${o.SF !== 'all' ? `<button class="fx30" onclick="FL30.src('${o.SF}')">${esc(N[o.SF].label)} only ${ic2('x', 14)}</button>` : ''}<span class="ex30">Example numbers</span></div>
      <div class="ins30">${card('Best source', best.l, `${Math.round(best.rate * 100)}% sell`, `FL30.src('${best.s}')`, 'g')}${card('Most sales', most.l, `${most.sd} of ${tot.sd}`, `FL30.src('${most.s}')`)}${leak ? card('Biggest leak', N[leak.b].label, `${Math.round(leak.v / Math.max(1, N[leak.a].n) * 100)}% of ${N[leak.a].label.toLowerCase()}`, `FL30.pick('${leak.b}')`, 'r') : ''}${card('Lost to agents', tot.lost, `${r(SRC.reduce((a, [s]) => a + M[s].else2, 0))} after appraisal`, `FL30.pick('else2')`, 'r')}</div>
      <div class="bd30${sel ? ' pk30' : ''}">
        <section class="gw30">${svg(G)}<div class="tt30" id="tt30" hidden></div></section>
        ${sel ? `<aside class="dt30"><div class="dh30"><b>${esc(sel.label)}</b><span>${sel.n}</span><button class="bx30" onclick="FL30.pick('${o.sel}')" aria-label="Close">${ic2('x', 16)}</button></div>
            ${from.length ? `<div class="dl30">In from</div>${from.map(e => `<div class="dr30"><span>${esc(N[e.a].label)}</span><span>${e.v}<em>${pc(e.v, sel.n)}</em></span></div>`).join('')}` : ''}
            ${to.length ? `<div class="dl30">Out to</div>${to.map(e => `<div class="dr30${N[e.b].kind === 'exit' ? ' lost' : ''}"><span>${esc(N[e.b].label)}</span><span>${e.v}<em>${pc(e.v, sel.n)}</em></span></div>`).join('')}` : ''}
            ${KIND[o.sel] === 'stage' ? `<button class="op30" onclick="${{ leads: "go('leads')", appr: "sideGo('appraisal')", list: "sideGo('listed')", sold: "sideGo('sold')" }[o.sel]}">Open ${esc(sel.label)}${ic2('chev', 14)}</button>` : ''}</aside>` : ''}
      </div></div>`;
    wire(); fitW(); }
  // match the drawing's width to its box (between 680 and 1100 units wide), then redraw once
  function fitW(){ const g = document.querySelector('.gw30'); if (!g) return; const r = g.getBoundingClientRect(); if (!r.width || !r.height) return;
    const vw = Math.round(Math.max(680, Math.min(1100, 384 * r.width / r.height))); const o = st();
    if (Math.abs((o.vw || 680) - vw) > 8){ o.vw = vw; const G = model(); window.__fl30 = G; g.querySelector('svg').outerHTML = svg(G); wire(); } }
  addEventListener('resize', () => { clearTimeout(window.__fw30); window.__fw30 = setTimeout(() => { if (document.querySelector('.fl30')) fitW(); }, 150); });

  function trace(id){ const { E } = window.__fl30, k = new Set(), u = [id], d = [id];
    while (u.length){ const c = u.pop(); E.forEach(e => { if (e.b === c && !k.has(e.i)){ k.add(e.i); u.push(e.a); } }); }
    while (d.length){ const c = d.pop(); E.forEach(e => { if (e.a === c && !k.has(e.i)){ k.add(e.i); d.push(e.b); } }); } return k; }
  function show(k){ const G = window.__fl30, ns = new Set(); G.E.forEach(e => { if (k && k.has(e.i)){ ns.add(e.a); ns.add(e.b); } });
    document.querySelectorAll('.fg30 path[data-e]').forEach(p => p.style.opacity = !k || k.has(+p.dataset.e) ? 1 : .1);
    document.querySelectorAll('.fg30 [data-p]').forEach(p => p.style.opacity = !k || k.has(+p.dataset.p) ? 1 : .15);
    document.querySelectorAll('.fg30 [data-n] rect').forEach(r => r.style.opacity = !k || ns.has(r.parentNode.dataset.n) ? 1 : .3); }
  const idle = () => show(st().sel ? trace(st().sel) : null);
  function tip(ev, t){ const el = $('#tt30'), box = el && el.parentElement.getBoundingClientRect(); if (!el) return; if (!t){ el.hidden = true; return; }
    el.textContent = t; el.hidden = false; el.style.left = Math.min(ev.clientX - box.left + 14, box.width - el.offsetWidth - 8) + 'px'; el.style.top = (ev.clientY - box.top + 14) + 'px'; }
  function wire(){ const G = window.__fl30;
    document.querySelectorAll('.fg30 [data-n]').forEach(g => { const id = g.dataset.n;
      g.onmouseenter = g.onfocus = () => show(trace(id)); g.onmouseleave = g.onblur = () => { idle(); tip(null); };
      g.onmousemove = ev => tip(ev, `${G.N[id].label}: ${G.N[id].n} people`);
      const t = () => G.N[id].kind === 'src' ? FL30.src(id) : FL30.pick(id);
      g.onclick = t; g.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); t(); } }; });
    document.querySelectorAll('.fg30 path[data-h]').forEach(p => { const e = G.E[+p.dataset.h];
      p.onmouseenter = () => show(new Set([e.i]));
      p.onmousemove = ev => tip(ev, `${G.N[e.a].label} to ${G.N[e.b].label}: ${e.v} (${Math.round(e.v / Math.max(1, G.N[e.a].n) * 100)}%)`);
      p.onmouseleave = () => { idle(); tip(null); }; });
    idle(); }

  window.FL30 = { time(f){ st().F = +f; page(); }, src(s){ const o = st(); o.SF = o.SF === s ? 'all' : s; o.sel = null; page(); }, pick(id){ const o = st(); o.sel = o.sel === id ? null : id; page(); } };

  const vsw = cls => { const v = S.pview || 'board'; return `<div class="seg ${cls}" role="tablist" aria-label="Pipeline view"><button role="tab" aria-selected="${v === 'board'}" class="${v === 'board' ? 'on' : ''}" onclick="FL30.view('board')">Board</button><button role="tab" aria-selected="${v === 'flow'}" class="${v === 'flow' ? 'on' : ''}" onclick="FL30.view('flow')">Flow</button></div>`; };
  // Board or Flow, switched from the page header like Map or List on Card drops
  function sw(){ const head = document.querySelector('header.top2'); if (!head) return; head.querySelectorAll('.fv30').forEach(x => x.remove());
    if (S.tab !== 'pipeline' || (S.pst && S.pst !== 'board')) return;
    const v = S.pview || 'board';
    head.querySelector('.tabbtn')?.insertAdjacentHTML('afterend', vsw('fv30'));
    // phone board: the same switch above the columns
    const bp = document.querySelector('#main .bp3'); if (bp && !bp.querySelector('.fvp30')) bp.insertAdjacentHTML('afterbegin', vsw('fvp30')); }
  FL30.view = v => { S.pview = v; board3(true); };
  window.board3 = (function(o){ return async function(...a){ if (S.pview === 'flow' && (!S.pst || S.pst === 'board')){ page(); sw(); return; } const r = await o.apply(this, a); try { sw(); } catch {} return r; }; })(window.board3);
  window.go = (function(o){ return function(...a){ const r = o.apply(this, a); setTimeout(() => { try { sw(); } catch {} }, 0); return r; }; })(window.go);
})();
