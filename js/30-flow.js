// Pipeline Flow (preview, 1 Dec, second pass). A second way to look at the Pipeline: Board for working on people,
// Flow for the bigger picture.
// It follows one group of people, the leads added in the chosen window, through to where they are today, so every
// number on the page is the same people and the rates are honest. Recent leads have not had time to sell, so the
// short window greys out "sold" and leans on "appraised", the early sign.
// Each place people leave is something to do, not just a number: went cold is a call back list, not ready yet is a
// follow up list, listed elsewhere shows which agencies won.
// PREVIEW: the numbers are an example. The real version counts Marlowe's leads and pipeline, once "Where from" is
// required and the agency is kept whenever someone lists elsewhere.
(function(){
  P2.expand = 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7';
  P2.shrink = 'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7';
  P2.minus = P2.minus || 'M5 12h14';
  P2.fit30 = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';

  const SRC = [['cold', 'Cold calls'], ['db', 'Database'], ['drop', 'Card drops'], ['oh', 'Open homes'], ['ref', 'Referrals']];
  const M = { cold: { leads: 220, l2a: 22, dir: 0, cold2: 120, else1: 23, a2l: 10, else2: 5, sold: 7, wd: 2 },
    db: { leads: 70, l2a: 14, dir: 0, cold2: 30, else1: 6, a2l: 8, else2: 2, sold: 7, wd: 1 },
    drop: { leads: 60, l2a: 9, dir: 0, cold2: 28, else1: 8, a2l: 5, else2: 2, sold: 4, wd: 0 },
    oh: { leads: 35, l2a: 9, dir: 6, cold2: 15, else1: 3, a2l: 7, else2: 4, sold: 5, wd: 1 },
    ref: { leads: 15, l2a: 6, dir: 4, cold2: 7, else1: 0, a2l: 5, else2: 2, sold: 5, wd: 0 } };
  // typical days for each step, by source: lead to appraisal, appraisal to listing, listing to sold
  const T = { cold: [44, 21, 33], db: [30, 18, 31], drop: [39, 20, 30], oh: [18, 16, 29], ref: [14, 15, 28] };
  // the window before this one, as a share of each step's rate now
  const PREV = { '3m': [1.12, .94, 1], '12m': [.84, 1.08, .93] };
  const WIN = [['3m', '3 months'], ['12m', '12 months'], ['all', 'All time']];
  // how much of each step a window has had time to reach: [size, to appraisal, to listing, to sold]
  const WF = { '3m': [.27, .7, .5, .3], '12m': [1, 1, 1, 1], all: [2.6, 1.04, 1.08, 1.12] };
  const AG = [['Ray White', .34], ['McGrath', .24], ['LJ Hooker', .18], ['Harcourts', .14], ['Others', .1]];
  const PPL = [['Margaret Hollis', '22 Bulli Rd, Bulli'], ['Dean Kovac', '7 Lawrence Hargrave Dr, Austinmer'], ['Priya Nair', '15 Lachlan St, Thirroul'], ['Tom Brennan', '3 Moore St, Austinmer'], ['Alana Fitch', '41 Phillip St, Thirroul']];
  const KIND = { leads: 'stage', appr: 'stage', list: 'stage', sold: 'stage', cold2: 'exit', else1: 'exit', else2: 'exit', wd: 'exit', still: 'keep', notr: 'keep', onm: 'keep' };
  const LAB = { leads: 'Leads', appr: 'Appraisals', list: 'Listings', sold: 'Sold', cold2: 'Went cold', still: 'Still a lead', else1: 'Listed elsewhere', notr: 'Not ready yet', else2: 'Listed elsewhere', wd: 'Withdrawn', onm: 'On market' };
  const OUT = { leads: ['else1', 'cold2', 'still'], appr: ['else2', 'notr'], list: ['wd', 'onm'] };
  const COL = { leads: '#2563eb', appr: '#15803d', list: '#0d9488', sold: '#b45309' };
  const LOST = '#e0566b', FEW = 30, MINW = 900, MAXW = 1300;
  const st = () => (S.fl30 = S.fl30 || { W: '12m', SF: 'all', sel: null });

  // one source's people in the chosen window, following each step to today
  function counts(s){ const m = M[s], [F, a, b, c] = WF[st().W], R = Math.round;
    const leads = R(m.leads * F), dir = R(m.dir * F * a), l2a = Math.min(leads, R(m.l2a * F * a)), cold2 = R(m.cold2 * F), else1 = R(m.else1 * F), still = Math.max(0, leads - l2a - cold2 - else1);
    const appr = l2a + dir, a2l = Math.min(appr, R(m.a2l * F * a * b)), else2 = Math.min(appr - a2l, R(m.else2 * F * a)), notr = appr - a2l - else2;
    const sold = Math.min(a2l, R(m.sold * F * a * b * c)), wd = Math.min(a2l - sold, R(m.wd * F * a * b)), onm = a2l - sold - wd;
    return { leads, dir, l2a, cold2, else1, still, appr, a2l, else2, notr, sold, wd, onm, n: leads + dir }; }

  const phone = () => innerWidth < 900;

  function model(){ const o = st(), use = o.SF === 'all' ? SRC.map(s => s[0]) : [o.SF], E = [], C = {};
    const add = (a, b, v) => { if (v > 0){ const x = E.find(e => e.a === a && e.b === b); x ? x.v += v : E.push({ a, b, v }); } };
    SRC.forEach(([s]) => { C[s] = counts(s); if (!use.includes(s)) return; const m = C[s];
      add(s, 'leads', m.leads); add(s, 'appr', m.dir); add('leads', 'appr', m.l2a); add('leads', 'cold2', m.cold2); add('leads', 'still', m.still); add('leads', 'else1', m.else1);
      add('appr', 'list', m.a2l); add('appr', 'notr', m.notr); add('appr', 'else2', m.else2); add('list', 'sold', m.sold); add('list', 'wd', m.wd); add('list', 'onm', m.onm); });
    const N = {}; SRC.forEach(([s, l]) => N[s] = { id: s, label: l, kind: 'src', n: C[s].n, ap: C[s].appr / Math.max(1, C[s].n), sd: C[s].sold / Math.max(1, C[s].n), off: !use.includes(s) });
    Object.keys(KIND).forEach(id => N[id] = { id, label: LAB[id], kind: KIND[id], n: 0 });
    E.forEach((e, i) => { e.i = i; if (N[e.b].kind !== 'src') N[e.b].n += e.v; });
    N.leads.n = E.filter(e => e.b === 'leads').reduce((a, e) => a + e.v, 0);
    // the best rate only means something when at least two sources have enough people behind them
    const ok = SRC.filter(([s]) => N[s].n >= FEW).map(([s]) => N[s]);
    if (ok.length > 1){ ok.reduce((a, x) => x.ap > a.ap ? x : a).bestA = 1; ok.reduce((a, x) => x.sd > a.sd ? x : a).bestS = 1; }
    const G = { N, E, C, use, v: phone() };
    (G.v ? tall : wide)(G); return G; }

  // computer: left to right, sources, then the four stages, with the places people leave underneath
  function wide(G){ const { N } = G, o = st(), VW = o.vw || MINW, VH = o.vh || 400;
    // the stages on top, the places people leave underneath; centred when the screen is tall, packed when it is short
    const SW = 236, hdr = 26, exH = 64, LH = Math.max(200, Math.min(360, VH - hdr - 100 - exH)), gx = Math.max(90, Math.min(150, VH - hdr - LH - exH)), y0 = Math.max(0, (VH - hdr - LH - gx - exH) / 2);
    const CY = y0 + hdr + LH / 2, k = LH / Math.max(1, N.leads.n);
    const L = SW + Math.max(86, VW * .1), R = VW - 88, gap = (R - L) / 3;
    ['leads', 'appr', 'list', 'sold'].forEach((id, i) => { const n = N[id]; n.w = 88; n.h = Math.max(50, n.n * k); n.x = L + gap * i; n.y = CY - n.h / 2; });
    const rh = 32, rg = Math.min(18, Math.max(8, (LH - 5 * rh) / 4)), sy = Math.max(28, CY - (5 * rh + 4 * rg) / 2);
    SRC.forEach(([s], i) => { const n = N[s]; n.x = 0; n.w = SW; n.h = rh; n.y = sy + i * (rh + rg); });
    const ew = 144, r1 = y0 + hdr + LH + gx, r2 = r1 + 36, at = (id, x, y) => { const n = N[id]; n.x = x; n.y = y; n.w = ew; n.h = 28; };
    const cx = id => N[id].x + N[id].w / 2;
    at('cold2', cx('leads') - ew + 10, r1); at('else1', cx('leads') - 2 * ew, r1); at('still', cx('leads') - 10, r2);
    at('else2', cx('appr') - ew + 10, r1); at('notr', cx('appr') - 10, r2);
    at('wd', cx('list') - ew + 10, r1); at('onm', cx('list') - 10, r2);
    G.VW = VW; G.VH = VH; G.SW = SW; }

  // phone: top to bottom, the sources as a short table, then the stages with the places people leave on the right
  function tall(G){ const { N } = G, o = st(), VW = o.vw || 358, SW = VW, rh = 30;
    SRC.forEach(([s], i) => { const n = N[s]; n.x = 0; n.w = SW; n.h = rh; n.y = 22 + i * (rh + 4); });
    const sw = Math.min(150, Math.round(VW * .42)), ew = Math.min(156, Math.round(VW * .45)); let y = 22 + 5 * (rh + 4) + 22;
    ['leads', 'appr', 'list', 'sold'].forEach(id => { const n = N[id]; n.x = 0; n.w = sw; n.h = 38; n.y = y;
      const outs = OUT[id] || []; outs.forEach((x, j) => { const e = N[x]; e.x = VW - ew; e.w = ew; e.h = 28; e.y = y + j * 33; });
      y = Math.max(y + 38, y + outs.length * 33 - 5) + (id === 'leads' ? 32 : 30); });
    G.VW = VW; G.VH = N.sold.y + 38 + 2; G.SW = SW; }

  const pct = (v, t) => t ? Math.round(v / t * 100) : 0;
  const wk = d => d < 14 ? `${d} days` : `${Math.round(d / 7)} wks`;
  // typical days for a step across the sources in view, weighted by how many made that step
  function days(G, step){ let a = 0, b = 0; G.use.forEach(s => { const c = G.C[s], w = [c.appr, c.a2l, c.sold][step]; a += T[s][step] * w; b += w; }); return b ? Math.round(a / b) : 0; }

  function svg(G){ const { N, E, VW, VH, SW, v } = G, o = st(), sel = o.sel, outs = {}, ins = {};
    E.forEach(e => { (outs[e.a] = outs[e.a] || []).push(e); (ins[e.b] = ins[e.b] || []).push(e); });
    const leak = E.filter(e => N[e.b].kind === 'exit').sort((a, b) => b.v - a.v)[0], early = o.W === '3m';
    let s = `<svg viewBox="0 0 ${VW} ${VH}" ${v ? `height="${VH}"` : ''} class="fg30" role="img" aria-label="Pipeline flow"><g class="ln30">`;
    E.forEach(e => { const a = N[e.a], b = N[e.b]; if (v && a.kind === 'src') return;
      if (b.kind !== 'stage'){ const o2 = outs[e.a].filter(x => N[x.b].kind !== 'stage'), j = o2.indexOf(e);
        if (v){ const x1 = a.x + a.w, y1 = a.y + a.h / 2 + (j - (o2.length - 1) / 2) * 6, x2 = b.x, y2 = b.y + b.h / 2, dx = (x2 - x1) / 2;
          e.d = `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; }
        else { const x1 = a.x + a.w / 2 + (j - (o2.length - 1) / 2) * 14, y1 = a.y + a.h, x2 = b.x + b.w / 2, y2 = b.y, dy = Math.max(24, (y2 - y1) / 2);
          e.d = `M${x1} ${y1} C${x1} ${y1 + dy},${x2} ${y2 - dy},${x2} ${y2}`; }
        e.dash = 1; e.col = b.kind === 'keep' ? '#4b5462' : LOST; }
      else if (v){ const x = a.x + a.w / 2, y1 = a.y + a.h, y2 = b.y; e.d = `M${x} ${y1} L${x} ${y2}`; e.col = '#8b94a1'; e.mx = x; e.my = (y1 + y2) / 2; }
      else { const fo = outs[e.a].filter(x => N[x.b].kind === 'stage'), fi = ins[e.b], y1 = a.kind === 'stage' ? a.y + a.h * ((fo.indexOf(e) + 1) / (fo.length + 1)) : a.y + a.h / 2, y2 = b.y + b.h * ((fi.indexOf(e) + 1) / (fi.length + 1)), x1 = a.x + a.w, x2 = b.x, dx = Math.max(26, (x2 - x1) / 2);
        e.d = `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`; e.col = a.kind === 'src' ? '#3b424d' : '#8b94a1'; e.mx = (x1 + x2) / 2; e.my = (y1 + y2) / 2; }
      s += `<path data-e="${e.i}" d="${e.d}" fill="none" stroke="${e.col}" stroke-width="${e === leak ? 3.5 : 2}" ${e.dash ? 'stroke-dasharray="5 5"' : ''} stroke-linecap="round"/><path data-h="${e.i}" d="${e.d}" fill="none" stroke="transparent" stroke-width="12"/>`; });
    s += '</g><g class="pc30">';
    E.filter(e => N[e.a].kind === 'stage' && N[e.b].kind === 'stage').forEach(e => { const step = { leads: 0, appr: 1, list: 2 }[e.a], d = days(G, step);
      s += `<g data-p="${e.i}"><rect x="${e.mx - 19}" y="${e.my - 10}" width="38" height="20" rx="10" fill="#171b21" stroke="#363e4b"/><text x="${e.mx}" y="${e.my + 4}" text-anchor="middle" class="pt30">${pct(e.v, N[e.a].n)}%</text>`
        + (d ? (v ? `<text x="${e.mx + 28}" y="${e.my + 4}" class="tm30">${wk(d)}</text>` : `<text x="${e.mx}" y="${e.my + 26}" text-anchor="middle" class="tm30">${wk(d)}</text>`) : '') + '</g>'; });
    s += '</g>';
    Object.values(N).forEach(n => { const isSt = n.kind === 'stage', on = sel === n.id, isLeak = leak && n.id === leak.b;
      const fill = isSt ? COL[n.id] : isLeak ? LOST : '#14181e', stroke = on ? '#f2f4f7' : isSt ? COL[n.id] : n.kind === 'exit' ? LOST : n.kind === 'src' && o.SF === n.id ? '#5b8def' : '#2c333d';
      const lab = n.kind === 'src' ? `${n.label}, ${n.n} leads, ${pct(n.ap * n.n, n.n)}% appraised, ${pct(n.sd * n.n, n.n)}% sold` : `${n.label}, ${n.n} people`;
      s += `<g data-n="${n.id}" tabindex="0" role="button" aria-label="${lab}" class="${n.off ? 'off30' : ''}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${on ? 2 : 1}"/>`;
      if (n.kind === 'src'){ const few = n.n < FEW, ty = n.y + n.h / 2 + 4;
        s += `<text x="${n.x + 10}" y="${ty}" class="bl30">${n.label} <tspan class="bm30">${n.n}</tspan></text>`
          + `<text x="${n.x + n.w - 62}" y="${ty}" text-anchor="end" class="rt30${few ? ' few' : n.bestA ? ' best' : ''}">${pct(n.ap * n.n, n.n)}%</text>`
          + `<text x="${n.x + n.w - 10}" y="${ty}" text-anchor="end" class="rt30${few || early ? ' few' : n.bestS ? ' best' : ''}">${pct(n.sd * n.n, n.n)}%</text>`; }
      else if (isSt) s += v ? `<text x="${n.x + 10}" y="${n.y + 24}" class="sl30">${n.label}</text><text x="${n.x + n.w - 10}" y="${n.y + 24}" text-anchor="end" class="sn30">${n.n}</text>`
        : `<text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 - 5}" text-anchor="middle" class="sl30">${n.label}</text><text x="${n.x + n.w / 2}" y="${n.y + n.h / 2 + 13}" text-anchor="middle" class="sn30">${n.n}</text>`;
      else s += `<text x="${n.x + 10}" y="${n.y + n.h / 2 + 4}" class="bl30${isLeak ? ' w' : ''}">${n.label}</text><text x="${n.x + n.w - 10}" y="${n.y + n.h / 2 + 4}" text-anchor="end" class="bn30${isLeak ? ' w' : ''}">${n.n}</text>`;
      s += '</g>'; });
    const hy = N[SRC[0][0]].y - 9;
    if (o.SF !== 'all') s += `<text x="0" y="${hy}" class="sa30" data-all="1">Show all</text>`;
    s += `<text x="${SW - 62}" y="${hy}" text-anchor="end" class="hd30">appraised</text><text x="${SW - 10}" y="${hy}" text-anchor="end" class="hd30${early ? ' few' : ''}" data-soon="1">sold</text>`;
    if (!v) s += `<text x="${VW}" y="${hy}" text-anchor="end" class="ex30">Example numbers</text>`;
    return s + '</svg>'; }

  // what shows when someone picks a stage or a place people leave
  function detail(id){ const G = window.__fl30, { N, E } = G, n = N[id], k = KIND[id], o = st();
    const row = (l, val, sub, cls) => `<div class="dr30${cls ? ' ' + cls : ''}"><span>${esc(l)}</span><span>${val}${sub != null ? `<em>${sub}</em>` : ''}</span></div>`;
    const btn = (l, act, main) => `<button class="${main ? 'pr30' : 'op30'}" onclick="${act}">${l}${main ? '' : ic2('chev', 14)}</button>`;
    const preview = t => `toast2('Preview: ${t}')`;
    let h = '';
    // a stage reads as one answer first (how many moved on, against before, how long it takes), then a single bar of
    // where everyone went, then where they came from in one line
    if (k === 'stage'){ const step = { leads: 0, appr: 1, list: 2 }[id], to = E.filter(e => e.a === id), from = E.filter(e => e.b === id).sort((a, b) => b.v - a.v), nx = to.find(e => KIND[e.b] === 'stage');
      const wks = d => d < 14 ? `${d} days` : `${Math.round(d / 7)} weeks`;
      if (nx){ const is = pct(nx.v, n.n), was = PREV[o.W] ? Math.round(nx.v / Math.max(1, n.n) * PREV[o.W][step] * 100) : null;
        h += `<div class="hl30"><b>${is}%</b><span>${{ leads: 'booked an appraisal', appr: 'became listings', list: 'sold' }[id]}</span></div>`
          + `<div class="hs30">${was != null && was !== is ? `<span class="${is > was ? 'up' : 'dn'}">${is > was ? 'Up' : 'Down'} from ${was}%</span>` : ''}<span>${ic2('clock', 13)}${wks(days(G, step))}</span></div>`; }
      else if (id === 'sold') h += `<div class="hl30"><b>${n.n}</b><span>sold</span></div><div class="hs30"><span>${ic2('clock', 13)}${Math.round((days(G, 0) + days(G, 1) + days(G, 2)) / 30)} months from first lead</span></div>`;
      if (to.length){ const rank = e => ({ stage: 0, keep: 1, exit: 2 })[KIND[e.b]], ord = [...to].sort((a, b) => rank(a) - rank(b) || b.v - a.v); let ex = 0;
        const col = e => KIND[e.b] === 'stage' ? COL[e.b] : KIND[e.b] === 'keep' ? '#4b5462' : ex++ ? '#9c3646' : LOST, cs = ord.map(col);
        h += `<div class="sb30" aria-hidden="true">${ord.map((e, i) => `<i style="flex:${e.v};background:${cs[i]}"></i>`).join('')}</div>`
          + `<div class="lg30">${ord.map((e, i) => `<div><i style="background:${cs[i]}"></i><span>${esc(N[e.b].label)}</span><b>${e.v}</b></div>`).join('')}</div>`; }
      if (from.length > 1 && id !== 'leads') h += `<p class="cf30">From ${from.map(e => `${N[e.a].label.toLowerCase()} ${e.v}`).join(', ')}</p>`;
      h += btn(`Open ${n.label}`, { leads: "go('leads')", appr: "sideGo('appraisal')", list: "sideGo('listed')", sold: "sideGo('sold')" }[id]); }
    else if (id === 'else1' || id === 'else2'){
      h += `<p class="ds30">${id === 'else1' ? 'Before appraisal' : 'After appraisal'}</p>`;
      let left = n.n; h += AG.map(([a, f], i) => { const c = i === AG.length - 1 ? left : Math.min(left, Math.round(n.n * f)); left -= c; return c ? `<div class="ag30"><span>${a}</span><i><b style="width:${pct(c, n.n)}%"></b></i><span>${c}</span></div>` : ''; }).join(''); }
    else if (id === 'cold2' || id === 'notr' || id === 'wd'){
      const P = { cold2: ['', `Call back all ${n.n}`, i => `${7 + i * 2} mo`], notr: ['', `Follow up all ${n.n}`, i => ['Jan', 'Feb', 'Mar', 'Apr', 'May'][i]], wd: ['', `Call all ${n.n}`, i => `${12 + i * 9} days`] }[id];
      h += PPL.slice(0, Math.min(5, n.n)).map(([nm, ad], i) => `<div class="pp30"><span><b>${nm}</b><em>${ad}</em></span><span>${P[2](i)}</span></div>`).join('')
        + (n.n > 5 ? `<div class="mo30">and ${n.n - 5} more</div>` : '') + btn(P[1], preview('this makes a call list of these people'), 1); }
    else { h += btn(id === 'still' ? 'Open Leads' : 'Open Listings', id === 'still' ? "go('leads')" : "sideGo('listed')"); }
    return h; }

  function page(){ const o = st(); if (o.sel && !KIND[o.sel]) o.sel = null; o.z = null;
    const fs = document.body.classList.contains('fs30');
    $('#main').className = 'v2main';
    $('#main').innerHTML = `<div class="fl30">
      ${fs ? '' : vsw('fvp30')}<div class="tb30"><div class="sg30" role="tablist" aria-label="Leads added in the last">${WIN.map(([w, l]) => `<button role="tab" aria-selected="${o.W === w}" class="${o.W === w ? 'on' : ''}" title="${w === 'all' ? 'Every lead, followed to today' : `Leads added in the last ${l}, followed to today`}" onclick="FL30.win('${w}')">${l}</button>`).join('')}</div>
        <div class="sg30 vt30" role="tablist" aria-label="View"><button role="tab" aria-selected="${o.vt !== 'table'}" class="${o.vt !== 'table' ? 'on' : ''}" onclick="FL30.vt('graph')">Graph</button><button role="tab" aria-selected="${o.vt === 'table'}" class="${o.vt === 'table' ? 'on' : ''}" onclick="FL30.vt('table')">Losses</button></div>
        <div class="acs30" id="acs30"></div>
        <button class="fs30b" onclick="FL30.fs()" aria-label="${fs ? 'Leave full screen' : 'Full screen'}" title="${fs ? 'Leave full screen' : 'Full screen'}">${ic2(fs ? 'shrink' : 'expand', 18)}</button></div>
      <div class="bd30"><section class="gw30"><div class="tt30" id="tt30" hidden></div></section><aside class="dt30" id="dt30" hidden></aside></div></div>`;
    draw();
    // redraw whenever the box changes size: the header switch, the side panel, full screen or the window
    const g = document.querySelector('.gw30'); if (window.ResizeObserver && g){ let lw = 0, lh = 0;
      new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; if (Math.abs(w - lw) < 3 && (phone() || Math.abs(h - lh) < 3)) return; lw = w; lh = h; if (g.isConnected) draw(); }).observe(g); } }

  // draw the graph for the box it sits in, then the side panel and the to do buttons
  function draw(){ const g = document.querySelector('.gw30'); if (!g) return; const o = st(), aside = $('#dt30');
    const ph = phone(), sel = o.sel && !ph;
    aside.hidden = !sel; document.querySelector('.bd30').classList.toggle('pk30', !!sel);
    const r = g.getBoundingClientRect(), sc = r.width < MINW ? MINW / Math.max(1, r.width) : r.width > MAXW ? MAXW / r.width : 1;
    const pw = o.vw, phh = o.vh;
    o.vw = ph ? Math.max(320, Math.round(r.width)) : Math.round(r.width * sc); o.vh = Math.max(360, Math.round(r.height * sc));
    // a new size starts from the whole drawing again, so nothing is left cut off at an edge
    if (pw !== o.vw || phh !== o.vh) o.z = null;
    const G = model(); window.__fl30 = G;
    g.querySelector('svg')?.remove(); g.querySelector('.ls30')?.remove();
    if (o.vt === 'table'){ g.querySelector('.zc30')?.remove(); g.insertAdjacentHTML('afterbegin', table(G)); }
    else { g.insertAdjacentHTML('afterbegin', svg(G)); zoom(g, G); }
    if (sel){ const n = G.N[o.sel]; aside.innerHTML = `<div class="dh30"><b>${esc(n.label)}</b><span>${n.n}</span><button class="bx30" onclick="FL30.pick('${o.sel}')" aria-label="Close">${ic2('x', 16)}</button></div>${detail(o.sel)}`; }
    const N = G.N, ac = (id, icon, t, tt) => N[id].n ? `<button class="ac30${o.sel === id ? ' on' : ''}" title="${tt}" onclick="FL30.pick('${id}')">${ic2(icon, 15)}<span>${t}</span></button>` : '';
    $('#acs30').innerHTML = ac('cold2', 'phone', `<b>${N.cold2.n}</b> went cold`, 'Call them back') + ac('notr', 'clock', `<b>${N.notr.n}</b> not ready yet`, 'Follow them up') + ac('else2', 'flag', `<b>${N.else2.n}</b> lost after appraisal`, 'See who won them');
    if (o.vt !== 'table') wire(); }

  // the losses table: one row per source, where its people were lost. A cell turns red when that source loses
  // clearly more people at that step than the sources overall do (a fifth more, and at least 30 leads behind it)
  function table(G){ const o = st(), cols = [['cold2', 'Went cold'], ['else1', 'Listed elsewhere'], ['else2', 'Lost after appraisal'], ['wd', 'Withdrawn']];
    const cell = (v, n) => `<span class="c"><b>${v}</b><em>${pct(v, n)}%</em></span>`;
    const tot = { n: 0, sold: 0 }; cols.forEach(([k]) => tot[k] = 0);
    SRC.forEach(([s]) => { const c = G.C[s]; tot.n += c.n; tot.sold += c.sold; cols.forEach(([k]) => tot[k] += c[k]); });
    const rows = SRC.map(([s, l]) => { const c = G.C[s], few = c.n < FEW, bad = k => !few && c[k] >= 2 && c[k] / c.n > 1.2 * tot[k] / Math.max(1, tot.n);
      return `<tr class="${o.SF === s ? 'on' : ''}${few ? ' few' : ''}"><th><button onclick="FL30.src('${s}')">${l}</button></th><td class="n">${c.n}</td>`
        + cols.map(([k]) => `<td class="${bad(k) ? 'big' : ''}"><button onclick="FL30.cell('${s}','${k}')" ${c[k] ? '' : 'disabled'}>${cell(c[k], c.n)}</button></td>`).join('')
        + `<td class="sd">${cell(c.sold, c.n)}</td></tr>`; }).join('');
    return `<div class="ls30"><table><thead><tr><th>Where from</th><th class="n">Leads</th>${cols.map(([, l]) => `<th>${l}</th>`).join('')}<th>Sold</th></tr></thead><tbody>${rows}</tbody>`
      + `<tfoot><tr><th>All</th><td class="n">${tot.n}</td>${cols.map(([k]) => `<td>${cell(tot[k], tot.n)}</td>`).join('')}<td class="sd">${cell(tot.sold, tot.n)}</td></tr></tfoot></table></div>`; }

  function trace(id){ const { E } = window.__fl30, k = new Set(), u = [id], d = [id];
    while (u.length){ const c = u.pop(); E.forEach(e => { if (e.b === c && !k.has(e.i)){ k.add(e.i); u.push(e.a); } }); }
    while (d.length){ const c = d.pop(); E.forEach(e => { if (e.a === c && !k.has(e.i)){ k.add(e.i); d.push(e.b); } }); } return k; }
  function show(k){ const G = window.__fl30, ns = new Set(); G.E.forEach(e => { if (k && k.has(e.i)){ ns.add(e.a); ns.add(e.b); } });
    document.querySelectorAll('.fg30 path[data-e]').forEach(p => p.style.opacity = !k || k.has(+p.dataset.e) ? 1 : .1);
    document.querySelectorAll('.fg30 [data-p]').forEach(p => p.style.opacity = !k || k.has(+p.dataset.p) ? 1 : .15);
    document.querySelectorAll('.fg30 [data-n] rect').forEach(r => r.style.opacity = !k || ns.has(r.parentNode.dataset.n) ? 1 : .3); }
  const idle = () => show(st().sel && !phone() ? trace(st().sel) : null);
  function tip(ev, t){ const el = $('#tt30'), box = el && el.parentElement.getBoundingClientRect(); if (!el) return; if (!t || phone()){ el.hidden = true; return; }
    el.textContent = t; el.hidden = false; el.style.left = Math.max(4, Math.min(ev.clientX - box.left + 14, box.width - el.offsetWidth - 8)) + 'px'; el.style.top = (ev.clientY - box.top + 14) + 'px'; }
  // zoom and move: scroll or pinch to zoom where you point, drag the empty space to move, buttons in the corner
  function zoom(g, G){ const o = st(), z = o.z = o.z || { k: 1, x: 0, y: 0 }, el = g.querySelector('.fg30');
    // zoom from half size to four times; move freely, but never so far that the drawing leaves the screen
    const M = 14, put = () => { z.k = Math.min(4, Math.max(.5, z.k)); const w = (G.VW + 2 * M) / z.k, h = (G.VH + 2 * M) / z.k;
      z.x = Math.min(G.VW - w * .25, Math.max(-(w * .75), z.x)); z.y = Math.min(G.VH - h * .25, Math.max(-(h * .75), z.y));
      el.setAttribute('viewBox', `${z.x - M} ${z.y - M} ${w} ${h}`); g.classList.add('zm30'); const r = g.querySelector('.zr30'); if (r) r.disabled = Math.abs(z.k - 1) < .01 && !z.x && !z.y; };
    const pt = (cx, cy) => { const b = el.getBoundingClientRect(), W = (G.VW + 2 * M) / z.k, H = (G.VH + 2 * M) / z.k, s = Math.min(b.width / W, b.height / H), ox = (b.width - W * s) / 2, oy = (b.height - H * s) / 2; return [z.x - M + (cx - b.left - ox) / s, z.y - M + (cy - b.top - oy) / s, s]; };
    const at = (k, cx, cy) => { const [px, py] = pt(cx, cy); const k0 = z.k; z.k = Math.min(4, Math.max(.5, k)); z.x = px - (px - (z.x - M)) * k0 / z.k + M; z.y = py - (py - (z.y - M)) * k0 / z.k + M; put(); };
    el.addEventListener('wheel', ev => { ev.preventDefault(); at(z.k * Math.exp(-ev.deltaY * .0008), ev.clientX, ev.clientY); }, { passive: false });
    const ps = new Map(); let drag = null, moved = false, pinch = null;
    el.addEventListener('pointerdown', ev => { ps.set(ev.pointerId, [ev.clientX, ev.clientY]); moved = false;
      if (ps.size === 2){ const [a, b] = [...ps.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: z.k }; drag = null; return; }
      drag = { cx: ev.clientX, cy: ev.clientY, x: z.x, y: z.y }; });
    el.addEventListener('pointermove', ev => { if (!ps.has(ev.pointerId)) return; ps.set(ev.pointerId, [ev.clientX, ev.clientY]);
      if (pinch && ps.size === 2){ const [a, b] = [...ps.values()]; moved = true; at(pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
      if (!drag) return; const dx = ev.clientX - drag.cx, dy = ev.clientY - drag.cy; if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved){ moved = true; try { el.setPointerCapture(ev.pointerId); } catch {} }
      const s = pt(0, 0)[2]; z.x = drag.x - dx / s; z.y = drag.y - dy / s; put(); });
    const up = ev => { ps.delete(ev.pointerId); if (ps.size < 2) pinch = null; if (!ps.size) drag = null; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    // a drag that moved is not a click on whatever it started on
    el.addEventListener('click', ev => { if (moved){ ev.stopPropagation(); ev.preventDefault(); moved = false; } }, true);
    if (!g.querySelector('.zc30')) g.insertAdjacentHTML('beforeend', `<div class="zc30"><button aria-label="Zoom in" onclick="FL30.zoom(1.4)">${ic2('plus', 16)}</button><button aria-label="Zoom out" onclick="FL30.zoom(1 / 1.4)">${ic2('minus', 16)}</button><button class="zr30" aria-label="Fit to screen" title="Fit to screen" onclick="FL30.zoom(0)">${ic2('fit30', 15)}</button></div>`);
    FL30.zoom = f => { const b = el.getBoundingClientRect(); if (!f){ z.k = 1; z.x = z.y = 0; put(); } else at(z.k * f, b.left + b.width / 2, b.top + b.height / 2); };
    put(); }

  function wire(){ const G = window.__fl30, early = st().W === '3m';
    document.querySelectorAll('.fg30 [data-n]').forEach(g => { const id = g.dataset.n, n = G.N[id];
      g.onmouseenter = g.onfocus = () => show(trace(id)); g.onmouseleave = g.onblur = () => { idle(); tip(null); };
      g.onmousemove = ev => tip(ev, n.kind === 'src' ? (n.n < FEW ? `Only ${n.n} leads, too few to compare yet` : `${n.label}: ${Math.round(n.ap * n.n)} appraised, ${Math.round(n.sd * n.n)} sold of ${n.n}`) : `${n.label}: ${n.n} people`);
      const t = () => n.kind === 'src' ? FL30.src(id) : FL30.pick(id);
      g.onclick = t; g.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); t(); } }; });
    document.querySelectorAll('.fg30 path[data-h]').forEach(p => { const e = G.E[+p.dataset.h];
      p.onmouseenter = () => show(new Set([e.i]));
      p.onmousemove = ev => tip(ev, `${G.N[e.a].label} to ${G.N[e.b].label}: ${e.v} (${pct(e.v, G.N[e.a].n)}%)`);
      p.onmouseleave = () => { idle(); tip(null); }; });
    const all = document.querySelector('.fg30 [data-all]'); if (all) all.onclick = () => FL30.src(st().SF);
    const soon = document.querySelector('.fg30 [data-soon]'); if (soon && early){ soon.onmousemove = ev => tip(ev, 'Too soon to judge sales. Most sell 3 to 12 months after the first call'); soon.onmouseleave = () => tip(null); }
    idle(); }

  function fsOff(){ document.body.classList.remove('fs30'); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch {} }
  window.FL30 = { vt(v){ st().vt = v; page(); }, cell(s, k){ const o = st(); o.SF = s; o.sel = null; FL30.pick(k); },
    win(w){ st().W = w; draw(); document.querySelectorAll('.sg30 button').forEach((b, i) => { const on = WIN[i][0] === w; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); },
    src(s){ const o = st(); o.SF = o.SF === s ? 'all' : s; draw(); },
    pick(id){ const o = st(); o.sel = o.sel === id ? null : id;
      if (phone() && o.sel){ const n = window.__fl30.N[id]; openSheet2(`${esc(n.label)} <span class="shn30">${n.n}</span>`, `<div class="sh30">${detail(id)}</div>`); o.sel = null; return; }
      draw(); },
    fs(){ const on = !document.body.classList.contains('fs30');
      if (on){ document.body.classList.add('fs30'); try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); r && r.catch(() => {}); } catch {} }
      else fsOff();
      page(); } };
  addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('fs30')){ document.body.classList.remove('fs30'); if (document.querySelector('.fl30')) page(); } });
  addEventListener('keydown', ev => { if (ev.key !== 'Escape' || !document.querySelector('.fl30') || $('#ov').classList.contains('show')) return;
    if (st().sel){ FL30.pick(st().sel); return; } if (document.body.classList.contains('fs30')){ fsOff(); page(); } });

  // Flow only shows in the demo until it can count real leads: made up numbers have no place in the live app
  const live = () => S.token !== 'demo';
  const vsw = cls => { if (live()) return ''; const v = S.pview || 'board'; return `<div class="seg ${cls}" role="tablist" aria-label="Pipeline view"><button role="tab" aria-selected="${v === 'board'}" class="${v === 'board' ? 'on' : ''}" onclick="FL30.view('board')">Board</button><button role="tab" aria-selected="${v === 'flow'}" class="${v === 'flow' ? 'on' : ''}" onclick="FL30.view('flow')">Flow</button></div>`; };
  // Board or Flow, switched from the page header like Map or List on Card drops
  function sw(){ const head = document.querySelector('header.top2'); if (!head) return; head.querySelectorAll('.fv30').forEach(x => x.remove());
    if (S.tab !== 'pipeline' || S.pst !== 'board') return;
    head.querySelector('.tabbtn')?.insertAdjacentHTML('afterend', vsw('fv30'));
    // phone board: the same switch above the columns
    const bp = document.querySelector('#main .bp3'); if (bp && !bp.querySelector('.fvp30')) bp.insertAdjacentHTML('afterbegin', vsw('fvp30')); }
  FL30.view = v => { S.pview = v; if (v !== 'flow') fsOff(); board3(true); };
  window.board3 = (function(o){ return async function(...a){ if (S.pview === 'flow' && S.pst === 'board' && !live()){ page(); sw(); return; } const r = await o.apply(this, a); try { sw(); } catch {} return r; }; })(window.board3);
  window.go = (function(o){ return function(...a){ if (document.body.classList.contains('fs30')) fsOff(); const r = o.apply(this, a); setTimeout(() => { try { sw(); } catch {} }, 0); return r; }; })(window.go);
})();
