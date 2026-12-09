// ---------- Properties: filters (7 Dec, HAY-44) ----------
// One Filters button (sort lives inside the box). It opens a box with the filters a buyer site has
// (type, price, bedrooms, bathrooms, parking, land size, features, keywords) and the two sorts.
// The list behind updates as you tap; the box's blue button shows how many homes are left.
// The button shows how many filters are on, with Clear beside it. Kept on this device (lf44).
// Features are read from each home's description, as the website sync keeps no separate list.
(function(){
  P2.filter = P2.filter || 'M4 4h16v2.172a2 2 0 0 1 -.586 1.414l-4.414 4.414v7l-6 2v-8.5l-4.48 -4.928a2 2 0 0 1 -.52 -1.345v-2.227z';
  P2.price = P2.price || 'M16.7 8a3 3 0 0 0 -2.7 -2h-4a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6h-4a3 3 0 0 1 -2.7 -2M12 3v3m0 12v3';
  P2.sparkle = P2.sparkle || 'M12 3l2.5 6.5l6.5 2.5l-6.5 2.5l-2.5 6.5l-2.5 -6.5l-6.5 -2.5l6.5 -2.5z';
  P2.sort = P2.sort || 'M3 9l4 -4l4 4m-4 -4v14M21 15l-4 4l-4 -4m4 4v-14';

  // 9 Dec, Hayden: House, Duplex, Villa, Unit, Land, in that order, and no All (nothing picked means every type).
  // Townhouses, semis and terraces count as Duplex, the nearest of his five
  const TYPES = [['House', /^house$/i], ['Duplex', /duplex|semi|townhouse|terrace/i], ['Villa', /villa/i], ['Unit', /unit|apartment|flat|studio/i], ['Land', /land|residential|vacant|acreage/i]];
  const FEATS = [['Pool', /\bpool\b/], ['Views', /\bviews?\b/], ['Garage', /garage|lock ?up/], ['Air con', /air ?con|a\/c|ducted|split system/], ['Study', /\bstudy\b/],
    ['Balcony', /balcon|\bdeck\b/], ['Garden', /garden|courtyard|\byard\b/], ['Single level', /single level|no stairs|one level/], ['Renovated', /renovat/], ['Pets', /\bpets?\b/],
    ['Gas', /\bgas\b/], ['Built ins', /built.?ins?\b|wardrobe/], ['Laundry', /laundry/], ['Dishwasher', /dishwasher/]];
  const PRICES = [5e5, 6e5, 7e5, 8e5, 9e5, 1e6, 1.25e6, 1.5e6, 2e6, 3e6];
  const LANDS = [0, 300, 500, 700, 1000];
  const blank = () => ({ type: [], pmin: 0, pmax: 0, beds: 0, baths: 0, cars: 0, xbeds: false, xbaths: false, xcars: false, land: 0, feat: [], kw: '' });
  let F; try { F = Object.assign(blank(), JSON.parse(localStorage.getItem('lf44') || 'null') || {}); } catch { F = blank(); }
  F.feat = []; F.type = (F.type || []).filter(t => TYPES.some(([k]) => k === t));   // Features were taken off the filters (Hayden, 9 Dec); a saved one must not keep hiding homes
  const save = () => { try { localStorage.setItem('lf44', JSON.stringify(F)); } catch {} };
  const money2 = v => '$' + (v >= 1e6 ? (Math.round(v / 1e4) / 100) + 'm' : Math.round(v / 1e3) + 'k');

  const typeOf = t => { const p = String(t.ptype || ''); for (const [k, re] of TYPES) if (re.test(p)) return k; return ''; };
  const keep = t => {
    if (F.type.length && !F.type.includes(typeOf(t))) return false;
    if (F.pmin || F.pmax){ const lo = +t.price_min || +t.price_max || 0, hi = +t.price_max || lo; if (!lo) return false;
      if (F.pmin && hi < F.pmin) return false; if (F.pmax && lo > F.pmax) return false; }
    for (const [k, f] of [['beds', 'beds'], ['baths', 'baths'], ['cars', 'cars']]){ const n = F[k]; if (!n) continue; const v = +t[f] || 0;
      if (F['x' + k] ? v !== n : v < n) return false; }
    if (F.land && !(+t.land >= F.land)) return false;
    if (F.feat.length){ const d = String(t.description || '').toLowerCase(); for (const k of F.feat){ const re = (FEATS.find(x => x[0] === k) || [])[1]; if (re && !re.test(d)) return false; } }
    const kw = F.kw.trim().toLowerCase();
    if (kw){ const hay = [t.address, t.suburb, t.description, t.ptype, (t.src || {}).agent, (t.src || {}).associate].join(' ').toLowerCase();
      if (!kw.split(/\s+/).every(w => hay.includes(w))) return false; }
    return true; };
  const shown = () => (S.listings || []).filter(keep);

  // one entry per chosen filter; the count goes on the Filters button
  const chips = () => { const c = [];
    F.type.forEach(k => c.push([k, () => { F.type = F.type.filter(x => x !== k); }]));
    if (F.pmin || F.pmax) c.push([F.pmin && F.pmax ? `${money2(F.pmin)} to ${money2(F.pmax)}` : F.pmin ? `${money2(F.pmin)}+` : `Up to ${money2(F.pmax)}`, () => { F.pmin = 0; F.pmax = 0; }]);
    [['beds', 'bed'], ['baths', 'bath'], ['cars', 'car']].forEach(([k, l]) => { if (F[k]) c.push([`${F[k]}${F['x' + k] ? '' : '+'} ${l}`, () => { F[k] = 0; F['x' + k] = false; }]); });
    if (F.land) c.push([`${F.land}+ m²`, () => { F.land = 0; }]);
    F.feat.forEach(k => c.push([k, () => { F.feat = F.feat.filter(x => x !== k); }]));
    if (F.kw.trim()) c.push([`“${F.kw.trim()}”`, () => { F.kw = ''; }]);
    return c; };
  const count = () => chips().length;

  // The bar is only the Filters button (with how many are on) and Clear (7 Dec: Hayden asked for no sort buttons, chips or count here).
  const bar = () => { const k = count();
    return `<div class="lf44"><div class="lf44b">
      <button class="lf44f${k ? ' on' : ''}" onclick="lf44open()" aria-label="Filters">${ic2('filter', 16)}<span>Filters</span>${k ? `<i>${k}</i>` : ''}</button>
      ${k ? `<button class="clr" onclick="lf44clear()">Clear</button>` : ''}</div></div>`; };

  window.listingsHTML = (function(orig){ return function(){
    const all = S.listings || []; if (!all.length) return orig();
    const ts = shown();
    if (!ts.length) return bar() + `<div class="lf44e"><b>No homes match</b><button class="b2 pri" onclick="lf44clear()">Clear filters</button></div>`;
    S.listings = ts; let h; try { h = orig(); } finally { S.listings = all; }
    return bar() + h.replace(/^<div class="lb48">[\s\S]*?<\/div><\/div>/, ''); };
  })(window.listingsHTML);

  // ---- the filter box ----
  const sec = (ic, col, label, body, cls = '') => `<div class="lf44r ${cls}"><span class="lf44h"><i style="background:${col}">${ic2(ic, 14, '#fff')}</i>${label}</span><div class="lf44v">${body}</div></div>`;
  const seg = (opts, on, fn) => `<div class="lf44g">${opts.map(([v, l]) => `<button class="${on(v) ? 'on' : ''}" onclick="${fn(v)}">${l}</button>`).join('')}</div>`;
  // Beds, baths, parking and land are dropdowns on one row (Hayden, 9 Dec), not rows of buttons. The = button is gone:
  // "Exactly 3" sits in the same list under "3+"
  const numTxt = k => F[k] ? (F['x' + k] ? F[k] + ' only' : F[k] + '+') : 'Any';
  const dd = (k, ic, label, txt) => `<button class="lf55d${F[k] ? ' on' : ''}" onclick="lf55pick(this,'${k}')" aria-haspopup="listbox">${ic2(ic, 16)}<span>${label}</span><b>${txt}</b>${ic2('down', 14)}</button>`;
  window.lf55pick = (btn, k) => {
    if (k === 'land') return pick71(btn, { search: false, sel: String(F.land), sections: [{ items: LANDS.map(v => ({ v: String(v), label: v ? v + '+ m²' : 'Any', dot: '#b45309' })) }],
      onPick: v => lf44s('land', +v) });
    const cur = F[k] ? (F['x' + k] ? 'x' : 'm') + F[k] : '0', col = { beds: '#7c3aed', baths: '#0891b2', cars: '#475569' }[k];
    pick71(btn, { search: false, sel: cur, sections: [{ items: [{ v: '0', label: 'Any', dot: col }] },
      { label: 'At least', items: [1, 2, 3, 4, 5].map(n => ({ v: 'm' + n, label: n + '+', dot: col })) },
      { label: 'Exactly', items: [1, 2, 3, 4, 5].map(n => ({ v: 'x' + n, label: 'Exactly ' + n, dot: col })) }],
      onPick: v => { F[k] = +v.slice(1) || 0; F['x' + k] = v[0] === 'x'; save(); lf44draw(); } }); };
  window.lf55price = (btn, k) => pick71(btn, { search: false, sel: String(F[k]),
    sections: [{ items: [{ v: '0', label: k === 'pmin' ? 'No min' : 'No max', dot: '#15803d' }, ...PRICES.map(v => ({ v: String(v), label: money2(v), dot: '#15803d' }))] }],
    onPick: v => lf44s(k, +v) });
  const pdd = (k, label) => `<button class="lf55d${F[k] ? ' on' : ''}" onclick="lf55price(this,'${k}')" aria-haspopup="listbox"><span>${label}</span><b>${F[k] ? money2(F[k]) : 'Any'}</b>${ic2('down', 14)}</button>`;
  // 9 Dec, Hayden "make this look nicer": one list, each row its name on the left and its choices on the right
  const body = () =>
    sec('sort', '#2563eb', 'Sort', seg([['agent', 'By agent'], ['new', 'Newest']], v => S.lgrp === v, v => `lgrp48('${v}');lf44draw()`))
    + sec('house', '#0d9488', 'Type', seg(TYPES.map(([k]) => [k, k]), v => F.type.includes(v), v => `lf44t('type','${v}')`), 'ty')
    + sec('price', '#15803d', 'Price', `<div class="lf55p">${pdd('pmin', 'Min')}${pdd('pmax', 'Max')}</div>`)
    + sec('bed', '#7c3aed', 'Size', `<div class="lf55r">${dd('beds', 'bed', 'Beds', numTxt('beds'))}${dd('baths', 'bath', 'Baths', numTxt('baths'))}${dd('cars', 'car', 'Cars', numTxt('cars'))}${dd('land', 'land', 'Land', F.land ? F.land + '+ m²' : 'Any')}</div>`)
    + sec('search', '#2563eb', 'Keywords', `<input id="lf44k" class="lf44k" type="search" placeholder="Street, waterfront, agent" value="${esc(F.kw)}" oninput="lf44kw(this.value)" autocomplete="off">`);
  const foot = () => { const n = shown().length; return `<button class="lf44cl" onclick="lf44clear()"${count() ? '' : ' hidden'}>Clear all</button><button class="lf44go${n ? '' : ' none'}" onclick="lf44close()">${n ? `Show ${n} home${n === 1 ? '' : 's'}` : 'No homes match'}</button>`; };
  const list = () => { if (S.tab === 'leads' && S.lview === 'listings') drawLeads(); };
  window.lf44draw = () => { const b = document.getElementById('lf44bd'); if (!b) return list();
    const st = b.scrollTop; b.innerHTML = body(); b.scrollTop = st;
    document.getElementById('lf44ft').innerHTML = foot();
    list(); };
  window.lf44s = (k, v) => { F[k] = v; if (k === 'pmin' && F.pmax && v > F.pmax) F.pmax = 0; if (k === 'pmax' && F.pmin && v && v < F.pmin) F.pmin = 0; save(); lf44draw(); };
  window.lf44t = (k, v) => { if (k === 'type' && !v) F.type = [];
    else if (k === 'type' || k === 'feat'){ const a = F[k]; F[k] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; if (k === 'type' && F.type.length === TYPES.length) F.type = []; }
    else F[k] = !F[k];
    save(); lf44draw(); };
  let kwT; window.lf44kw = v => { F.kw = v; save(); clearTimeout(kwT); kwT = setTimeout(() => { document.getElementById('lf44ft').innerHTML = foot(); list(); }, 120); };
  window.lf44clear = () => { F = blank(); save(); if (document.getElementById('lf44o')) lf44draw(); else drawLeads(); };
  window.lf44open = () => { lf44close(true);
    document.body.insertAdjacentHTML('beforeend', `<div id="lf44o" class="lf44o" onclick="if(event.target===this)lf44close()"><div class="lf44m" role="dialog" aria-label="Filters">
      <div class="lf44tt"><b>Filters</b><button class="lf44xx" onclick="lf44close()" aria-label="Close">${ic2('x', 20)}</button></div>
      <div id="lf44bd" class="lf44bd">${body()}</div><div id="lf44ft" class="lf44ft">${foot()}</div></div></div>`); };
  window.lf44close = quiet => { const o = document.getElementById('lf44o'); if (!o) return; o.remove(); if (quiet !== true) list(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('lf44o')){ e.stopPropagation(); lf44close(); } }, true);
})();
